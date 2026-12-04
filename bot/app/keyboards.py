from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup, KeyboardButton, ReplyKeyboardMarkup

from . import texts


def main_menu() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[[KeyboardButton(text=texts.BTN_REPORT), KeyboardButton(text=texts.BTN_MY)]],
        resize_keyboard=True,
    )


def cancel_only() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(keyboard=[[KeyboardButton(text=texts.BTN_CANCEL)]], resize_keyboard=True)


def location() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[
            [KeyboardButton(text=texts.BTN_LOCATION, request_location=True)],
            [KeyboardButton(text=texts.BTN_CANCEL)],
        ],
        resize_keyboard=True,
    )


def skip() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[[KeyboardButton(text=texts.BTN_SKIP)], [KeyboardButton(text=texts.BTN_CANCEL)]],
        resize_keyboard=True,
    )


def retry() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[[KeyboardButton(text=texts.BTN_RETRY)], [KeyboardButton(text=texts.BTN_CANCEL)]],
        resize_keyboard=True,
    )


def issues_list(issues: list[dict]) -> InlineKeyboardMarkup:
    rows = []
    for issue in issues:
        title = issue.get("title") or "Шағым"
        if len(title) > 40:
            title = title[:39] + "…"
        label = f"{texts.status_icon(issue.get('status'))} {title}"
        rows.append([InlineKeyboardButton(text=label, callback_data=f"issue:{issue['id']}")])
    return InlineKeyboardMarkup(inline_keyboard=rows)


def issue_detail(issue: dict) -> InlineKeyboardMarkup:
    rows = []
    if issue.get("media") or issue.get("after_photo_url"):
        rows.append([InlineKeyboardButton(text=texts.BTN_PHOTOS, callback_data=f"photos:{issue['id']}")])
    rows.append([
        InlineKeyboardButton(text=texts.BTN_REFRESH, callback_data=f"issue:{issue['id']}"),
        InlineKeyboardButton(text=texts.BTN_BACK, callback_data="my"),
    ])
    return InlineKeyboardMarkup(inline_keyboard=rows)
