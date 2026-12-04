import { Suspense } from "react";
import {
  getFilterFacets,
  searchCards,
  type CardSortOption,
} from "@/lib/queries";
import { CardSearchClient } from "@/components/CardSearchClient";

export const dynamic = "force-dynamic";

function splitParam(val: string | string[] | undefined): string[] {
  const str = Array.isArray(val) ? val[0] : val;
  if (!str) return [];
  return str
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function intParam(val: string | string[] | undefined): number | undefined {
  const str = Array.isArray(val) ? val[0] : val;
  if (!str) return undefined;
  const n = Number.parseInt(str, 10);
  return Number.isNaN(n) ? undefined : n;
}

function strParam(val: string | string[] | undefined): string | undefined {
  const str = Array.isArray(val) ? val[0] : val;
  return str || undefined;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;

  const [initialResult, facets] = await Promise.all([
    searchCards({
      q: strParam(sp.q),
      colors: splitParam(sp.colors),
      types: splitParam(sp.types),
      rarities: splitParam(sp.rarities),
      sets: splitParam(sp.sets),
      costMin: intParam(sp.costMin),
      costMax: intParam(sp.costMax),
      bpMin: intParam(sp.bpMin),
      bpMax: intParam(sp.bpMax),
      family: strParam(sp.family),
      keyword: strParam(sp.keyword),
      sort: (strParam(sp.sort) as CardSortOption) ?? "set_asc",
      page: intParam(sp.page) ?? 1,
      limit: 60,
    }),
    getFilterFacets(),
  ]);

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1600px] p-6 text-sm text-slate-400">
          Loading card database...
        </div>
      }
    >
      <CardSearchClient initialResult={initialResult} facets={facets} />
    </Suspense>
  );
}
