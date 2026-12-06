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
   - Store production images in a **Neon Object Storage** `public_read` bucket and serve them from its public object URL.
   - Keep generated WebP files local and out of Git. Upload them to the bucket with `pnpm storage:upload-images`.
   - Configure `NEON_STORAGE_ENDPOINT`, `NEON_STORAGE_REGION`, `NEON_STORAGE_BUCKET`, and branch-scoped S3 credentials in environment variables. The access key ID is Neon’s credential `token_id`; the secret is `s3_secret_access_key` (not a Neon management API key).
   - Create the bucket as `public_read` for anonymous image delivery. Set `NEXT_PUBLIC_CARD_IMAGE_BASE_URL` to the branch storage endpoint (without the bucket name); local `/cards/<id>.webp` paths then resolve to `<endpoint>/<bucket>/<id>.webp`. Uploads use the card filename as the object key in the `cards` bucket. Local development uses generated files directly.
   - The wiki image URL remains a fallback for cards without an uploaded WebP.

## Consequences

- Schema changes are applied with Drizzle against local Docker Postgres and production Neon.
- Vercel and Neon free-tier usage limits apply; Neon may scale to zero after inactivity.
- Until the Neon bucket is configured and the public object URL is set, production continues to depend on source wiki image URLs.
- Object storage avoids hotlinking fragility and keeps the image collection out of the Git repository and Vercel source upload.
- Single-service deployment keeps operational overhead minimal.
