import asyncio
import functools
import hashlib
import hmac
import os
import logging
from typing import Any, Awaitable, Callable

from aiogram import BaseMiddleware, Bot, F, Router
from aiogram.exceptions import TelegramBadRequest
from aiogram.filters import Command, CommandStart, StateFilter
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import BufferedInputFile, CallbackQuery, InputMediaPhoto, Message, TelegramObject

from . import keyboards, texts
from .api import ApiError, SnappoApi
from .storage import Storage
from .texts import t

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


class LangMiddleware(BaseMiddleware):
    async def __call__(
        self,
        handler: Callable[[TelegramObject, dict[str, Any]], Awaitable[Any]],
        event: TelegramObject,
        data: dict[str, Any],
    ) -> Any:
        chat = event.chat if isinstance(event, Message) else (event.message.chat if event.message else None)
        data["lang"] = texts.norm(await data["db"].get_lang(chat.id) if chat else None)
        return await handler(event, data)


router.message.outer_middleware(LangMiddleware())
router.callback_query.outer_middleware(LangMiddleware())


@functools.cache
def _reporter_key() -> bytes:
    secret = os.getenv("REPORTER_SECRET", "").strip() or os.getenv("BOT_TOKEN", "").strip()
    if not secret:
        raise SystemExit("REPORTER_SECRET or BOT_TOKEN must be set")
    return secret.encode()


def reporter_id_for(user_id: int) -> str:
    return "tg-" + hmac.new(_reporter_key(), str(user_id).encode(), hashlib.sha256).hexdigest()[:40]


async def remember(message: Message, db: Storage) -> str | None:
    if not message.from_user:
        return None
    reporter_id = reporter_id_for(message.from_user.id)
    await db.save_user(message.chat.id, reporter_id)
    return reporter_id


def error_text(lang: str, exc: ApiError, fallback: str) -> str:
    if lang == "kk" and exc.detail:
        return exc.detail
    return t(lang, fallback)


def is_button(key: str):
    return F.text.in_(texts.variants(key))


_photo_buffers: dict[int, list[str]] = {}
_photo_tasks: dict[int, asyncio.Task] = {}


@router.message(CommandStart())
@router.message(Command("language"))
async def cmd_start(message: Message, state: FSMContext, db: Storage) -> None:
    if await state.get_state() != Report.submitting.state:
        await state.clear()
    await remember(message, db)
    await message.answer(texts.CHOOSE_LANG, reply_markup=keyboards.languages())


@router.callback_query(F.data.startswith("lang:"))
async def cb_lang(callback: CallbackQuery, db: Storage) -> None:
    lang = texts.norm(callback.data.split(":", 1)[1])
    await db.set_lang(callback.message.chat.id, reporter_id_for(callback.from_user.id), lang)
    await callback.answer()
    try:
        await callback.message.edit_text(t(lang, "lang_set"))
    except TelegramBadRequest:
        pass
    await callback.message.answer(t(lang, "start"), reply_markup=keyboards.main_menu(lang))


@router.message(Command("help"))
async def cmd_help(message: Message, lang: str) -> None:
    await message.answer(t(lang, "help"), reply_markup=keyboards.main_menu(lang))


@router.message(Command("cancel"))
@router.message(is_button("btn_cancel"))
async def cmd_cancel(message: Message, state: FSMContext, lang: str) -> None:
    if await state.get_state() == Report.submitting.state:
        await message.answer(t(lang, "analyzing"))
        return
    await state.clear()
    _photo_buffers.pop(message.chat.id, None)
    await message.answer(t(lang, "cancelled"), reply_markup=keyboards.main_menu(lang))


@router.message(Command("my"))
@router.message(is_button("btn_my"))
async def cmd_my(message: Message, api: SnappoApi, db: Storage, lang: str) -> None:
    reporter_id = await remember(message, db)
    if not reporter_id:
        return
    try:
        issues = await api.my_issues(reporter_id)
    except ApiError:
        await message.answer(t(lang, "my_error"))
        return
    if not issues:
        await message.answer(t(lang, "my_empty"), reply_markup=keyboards.main_menu(lang))
        return
    await message.answer(texts.my_issues(lang, issues), reply_markup=keyboards.issues_list(lang, texts.recent_issues(issues)))


async def _show(callback: CallbackQuery, text: str, markup) -> None:
    try:
        await callback.message.edit_text(text, reply_markup=markup)
    except TelegramBadRequest as exc:
        if "not modified" not in str(exc):
            await callback.message.answer(text, reply_markup=markup)


@router.callback_query(F.data == "my")
async def cb_my(callback: CallbackQuery, api: SnappoApi, lang: str) -> None:
    try:
        issues = await api.my_issues(reporter_id_for(callback.from_user.id))
    except ApiError:
        await callback.answer(t(lang, "my_error"), show_alert=True)
        return
    await callback.answer()
    if not issues:
        await _show(callback, t(lang, "my_empty"), None)
        return
    await _show(callback, texts.my_issues(lang, issues), keyboards.issues_list(lang, texts.recent_issues(issues)))


def _issue_id(data: str) -> int | None:
    try:
        return int(data.split(":", 1)[1])
    except (IndexError, ValueError):
        return None


@router.callback_query(F.data.startswith("issue:"))
async def cb_issue(callback: CallbackQuery, api: SnappoApi, lang: str) -> None:
    issue_id = _issue_id(callback.data)
    if issue_id is None:
        await callback.answer()
        return
    try:
        issue = await api.issue(issue_id)
    except ApiError as exc:
        await callback.answer(error_text(lang, exc, "issue_error"), show_alert=True)
        return
    await callback.answer()
    await _show(callback, texts.issue_detail(lang, issue), keyboards.issue_detail(lang, issue))


@router.callback_query(F.data.startswith("photos:"))
async def cb_photos(callback: CallbackQuery, api: SnappoApi, lang: str) -> None:
    issue_id = _issue_id(callback.data)
    if issue_id is None:
        await callback.answer()
        return
    await callback.answer("⏳")
    try:
        issue = await api.issue(issue_id)
        urls = [m["url"] for m in issue.get("media") or [] if m.get("kind") == "photo"][:9]
        captions = [t(lang, "photo_before")] + [None] * (len(urls) - 1) if urls else []
        if issue.get("after_photo_url"):
            urls.append(issue["after_photo_url"])
            captions.append(t(lang, "photo_after"))
        album = []
        for n, (url, caption) in enumerate(zip(urls, captions)):
            content = await api.media(url)
            album.append(InputMediaPhoto(media=BufferedInputFile(content, f"{n}.jpg"), caption=caption))
    except ApiError:
        await callback.message.answer(t(lang, "photos_error"))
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
        await callback.message.answer(t(lang, "photos_error"))


@router.message(StateFilter(Report.submitting))
async def while_submitting(message: Message, lang: str) -> None:
    await message.answer(t(lang, "analyzing"))


@router.message(Command("report"))
@router.message(is_button("btn_report"))
async def start_report(message: Message, state: FSMContext, db: Storage, lang: str) -> None:
    await remember(message, db)
    await state.clear()
    _photo_buffers.pop(message.chat.id, None)
    await state.set_state(Report.photos)
    await state.update_data(photos=[])
    await message.answer(t(lang, "ask_photos"), reply_markup=keyboards.cancel_only(lang))


async def _flush_photos(chat_id: int, bot: Bot, state: FSMContext, lang: str) -> None:
    await asyncio.sleep(ALBUM_DELAY)
    _photo_tasks.pop(chat_id, None)
    incoming = _photo_buffers.pop(chat_id, [])
    if not incoming:
        return
    if await state.get_state() not in (Report.photos.state, Report.location.state):
        return
    data = await state.get_data()
    photos: list[str] = list(data.get("photos", []))
    accepted = incoming[: max(MAX_PHOTOS - len(photos), 0)]
    dropped = len(incoming) - len(accepted)
    photos.extend(accepted)
    await state.update_data(photos=photos)
    await state.set_state(Report.location)
    await bot.send_message(
        chat_id,
        texts.photos_received(lang, len(photos), dropped) + "\n\n" + t(lang, "ask_location"),
        reply_markup=keyboards.location(lang),
    )


@router.message(StateFilter(Report.photos, Report.location), F.photo)
async def got_photo(message: Message, state: FSMContext, bot: Bot, lang: str) -> None:
    chat_id = message.chat.id
    _photo_buffers.setdefault(chat_id, []).append(message.photo[-1].file_id)
    task = _photo_tasks.pop(chat_id, None)
    if task:
        task.cancel()
    _photo_tasks[chat_id] = asyncio.create_task(_flush_photos(chat_id, bot, state, lang))


@router.message(StateFilter(Report.photos), F.document.mime_type.startswith("image/"))
async def photo_as_file(message: Message, lang: str) -> None:
    await message.answer(t(lang, "photo_as_file"))


@router.message(StateFilter(Report.photos))
async def photos_only(message: Message, lang: str) -> None:
    await message.answer(t(lang, "photos_only"))


@router.message(StateFilter(Report.location), F.location)
async def got_location(message: Message, state: FSMContext, lang: str) -> None:
    await state.update_data(lat=message.location.latitude, lng=message.location.longitude, address="")
    await state.set_state(Report.text)
    await message.answer(t(lang, "ask_text"), reply_markup=keyboards.skip(lang))


@router.message(StateFilter(Report.location), is_button("btn_address"))
async def ask_address(message: Message, state: FSMContext, lang: str) -> None:
    await state.set_state(Report.address)
    await message.answer(t(lang, "ask_address"), reply_markup=keyboards.cancel_only(lang))


@router.message(StateFilter(Report.location))
async def location_only(message: Message, lang: str) -> None:
    await message.answer(t(lang, "location_only"), reply_markup=keyboards.location(lang))


@router.message(StateFilter(Report.address), F.text)
async def got_address(message: Message, state: FSMContext, lang: str) -> None:
    address = message.text.strip()
    if not 3 <= len(address) <= 300:
        await message.answer(t(lang, "address_invalid"))
        return
    lat, lng = texts.CITY_CENTER
    await state.update_data(lat=lat, lng=lng, address=address)
    await state.set_state(Report.text)
    await message.answer(t(lang, "ask_text"), reply_markup=keyboards.skip(lang))


@router.message(StateFilter(Report.address))
async def address_only(message: Message, lang: str) -> None:
    await message.answer(t(lang, "ask_address"), reply_markup=keyboards.cancel_only(lang))


@router.message(StateFilter(Report.text), F.text)
async def got_text(message: Message, state: FSMContext, bot: Bot, api: SnappoApi, db: Storage, lang: str) -> None:
    text = "" if message.text in texts.variants("btn_skip") else message.text.strip()
    if len(text) > 2000:
        await message.answer(t(lang, "text_too_long", limit=2000))
        return
    await state.update_data(text=text)
    await submit(message, state, bot, api, db, lang)


@router.message(StateFilter(Report.text))
async def text_only(message: Message, lang: str) -> None:
    await message.answer(t(lang, "text_only"), reply_markup=keyboards.skip(lang))


@router.message(StateFilter(Report.retry), is_button("btn_retry"))
async def retry_submit(message: Message, state: FSMContext, bot: Bot, api: SnappoApi, db: Storage, lang: str) -> None:
    await submit(message, state, bot, api, db, lang)


@router.message(StateFilter(Report.retry))
async def retry_hint(message: Message, lang: str) -> None:
    await message.answer(t(lang, "retry_hint"), reply_markup=keyboards.retry(lang))


async def submit(message: Message, state: FSMContext, bot: Bot, api: SnappoApi, db: Storage, lang: str) -> None:
    data = await state.get_data()
    reporter_id = await remember(message, db)
    if not reporter_id or not data.get("photos") or "lat" not in data:
        await state.clear()
        await message.answer(t(lang, "no_pending"), reply_markup=keyboards.main_menu(lang))
        return
    await state.set_state(Report.submitting)
    waiting = await message.answer(t(lang, "analyzing"), reply_markup=keyboards.main_menu(lang))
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
        await message.answer(f"{error_text(lang, exc, 'generic_error')}\n\n{t(lang, 'retry_hint')}", reply_markup=keyboards.retry(lang))
        return
    except Exception:
        log.exception("Submit failed")
        await state.set_state(Report.retry)
        await message.answer(f"{t(lang, 'generic_error')}\n\n{t(lang, 'retry_hint')}", reply_markup=keyboards.retry(lang))
        return
    finally:
        try:
            await waiting.delete()
        except Exception:
            pass
    await state.clear()
    await message.answer(texts.submit_result(lang, result), reply_markup=keyboards.main_menu(lang))


async def _after_feedback(bot: Bot, chat_id: int, message_id: int, origin: str, issue: dict, lang: str) -> None:
    try:
        if origin == "d":
            await bot.edit_message_text(
                texts.issue_detail(lang, issue), chat_id=chat_id, message_id=message_id,
                reply_markup=keyboards.issue_detail(lang, issue),
            )
        else:
            await bot.edit_message_reply_markup(chat_id=chat_id, message_id=message_id, reply_markup=None)
    except TelegramBadRequest:
        pass


@router.callback_query(F.data.startswith("fb:"))
async def cb_feedback(callback: CallbackQuery, state: FSMContext, bot: Bot, api: SnappoApi, lang: str) -> None:
    parts = callback.data.split(":")
    if len(parts) != 4 or not parts[2].isdigit():
        await callback.answer()
        return
    _, answer, raw_id, origin = parts
    issue_id = int(raw_id)
    if answer == "no":
        if await state.get_state() == Report.submitting.state:
            await callback.answer(t(lang, "analyzing"), show_alert=True)
            return
        await state.clear()
        await state.set_state(Dispute.comment)
        await state.update_data(issue_id=issue_id, origin=origin, message_id=callback.message.message_id)
        await callback.answer()
        await callback.message.answer(t(lang, "fb_ask_comment"), reply_markup=keyboards.skip(lang))
        return
    try:
        issue = await api.feedback(issue_id, reporter_id_for(callback.from_user.id), True)
    except ApiError as exc:
        await callback.answer(error_text(lang, exc, "fb_error"), show_alert=True)
        return
    await callback.answer(t(lang, "fb_confirmed"))
    await _after_feedback(bot, callback.message.chat.id, callback.message.message_id, origin, issue, lang)
    if origin == "n":
        await callback.message.answer(t(lang, "fb_confirmed"), reply_markup=keyboards.main_menu(lang))


@router.message(StateFilter(Dispute.comment), F.text)
async def got_dispute(message: Message, state: FSMContext, bot: Bot, api: SnappoApi, lang: str) -> None:
    comment = "" if message.text in texts.variants("btn_skip") else message.text.strip()
    if len(comment) > 1000:
        await message.answer(t(lang, "text_too_long", limit=1000))
        return
    data = await state.get_data()
    await state.clear()
    try:
        issue = await api.feedback(data["issue_id"], reporter_id_for(message.from_user.id), False, comment)
    except ApiError as exc:
        await message.answer(error_text(lang, exc, "fb_error"), reply_markup=keyboards.main_menu(lang))
        return
    await _after_feedback(bot, message.chat.id, data["message_id"], data["origin"], issue, lang)
    await message.answer(t(lang, "fb_disputed"), reply_markup=keyboards.main_menu(lang))


@router.message(StateFilter(Dispute.comment))
async def dispute_text_only(message: Message, lang: str) -> None:
    await message.answer(t(lang, "fb_ask_comment"), reply_markup=keyboards.skip(lang))


@router.message()
async def fallback(message: Message, db: Storage, lang: str) -> None:
    await remember(message, db)
    await message.answer(t(lang, "unknown"), reply_markup=keyboards.main_menu(lang))
