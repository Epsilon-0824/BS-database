# ADR-0001: Game Scope, Product Goal, and Initial Data Source

- **Status**: Accepted
- **Date**: 2026-12-05

## Context

We are starting a new Battle Spirits TCG database project from scratch. We need to bound the initial domain, primary user-facing product, and data acquisition strategy before designing the schema and tech stack.

## Decision

1. **Game Scope**: Target **Battle Spirits (Original Japanese / Asian English)** rather than Battle Spirits Saga (Western reboot).
2. **Primary Product**: Build a **public card search and deckbuilder web application**.
3. **Initial Data Source**: Source card metadata, translations, and set information from **community wikis (e.g., Battle Spirits Wiki)**.

## Consequences

- The domain model must support Original Battle Spirits mechanics (6 colors, Spirits/Ultimates/Braves/Nexuses/Grandwalkers/Magic, multi-face Tensei cards, Revival cards, and 15+ years of sets/promos).
- Localization is a first-class concern: cards have canonical Japanese names/text alongside community/official English translations.
- A dedicated ingestion/normalization pipeline will be needed to parse semi-structured wiki markup into a clean relational schema.
