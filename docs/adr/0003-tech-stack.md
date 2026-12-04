# ADR-0003: Tech Stack — Next.js, PostgreSQL, and Drizzle ORM

- **Status**: Accepted
- **Date**: 2026-12-05

## Context

We need a full-stack web framework and database that support fast relational filtering (by color, cost, type, family, set, rarity), full-text search over card names and effect text, SSR/SEO-friendly card pages, and strong TypeScript type safety.

## Decision

Adopt:
- **Framework**: Next.js (App Router, TypeScript)
- **Database**: PostgreSQL
- **ORM / Migrations**: Drizzle ORM (`drizzle-kit`)

## Consequences

- Single TypeScript codebase for web UI, API routes / Server Actions, and database schema.
- PostgreSQL enables native full-text search (`tsvector` / `pg_trgm`) and array/enum filtering for multi-color cards, families, and level-BP tables.
- Drizzle provides lightweight, SQL-close schema definitions and type-safe queries without heavy runtime overhead.
