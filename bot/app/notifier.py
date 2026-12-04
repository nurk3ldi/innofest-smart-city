import asyncio
import logging

from aiogram import Bot
from aiogram.exceptions import TelegramForbiddenError

from . import keyboards, texts
from .api import ApiError, SnappoApi
from .storage import Storage

log = logging.getLogger(__name__)


async def deliver(bot: Bot, api: SnappoApi, storage: Storage, chat_id: int, reporter_id: str) -> None:
    items = await api.notifications(reporter_id)
    unread = sorted((i for i in items if not i.get("is_read")), key=lambda i: i.get("created_at") or "")
    if not unread:
        return
    last_per_issue = {item.get("issue_id"): item.get("id") for item in unread}
    for item in unread:
        markup = None
        if item.get("issue_id") and last_per_issue.get(item["issue_id"]) == item.get("id"):
            try:
                issue = await api.issue(item["issue_id"])
                if keyboards.needs_feedback(issue):
                    markup = keyboards.feedback(issue["id"])
            except ApiError:
                pass
        try:
            await bot.send_message(chat_id, texts.notification(item), reply_markup=markup)
        except TelegramForbiddenError:
            log.info("Chat %s blocked the bot, removing", chat_id)
            await storage.remove_user(chat_id)
            return
    await api.mark_read(reporter_id)


async def notification_loop(bot: Bot, api: SnappoApi, storage: Storage, interval: int) -> None:
    while True:
        try:
            for chat_id, reporter_id in await storage.users():
                try:
                    await deliver(bot, api, storage, chat_id, reporter_id)
                except ApiError:
                    pass
                except Exception:
                    log.exception("Notification delivery failed for chat %s", chat_id)
        except asyncio.CancelledError:
            raise
        except Exception:
            log.exception("Notification loop error")
        await asyncio.sleep(interval)
