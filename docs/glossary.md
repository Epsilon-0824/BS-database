# Battle Spirits TCG Database — Domain Glossary

> Living glossary updated during the design interview. Scoped to **Early / Brave Era Battle Spirits (English)**.

## Core Entities

- **Card**: A distinct game card in English, identified by its canonical card number (e.g., `BS10-X01`) or rules identity, with its name, card type, color(s), cost, reduction symbols, effect text, and type-specific stats.
- **Card Printing (Print)**: A specific physical release of a Card in a **Set**, carrying `set_code`, `card_number`, `rarity`, `illustrator`, and `image_url`. (Allows tracking reprints or alternate arts without duplicating rules text.)
- **Set / Expansion**: A released product (Booster Set, Starter Deck, or Promo series) with a `code` (e.g., `BS01`, `BS10`, `SD03`), `name`, `release_date`, and `product_type`.

## Card Types (Early / Brave Era)

- **Spirit**: Creature card with summon `cost`, `reduction_symbols`, `families` (traits), `level_stats` (Lv1/Lv2/Lv3 core thresholds and BP), and `effects`.
- **Brave**: Special card with summon `cost`, `reduction_symbols`, `families`, `brave_condition` (e.g., "Cost 4 or more"), `added_bp`, `added_symbols`, and `effects` (both Spirit-form and Brave-form/When Braved).
- **Nexus**: Permanent field card with `cost`, `reduction_symbols`, and `level_stats` (Lv1/Lv2 core thresholds and effects, no BP).
- **Magic**: One-shot spell card with `cost`, `reduction_symbols`, and `effects` (`Main` / `Flash` timing).

## Shared Mechanics & Attributes

- **Color**: One of the 6 Battle Spirits colors: `Red`, `Purple`, `Green`, `White`, `Yellow`, `Blue` (cards can be mono-color or multi-color).
- **Cost & Reduction Symbols**: Base core cost to play/summon, plus colored (or generic) reduction symbols that reduce the cost by 1 per matching symbol on the player's field.
- **Level / Core / BP**: Minimum cores required to reach a level (Lv1, Lv2, Lv3) and the corresponding Battle Power (BP) for Spirits/Braves.
- **Family (Trait)**: Subtype(s) on a Spirit or Brave (e.g., `Astral Dragon`, `Blade Beast`, `Mounted Warrior`).
- **Symbol**: Gem icon(s) a Spirit, Brave, or Nexus provides on the field for cost reduction and life damage.
