# CLAUDE.md — INNOFEST Qyzylorda 2026 · AI Software · Smart City

> Every Claude Code session in this project reads this file. There is one developer,
> but several sessions may run in parallel. Change §2 "Fixed decisions" only with the
> user's permission. Talk to the user in Kazakh.

## 0. Top rules

1. **Deadline: 2026-12-05, 09:00.** Submit the form **by 08:30**. No functional changes are allowed after 09:00.
2. **The demo must be reachable over the internet** (localhost is not accepted). Deploy early, and redeploy after every major change.
3. **At least one core feature must work end to end**: a judge enters data, presses a button, and sees the AI result.
4. Use **open or synthetic** data only. No real people's personal data.
5. The app has an **"About the project"** page ("Жоба туралы") that separates: what was taken ready-made, what the AI does, and what we built ourselves (§10).
6. **Stability beats feature count.** Never show an unfinished feature in the demo; hide it.
7. **The project idea is not fixed yet (§3).** Write no domain-specific code until the user describes it.

## 1. Hackathon context

- INNOFEST QYZYLORDA 2026, section 1 "AI Software — Digital services for a smart city", direction **"Ақылды қала" (Smart City)**. Examples: categorizing 109 hotline appeals, showing recurring problems on a map, a digital directory for districts and villages.
- Rules: `Секция тақырыптары.pdf` (pages 2–4).
- Concrete competition task (posted in the section's WhatsApp chat): _not added yet_
- Defense: Dec 5, 10:00–14:00. 3 minutes for pitch and demo, 2 minutes for Q&A. If the venue internet fails, a backup video is shown.
- Scoring (5 × 10 = 50 points): innovation; level of AI usage; technical implementation (works, stable); practical value; presentation.

## 2. Fixed decisions (2026-12-04)

- Platform: **web + mobile**. A Telegram bot is built only if time remains (§8).

| Layer | Technology |
|---|---|
| Backend | Python 3.12+, FastAPI, Pydantic v2, SQLAlchemy 2.0 |
| Database | PostgreSQL 16 |
| Web | React + Vite + TypeScript, plain CSS (CSS Modules) |
| Mobile | React Native (Expo) + TypeScript |
| Bot (optional) | Python, aiogram 3 |

- Do not add Tailwind or a UI kit (MUI, Ant, etc.) without the user's permission.
- AI provider: _not decided_. The API key lives only in a backend env variable and is never exposed to clients.
- Hosting: _not decided_. Watch out for free-tier sleep mode: the demo link must keep working until judging ends.
- UI language: Kazakh. Code, identifiers and commit messages: English.

## 3. Idea

_The user will describe it later._ Once fixed, fill in: the problem, the users, the core feature (demo script), the AI's role, extra features.

## 4. Repository layout

```
project_2/
├── CLAUDE.md
├── docs/
│   └── API.md            # API contract: web, mobile and bot rely on it
├── backend/              # FastAPI
│   ├── app/
│   │   ├── main.py
│   │   ├── db.py
│   │   ├── api/          # routers
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Pydantic schemas
│   │   └── services/     # business logic, AI (ai.py)
│   ├── seed.py           # synthetic data
│   ├── requirements.txt
│   └── .env.example
├── web/                  # React + Vite
├── mobile/               # Expo
├── bot/                  # (optional) aiogram
└── docker-compose.yml    # local Postgres
```

## 5. Parallel session rules

- Each session works in one area only: `backend/`, `web/`, `mobile/` or `bot/`. Do not edit files in another area; if a change is needed there, tell the user.
- Shared files:
  - `CLAUDE.md`: changed only with the user's permission. Exception: any session may append lines to §9 and §10.
  - `docs/API.md`: written only by the backend session; the others read it.
  - `docker-compose.yml`: changed only by the backend session.
- When the API changes, update `docs/API.md` first, then the code. For a breaking change (removing or renaming a field), warn the user: web and mobile will need updating too.
- At the start of a session, read `docs/API.md` and §9 "Current status".
- Only the backend session changes the database schema.
- Add dependencies only in your own area (`backend/requirements.txt`, `web/package.json`, `mobile/package.json`).
- Git: branch `main`. Each session commits only its own folder (`git add backend/`; never `git add -A`). Commit small and often so parallel sessions don't collide. Never commit `.env` files.

## 6. Conventions

**Local ports:** backend 8000, web 5173, Postgres 5432, Expo 8081.

**API**
- Prefix `/api/v1`, JSON, field names in `snake_case`.
- Error format: FastAPI default, `{"detail": "..."}`.
- Swagger at `/docs`. Health check: `GET /api/health` → `{"status": "ok"}`.
- CORS: the web domain and localhost.
- Avoid authentication if possible. If it is needed, add a "Log in as demo" button: judges must be able to get in without registering.

**Env variables** (`.env` is never committed; each area has a `.env.example`)
- backend: `DATABASE_URL`, `CORS_ORIGINS`, AI key (name set once the provider is chosen)
- web: `VITE_API_URL`
- mobile: `EXPO_PUBLIC_API_URL`

**Backend**
- Use `.venv` and `requirements.txt`.
- No Alembic: tables are created with `create_all` and filled by `seed.py`. The data is synthetic, so the database can be rebuilt at any time.
- All AI calls live in `app/services/ai.py` only. Always add a timeout and a fallback: if the AI API fails, the demo must not crash.
- Prefer structured AI output (JSON schema).

**Web and mobile**
- TypeScript, function components and hooks.
- All API calls go through one place: `src/api/` (client and types). Types follow `docs/API.md`.
- Web styles use CSS Modules; mobile uses `StyleSheet`. Both share one palette: web `src/styles/tokens.css`, mobile `src/theme.ts`.
- All UI text is in Kazakh.
- Always show loading, error and empty states: no blank white screens in the demo.

## 7. Deployment and demo

- GitHub (private): https://github.com/nurk3ldi/innofest-smart-city — remote `origin`, branch `main`.
- Once hosting is chosen, fill in: web URL, API URL, mobile (APK link or Expo Go QR).
- The web version is the main demo, because judges can open it from any device. For mobile, prepare an APK or Expo Go link and a video.
- Before submitting, test the core feature in incognito mode and from another device (a phone).
- Record a 1–2 minute backup video of the core scenario.

## 8. Timeline

| Time | Task |
|---|---|
| 15:00–17:00 | Fix the idea and task, project skeleton, first deploy (health check reachable online) |
| 17:00–23:00 | Core feature: backend + web |
| 23:00–03:00 | Mobile, extra features |
| 03:00–05:00 | Design, "About the project" page, synthetic data |
| 05:00–07:00 | Testing, video, presentation |
| **07:00** | **Feature freeze: bug fixes only** |
| 07:00–08:30 | Final check, **submit the form** |

The Telegram bot is built only if the core feature and mobile are done by 03:00.

## 9. Current status

_Line format: `time — area — what was done / what is in progress`. Append new lines at the end._

- 2026-12-04 15:00 — planning — Stack and rules fixed. Waiting for the idea and the WhatsApp task. No code yet.

## 10. Contribution log (for the "About the project" page)

_When you add a ready-made library, model or template, note it here._

- **Ready-made:** FastAPI, React, React Native (Expo), PostgreSQL, …
- **What the AI does (inside the product):** _to be filled once the idea is fixed_
- **Built by us:** _to be filled_
- **AI help in development:** part of the code was written with Claude Code (the rules require this to be disclosed).
