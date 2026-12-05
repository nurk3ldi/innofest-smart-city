# CLAUDE.md — INNOFEST Qyzylorda 2026 · AI Software · Smart City

> Every Claude Code session in this project reads this file. There is one developer,
> but several sessions may run in parallel. Change §2 "Fixed decisions" only with the
> user's permission. Talk to the user in Kazakh. **While coding, keep replies to the
> user very short** (what was done + what's next, a few lines).

## 0. Top rules

1. **Deadline: 2026-12-05, 09:00.** Submit the form **by 08:30**. No functional changes are allowed after 09:00.
2. **The demo must be reachable over the internet** (localhost is not accepted). Deploy early, and redeploy after every major change.
3. **At least one core feature must work end to end**: a judge enters data, presses a button, and sees the AI result.
4. Use **open or synthetic** data only. No real people's personal data.
5. The app has an **"About the project"** page ("Жоба туралы") that separates: what was taken ready-made, what the AI does, and what we built ourselves (§10).
6. **Stability beats feature count.** Never show an unfinished feature in the demo; hide it.
7. **Git: commit after every added feature; `git push` only when the user explicitly says so.**
8. **Web first.** Build and finish the web service (desktop + PWA) before anything else. React Native mobile and the Telegram bot come only after the web is done.

## 1. Hackathon context

- INNOFEST QYZYLORDA 2026, section 1 "AI Software — Digital services for a smart city", direction **"Ақылды қала" (Smart City)**. Examples: categorizing 109 hotline appeals, showing recurring problems on a map, a digital directory for districts and villages.
- Rules: `Секция тақырыптары.pdf` (pages 2–4).
- Concrete competition task (posted in the section's WhatsApp chat): _not added yet_
- Defense: Dec 5, 10:00–14:00. 3 minutes for pitch and demo, 2 minutes for Q&A. If the venue internet fails, a backup video is shown.
- Scoring (5 × 10 = 50 points): innovation; level of AI usage; technical implementation (works, stable); practical value; presentation.

## 2. Fixed decisions (2026-12-04)

- Platform, in this order: **1) web service — desktop + PWA** (responsive, installable, works on a phone browser with camera and GPS); **2) React Native mobile** — only after the web is finished; **3) Telegram bot** — only if time remains (§8).

| Layer | Technology |
|---|---|
| Backend | Python 3.12+, FastAPI, Pydantic v2, SQLAlchemy 2.0 |
| Database | PostgreSQL 16 |
| Web | React + Vite + TypeScript, plain CSS (CSS Modules) |
| Mobile | React Native (Expo) + TypeScript |
| Bot (optional) | Python, aiogram 3 |

- Do not add Tailwind or a UI kit (MUI, Ant, etc.) without the user's permission.
- AI: **Claude API** (Anthropic Python SDK `anthropic`), model `claude-opus-5-5`, `output_config.effort="low"` (fast enough for a live demo), structured output via `client.messages.parse(..., output_format=PydanticModel)`, server-side refusal fallbacks (`betas=["server-side-fallback-2026-07-01"]`, `fallbacks="default"`). Async client with a ~45 s timeout. Key: `ANTHROPIC_API_KEY`, server env only, never exposed to clients.
- Hosting: **Railway**, one service: a Docker image where FastAPI serves both `/api/*` and the built web app (one URL, no CORS issues) + Railway Postgres. Free-tier sleep is not an issue there.
- UI language: Kazakh. Code, identifiers and commit messages: English.

## 3. Idea (fixed 2026-12-04)

**Name: Snappo** (fixed 2026-12-04, replaces "Aiqala": a mentor noted ~11 similar projects named with AI/qala-style compounds; Snappo = "snap" a photo → it gets fixed. snapo.com is taken by a toy brand, snappo.ai is an unrelated AI mockup tool; snappo.com / snappo.kz looked unregistered on 2026-12-04, not verified with a registrar). Written "Snappo" in text. **Logo: "Сыр" wave** (one curve of the Syr Darya, `web/src/components/Logo.tsx`, variant 7 in `design/logo/minimal.html`), shown without a tile next to the name.

**Core differentiator (fixed 2026-12-04 after mentor feedback: ~11 teams build the same "photo → AI → route" app, so routing is now only the base).** Snappo is a **citizen audit of city repairs**. Big problem: organizations close complaints as "done" while nothing is fixed, and contractors patch the same spot again and again with budget money, although contracts carry a warranty period (Mintrans: 3–6 years after medium repair, 4–8 after capital; defects found inside the warranty must be fixed at the contractor's own cost; exact terms are per contract — say "the warranty period in the contract" in the pitch, no exact numbers as law). Snappo: when an organization resolves an issue it records the **contractor** and the **warranty end date**; when a new report comes within the warranty at the same spot and category, Snappo flags a **warranty case** ("кепілдік жағдайы"), links the previous fix (date, contractor, before/after photos), the AI confirms in the same analysis call that the new photo shows the defect returning at the repaired spot, and the formal letter demands a warranty repair at the contractor's cost. The akimat sees a **contractor quality rating** (fixes, recurrences inside warranty). Pitch line: «Қала бір шұңқырды үш рет жамайды. Snappo оны бірінші рет көрсетеді.» **AI in the pitch = 2 pillars only** (mentor: too many AI features make the project messy): (1) photo understanding (type, severity, organization, formal letter — one call), (2) repair audit (fix verification + warranty recurrence). The city brief / digest stay in the app but are not pitched. **Repair report** (fixed 2026-12-04, mentor-backed): when an organization resolves an issue, Snappo auto-builds a «Жөндеу жұмысы туралы есеп» (before/after photos, contractor, dates, warranty, status history, citizen confirmation, AI text written inside the same fix-verification call — no extra AI call); its own page with «PDF жүктеу» (browser print). Pitched as the output of pillar (2), not a third AI feature. Built together with the organization panel. Akimat period report per contractor — only if time remains. "Whom to report to" is the secondary problem.

**Problem.** Residents see city problems (potholes, broken street lights, overflowing garbage, water leaks, open manholes…) but don't know whom to report them to or how to file a complaint with the responsible organization.

**Solution.** A resident takes a photo (or video) of the problem, the location is pinned by GPS, adds a short text and submits. **The AI figures out the rest**: what the problem is, how dangerous it is, and which organization is responsible. The problem appears on the public city map. A moderator reviews it and routes it to the organization. When the organization fixes it, the resident gets a notification and the problem moves to "resolved" on the map.

**Old pitch line (secondary now):** "You just take a photo — the AI knows whom to send it to."

**Roles**
- **Citizen** (азамат): submits problems, sees the map, tracks the status of their reports, confirms or disputes a fix, "I saw it too" on existing problems.
- **Moderator** (бақылаушы, akimat dispatcher): reviews new reports, accepts or corrects the AI suggestion, routes to an organization, rejects spam with a reason.
- **Organization** (мекеме): sees reports routed to it, sets "in progress", marks "resolved" with an "after" photo.
- **Auth (fixed 2026-12-05, replaces the old "no real auth" rule):** staff roles log in. **Moderator** and **organization** users have accounts (email + password, `users` table, role `moderator` / `organization` / `admin`, organization link), session in an HttpOnly cookie; `/moderation/*` needs a moderator, `/organizations/{slug}/*` needs a user of that organization (admin passes everywhere). The login page has **«Демо ретінде кіру»** buttons (demo moderator, demo organization) so judges get in without a password. **Citizens stay anonymous** (random device UUID in localStorage, no registration, no personal data). Registration, profile, password change, email change come after the hackathon; the schema is ready for them; don't show unfinished parts.

**Status lifecycle:** `new` → `assigned` → `in_progress` → `resolved` | `rejected` (with reason, from `new`/`assigned`). A citizen who disputes a fix → back to `assigned`. AI-flagged `new` issues are hidden from the public map until a moderator acts. The citizen sees the status as a timeline.

**AI features** (the core differentiator vs eOtinish / 109)
1. **Photo analysis** — detect problem type, severity, and the responsible organization from the photo + text. The citizen never picks a category.
2. **Formal complaint draft** — turn the citizen's casual text into a formal appeal addressed to the organization.
3. **Duplicate merging** — reports of the same problem nearby are merged into one issue with a "N people confirmed" counter that raises priority.
4. **Fix verification** — compare the "before" and "after" photos to confirm the problem is really fixed (blocks fake closures).
5. **Spam / invalid photo filtering** — helps the moderator.

**Map:** resolved problems are not deleted — hidden by default, visible with a "Resolved" filter, with before/after photos.

**Priorities**

| Priority | Feature |
|---|---|
| **Must** | Citizen: photo + GPS + text → AI analysis (1, 2) → problem on the map |
| **Must** | Moderator (web): confirm/correct the AI suggestion, route to an organization |
| **Must** | Organization (web): mark resolved with an "after" photo → in-app notification to the citizen; status timeline |
| **Should** | Duplicate merging (3), fix verification (4), spam filter (5), "I saw it too", citizen confirm/dispute, stats dashboard for the akimat |
| **Could** | Video analysis (video is stored, not analyzed, at first), voice input, web push notifications |

**Demo script (3 min):** judge takes a photo on their phone → AI fills in type, organization and severity → the problem appears on the map → switch to Moderator, route it → switch to Organization, upload an "after" photo → AI confirms the fix → the citizen gets a notification.

## 4. Repository layout

```
project_2/
├── CLAUDE.md
├── README.md
├── Dockerfile            # builds web, serves it from FastAPI (Railway)
├── railway.json
├── docker-compose.yml    # local Postgres on port 5433
├── docs/
│   └── API.md            # API contract: web, mobile and bot rely on it
├── server/               # FastAPI (shared backend for web, mobile, bot)
│   ├── app/
│   │   ├── main.py       # app, lifespan (create tables + seed), SPA serving
│   │   ├── config.py
│   │   ├── db.py
│   │   ├── models.py     # SQLAlchemy models
│   │   ├── schemas.py    # Pydantic schemas
│   │   ├── catalog.py    # categories, organizations, statuses, severities
│   │   ├── seed.py       # organizations + demo issues; `python -m app.seed` resets the DB
│   │   ├── api/          # routers
│   │   └── services/     # issues.py (lifecycle), ai.py (Claude), media.py
│   ├── requirements.txt
│   └── .env.example
├── web/                  # React + Vite
├── mobile/               # Expo (later)
└── bot/                  # (optional) aiogram
```

## 5. Parallel session rules

- Each session works in one area only: `server/`, `web/`, `mobile/` or `bot/`. Do not edit files in another area; if a change is needed there, tell the user.
- Shared files:
  - `CLAUDE.md`: changed only with the user's permission. Exception: any session may append lines to §9 and §10.
  - `docs/API.md`: written only by the server session; the others read it.
  - `docker-compose.yml`: changed only by the server session.
- When the API changes, update `docs/API.md` first, then the code. For a breaking change (removing or renaming a field), warn the user: web and mobile will need updating too.
- At the start of a session, read `docs/API.md` and §9 "Current status".
- Only the server session changes the database schema.
- Add dependencies only in your own area (`server/requirements.txt`, `web/package.json`, `mobile/package.json`).
- Git: branch `main`. Commit after every added feature; **push only when the user says so**. Each session commits only its own folder (`git add server/`; never `git add -A`). Commit small and often so parallel sessions don't collide. Never commit `.env` files.

## 6. Conventions

**Local ports:** server 8000, web 5173, Postgres 5433 (docker compose; 5432 is taken by a system Postgres), Expo 8081.

**Run locally**
- db: `docker compose up -d db`
- server: `cd server && .venv/bin/fastapi dev app/main.py` (first time: `uv venv .venv && uv pip install -p .venv -r requirements.txt`)
- web: `cd web && npm run dev` — Vite proxies `/api` to `localhost:8000`
- prod-like: `cd web && npm run build`, then `cd server && WEB_DIST=../web/dist .venv/bin/uvicorn app.main:app` serves web + API on one port

**No code comments** — the user asked for none.

**API**
- Prefix `/api/v1`, JSON, field names in `snake_case`.
- Error format: FastAPI default, `{"detail": "..."}`.
- Swagger at `/docs`. Health check: `GET /api/health` → `{"status": "ok"}`.
- CORS: the web domain and localhost.
- Auth only for staff (see §3); always keep the «Демо ретінде кіру» buttons: judges must be able to get in without registering. Passwords are hashed with stdlib `scrypt`; never log or echo them.

**Env variables** (`.env` is never committed; each area has a `.env.example`)
- server: `DATABASE_URL`, `CORS_ORIGINS`, `ANTHROPIC_API_KEY`, `WEB_DIST` (path to built web app, optional)
- web: `VITE_API_URL`
- mobile: `EXPO_PUBLIC_API_URL`

**Server (backend)**
- Use `.venv` and `requirements.txt`.
- No Alembic: tables are created with `create_all` and filled by `seed.py`. The data is synthetic, so the database can be rebuilt at any time.
- All AI calls live in `app/services/ai.py` only. Always add a timeout and a fallback: if the AI API fails, the demo must not crash.
- Prefer structured AI output (JSON schema).
- Media (photos, videos) are stored in Postgres (`bytea`) and served by the API — no external storage, nothing lost on redeploy. Photos are compressed on the client before upload (max side 1600 px, JPEG); video limit 20 MB.

**Web and mobile**
- TypeScript, function components and hooks.
- All API calls go through one place: `src/api/` (client and types). Types follow `docs/API.md`.
- Web styles use CSS Modules; mobile uses `StyleSheet`. Both share one palette: web `src/styles/tokens.css`, mobile `src/theme.ts`.
- All UI text is in Kazakh.
- Always show loading, error and empty states: no blank white screens in the demo.

**Web specifics**
- Mobile-first responsive layout that also looks good on desktop (judges may open it on a laptop or a phone).
- PWA via `vite-plugin-pwa`: manifest, icons, service worker, installable.
- Map: `react-leaflet` + OpenStreetMap tiles (CSS grayscale filter; CARTO now needs an API key), centered on Kyzylorda (44.8528, 65.5089).
- Routing: `react-router`.
- Camera: `<input type="file" accept="image/*" capture="environment">`; location: browser Geolocation API (needs HTTPS in production) with a manual "pick on map" fallback.

## 7. Deployment and demo

- GitHub (private): https://github.com/nurk3ldi/innofest-smart-city — remote `origin`, branch `main`.
- Production (Railway, project «snappo»): web + API https://snappo-production.up.railway.app (health: https://snappo-production.up.railway.app/api/health). Mobile (Expo Go): EXPO_PUBLIC_API_URL=https://snappo-production.up.railway.app.
- The web PWA is the main demo: judges open it from any device, nothing to install. If the React Native app gets built later, add an APK or Expo Go link and a video.
- Before submitting, test the core feature in incognito mode and from another device (a phone).
- Record a 1–2 minute backup video of the core scenario.

## 8. Timeline

| Time | Task |
|---|---|
| 15:30–17:30 | Skeleton (server + web PWA), first deploy (health check reachable online) |
| 17:30–23:00 | Citizen flow: photo + GPS + text → AI analysis → map |
| 23:00–02:00 | Moderator and organization panels, statuses, notifications |
| 02:00–04:00 | "Should" features: duplicates, fix verification, stats |
| 04:00–05:00 | Design polish, "About the project" page, synthetic data |
| 05:00–07:00 | Testing (incognito, phone), video, presentation |
| **07:00** | **Feature freeze: bug fixes only** |
| 07:00–08:30 | Final check, **submit the form** |

React Native mobile and the Telegram bot are built only if the web service is finished early.

## 9. Current status

_Line format: `time — area — what was done / what is in progress`. Append new lines at the end._

- 2026-12-04 15:00 — planning — Stack and rules fixed. Waiting for the idea and the WhatsApp task. No code yet.
- 2026-12-04 15:20 — planning — Idea fixed (§3). Web first (desktop + PWA).
- 2026-12-04 15:30 — planning — AI = Claude, hosting = Railway (single service).
- 2026-12-04 16:00 — server + web — Skeleton: FastAPI `/api/health`, React (Vite + TS) blank white page, dev proxy, prod SPA serving. No DB yet.
- 2026-12-04 17:30 — server — Server complete: DB models, full API (citizen/moderator/organization/stats/media, see docs/API.md), Claude AI service, duplicate merging, seed, Dockerfile + railway.json. AI not yet tested with a real key.
- 2026-12-04 18:30 — web — Report page `/report` built per design/report (tokens.css palette «Сигнал», Geologica). Server: optional `address` field for typed location (GPS fallback → city center).
- 2026-12-04 21:15 — server + web — Home side panel: «Қала бүгін» (AI city brief, `GET /stats/city`, model `claude-haiku-5-5` for this feature only, one shared text regenerated at most every 2 h) and «Жақын маңда» (3 nearest open issues). Seed: resolved pothole demo issue with real before/after photos.
- 2026-12-05 00:37 — bot — Telegram citizen bot (submit: album 1–5 photos + required location + optional text; my issues; status notifications every 60 s), aiogram 3 polling, `bot/Dockerfile` for a separate Railway service (root `bot/`). Needs BOT_TOKEN + production API_URL.
- 2026-12-05 01:03 — bot — Added: my issues as inline list + issue detail/photos, confirm/dispute a fix, typed address fallback (Telegram Desktop has no location button), bot description + `bot/assets/` avatar and description picture. Tested only against a no-AI local server. Pending, at deploy time: Railway service (root `bot/`, Volume `/data`), production API_URL, one real AI submission test, then stop the local bot.
- 2026-12-05 01:30 — mobile — Expo SDK 58 + TypeScript skeleton in `mobile/` (citizen app): blank white App, `src/api` client + types (citizen endpoints from docs/API.md, multipart submit with file URIs, 90 s timeout), `src/reporter.ts` (UUID in AsyncStorage), `src/theme.ts` palette, `EXPO_PUBLIC_API_URL`. No screens/navigation yet (Expo Router planned).
- 2026-12-05 03:40 — server + web — New staff role **akimat** (demo «Әкімдік», `/akimat`): full stats (organizations, moderator, contractors, categories), read-only review of all issues, internal remarks to the moderator or an organization; they answer in «Әкімдік ескертулері», the akimat accepts/closes. Remarks are never shown to citizens.
- 2026-12-05 04:00 — server + web — **Admin** panel (demo «Әкімші», `/admin`): staff accounts (create, role/organization, block, password; demo accounts protected), organizations + category routing (which org the AI suggests), audit log of every change (middleware), demo data reset. Staff map («Карта») for moderator, organization and akimat.
- 2026-12-05 04:15 — web — Theme switch (warm grey / dark, localStorage) in staff profile and citizen profile menu. PWA: vite-plugin-pwa manifest (start `/home`, shortcuts report/my), icons, service worker (offline shell, OSM tile / media / font cache), install button for citizens; server sends no-cache for index.html, sw.js, manifest.
- 2026-12-05 04:35 — web — Motion pass (Apple / Emil Kowalski rules, `web/src/styles/motion.css`): ease + duration tokens, scale press feedback on every button, popovers pop from their trigger, iOS drawer curve, staggered page/section entrances, view-transition crossfade for theme switch and citizen nav, reduced-motion fallbacks, no iOS input zoom / tap flash.
- 2026-12-05 05:10 — web — New landing `/` (Vercel-style in our glass design): hero + app screenshot, live /stats numbers, 3 steps, AI 2 pillars bento, repair audit + contractor rating, role tabs, map, FAQ, CTA, footer; scroll reveals, reduced-motion fallback. Screenshots in `web/public/images/landing/` (our UI, demo data). Old `components/Header` removed.
- 2026-12-05 05:50 — server + web + mobile — **Citizen accounts** (replaces «citizens stay anonymous», asked by the user): role `citizen`, `users.reporter_id`, `POST /auth/citizen/register|login` (cookie + bearer token); the device's anonymous reports/confirmations/notifications move to the account. Web PWA: optional, `/account` + profile menu block. Mobile (Expo Router): sign-up required; welcome, auth, home (map, «Қала бүгін», nearby), report (camera/gallery ≤5, GPS or address → AI result), my issues, issue detail (confirm/dispute fix, timeline), notifications, profile. Checked: tsc, expo-doctor, android export; not yet run on a real phone.
- 2026-12-05 06:20 — desktop — Electron staff app `desktop/` (moderator, organization, akimat, admin): loads the web staff panels from the server (`SNAPPO_URL` / config.json / package.json `snappo.url`), citizen pages blocked, external links in the browser, Kazakh menu (print = PDF), offline screen, kept session + window bounds, single instance. `npm run dist:linux` builds an AppImage (tested), win/mac configs ready. Set the production URL before building.
- 2026-12-05 06:55 — server + web + mobile + desktop — **Password reset by email**: 6-digit code (15 min, 5 attempts, single use, ends all sessions, demo accounts excluded). Railway Hobby blocks SMTP, so mail goes over an HTTPS API: `EMAIL_PROVIDER=brevo|resend`, `EMAIL_API_KEY`, `EMAIL_FROM` (verified sender); `EMAIL_DEV_LOG=1` logs the code locally. Web `/reset` (links on /login and /account), mobile `reset` screen, desktop allows /reset.
- 2026-12-05 07:20 — security — OWASP API Top 10 test (local): role checks, BOLA, mass assignment, brute force, uploads, SQLi, CORS, deps, secrets pass. Fixed: bot reporter id = HMAC(REPORTER_SECRET), demo admin read-only, security headers (nosniff, DENY, CSP frame-ancestors, HSTS on HTTPS), escaped name in reset email, citizen text tagged as data in AI prompts.
- 2026-12-05 07:50 — deploy — Railway: project «snappo» (Postgres + service from GitHub main, Dockerfile), domain https://snappo-production.up.railway.app. Checked on prod: 37 pages, demo logins, HSTS/secure cookie, demo admin read-only, AI city brief live. VPS option in deploy/vps (not used).
- 2026-12-05 08:00 — deploy — Telegram bot on Railway (service «bot», volume /data, uploaded from a copy of bot/ because the repo root Dockerfile is the server's); local bot stopped. Desktop 1.0.0 (Windows zip, Linux AppImage, prod URL) in GitHub Release v1.0.0, download buttons on the landing (#desktop).

## 10. Contribution log (for the "About the project" page)

_When you add a ready-made library, model or template, note it here._

- **Ready-made:** FastAPI, SQLAlchemy, Pillow, Anthropic SDK, React, Vite, React Router, Leaflet + react-leaflet, OpenStreetMap tiles, PostgreSQL, …
- **What the AI does (inside the product):** Claude classifies a photo + text (category, severity, responsible organization, spam flag), writes the formal complaint, verifies fixes by comparing before/after photos, writes the akimat digest.
- **Built by us:** issue lifecycle and roles, duplicate merging (geo radius + category), priority score, notifications, stats, seed data, UI.
- **Photos:** landing hero `web/public/images/hero.jpg` — «Kyzylorda Central Square», Wikimedia Commons, CC BY-SA 4.0 (temporary).
- **Photos:** seed demo issue `server/app/demo_media/` — before: «A pothole in Dilova Street in Kyiv» (Wikimedia Commons, CC0); after: «Patched asphalt … Lochatong Road, Ewing Township» (Wikimedia Commons, CC BY-SA 4.0).
- **Photos:** demo citizen issues `server/app/demo_media/` — Wikimedia Commons, 1280 px copies: `light1.jpg` «Damaged public street light, Feijenoord, Rotterdam (2021) 05.jpg» (Donald Trung Quoc Don (Chữ Hán: 徵國單), CC BY-SA 4.0); `garbage1.jpg` «Overflowing garbage.jpg» (Microrao, CC BY-SA 4.0); `garbage2.jpg` «Overflowing garbage bin in Helsinki, Finland, 2019.jpg» (Ilkka Jukarainen, CC BY-SA 2.0); `leak1.jpg` «A photo of a water leak on Camberwell Place 2022-10-08 10.jpg» (Thomas Booker (CoderThomasB), CC BY-SA 4.0); `leak2.jpg` «A photo of a water leak on Camberwell Place 2022-10-08 7.jpg» (Thomas Booker (CoderThomasB), CC BY-SA 4.0); `tree1.jpg` «Fallen Tree in Dormer Place, Leamington Spa (1).jpg» (Vauxford, CC BY-SA 4.0); `walk1.jpg` «Damaged sidewalk in Montevideo - 01.jpg» (NaBUru38, CC BY-SA 4.0); `walk2.jpg` «Damaged sidewalk in Montevideo - 02.jpg» (NaBUru38, CC BY-SA 4.0); `dump1.jpg` «Fly tipping near High Beech, Essex.jpg» (The wub, CC BY-SA 4.0); `main1.jpg` «Burst water main near Dorton - geograph.org.uk - 4245404.jpg» (Bikeboy, CC BY-SA 2.0); `manhole1.jpg` «Open Manhole - New Orleans September 2020.jpg» (Bart Everson, CC BY 2.0).
- **Photos:** seed issue templates `server/app/demo_media/` — Wikimedia Commons, 1280 px copies: `kerb1.jpg` «Broken Plastic Kerb - geograph.org.uk - 4383022.jpg» (Keith Evans, CC BY-SA 2.0); `lamp2.jpg` «Apollostraat broken street light 'In behandeling bij de gemeente Rotterdam', Hillegersberg, Rotterdam (2020) 01.jpg» (Donald Trung Quoc Don (Chữ Hán: 徵國單), CC BY-SA 4.0); `flood1.jpg` «Flooded road - geograph.org.uk - 6929013.jpg» (Richard Sutcliffe, CC BY-SA 2.0); `signal1.jpg` «UK Traffic Lights Not Working With A Traffic Light Out Of Order Sign - geograph.org.uk - 6106908.jpg» (Gary, CC BY-SA 2.0); `shelter1.jpg` «Damaged Bus Stop Shelter - Montreal (26384602965).jpg» (Coastal Elite from Halifax, Canada, CC BY-SA 2.0); `swing1.jpg` «Unchained swing, Provenierswijk, Rotterdam (2023) 02.jpg» (Donald Trung Quoc Don (Chữ Hán: 徵國單), CC BY-SA 4.0); `bench1.jpg` «Broken Bench (20949764078).jpg» (Rob Swystun from Winnipeg, Canada, CC BY 2.0); `trench1.jpg` «A deeper trench - geograph.org.uk - 7712747.jpg» (Neil Owen, CC BY-SA 2.0).
- **AI help in development:** part of the code was written with Claude Code (the rules require this to be disclosed).
- 2026-12-04 17:15 — design — Design fixed: soft minimalism, "Сигнал" palette (black + lime #C6F135), font Geologica. Rules: nothing unrequested, symmetric layout, few icons, no noise. Prototypes in `design/` (colors/, fonts/, report/ = report page, desktop 2 equal columns + PWA mobile). Web must follow `design/report/`.
- 2026-12-04 17:30 — design — **Design changed (replaces the "Сигнал" line above).** Reference: `design/original-cd17a0ee8561acfb32ef764d26600919.webp` (dark "Channel Analytics" dashboard). Style: dark warm graphite background with soft orange/violet glow, frosted-glass panels (translucent white, backdrop blur, radius ~28–32px), large geometric display headings, white pill primary button, orange as the warm accent, thin lime-yellow lines for data, small colored chips. Icons: Hugeicons (`@hugeicons/react` + `@hugeicons/core-free-icons`, MIT). Map: dark tiles. Exact tokens and font are being fixed in `design/`.
- 2026-12-04 17:45 — design — Theme variant **A** chosen (`design/theme/`): mid warm grey glass background like the reference, white text, **white left sidebar**, orange glow, white primary button. Fonts: **Unbounded** (headings, numbers) + **Onest** (body), Google Fonts, both cover Kazakh letters.
- 2026-12-04 18:00 — design — **Radius rule (all UI, like the reference):** strongly rounded, soft corners everywhere. Outer frames 36px · big panels, drawer, sheets 28px · header 20px · cards 24px · inputs, buttons, icon buttons, nav pills 14px · chips 9px · avatar round. No sharp or small-radius corners. Header: floating white bar at the top, full width with 20px side gaps (phone: 10px), brand left, text nav center, bell + avatar right.
- 2026-12-04 18:20 — design — **Font: Montserrat only** (Google Fonts, weights 400–700) for the whole site, headings and body. Unbounded/Onest dropped: Unbounded lacks Kazakh letters (checked glyph by glyph; comparison in `design/font/`). Any new font must pass the Kazakh check: ӘәҒғҚқҢңӨөҰұҮүҺһІі.
- **Photos:** login background `web/public/images/login-bg.jpg` — «Night at Esil District, Astana (P1190721).jpg», Wikimedia Commons (Matti Blume, CC BY-SA 4.0), 1600 px copy.
- **Ready-made (web PWA):** vite-plugin-pwa + Workbox (service worker, offline cache).
- **Ready-made (bot):** aiogram 3 (Telegram Bot API framework), httpx, python-dotenv, SQLite.
- **Ready-made (mobile):** Expo (blank-typescript template, MIT), React Native, AsyncStorage, expo-crypto.
- **Ready-made (mobile screens):** Expo Router, react-native-maps (Google/Apple maps), expo-image-picker, expo-image-manipulator, expo-location, expo-secure-store, Hugeicons (react-native), Montserrat (@expo-google-fonts).
- **Ready-made (desktop):** Electron, electron-builder.
- **Ready-made (email):** Brevo / Resend transactional email HTTPS API (password reset codes).
- **Photos:** live demo before photo `server/app/demo_media/pothole_live_before.jpg` — synthetic: our composite of the hole from `pothole_before.jpg` (CC0) onto `pothole_after.jpg` (CC BY-SA 4.0); the live demo after photo is the unedited `pothole_after.jpg`.
