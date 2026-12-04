import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "@/db";
import {
  cardPrintings,
  cards,
  sets,
  type CardPrintingRecord,
  type CardRecord,
  type SetRecord,
} from "@/db/schema";

export type CardSortOption =
  | "set_asc"
  | "cost_asc"
  | "cost_desc"
  | "bp_desc"
  | "name_asc"
  | "rarity_desc";

export interface CardSearchParams {
  q?: string;
  colors?: string[];
  types?: string[];
  rarities?: string[];
  sets?: string[];
  costMin?: number;
  costMax?: number;
  bpMin?: number;
  bpMax?: number;
  family?: string;
  keyword?: string;
  sort?: CardSortOption;
  page?: number;
  limit?: number;
}

export interface CardSearchResult {
  items: CardRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FilterFacets {
  sets: Array<SetRecord & { cardCount: number }>;
  families: Array<{ name: string; count: number }>;
  keywords: Array<{ name: string; count: number }>;
  rarities: Array<{ name: string; count: number }>;
  totalCards: number;
}

export interface CardDetailData {
  card: CardRecord;
  primarySet: SetRecord | null;
  printings: Array<CardPrintingRecord & { set: SetRecord | null }>;
}

function buildTextArrayLiteral(values: string[]) {
  return sql`ARRAY[${sql.join(
    values.map((v) => sql`${v}`),
    sql`, `
  )}]::text[]`;
}

export async function searchCards(
  params: CardSearchParams
): Promise<CardSearchResult> {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(120, Math.max(12, params.limit ?? 60));
  const offset = (page - 1) * limit;

  const conditions: SQL[] = [];

  const q = params.q?.trim();
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(cards.name, pattern),
        ilike(cards.id, pattern),
        ilike(cards.effectText, pattern),
        sql`array_to_string(${cards.families}, ' ') ILIKE ${pattern}`,
        sql`array_to_string(${cards.keywords}, ' ') ILIKE ${pattern}`
      )!
    );
  }

  if (params.colors && params.colors.length > 0) {
    conditions.push(
      sql`${cards.colors} && ${buildTextArrayLiteral(params.colors)}`
    );
  }

  if (params.types && params.types.length > 0) {
    conditions.push(inArray(cards.cardType, params.types));
  }

  if (params.rarities && params.rarities.length > 0) {
    conditions.push(inArray(cards.rarity, params.rarities));
  }

  if (params.sets && params.sets.length > 0) {
    const setList = params.sets;
    conditions.push(
      or(
        inArray(cards.primarySetCode, setList),
        sql`EXISTS (
          SELECT 1 FROM ${cardPrintings}
          WHERE ${cardPrintings.cardId} = ${cards.id}
            AND ${inArray(cardPrintings.setCode, setList)}
        )`
      )!
    );
  }

  if (typeof params.costMin === "number" && !Number.isNaN(params.costMin)) {
    conditions.push(gte(cards.cost, params.costMin));
  }
  if (typeof params.costMax === "number" && !Number.isNaN(params.costMax)) {
    conditions.push(lte(cards.cost, params.costMax));
  }

  if (typeof params.bpMin === "number" && !Number.isNaN(params.bpMin)) {
    conditions.push(gte(cards.maxBp, params.bpMin));
  }
  if (typeof params.bpMax === "number" && !Number.isNaN(params.bpMax)) {
    conditions.push(lte(cards.minBp, params.bpMax));
  }

  if (params.family?.trim()) {
    conditions.push(
      sql`${cards.families} @> ${buildTextArrayLiteral([params.family.trim()])}`
    );
  }

  if (params.keyword?.trim()) {
    conditions.push(
      sql`${cards.keywords} @> ${buildTextArrayLiteral([params.keyword.trim()])}`
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  let orderByClauses;
  switch (params.sort) {
    case "cost_asc":
      orderByClauses = [asc(cards.cost), asc(cards.id)];
      break;
    case "cost_desc":
      orderByClauses = [desc(cards.cost), asc(cards.id)];
      break;
    case "bp_desc":
      orderByClauses = [
        sql`${cards.maxBp} DESC NULLS LAST`,
        desc(cards.cost),
        asc(cards.id),
      ];
      break;
    case "name_asc":
      orderByClauses = [asc(cards.name), asc(cards.id)];
      break;
    case "rarity_desc":
      orderByClauses = [
        sql`CASE ${cards.rarity}
          WHEN 'X-Rare' THEN 1
          WHEN 'Master Rare' THEN 2
          WHEN 'Rare' THEN 3
          WHEN 'Uncommon' THEN 4
          WHEN 'Common' THEN 5
          ELSE 6
        END ASC`,
        asc(cards.id),
      ];
      break;
    case "set_asc":
    default:
      orderByClauses = [asc(cards.id)];
      break;
  }

  const [countRows, items] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(cards)
      .where(whereClause),
    db
      .select()
      .from(cards)
      .where(whereClause)
      .orderBy(...orderByClauses)
      .limit(limit)
      .offset(offset),
  ]);

  const total = countRows[0]?.count ?? 0;

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getFilterFacets(): Promise<FilterFacets> {
  const [setRows, familyRows, keywordRows, rarityRows, totalRows] =
    await Promise.all([
      db
        .select({
          code: sets.code,
          name: sets.name,
          japaneseTitle: sets.japaneseTitle,
          englishTitle: sets.englishTitle,
          productType: sets.productType,
          block: sets.block,
          releaseDate: sets.releaseDate,
          sortOrder: sets.sortOrder,
          cardCount: sql<number>`count(DISTINCT ${cardPrintings.cardId})::int`,
        })
        .from(sets)
        .leftJoin(cardPrintings, eq(sets.code, cardPrintings.setCode))
        .groupBy(sets.code)
        .orderBy(asc(sets.sortOrder)),
      db.execute<{ name: string; count: number }>(sql`
        SELECT f AS name, count(*)::int AS count
        FROM ${cards}, unnest(${cards.families}) AS f
        GROUP BY f
        ORDER BY count DESC, f ASC
      `),
      db.execute<{ name: string; count: number }>(sql`
        SELECT k AS name, count(*)::int AS count
        FROM ${cards}, unnest(${cards.keywords}) AS k
        GROUP BY k
        ORDER BY count DESC, k ASC
      `),
      db
        .select({
          name: cards.rarity,
          count: sql<number>`count(*)::int`,
        })
        .from(cards)
        .groupBy(cards.rarity),
      db.select({ count: sql<number>`count(*)::int` }).from(cards),
    ]);

  return {
    sets: setRows,
    families: Array.from(familyRows),
    keywords: Array.from(keywordRows),
    rarities: rarityRows,
    totalCards: totalRows[0]?.count ?? 0,
  };
}

export async function getCardById(
  rawId: string
): Promise<CardDetailData | null> {
  const normalizedId = decodeURIComponent(rawId).trim().toUpperCase();
  const [card] = await db
    .select()
    .from(cards)
    .where(eq(cards.id, normalizedId))
    .limit(1);

  if (!card) return null;

  const [primarySetRows, printingRows] = await Promise.all([
    db
      .select()
      .from(sets)
      .where(eq(sets.code, card.primarySetCode))
      .limit(1),
    db
      .select({
        printing: cardPrintings,
        set: sets,
      })
      .from(cardPrintings)
      .leftJoin(sets, eq(cardPrintings.setCode, sets.code))
      .where(eq(cardPrintings.cardId, card.id))
      .orderBy(asc(sets.sortOrder)),
  ]);

  return {
    card,
    primarySet: primarySetRows[0] ?? null,
    printings: printingRows.map((row) => ({
      ...row.printing,
      set: row.set,
    })),
  };
}
