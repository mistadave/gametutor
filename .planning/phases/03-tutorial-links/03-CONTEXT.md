# Phase 3: Tutorial Links - Context

**Gathered:** 2026-12-28
**Status:** Ready for planning

<domain>
## Phase Boundary

Members add tutorial links to a game and manage their own ones. Visitors see them on the game's page with all details and filter them by type and language; the game's tile shows the number of links. The admin removes any link with a reason and restores it. Upvotes and ranking are Phase 4, reports and the admin queue Phase 6. Everything runs and is tested locally.

</domain>

<decisions>
## Implementation Decisions

### Types and languages
- **D-01:** Six link types, exactly one per link: Video, Article, Wiki, Forum, Tool (such as build planners and maps) and Other.
- **D-02:** Languages of the material: German, English, French, Italian and Other. The interface stays English.

### Tags and description
- **D-03:** Tags are optional free text, at most 5 per link. They are stored in lower case, and the form suggests tags that are already in use.
- **D-04:** The description is optional plain text of at most 500 characters. No HTML or Markdown.

### Link list on the game's page
- **D-05:** A list with one entry per row over the full width, not tiles. A long description shows about three lines and opens with "Show more".
- **D-06:** No preview images. A symbol shows the type. Nothing is loaded from other sites when the page is shown.
- **D-07:** Until upvotes exist, the newest link comes first.
- **D-08:** The type and language filters are part of the address, as in the catalogue.
- **D-09:** Links open in a new tab.
- **D-10:** The YouTube title is fetched by the member's own browser directly from YouTube while adding a link, never when somebody only views the page. The privacy notice says so. If it fails, the member types the title.
- **D-16:** Playlist addresses on YouTube also get their title filled in, like single videos (user, 2026-12-28, during planning). For channels and `music.youtube.com` the member types the title. The address forms of one playlist also count as the same URL, like those of one video.

### Deleting and removing
- **D-11:** A member who deletes their own link deletes it for good, after a question. Anybody may add the same URL again. — **Reversibility:** one-way — a deleted link cannot be brought back, except from a backup
- **D-12:** A URL that the admin removed cannot be added to the same game again. The form says that the admin removed it. Only the admin can restore it.
- **D-13:** The author of a removed link sees it with the reason on "My links", but can neither edit nor delete it. Otherwise deleting would get around D-12.
- **D-14:** The admin finds removed links on the game's page, in a section "Removed links" below the list that only the admin sees, with the reason and a button to restore. No separate admin page.
- **D-15:** A suspended member sees their own links on "My links" but can neither edit nor delete them. The links stay public.

### Carried forward
- Module rules D-15 to D-20 of Phase 1: links are their own feature, and the game page uses only what its `index.ts` exports
- KISS (D-14 of Phase 2): the simplest solution; browser tests cover the main paths only
- Contributions always show the member's current pseudonym (D-04 of Phase 2)
- Permissions are enforced in the database; writes by members go through checked functions
- Local only: no hosted project, no `--remote`

### Claude's Discretion
- What counts as the same URL. Suggested by the research: ignore http/https, `www.`, a trailing slash and tracking parameters, and treat the YouTube address forms of one video as equal; keep other parameters
- Length limits of URL, title, tag and removal reason
- Where "My links" and "Add link" appear, what visitors see in their place, and whether adding happens in a dialog or on a page (settle in `/gsd-ui-phase 3`)
- Whether filter buttons appear for values that no link has
- Whether `npm run demo` also creates a few example links (suggested: yes)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope
- `.planning/ROADMAP.md` (Phase 3) — goal and success criteria
- `.planning/REQUIREMENTS.md` — LNK-01 to LNK-10, CAT-03, MOD-04
- `.planning/PROJECT.md` — constraints, among them versioning: this phase is 0.3.0 with a changelog entry

### Binding decisions of earlier phases
- `.planning/phases/01-public-game-catalogue/01-CONTEXT.md` — D-15 to D-20 bind all phases
- `.planning/phases/01-public-game-catalogue/01-UI-SPEC.md` and `.planning/phases/02-members-by-invitation/02-UI-SPEC.md` — approved look, forms and dialogs
- `.planning/phases/02-members-by-invitation/02-CONTEXT.md` — members, suspension, KISS
- `.planning/phases/02-members-by-invitation/02-SECURITY.md` — threats and accepted risks
- `.planning/phases/02-members-by-invitation/02-EXECUTION-NOTES.md` — local environment and lessons

### Technical guidance (ignore the IGDB parts)
- `.planning/research/FEATURES.md`, Area 3 — behaviour rules for links, duplicates and YouTube titles
- `.planning/research/ARCHITECTURE.md`, `.planning/research/PITFALLS.md` — tables and access rules

No external specs or ADRs were referenced by the user.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/app/shared/ui/`: button, checkbox, dialog, filter button, icon, input field, notice, status message, tag, tile frame. There is no select and no multi-line text field yet
- `src/app/members/`: pattern for a list with row actions, questions in dialogs and errors per row; `suspend-dialog` asks for a reason
- `src/app/catalogue/model/filter-games.ts`: filter state in the address
- `src/app/access-gate.component.ts`: gate for pages that need an account

### Established Patterns
- Hand-written migrations with explicit grants, `security definer` functions with an empty `search_path`, and pgTAP tests. New migrations only; existing ones stay as they are
- `private.is_member()` and `private.is_admin()` decide about rights
- Resources with a 10 second deadline and clear loading, error and empty states

### Integration Points
- `src/app/catalogue/pages/game-page/game-page.component.html`: the section "Tutorials" holds a placeholder that says links are not available yet
- `src/app/catalogue/components/game-tile/`: the tile gets the link count
- `src/app/app-header.component.html`: possible place for "My links"
- Pseudonyms are not readable by visitors yet; authors of links must become so, without exposing other members
- `src/app/legal/`: guidelines (sections 3 and 6) and privacy notice (sections 3, 4, 5 and 9) say that links are not possible yet
- `scripts/backup.mjs`, `scripts/restore.mjs` and their test must include links

</code_context>

<specifics>
## Specific Ideas

Open technical points for research:
- Whether YouTube's oEmbed endpoint still allows requests from a browser, and which address forms it accepts
- How the duplicate check survives two members adding the same URL at the same moment

</specifics>

<deferred>
## Deferred Ideas

- Filtering by tag: not part of this phase
- One page with all removed links: see the admin queue in Phase 6
- YouTube preview images: not wanted, for privacy

</deferred>

---

*Phase: 03-tutorial-links*
*Context gathered: 2026-12-28*
