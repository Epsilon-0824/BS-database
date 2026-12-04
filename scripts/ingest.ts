import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { sql } from "drizzle-orm";
import { TARGET_SETS, TARGET_SET_CODES } from "../src/lib/battle-spirits";
import {
  buildParsedCard,
  parseSetCardList,
  type ParsedCard,
  type SetListEntry,
} from "./wiki-parser";

const WIKI_API = "https://battle-spirits.fandom.com/api.php";
const CACHE_DIR = path.resolve(process.cwd(), "data/wiki-cache");
const PUBLIC_CARDS_DIR = path.resolve(process.cwd(), "public/cards");

interface WikiQueryPagesResponse {
  query?: {
    normalized?: Array<{ from: string; to: string }>;
    redirects?: Array<{ from: string; to: string }>;
    pages?: Record<
      string,
      {
        pageid?: number;
        title: string;
        missing?: boolean;
        revisions?: Array<{
          slots?: {
            main?: {
              "*"?: string;
            };
          };
        }>;
        imageinfo?: Array<{
          url?: string;
        }>;
      }
    >;
  };
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size));
  }
  return out;
}

async function fetchJson<T>(url: string, retries = 3): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "bsdatabase-ingester/0.1 (Battle Spirits archival DB)",
        },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      return (await res.json()) as T;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
  }
  throw lastErr;
}

async function fetchPagesWikitext(titles: string[]): Promise<{
  pages: Map<string, string>;
  titleAliases: Map<string, string>;
}> {
  const pages = new Map<string, string>();
  const titleAliases = new Map<string, string>();

  const batches = chunk(Array.from(new Set(titles)), 45);
  for (let idx = 0; idx < batches.length; idx++) {
    const batch = batches[idx];
    const params = new URLSearchParams({
      action: "query",
      prop: "revisions",
      rvprop: "content",
      rvslots: "main",
      redirects: "1",
      titles: batch.join("|"),
      format: "json",
    });

    const data = await fetchJson<WikiQueryPagesResponse>(
      `${WIKI_API}?${params.toString()}`
    );

    const normMap = new Map<string, string>();
    for (const n of data.query?.normalized ?? []) {
      normMap.set(n.from, n.to);
    }
    const redirMap = new Map<string, string>();
    for (const r of data.query?.redirects ?? []) {
      redirMap.set(r.from, r.to);
    }

    for (const orig of batch) {
      const n = normMap.get(orig) ?? orig;
      const finalTitle = redirMap.get(n) ?? n;
      titleAliases.set(orig, finalTitle);
    }

    for (const page of Object.values(data.query?.pages ?? {})) {
      if (page.missing) continue;
      const content = page.revisions?.[0]?.slots?.main?.["*"];
      if (content) {
        pages.set(page.title, content);
      }
    }

    if (idx + 1 < batches.length) {
      await new Promise((r) => setTimeout(r, 150));
    }
  }

  return { pages, titleAliases };
}

async function fetchImageUrls(
  fileNames: string[]
): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  const unique = Array.from(new Set(fileNames.filter(Boolean)));
  const batches = chunk(unique, 45);

  for (let idx = 0; idx < batches.length; idx++) {
    const batch = batches[idx];
    const titles = batch.map((f) =>
      f.toLowerCase().startsWith("file:") ? f : `File:${f}`
    );
    const params = new URLSearchParams({
      action: "query",
      prop: "imageinfo",
      iiprop: "url",
      titles: titles.join("|"),
      format: "json",
    });

    const data = await fetchJson<WikiQueryPagesResponse>(
      `${WIKI_API}?${params.toString()}`
    );

    const normMap = new Map<string, string>();
    for (const n of data.query?.normalized ?? []) {
      normMap.set(n.from, n.to);
    }

    const pageUrlByTitle = new Map<string, string>();
    for (const page of Object.values(data.query?.pages ?? {})) {
      const url = page.imageinfo?.[0]?.url;
      if (url) {
        pageUrlByTitle.set(page.title, url);
      }
    }

    for (const fileName of batch) {
      const prefixed = fileName.toLowerCase().startsWith("file:")
        ? fileName
        : `File:${fileName}`;
      const normalized = normMap.get(prefixed) ?? prefixed;
      const url =
        pageUrlByTitle.get(normalized) ?? pageUrlByTitle.get(prefixed);
      if (url) {
        urls.set(fileName, url);
      }
    }

    if (idx + 1 < batches.length) {
      await new Promise((r) => setTimeout(r, 120));
    }
  }

  return urls;
}

async function downloadAndConvertImage(
  cardId: string,
  url: string,
  force: boolean
): Promise<string | null> {
  await fs.mkdir(PUBLIC_CARDS_DIR, { recursive: true });
  const safeFile = `${cardId.replace(/[^A-Za-z0-9_-]/g, "_")}.webp`;
  const outPath = path.join(PUBLIC_CARDS_DIR, safeFile);

  if (!force) {
    try {
      await fs.access(outPath);
      return `/cards/${safeFile}`;
    } catch {
      // file does not exist yet
    }
  }

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "bsdatabase-ingester/0.1 (Battle Spirits archival DB)",
      },
    });
    if (!res.ok) return null;
    const arrayBuf = await res.arrayBuffer();
    await sharp(Buffer.from(arrayBuf))
      .resize({ width: 420, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(outPath);
    return `/cards/${safeFile}`;
  } catch {
    return null;
  }
}

async function runPool<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  let index = 0;
  const runners = Array.from({ length: concurrency }, async () => {
    while (index < items.length) {
      const current = items[index++];
      await worker(current);
    }
  });
  await Promise.all(runners);
}

interface CachedBundle {
  generatedAt: string;
  cards: Array<
    ParsedCard & {
      imagePath: string;
      fallbackImageUrl: string | null;
    }
  >;
  warnings: string[];
}

async function fetchAndParse(options: {
  useCache: boolean;
  downloadImages: boolean;
  forceImages: boolean;
}): Promise<CachedBundle> {
  await fs.mkdir(CACHE_DIR, { recursive: true });
  const setPagesCachePath = path.join(CACHE_DIR, "set-pages.json");
  const cardPagesCachePath = path.join(CACHE_DIR, "card-pages.json");
  const parsedCachePath = path.join(CACHE_DIR, "parsed-cards.json");

  let setPagesRecord: Record<string, string> = {};
  if (options.useCache) {
    try {
      setPagesRecord = JSON.parse(
        await fs.readFile(setPagesCachePath, "utf8")
      ) as Record<string, string>;
    } catch {
      // ignore
    }
  }

  if (Object.keys(setPagesRecord).length === 0) {
    console.log("Fetching target set pages from Battle Spirits Wiki...");
    const allWikiPages = TARGET_SETS.flatMap((s) => s.wikiPages);
    const { pages } = await fetchPagesWikitext(allWikiPages);
    setPagesRecord = Object.fromEntries(pages.entries());
    await fs.writeFile(
      setPagesCachePath,
      JSON.stringify(setPagesRecord, null, 2),
      "utf8"
    );
  }

  const allEntries: SetListEntry[] = [];
  for (const setMeta of TARGET_SETS) {
    for (const pageTitle of setMeta.wikiPages) {
      const wikitext = setPagesRecord[pageTitle];
      if (!wikitext) {
        console.warn(`Missing set page wikitext: ${pageTitle}`);
        continue;
      }
      const parsedEntries = parseSetCardList(wikitext, setMeta.code);
      console.log(
        `Set ${setMeta.code} (${pageTitle}): found ${parsedEntries.length} rows`
      );
      allEntries.push(...parsedEntries);
    }
  }

  const uniqueWikiTitles = Array.from(
    new Set(allEntries.map((e) => e.wikiTitle))
  );
  console.log(`Total unique card pages to resolve: ${uniqueWikiTitles.length}`);

  let cardCache: {
    pages: Record<string, string>;
    aliases: Record<string, string>;
  } = { pages: {}, aliases: {} };

  if (options.useCache) {
    try {
      cardCache = JSON.parse(await fs.readFile(cardPagesCachePath, "utf8"));
    } catch {
      // ignore
    }
  }

  const missingTitles = uniqueWikiTitles.filter(
    (t) => !cardCache.aliases[t] && !cardCache.pages[t]
  );

  if (missingTitles.length > 0) {
    console.log(
      `Fetching ${missingTitles.length} card pages from Battle Spirits Wiki...`
    );
    const { pages, titleAliases } = await fetchPagesWikitext(missingTitles);
    for (const [k, v] of pages.entries()) cardCache.pages[k] = v;
    for (const [k, v] of titleAliases.entries()) cardCache.aliases[k] = v;
    await fs.writeFile(
      cardPagesCachePath,
      JSON.stringify(cardCache),
      "utf8"
    );
  }

  // Group set entries by resolved canonical wiki title
  const entriesByCanonicalTitle = new Map<string, SetListEntry[]>();
  const warnings: string[] = [];

  for (const entry of allEntries) {
    const resolvedTitle = cardCache.aliases[entry.wikiTitle] ?? entry.wikiTitle;
    const list = entriesByCanonicalTitle.get(resolvedTitle) ?? [];
    list.push(entry);
    entriesByCanonicalTitle.set(resolvedTitle, list);
  }

  const parsedByCardId = new Map<string, ParsedCard>();
  const parsedByTitle = new Map<string, ParsedCard>();

  for (const [title, entries] of entriesByCanonicalTitle.entries()) {
    const wikitext = cardCache.pages[title];
    if (!wikitext) {
      warnings.push(`Missing wikitext for card page: ${title}`);
      continue;
    }
    const card = buildParsedCard(title, wikitext, entries);
    if (!card) {
      warnings.push(`Failed to parse CardTable for: ${title}`);
      continue;
    }

    // Handle potential ID collision cleanly (e.g., upstream wiki typo on BS04-091)
    let finalId = card.id;
    if (finalId === "BS04-091" && card.wikiTitle === "Euthanasia") {
      finalId = "BS04-093";
      card.id = finalId;
      for (const p of card.printings) {
        if (p.cardNumber === "BS04-091") p.cardNumber = finalId;
      }
    }
    if (parsedByCardId.has(finalId)) {
      const existing = parsedByCardId.get(finalId)!;
      if (existing.wikiTitle !== card.wikiTitle) {
        let candidate = entries[0].cardNumber;
        if (parsedByCardId.has(candidate)) {
          let suffix = 2;
          while (parsedByCardId.has(`${finalId}-${suffix}`)) suffix++;
          candidate = `${finalId}-${suffix}`;
        }
        finalId = candidate;
        card.id = finalId;
      }
    }

    parsedByCardId.set(card.id, card);
    parsedByTitle.set(title, card);
  }

  const parsedCards = Array.from(parsedByCardId.values());
  console.log(
    `Parsed ${parsedCards.length} unique cards (${warnings.length} warnings)`
  );

  // Resolve wiki image URLs
  const imageFiles = parsedCards
    .map((c) => c.sourceImageFile)
    .filter((f): f is string => Boolean(f));
  const imageUrlsPath = path.join(CACHE_DIR, "image-urls.json");
  let imageUrlsRecord: Record<string, string> = {};
  if (options.useCache) {
    try {
      imageUrlsRecord = JSON.parse(await fs.readFile(imageUrlsPath, "utf8"));
    } catch {
      // ignore
    }
  }

  const missingImageFiles = imageFiles.filter((f) => !imageUrlsRecord[f]);
  if (missingImageFiles.length > 0) {
    console.log(
      `Resolving ${missingImageFiles.length} image URLs via MediaWiki imageinfo...`
    );
    const fetchedUrls = await fetchImageUrls(missingImageFiles);
    for (const [k, v] of fetchedUrls.entries()) {
      imageUrlsRecord[k] = v;
    }
    await fs.writeFile(
      imageUrlsPath,
      JSON.stringify(imageUrlsRecord, null, 2),
      "utf8"
    );
  }

  const enrichedCards: CachedBundle["cards"] = parsedCards.map((c) => {
    const fallbackUrl = c.sourceImageFile
      ? imageUrlsRecord[c.sourceImageFile] ?? null
      : null;
    const localWebp = `/cards/${c.id.replace(/[^A-Za-z0-9_-]/g, "_")}.webp`;
    return {
      ...c,
      imagePath: fallbackUrl ? localWebp : "",
      fallbackImageUrl: fallbackUrl,
    };
  });

  if (options.downloadImages) {
    console.log(
      `Downloading & converting card images to WebP (${enrichedCards.length} cards)...`
    );
    let doneCount = 0;
    let failedCount = 0;
    await runPool(enrichedCards, 8, async (card) => {
      if (!card.fallbackImageUrl) {
        failedCount++;
        return;
      }
      const savedPath = await downloadAndConvertImage(
        card.id,
        card.fallbackImageUrl,
        options.forceImages
      );
      if (savedPath) {
        card.imagePath = savedPath;
      } else {
        card.imagePath = card.fallbackImageUrl;
        failedCount++;
      }
      doneCount++;
      if (doneCount % 200 === 0) {
        console.log(`  ...processed ${doneCount}/${enrichedCards.length} images`);
      }
    });
    console.log(
      `Image processing complete (${doneCount} processed, ${failedCount} fallback/missing)`
    );
  } else {
    for (const card of enrichedCards) {
      if (card.fallbackImageUrl) {
        card.imagePath = card.fallbackImageUrl;
      }
    }
  }

  const bundle: CachedBundle = {
    generatedAt: new Date().toISOString(),
    cards: enrichedCards,
    warnings,
  };
  await fs.writeFile(parsedCachePath, JSON.stringify(bundle, null, 2), "utf8");
  return bundle;
}

async function seedDatabase(bundle: CachedBundle): Promise<void> {
  const { db, pgClient } = await import("../src/db");
  const { sets, cards, cardPrintings } = await import("../src/db/schema");

  console.log("Seeding sets into PostgreSQL...");
  for (const s of TARGET_SETS) {
    await db
      .insert(sets)
      .values({
        code: s.code,
        name: s.name,
        productType: s.productType,
        block: s.block,
        releaseDate: s.releaseDate,
        sortOrder: s.sortOrder,
      })
      .onConflictDoUpdate({
        target: sets.code,
        set: {
          name: s.name,
          productType: s.productType,
          block: s.block,
          releaseDate: s.releaseDate,
          sortOrder: s.sortOrder,
        },
      });
  }

  console.log(`Upserting ${bundle.cards.length} cards into PostgreSQL...`);
  const cardBatches = chunk(bundle.cards, 100);
  for (const batch of cardBatches) {
    await db
      .insert(cards)
      .values(
        batch.map((c) => ({
          id: c.id,
          wikiTitle: c.wikiTitle,
          name: c.name,
          jpName: c.jpName,
          cardType: c.cardType,
          colors: c.colors,
          cost: c.cost,
          reductions: c.reductions,
          totalReductions: c.totalReductions,
          symbols: c.symbols,
          totalSymbols: c.totalSymbols,
          families: c.families,
          keywords: c.keywords,
          braveCondition: c.braveCondition,
          levels: c.levels,
          minBp: c.minBp,
          maxBp: c.maxBp,
          effectText: c.effectText,
          rawEffectWikitext: c.rawEffectWikitext,
          rarity: c.rarity,
          primarySetCode: TARGET_SET_CODES.has(c.primarySetCode)
            ? c.primarySetCode
            : "BS01",
          imagePath: c.imagePath || c.fallbackImageUrl || "",
          fallbackImageUrl: c.fallbackImageUrl,
          sourceImageFile: c.sourceImageFile,
          artist: c.artist,
          flavorText: c.flavorText,
          rulings: c.rulings,
        }))
      )
      .onConflictDoUpdate({
        target: cards.id,
        set: {
          wikiTitle: sql`excluded.wiki_title`,
          name: sql`excluded.name`,
          jpName: sql`excluded.jp_name`,
          cardType: sql`excluded.card_type`,
          colors: sql`excluded.colors`,
          cost: sql`excluded.cost`,
          reductions: sql`excluded.reductions`,
          totalReductions: sql`excluded.total_reductions`,
          symbols: sql`excluded.symbols`,
          totalSymbols: sql`excluded.total_symbols`,
          families: sql`excluded.families`,
          keywords: sql`excluded.keywords`,
          braveCondition: sql`excluded.brave_condition`,
          levels: sql`excluded.levels`,
          minBp: sql`excluded.min_bp`,
          maxBp: sql`excluded.max_bp`,
          effectText: sql`excluded.effect_text`,
          rawEffectWikitext: sql`excluded.raw_effect_wikitext`,
          rarity: sql`excluded.rarity`,
          primarySetCode: sql`excluded.primary_set_code`,
          imagePath: sql`excluded.image_path`,
          fallbackImageUrl: sql`excluded.fallback_image_url`,
          sourceImageFile: sql`excluded.source_image_file`,
          artist: sql`excluded.artist`,
          flavorText: sql`excluded.flavor_text`,
          rulings: sql`excluded.rulings`,
          updatedAt: new Date(),
        },
      });
  }

  const allPrintings = bundle.cards.flatMap((c) =>
    c.printings
      .filter((p) => TARGET_SET_CODES.has(p.setCode))
      .map((p) => ({
        cardId: c.id,
        setCode: p.setCode,
        cardNumber: p.cardNumber,
        rarity: p.rarity,
        artist: p.artist,
        flavorText: p.flavorText,
      }))
  );

  console.log(`Upserting ${allPrintings.length} card printings...`);
  for (const batch of chunk(allPrintings, 200)) {
    await db
      .insert(cardPrintings)
      .values(batch)
      .onConflictDoNothing({
        target: [
          cardPrintings.cardId,
          cardPrintings.setCode,
          cardPrintings.cardNumber,
        ],
      });
  }

  await pgClient.end();
  console.log("Database seed complete!");
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const fetchOnly = args.has("--fetch-only");
  const seedOnly = args.has("--seed-only");
  const useCache = args.has("--use-cache");
  const skipImages = args.has("--skip-images");
  const forceImages = args.has("--force-images");

  if (seedOnly) {
    const parsedCachePath = path.join(CACHE_DIR, "parsed-cards.json");
    const bundle = JSON.parse(
      await fs.readFile(parsedCachePath, "utf8")
    ) as CachedBundle;
    await seedDatabase(bundle);
    return;
  }

  const bundle = await fetchAndParse({
    useCache,
    downloadImages: !skipImages,
    forceImages,
  });

  if (bundle.warnings.length > 0) {
    console.warn("Warnings (first 20):");
    for (const w of bundle.warnings.slice(0, 20)) {
      console.warn("  -", w);
    }
  }

  if (!fetchOnly) {
    await seedDatabase(bundle);
  }
}

main().catch((err) => {
  console.error("Ingest failed:", err);
  process.exit(1);
});
