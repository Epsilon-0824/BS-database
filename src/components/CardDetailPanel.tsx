"use client";

import Link from "next/link";
import { ExternalLink, Layers, Palette, Shield, Sparkles, Swords } from "lucide-react";
import type { CardDetailData } from "@/lib/queries";
import { COLOR_STYLES } from "@/lib/battle-spirits";
import {
  ColorBadge,
  FormattedEffectText,
  RarityBadge,
  SymbolPips,
} from "./BsSymbols";
import { CardImage } from "./CardImage";

export function CardDetailPanel({
  detail,
  isModal = false,
  onFilterFamily,
  onFilterKeyword,
  onFilterSet,
}: {
  detail: CardDetailData;
  isModal?: boolean;
  onFilterFamily?: (family: string) => void;
  onFilterKeyword?: (keyword: string) => void;
  onFilterSet?: (setCode: string) => void;
}) {
  const { card, printings } = detail;
  const primaryColor = card.colors[0] ?? "Red";
  const colorStyle = COLOR_STYLES[primaryColor] ?? COLOR_STYLES.Red;

  return (
    <div className="grid gap-6 md:grid-cols-[260px_1fr] lg:grid-cols-[300px_1fr]">
      {/* Left Artwork Column */}
      <div className="flex flex-col gap-3">
        <div
          className={`relative overflow-hidden rounded-xl border bg-slate-950 p-1.5 shadow-2xl ${colorStyle.border} ${colorStyle.glow}`}
        >
          <CardImage
            src={card.imagePath}
            fallbackSrc={card.fallbackImageUrl}
            cardId={card.id}
            alt={card.name}
            primaryColor={primaryColor}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs">
          <span className="font-mono font-bold text-slate-200">{card.id}</span>
          <RarityBadge rarity={card.rarity} />
        </div>

        {isModal && (
          <Link
            href={`/cards/${encodeURIComponent(card.id)}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/70 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-amber-400/50 hover:bg-slate-800 hover:text-amber-200"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open Standalone Card Page
          </Link>
        )}
      </div>

      {/* Right Metadata & Rules Column */}
      <div className="flex min-w-0 flex-col gap-4">
        {/* Title & Badges */}
        <div className="border-b border-slate-800/80 pb-4">
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            {card.colors.map((c) => (
              <ColorBadge key={c} color={c} />
            ))}
            <span className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800/90 px-2 py-0.5 text-xs font-semibold text-slate-200">
              {card.cardType}
            </span>
            <span className="inline-flex items-center rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 font-mono text-xs font-semibold text-slate-300">
              {card.primarySetCode}
            </span>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight text-white">
            {card.name}
          </h2>
          {card.jpName && (
            <p className="mt-0.5 text-xs font-medium text-slate-400">
              {card.jpName}
            </p>
          )}
        </div>

        {/* Core Cost / Reductions / Symbols Bar */}
        <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-slate-800/90 bg-[#0c121e] p-3">
          <div>
            <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Cost
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full border border-amber-400/50 bg-amber-500/15 px-2 font-mono text-sm font-extrabold text-amber-300">
                {card.cost}
              </span>
            </div>
          </div>

          <div>
            <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Reduction ({card.totalReductions})
            </div>
            <div className="mt-2">
              <SymbolPips items={card.reductions} emptyLabel="0" />
            </div>
          </div>

          <div>
            <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Symbols ({card.totalSymbols})
            </div>
            <div className="mt-2">
              <SymbolPips items={card.symbols} emptyLabel="—" />
            </div>
          </div>
        </div>

        {/* Families & Keywords */}
        {(card.families.length > 0 || card.keywords.length > 0) && (
          <div className="flex flex-wrap gap-2">
            {card.families.map((fam) =>
              onFilterFamily ? (
                <button
                  key={fam}
                  type="button"
                  onClick={() => onFilterFamily(fam)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-800/80 px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:border-sky-400/60 hover:bg-sky-500/15 hover:text-sky-200"
                >
                  <Shield className="h-3 w-3 text-sky-400" />
                  {fam}
                </button>
              ) : (
                <Link
                  key={fam}
                  href={`/?family=${encodeURIComponent(fam)}`}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-800/80 px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:border-sky-400/60 hover:bg-sky-500/15 hover:text-sky-200"
                >
                  <Shield className="h-3 w-3 text-sky-400" />
                  {fam}
                </Link>
              )
            )}

            {card.keywords.map((kw) =>
              onFilterKeyword ? (
                <button
                  key={kw}
                  type="button"
                  onClick={() => onFilterKeyword(kw)}
                  className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-200 transition hover:border-amber-400 hover:bg-amber-500/20"
                >
                  <Sparkles className="h-3 w-3 text-amber-400" />
                  {kw}
                </button>
              ) : (
                <Link
                  key={kw}
                  href={`/?keyword=${encodeURIComponent(kw)}`}
                  className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-200 transition hover:border-amber-400 hover:bg-amber-500/20"
                >
                  <Sparkles className="h-3 w-3 text-amber-400" />
                  {kw}
                </Link>
              )
            )}
          </div>
        )}

        {/* Brave Condition */}
        {card.braveCondition && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs">
            <Swords className="h-4 w-4 shrink-0 text-amber-300" />
            <span className="font-semibold text-amber-200">
              Brave Condition:
            </span>
            <span className="text-slate-100">{card.braveCondition}</span>
          </div>
        )}

        {/* Level / Core / BP Table */}
        {card.levels.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0c121e]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/80 text-[10px] tracking-wider text-slate-400 uppercase">
                  <th className="px-3 py-2">Level</th>
                  <th className="px-3 py-2">Cores Required</th>
                  <th className="px-3 py-2 text-right">BP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {card.levels.map((lv, idx) => (
                  <tr key={`${lv.level}-${idx}`} className="hover:bg-slate-800/30">
                    <td className="px-3 py-2 font-mono font-bold text-amber-300">
                      {lv.level}
                    </td>
                    <td className="px-3 py-2 text-slate-300">
                      <span className="font-mono font-semibold text-slate-100">
                        {lv.cores}
                      </span>{" "}
                      {lv.cores === 1 ? "Core" : "Cores"}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-white">
                      {lv.bp !== null
                        ? lv.bp.toLocaleString()
                        : lv.bpModifier ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Effect Box */}
        <div className="rounded-xl border border-slate-800 bg-[#0c121e] p-4">
          <div className="mb-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            Card Effect
          </div>
          <FormattedEffectText text={card.effectText} />
        </div>

        {/* Flavor & Illustrator */}
        {(card.flavorText || card.artist) && (
          <div className="space-y-2 rounded-xl border border-slate-800/70 bg-slate-900/40 p-3.5 text-xs">
            {card.flavorText && (
              <p className="italic leading-relaxed text-slate-300">
                &ldquo;{card.flavorText}&rdquo;
              </p>
            )}
            {card.artist && (
              <div className="flex items-center gap-1.5 text-slate-400">
                <Palette className="h-3.5 w-3.5 text-slate-500" />
                <span>Illustrator:</span>
                <span className="font-medium text-slate-200">{card.artist}</span>
              </div>
            )}
          </div>
        )}

        {/* Printings */}
        {printings.length > 0 && (
          <div className="rounded-xl border border-slate-800/80 bg-[#0c121e] p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              <Layers className="h-3.5 w-3.5 text-sky-400" />
              Printings ({printings.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {printings.map((p) => {
                const content = (
                  <>
                    <span className="font-mono font-bold text-slate-100">
                      {p.cardNumber}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-300">
                      {p.set?.name ?? p.setCode}
                    </span>
                    <RarityBadge rarity={p.rarity} compact />
                  </>
                );
                return onFilterSet ? (
                  <button
                    key={`${p.setCode}-${p.cardNumber}`}
                    type="button"
                    onClick={() => onFilterSet(p.setCode)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs transition hover:border-sky-400/50 hover:bg-slate-800"
                  >
                    {content}
                  </button>
                ) : (
                  <Link
                    key={`${p.setCode}-${p.cardNumber}`}
                    href={`/?sets=${encodeURIComponent(p.setCode)}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs transition hover:border-sky-400/50 hover:bg-slate-800"
                  >
                    {content}
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Rulings */}
        {card.rulings && (
          <div className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-3.5">
            <div className="mb-1.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Wiki Rulings &amp; Notes
            </div>
            <p className="whitespace-pre-line text-xs leading-relaxed text-slate-300">
              {card.rulings}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
