# ADR-0002: Early / Brave Era Scope, English-Only, and Search-Only MVP

- **Status**: Accepted
- **Date**: 2026-12-05
- **Refines**: [ADR-0001](0001-game-scope-and-product-goal.md)

## Context

Original Battle Spirits spans 15+ years and has accumulated complex mechanics (Ultimates, double-sided Tensei cards, Grandwalker Nexuses, Contracts) as well as bilingual JP/EN data requirements and deckbuilder rules. Trying to model all of these in v1 would delay delivery unnecessarily.

## Decision

1. **Era Scope**: Restrict v1 to **early Battle Spirits (Brave era)** — pre-Ultimate, single-faced cards only (`Spirit`, `Brave`, `Nexus`, `Magic`).
2. **Language**: **English only** (using English card names, traits, and effect text from the wiki; no Japanese full-text search or localization tables in v1).
3. **MVP Product Scope**: **Card search and browse only** — defer deckbuilding, user accounts, and banlist/restriction enforcement to a later phase.

## Consequences

- **Simpler Schema**: No need for `CardFace` (double-sided), `Ultimate` summon conditions, `Grandwalker` core-charge mechanics, `Deck`, or `DeckCard` tables in v1.
- **Cleaner Ingestion**: Wiki parsing only needs to handle single-faced Spirit, Brave, Nexus, and Magic templates.
- **Focused UX**: Engineering effort goes directly into fast, accurate card search, filtering, and clean card detail pages.
