# Snappo Telegram bot

A simplified citizen-only Telegram bot. It talks to the same Snappo API as the web app, so reports sent from Telegram appear on the same map and in the same moderator queue.

- `/start` — greeting and main keyboard («📷 Шағым жіберу», «📋 Менің шағымдарым»)
- Submit: 1–5 photos (albums supported) → location (required) → optional text → `POST /api/v1/issues`
- `/my` — the citizen's issues (`GET /api/v1/my/issues`)
- Status notifications: every 60 s the bot polls `GET /api/v1/notifications` for each user and pushes unread items
- `/help`, `/cancel`

The citizen stays anonymous: `reporter_id = "tg-" + HMAC-SHA256(REPORTER_SECRET, telegram_user_id)[:40]` (Telegram ids are public, so the secret keeps the id unguessable; without `REPORTER_SECRET` the bot token is the key, and changing either one starts new reporter ids). The bot stores only `chat_id` + `reporter_id` (SQLite, `DB_PATH`).

## 1. Create the bot

1. Open [@BotFather](https://t.me/BotFather) → `/newbot` → pick a name and a username.
2. Copy the token into `bot/.env` as `BOT_TOKEN=...` (never commit it, never paste it in chats).
3. Optional: `/setdescription`, `/setuserpic` in @BotFather.

## 2. Run locally

```bash
cd bot
cp .env.example .env          # fill BOT_TOKEN, API_URL
uv venv .venv && uv pip install -p .venv -r requirements.txt
.venv/bin/python -m app
```

`API_URL` is the server root without `/api` (e.g. `http://localhost:8000`). Every report triggers a paid AI call on a server that has `ANTHROPIC_API_KEY`; for free testing run a server without the key:

```bash
cd server && ANTHROPIC_API_KEY= .venv/bin/uvicorn app.main:app --port 8020
```

and set `API_URL=http://localhost:8020`.

## 3. Deploy on Railway

1. In the same Railway project: **New → GitHub Repo** → this repo, **Root Directory** = `bot`. Railway builds `bot/Dockerfile`.
2. Variables: `BOT_TOKEN`, `REPORTER_SECRET` (long random value), `API_URL` = the public web/API URL (e.g. `https://<app>.up.railway.app`).
3. Optional: attach a Volume at `/data` and set `DB_PATH=/data/bot.sqlite3`, otherwise the user list (for notifications) is reset on every redeploy.
4. Run only **one** instance: Telegram polling allows a single consumer per token (stop the local bot when the Railway one runs).

## Env

| Name | Default | |
|---|---|---|
| `BOT_TOKEN` | — | from @BotFather, required |
| `API_URL` | `http://localhost:8000` | server root |
| `REPORTER_SECRET` | `BOT_TOKEN` | secret key for reporter ids; set a long random value once and never change it |
| `DB_PATH` | `data/bot.sqlite3` | SQLite file |
| `NOTIFY_INTERVAL` | `60` | seconds between notification polls |
