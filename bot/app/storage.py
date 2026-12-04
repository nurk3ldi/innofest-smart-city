import asyncio
import sqlite3
from pathlib import Path


class Storage:
    def __init__(self, path: str):
        self.path = path
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        with self._connect() as conn:
            conn.execute(
                "CREATE TABLE IF NOT EXISTS users (chat_id INTEGER PRIMARY KEY, reporter_id TEXT NOT NULL)"
            )
            columns = {row[1] for row in conn.execute("PRAGMA table_info(users)")}
            if "lang" not in columns:
                conn.execute("ALTER TABLE users ADD COLUMN lang TEXT")

    def _connect(self) -> sqlite3.Connection:
        return sqlite3.connect(self.path)

    def _upsert(self, chat_id: int, reporter_id: str) -> None:
        with self._connect() as conn:
            conn.execute(
                "INSERT INTO users (chat_id, reporter_id) VALUES (?, ?) "
                "ON CONFLICT(chat_id) DO UPDATE SET reporter_id = excluded.reporter_id",
                (chat_id, reporter_id),
            )

    def _set_lang(self, chat_id: int, reporter_id: str, lang: str) -> None:
        with self._connect() as conn:
            conn.execute(
                "INSERT INTO users (chat_id, reporter_id, lang) VALUES (?, ?, ?) "
                "ON CONFLICT(chat_id) DO UPDATE SET reporter_id = excluded.reporter_id, lang = excluded.lang",
                (chat_id, reporter_id, lang),
            )

    def _get_lang(self, chat_id: int) -> str | None:
        with self._connect() as conn:
            row = conn.execute("SELECT lang FROM users WHERE chat_id = ?", (chat_id,)).fetchone()
            return row[0] if row else None

    def _all(self) -> list[tuple[int, str, str | None]]:
        with self._connect() as conn:
            return list(conn.execute("SELECT chat_id, reporter_id, lang FROM users"))

    def _delete(self, chat_id: int) -> None:
        with self._connect() as conn:
            conn.execute("DELETE FROM users WHERE chat_id = ?", (chat_id,))

    async def save_user(self, chat_id: int, reporter_id: str) -> None:
        await asyncio.to_thread(self._upsert, chat_id, reporter_id)

    async def set_lang(self, chat_id: int, reporter_id: str, lang: str) -> None:
        await asyncio.to_thread(self._set_lang, chat_id, reporter_id, lang)

    async def get_lang(self, chat_id: int) -> str | None:
        return await asyncio.to_thread(self._get_lang, chat_id)

    async def users(self) -> list[tuple[int, str, str | None]]:
        return await asyncio.to_thread(self._all)

    async def remove_user(self, chat_id: int) -> None:
        await asyncio.to_thread(self._delete, chat_id)
