# API Coverage — Supabase and Wikidata

> Which parts of the two services Phase 1 uses. Every opt-out follows from REQUIREMENTS.md, ROADMAP.md or 01-CONTEXT.md.

| capability | decision | reason |
|---|---|---|
| Supabase Data API: read the approved games | INTEGRATE | |
| Supabase Data API: create, change or delete rows | OPT-OUT | Visitors only read in Phase 1; writing starts with the member accounts of later phases |
| Supabase Auth: sign-in, invitations, recovery | OPT-OUT | Phase 2; sign-up stays switched off until then |
| Supabase Storage | OPT-OUT | No files to store; tiles are designed instead of using covers (D-11) |
| Supabase Realtime | OPT-OUT | No requirement needs live updates |
| Supabase Edge Functions | OPT-OUT | No server-side call is needed in Phase 1 |
| Wikidata: link to a game's page | INTEGRATE | |
| Wikidata: search and read game data at runtime | OPT-OUT | Phase 5 (game proposals); the 15 starting games are stored in a migration |
