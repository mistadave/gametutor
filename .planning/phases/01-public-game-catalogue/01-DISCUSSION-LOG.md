# Phase 1: Public Game Catalogue - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-27
**Phase:** 1-Public Game Catalogue
**Areas discussed:** Hosting and operation, Starting games, Tiles, search and filters
**Offered but not selected:** Game page without links

---

## Hosting and operation

| Question | Options presented | User's choice |
|----------|-------------------|---------------|
| Where is the app hosted? | Cloudflare (recommended); GitHub Pages; Netlify or Vercel; You decide | Free text: as a Docker image, or directly at a web provider of the user's choice that can host the Angular build; Supabase as backend |
| What goes online first, and is there a domain? | Asked as text | Docker first, domain still open |
| Free Supabase projects pause after 7 days of low activity | Scheduled query (recommended); Accept pauses; Paid Pro plan | Accept pauses |
| When does the portal go public? | End of Phase 1 (recommended); Before Phase 2 | End of Phase 1 |

**Notes:** The user wants to test everything locally with Docker first.

---

## Starting games

| Question | Options presented | User's choice |
|----------|-------------------|---------------|
| Where does the game data come from? | Fetch once from IGDB (recommended); Enter by hand | Free text: is there another database that needs no login? |
| Asked again after a Wikidata check | IGDB with Twitch account (recommended); IGDB by hand for now; Wikidata instead of IGDB | Wikidata instead of IGDB |
| What do tiles show without covers? | Designed tile (recommended); Designed, image optional | Designed tile |
| How are Wikidata's fine-grained genres handled? | Own short list (recommended); Wikidata unchanged | Own short list |
| Which games at the start? | User supplies a list; Suggestion from Claude | Suggestion from Claude |
| Does the suggested list of 15 fit? | Fits; With changes | Fits |

**Notes:** The user added that IGDB can be used later as a second game list provider. The first Wikidata check wrongly suggested gaps (Elden Ring without PlayStation, Minecraft missing); these came from the query, not from Wikidata. A corrected query found all 15 games.

---

## Tiles, search and filters

| Question | Options presented | User's choice |
|----------|-------------------|---------------|
| What does a tile show besides the name? | Name, genre, platforms (recommended); Name and genre only | Name, genre, platforms |
| How do the filters work? | Several values (recommended); One value per filter | Several values |
| Are search and filters part of the address? | Yes (recommended); No | Yes |

---

## Claude's Discretion

- Platform grouping, game page before links exist, form of the game address, Supabase region, web server in the image

## Deferred Ideas

- IGDB as a second game list provider
