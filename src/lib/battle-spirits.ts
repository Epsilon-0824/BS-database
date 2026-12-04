export const BS_COLORS = [
  "Red",
  "Purple",
  "Green",
  "White",
  "Yellow",
  "Blue",
] as const;

export type BsColor = (typeof BS_COLORS)[number];

export const BS_CARD_TYPES = ["Spirit", "Brave", "Nexus", "Magic"] as const;
export type BsCardType = (typeof BS_CARD_TYPES)[number];

export const BS_RARITIES = [
  "Common",
  "Uncommon",
  "Rare",
  "Master Rare",
  "X-Rare",
  "Promo",
] as const;
export type BsRarity = (typeof BS_RARITIES)[number];

export interface SetMetadata {
  code: string;
  name: string;
  productType: "booster" | "starter";
  block: "Classic" | "Gekiha" | "Constellation";
  releaseDate: string;
  sortOrder: number;
  wikiPages: string[];
}

export const TARGET_SETS: SetMetadata[] = [
  {
    code: "BS01",
    name: "BS01: First Set",
    productType: "booster",
    block: "Classic",
    releaseDate: "2008-09-13",
    sortOrder: 1,
    wikiPages: ["BS01", "Burning Stardust", "Chaos Guardian"],
  },
  {
    code: "BS02",
    name: "BS02: Great Explosion",
    productType: "booster",
    block: "Classic",
    releaseDate: "2008-12-06",
    sortOrder: 2,
    wikiPages: ["BS02"],
  },
  {
    code: "BS03",
    name: "BS03: Dragon Emperors",
    productType: "booster",
    block: "Classic",
    releaseDate: "2009-03-07",
    sortOrder: 3,
    wikiPages: ["BS03"],
  },
  {
    code: "BS04",
    name: "BS04: Dragon Emperors Battle",
    productType: "booster",
    block: "Classic",
    releaseDate: "2009-06-06",
    sortOrder: 4,
    wikiPages: ["BS04"],
  },
  {
    code: "BS05",
    name: "BS05: Emperor's Might",
    productType: "booster",
    block: "Classic",
    releaseDate: "2009-09-12",
    sortOrder: 5,
    wikiPages: ["BS05"],
  },
  {
    code: "BS06",
    name: "BS06: Clash of the Dragon Kings",
    productType: "booster",
    block: "Gekiha",
    releaseDate: "2009-12-12",
    sortOrder: 6,
    wikiPages: ["BS06"],
  },
  {
    code: "BS07",
    name: "BS07: Heaven's Gate",
    productType: "booster",
    block: "Gekiha",
    releaseDate: "2010-03-13",
    sortOrder: 7,
    wikiPages: ["BS07"],
  },
  {
    code: "BS08",
    name: "BS08: Battlefield of the Six Gods",
    productType: "booster",
    block: "Gekiha",
    releaseDate: "2010-06-12",
    sortOrder: 8,
    wikiPages: ["BS08"],
  },
  {
    code: "BS09",
    name: "BS09: Supernova",
    productType: "booster",
    block: "Gekiha",
    releaseDate: "2010-08-07",
    sortOrder: 9,
    wikiPages: ["BS09"],
  },
  {
    code: "BS10",
    name: "BS10: Descent of the Eight Astral Dragons",
    productType: "booster",
    block: "Constellation",
    releaseDate: "2010-11-12",
    sortOrder: 10,
    wikiPages: ["BS10"],
  },
  {
    code: "BS11",
    name: "BS11: Shining of the Zodiac",
    productType: "booster",
    block: "Constellation",
    releaseDate: "2011-02-11",
    sortOrder: 11,
    wikiPages: ["BS11"],
  },
  {
    code: "BS12",
    name: "BS12: Dawn of the Zodiac",
    productType: "booster",
    block: "Constellation",
    releaseDate: "2011-05-14",
    sortOrder: 12,
    wikiPages: ["BS12"],
  },
  {
    code: "BS13",
    name: "BS13: Awakening of the Dragon Gods",
    productType: "booster",
    block: "Constellation",
    releaseDate: "2011-08-12",
    sortOrder: 13,
    wikiPages: ["BS13"],
  },
  {
    code: "SD01",
    name: "SD01: Blazing Thunder & Diamond Deity",
    productType: "starter",
    block: "Gekiha",
    releaseDate: "2009-09-10",
    sortOrder: 101,
    wikiPages: ["SD01"],
  },
  {
    code: "SD02",
    name: "SD02: Gekiha Battle Deck",
    productType: "starter",
    block: "Gekiha",
    releaseDate: "2010-03-19",
    sortOrder: 102,
    wikiPages: ["SD02"],
  },
  {
    code: "SD03",
    name: "SD03: Dragoon of the Solar Dragon",
    productType: "starter",
    block: "Constellation",
    releaseDate: "2010-10-22",
    sortOrder: 103,
    wikiPages: ["SD03"],
  },
  {
    code: "SD04",
    name: "SD04: Dragon Emperor & Demon King",
    productType: "starter",
    block: "Constellation",
    releaseDate: "2011-03-11",
    sortOrder: 104,
    wikiPages: ["SD04"],
  },
  {
    code: "SD05",
    name: "SD05: Zodiac Battle Deck",
    productType: "starter",
    block: "Constellation",
    releaseDate: "2011-03-25",
    sortOrder: 105,
    wikiPages: ["SD05"],
  },
  {
    code: "SD06",
    name: "SD06: Roaring Red Dragon",
    productType: "starter",
    block: "Constellation",
    releaseDate: "2011-09-16",
    sortOrder: 106,
    wikiPages: ["SD06"],
  },
  {
    code: "SD07",
    name: "SD07: Heroes of the Sun",
    productType: "starter",
    block: "Constellation",
    releaseDate: "2011-10-14",
    sortOrder: 107,
    wikiPages: ["SD07"],
  },
  {
    code: "SD08",
    name: "SD08: Brave of the White Wolf",
    productType: "starter",
    block: "Constellation",
    releaseDate: "2011-11-11",
    sortOrder: 108,
    wikiPages: ["SD08"],
  },
];

export const TARGET_SET_CODES = new Set(TARGET_SETS.map((s) => s.code));

export const COLOR_STYLES: Record<
  string,
  {
    badge: string;
    border: string;
    glow: string;
    gem: string;
    text: string;
    ring: string;
  }
> = {
  Red: {
    badge: "bg-red-500/15 text-red-300 border-red-500/40",
    border: "border-red-500/50",
    glow: "shadow-red-500/15",
    gem: "bg-red-500",
    text: "text-red-400",
    ring: "ring-red-500/50",
  },
  Purple: {
    badge: "bg-purple-500/15 text-purple-300 border-purple-500/40",
    border: "border-purple-500/50",
    glow: "shadow-purple-500/15",
    gem: "bg-purple-500",
    text: "text-purple-400",
    ring: "ring-purple-500/50",
  },
  Green: {
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
    border: "border-emerald-500/50",
    glow: "shadow-emerald-500/15",
    gem: "bg-emerald-500",
    text: "text-emerald-400",
    ring: "ring-emerald-500/50",
  },
  White: {
    badge: "bg-slate-200/15 text-slate-100 border-slate-300/40",
    border: "border-slate-300/50",
    glow: "shadow-slate-200/15",
    gem: "bg-slate-200",
    text: "text-slate-200",
    ring: "ring-slate-300/50",
  },
  Yellow: {
    badge: "bg-amber-400/15 text-amber-200 border-amber-400/40",
    border: "border-amber-400/50",
    glow: "shadow-amber-400/15",
    gem: "bg-amber-400",
    text: "text-amber-300",
    ring: "ring-amber-400/50",
  },
  Blue: {
    badge: "bg-sky-500/15 text-sky-300 border-sky-500/40",
    border: "border-sky-500/50",
    glow: "shadow-sky-500/15",
    gem: "bg-sky-500",
    text: "text-sky-400",
    ring: "ring-sky-500/50",
  },
  Generic: {
    badge: "bg-zinc-500/20 text-zinc-300 border-zinc-500/40",
    border: "border-zinc-500/50",
    glow: "shadow-zinc-500/15",
    gem: "bg-zinc-400",
    text: "text-zinc-300",
    ring: "ring-zinc-400/50",
  },
};

export const RARITY_STYLES: Record<string, string> = {
  "X-Rare":
    "bg-gradient-to-r from-amber-500/25 via-yellow-400/25 to-orange-500/25 text-amber-200 border-amber-400/60",
  "Master Rare": "bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/50",
  Rare: "bg-sky-500/20 text-sky-200 border-sky-400/50",
  Uncommon: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
  Common: "bg-slate-700/60 text-slate-300 border-slate-600/60",
  Promo: "bg-rose-500/20 text-rose-200 border-rose-400/50",
};
