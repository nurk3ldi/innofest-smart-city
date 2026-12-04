from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup, KeyboardButton, ReplyKeyboardMarkup

from . import texts
from .texts import t


def reply(rows: list[list[KeyboardButton]]) -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(keyboard=rows, resize_keyboard=True)


def languages() -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text=name, callback_data=f"lang:{code}")] for code, name in texts.LANG_NAMES.items()
    ])


def main_menu(lang: str) -> ReplyKeyboardMarkup:
    return reply([[KeyboardButton(text=t(lang, "btn_report")), KeyboardButton(text=t(lang, "btn_my"))]])


def cancel_only(lang: str) -> ReplyKeyboardMarkup:
    return reply([[KeyboardButton(text=t(lang, "btn_cancel"))]])


def location(lang: str) -> ReplyKeyboardMarkup:
    return reply([
        [KeyboardButton(text=t(lang, "btn_location"), request_location=True)],
        [KeyboardButton(text=t(lang, "btn_address"))],
        [KeyboardButton(text=t(lang, "btn_cancel"))],
    ])


def skip(lang: str) -> ReplyKeyboardMarkup:
    return reply([[KeyboardButton(text=t(lang, "btn_skip"))], [KeyboardButton(text=t(lang, "btn_cancel"))]])


def retry(lang: str) -> ReplyKeyboardMarkup:
    return reply([[KeyboardButton(text=t(lang, "btn_retry"))], [KeyboardButton(text=t(lang, "btn_cancel"))]])


def issues_list(lang: str, issues: list[dict]) -> InlineKeyboardMarkup:
    rows = []
    for issue in issues:
        title = issue.get("title") or "Snappo"
        if len(title) > 40:
            title = title[:39] + "…"
        label = f"{texts.status_icon(issue.get('status'))} {title}"
        rows.append([InlineKeyboardButton(text=label, callback_data=f"issue:{issue['id']}")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def needs_feedback(issue: dict) -> bool:
    return issue.get("status") == "resolved" and not issue.get("citizen_feedback")


def feedback_rows(lang: str, issue_id: int, origin: str) -> list[list[InlineKeyboardButton]]:
    return [[
        InlineKeyboardButton(text=t(lang, "btn_fb_yes"), callback_data=f"fb:yes:{issue_id}:{origin}"),
        InlineKeyboardButton(text=t(lang, "btn_fb_no"), callback_data=f"fb:no:{issue_id}:{origin}"),
    ]]


def feedback(lang: str, issue_id: int) -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(inline_keyboard=feedback_rows(lang, issue_id, "n"))


def issue_detail(lang: str, issue: dict) -> InlineKeyboardMarkup:
    rows = feedback_rows(lang, issue["id"], "d") if needs_feedback(issue) else []
    if issue.get("media") or issue.get("after_photo_url"):
        rows.append([InlineKeyboardButton(text=t(lang, "btn_photos"), callback_data=f"photos:{issue['id']}")])
    rows.append([
        InlineKeyboardButton(text=t(lang, "btn_refresh"), callback_data=f"issue:{issue['id']}"),
        InlineKeyboardButton(text=t(lang, "btn_back"), callback_data="my"),
    ])
    return InlineKeyboardMarkup(inline_keyboard=rows)
