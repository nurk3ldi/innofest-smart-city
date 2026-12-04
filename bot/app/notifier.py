import asyncio
import logging

from aiogram import Bot
from aiogram.exceptions import TelegramForbiddenError

from . import keyboards, texts
from .api import ApiError, SnappoApi
from .storage import Storage

log = logging.getLogger(__name__)


async def deliver(bot: Bot, api: SnappoApi, storage: Storage, chat_id: int, reporter_id: str, lang: str | None) -> None:
    lang = texts.norm(lang)
    items = await api.notifications(reporter_id)
    unread = sorted((i for i in items if not i.get("is_read")), key=lambda i: i.get("created_at") or "")
    if not unread:
        return
    last_per_issue = {item.get("issue_id"): item.get("id") for item in unread}
    for item in unread:
        is_last = not item.get("issue_id") or last_per_issue.get(item["issue_id"]) == item.get("id")
        if lang != "kk" and not is_last:
            continue
        issue = None
        if item.get("issue_id") and is_last:
            try:
                issue = await api.issue(item["issue_id"])
            except ApiError:
                pass
        markup = keyboards.feedback(lang, issue["id"]) if issue and keyboards.needs_feedback(issue) else None
        try:
            await bot.send_message(chat_id, texts.notification(lang, item, issue), reply_markup=markup)
        except TelegramForbiddenError:
            log.info("Chat %s blocked the bot, removing", chat_id)
            await storage.remove_user(chat_id)
            return
    await api.mark_read(reporter_id)


async def notification_loop(bot: Bot, api: SnappoApi, storage: Storage, interval: int) -> None:
    while True:
        try:
            for chat_id, reporter_id, lang in await storage.users():
                try:
                    await deliver(bot, api, storage, chat_id, reporter_id, lang)
                except ApiError:
                    pass
                except Exception:
                    log.exception("Notification delivery failed for chat %s", chat_id)
        except asyncio.CancelledError:
            raise
        except Exception:
            log.exception("Notification loop error")
        await asyncio.sleep(interval)
