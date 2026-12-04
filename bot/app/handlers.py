import asyncio
import hashlib
import logging

from aiogram import Bot, F, Router
from aiogram.filters import Command, CommandStart, StateFilter
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import Message

from . import keyboards, texts
from .api import ApiError, SnappoApi
from .storage import Storage

log = logging.getLogger(__name__)

MAX_PHOTOS = 5
ALBUM_DELAY = 1.2

router = Router()


class Report(StatesGroup):
    photos = State()
    location = State()
    text = State()
    submitting = State()
    retry = State()


def reporter_id_for(user_id: int) -> str:
    return "tg-" + hashlib.sha256(str(user_id).encode()).hexdigest()[:24]


async def remember(message: Message, db: Storage) -> str | None:
    if not message.from_user:
        return None
    reporter_id = reporter_id_for(message.from_user.id)
    await db.save_user(message.chat.id, reporter_id)
    return reporter_id


_photo_buffers: dict[int, list[str]] = {}
_photo_tasks: dict[int, asyncio.Task] = {}


@router.message(CommandStart())
async def cmd_start(message: Message, state: FSMContext, db: Storage) -> None:
    await state.clear()
    await remember(message, db)
    await message.answer(texts.START, reply_markup=keyboards.main_menu())


@router.message(Command("help"))
async def cmd_help(message: Message) -> None:
    await message.answer(texts.HELP, reply_markup=keyboards.main_menu())


@router.message(Command("cancel"))
@router.message(F.text == texts.BTN_CANCEL)
async def cmd_cancel(message: Message, state: FSMContext) -> None:
    if await state.get_state() == Report.submitting.state:
        await message.answer(texts.ANALYZING)
        return
    await state.clear()
    _photo_buffers.pop(message.chat.id, None)
    await message.answer(texts.CANCELLED, reply_markup=keyboards.main_menu())


@router.message(Command("my"))
@router.message(F.text == texts.BTN_MY)
async def cmd_my(message: Message, api: SnappoApi, db: Storage) -> None:
    reporter_id = await remember(message, db)
    if not reporter_id:
        return
    try:
        issues = await api.my_issues(reporter_id)
    except ApiError:
        await message.answer(texts.MY_ERROR)
        return
    if not issues:
        await message.answer(texts.MY_EMPTY, reply_markup=keyboards.main_menu())
        return
    await message.answer(texts.my_issues(issues))


@router.message(StateFilter(Report.submitting))
async def while_submitting(message: Message) -> None:
    await message.answer(texts.ANALYZING)


@router.message(Command("report"))
@router.message(F.text == texts.BTN_REPORT)
async def start_report(message: Message, state: FSMContext, db: Storage) -> None:
    await remember(message, db)
    await state.clear()
    _photo_buffers.pop(message.chat.id, None)
    await state.set_state(Report.photos)
    await state.update_data(photos=[])
    await message.answer(texts.ASK_PHOTOS, reply_markup=keyboards.cancel_only())


async def _flush_photos(chat_id: int, bot: Bot, state: FSMContext) -> None:
    await asyncio.sleep(ALBUM_DELAY)
    _photo_tasks.pop(chat_id, None)
    incoming = _photo_buffers.pop(chat_id, [])
    if not incoming:
        return
    if await state.get_state() not in (Report.photos.state, Report.location.state):
        return
    data = await state.get_data()
    photos: list[str] = list(data.get("photos", []))
    free = MAX_PHOTOS - len(photos)
    accepted = incoming[: max(free, 0)]
    dropped = len(incoming) - len(accepted)
    photos.extend(accepted)
    await state.update_data(photos=photos)
    await state.set_state(Report.location)
    await bot.send_message(
        chat_id,
        texts.photos_received(len(photos), dropped) + "\n\n" + texts.ASK_LOCATION,
        reply_markup=keyboards.location(),
    )


@router.message(StateFilter(Report.photos, Report.location), F.photo)
async def got_photo(message: Message, state: FSMContext, bot: Bot) -> None:
    chat_id = message.chat.id
    _photo_buffers.setdefault(chat_id, []).append(message.photo[-1].file_id)
    task = _photo_tasks.pop(chat_id, None)
    if task:
        task.cancel()
    _photo_tasks[chat_id] = asyncio.create_task(_flush_photos(chat_id, bot, state))


@router.message(StateFilter(Report.photos), F.document.mime_type.startswith("image/"))
async def photo_as_file(message: Message) -> None:
    await message.answer(texts.PHOTO_AS_FILE)


@router.message(StateFilter(Report.photos))
async def photos_only(message: Message) -> None:
    await message.answer(texts.PHOTOS_ONLY)


@router.message(StateFilter(Report.location), F.location)
async def got_location(message: Message, state: FSMContext) -> None:
    await state.update_data(lat=message.location.latitude, lng=message.location.longitude)
    await state.set_state(Report.text)
    await message.answer(texts.ASK_TEXT, reply_markup=keyboards.skip())


@router.message(StateFilter(Report.location))
async def location_only(message: Message) -> None:
    await message.answer(texts.LOCATION_ONLY, reply_markup=keyboards.location())


@router.message(StateFilter(Report.text), F.text)
async def got_text(message: Message, state: FSMContext, bot: Bot, api: SnappoApi, db: Storage) -> None:
    text = "" if message.text == texts.BTN_SKIP else message.text.strip()
    if len(text) > 2000:
        await message.answer(texts.TEXT_TOO_LONG)
        return
    await state.update_data(text=text)
    await submit(message, state, bot, api, db)


@router.message(StateFilter(Report.text))
async def text_only(message: Message) -> None:
    await message.answer(texts.TEXT_ONLY, reply_markup=keyboards.skip())


@router.message(StateFilter(Report.retry), F.text == texts.BTN_RETRY)
async def retry_submit(message: Message, state: FSMContext, bot: Bot, api: SnappoApi, db: Storage) -> None:
    await submit(message, state, bot, api, db)


@router.message(StateFilter(Report.retry))
async def retry_hint(message: Message) -> None:
    await message.answer(texts.RETRY_HINT, reply_markup=keyboards.retry())


async def submit(message: Message, state: FSMContext, bot: Bot, api: SnappoApi, db: Storage) -> None:
    data = await state.get_data()
    reporter_id = await remember(message, db)
    if not reporter_id or not data.get("photos") or "lat" not in data:
        await state.clear()
        await message.answer(texts.NO_PENDING, reply_markup=keyboards.main_menu())
        return
    await state.set_state(Report.submitting)
    waiting = await message.answer(texts.ANALYZING, reply_markup=keyboards.main_menu())
    try:
        photos = []
        for file_id in data["photos"]:
            buffer = await bot.download(file_id)
            photos.append(buffer.getvalue())
        result = await api.submit_issue(reporter_id, data["lat"], data["lng"], data.get("text", ""), photos)
    except ApiError as exc:
        await state.set_state(Report.retry)
        await message.answer(f"{exc.message}\n\n{texts.RETRY_HINT}", reply_markup=keyboards.retry())
        return
    except Exception:
        log.exception("Submit failed")
        await state.set_state(Report.retry)
        await message.answer(f"{texts.GENERIC_ERROR}\n\n{texts.RETRY_HINT}", reply_markup=keyboards.retry())
        return
    finally:
        try:
            await waiting.delete()
        except Exception:
            pass
    await state.clear()
    await message.answer(texts.submit_result(result), reply_markup=keyboards.main_menu())


@router.message()
async def fallback(message: Message, db: Storage) -> None:
    await remember(message, db)
    await message.answer(texts.UNKNOWN, reply_markup=keyboards.main_menu())
