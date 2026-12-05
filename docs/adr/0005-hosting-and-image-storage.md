# ADR-0005: Hosting, Database Environment, and Image Storage

- **Status**: Accepted
- **Date**: 2026-12-05

## Context

We need a clean local development workflow and a low-cost, reliable production hosting setup for the Next.js app, PostgreSQL database, and ~1,500–2,000 card images.

## Decision

1. **PostgreSQL**:
   - **Local Dev**: Docker Compose (`postgres:16`) for fast, isolated local development and migrations.
   - **Production**: Managed PostgreSQL on **Neon**, using the pooled connection string for the serverless app.
2. **Backend / App Hosting**:
   - **Production**: Vercel Hobby, connected to the GitHub `master` branch.
   - Next.js App Router hosts both the UI and backend API/Server Components in a single deployable service.
3. **Card Image Storage**:
   - Download and convert wiki card images to WebP during ingestion rather than hotlinking wiki URLs.
   - Store in **Cloudflare R2** (or Supabase Storage) in production, and serve from local disk/storage in dev.
   - Until object storage is connected, production falls back to the source wiki image URLs because generated local WebP files are not tracked in Git.

## Consequences

- Schema changes are applied with Drizzle against local Docker Postgres and production Neon.
- Vercel and Neon free-tier usage limits apply; Neon may scale to zero after inactivity.
- Object storage will avoid hotlinking fragility and wiki bandwidth use once connected; the initial deployment depends on source wiki image URLs.
- Single-service deployment keeps operational overhead minimal.
