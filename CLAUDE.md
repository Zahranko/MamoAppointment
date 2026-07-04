# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this project is

**Appointment System Alamal** (Arabic: نظام مواعيد الأمل) — a calendar-driven appointment booking system for Al Amal Hospital. Staff click an hour on a day calendar to book a patient into a slot, and the case lifecycle is built around that booking.

## Repository structure

A **single app**, not a multi-project repo:

- `CRMS/` — ASP.NET Core 10 Web API backend, plus a vanilla HTML/CSS/JS frontend served as static files from `CRMS/wwwroot` (no bundler/framework — plain multi-page HTML with hand-written JS).
- There is no mobile app in this repository.
- **This directory is not a git repository** (`git status` fails with "not a git repository"). There is no commit history to check with `git log`/`git blame` — if you need to know why something is the way it is, the comments in the code are the only record.

## Commands

- Build: `dotnet build` (run from `CRMS/`)
- Run: `dotnet run` — binds to `http://localhost:5235` only (the `"http"` profile in `Properties/launchSettings.json`).
- EF migration after changing a model or `AppDbContext`: `dotnet ef migrations add <Name>` (run from `CRMS/`).
- Migrations apply automatically on startup via `context.Database.Migrate()` in `Program.cs` — no need to run `dotnet ef database update`; just restart.
- **Gotcha:** if `dotnet run` is already running, `dotnet build`/`dotnet ef migrations add` will fail with `MSB3027` because the process holds `bin/Debug/net10.0/CRMS.exe` open. Stop it first (`Get-Process -Name "CRMS" | Stop-Process -Force`), make the change, then restart. Static `wwwroot/*.html|css|js` edits don't need a rebuild — they're served live.
- Requires a reachable SQL Server instance matching `ConnectionStrings:DefaultConnection` — database name is **`AlamalAppointments`**.
- No backend test project exists.

## Architecture

### Backend layering

**Controller → Service → Repository → `AppDbContext`/EF model**, with DTOs in `Data/DTOs/<Feature>/`. New lookup-style features follow `Departments`/`Procedures`/`SessionDurations` as templates; `Cases` is the complex one.

### Auth

JWT bearer auth (`TokenService`/`AuthService`), `JwtSecurityTokenHandler.DefaultMapInboundClaims = false` in `Program.cs` (don't remove). Seeded admin from `AdminSeed` config section on first run with an empty `Users` table. No sign-up flow; accounts are Admin-only via `UsersController`.

**The JWT key and admin seed password are NOT in `appsettings.json`** — they are empty strings there and must be provided via environment variables at runtime:

| Env var | Purpose |
|---|---|
| `Jwt__Key` | JWT signing secret — must be ≥32 chars, random. App crashes at startup if missing. |
| `AdminSeed__Password` | Password for the seeded admin account on a fresh DB. |
| `ConnectionStrings__DefaultConnection` | Production SQL Server connection string. |

Generate a key: `[Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(48))`

### Soft-delete convention

`User`, `Department`, `Doctor`, `Procedure`, and `SessionDuration` all use an `IsActive` bool instead of hard deletes. Lookup `GET` (no suffix) **requires `[Authorize]`** and returns active rows; the `/manage` suffix routes are Admin-only and return inactive rows too. Follow this pattern for any future lookup-style entity.

**Note:** the `Doctor` lookup entity/table/admin screen still exists but is unused dead weight — `Customer`/`CaseAction` don't reference it. Still a candidate for removal.

**There is no `ReferralSource` entity/feature.** It was deliberately removed — don't reintroduce it.

### Cases feature (the appointment/CRM core)

A `Customer` row is a **case = a booked or bookable patient appointment**. Created via `POST /api/cases` (`[Authorize]`, records `CreatedByUserId`/`AssignedToUserId` = the creator):

1. **Plain creation** (`newCase.html`) — name/phone/description only. No appointment slot; status starts `Pending`. Page exists but is **not linked** from the nav — calendar booking is the primary path. English-only, no `data-i18n`.
2. **Calendar booking** (`calendar.html` / `js/calendar.js`) — same fields **plus** `appointmentDate`, `sessionDurationId`, `roomNumber` (1 or 2), optionally `procedureId`/`departmentId`/`forwardingDoctorName`/`receivingDoctorName`. Creates the case and books the slot in one call.

**`Customer` model fields of note:**
- `RoomNumber` (int, default 1) — which of the 2 booking rooms this case occupies.
- `Status` (`CustomerStatus` enum, stored as string): `Pending | Success | Failed | Waiting | WaitingIn`

**`CustomerStatus` values:**
- `Pending` — active, has or awaiting an appointment.
- `Waiting` — follow-up status; the UI label is "متابعة / Follow Up" (renamed from "Phone Call" — the enum value stays `Waiting`, only the i18n label changed). Date/time is optional; when set it updates `customer.AppointmentDate`.
- `WaitingIn` — set by the Assign action; the case is "waiting in" at the hospital and the row shows the inline Certacure/Success/Failed options directly.
- `Failed` — requires notes. Terminal.
- `Success` — terminal, nothing required.

**`CaseActionType` values** (stored as string): `Created | Forwarded | FollowUp | Assigned`
- `Assigned` is logged to DB for future analytics but **filtered out of the timeline display** in `case.js`. Don't show it in the UI.

**Case lifecycle actions** (owner-only):

- **Assign** (`POST /api/cases/{id}/assign`) — records an `Assigned` `CaseAction` with a timestamp, then the UI shows inline options: **Certacure** (opens ERP), **Success**, **Failed**.
- **Forward** (`POST /api/cases/{id}/forward`) — reassigns ownership, logs `Forwarded`, notifies recipient.
- **Follow-up** (`POST /api/cases/{id}/follow-up`) — sets status:
  - `Pending` = reschedule: requires `Notes` + new `AppointmentDate` + `SessionDurationId` + `RoomNumber` (optional, defaults to current room). Re-validates the slot against the per-room overlap rule.
  - `Waiting` = follow up: date/time optional; when `AppointmentDate` is provided it updates `customer.AppointmentDate`.
  - `Failed` = requires `Notes`.
  - `Success` = terminal, nothing required.

**Overlap check is per-room** — two cases can overlap in time if they are in different rooms. `ICustomerRepository.HasOverlapAsync(start, end, roomNumber, excludingCaseId)`.

**List membership:** Mine (dashboard tab; the standalone My Cases page was removed) = `AssignedToUserId == me && ForwardedByUserId == null`; Forwarded to Me = `AssignedToUserId == me && ForwardedByUserId != null`; Forwarded by Me = cases with a `Forwarded` action where I'm the actor.

**`CaseAction.ActionDate`** is a real timestamp only for booked `Created` actions and `Pending` follow-ups (reschedules). The frontend timeline only renders the "Appointment:" meta line when `a.type === 'Created' || a.resultingStatus === 'Pending'` — don't remove that guard.

`GET /api/cases/calendar?date=YYYY-MM-DD` returns `CalendarSlotDto` rows (id, name, start time, duration, status, department, **description**, **roomNumber**). Business hours are **08:00–17:00**, hardcoded in `calendar.js` as `CALENDAR_START_HOUR`/`CALENDAR_END_HOUR`. The grid renders in **half-hour rows** (`CALENDAR_SLOT_MINUTES = 30`, `CALENDAR_ROW_HEIGHT = 46` px per row).

`CaseDto` (case list rows) includes `procedure` and `description` — the dashboard shows a Procedure column, and rows/calendar cards with a description get a ★ marker (`.case-star` / `.calendar-slot__star`, description shown on hover via `title`).

`GET /api/cases/export?from=YYYY-MM-DD&to=YYYY-MM-DD` — range export (inclusive on both ends). Also accepts `?month=YYYY-MM` for the dashboard's monthly export. Returns `CaseExportDto` list (one per case, with nested `FollowUps` list).

### CertaCure integration

`openCertaCure(phoneRaw)` in `api.js` normalizes a phone number and opens `http://192.168.1.30/pages/administrative/patient/patientRegistration#phone=...` in a named window `certacure`. Normalization: strip non-digits → drop leading `0` → prepend `962` if not already present.

**"Certacure" must NEVER be translated** — it is a proper noun (internal ERP system name). It has no i18n key.

### Lookups

- **`Procedure`** (`Id`, `Name`, `IsActive`) — admin-managed, selectable when booking.
- **`SessionDuration`** (`Id`, `Minutes`, `IsActive`) — seeded with 30/60/90/120. `manageLists.js` uses `fieldType: 'minutes'` for numeric input.

### Error handling convention

Service-layer `InvalidOperationException` messages are **stable all-caps string codes** (`SLOT_TAKEN`, `INVALID_DURATION`, `FOLLOWUP_REASON_REQUIRED`, `APPOINTMENT_DATE_REQUIRED`, `CASE_NOT_FOUND`, `NOT_CASE_OWNER`, `INVALID_DATE_RANGE`, …). Controllers catch and return `Conflict(new { message = ex.Message })`. Frontend `tError(code)` in `i18n.js` localizes them. When adding a new validation rule: throw a new code, add `error.code.<CODE>` to both language blocks in `i18n.js`.

### Localization (Arabic default + English toggle)

The whole app is bilingual, **Arabic is the default**.

- `wwwroot/js/i18n.js`: flat `{ en: {...}, ar: {...} }` dict, `t(key)`/`tError(code)` helpers, `getLang()`/`setLang()` backed by `localStorage` (`alamal.lang`, default `'ar'`). Static markup uses `data-i18n="key"`, dynamic HTML calls `t()` directly. `<html dir>` flips `rtl`/`ltr`. `css/rtl.css` holds `[dir="rtl"]` overrides.
- **Language toggle:** injected by `injectLanguageToggle()` in `i18n.js` into `#drawer` (mobile). On desktop, `nav.js`'s `renderTopbarNav()` injects a globe-icon button (`#topbar-lang-btn`) into `.topbar__user`. Login page uses `#lang-toggle-host` element.
- **Not translated:** `newCase.html`, `userManage.html` — still English-only.
- **RTL bidi gotcha:** wrap numbers/phone/times inside RTL text in `<bdi dir="ltr">…</bdi>`. Don't put `dir="ltr"` on block-level elements — it resets `text-align`. `<bdi>` is the verified-working pattern.
- Use `ar-EG` locale for Gregorian date display (not `ar-SA` which uses Hijri calendar).

### Frontend (`wwwroot`)

**Navigation (`nav.js`):**
- `NAV_ITEMS` is the single source of truth. Current items: Dashboard, Calendar, Forwarded to Me, Forwarded by Me, Manage Lists (Admin/Manager), User Management (Admin), Report (Admin/Manager).
- **The My Cases page (`cases-mine.html`) was removed** — the dashboard's Mine tab replaces it. Everything that pointed at it (nav, notification targets, `case.html` back-link) now routes to `dashboard.html`. Don't reintroduce it.
- **Desktop (≥900px):** nav links render inline inside the topbar (`#topbar-nav`, `.topbar__nav`). Burger button and drawer are hidden via CSS.
- **Mobile (<900px):** burger + slide-out drawer as before. User name/role is hidden from topbar and shown in the drawer instead.
- `renderTopbarNav()` in `nav.js` injects both the topbar nav and the desktop lang-toggle button dynamically — no HTML files need to change for new nav items.

**Calendar (`calendar.html` + `js/calendar.js`):**
- **Grid rows are half-hours** (08:00, 08:30, 09:00 …). Each open half-hour renders its own "Open" zone (`data-hour` + `data-slot-min`); clicking it opens the booking modal with only that half-hour's two quarter-hour minute buttons enabled (:00/:15 or :30/:45). The mid-hour grid line is dashed (`.calendar-hour-box--half`).
- Booked cards with a description show a gold ★ (`.calendar-slot__star`) before the patient name.
- Booking modal has **Room 1 / Room 2 buttons** (`#booking-room-btns`). Room buttons disable when that room is taken at the selected time; auto-switches to the free room.
- `pendingSlotRoom` state variable tracks selected room (default 1).
- `updateRoomBtns()` recalculates availability after every minute-button click.
- Appointment cards render **side-by-side**: Room 1 at `left:0; width:calc(50%-2px)`, Room 2 at `left:50%; width:calc(50%-2px)`.
- Mobile layout (`≤720px`, `CALENDAR_MOBILE_BREAKPOINT`) renders as single column (no split).

**Follow-up modal (`case.js`):**
- Waiting/Follow Up status shows a **custom time picker**: `<input type="date" id="followup-date">` + `<select id="followup-hour">` (8–16) + minute buttons (`:00 :15 :30 :45`).
- `followupSelectedMinute` tracks the active minute button.
- When the modal opens, pre-fills from the case's current `appointmentDate` (snapped to nearest quarter-hour).
- On submit, builds ISO string: `${date}T${hour}:${minute}:00`.

**Inline Assign flow (`cases.js`, `dashboard.js`):**
- Plain "Assign" button (no chevron). On click: calls `POST /api/cases/{id}/assign` first (records timestamp), then replaces itself inline with three options: **Certacure** (calls `openCertaCure`), **Success**, **Failed**.
- The button shows when the appointment **day** has arrived (appointment ≤ end of today — today or overdue) and status is Pending/Waiting (`isAppointmentDue`). It deliberately does NOT wait for the exact appointment time — a patient booked yesterday for later today must be assignable on arrival.
- Phone number for Certacure stored on the `.assign-wrap` element as `data-phone="${phoneCountryCode}${phoneNumber}"`.
- Success follow-up is submitted without notes. Failed requires notes.

**Dashboard (`dashboard.html` + `js/dashboard.js`):**
- "New Patient" button (`.btn-print` style, `data-i18n="dashboard.newPatient"`) links to `calendar.html`.
- "Today's Appointments" filter **excludes** Success and Failed cases.
- Row click no longer navigates to the case detail — only the explicit **View** button does.
- Table columns: Name (with ★ description marker), Phone, **Procedure** (no Department column — deliberately removed), Status, Appointment, Owner, actions.

**Excel export — shared function `buildAndDownloadExcel(cases, fromLabel, toLabel, filename)` in `api.js`:**
- One row per case. Fixed columns: `#, Case #, Name, Phone, Status, Procedure, Appointment Date, Create Date, Description`. Then dynamic follow-up columns (3 per follow-up: numbered label "Follow Up 1", "Follow Up 2" / "متابعة 1"…, notes, date).
- The follow-up outcome cell is localized via `t('status.…')` so `Waiting` exports as "Follow Up" / "متابعة", never the raw enum name.
- Last follow-up is hidden if `resultingStatus === 'Success'`.
- Dates always use raw `YYYY-MM-DD` / `YYYY-MM-DD HH:MM` format (never locale-formatted).
- Both dashboard (monthly) and report page call this shared function.

**Report page (`report.html` + `js/report.js`):**
- Accessible to Admin and Manager roles.
- Two date pickers (From / To, based on `CreatedAt`), defaulting to first of current month → today.
- Calls `apiGetCasesExportRange(from, to)` → `GET /api/cases/export?from=...&to=...`.
- Shows case count after fetch, then downloads via `buildAndDownloadExcel`.

**`api.js` (loaded on every page before other scripts) — shared utilities:**
- `API_BASE_URL = '/api'` — **relative path**, works on any host. Do not change to an absolute URL.
- `formatDateTime(value)` — shared timestamp formatter (no seconds).
- `buildAndDownloadExcel(cases, fromLabel, toLabel, filename)` — Excel export builder.
- `openCertaCure(phoneRaw)` — CertaCure ERP integration.
- `apiAssignCase(id)`, `apiGetCasesExport(monthIso)`, `apiGetCasesExportRange(from, to)`.

**Default filters:** the dashboard cases panel defaults to `today-appointment` (the `selected` option in `dashboard.html`); the forwarded-cases list pages default to `all`.

**CSS gotchas:**
- `hidden` attribute + explicit `display` on the same element: the explicit value wins and `hidden` stops working. See `.modal-overlay[hidden] { display: none; }`.
- Flex `align-items` + `flex-direction` at breakpoints: changing `flex-direction` flips the cross-axis, breaking a previously-correct `align-items`. Always re-check both axes when adding a breakpoint.
- Absolutely-positioned pseudo-elements (`::after`/`::before`) can swallow clicks from siblings below them. Add `pointer-events: none` to decorative ones.

## Explicitly deferred / not built

- Calendar business hours (08:00–17:00) are hardcoded, not admin-configurable.
- Real-time notifications — bell polls every ~30s; no SignalR or background scheduler.
- Editing a case's base patient info after creation.
- The unused `Doctor` lookup entity — candidate for removal.
- Full i18n coverage of `newCase.html` and `userManage.html`.
- No automated tests.

## Environment / Deployment

### Local dev

`appsettings.json` has empty strings for `Jwt:Key` and `AdminSeed:Password`. Set them for local dev via `appsettings.Development.json` (not committed) or environment variables. The app will crash at startup with a clear message if `Jwt__Key` is missing.

### IIS deployment (HTTP, port 80)

`UseHttpsRedirection` has been **removed** from `Program.cs` — do not re-add it unless HTTPS is properly configured in IIS, or every request will redirect loop.

**Pre-deploy checklist:**
1. Install **.NET 10 Hosting Bundle** on the server, then `iisreset`.
2. Publish: `dotnet publish -c Release -o ./publish` (run from `CRMS/`).
3. Copy `./publish` to the IIS site's physical path.
4. App pool: **No Managed Code**, Integrated pipeline.
5. Set environment variables on the site (IIS Manager → site → Configuration Editor → `system.webServer/aspNetCore` → `environmentVariables`):

| Variable | Value |
|---|---|
| `ASPNETCORE_ENVIRONMENT` | `Production` |
| `Jwt__Key` | Random 64-char base64 string |
| `AdminSeed__Password` | Desired admin password |
| `ConnectionStrings__DefaultConnection` | Production SQL Server connection string |

Generate JWT key: `[Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(48))`

6. Ensure the IIS app pool identity has SQL Server access (Windows auth) or use SQL auth in the connection string.
7. Browse to the site — migrations apply automatically on first request. Log in with `admin` / the password set in `AdminSeed__Password`.

### CORS

`appsettings.json` lists only local dev origins. Same-origin IIS traffic doesn't need CORS, so the production frontend works fine. Only add production origins if a cross-origin caller (external tool, mobile app) needs API access.
