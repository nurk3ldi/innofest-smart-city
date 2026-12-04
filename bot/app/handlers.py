import asyncio
import hashlib
import logging

from aiogram import Bot, F, Router
from aiogram.filters import Command, CommandStart, StateFilter
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.exceptions import TelegramBadRequest
from aiogram.types import BufferedInputFile, CallbackQuery, InputMediaPhoto, Message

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
    address = State()
    text = State()
    submitting = State()
    retry = State()


class Dispute(StatesGroup):
    comment = State()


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
    await message.answer(texts.my_issues(issues), reply_markup=keyboards.issues_list(texts.recent_issues(issues)))


async def _show(callback: CallbackQuery, text: str, markup) -> None:
    try:
        await callback.message.edit_text(text, reply_markup=markup)
    except TelegramBadRequest as exc:
        if "not modified" not in str(exc):
            await callback.message.answer(text, reply_markup=markup)


@router.callback_query(F.data == "my")
async def cb_my(callback: CallbackQuery, api: SnappoApi) -> None:
    reporter_id = reporter_id_for(callback.from_user.id)
    try:
        issues = await api.my_issues(reporter_id)
    except ApiError:
        await callback.answer(texts.MY_ERROR, show_alert=True)
        return
    await callback.answer()
    if not issues:
        await _show(callback, texts.MY_EMPTY, None)
        return
    await _show(callback, texts.my_issues(issues), keyboards.issues_list(texts.recent_issues(issues)))


def _issue_id(data: str) -> int | None:
    try:
        return int(data.split(":", 1)[1])
    except (IndexError, ValueError):
        return None


@router.callback_query(F.data.startswith("issue:"))
async def cb_issue(callback: CallbackQuery, api: SnappoApi) -> None:
    issue_id = _issue_id(callback.data)
    if issue_id is None:
        await callback.answer()
        return
    try:
        issue = await api.issue(issue_id)
    except ApiError as exc:
        await callback.answer(exc.message if exc.message != texts.GENERIC_ERROR else texts.ISSUE_ERROR, show_alert=True)
        return
    await callback.answer()
    await _show(callback, texts.issue_detail(issue), keyboards.issue_detail(issue))


@router.callback_query(F.data.startswith("photos:"))
async def cb_photos(callback: CallbackQuery, api: SnappoApi) -> None:
    issue_id = _issue_id(callback.data)
    if issue_id is None:
        await callback.answer()
        return
    await callback.answer("⏳")
    try:
        issue = await api.issue(issue_id)
        urls = [m["url"] for m in issue.get("media") or [] if m.get("kind") == "photo"][:9]
        captions = ["Бұрын"] + [None] * (len(urls) - 1) if urls else []
        if issue.get("after_photo_url"):
            urls.append(issue["after_photo_url"])
            captions.append("Кейін (жөндеуден соң)")
        album = []
        for n, (url, caption) in enumerate(zip(urls, captions)):
            content = await api.media(url)
            album.append(InputMediaPhoto(media=BufferedInputFile(content, f"{n}.jpg"), caption=caption))
    except ApiError:
        await callback.message.answer(texts.PHOTOS_ERROR)
        return
    if not album:
        return
    try:
        if len(album) == 1:
            await callback.message.answer_photo(album[0].media, caption=album[0].caption)
        else:
            await callback.message.answer_media_group(album)
    except Exception:
        log.exception("Sending photos failed")
        await callback.message.answer(texts.PHOTOS_ERROR)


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
    await state.update_data(lat=message.location.latitude, lng=message.location.longitude, address="")
    await state.set_state(Report.text)
    await message.answer(texts.ASK_TEXT, reply_markup=keyboards.skip())


@router.message(StateFilter(Report.location), F.text == texts.BTN_ADDRESS)
async def ask_address(message: Message, state: FSMContext) -> None:
    await state.set_state(Report.address)
    await message.answer(texts.ASK_ADDRESS, reply_markup=keyboards.cancel_only())


@router.message(StateFilter(Report.address), F.text)
async def got_address(message: Message, state: FSMContext) -> None:
    address = message.text.strip()
    if not 3 <= len(address) <= 300:
        await message.answer(texts.ADDRESS_INVALID)
        return
    lat, lng = texts.CITY_CENTER
    await state.update_data(lat=lat, lng=lng, address=address)
    await state.set_state(Report.text)
    await message.answer(texts.ASK_TEXT, reply_markup=keyboards.skip())


@router.message(StateFilter(Report.address))
async def address_only(message: Message) -> None:
    await message.answer(texts.ASK_ADDRESS, reply_markup=keyboards.cancel_only())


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
        result = await api.submit_issue(
            reporter_id, data["lat"], data["lng"], data.get("text", ""), photos, data.get("address", "")
        )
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


async def _after_feedback(bot: Bot, chat_id: int, message_id: int, origin: str, issue: dict) -> None:
    try:
        if origin == "d":
            await bot.edit_message_text(
                texts.issue_detail(issue), chat_id=chat_id, message_id=message_id,
                reply_markup=keyboards.issue_detail(issue),
            )
        else:
            await bot.edit_message_reply_markup(chat_id=chat_id, message_id=message_id, reply_markup=None)
    except TelegramBadRequest:
        pass


@router.callback_query(F.data.startswith("fb:"))
async def cb_feedback(callback: CallbackQuery, state: FSMContext, bot: Bot, api: SnappoApi) -> None:
    parts = callback.data.split(":")
    if len(parts) != 4 or not parts[2].isdigit():
        await callback.answer()
        return
    _, answer, raw_id, origin = parts
    issue_id = int(raw_id)
    if answer == "no":
        if await state.get_state() == Report.submitting.state:
            await callback.answer(texts.ANALYZING, show_alert=True)
            return
        await state.clear()
        await state.set_state(Dispute.comment)
        await state.update_data(issue_id=issue_id, origin=origin, message_id=callback.message.message_id)
        await callback.answer()
        await callback.message.answer(texts.FB_ASK_COMMENT, reply_markup=keyboards.skip())
        return
    try:
        issue = await api.feedback(issue_id, reporter_id_for(callback.from_user.id), True)
    except ApiError as exc:
        await callback.answer(exc.message if exc.message != texts.GENERIC_ERROR else texts.FB_ERROR, show_alert=True)
        return
    await callback.answer(texts.FB_CONFIRMED)
    await _after_feedback(bot, callback.message.chat.id, callback.message.message_id, origin, issue)
    if origin == "n":
        await callback.message.answer(texts.FB_CONFIRMED, reply_markup=keyboards.main_menu())


@router.message(StateFilter(Dispute.comment), F.text)
async def got_dispute(message: Message, state: FSMContext, bot: Bot, api: SnappoApi) -> None:
    comment = "" if message.text == texts.BTN_SKIP else message.text.strip()
    if len(comment) > 1000:
        await message.answer(texts.FB_COMMENT_TOO_LONG)
        return
    data = await state.get_data()
    try:
        issue = await api.feedback(data["issue_id"], reporter_id_for(message.from_user.id), False, comment)
    except ApiError as exc:
        await state.clear()
        error = exc.message if exc.message != texts.GENERIC_ERROR else texts.FB_ERROR
        await message.answer(error, reply_markup=keyboards.main_menu())
        return
    await state.clear()
    await _after_feedback(bot, message.chat.id, data["message_id"], data["origin"], issue)
    await message.answer(texts.FB_DISPUTED, reply_markup=keyboards.main_menu())


@router.message(StateFilter(Dispute.comment))
async def dispute_text_only(message: Message) -> None:
    await message.answer(texts.FB_ASK_COMMENT, reply_markup=keyboards.skip())


@router.message()
async def fallback(message: Message, db: Storage) -> None:
    await remember(message, db)
    await message.answer(texts.UNKNOWN, reply_markup=keyboards.main_menu())
