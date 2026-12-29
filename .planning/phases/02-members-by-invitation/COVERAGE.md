# API Coverage — Supabase

> Which parts of the project's own Supabase backend Phase 2 uses. No service of a third party is called. Every opt-out follows from REQUIREMENTS.md, 02-CONTEXT.md or 02-RESEARCH.md.

| capability | decision | reason |
|---|---|---|
| Auth admin: create invite and recovery links (`generateLink`) | INTEGRATE | |
| Auth: use a link (`verifyOtp`), set a password, sign in, sign out | INTEGRATE | |
| Auth: send-email hook as a Postgres function | INTEGRATE | |
| Auth admin: delete users | OPT-OUT | Open invites are removed in the database under a row lock, because a delete through this call could hit someone who just joined |
| Auth admin: ban users | OPT-OUT | A ban blocks sign-in; suspended members must still sign in and browse (D-05) |
| Auth: open sign-up, anonymous sign-in, sign-in with other providers | OPT-OUT | Accounts are by invitation only (ACC-02) |
| Auth: emails for invites, recovery and magic links | OPT-OUT | The portal sends no email (D-01); self-service reset by email is ACC-08, v2 |
| Auth: change email address or phone number | OPT-OUT | No requirement; frozen by a trigger so that the login stays what the admin invited |
| Auth: second factor | OPT-OUT | No requirement for a small group |
| Data API: functions for joining, own account and administration | INTEGRATE | |
| Data API: direct writes to tables | OPT-OUT | All writes go through checked functions; no table is writable from the browser |
| Edge Functions: `invite-member` | INTEGRATE | |
| CLI: dump of the data for backups | INTEGRATE | |
| Storage | OPT-OUT | No files to store |
| Realtime | OPT-OUT | No requirement needs live updates |
