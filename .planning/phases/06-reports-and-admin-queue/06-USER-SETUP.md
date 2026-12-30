# Phase 6: User Setup Required

**Generated:** 2026-12-30
**Phase:** 06-reports-and-admin-queue
**Status:** Incomplete

Only needed to send notifications to a real channel. Nothing else of the phase depends on it, and no message has been sent yet. How to start and stop the worker is in the README under "Notifications to a chat channel".

## Environment Variables

| Status | Variable | Source | Add to |
|--------|----------|--------|--------|
| [ ] | `DISCORD_WEBHOOK_URL` | Incoming webhook of a private moderator channel | `.env` next to `compose.yaml` on the worker machine |
| [ ] | `SUPABASE_SERVICE_ROLE_KEY` | Secret key of the backend | same |
| [ ] | `GAMETUTOR_PORTAL_URL` | Address the admin opens the portal at, without a path | same |
| [ ] | `NOTIFY_SUPABASE_URL` | Backend as the worker reaches it; local stack: `http://host.docker.internal:54321` | same |

## Dashboard Configuration

- [ ] **Create the webhook**
  - Location: Discord, channel settings of a private channel, Integrations, Webhooks
  - Notes: whoever has the address can post to the channel

## Verification

```bash
docker compose --profile admin-notifications up --build --detach admin-notifications
docker compose --profile admin-notifications logs admin-notifications
```

Expected results:

- A new report or proposal appears in the channel within about 30 seconds, with a link to the admin queue
- The log shows `delivered:` for it

Starting the worker also sends every notification that is still waiting. The local database held 7 of them at the end of plan 06-07, left by earlier test runs.

---

**Once all items complete:** Mark status as "Complete" at top of file.
