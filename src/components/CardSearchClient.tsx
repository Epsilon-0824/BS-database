"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { CardRecord } from "@/db/schema";
import type {
  CardDetailData,
  CardSearchResult,
  CardSortOption,
  FilterFacets,
} from "@/lib/queries";
import {
  BS_CARD_TYPES,
  BS_COLORS,
  BS_RARITIES,
  COLOR_STYLES,
} from "@/lib/battle-spirits";
import { decodeEffectEntities } from "@/lib/effect-text";
import {
  ColorBadge,
  ColorGem,
  RarityBadge,
  SymbolPips,
} from "./BsSymbols";
import { CardImage } from "./CardImage";
import { CardDetailModal } from "./CardDetailModal";

interface FilterState {
  q: string;
  colors: string[];
  types: string[];
  rarities: string[];
  sets: string[];
  costMin: string;
  costMax: string;
  bpMin: string;
  bpMax: string;
  family: string;
  keyword: string;
  sort: CardSortOption;
  page: number;
}

const DEFAULT_FILTERS: FilterState = {
  q: "",
  colors: [],
  types: [],
  rarities: [],
  sets: [],
  costMin: "",
  costMax: "",
  bpMin: "",
  bpMax: "",
  family: "",
  keyword: "",
  sort: "set_asc",
  page: 1,
};

function parseFiltersFromSearchParams(sp: URLSearchParams): FilterState {
  const splitList = (key: string) =>
    (sp.get(key) ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  return {
    q: sp.get("q") ?? "",
    colors: splitList("colors"),
    types: splitList("types"),
    rarities: splitList("rarities"),
    sets: splitList("sets"),
    costMin: sp.get("costMin") ?? "",
    costMax: sp.get("costMax") ?? "",
    bpMin: sp.get("bpMin") ?? "",
    bpMax: sp.get("bpMax") ?? "",
    family: sp.get("family") ?? "",
    keyword: sp.get("keyword") ?? "",
    sort: (sp.get("sort") as CardSortOption) || "set_asc",
    page: Math.max(1, Number.parseInt(sp.get("page") ?? "1", 10) || 1),
  };
}

function buildQueryString(f: FilterState, activeCardId?: string | null): string {
  const sp = new URLSearchParams();
  if (f.q.trim()) sp.set("q", f.q.trim());
  if (f.colors.length) sp.set("colors", f.colors.join(","));
  if (f.types.length) sp.set("types", f.types.join(","));
  if (f.rarities.length) sp.set("rarities", f.rarities.join(","));
  if (f.sets.length) sp.set("sets", f.sets.join(","));
  if (f.costMin.trim()) sp.set("costMin", f.costMin.trim());
  if (f.costMax.trim()) sp.set("costMax", f.costMax.trim());
  if (f.bpMin.trim()) sp.set("bpMin", f.bpMin.trim());
  if (f.bpMax.trim()) sp.set("bpMax", f.bpMax.trim());
  if (f.family.trim()) sp.set("family", f.family.trim());
  if (f.keyword.trim()) sp.set("keyword", f.keyword.trim());
  if (f.sort !== "set_asc") sp.set("sort", f.sort);
  if (f.page > 1) sp.set("page", String(f.page));
  if (activeCardId) sp.set("card", activeCardId);
  return sp.toString();
}

export function CardSearchClient({
  initialResult,
  facets,
}: {
  initialResult: CardSearchResult;
  facets: FilterFacets;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [filters, setFilters] = useState<FilterState>(() =>
    parseFiltersFromSearchParams(new URLSearchParams(searchParams.toString()))
  );
  const [searchInput, setSearchInput] = useState(filters.q);
  const [result, setResult] = useState<CardSearchResult>(initialResult);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [setSearchText, setSetSearchText] = useState("");

  // Modal state
  const [selectedCardId, setSelectedCardId] = useState<string | null>(() =>
    searchParams.get("card")
  );
  const [modalDetail, setModalDetail] = useState<CardDetailData | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  const isFirstRender = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  // Sync debounced text input -> filters.q
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => {
        if (prev.q === searchInput) return prev;
        return { ...prev, q: searchInput, page: 1 };
      });
    }, 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch filtered cards when filters change
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const qs = buildQueryString(filters, selectedCardId);
    const nextUrl = qs ? `/?${qs}` : "/";
    router.replace(nextUrl, { scroll: false });

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const apiQs = buildQueryString(filters);
    setLoading(true);
    fetch(`/api/cards?${apiQs}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data: CardSearchResult) => {
        setResult(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err?.name !== "AbortError") {
          setLoading(false);
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  // Fetch selected card details when modal opens
  useEffect(() => {
    if (!selectedCardId) {
      setModalDetail(null);
      return;
    }

    let cancelled = false;
    setModalLoading(true);
    fetch(`/api/cards/${encodeURIComponent(selectedCardId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: CardDetailData | null) => {
        if (!cancelled) {
          setModalDetail(data);
          setModalLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setModalLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCardId]);

  const openCardModal = useCallback(
    (cardId: string) => {
      setSelectedCardId(cardId);
      const qs = buildQueryString(filters, cardId);
      router.replace(qs ? `/?${qs}` : "/", { scroll: false });
    },
    [filters, router]
  );

  const closeCardModal = useCallback(() => {
    setSelectedCardId(null);
    const qs = buildQueryString(filters, null);
    router.replace(qs ? `/?${qs}` : "/", { scroll: false });
  }, [filters, router]);

  const toggleArrayFilter = useCallback(
    (key: "colors" | "types" | "rarities" | "sets", value: string) => {
      setFilters((prev) => {
        const list = prev[key];
        const next = list.includes(value)
          ? list.filter((v) => v !== value)
          : [...list, value];
        return { ...prev, [key]: next, page: 1 };
      });
    },
    []
  );

  const resetAllFilters = useCallback(() => {
    setSearchInput("");
    setFilters(DEFAULT_FILTERS);
  }, []);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.q.trim()) count++;
    count += filters.colors.length;
    count += filters.types.length;
    count += filters.rarities.length;
    count += filters.sets.length;
    if (filters.costMin || filters.costMax) count++;
    if (filters.bpMin || filters.bpMax) count++;
    if (filters.family) count++;
    if (filters.keyword) count++;
    return count;
  }, [filters]);

  const filteredSets = useMemo(() => {
    const query = setSearchText.trim().toLowerCase();
    if (!query) return facets.sets;
    return facets.sets.filter(
      (s) =>
        s.code.toLowerCase().includes(query) ||
        s.name.toLowerCase().includes(query)
    );
  }, [facets.sets, setSearchText]);

  const boosterSets = useMemo(
    () => filteredSets.filter((s) => s.productType === "booster"),
    [filteredSets]
  );
  const starterSets = useMemo(
    () => filteredSets.filter((s) => s.productType === "starter"),
    [filteredSets]
  );

  const selectedIndex = useMemo(() => {
    if (!selectedCardId) return -1;
    return result.items.findIndex((c) => c.id === selectedCardId);
  }, [result.items, selectedCardId]);

  const handleCostQuickClick = (costVal: number, isEightPlus = false) => {
    setFilters((prev) => {
      if (isEightPlus) {
        const isAlready = prev.costMin === "8" && prev.costMax === "";
        return {
          ...prev,
          costMin: isAlready ? "" : "8",
          costMax: "",
          page: 1,
        };
      }
      const str = String(costVal);
      const isAlready = prev.costMin === str && prev.costMax === str;
      return {
        ...prev,
        costMin: isAlready ? "" : str,
        costMax: isAlready ? "" : str,
        page: 1,
      };
    });
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col gap-5">
      {/* Search Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-slate-300 uppercase">
          <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
          Filters
          {activeFilterCount > 0 && (
            <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
              {activeFilterCount}
            </span>
          )}
        </div>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 transition hover:text-amber-300"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        )}
      </div>

      {/* Colors */}
      <div>
        <div className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
          Color
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {BS_COLORS.map((color) => {
            const active = filters.colors.includes(color);
            const st = COLOR_STYLES[color];
            return (
              <button
                key={color}
                type="button"
                onClick={() => toggleArrayFilter("colors", color)}
                className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-semibold transition ${
                  active
                    ? `${st.badge} ring-1 ${st.ring}`
                    : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:bg-slate-800/80"
                }`}
              >
                <ColorGem color={color} size="xs" />
                <span>{color}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Card Type */}
      <div>
        <div className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
          Card Type
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {BS_CARD_TYPES.map((type) => {
            const active = filters.types.includes(type);
            return (
              <button
                key={type}
                type="button"
                onClick={() => toggleArrayFilter("types", type)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "border-amber-400/60 bg-amber-500/20 text-amber-200"
                    : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:bg-slate-800/80"
                }`}
              >
                {type}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cost */}
      <div>
        <div className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
          Summon / Play Cost
        </div>
        <div className="mb-2 flex flex-wrap gap-1">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((c) => {
            const active =
              filters.costMin === String(c) && filters.costMax === String(c);
            return (
              <button
                key={c}
                type="button"
                onClick={() => handleCostQuickClick(c)}
                className={`h-7 min-w-7 rounded-md border px-2 font-mono text-xs font-bold transition ${
                  active
                    ? "border-amber-400/60 bg-amber-500/20 text-amber-200"
                    : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700"
                }`}
              >
                {c}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleCostQuickClick(8, true)}
            className={`h-7 rounded-md border px-2 font-mono text-xs font-bold transition ${
              filters.costMin === "8" && filters.costMax === ""
                ? "border-amber-400/60 bg-amber-500/20 text-amber-200"
                : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700"
            }`}
          >
            8+
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            placeholder="Min cost"
            value={filters.costMin}
            onChange={(e) =>
              setFilters((p) => ({ ...p, costMin: e.target.value, page: 1 }))
            }
            className="w-full rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
          />
          <input
            type="number"
            min={0}
            placeholder="Max cost"
            value={filters.costMax}
            onChange={(e) =>
              setFilters((p) => ({ ...p, costMax: e.target.value, page: 1 }))
            }
            className="w-full rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
          />
        </div>
      </div>

      {/* BP Range */}
      <div>
        <div className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
          BP Range
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            step={1000}
            placeholder="Min BP"
            value={filters.bpMin}
            onChange={(e) =>
              setFilters((p) => ({ ...p, bpMin: e.target.value, page: 1 }))
            }
            className="w-full rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
          />
          <input
            type="number"
            min={0}
            step={1000}
            placeholder="Max BP"
            value={filters.bpMax}
            onChange={(e) =>
              setFilters((p) => ({ ...p, bpMax: e.target.value, page: 1 }))
            }
            className="w-full rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
          />
        </div>
      </div>

      {/* Rarity */}
      <div>
        <div className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
          Rarity
        </div>
        <div className="flex flex-wrap gap-1.5">
          {BS_RARITIES.filter((r) => r !== "Promo").map((rarity) => {
            const active = filters.rarities.includes(rarity);
            return (
              <button
                key={rarity}
                type="button"
                onClick={() => toggleArrayFilter("rarities", rarity)}
                className={`rounded-lg border px-2 py-1 text-xs font-semibold transition ${
                  active
                    ? "border-amber-400/70 bg-amber-500/20 text-amber-200"
                    : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700"
                }`}
              >
                {rarity}
              </button>
            );
          })}
        </div>
      </div>

      {/* Family & Keyword */}
      <div className="space-y-3">
        <div>
          <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            Family / Trait
          </label>
          <select
            value={filters.family}
            onChange={(e) =>
              setFilters((p) => ({ ...p, family: e.target.value, page: 1 }))
            }
            className="w-full rounded-lg border border-slate-800 bg-slate-950/90 px-2.5 py-2 text-xs text-slate-200 focus:border-amber-400/50 focus:outline-none"
          >
            <option value="">All Families</option>
            {facets.families.map((fam) => (
              <option key={fam.name} value={fam.name}>
                {fam.name} ({fam.count})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            Keyword Skill
          </label>
          <select
            value={filters.keyword}
            onChange={(e) =>
              setFilters((p) => ({ ...p, keyword: e.target.value, page: 1 }))
            }
            className="w-full rounded-lg border border-slate-800 bg-slate-950/90 px-2.5 py-2 text-xs text-slate-200 focus:border-amber-400/50 focus:outline-none"
          >
            <option value="">All Keywords</option>
            {facets.keywords.map((kw) => (
              <option key={kw.name} value={kw.name}>
                {kw.name} ({kw.count})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sets */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            Set / Expansion
          </span>
          {filters.sets.length > 0 && (
            <button
              type="button"
              onClick={() => setFilters((p) => ({ ...p, sets: [], page: 1 }))}
              className="text-[11px] font-medium text-amber-400 hover:underline"
            >
              Clear ({filters.sets.length})
            </button>
          )}
        </div>
        <input
          type="text"
          placeholder="Filter sets (e.g. BS10, SD01)..."
          value={setSearchText}
          onChange={(e) => setSetSearchText(e.target.value)}
          className="mb-2 w-full rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
        />
        <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
          {boosterSets.length > 0 && (
            <div>
              <div className="mb-1 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                Booster Sets
              </div>
              <div className="space-y-1">
                {boosterSets.map((s) => {
                  const active = filters.sets.includes(s.code);
                  return (
                    <button
                      key={s.code}
                      type="button"
                      onClick={() => toggleArrayFilter("sets", s.code)}
                      className={`flex w-full items-center justify-between rounded-md border px-2 py-1 text-left text-xs transition ${
                        active
                          ? "border-sky-400/60 bg-sky-500/15 text-sky-200"
                          : "border-transparent bg-slate-900/50 text-slate-300 hover:bg-slate-800/70"
                      }`}
                    >
                      <span className="truncate font-medium">{s.name}</span>
                      <span className="ml-2 shrink-0 font-mono text-[10px] text-slate-400">
                        {s.cardCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {starterSets.length > 0 && (
            <div>
              <div className="mb-1 mt-2 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                Starter Decks
              </div>
              <div className="space-y-1">
                {starterSets.map((s) => {
                  const active = filters.sets.includes(s.code);
                  return (
                    <button
                      key={s.code}
                      type="button"
                      onClick={() => toggleArrayFilter("sets", s.code)}
                      className={`flex w-full items-center justify-between rounded-md border px-2 py-1 text-left text-xs transition ${
                        active
                          ? "border-sky-400/60 bg-sky-500/15 text-sky-200"
                          : "border-transparent bg-slate-900/50 text-slate-300 hover:bg-slate-800/70"
                      }`}
                    >
                      <span className="truncate font-medium">{s.name}</span>
                      <span className="ml-2 shrink-0 font-mono text-[10px] text-slate-400">
                        {s.cardCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-5 lg:px-6">
      {/* Top Hero Search Bar */}
      <div className="mb-5 rounded-2xl border border-slate-800/90 bg-gradient-to-r from-[#0e1525] via-[#111a2e] to-[#0e1525] p-4 shadow-xl">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search card name, effect text, family (e.g. Astral Dragon), or code (e.g. BS10-X01)..."
              className="h-11 w-full rounded-xl border border-slate-700/80 bg-[#080c14]/90 pr-10 pl-10 text-sm text-white placeholder:text-slate-400 focus:border-amber-400/60 focus:ring-2 focus:ring-amber-400/15 focus:outline-none"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900 px-3.5 text-xs font-semibold text-slate-200 lg:hidden"
            >
              <Filter className="h-4 w-4 text-amber-400" />
              Filters
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <select
              value={filters.sort}
              onChange={(e) =>
                setFilters((p) => ({
                  ...p,
                  sort: e.target.value as CardSortOption,
                  page: 1,
                }))
              }
              aria-label="Sort cards"
              className="h-11 rounded-xl border border-slate-700/80 bg-[#080c14]/90 px-3 text-xs font-semibold text-slate-200 focus:border-amber-400/60 focus:outline-none"
            >
              <option value="set_asc">Sort: Card Number (Set)</option>
              <option value="rarity_desc">Sort: Rarity (Highest)</option>
              <option value="cost_asc">Sort: Cost (Low → High)</option>
              <option value="cost_desc">Sort: Cost (High → Low)</option>
              <option value="bp_desc">Sort: Max BP (High → Low)</option>
              <option value="name_asc">Sort: Name (A → Z)</option>
            </select>

            <div className="inline-flex h-11 items-center rounded-xl border border-slate-700/80 bg-[#080c14]/90 p-1">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                title="Grid view"
                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition ${
                  viewMode === "grid"
                    ? "bg-amber-500/20 text-amber-300"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                title="List view"
                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition ${
                  viewMode === "list"
                    ? "bg-amber-500/20 text-amber-300"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-[4.5rem] max-h-[calc(100vh-5.5rem)] overflow-y-auto rounded-2xl border border-slate-800/90 bg-[#0d1320] p-4">
            {renderSidebarContent()}
          </div>
        </aside>

        {/* Results Column */}
        <div className="min-w-0">
          {/* Active Chips + Live Count Bar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-300">
                {loading ? (
                  <span className="text-amber-300">Searching...</span>
                ) : (
                  <>
                    Showing{" "}
                    <span className="font-mono font-bold text-white">
                      {result.items.length}
                    </span>{" "}
                    of{" "}
                    <span className="font-mono font-bold text-amber-300">
                      {result.total.toLocaleString()}
                    </span>{" "}
                    cards
                  </>
                )}
              </span>

              {filters.colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleArrayFilter("colors", c)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-xs text-slate-200 hover:border-red-400/50"
                >
                  <ColorGem color={c} size="xs" />
                  {c}
                  <X className="h-3 w-3 text-slate-400" />
                </button>
              ))}

              {filters.types.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => toggleArrayFilter("types", t)}
                  className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-xs text-amber-200 hover:border-red-400/50"
                >
                  {t}
                  <X className="h-3 w-3" />
                </button>
              ))}

              {filters.rarities.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => toggleArrayFilter("rarities", r)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-xs text-slate-200 hover:border-red-400/50"
                >
                  {r}
                  <X className="h-3 w-3 text-slate-400" />
                </button>
              ))}

              {filters.sets.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleArrayFilter("sets", s)}
                  className="inline-flex items-center gap-1 rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 font-mono text-xs text-sky-200 hover:border-red-400/50"
                >
                  {s}
                  <X className="h-3 w-3" />
                </button>
              ))}

              {filters.family && (
                <button
                  type="button"
                  onClick={() =>
                    setFilters((p) => ({ ...p, family: "", page: 1 }))
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 text-xs text-sky-200"
                >
                  Family: {filters.family}
                  <X className="h-3 w-3" />
                </button>
              )}

              {filters.keyword && (
                <button
                  type="button"
                  onClick={() =>
                    setFilters((p) => ({ ...p, keyword: "", page: 1 }))
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-xs text-amber-200"
                >
                  Skill: {filters.keyword}
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {result.totalPages > 1 && (
              <PaginationBar
                page={result.page}
                totalPages={result.totalPages}
                onChange={(nextPage) =>
                  setFilters((p) => ({ ...p, page: nextPage }))
                }
              />
            )}
          </div>

          {/* Empty State */}
          {result.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-800 bg-[#0d1320] px-6 py-16 text-center">
              <p className="text-base font-bold text-slate-200">
                No cards match your filters
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Try clearing one of your color, set, or trait filters.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset All Filters
              </button>
            </div>
          ) : viewMode === "grid" ? (
            /* Grid View (Master Duel Meta Card Grid) */
            <div
              className={`grid grid-cols-2 gap-3 transition-opacity sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 ${
                loading ? "opacity-60" : "opacity-100"
              }`}
            >
              {result.items.map((card) => (
                <CardGridTile
                  key={card.id}
                  card={card}
                  onSelect={() => openCardModal(card.id)}
                />
              ))}
            </div>
          ) : (
            /* Compact List View */
            <div
              className={`space-y-2 transition-opacity ${
                loading ? "opacity-60" : "opacity-100"
              }`}
            >
              {result.items.map((card) => (
                <CardListRow
                  key={card.id}
                  card={card}
                  onSelect={() => openCardModal(card.id)}
                />
              ))}
            </div>
          )}

          {/* Bottom Pagination */}
          {result.totalPages > 1 && (
            <div className="mt-6 flex justify-center">
              <PaginationBar
                page={result.page}
                totalPages={result.totalPages}
                onChange={(nextPage) => {
                  setFilters((p) => ({ ...p, page: nextPage }));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Mobile Slide-Over Filters */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/75 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="h-full w-80 max-w-[85vw] overflow-y-auto border-r border-slate-800 bg-[#0b101b] p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-sm font-bold text-white">Filter Cards</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg border border-slate-700 p-1.5 text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Card Detail Modal */}
      {selectedCardId && (
        <CardDetailModal
          detail={modalDetail}
          loading={modalLoading}
          onClose={closeCardModal}
          hasPrev={selectedIndex > 0}
          hasNext={selectedIndex >= 0 && selectedIndex + 1 < result.items.length}
          onPrev={() => {
            if (selectedIndex > 0) {
              openCardModal(result.items[selectedIndex - 1].id);
            }
          }}
          onNext={() => {
            if (selectedIndex >= 0 && selectedIndex + 1 < result.items.length) {
              openCardModal(result.items[selectedIndex + 1].id);
            }
          }}
          onFilterFamily={(fam) => {
            setFilters((p) => ({ ...p, family: fam, page: 1 }));
            closeCardModal();
          }}
          onFilterKeyword={(kw) => {
            setFilters((p) => ({ ...p, keyword: kw, page: 1 }));
            closeCardModal();
          }}
          onFilterSet={(setCode) => {
            setFilters((p) => ({ ...p, sets: [setCode], page: 1 }));
            closeCardModal();
          }}
        />
      )}
    </div>
  );
}

function CardGridTile({
  card,
  onSelect,
}: {
  card: CardRecord;
  onSelect: () => void;
}) {
  const primaryColor = card.colors[0] ?? "Red";
  const colorStyle = COLOR_STYLES[primaryColor] ?? COLOR_STYLES.Red;
  const isXRare = card.rarity === "X-Rare";

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group relative flex flex-col overflow-hidden rounded-xl border bg-[#0d1320] text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-xl ${
        isXRare
          ? "border-amber-400/50 hover:border-amber-300 hover:shadow-amber-500/15"
          : `border-slate-800/90 hover:${colorStyle.border} hover:${colorStyle.glow}`
      }`}
    >
      <div className="relative w-full overflow-hidden bg-slate-950 p-1.5">
        <CardImage
          src={card.imagePath}
          fallbackSrc={card.fallbackImageUrl}
          cardId={card.id}
          alt={card.name}
          primaryColor={primaryColor}
          className="transition duration-300 group-hover:scale-[1.03]"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between gap-1 border-t border-slate-800/80 px-2.5 py-2">
        <div className="line-clamp-1 text-xs font-bold text-slate-100 group-hover:text-amber-200">
          {card.name}
        </div>
        <div className="flex items-center justify-between gap-1.5 text-[10px]">
          <div className="flex items-center gap-1">
            {card.colors.map((c) => (
              <ColorGem key={c} color={c} size="xs" />
            ))}
            <span className="font-mono text-slate-400">{card.id}</span>
          </div>
          {card.maxBp !== null ? (
            <span className="font-mono font-semibold text-slate-300">
              {card.maxBp.toLocaleString()}
            </span>
          ) : (
            <span className="font-semibold text-slate-400">
              {card.cardType}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

function CardListRow({
  card,
  onSelect,
}: {
  card: CardRecord;
  onSelect: () => void;
}) {
  const primaryColor = card.colors[0] ?? "Red";
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group flex w-full items-start gap-3.5 rounded-xl border border-slate-800/90 bg-[#0d1320] p-3 text-left transition hover:border-amber-400/50 hover:bg-[#11192b]"
    >
      <div className="w-16 shrink-0 overflow-hidden rounded-lg bg-slate-950">
        <CardImage
          src={card.imagePath}
          fallbackSrc={card.fallbackImageUrl}
          cardId={card.id}
          alt={card.name}
          primaryColor={primaryColor}
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-xs font-bold text-slate-400">
            {card.id}
          </span>
          <span className="text-sm font-bold text-white group-hover:text-amber-200">
            {card.name}
          </span>
          <RarityBadge rarity={card.rarity} compact />
          {card.colors.map((c) => (
            <ColorBadge key={c} color={c} />
          ))}
          <span className="rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 text-[11px] font-semibold text-slate-300">
            {card.cardType}
          </span>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
          <span>
            Cost:{" "}
            <strong className="font-mono text-amber-300">{card.cost}</strong>
          </span>
          <span className="inline-flex items-center gap-1">
            Red: <SymbolPips items={card.reductions} emptyLabel="0" />
          </span>
          {card.families.length > 0 && (
            <span className="text-sky-300">{card.families.join(" / ")}</span>
          )}
          {card.maxBp !== null && (
            <span className="font-mono text-slate-200">
              BP {card.minBp?.toLocaleString()}–{card.maxBp.toLocaleString()}
            </span>
          )}
        </div>

        {card.effectText && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
            {decodeEffectEntities(card.effectText)}
          </p>
        )}
      </div>
    </button>
  );
}

function PaginationBar({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (nextPage: number) => void;
}) {
  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronLeft className="h-3.5 w-3.5" />
        Prev
      </button>
      <span className="px-2 font-mono text-xs text-slate-300">
        {page} / {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
