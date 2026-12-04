import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Settings:
    bot_token: str
    api_url: str
    db_path: str
    poll_interval: int


def load_settings() -> Settings:
    token = os.getenv("BOT_TOKEN", "").strip()
    if not token:
        raise SystemExit("BOT_TOKEN is not set")
    return Settings(
        bot_token=token,
        api_url=os.getenv("API_URL", "http://localhost:8000").strip().rstrip("/"),
        db_path=os.getenv("DB_PATH", "data/bot.sqlite3").strip(),
        poll_interval=int(os.getenv("NOTIFY_INTERVAL", "60")),
    )
