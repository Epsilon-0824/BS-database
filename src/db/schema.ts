import {
  pgTable,
  text,
  integer,
  jsonb,
  serial,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export interface SymbolCount {
  color: string;
  count: number;
}

export interface CardLevelStat {
  level: string;
  cores: number;
  bp: number | null;
  bpModifier: string | null;
}

export const sets = pgTable(
  "sets",
  {
    code: text("code").primaryKey(),
    name: text("name").notNull(),
    japaneseTitle: text("japanese_title"),
    englishTitle: text("english_title"),
    productType: text("product_type").notNull(), // 'booster' | 'starter'
    block: text("block").notNull(), // 'Classic' | 'Gekiha' | 'Constellation'
    releaseDate: text("release_date"),
    sortOrder: integer("sort_order").notNull(),
  },
  (table) => [index("sets_sort_order_idx").on(table.sortOrder)]
);

export const cards = pgTable(
  "cards",
  {
    id: text("id").primaryKey(), // canonical card number e.g. BS01-X01, SD01-001
    wikiTitle: text("wiki_title").notNull().unique(),
    name: text("name").notNull(),
    jpName: text("jp_name"),
    cardType: text("card_type").notNull(), // 'Spirit' | 'Brave' | 'Nexus' | 'Magic'
    colors: text("colors").array().notNull(),
    cost: integer("cost").notNull().default(0),
    reductions: jsonb("reductions").$type<SymbolCount[]>().notNull().default([]),
    totalReductions: integer("total_reductions").notNull().default(0),
    symbols: jsonb("symbols").$type<SymbolCount[]>().notNull().default([]),
    totalSymbols: integer("total_symbols").notNull().default(0),
    families: text("families").array().notNull().default([]),
    keywords: text("keywords").array().notNull().default([]),
    braveCondition: text("brave_condition"),
    levels: jsonb("levels").$type<CardLevelStat[]>().notNull().default([]),
    minBp: integer("min_bp"),
    maxBp: integer("max_bp"),
    effectText: text("effect_text").notNull().default(""),
    rawEffectWikitext: text("raw_effect_wikitext").notNull().default(""),
    rarity: text("rarity").notNull(),
    primarySetCode: text("primary_set_code")
      .notNull()
      .references(() => sets.code),
    imagePath: text("image_path").notNull(),
    fallbackImageUrl: text("fallback_image_url"),
    sourceImageFile: text("source_image_file"),
    artist: text("artist"),
    flavorText: text("flavor_text"),
    rulings: text("rulings"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("cards_name_idx").on(table.name),
    index("cards_type_idx").on(table.cardType),
    index("cards_cost_idx").on(table.cost),
    index("cards_rarity_idx").on(table.rarity),
    index("cards_primary_set_idx").on(table.primarySetCode),
    index("cards_min_bp_idx").on(table.minBp),
    index("cards_max_bp_idx").on(table.maxBp),
    index("cards_colors_gin_idx").using("gin", table.colors),
    index("cards_families_gin_idx").using("gin", table.families),
    index("cards_keywords_gin_idx").using("gin", table.keywords),
  ]
);

export const cardPrintings = pgTable(
  "card_printings",
  {
    id: serial("id").primaryKey(),
    cardId: text("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    setCode: text("set_code")
      .notNull()
      .references(() => sets.code, { onDelete: "cascade" }),
    cardNumber: text("card_number").notNull(),
    rarity: text("rarity").notNull(),
    artist: text("artist"),
    flavorText: text("flavor_text"),
  },
  (table) => [
    uniqueIndex("card_printings_unique_idx").on(
      table.cardId,
      table.setCode,
      table.cardNumber
    ),
    index("card_printings_set_idx").on(table.setCode),
  ]
);

export const setsRelations = relations(sets, ({ many }) => ({
  cards: many(cards),
  printings: many(cardPrintings),
}));

export const cardsRelations = relations(cards, ({ one, many }) => ({
  primarySet: one(sets, {
    fields: [cards.primarySetCode],
    references: [sets.code],
  }),
  printings: many(cardPrintings),
}));

export const cardPrintingsRelations = relations(cardPrintings, ({ one }) => ({
  card: one(cards, {
    fields: [cardPrintings.cardId],
    references: [cards.id],
  }),
  set: one(sets, {
    fields: [cardPrintings.setCode],
    references: [sets.code],
  }),
}));

export type SetRecord = typeof sets.$inferSelect;
export type CardRecord = typeof cards.$inferSelect;
export type CardPrintingRecord = typeof cardPrintings.$inferSelect;
