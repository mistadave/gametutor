# Phase 2: Members by Invitation - Context

**Gathered:** 2026-12-27
**Status:** Ready for planning

<domain>
## Phase Boundary

Friends join through a personal invite link from the admin, sign in under a pseudonym and stay signed in. The admin sees the members, suspends and reinstates them, and creates recovery links. Visitors read the guidelines and the privacy notice. Games and accounts can be backed up and restored. Everything runs and is tested locally; the public release is Phase 7. Links, votes, proposals and reports belong to later phases.

</domain>

<decisions>
## Implementation Decisions

### Invites and joining
- **D-01:** The admin creates an invite link for an email address in the app and copies it to send by chat. No email is sent. (Settled in the requirements.)
- **D-02:** An invite link is valid for 24 hours. After that the admin creates a new one with one click, also for someone who opened the link but did not finish joining.
- **D-03:** The invitee sets password and pseudonym on one page and accepts the guidelines there with a checkbox that links to them. There is no later question before the first contribution. This meets ACC-03.

### Members
- **D-04:** Members can change their own pseudonym at any time. This needs a small account page. Contributions always show the current name.
- **D-05:** When suspending a member, the admin enters a short reason. The member sees that they are suspended and why, can still sign in and browse, but cannot contribute. Reinstating removes the notice.
- **D-06:** There is one admin, the user, set once by a command. There is no screen for granting the admin role. The database still stores the role so that more admins can be added the same way later.

- **D-10:** Pseudonyms may contain German and French letters such as ä, ö, ü and é, besides A–Z, digits, `_` and `-`. Names that differ only in accents or case count as the same.
- **D-11:** A suspended member cannot change their pseudonym. This limits D-04.
- **D-12:** The admin can remove an open invite, for example after a typing mistake. Its link then stops working. Finished members cannot be removed this way.

### Technical approval
- **D-13:** The Edge Function for the links uses `@supabase/server` pinned to exactly 1.10.0, with its dependency `jose`. The user approved this on 2026-12-27 after the automatic check had flagged both only for their recent release. No further checkpoint is needed for them.

### Simplicity
- **D-14:** KISS applies to the plans and the code: the simplest solution that meets the requirement. Tests in a real browser cover only the main paths (joining, sign-in, creating an invite); everything else is covered by unit, database and integration tests. The pseudonym rules stay as in the UI-SPEC, including `0`/`o`, `1`/`i`/`l` and reserved former names (confirmed by the user on 2026-12-27).

### Backup
- **D-07:** Backup is one command run by hand that saves games and accounts to a file; a second command restores it. The restore is tested locally, including that members can sign in afterwards. No schedule.

### Texts
- **D-08:** Claude drafts the user guidelines and the privacy notice in plain, short English. The user reviews them before the first real invite. They are not legal advice.
- **D-09:** The contact in the privacy notice is a setting with a visible placeholder. The user fills it in before the release (Phase 7). No personal data of the user goes into the code or the repository.

### Carried forward from Phase 1
- Module rules D-15 to D-20, design tokens and shared components, and the approved look
- Test only locally with the local Supabase instance; no hosted project and no `--remote`
- Permissions are enforced in the database, not only in the interface

### Claude's Discretion
- Rules for pseudonyms (length, allowed characters, whether upper and lower case count as different). Suggested: 3 to 24 characters, unique regardless of case, and safe against names that look alike
- Whether a released pseudonym can be taken by someone else at once; consider impersonation
- Password minimum length and the wording of errors, which must not reveal whether an email address has an account
- Where sign-in, account and admin area appear in the header, on wide and narrow screens (settle in `/gsd-ui-phase 2`)
- Layout of the member list, and whether open invites appear in it
- Whether suspending the admin's own account is blocked (suggested: yes)
- How a changed version of the guidelines is handled; storing the accepted version and date is suggested

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope
- `.planning/ROADMAP.md` (Phase 2) — goal and success criteria
- `.planning/REQUIREMENTS.md` — ACC-01 to ACC-06, MOD-01, REL-02, REL-03
- `.planning/PROJECT.md` — constraints and key decisions

### Binding decisions from Phase 1
- `.planning/phases/01-public-game-catalogue/01-CONTEXT.md` — D-15 to D-20 bind all phases
- `.planning/phases/01-public-game-catalogue/01-UI-SPEC.md` — approved look
- `.planning/phases/01-public-game-catalogue/01-SECURITY.md` — points to tighten later, among them the default rights of functions

### Technical guidance (ignore the IGDB parts)
- `.planning/research/ARCHITECTURE.md` — invite flow without an email provider, tables, access rules, Edge Function `invite-member`
- `.planning/research/PITFALLS.md` — signed in is not the same as member; invited friends never get in; secret key in the bundle
- `.planning/research/SUMMARY.md` — how the conflicts between the research files were settled

No external specs or ADRs were referenced by the user.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/app/shared/ui/`: button, input field, filter button, tag, tile frame, icon and message box; the input field was built for search and needs checking for passwords and error texts
- `src/app/core/supabase.service.ts`: the single Supabase client, created on first use from `config.json`
- `src/app/catalogue/data/`: pattern for API service, store and test helpers

### Established Patterns
- Lazy-loaded feature folders with an `index.ts`, standalone components, OnPush, signals; checked by `scripts/check-architecture.mjs`
- Database rules in hand-written migrations with explicit grants, proven by pgTAP tests in `supabase/tests/database/`
- The games migration may be edited in place only until the first hosted push; this phase adds its own migrations

### Integration Points
- `src/app/app.component.html`: the header holds only the wordmark; sign-in, account and admin links go here. The footer gets guidelines and privacy notice
- supabase-js is only loaded with the catalogue so far (bundle budget); a session in the header affects every page
- `supabase/config.jsonc`: sign-up is closed and must stay closed
- `.github/workflows/ci.yml`: the database job starts only the database; tests of Edge Functions or accounts may need more services

</code_context>

<specifics>
## Specific Ideas

Open technical points for research:
- Which setting controls the 24 hours of D-02, whether 24 hours is allowed, and whether it also applies to recovery links
- Whether a link can be created again for someone who has not finished joining, while sign-up is closed
- The one-time token must be used only after a click, because chat previews may open links
- The invite link must contain the address of the portal, which differs locally, in Docker and after the release
- What a backup must contain so that members can sign in after a restore

</specifics>

<deferred>
## Deferred Ideas

- Granting the admin role to others in the app: not wanted now
- Automatic scheduled backups: revisit at the release (Phase 7)
- Password reset by email: ACC-08, v2

</deferred>

---

*Phase: 02-members-by-invitation*
*Context gathered: 2026-12-27*
