# BS Meta DB — Battle Spirits TCG Card Database

A Master Duel Meta-inspired card search and reference database for **Early / Brave Era Battle Spirits (English)**: booster sets `BS01`–`BS13` and starter decks `SD01`–`SD08`.

## Tech Stack

- **Framework**: Next.js 15 (App Router, TypeScript, Tailwind CSS)
- **Database**: PostgreSQL 16 + Drizzle ORM
- **Ingestion**: Battle Spirits Wiki (MediaWiki API) → Zod/wikitext parser → WebP (`sharp`) → PostgreSQL

## Architecture Docs

- [Domain Glossary](docs/glossary.md)
- [ADR-0001: Game Scope & Product Goal](docs/adr/0001-game-scope-and-product-goal.md)
- [ADR-0002: Era, Language, and MVP Scope](docs/adr/0002-era-language-and-mvp-scope.md)
- [ADR-0003: Tech Stack](docs/adr/0003-tech-stack.md)
- [ADR-0004: Set Range & Ingestion](docs/adr/0004-set-range-and-ingestion.md)
- [ADR-0005: Hosting & Image Storage](docs/adr/0005-hosting-and-image-storage.md)
- [ADR-0006: Master Duel Meta-Style UI](docs/adr/0006-ui-design-masterduelmeta-style.md)

## Run the Full App in Docker

Build and start the app and PostgreSQL together:

```bash
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). The PostgreSQL data is kept in the `pgdata` Docker volume. On a fresh database, follow the schema and ingestion steps in Local Development before using the app.

## Local Development

1. **Start PostgreSQL (Docker Desktop must be running)**:
   ```bash
   docker compose up -d
   ```

2. **Copy `.env.example` to `.env`** (already pre-configured for local Docker Postgres):
   ```bash
   cp .env.example .env
   ```

3. **Push schema to PostgreSQL**:
   ```bash
   pnpm db:push
   ```

4. **Ingest cards & images from Battle Spirits Wiki**:
   ```bash
   # Full fetch + WebP conversion + DB seed
   pnpm ingest

   # Or reuse cached wiki JSON in data/wiki-cache/
   pnpm ingest -- --use-cache

   # Or seed DB only from parsed cache
   pnpm ingest:seed
   ```

5. **Run the development server**:
   ```bash
   pnpm dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
