# API contract

Base URL: same origin as the web app (dev: Vite proxies `/api` → `localhost:8000`). Swagger: `/docs`.
All paths below are under `/api/v1` unless noted. JSON, `snake_case`. Errors: `{"detail": "..."}` (Kazakh text, safe to show to the user).

There is no auth (demo). The citizen is identified by `reporter_id` — a random UUID the client generates once and keeps in `localStorage`.

## Enums

- `status`: `new` Жаңа · `assigned` Мекемеге жіберілді · `in_progress` Жұмыста · `resolved` Шешілді · `rejected` Қабылданбады
- `severity`: `low` · `medium` · `high`
- `category`: `road` · `lighting` · `waste` · `water` · `heating` · `greenery` · `transport` · `hazard` · `other`
- event `actor`: `citizen` · `ai` · `moderator` · `organization`
- `citizen_feedback`: `confirmed` · `disputed` · `null`

Labels for all of them come from `GET /meta`; every issue also carries `status_label`, `category_label`, `severity_label`.

## Objects

**Organization** `{id, slug, name, description, color}`

**IssueOut** (lists, map)
```
id, status, status_label, category, category_label, severity, severity_label,
title, summary, lat, lng, address, photo_url, after_photo_url, organization: Organization|null,
reports_count, confirmations_count, priority, ai_flagged,
ai_status ("done"|"failed"), citizen_feedback,   // also in lists (moderator queue badges)
warranty_case (bool),             // new report at a spot fixed earlier, still under warranty
contractor, warranty_until,       // set when an organization resolves the issue (null otherwise)
created_at, updated_at, resolved_at
```

**IssueDetail** = IssueOut +
```
formal_text, video_url, suggested_organization: Organization|null,
ai_confidence, ai_flag_reason,
rejection_reason, resolution_note, fix_verified (bool|null), fix_comment,
warranty: Warranty|null,
events: [{status, status_label, actor, note, created_at}],   // timeline, oldest first
reports: [{id, text, photo_url, video_url, media: [Media], lat, lng, created_at}],
media: [Media]   // all photos/videos of all merged reports in upload order, no duplicates; media[0] is the cover (may be a video); the "after" photo is not in it
```

**Warranty** `{previous_issue_id, previous_title, fixed_at, contractor, warranty_until, before_photo_url, after_photo_url, ai_confirmed (bool|null), ai_comment}` — the earlier fix this issue repeats. On submit the server looks for a `resolved` issue with an active warranty within 40 m; the AI checks in the same analysis call that the same defect returned (`ai_confirmed`). If the AI says it is a different problem, no warranty link is made. If AI is unavailable, the link is kept with `ai_confirmed=null`. A warranty case is a new issue routed to the previous organization; `formal_text` demands a warranty repair at the contractor's cost.

**Media** `{url, kind: "photo"|"video"}`. `photo_url` = first photo (thumbnail for lists), `video_url` = first video. The client chooses the cover by sending it as the first file.

`*_url` fields are relative paths (`/api/v1/media/{id}`), usable directly in `<img src>`.

## Auth

Citizens are anonymous (`reporter_id`). Moderators and organization staff log in; the session is an HttpOnly cookie `snappo_session` (7 days, same origin, so `fetch` needs no extra options; with a separate `VITE_API_URL` use `credentials: "include"`).

- `GET /auth/demo-accounts` → `[{role, label, organization: Organization|null}]` — buttons for the login page («Демо ретінде кіру»), moderator first. Empty when demo login is off.
- `POST /auth/demo` `{role: "moderator"|"organization"|"akimat"|"admin", organization_slug?}` → `Me` + cookie — no password, for judges.
- `POST /auth/login` `{email, password}` → `Me` + cookie. 401 «Email немесе құпиясөз қате»; 429 after 5 failures in 5 min.
- `POST /auth/logout` → 204, clears the cookie.
- `GET /auth/me` → `Me` or 401 — call on load to know who is signed in.

**Me** `{id, email, full_name, role: "moderator"|"organization"|"akimat"|"admin"|"citizen", organization: Organization|null, is_demo, avatar_url, reporter_id: string|null}`

`POST /auth/login` returns 403 for a citizen account. Any session also works as `Authorization: Bearer <token>` (mobile app); `POST /auth/logout` accepts it too.

## Citizen accounts

Optional on the web PWA, required in the mobile app. A citizen account owns one `reporter_id`; after sign-in the client uses `Me.reporter_id` for every citizen call below.

- `POST /auth/citizen/register` `{full_name (2–200), email, password (8+), reporter_id?}` → 201 `{token, user: Me, merged}` + cookie. The device's `reporter_id` becomes the account's (if no account owns it yet). 409 «Бұл email тіркелген. Кіріңіз», 422 bad email.
- `POST /auth/citizen/login` `{email, password, reporter_id?}` → `{token, user: Me, merged}` + cookie. Reports, confirmations and notifications of the anonymous device `reporter_id` move to the account (`merged` = moved reports). 401 wrong password, 403 staff account.
- On sign-out the client must start a new random device `reporter_id`.

## Password reset (staff and citizens)

Email with a 6-digit code (HTTPS email API: Brevo or Resend; Railway Hobby blocks SMTP). Demo accounts can't be reset.

- `POST /auth/password/forgot` `{email}` → 202 `{detail}` — same answer whether the email exists or not. 503 when email is not configured.
- `POST /auth/password/reset` `{email, code: "123456", password (8+)}` → 204; ends every session of that user. 400 «Код қате немесе мерзімі өтіп кеткен» (15 min, 5 attempts).
- Server env: `EMAIL_PROVIDER` (`brevo` | `resend` | `apps_script`), `EMAIL_API_KEY`, `EMAIL_FROM` (verified sender), `EMAIL_FROM_NAME`. `apps_script` = free, sends from your own Gmail through a Google Apps Script web app (`docs/email-apps-script.gs`): `EMAIL_WEBHOOK_URL` = the web app URL, `EMAIL_API_KEY` = the shared secret written in the script. Local testing without a provider: `EMAIL_DEV_LOG=1` writes the code to the server log.

`/moderation/*` → 401 without a session, 403 unless `moderator`/`admin`. `/akimat/*` → 403 unless `akimat`/`admin`. `/admin/*` → 403 unless `admin`; the demo admin is read-only (403 on every non-GET `/admin/*` call). `/organizations/{slug}/*` → 401 / 403 unless the user belongs to that organization (`admin` passes). Everything else stays public. On 401 the web app sends the user to the login page.

## Health

`GET /api/health` → `{"status": "ok"}` (no `/v1`)

## Meta

- `GET /meta` → `{categories: [{code, name, organization_slug}], severities: [{code, name}], statuses: [{code, name}], organizations: [Organization]}`
- `GET /organizations` → `[Organization]`

## Citizen

- `GET /issues` → `[IssueOut]` — public map. Default: open issues (`new`, `assigned`, `in_progress`); AI-flagged `new` issues are hidden.
  Query: `include_resolved=true` adds `resolved`; `category=road`; `status=...` (repeatable, overrides the default).
- `GET /issues/{id}` → `IssueDetail`
- `POST /issues` — **multipart/form-data** → `201 {issue: IssueDetail, merged: bool, ai_available: bool}`
  Fields: `reporter_id` (8–64 chars, required), `lat`, `lng` (required), `text` (≤2000), `address` (≤300, optional: typed by the citizen when GPS is unavailable; send the city center as lat/lng then — such submissions are not merged as duplicates), `files` (repeat the field, **1–5 files in total**, photos and videos mixed; photo ≤10 MB, video mp4/mov/webm/3gp ≤20 MB, all together ≤50 MB). Legacy single `photo` / `video` fields still work and count toward the 5. At least one file or text.
  The AI analyses all photos (sent downscaled to 1024 px) + text; videos are stored, not analysed synchronously (**can take ~5–20 s** — show a loading state). If a matching open issue of the same category exists within 60 m, the submission is merged into it: `merged=true`, `issue` is the existing issue. `ai_available=false` means AI was unavailable and the issue went to the moderator unclassified.
- `POST /issues/{id}/confirm` `{reporter_id}` → `IssueDetail` — "I saw it too". 409 if closed or already confirmed/reported by this reporter.
- `DELETE /issues/{id}/confirm?reporter_id=...` → `IssueDetail` — undo "I saw it too". 409 if closed or not confirmed by this reporter (a reporter of the issue cannot undo).
- `POST /issues/{id}/feedback` `{reporter_id, fixed: bool, comment?}` → `IssueDetail` — only for `resolved`, only by a reporter of the issue. `fixed=false` reopens it (status → `assigned`).
- `GET /my/issues?reporter_id=...` → `[IssueOut]` — issues the citizen reported or confirmed.
- `GET /notifications?reporter_id=...` → `[{id, issue_id, message, is_read, created_at}]` newest first
- `POST /notifications/read` `{reporter_id}` → 204 — marks all as read.

## Moderator

- `GET /moderation/summary` → `{new, flagged, warranty, ai_failed, disputed, assigned, in_progress, remarks}` (`remarks` = open akimat remarks to the moderator) — tab counters. `flagged`, `warranty`, `ai_failed` count only `new` issues; `disputed` = `assigned` issues a citizen reopened.
- `GET /moderation/issues` → `[IssueOut]` sorted by `priority` desc (warranty cases ×1.5). Default `status=new`, includes AI-flagged ones (`ai_flagged=true`). `status=...` repeatable. Filters: `category`, `warranty=true|false`, `flagged=true|false`, `disputed=true|false`.
- `POST /moderation/issues/{id}/assign` `{organization_slug, category?, severity?, note?}` → `IssueDetail` — from `new` or `assigned`. Notifies reporters. Clears `ai_flagged`. For a warranty case the default timeline note says it is sent under warranty at the contractor's cost. Prefill the form from `suggested_organization`, `category`, `severity` (AI suggestion).
- `POST /moderation/issues/{id}/reject` `{reason}` → `IssueDetail` — from `new` or `assigned`. Notifies reporters.

## Staff avatar

- `MeOut` has `avatar_url: string|null`.
- `PUT /auth/avatar` — multipart `photo` (image ≤10 MB; cropped to a centered square, 512 px JPEG) → `MeOut`.
- `DELETE /auth/avatar` → `MeOut`.

## Staff notifications

For the logged-in moderator / organization user (cookie session). Moderators (and admins) get: a new issue (`Жаңа шағым: …`), a warranty case (`Кепілдік жағдайы: …`), a citizen dispute (`Тұрғын жұмысты қабылдамады: …`). An organization user gets: a new task (`Жаңа тапсырма: …` / `Кепілдік бойынша тапсырма: …`) and a citizen dispute on its issue. Both get `Әкімдік ескертуі: …` for a remark addressed to them. The akimat gets `Ескертуге жауап: …` when a remark is answered.

- `GET /auth/notifications` → `{unread, items: [{id, issue_id, message, created_at, is_read}]}` — newest 30.
- `POST /auth/notifications/read` → 204 — marks everything up to now as read for this user.

## Organization

`{slug}` is the organization slug (demo: pick one in the role switcher).

- `GET /organizations/{slug}/issues` → `[IssueOut]` sorted by priority. Default statuses: `assigned`, `in_progress`, `resolved`.
- `POST /organizations/{slug}/issues/{id}/start` `{note?}` → `IssueDetail` — `assigned` → `in_progress`.
- `POST /organizations/{slug}/issues/{id}/resolve` — **multipart**: `after_photo` (required), `note`, `contractor` (optional; a warranty case inherits the previous contractor), `warranty_months` (optional int 0–120, default 36; 0 = no warranty), `contractor_bin` (optional, 12 digits), `contract_number`, `contract_date` (`YYYY-MM-DD`) — the last three go into the repair report → `{issue: IssueDetail, accepted: bool, verification: {is_fixed, confidence, comment}|null}`
  Response also has `report_available: bool` — when accepted, a draft **repair report** was created (see below).
  The AI compares before/after photos (~5–20 s). If it says the problem is **not** fixed: `accepted=false`, status unchanged, show `verification.comment`. If AI is unavailable: resolved with `verification=null`.
  403 if the issue belongs to another organization.

### Requisites and repair report (KS-2-style act annex)

- `GET /organizations/{slug}/profile` → `Profile {slug, name, legal_name, bin, address, head_position, head_name, phone, complete: bool}` — `complete` = everything except phone is filled.
- `PUT /organizations/{slug}/profile` `{legal_name, bin (12 digits or ""), address, head_position, head_name, phone}` → `Profile`.
- When an issue is resolved, a draft report is built automatically: customer = organization requisites (copied at that moment), contractor + BIN + contract from the resolve form, period = work start → resolve, work lines and text drafted by the AI in the same fix-verification call (prices are 0 — the organization fills them).
- `GET /issues/{id}/report` → `RepairReport` (public, 404 if none).
- `GET /organizations/{slug}/reports` → `[RepairReport]`, newest first.
- `PUT /organizations/{slug}/issues/{id}/report` — partial: `{contractor_name?, contractor_bin?, contract_number?, contract_date?, period_from?, period_to?, vat_rate?, ai_text?, items?: [{name, unit, quantity, price}]}` → `RepairReport`. 409 once signed.
- `POST /organizations/{slug}/issues/{id}/report/refresh-requisites` → `RepairReport` — re-copy the current profile into a draft.
- **Report wizard (web flow):**
  - `POST /organizations/{slug}/issues/{id}/report/prepare` — multipart, same fields as `resolve` (`after_photo` required, `note`, `contractor`, `warranty_months` default 36, `contractor_bin`, `contract_number`, `contract_date`) → `{accepted, verification, report: RepairReport|null}`. Runs the AI fix check (one call, also drafts work lines and text). Issue status does not change. 422 if requisites are incomplete. If the AI says not fixed: `accepted=false`, `report=null`. Otherwise a `pending` report is stored (replaces an unsigned one).
  - `GET /organizations/{slug}/issues/{id}/report` → `RepairReport` (any status, owner only). The public `GET /issues/{id}/report` hides `pending`.
  - `POST /organizations/{slug}/issues/{id}/report/submit` → `RepairReport` — resolves the issue from the pending report (no AI call), report becomes `draft`; citizens are notified.
  - `PUT …/report` works for `pending` and `draft`; `sign` only for `draft`.
- `POST /organizations/{slug}/issues/{id}/report/sign` → `RepairReport` — locks it. 422 if requisites are incomplete, no contractor or no work lines.

**RepairReport**
```
id, number ("SN-000035"), status ("pending"|"draft"|"signed"), issue_id, issue_title, category_label, address, lat, lng,
customer: {legal_name, bin, address, head_position, head_name, phone}, customer_name,
contractor_name, contractor_bin, contract_number, contract_date,
period_from, period_to,
items: [{number, name, unit, quantity, price, cost}],     // table: № · name · unit · qty · price ₸ · cost ₸
subtotal, vat_rate (default 16), vat, total,
ai_text, before_photo_url, after_photo_url, fix_verified, fix_comment, citizen_feedback,
reports_count, reported_at, resolved_at, warranty_until, warranty_months, note, created_at, signed_at
```
Printable layout (web): header (number, date, period, customer «Қабылдады», contractor «Тапсырды», contract), works table with «Барлығы», ҚҚС, «Жиыны», before/after photos, AI verification, citizen confirmation, warranty, signature lines (customer head_position + head_name / contractor). Labelled «Орындалған жұмыстар актісіне қосымша фото-есеп».

## Akimat

Role `akimat` (demo account «Әкімдік»): read-only over all issues, full statistics, and **remarks** (ескерту) on the work of the moderator or an organization. Remarks are internal: never shown to citizens, not in the issue timeline, do not change the issue status.

**Remark** `{id, issue_id, issue_title, issue_status, issue_status_label, target: "moderator"|"organization", organization: Organization|null, text, status: "open"|"answered"|"closed", response, author_name, created_at, answered_at|null, closed_at|null}`

- `GET /akimat/overview` → `{totals, organizations, moderation, by_category}`
  - `totals`: `{total, open, resolved, rejected, overdue, disputed, warranty_cases, avg_resolution_hours|null, open_remarks}`
  - `organizations`: `[{slug, name, color, assigned, in_progress, resolved, overdue, disputed, not_verified, avg_resolution_hours|null, open_remarks}]` — `overdue` = `assigned`/`in_progress` older than 7 days; `not_verified` = resolved with `fix_verified=false`.
  - `moderation`: `{waiting, waiting_overdue, flagged, assigned_total, rejected, avg_assign_hours|null, open_remarks}` — `waiting` = `new`; `waiting_overdue` = `new` older than 24 h; `avg_assign_hours` = report → first routing.
  - `by_category`: `[{code, name, count}]` (not rejected), most first.
- `GET /akimat/summary` → `{overdue, disputed, open_remarks, answered_remarks}` — sidebar counters.
- `GET /akimat/issues` → `[IssueOut]` newest first, all statuses incl. AI-flagged. Filters: `status` (repeatable), `organization`, `overdue=true` (`new` > 24 h, `assigned`/`in_progress` > 7 days), `disputed=true`.
- `GET /akimat/remarks` → `[Remark]` newest first. Filters: `status`, `issue_id`.
- `POST /akimat/issues/{id}/remarks` `{target, text (3–1000)}` → `Remark`. `target="organization"` goes to the issue's current organization (422 if none). Notifies the target.
- `POST /akimat/remarks/{id}/close` → `Remark` — from `open` or `answered`. 409 if already closed.

Moderator / organization side:
- `GET /moderation/remarks`, `GET /organizations/{slug}/remarks` → `[Remark]` addressed to them, newest first. Filter `status`.
- `POST /moderation/remarks/{id}/answer`, `POST /organizations/{slug}/remarks/{id}/answer` `{text (2–1000)}` → `Remark` — `open` → `answered`. 409 if not open. Notifies the akimat.

## Admin

Role `admin` (demo account «Әкімші»). Can open every staff panel; owns users, organizations, category routing, the audit log and the demo reset. Demo accounts (`is_demo`) are protected: their role, organization and active status cannot be changed (409); name and password can (with `DEMO_PASSWORD` set, the server restores the demo password on restart). An admin cannot deactivate or demote themself (409).

**AdminUser** `{id, email, full_name, role, organization: Organization|null, is_active, is_demo, created_at, last_login_at|null}`

- `GET /admin/users` → `[AdminUser]` (role order: admin, akimat, moderator, organization).
- `POST /admin/users` `{email, full_name (2–200), role, organization_slug?, password (8–128)}` → `AdminUser`. `role="organization"` needs `organization_slug`; other roles ignore it. 409 if the email exists.
- `PATCH /admin/users/{id}` `{full_name?, role?, organization_slug?, is_active?}` → `AdminUser`. Deactivating ends the user's sessions.
- `POST /admin/users/{id}/password` `{password (8–128)}` → 204. Ends the user's sessions. The password is never returned or logged.

**AdminOrganization** `{id, slug, name, description, color, users, open_issues, categories: [code]}` — `categories` are the categories routed to it.

- `GET /admin/organizations` → `[AdminOrganization]`
- `POST /admin/organizations` `{slug (^[a-z][a-z0-9_]{1,39}$), name (2–200), description (≤500), color (#rrggbb)}` → `AdminOrganization`. 409 if the slug exists.
- `PATCH /admin/organizations/{slug}` `{name?, description?, color?}` → `AdminOrganization`.
- `GET /admin/categories` → `[{code, name, organization_slug}]`
- `PUT /admin/categories/{code}` `{organization_slug}` → same item. Changes which organization the AI suggests for new issues of this category (`GET /meta` follows it).

**Audit log.** Every successful change (POST/PUT/PATCH/DELETE under `/api/v1`) is recorded with who did it; logins and failed logins too. Citizen actions are recorded as «Тұрғын» without the reporter id. Reading notifications is not recorded.

- `GET /admin/audit` → `[{id, created_at, actor_name, actor_role: "admin"|"akimat"|"moderator"|"organization"|"citizen"|"guest", action, issue_id|null, detail}]` newest first. Query: `role`, `q` (text in actor/action/detail), `before_id` (paging), `limit` (≤200, default 100).

**Demo reset**

- `POST /admin/demo/reset` → `{issues}` — deletes all issues and everything linked to them (reports, photos, events, notifications, remarks, repair reports), restores the demo organizations' names, requisites and the default category routing, then re-seeds the demo issues. Users, admin-created organizations and the audit log stay. Takes a few seconds.

## Stats

- `GET /stats` → `{total, open, resolved, rejected, flagged, avg_resolution_hours, by_status, by_category, by_organization: [{code, name, count}], top_issues: [IssueOut]}`
- `GET /stats/digest` → `{available, text, top_actions: [str], generated_at}` — AI summary for the akimat.
- `GET /stats/contractors` → `[{contractor, fixed, returned, return_rate, active_warranties}]` — contractor quality rating, worst `return_rate` first. `returned` = warranty cases opened against that contractor's fixes (not rejected).
- `GET /stats/city` → `{available, text, open, resolved, avg_resolution_hours, generated_at|null}` — short AI summary for citizens (1–2 sentences). Counts are live; `text` is empty when `available=false` (hide the text, keep the counts).
- AI cost control (both): one shared server-side result for all visitors, regenerated only when the stats changed **and** the last result is old enough (city: 2 h, digest: 15 min); one AI call at a time; after an AI failure, no retry for 2 min (the last good result is served).

## Media

- `GET /media/{id}` → the file (photos are re-encoded to JPEG, max side 1600 px).
