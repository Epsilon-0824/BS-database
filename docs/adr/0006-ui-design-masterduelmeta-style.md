# ADR-0006: UI/UX Direction — Master Duel Meta-Inspired Card Database

- **Status**: Accepted
- **Date**: 2026-12-05

## Context

We need a concrete UI/UX direction for the public Battle Spirits card search & browse web app.

## Decision

Model the UI and interaction patterns after **Master Duel Meta** (`masterduelmeta.com`), adapted to Battle Spirits:

1. **Visual Theme**: Dark-mode-first, high-contrast TCG aesthetic (deep slate/navy surfaces, crisp borders, and color-coded accents for Battle Spirits' 6 colors: Red, Purple, Green, White, Yellow, Blue).
2. **Search & Filter Layout**:
   - Prominent top search bar (name, effect text, family/trait, card number).
   - Left filter sidebar on desktop / slide-over drawer on mobile: Color, Card Type (`Spirit`, `Brave`, `Nexus`, `Magic`), Cost, Rarity, Set (`BS01`–`BS13`, `SD01`–`SD08`), Family/Trait, and BP range.
   - Active filter chips + live result count + Grid / List view toggle.
3. **Card Inspection**:
   - Artwork-first responsive card grid.
   - Clicking a card opens a fast **Card Detail Modal** (intercepted route / modal with shareable `/cards/[id]` URL) displaying card artwork, cost & reduction symbols, Level/Core/BP table, Brave stats, formatted effect text with keyword badges, and set/printing info.

## Consequences

- Requires clean, structured parsing of Battle Spirits keywords, level tables, and reduction symbols during wiki ingestion so the UI can render rich badges and tables rather than raw text blobs.
- Card image quality and fast loading (WebP + Next.js `<Image>` / responsive grid) are critical to the browsing experience.
