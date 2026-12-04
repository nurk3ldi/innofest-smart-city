import asyncio
import logging

from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode
from aiogram.exceptions import TelegramNetworkError
from aiogram.types import BotCommand

from . import texts
from .api import SnappoApi
from .config import load_settings
from .handlers import router
from .notifier import notification_loop
from .storage import Storage

COMMANDS = [
    BotCommand(command="start", description="Бастау"),
    BotCommand(command="report", description="Шағым жіберу"),
    BotCommand(command="my", description="Менің шағымдарым"),
    BotCommand(command="help", description="Көмек"),
    BotCommand(command="cancel", description="Болдырмау"),
]


async def wait_for_telegram(bot: Bot) -> None:
    delay = 2
    while True:
        try:
            await bot.get_me()
            return
        except TelegramNetworkError:
            logging.getLogger(__name__).warning("Telegram is unreachable, retrying in %s s", delay)
            await asyncio.sleep(delay)
            delay = min(delay * 2, 60)


async def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)
    settings = load_settings()
    storage = Storage(settings.db_path)
    api = SnappoApi(settings.api_url)
    bot = Bot(settings.bot_token, default=DefaultBotProperties(parse_mode=ParseMode.HTML))
    dp = Dispatcher(api=api, db=storage)
    dp.include_router(router)
    await wait_for_telegram(bot)
    try:
        await bot.set_my_commands(COMMANDS)
        await bot.set_my_description(texts.DESCRIPTION)
        await bot.set_my_short_description(texts.SHORT_DESCRIPTION)
    except Exception:
        logging.getLogger(__name__).warning("Could not set bot commands or description")
    notifier = asyncio.create_task(notification_loop(bot, api, storage, settings.poll_interval))
    logging.getLogger(__name__).info("Bot started, API %s", settings.api_url)
    try:
        await dp.start_polling(bot)
    finally:
        notifier.cancel()
        await api.close()
        await bot.session.close()


if __name__ == "__main__":
    asyncio.run(main())
