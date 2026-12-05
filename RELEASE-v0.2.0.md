# IEC ONE v0.2.0 — local development release

Start with Node 22.13+ (`npm start`, no install required). Existing v0.1.2 database is compatible via additive CREATE TABLE migrations. Stop old server and copy its entire data directory and environment configuration into this project. Back up first. Do not recreate the admin. Existing README describes original workflows; this release note supersedes outdated limitations and API examples.

## New workflows
- Workspace > Universities: enter verified country and university records manually. No fabricated university data is seeded.
- Workspace > Enquiries & students > open a record: original profile and finance panels plus applications, appointments, notifications, private documents, payment schedule, quotations and receipts. Applications have independent status history and required revision checks. Overall student status remains independent.
- Portal > Admission services: same customer-visible application history, appointments and notification feed; student documents; authorised finance. Parents cannot access private documents. Finance access remains opt-in.
- Employees need existing student/finance permissions and appropriate new permissions (`catalog.write`, `documents.review`, `appointments.manage`). Staff with finance.write must submit nonzero discounts via quotation for Super Admin approval. Admin can still set charges directly. Instalments allocate recorded payments oldest due date first; no payment gateway or actual refunds.
- Account recovery: Super Admin verifies identity outside the app and issues a 30-minute one-use link; share privately. Reset revokes sessions. Admin recovery remains via local CLI (see README). No email/OTP delivery.
- Documents: PDF/PNG/JPEG, maximum 2 MiB, stored as private SQLite blobs; permission-checked attachment downloads. Signature checks only, no malware scanner or encryption at rest. Use fictional data.
- Receipts: PDF acknowledgements, not tax invoices. ASCII text only in this initial PDF generator.
- Notifications: published admission and application history feed; no read/unread tracking or push/email alerts.
- Appointment requests: IST; staff confirms/cancels/completes, exact confirmed slot collision prevented. No calendar integration or duration management.
- Search filters: text, stage and intake. UI refreshed and student services consolidated; not a complete from-scratch design or tabbed profile. New modules separated; original code retained.

## Backup / restore
Stop the server. From project directory run `npm run backup -- save ../iec-backup.sqlite`. Use a new destination filename. Keep backups private; they include documents and credentials (hashed). To restore, stop server, set `IEC_CONFIRM_RESTORE=YES` (PowerShell: `$env:IEC_CONFIRM_RESTORE='YES'`), then `npm run backup -- restore ../iec-backup.sqlite`. Existing database is backed up before restore. Preserve DB_PATH if configured. Remove confirmation variable afterwards. Do not restore while server is running.

## Verification
`npm test` runs four integration tests. Browser verification is not complete: headless Chromium timed out in the build environment. Test locally: log in to Workspace and Portal separately, create a university and application, publish status, upload a small fictional document, review it, submit and approve a quotation, schedule an instalment, record a payment, download receipt, request/confirm appointment, test parent access, issue/reset a test account. Test backups on a copy. Do not deploy with real data until independent security review, HTTPS, encrypted backups, MFA, malware scanning and guardian verification are in place. Live IEC website unchanged.
