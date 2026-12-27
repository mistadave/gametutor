# Phase 2: Members by Invitation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md; this log preserves the alternatives considered.

**Date:** 2026-12-27
**Phase:** 2-Members by Invitation

| Question | Options presented | User's choice |
|----------|-------------------|---------------|
| How long is an invite link valid? | 24 hours (recommended); 7 days; 1 hour | 24 hours |
| When does a new member accept the guidelines? | When joining (recommended); before the first contribution | When joining |
| Can a member change their pseudonym? | No (recommended); yes, at any time; only the admin | Yes, at any time |
| What does a suspended member see? | Notice with reason (recommended); notice only | Notice with reason |
| How many admins? | Only the user (recommended); several, by click | Only the user |
| How does the backup run? | Script by hand (recommended); on a schedule | Script by hand |
| Who writes guidelines and privacy notice? | Draft by Claude (recommended); the user | Draft by Claude |
| Which contact does the privacy notice name? | Decide later, placeholder (recommended); only "the admin" | Decide later |
| Remove an open invite? (asked after the UI draft) | Yes (recommended); no | Yes |
| Characters in pseudonyms? (asked after the UI draft) | Also umlauts (recommended); only A–Z and digits | Also umlauts |
| May a suspended member change their pseudonym? (asked after the UI draft) | No (recommended); yes | No |
| Use the package `@supabase/server` 1.10.0, flagged only as recent? (asked after the research) | Yes (recommended); no | Yes |

## Claude's Discretion

Pseudonym rules, password length, placement in the header, layout of the member list, handling of changed guidelines.

## Deferred Ideas

Admin role by click, scheduled backups, password reset by email.

## During execution

- 2026-12-27: The user wants the phase done quickly. Plans run in two lanes where they do not depend on each other.
- 2026-12-27: At the end of Phase 2 the automatic UI review is left out; code review, security review, test gap audit and verification stay.
