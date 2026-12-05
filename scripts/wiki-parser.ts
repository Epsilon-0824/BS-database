import type { CardLevelStat, SymbolCount } from "../src/db/schema";
import { BS_COLORS, TARGET_SET_CODES } from "../src/lib/battle-spirits";
import { decodeEffectEntities } from "../src/lib/effect-text";

export interface SetListEntry {
  setCode: string;
  cardNumber: string;
  wikiTitle: string;
  displayName: string;
  colorHint: string;
  typeHint: string;
  rarity: string;
}

export interface ParsedCard {
  id: string; // canonical cardNumber e.g. BS01-X01
  wikiTitle: string;
  name: string;
  jpName: string | null;
  cardType: "Spirit" | "Brave" | "Nexus" | "Magic";
  colors: string[];
  cost: number;
  reductions: SymbolCount[];
  totalReductions: number;
  symbols: SymbolCount[];
  totalSymbols: number;
  families: string[];
  keywords: string[];
  braveCondition: string | null;
  levels: CardLevelStat[];
  minBp: number | null;
  maxBp: number | null;
  effectText: string;
  rawEffectWikitext: string;
  rarity: string;
  primarySetCode: string;
  sourceImageFile: string | null;
  artist: string | null;
  flavorText: string | null;
  rulings: string | null;
  printings: Array<{
    setCode: string;
    cardNumber: string;
    rarity: string;
    artist: string | null;
    flavorText: string | null;
  }>;
}

const KNOWN_COLOR_SET = new Set<string>(BS_COLORS);

const KNOWN_KEYWORDS = [
  "Ultra Awaken",
  "Awaken",
  "High Speed",
  "Heavy Armor",
  "Armor",
  "Immunity",
  "Windstorm",
  "Clash",
  "Curse",
  "Crush",
  "Assault",
  "Charge",
  "Pinpoint",
  "Brilliance",
  "Divine Spirit",
  "Ascend",
  "Shine",
  "Confront",
  "Holy Life",
  "Ice Shield",
  "Rage",
  "Whirlwind",
  "Holy Elixir",
  "Poison Blade",
  "Swift",
  "Cross",
];

function stripHtmlComments(text: string): string {
  return text.replace(/<!--[\s\S]*?-->/g, "");
}

export function cleanWikiLinks(text: string): string {
  return text
    .replace(/\{\{Ruby\|([^|{}]+)\|[^|{}]+\}\}/gi, "$1")
    .replace(/\{\{ruby\|([^|{}]+)\|[^|{}]+\}\}/gi, "$1")
    .replace(/\[\[(?:File|Image):[^\]]+\]\]/gi, "")
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .trim();
}

export function normalizeRarity(raw: string): string {
  const s = cleanWikiLinks(raw).replace(/['"]/g, "").trim().toLowerCase();
  if (!s) return "Common";
  if (s === "c" || s.includes("common") && !s.includes("uncommon")) return "Common";
  if (s === "u" || s.includes("uncommon")) return "Uncommon";
  if (s === "m" || s.includes("master")) return "Master Rare";
  if (s === "x" || s.includes("x-rare") || s.includes("x rare")) return "X-Rare";
  if (s === "r" || s === "rare") return "Rare";
  if (s.includes("promo") || s === "p") return "Promo";
  return raw.trim();
}

export function normalizeCardType(
  raw: string
): "Spirit" | "Brave" | "Nexus" | "Magic" {
  const s = cleanWikiLinks(raw).toLowerCase();
  if (s.includes("brave")) return "Brave";
  if (s.includes("nexus")) return "Nexus";
  if (s.includes("magic")) return "Magic";
  return "Spirit";
}

export function normalizeColors(raw: string): string[] {
  const cleaned = cleanWikiLinks(
    raw.replace(/\{\{([^}|]+)\}\}/g, " $1 ")
  ).trim();
  const found: string[] = [];
  for (const color of BS_COLORS) {
    if (new RegExp(`\\b${color}\\b`, "i").test(cleaned)) {
      found.push(color);
    }
  }
  return found;
}

export function normalizeCardNumber(raw: string, setCode: string): string {
  const cleaned = cleanWikiLinks(raw).replace(/\s+/g, "").toUpperCase();
  if (!cleaned) return "";
  if (/^(BS|SD)\d{2}-/.test(cleaned)) {
    return cleaned;
  }
  return `${setCode}-${cleaned}`;
}

/**
 * Parses a Set wiki page's card list table(s) into structured entries.
 */
export function parseSetCardList(
  wikitext: string,
  setCode: string
): SetListEntry[] {
  const entries: SetListEntry[] = [];
  const seen = new Set<string>();
  const lines = stripHtmlComments(wikitext).split(/\r?\n/);

  let inCardTable = false;
  let currentCells: string[] = [];

  const flushRow = () => {
    if (currentCells.length >= 4) {
      const rawNum = currentCells[0] ?? "";
      const rawName = currentCells[1] ?? "";
      const rawColor = currentCells[2] ?? "";
      const rawType = currentCells[3] ?? "";
      const rawRarity = currentCells[4] ?? "Common";

      const linkMatch = rawName.match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/);
      if (linkMatch && /\d/.test(rawNum)) {
        const wikiTitle = linkMatch[1].trim();
        const displayName = (linkMatch[2] ?? linkMatch[1]).trim();
        const cardNumber = normalizeCardNumber(rawNum, setCode);
        if (cardNumber && wikiTitle && !seen.has(`${cardNumber}:${wikiTitle}`)) {
          seen.add(`${cardNumber}:${wikiTitle}`);
          entries.push({
            setCode,
            cardNumber,
            wikiTitle,
            displayName,
            colorHint: rawColor,
            typeHint: rawType,
            rarity: normalizeRarity(rawRarity),
          });
        }
      }
    }
    currentCells = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("{|")) {
      inCardTable = true;
      currentCells = [];
      continue;
    }
    if (trimmed.startsWith("|}")) {
      flushRow();
      inCardTable = false;
      continue;
    }
    if (!inCardTable) continue;

    if (trimmed.startsWith("|-")) {
      flushRow();
      continue;
    }
    if (trimmed.startsWith("!")) {
      continue; // header cell
    }
    if (trimmed.startsWith("|")) {
      // Support single-line `| a || b || c` or multi-line `| cell`
      const withoutLeading = trimmed.slice(1);
      if (withoutLeading.includes("||")) {
        for (const part of withoutLeading.split("||")) {
          currentCells.push(part.trim());
        }
      } else {
        currentCells.push(withoutLeading.trim());
      }
    }
  }
  flushRow();
  return entries;
}

/**
 * Extracts a preferred tab from a `<tabber>...</tabber>` block.
 */
function pickTabFromTabber(
  tabberInner: string,
  preferredLabels: string[]
): string | null {
  const tabs = tabberInner.split("|-|").map((rawTab) => {
    const eqIdx = rawTab.indexOf("=");
    if (eqIdx === -1) {
      return { label: "", body: rawTab.trim() };
    }
    return {
      label: rawTab.slice(0, eqIdx).trim().toLowerCase(),
      body: rawTab.slice(eqIdx + 1).trim(),
    };
  });

  for (const pref of preferredLabels) {
    const found = tabs.find((t) => t.label.includes(pref) && t.body);
    if (found) return found.body;
  }

  // Prefer any non-revival tab with content
  const nonRevival = tabs.find(
    (t) =>
      !t.label.includes("revival") &&
      !t.label.includes("reprint") &&
      t.body.length > 0
  );
  if (nonRevival) return nonRevival.body;

  return tabs[0]?.body ?? null;
}

function unwrapTagTabbers(
  raw: string,
  preferredLabels: string[]
): string {
  const tagRegex = /\{\{\s*#tag\s*:\s*tabber\s*\|/gi;
  let match = tagRegex.exec(raw);

  while (match) {
    let depth = 1;
    let end = tagRegex.lastIndex;
    while (end < raw.length && depth > 0) {
      if (raw[end] === "{" && raw[end + 1] === "{") {
        depth++;
        end += 2;
      } else if (raw[end] === "}" && raw[end + 1] === "}") {
        depth--;
        if (depth > 0) end += 2;
      } else {
        end++;
      }
    }

    if (depth !== 0) {
      tagRegex.lastIndex = match.index + match[0].length;
      match = tagRegex.exec(raw);
      continue;
    }

    const body = raw
      .slice(tagRegex.lastIndex, end)
      .replace(/\{\{!\}\}/gi, "|");
    const selected = pickTabFromTabber(body, preferredLabels) ?? "";
    raw = raw.slice(0, match.index) + selected + raw.slice(end + 2);
    tagRegex.lastIndex = match.index + selected.length;
    match = tagRegex.exec(raw);
  }

  return raw;
}

/**
 * Extracts the best matching CardTable wikitext block, preferring the Original
 * tab over Revival/Alternate tabs ONLY when `<tabber>` wraps `{{CardTable}}`.
 */
export function selectOriginalTab(wikitext: string): string {
  const cleaned = stripHtmlComments(wikitext);
  const tabberRegex = /<tabber>([\s\S]*?)<\/tabber>/gi;
  let match: RegExpExecArray | null;

  while ((match = tabberRegex.exec(cleaned)) !== null) {
    const inner = match[1];
    if (!/\{\{\s*CardTable/i.test(inner)) {
      // Inner tabber inside a CardTable field (e.g., effect or extra); skip!
      continue;
    }

    const tabs = inner.split("|-|");
    for (const tab of tabs) {
      const eqIdx = tab.indexOf("=");
      if (eqIdx === -1) continue;
      const label = tab.slice(0, eqIdx).trim().toLowerCase();
      const body = tab.slice(eqIdx + 1);
      if (
        (label.includes("original") || label === "normal") &&
        /\{\{\s*CardTable/i.test(body)
      ) {
        return body;
      }
    }

    for (const tab of tabs) {
      const eqIdx = tab.indexOf("=");
      const body = eqIdx === -1 ? tab : tab.slice(eqIdx + 1);
      if (!/\{\{\s*CardTable/i.test(body)) continue;
      const setMatches = body.match(/\b(BS\d{2}|SD\d{2})\b/gi) ?? [];
      if (setMatches.some((code) => TARGET_SET_CODES.has(code.toUpperCase()))) {
        return body;
      }
    }

    const firstCardTableTab = tabs.find((t) => /\{\{\s*CardTable/i.test(t));
    if (firstCardTableTab) {
      const eqIdx = firstCardTableTab.indexOf("=");
      return eqIdx === -1
        ? firstCardTableTab
        : firstCardTableTab.slice(eqIdx + 1);
    }
  }

  return cleaned;
}

function unwrapFieldTabber(
  raw: string | undefined,
  preferredLabels: string[]
): string | undefined {
  if (!raw) return raw;
  const unwrapped = raw.replace(
    /<tabber\s*>([\s\S]*?)<\/tabber\s*>/gi,
    (_full, inner) => pickTabFromTabber(inner, preferredLabels) ?? ""
  );
  return unwrapTagTabbers(unwrapped, preferredLabels);
}

/**
 * Brace-aware parser for `{{CardTable3 ... }}` (or CardTable2/CardTable).
 */
export function parseCardTableTemplate(
  wikitext: string
): Record<string, string> | null {
  const startMatch = wikitext.match(/\{\{\s*CardTable\d*/i);
  if (!startMatch || startMatch.index === undefined) return null;

  let i = startMatch.index;
  let braceDepth = 0;
  let templateBody = "";

  while (i < wikitext.length) {
    if (wikitext[i] === "{" && wikitext[i + 1] === "{") {
      braceDepth++;
      i += 2;
      continue;
    }
    if (wikitext[i] === "}" && wikitext[i + 1] === "}") {
      braceDepth--;
      i += 2;
      if (braceDepth === 0) {
        templateBody = wikitext.slice(startMatch.index + 2, i - 2);
        break;
      }
      continue;
    }
    i++;
  }

  if (!templateBody) return null;

  // Split top-level `|` parameters (ignoring pipes inside [[...]] or {{...}})
  const params: string[] = [];
  let current = "";
  let nestedBraces = 0;
  let nestedBrackets = 0;
  let tabberDepth = 0;

  for (let idx = 0; idx < templateBody.length; idx++) {
    const ch = templateBody[idx];
    const next = templateBody[idx + 1];

    if (ch === "<") {
      const tabberTag = templateBody
        .slice(idx)
        .match(/^<\/?tabber\s*>/i)?.[0];
      if (tabberTag) {
        tabberDepth += /^<\//.test(tabberTag) ? -1 : 1;
        current += tabberTag;
        idx += tabberTag.length - 1;
        continue;
      }
    }

    if (ch === "{" && next === "{") {
      nestedBraces++;
      current += "{{";
      idx++;
      continue;
    }
    if (ch === "}" && next === "}") {
      nestedBraces = Math.max(0, nestedBraces - 1);
      current += "}}";
      idx++;
      continue;
    }
    if (ch === "[" && next === "[") {
      nestedBrackets++;
      current += "[[";
      idx++;
      continue;
    }
    if (ch === "]" && next === "]") {
      nestedBrackets = Math.max(0, nestedBrackets - 1);
      current += "]]";
      idx++;
      continue;
    }
    if (
      ch === "|" &&
      nestedBraces === 0 &&
      nestedBrackets === 0 &&
      tabberDepth === 0
    ) {
      params.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  if (current.trim()) params.push(current);

  const fields: Record<string, string> = {};
  for (const param of params.slice(1)) {
    const eqIdx = param.indexOf("=");
    if (eqIdx === -1) continue;
    const key = param.slice(0, eqIdx).trim().toLowerCase();
    const value = param.slice(eqIdx + 1).trim();
    if (key) {
      fields[key] = value;
    }
  }
  return fields;
}

export function parseCoreIcons(raw: string | undefined): {
  items: SymbolCount[];
  total: number;
} {
  if (!raw || raw.trim() === "-" || raw.trim().toLowerCase() === "none") {
    return { items: [], total: 0 };
  }

  const counts = new Map<string, number>();

  // Match [[File:Red core.png|20px]], [[file:green_core.png]], {{Red}}, {{Any}}, etc.
  const tokenRegex =
    /\[\[(?:File|Image):([^\]|]+)(?:\|[^\]]*)?\]\]|\{\{([^}|]+)(?:\|[^}]*)?\}\}/gi;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(raw)) !== null) {
    const token = (match[1] ?? match[2] ?? "").toLowerCase();
    let color: string | null = null;
    for (const c of BS_COLORS) {
      if (token.includes(c.toLowerCase())) {
        color = c;
        break;
      }
    }
    if (!color && (token.includes("void") || token.includes("any") || token.includes("generic") || token.includes("colorless"))) {
      color = "Generic";
    }
    if (color) {
      counts.set(color, (counts.get(color) ?? 0) + 1);
    }
  }

  // Fallback for plain text like "Red x3" or "2 Red"
  if (counts.size === 0) {
    for (const c of BS_COLORS) {
      const m = raw.match(new RegExp(`(\\d+)\\s*${c}|${c}\\s*x?\\s*(\\d+)`, "i"));
      if (m) {
        const n = parseInt(m[1] ?? m[2], 10);
        if (n > 0) counts.set(c, n);
      }
    }
  }

  const items: SymbolCount[] = [];
  let total = 0;
  for (const [color, count] of counts.entries()) {
    items.push({ color, count });
    total += count;
  }
  return { items, total };
}

export function parseLevels(raw: string | undefined): {
  levels: CardLevelStat[];
  minBp: number | null;
  maxBp: number | null;
} {
  if (!raw) return { levels: [], minBp: null, maxBp: null };

  const normalized = cleanWikiLinks(
    raw.replace(/<br\s*\/?>/gi, "\n")
  );
  const lines = normalized
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const levels: CardLevelStat[] = [];
  let minBp: number | null = null;
  let maxBp: number | null = null;

  for (const line of lines) {
    // e.g. "Level 1: 1 core, 4000 BP" or "Lv1: 1 core, 4000 BP"
    const lvMatch = line.match(
      /^(?:Level|Lv\.?)\s*(\d+)\s*:\s*(\d+)\s*cores?(?:\s*,\s*(\d+)\s*BP)?/i
    );
    if (lvMatch) {
      const bp = lvMatch[3] ? parseInt(lvMatch[3], 10) : null;
      levels.push({
        level: `Lv${lvMatch[1]}`,
        cores: parseInt(lvMatch[2], 10),
        bp,
        bpModifier: null,
      });
      if (bp !== null) {
        minBp = minBp === null ? bp : Math.min(minBp, bp);
        maxBp = maxBp === null ? bp : Math.max(maxBp, bp);
      }
      continue;
    }

    // e.g. "Braved: 0 cores, +2000 BP" or "Braved: +3000 BP"
    const bravedMatch = line.match(
      /^Braved\s*:\s*(?:(\d+)\s*cores?\s*,?\s*)?([+\-]?\d+)\s*BP/i
    );
    if (bravedMatch) {
      const mod = bravedMatch[2].startsWith("+") || bravedMatch[2].startsWith("-")
        ? `+${bravedMatch[2].replace(/^\+/, "")} BP`
        : `+${bravedMatch[2]} BP`;
      levels.push({
        level: "Braved",
        cores: bravedMatch[1] ? parseInt(bravedMatch[1], 10) : 0,
        bp: null,
        bpModifier: mod,
      });
    }
  }

  return { levels, minBp, maxBp };
}

export function cleanEffectText(raw: string | undefined): string {
  if (!raw) return "";
  let s = raw;
  s = s.replace(/<br\s*\/?>/gi, "\n");
  s = s.replace(/'''([^']+)'''/g, "$1");
  s = s.replace(/''([^']+)''/g, "$1");
  s = s.replace(/\{\{tk\|([^}|]+)(?:\|([^}]+))?\}\}/gi, (_m, a, b) =>
    b ? `[${a}: ${b}]` : `[${a}]`
  );
  // Common skill templates like {{Assault|1}}, {{Armor|Red}}, {{Curse}}, {{Heavy Armor|Red/Purple}}
  s = s.replace(/\{\{([^}|]+)\|([^}]+)\}\}/gi, "[$1: $2]");
  s = s.replace(/\{\{([^}|]+)\}\}/gi, "[$1]");
  s = s.replace(/\[\[File:Soul Core\.png[^\]]*\]\]/gi, "[Soul Core]");
  s = cleanWikiLinks(s);
  s = decodeEffectEntities(s);
  s = s.replace(/\n{3,}/g, "\n\n").trim();
  return s;
}

export function extractFamilies(fields: Record<string, string>): string[] {
  const familyKeys = Object.keys(fields)
    .filter((k) => /^family\d*$/i.test(k))
    .sort();
  const families: string[] = [];
  const seen = new Set<string>();

  for (const key of familyKeys) {
    const cleaned = cleanWikiLinks(fields[key]);
    if (!cleaned || cleaned === "-") continue;
    for (const part of cleaned.split(/[,/]/)) {
      const f = part.trim();
      if (f && f !== "-" && !seen.has(f.toLowerCase())) {
        seen.add(f.toLowerCase());
        families.push(f);
      }
    }
  }
  return families;
}

export function extractKeywords(
  fields: Record<string, string>,
  effectText: string
): string[] {
  const found: string[] = [];
  const seen = new Set<string>();

  const addKeyword = (kw: string) => {
    const clean = cleanWikiLinks(kw)
      .replace(/[\[\]]/g, "")
      .replace(/:\s*.*$/, "")
      .trim();
    if (!clean || clean === "-") return;
    if (!seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      found.push(clean);
    }
  };

  for (const key of ["keyword", "keywords", "ability"]) {
    if (fields[key]) {
      const unwrapped = unwrapFieldTabber(fields[key], [
        "original (jap version)",
        "original",
        "jap version",
      ])!;
      const raw = unwrapped.replace(/<br\s*\/?>/gi, ",");
      for (const part of raw.split(/[,/]/)) {
        addKeyword(part);
      }
    }
  }

  for (const kw of KNOWN_KEYWORDS) {
    if (
      new RegExp(`\\[${kw}(?::|\\])|\\b${kw}\\b`, "i").test(effectText) &&
      !seen.has(kw.toLowerCase())
    ) {
      addKeyword(kw);
    }
  }

  return found;
}

export function buildParsedCard(
  wikiTitle: string,
  wikitext: string,
  setEntries: SetListEntry[]
): ParsedCard | null {
  const selectedTab = selectOriginalTab(wikitext);
  const fields = parseCardTableTemplate(selectedTab);
  if (!fields) return null;

  // Sort set entries so BS01-BS13 take precedence over SD reprints as primarySetCode
  const sortedEntries = [...setEntries].sort((a, b) => {
    const aIsBs = a.setCode.startsWith("BS") ? 0 : 1;
    const bIsBs = b.setCode.startsWith("BS") ? 0 : 1;
    if (aIsBs !== bIsBs) return aIsBs - bIsBs;
    return a.setCode.localeCompare(b.setCode);
  });

  const primaryEntry = sortedEntries[0];
  if (!primaryEntry) return null;

  // Pick canonical card ID: prefer cardNumber from primaryEntry, or derive from image stem if matches BS/SD pattern
  const imageFile = fields.image ? cleanWikiLinks(fields.image).trim() : null;
  const imageStem = imageFile
    ? imageFile.replace(/\.[a-z0-9]+$/i, "").toUpperCase()
    : "";
  const canonicalId =
    /^(BS|SD)\d{2}-[A-Z0-9]+$/.test(imageStem) &&
    TARGET_SET_CODES.has(imageStem.slice(0, 4))
      ? imageStem
      : primaryEntry.cardNumber;

  const colors = normalizeColors(fields.color ?? primaryEntry.colorHint);
  let cardType = normalizeCardType(fields.type ?? primaryEntry.typeHint);
  const cost = Math.max(0, parseInt(fields.cost ?? "0", 10) || 0);
  const reductions = parseCoreIcons(fields.reductions ?? fields.reduction);
  const symbols = parseCoreIcons(fields.symbols);
  const levelRaw = unwrapFieldTabber(fields.level, [
    "original (jap version)",
    "original",
    "jap version",
  ]);
  const levelsParsed = parseLevels(levelRaw);
  const rawEffect =
    unwrapFieldTabber(fields.effect, [
      "before errata",
      "original (jap version)",
      "original",
      "jap version",
    ]) ?? "";
  const effectText = cleanEffectText(rawEffect);
  if (
    cardType === "Spirit" &&
    levelsParsed.levels.length === 0 &&
    normalizeCardType(primaryEntry.typeHint) === "Magic"
  ) {
    cardType = "Magic";
  }
  const families = extractFamilies(fields);
  const keywords = extractKeywords(fields, effectText);
  const braveCondition = fields.bravecondition
    ? cleanWikiLinks(fields.bravecondition)
    : null;

  const jpName = fields.kanji ? cleanWikiLinks(fields.kanji) : null;
  const displayName = fields.name
    ? cleanWikiLinks(fields.name)
    : primaryEntry.displayName;

  // Extract printing metadata from set1/set2/... fields, matched to our target sets
  const templateSets = new Map<
    string,
    { rarity: string; artist: string | null; flavor: string | null }
  >();
  for (let n = 1; n <= 12; n++) {
    const s = fields[`set${n}`];
    if (!s) continue;
    const code = cleanWikiLinks(s).toUpperCase().trim();
    if (TARGET_SET_CODES.has(code)) {
      templateSets.set(code, {
        rarity: normalizeRarity(fields[`rarity${n}`] ?? ""),
        artist: fields[`artist${n}`]
          ? cleanWikiLinks(fields[`artist${n}`])
          : null,
        flavor: fields[`enflavor${n}`]
          ? cleanEffectText(fields[`enflavor${n}`])
          : null,
      });
    }
  }

  const printingsMap = new Map<
    string,
    {
      setCode: string;
      cardNumber: string;
      rarity: string;
      artist: string | null;
      flavorText: string | null;
    }
  >();

  for (const entry of sortedEntries) {
    const tpl = templateSets.get(entry.setCode);
    const key = `${entry.setCode}:${entry.cardNumber}`;
    if (!printingsMap.has(key)) {
      printingsMap.set(key, {
        setCode: entry.setCode,
        cardNumber: entry.cardNumber,
        rarity: tpl?.rarity || entry.rarity,
        artist:
          tpl?.artist ??
          (fields.artist1 || fields.artist
            ? cleanWikiLinks(fields.artist1 ?? fields.artist ?? "")
            : null),
        flavorText:
          tpl?.flavor ??
          (fields.enflavor1 || fields.enflavor || fields.flavor
            ? cleanEffectText(
                fields.enflavor1 ?? fields.enflavor ?? fields.flavor ?? ""
              )
            : null),
      });
    }
  }

  const printings = Array.from(printingsMap.values());
  const primaryPrinting = printings[0];

  // Validate colors fallback
  const validColors = colors.filter((c) => KNOWN_COLOR_SET.has(c));

  return {
    id: canonicalId,
    wikiTitle,
    name: displayName,
    jpName,
    cardType,
    colors: validColors.length > 0 ? validColors : ["Red"],
    cost,
    reductions: reductions.items,
    totalReductions: reductions.total,
    symbols: symbols.items,
    totalSymbols: symbols.total,
    families,
    keywords,
    braveCondition,
    levels: levelsParsed.levels,
    minBp: levelsParsed.minBp,
    maxBp: levelsParsed.maxBp,
    effectText,
    rawEffectWikitext: rawEffect,
    rarity: primaryPrinting?.rarity ?? primaryEntry.rarity,
    primarySetCode: primaryEntry.setCode,
    sourceImageFile: imageFile,
    artist: primaryPrinting?.artist ?? null,
    flavorText: primaryPrinting?.flavorText ?? null,
    rulings: fields.rulings
      ? cleanEffectText(fields.rulings)
      : fields.extra
        ? cleanEffectText(
            unwrapFieldTabber(fields.extra, ["rulings"]) ?? ""
          ) || null
        : null,
    printings,
  };
}
