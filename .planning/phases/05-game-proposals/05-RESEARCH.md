---
phase: 05-game-proposals
---

# Phase 5 · Research

## Catalogue and proposal lifecycle

`public.games` already has the proposed, approved and rejected states, an approved-only RLS policy and a unique provider/ID pair. Keep the public catalogue query and existing slugs. Add private proposal metadata keyed by game ID for submitter, decision and rejection reason. Allocate a stable slug with a canonical QID suffix and handle a conflicting slug without overwriting data. Keep a rejected Wikidata ID reserved. The proposals API exposes only the caller's own details or the admin review projection. Duplicate lookup exposes state only. Preserve creator attribution as an optional reference so account deletion does not discard pending proposals.

## Wikidata lookup

Use the MediaWiki Action API on a fixed Wikidata host. Use `wbsearchentities` for names, then batch the small candidate list with `wbgetentities` to inspect claims and resolve redirects. For a submitted QID, fetch that entity again through the backend and derive the saved metadata from the authoritative response. Read game class from P31, genre from P136 and platforms from P400. Use verified QID mappings to the existing enums, an English label with Wikidata label fallback, “Other” for an unmapped genre and no inferred platform when none maps.

Bound queries, candidate batches and timeouts. Use an identifiable User-Agent, handle throttling and show an explicit service-unavailable state. Search sends the query to Wikidata through the portal backend. Account identifiers and private proposal data stay in the portal. Use fixtures in automated tests and a real lookup only as a manual check.

- [Wikidata data access](https://www.wikidata.org/wiki/Help:Data_access)
- [Wikidata video game properties](https://www.wikidata.org/wiki/Wikidata:WikiProject_Video_games/Properties)
- [Wikidata video game data model](https://www.wikidata.org/wiki/Wikidata:WikiProject_Video_games)
- [MediaWiki API etiquette](https://www.mediawiki.org/wiki/API:Etiquette)

## Planning assumptions

Use standalone video games for the MVP. Exclude records explicitly classified as downloadable content, expansion packs, compilations or bundles, and treat editions as separate proposals only when Wikidata classifies them as standalone games. Keep eligibility in one tested backend predicate so the product rule can be adjusted before execution. Reuse the existing English interface and labelled controls. Keep voting, reporting and the combined administration queue in their existing phases.
