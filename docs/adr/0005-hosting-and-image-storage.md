# ADR-0005: Hosting, Database Environment, and Image Storage

- **Status**: Proposed
- **Date**: 2026-12-05

## Context

We need a clean local development workflow and a low-cost, reliable production hosting setup for the Next.js app, PostgreSQL database, and ~1,500–2,000 card images.

## Decision

1. **PostgreSQL**:
   - **Local Dev**: Docker Compose (`postgres:16`) for fast, isolated local development and migrations.
   - **Production**: Managed PostgreSQL on **Neon** or **Supabase**.
2. **Backend / App Hosting**:
   - Next.js App Router hosts both the UI and backend API/Server Components in a single deployable service (deployable to **Vercel**, **Railway**, **Fly.io**, or Docker).
3. **Card Image Storage**:
   - Download and convert wiki card images to WebP during ingestion rather than hotlinking wiki URLs.
   - Store in **Cloudflare R2** (or Supabase Storage) in production, and serve from local disk/storage in dev.

## Consequences

- Zero-downtime schema migrations via `drizzle-kit` against both local Docker Postgres and prod Neon/Supabase.
- No hotlinking fragility or wiki bandwidth abuse.
- Single-service deployment keeps operational overhead minimal.
