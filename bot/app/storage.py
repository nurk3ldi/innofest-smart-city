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

    def _connect(self) -> sqlite3.Connection:
        return sqlite3.connect(self.path)

    def _upsert(self, chat_id: int, reporter_id: str) -> None:
        with self._connect() as conn:
            conn.execute(
                "INSERT INTO users (chat_id, reporter_id) VALUES (?, ?) "
                "ON CONFLICT(chat_id) DO UPDATE SET reporter_id = excluded.reporter_id",
                (chat_id, reporter_id),
            )

    def _all(self) -> list[tuple[int, str]]:
        with self._connect() as conn:
            return list(conn.execute("SELECT chat_id, reporter_id FROM users"))

    def _delete(self, chat_id: int) -> None:
        with self._connect() as conn:
            conn.execute("DELETE FROM users WHERE chat_id = ?", (chat_id,))

    async def save_user(self, chat_id: int, reporter_id: str) -> None:
        await asyncio.to_thread(self._upsert, chat_id, reporter_id)

    async def users(self) -> list[tuple[int, str]]:
        return await asyncio.to_thread(self._all)

    async def remove_user(self, chat_id: int) -> None:
        await asyncio.to_thread(self._delete, chat_id)
