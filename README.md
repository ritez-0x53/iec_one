# IEC ONE · Phase 1 local starter (v0.1.1)

Two responsive interfaces, one backend: IEC Workspace (`/workspace`) and IEC Connect (`/portal`). Public `iecindia.org` is unchanged. This starter is deliberately dependency-free: Node.js 22.13+ and built-in SQLite, instead of the proposed Next.js/Supabase production stack (package registry access was unavailable during development). SQLite support in Node 22 may emit an experimental warning. The database is a local file. Use synthetic test records only until production security, privacy and deployment work is completed.

## Run locally on Windows (PowerShell)

1. Install Node.js 22.13 or newer, extract this ZIP, open its folder in VS Code and open Terminal (PowerShell). `node -v` should show v22.13+ or a newer supported version.
2. Create the protected single admin. Replace the example email with your intended local admin email. The following reads the password interactively rather than placing it in shell history (PowerShell 7):

```powershell
$env:IEC_ADMIN_PASSWORD = Read-Host 'Choose a unique password of at least 14 characters' -MaskInput
npm run admin -- admin@example.com "IEC Administrator"
Remove-Item Env:IEC_ADMIN_PASSWORD
npm start
```

If using Windows PowerShell 5.1, replace the first line with the following two lines:

```powershell
$securePassword = Read-Host 'Choose a unique password of at least 14 characters' -AsSecureString
$env:IEC_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $securePassword).Password
```

If `npm` is blocked by PowerShell execution policy, use `npm.cmd` instead. No `npm install` is needed. On Bash, use `read -rs IEC_ADMIN_PASSWORD; export IEC_ADMIN_PASSWORD` and then run `npm run admin -- admin@example.com "IEC Administrator"`, `unset IEC_ADMIN_PASSWORD`, `npm start`.

3. Open http://localhost:3000/workspace and sign in with the email/password chosen above. Open http://localhost:3000/portal when testing a student or parent. Both surfaces share an identity service but now use separate session cookies. You can open Workspace and Connect in different tabs in the same browser; use separate profiles for simultaneous student and parent sessions. To run integration tests: `npm test`.

## Upgrade from v0.1.0

Stop the original server (Ctrl+C). Back up your database with the server stopped. Replace only `server.mjs`, `public/app.js`, `package.json`, `README.md` and `tests/` in your existing project, or extract this version into a new folder and configure `DB_PATH` to point to the existing database. Do not delete or overwrite `data/` or your existing database. Restart with `npm start`. Existing account passwords and invitations remain valid; sign in again because the cookie names changed.

## First workflow

- Roles & permissions → Create role. Choose assigned records or company-wide access, and enable student read/write, admission publish, tasks read/write and messages read/write as appropriate. Modules can only be opened when relevant permissions are present; use read/write in pairs if the employee should manage that module in the UI.
- Employees → Invite employee. Copy the one-use link, open it in a separate browser profile or private session and set their password. Invitations expire after 48 hours; delivery is manual. Administrator can edit role, suspend/reactivate employees and revoke sessions. No employee can become a second admin.
- Enquiries & students → Add enquiry. Open student record and assign a counsellor. Edit private notes and publish a separate customer-facing admission status. Add follow-up tasks. The initial data store is empty; all displayed metrics are calculated from records.
- Invite to student portal → Generate invitation for a verified email. Share privately, open link in a separate profile, activate and sign in. Portal displays approved progress and updates, not internal notes. Student and staff can exchange private messages (reload/navigate to see new messages; no push or real-time delivery).
- Adult student: Family access → Invite a parent → explicitly consent. Parent activates an independent account. Parent may see the linked student’s admission status, and communicate separately with IEC. The student can revoke the link; API access is removed immediately. Existing parent accounts can accept another student's invite using their current password. The consent flow does not independently verify adulthood or guardianship, so it is **not suitable for minors**. Do not onboard actual students yet.
- As admin, review Audit log. Admin recovery: run the bootstrap command with the *same email* and new password from the local host; it rotates the password and revokes active sessions. Protect filesystem/terminal access.

## Website enquiry integration (not connected live)

Configure `INTAKE_KEY` to a long random secret in the server environment before starting. The existing website's trusted server-side form handler can send:

```
POST /api/intake
Authorization: Bearer <server-side-secret>
Content-Type: application/json

{"name":"Example Student","phone":"0000000000","course":"MBBS","email":"student@example.test"}
```

This creates a website-sourced enquiry. Do not put the key in browser JS or HTML. Keep current submission delivery until a staging end-to-end test succeeds. Actual public website integration needs an HTTPS deployment, secure server-side handler, spam protection, duplicate/idempotency handling and user consent/notice. No live changes have been made. The API is local by default; do not expose port 3000 publicly.

## Configuration

Environment variables: `PORT` (3000), `HOST` (127.0.0.1), `DB_PATH` (./data/iec.sqlite), `COOKIE_SECURE` (set to 1 only behind HTTPS), `INTAKE_KEY` (disabled unless set), `IEC_ADMIN_PASSWORD` (bootstrap only). See `.env.example`; this starter reads shell variables, not the file automatically. For local tests use the default loopback host. Database initialization happens automatically. Back up with SQLite's backup tools, not by blindly copying a live WAL database.

## Implemented / not implemented

Implemented: server-side session authentication, scrypt password hashing, one admin enforced by a unique database index, custom employee roles with assigned/all record scopes, invitations and expiry, employee deactivation, persistent enquiries and assignment, admission updates, follow-ups, distinct student and parent views, adult consent links and revocation, private messages, audit history, authenticated intake endpoint, responsive UI. Access is enforced at API level and SQLite integrity constraints, not just hidden UI. Roles have one assignment per employee in this starter. Tests use an isolated in-memory database.

Not implemented: production MFA, email/SMS/OTP delivery, password self-recovery, verified minor/guardian onboarding, independent verification of invitation recipients, database row-level policies (SQLite), multi-branch permission scopes, university catalogue/comparison, multiple applications per student, document uploads, fee quotations/payments, appointment calendar, notifications, real-time messaging, retention/export tooling, robust duplicate handling, monitoring/backups, deployment or live integration. Audit log is local and not tamper-evident against filesystem administrators. This is a local development foundation, not production-ready; use synthetic data only. Before live use, implement and test these controls, migrate to PostgreSQL/Supabase if appropriate, enforce TLS, verify privacy and consent requirements, review security (including MFA, recovery, invitation management, rate limits, CSRF, backups, access controls and abuse handling), configure infrastructure, and conduct independent penetration and load testing. The local login rate limiter is in-memory and unsuitable for distributed production use.

## v0.1.2 — Service charges and admission status update

### Upgrade from v0.1.1 without losing records
1. Stop the server (`Ctrl+C`) and back up your **entire** `data` folder (or the database location configured via `DB_PATH`, including SQLite WAL/SHM files if present).
2. Extract this version to a new folder. Copy the backed-up database folder into the new project at the same relative location (default `data/`). Preserve any existing environment configuration. Do not run the admin creation command again if you already have an admin.
3. Run `npm start` in the new project. `openDB()` creates two new tables and adds the new parent financial consent column automatically; existing student and user records are retained. Run `npm test` to execute the automated API tests against temporary in-memory databases.
4. Refresh both browser tabs. Sign in again if necessary. Existing custom roles are unchanged: add `finance.read`, `finance.write`, and optionally `finance.void` in Roles & permissions for staff who need them. The super admin has all permissions.

### Student service-charge ledger
Open Workspace → Service charges → Open ledger, or Enquiries & students → Open student. Set the gross IEC service fee and discount **amount** (INR), then record instalments including payer category (Student/Parent/Other), payment mode, date and an optional internal reference. Do not enter bank/card credentials. The system calculates net payable, total received and outstanding balance in integer paise. Payments exceeding the balance are rejected; double submission of the same request is idempotent. An authorised user can void an incorrect entry with a reason; this is a ledger correction, not a refund or actual banking transaction. The summary shows only records allowed by the user's assigned/all scope. Payment reference and void details stay internal. There is no payment gateway or GST invoice generation.

Students can view their ledger in Connect → Fees & payments. Existing and new parent links have financial access OFF by default; the adult student can explicitly grant or revoke it in Family access. Parent access is checked at the server for every ledger request. The receipt ID is an internal record identifier, not a formal tax receipt. Financial figures are staff-entered, not bank-verified.

### Admission status
In the student detail view, select a stage and optionally enter a public update, then publish. The current status and published history are recorded atomically. Duplicate identical submissions are ignored; the UI sends a revision to prevent silently overwriting another employee's newer update. If the update conflicts, refresh the page before trying again. Staff may correct earlier or later stages; the portal shows previously recorded stages rather than claiming skipped stages were completed. The portal overview refreshes on focus and checks every 20 seconds when visible; a Refresh button is also provided. The fees screen refreshes on the same schedule. There is still one overall admission journey per student, not a multi-university application tracker.

### Verification
The original flow and session tests plus the new finance/status integration suite passed in Node 22.16. JavaScript syntax checks passed. Chromium navigation to the local server was blocked by the environment (`ERR_BLOCKED_BY_ADMINISTRATOR`), so the complete rendered UI needs local acceptance testing. Do not deploy with real student data until the original production-hardening requirements are addressed. No live IEC website changes were made.
