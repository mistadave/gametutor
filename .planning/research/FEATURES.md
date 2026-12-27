# Feature Research

**Domain:** Small-group, community-curated link portal (game tutorial links per game, upvotes, reports, moderation)
**Researched:** 2026-12-27
**Confidence:** MEDIUM. Platform facts (Supabase, YouTube, IGDB) come from official pages or a direct request and are cited. Behaviour rules are design recommendations informed by Hacker News, Lobsters and Discourse, not measured user research.

## How to Read This

Features are grouped by area (Accounts, Catalogue, Links, Voting, Moderation) so each can be scoped on its own. Each area has table stakes, behaviour rules (edge cases), differentiators and anti-features. IDs (ACC-, CAT-, LNK-, VOT-, MOD-) are for requirements definition. Complexity is LOW / MEDIUM / HIGH for Angular plus Supabase with one developer.

The guiding test for a friends / small-group audience: the admin knows the members personally and can talk to them in an existing chat. Anything that exists to control strangers at scale (karma, rate limits, appeals, auto-hiding) is not needed.

## Findings That Affect Scope

1. **Email invitations need a custom SMTP provider.** Supabase's default mailer delivers only to addresses of the project team, at 2 messages per hour. `auth.admin.generateLink` with type `invite` creates the user, sends no email and returns the link, so the admin can paste it into a chat. The same works for password recovery. Recommended for v1.
2. **Removing a member can silently wipe their links.** Supabase's documented example links `profiles` to `auth.users` with `on delete cascade`. If links cascade from profiles in turn, deleting one account deletes everything that member added. Choose the foreign-key behaviour when the schema is designed.
3. **Banning or deleting a user does not end access immediately.** An issued access token stays valid until it expires. Suspension must also be checked by the database access rules on every write.
4. **The core loop does not depend on IGDB.** If the admin can seed a few games by hand, links, votes and moderation can be built before the IGDB storage-terms question is settled.

## Feature Landscape

### Area 1: Accounts

**Recommendation on the open account-flow question:** ship **invitation only** in v1. The admin creating an invite is the approval. A "request access" form needs anonymous write access to the database, a queue, notifications and spam handling, all for a group whose members can simply ask in chat.

#### Table Stakes

| ID | Feature | Why Expected | Complexity | Depends on | Notes |
|----|---------|--------------|------------|------------|-------|
| ACC-01 | Browse games and links without an account | Stated requirement; makes sharing easy | LOW | Catalogue, links | Read access only for anonymous visitors |
| ACC-02 | Admin creates an invite link for an email address | Only way in | MEDIUM | Edge Function, admin role | Server-side only (needs the service key). Disable open sign-up in Supabase Auth |
| ACC-03 | Invitee sets password and pseudonym | Members act under a pseudonym | MEDIUM | ACC-02 | No pseudonym, no posting |
| ACC-04 | Sign in, stay signed in, sign out | Basic expectation | LOW | ACC-03 | |
| ACC-05 | Password reset | People forget passwords | LOW | ACC-02 | v1: admin generates a recovery link and sends it in chat. Self-service email reset needs SMTP |
| ACC-06 | Admin suspends and reinstates a member | Admin needs a reversible stop | LOW | ACC-03 | A status flag on the profile, checked by access rules |
| ACC-07 | Account deletion on request | Member leaves or asks to be erased | LOW | ACC-03 | v1: admin does it in the Supabase dashboard. No in-app UI, but the foreign keys must be right |
| ACC-08 | Short privacy notice | Public site that stores email addresses; data protection law generally expects one | LOW | none | Static page. Legal detail not verified |

#### Behaviour Rules

| Situation | Expected behaviour |
|-----------|--------------------|
| Invite link expired or already used | Clear message "ask the admin for a new link". Admin can generate a new one for a still-pending invitee. Expiry is one shared Supabase setting for all email-type links (at most 24 h recommended), so expiry will happen |
| Chat app or mail scanner opens the link for a preview | Point the invite at an app page with a "Accept invitation" button that then verifies the token. Otherwise the preview can consume the one-time link |
| Pseudonym already taken | Reject, compared case-insensitively. Reserve names such as "admin" |
| Pseudonym change | Admin only in v1. Keeps moderation traceable and avoids a settings screen |
| Who sees the email address | The member and the admin only. Public pages show pseudonyms; the public profile table holds no email |
| Suspended member | Can still read. Cannot add, edit, vote, report or propose. Existing links and votes stay. Sees "your account is suspended" |
| Member deleted: their links | **Keep.** Shown as "former member". The links are the value of the portal (Core Value) |
| Member deleted: their upvotes | Remove. Counts drop by one |
| Member deleted: their reports and proposals | Pending proposals are removed. Approved games stay. Reports stay with no reporter name |
| Member deleted for spamming | Admin first removes their links (MOD-05), then deletes the account. Never automatic |

Discourse prefers anonymising over deleting for the same reason: contributions survive, the person is removed. Hacker News also avoids deleting whole histories.

#### Differentiators

| ID | Feature | Value | Complexity | Notes |
|----|---------|-------|------------|-------|
| ACC-D1 | Accept guidelines at first sign-in | Makes later removals easy to justify | LOW | Checkbox and timestamp. Worth including in v1 |
| ACC-D2 | Discord (or similar) login limited to invited people | No passwords, fits a gaming group | MEDIUM | Needs an allowlist check before user creation. Only if the group asks |
| ACC-D3 | Request-access form with admin approval | Lets friends-of-friends ask | MEDIUM | v1.x. Needs SMTP and spam protection |

#### Anti-Features

| Anti-Feature | Why Requested | Why Problematic | Alternative |
|--------------|---------------|-----------------|-------------|
| Members inviting members | Admin is not a bottleneck | Needs quotas and an invite tree (Lobsters publishes one for accountability) | Ask the admin |
| Reusable public invite link | One link for the whole chat | A forwarded link is open registration | One link per person |
| Profile pages, avatars, bios | "Community" feel | Upload, moderation and privacy work for people who already know each other | Pseudonym text only |
| Karma, ranks, badges | Encourages contribution | Competition and gaming of numbers in a friend group | Show who added each link |
| Self-service account deletion screen | Completeness | Rare event, easy to get wrong | Ask the admin |

### Area 2: Catalogue (games and proposals)

#### Table Stakes

| ID | Feature | Why Expected | Complexity | Depends on | Notes |
|----|---------|--------------|------------|------------|-------|
| CAT-01 | Game tiles with cover, name and fallback image | Stated requirement | LOW | Database | Fallback matters: not every game will have a cover |
| CAT-02 | Search by name | Exists already | LOW | CAT-01 | Keep the current filter over database data |
| CAT-03 | Game page with platform, genre and links | Exists in part | LOW | CAT-01, LNK-01 | |
| CAT-04 | Empty states | A new portal is mostly empty | LOW | CAT-03 | "No links yet, add the first one"; "Game missing? Propose it" |
| CAT-05 | Propose a game via IGDB search | Stated requirement | HIGH | Accounts, Edge Function, IGDB terms check | Highest-risk feature. Search, pick a result, submit |
| CAT-06 | Admin approves or rejects proposals | Stated requirement | MEDIUM | CAT-05, admin role | Only approved games are public |
| CAT-07 | "My proposals" with status and rejection reason | A member must learn what happened | LOW | CAT-06 | |
| CAT-08 | Admin adds a game directly, and can hide one | Seeding and cleanup | LOW | Database | Direct add can be the IGDB flow with auto-approval; a manual seed comes first |

#### Behaviour Rules

| Situation | Expected behaviour |
|-----------|--------------------|
| Proposed game is already in the catalogue | Search result is marked "already in catalogue" and links to the game. No submit button |
| Already proposed and pending | Marked "already proposed". No second proposal |
| Previously rejected | Marked "rejected" with the reason. Cannot be re-proposed; the admin can still approve it later |
| Two members submit at the same moment | A unique IGDB ID in the database decides; the second gets "already proposed" |
| Rejection | Reason is required (one sentence). Shown in "My proposals". The record is kept, not deleted. No email |
| Approval | Game appears in the catalogue; "My proposals" shows approved with a link |
| Proposer changes their mind | Can withdraw while pending |
| Editions, DLC, bundles in search results | Filter them so there is one tile per game. Use `version_parent` for editions and `game_type` for DLC and bundles (`category` is deprecated). Which types to allow (remakes, remasters, standalone expansions) needs checking in the phase |
| IGDB unavailable | Proposal page shows an error; browsing and links keep working because game data is stored (subject to the terms check) |
| Admin hides a game | Hidden from public, links retained. Avoid hard delete, which would cascade to all its links |

#### Differentiators

| ID | Feature | Value | Complexity | Notes |
|----|---------|-------|------------|-------|
| CAT-D1 | Link count on each tile | Shows where the content is | LOW | Good early addition |
| CAT-D2 | "Recently added links" on the home page | Gives members a reason to return | LOW | Fits a small group better than per-game browsing alone |
| CAT-D3 | Filter by platform or genre | Useful once there are many games | LOW | v1.x, at roughly 30+ games |
| CAT-D4 | Attach a first link while proposing | No second visit after approval | MEDIUM | v2; complicates rejection |

#### Anti-Features

| Anti-Feature | Why Requested | Why Problematic | Alternative |
|--------------|---------------|-----------------|-------------|
| Bulk import of a game catalogue | "All games available" | Already out of scope | Proposals |
| Free-form manual game entry by members | Game not in IGDB | Duplicates, inconsistent data, cover uploads | Admin adds it by hand |
| Voting on proposals | Democratic | One admin, few proposals | Admin decides |
| Ratings, reviews, favourites, playtime | Common on game sites | Turns it into a different product | Stay with links |

### Area 3: Links

#### Table Stakes

| ID | Feature | Why Expected | Complexity | Depends on | Notes |
|----|---------|--------------|------------|------------|-------|
| LNK-01 | Link list per game showing title, domain, type, language, description, tags, pseudonym, votes | Core value | LOW | Database | Replaces the generated placeholder links |
| LNK-02 | Add a link | Stated requirement | MEDIUM | Accounts | Required: URL, title, type, language. Optional: tags, description |
| LNK-03 | Fixed type and language lists, filter by type | Stated requirement | LOW | LNK-01 | Types: video, article/blog, wiki, forum, tool, other |
| LNK-04 | URL validation | Safety | LOW | LNK-02 | Only `http` and `https`, enforced in the database, so no `javascript:` links. Open with `rel="noopener noreferrer"` |
| LNK-05 | Duplicate detection per game | Otherwise votes split across copies | MEDIUM | LNK-02 | Unique on game plus normalised URL |
| LNK-06 | Edit own link | Typos and wrong type are common | LOW | LNK-02 | |
| LNK-07 | Delete own link | Basic ownership | LOW | LNK-02 | Soft delete |

#### Behaviour Rules

| Situation | Expected behaviour |
|-----------|--------------------|
| Same URL added again for the same game | Do not show a bare error. Say "already listed", show the existing link and offer the upvote |
| Same URL for a different game | Allowed |
| What counts as the same URL | Ignore `http`/`https`, `www.`, trailing slash and tracking parameters (`utm_*`, `si`, `fbclid`). Lobsters likewise ignores scheme, trailing slash and analytics parameters. Map `youtube.com/watch?v=`, `youtu.be/` and `/shorts/` to one video ID. Keep other query parameters, which often identify the page |
| URL was removed by the admin and is re-added | Blocked with "removed by a moderator" |
| URL was deleted by its author and is re-added | Allowed, as a new link with zero votes |
| Edit own link | Title, type, language, tags and description editable at any time. **URL not editable**: otherwise votes earned by one page can be moved to another. To fix a URL, delete and re-add |
| Delete own link | Confirm dialog stating that its votes are lost. Disappears from public view at once; open reports close |
| Editing someone else's link | Not possible for members; admin only. Report it instead |
| Tags | Lower-cased, trimmed, at most 5. Suggest existing tags |
| Description | Plain text, short (about 280 characters). No HTML or Markdown |

Time limits on edits (Lobsters allows 6 hours) protect discussion threads from being rewritten. There are no threads here, so no time limit.

#### Differentiators

| ID | Feature | Value | Complexity | Notes |
|----|---------|-------|------------|-------|
| LNK-D1 | Auto-fill title from YouTube | Removes most typing for the most common link type | LOW | The oEmbed endpoint needs no key and answered with a CORS header in a test on 2026-12-27, so it works from the browser. Falls back to manual entry. Recommended for v1 |
| LNK-D2 | Filter by language | Mixed-language groups | LOW | Data is already collected |
| LNK-D3 | YouTube thumbnails in the list | Scannable | LOW | Loads images from Google; mention in the privacy notice |
| LNK-D4 | Filter by tag | Useful with many links per game | LOW | v1.x |
| LNK-D5 | "My links" page | Manage own contributions, see removal reasons | LOW | v1.x |
| LNK-D6 | Periodic dead-link check | LinkAce offers this | MEDIUM | v2. Member reports cover broken links |

#### Anti-Features

| Anti-Feature | Why Requested | Why Problematic | Alternative |
|--------------|---------------|-----------------|-------------|
| Server-side preview of any URL | Rich cards | Fetching arbitrary URLs from the server invites request forgery; scraping is brittle | YouTube oEmbed only |
| Embedded video players | Watch in place | Third-party cookies and consent questions | Link out |
| Posting text, files or images | "Write my own guide here" | Becomes a CMS with copyright and storage duties | Link to where it is hosted |
| Edit history, wiki-style editing | Collaboration | No need at this size | Author and admin edit |
| Browser extension, bulk import | Faster adding | Large effort for a few users | Paste into the form |

### Area 4: Voting

#### Table Stakes

| ID | Feature | Why Expected | Complexity | Depends on | Notes |
|----|---------|--------------|------------|------------|-------|
| VOT-01 | One upvote per member per link | Stated requirement | LOW | Accounts, links | Enforced by a primary key on (link, member) |
| VOT-02 | Remove own upvote by clicking again | Misclicks | LOW | VOT-01 | Button shows the voted state |
| VOT-03 | List sorted by votes | Core value | LOW | VOT-01 | Ties: newest first |

#### Behaviour Rules

| Situation | Expected behaviour |
|-----------|--------------------|
| Visitor clicks upvote | Sees the count; is told that voting needs an account |
| Upvoting own link | Not allowed, so the number means "others found this useful". Enforce in the database |
| Removing an upvote | Count drops at once. No trace, no notice to the author |
| Order after clicking | Update the number immediately but re-sort only on reload, so items do not jump under the cursor |
| Double click or two tabs | Database constraint prevents double counting; treat the conflict as "already voted" |
| Vote counts | Computed from vote rows (view or trigger). Members must not be able to write a count directly |
| Age of links | No time decay. Good tutorials stay useful |

#### Differentiators

| ID | Feature | Value | Complexity | Notes |
|----|---------|-------|------------|-------|
| VOT-D1 | "New" marker on recent links | New links start at the bottom and would otherwise go unseen | LOW | v1.x |
| VOT-D2 | Show who upvoted | Among friends, who recommends it matters | LOW | v1.x; tell members before making votes visible |

#### Anti-Features

| Anti-Feature | Why Requested | Why Problematic | Alternative |
|--------------|---------------|-----------------|-------------|
| Downvotes | Signal bad links | Already out of scope | Reports |
| Ranking algorithms, decay, weighting | "Smarter" order | Unexplainable with a handful of votes | Count, then date |
| Vote limits, karma thresholds | Anti-abuse | Members are known | Suspend |
| Live-updating counts | Feels modern | No value at this traffic | Refresh on load |

### Area 5: Moderation

#### Table Stakes

| ID | Feature | Why Expected | Complexity | Depends on | Notes |
|----|---------|--------------|------------|------------|-------|
| MOD-01 | Published user guidelines | Stated requirement; basis for removals | LOW | none | Readable without account. Short: what is welcome, what gets removed, how to reach the admin |
| MOD-02 | Admin role enforced by database rules, guarded admin route | Stated constraint | MEDIUM | Accounts | First admin set directly in the database. The current `edit` route has no guard |
| MOD-03 | Report a link with a reason | Stated requirement | LOW | Accounts, links | Reasons: broken, wrong game, spam, breaks guidelines, other; optional note |
| MOD-04 | Admin queue: open reports and pending proposals, with a count badge | One place to work | MEDIUM | MOD-03, CAT-06 | Without the badge nobody looks |
| MOD-05 | Admin removes, restores or edits any link | Stated requirement | LOW | MOD-02 | Soft delete with a reason |
| MOD-06 | Admin member list: invite, suspend | Run the group | MEDIUM | ACC-02, ACC-06 | Deletion stays in the Supabase dashboard |

#### Behaviour Rules

| Situation | Expected behaviour |
|-----------|--------------------|
| Member reports the same link twice | One open report per member per link; button shows "reported" |
| Several members report one link | One queue entry with all reasons; one decision closes them all |
| Reporting own link | Not offered; edit or delete instead |
| Effect of a report | Link stays visible until the admin acts. No auto-hide |
| Visitor wants to report | Not possible, because nothing is posted anonymously. The guidelines page gives a contact |
| Admin decision | Remove, edit, or dismiss |
| Who sees the reporter | Admin only |
| Informing the reporter | v1: nothing beyond the link disappearing or staying. Status per report is v1.x |
| Informing the author of a removed link | Reason stored on the link and visible to the author and admin (in-app, in "My links" or on the game page). No email |
| Content rows | Soft delete, so mistakes can be undone |

#### Differentiators

| ID | Feature | Value | Complexity | Notes |
|----|---------|-------|------------|-------|
| MOD-D1 | Chat or email notification to the admin on new report or proposal | Fast response without checking the site | LOW-MEDIUM | Database webhook to Edge Function to e.g. a Discord webhook. First thing to add after v1 |
| MOD-D2 | Report outcome shown to the reporter | Encourages reporting | LOW | v1.x |
| MOD-D3 | Several admins | Cover for holidays | LOW | Free if the role is a per-user value rather than one hard-coded ID. Do that from the start |

#### Anti-Features

| Anti-Feature | Why Requested | Why Problematic | Alternative |
|--------------|---------------|-----------------|-------------|
| Auto-hide after N reports | Self-cleaning | With few members, one or two people can hide anything | Admin decides |
| Pre-approval of every link | Quality | Delays the core loop and loads the admin; members are already vetted | Publish at once, report later |
| Appeals, strikes, public moderation log | Transparency (Lobsters has a log) | Process for strangers | Talk in the chat |
| Automated spam or content filtering | Safety | No open sign-up means little spam | Suspend |
| Comments as a feedback channel | Discussion | Already deferred to v2 | Report note |

## Feature Dependencies

```
Database schema + access rules
    ├──> Public browsing (CAT-01..04, LNK-01)        <── admin seeds a few games by hand
    └──> Accounts (invite, pseudonym, roles)
              ├──> Add / edit / delete links (LNK-02..07)
              │         ├──> Upvotes and sorting (VOT-01..03)
              │         └──> Reports (MOD-03) ──> Admin queue (MOD-04, MOD-05)
              ├──> Suspend / member admin (ACC-06, MOD-06)
              └──> Game proposals (CAT-05) ──requires──> IGDB terms check + Edge Function
                        └──> Approval + "My proposals" (CAT-06, CAT-07) ──joins──> Admin queue

Guidelines page (MOD-01) ──before──> first invitation
Custom SMTP ──required only by──> email invites, self-service reset, request-access form
LNK-D1 (YouTube title) ──enhances──> LNK-02
MOD-D1 (notification) ──enhances──> MOD-04
```

### Dependency Notes

- **All write features require accounts and access rules.** The frontend talks to the database directly, so each rule above (no self-vote, suspended cannot write, URL immutable) belongs in the database, with the UI only mirroring it.
- **Foreign keys and soft delete are schema decisions.** Member removal, game hiding, link removal and duplicate blocking all depend on them. Decide them in the first backend phase.
- **The duplicate rule interacts with soft delete.** Uniqueness must ignore links deleted by their author but keep blocking links removed by the admin.
- **URL normalisation must exist before real links are entered**, otherwise duplicates have to be merged by hand.
- **The IGDB check blocks only CAT-05.** The rest of the catalogue needs a game table where the IGDB ID is optional.

## MVP Definition

### Launch With (v1)

In suggested build order:

- [ ] Database-backed catalogue and link list, public read (CAT-01..04, LNK-01, LNK-03)
- [ ] Invite-link accounts with pseudonym, roles, suspension, guidelines and privacy page (ACC-01..08, MOD-01, MOD-02, MOD-06)
- [ ] Add, edit, delete links with validation and duplicate detection, plus YouTube title fill (LNK-02, LNK-04..07, LNK-D1)
- [ ] Upvotes and sorting (VOT-01..03)
- [ ] Reports and admin queue (MOD-03..05)
- [ ] Game proposals with IGDB and approval (CAT-05..08)

Invite the group once voting works; reports and proposals can follow while the admin seeds games by hand.

### Add After Validation (v1.x)

- [ ] Admin notifications (MOD-D1): when reports or proposals sit unnoticed
- [ ] Recently added links, link count on tiles (CAT-D1, CAT-D2): when members ask what is new
- [ ] Language and tag filters, "My links" (LNK-D2, D4, D5): when a game has more than about 15 links
- [ ] Custom SMTP with self-service reset and request-access form (ACC-D3): when admin-sent links become a chore
- [ ] Report status for reporters, show who upvoted (MOD-D2, VOT-D2)

### Future Consideration (v2+)

- [ ] Comments: already deferred
- [ ] Dead-link checker (LNK-D6): only if broken links pile up
- [ ] Alternative login providers (ACC-D2)

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Public browsing with real data | HIGH | LOW | P1 |
| Invite-link accounts and pseudonyms | HIGH | MEDIUM | P1 |
| Add / edit / delete links | HIGH | MEDIUM | P1 |
| Duplicate detection | MEDIUM | MEDIUM | P1 |
| Upvotes and sorting | HIGH | LOW | P1 |
| Reports and admin queue | MEDIUM | MEDIUM | P1 |
| Game proposals via IGDB | HIGH | HIGH | P1 |
| YouTube title auto-fill | MEDIUM | LOW | P2 |
| Admin notifications | MEDIUM | LOW | P2 |
| Recently added, link counts | MEDIUM | LOW | P2 |
| Request-access form | LOW | MEDIUM | P3 |
| Dead-link checker | LOW | MEDIUM | P3 |

## Competitor Feature Analysis

| Feature | Lobsters | Hacker News | Discourse / LinkAce | Our Approach |
|---------|----------|-------------|---------------------|--------------|
| Joining | Invitation, public invite tree | Open | Discourse: invites with expiry | Admin invite link per person |
| Duplicates | Normalised URL, 30-day repost block | Limited reposts allowed | not checked | One link per game, permanently; offer upvote |
| Edit / delete own | 6-hour edit window, soft delete | Delete discouraged for reposting | not checked | Edit except URL, soft delete, no window |
| Bad content | Flags with preset reasons, review queue, public log | Flags | LinkAce: dead-link checks (per third-party comparisons) | Reports with reasons, one admin queue |
| Removing a member | Deactivation keeps stories | Histories generally kept | Discourse: anonymise preferred over delete | Suspend by default; on delete keep links as "former member" |

## Open Points for Phase Research

- Whether `generateLink` with type `invite` can re-issue for a pending user, and whether it works with public sign-up disabled. Test in the project.
- Current default of the Supabase link expiry setting (sources disagree: 1 h or 24 h).
- IGDB terms on storing data and covers, and attribution (already open in PROJECT.md).
- Which IGDB `game_type` values to offer in proposals.

## Sources

Tiers are from the project's confidence seam: web page fetches and unverified searches rate LOW, cross-checked searches MEDIUM. Official pages below are primary sources even where the seam rates the fetch LOW; re-check them when implementing.

- [Lobsters about page](https://lobste.rs/about): invitations, flags, duplicate matching, moderation log
- [Lobsters story model](https://raw.githubusercontent.com/lobsters/lobsters/master/app/models/story.rb) and [user model](https://raw.githubusercontent.com/lobsters/lobsters/master/app/models/user.rb): edit window, repost block, soft delete, deactivation
- [Hacker News FAQ](https://news.ycombinator.com/newsfaq.html): reposts, deletion, account histories
- [Discourse: deleting a user](https://meta.discourse.org/t/deleting-a-user-on-discourse/123214) and [creating invites](https://meta.discourse.org/t/creating-and-using-invites/263314)
- [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp): default mailer limits
- [Supabase Auth mail handler](https://raw.githubusercontent.com/supabase/auth/master/internal/api/mail.go): generated invite and recovery links send no email
- [Supabase user management](https://supabase.com/docs/guides/auth/managing-user-data): cascade, token validity after deletion
- [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates): link prefetching
- [Supabase OTP expiry troubleshooting](https://supabase.com/docs/guides/troubleshooting/otp-verification-failures-token-has-expired-or-otp_expired-errors) (search summary)
- [IGDB API docs](https://api-docs.igdb.com/): `game_type`, `version_parent`, deprecated `category`
- YouTube oEmbed: one direct request with a public video and an `Origin` header (2026-12-27); no official YouTube documentation was read
- [LinkAce](https://github.com/Kovah/LinkAce) and third-party comparisons: dead-link checking (LOW)

---
*Feature research for: small-group game tutorial link portal*
*Researched: 2026-12-27*
