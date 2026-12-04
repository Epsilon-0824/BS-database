# ADR-0004: Set Range and Wiki Ingestion Strategy

- **Status**: Accepted
- **Date**: 2026-12-05

## Context

"Early / Brave era" Battle Spirits can mean different set ranges. We need an exact boundary for v1 ingestion and a repeatable pipeline to extract structured data from the Battle Spirits Wiki.

## Decision

1. **Set Range**: Ingest **`BS01`–`BS13`** (Main Booster Sets 1–13, covering Classic through Constellation/Brave block) and **`SD01`–`SD08`** (Starter Decks 1–8).
2. **Ingestion Pipeline**: Build a repeatable TypeScript CLI pipeline (`ingest`) that:
   - Fetches wikitext/pages via the Battle Spirits Wiki MediaWiki API (respecting rate limits).
   - Parses card infoboxes and effect blocks into validated JSON (via Zod).
   - Upserts `sets`, `cards`, and `card_printings` into PostgreSQL idempotently.

## Consequences

- Roughly 1,500–2,000 cards across 21 products — small enough for fast full re-ingestion and local testing.
- Separating raw fetch/parse from DB upsert lets us inspect parsed JSON and fix wiki template edge cases without hammering the wiki or corrupting the DB.
