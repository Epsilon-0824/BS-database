import Link from "next/link";
import { ArrowRight, Calendar, Layers } from "lucide-react";
import { getFilterFacets } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function SetsPage() {
  const facets = await getFilterFacets();
  const blocks = ["Classic", "Gekiha", "Constellation"] as const;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 lg:px-6">
      <div className="mb-8 border-b border-slate-800/80 pb-5">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-amber-300 uppercase">
          <Layers className="h-3 w-3" />
          Early &amp; Brave Era Archive
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-white">
          Expansions &amp; Starter Decks
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Browse all {facets.sets.length} sets across Classic, Gekiha, and
          Constellation (Brave) eras ({facets.totalCards.toLocaleString()} total
          cards).
        </p>
      </div>

      <div className="space-y-10">
        {blocks.map((block) => {
          const blockSets = facets.sets.filter((s) => s.block === block);
          if (blockSets.length === 0) return null;

          return (
            <section key={block}>
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-100">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                {block} Block
              </h2>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {blockSets.map((set) => (
                  <Link
                    key={set.code}
                    href={`/?sets=${encodeURIComponent(set.code)}`}
                    className="group flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0d1320] p-4 transition hover:-translate-y-0.5 hover:border-amber-400/50 hover:bg-[#11192b] hover:shadow-xl"
                  >
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-amber-300">
                          {set.code}
                        </span>
                        <span className="rounded-full border border-slate-700/70 bg-slate-800/80 px-2 py-0.5 text-[10px] font-semibold text-slate-300 uppercase">
                          {set.productType}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-white group-hover:text-amber-200">
                        {set.name}
                      </h3>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-800/70 pt-3 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-500" />
                        {set.releaseDate ?? "Unknown"}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-sky-300">
                        {set.cardCount} cards
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
