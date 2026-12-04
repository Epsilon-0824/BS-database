import React from "react";
import type { SymbolCount } from "@/db/schema";
import { COLOR_STYLES, RARITY_STYLES } from "@/lib/battle-spirits";
import { decodeEffectEntities } from "@/lib/effect-text";

export function ColorGem({
  color,
  size = "sm",
}: {
  color: string;
  size?: "xs" | "sm" | "md";
}) {
  const style = COLOR_STYLES[color] ?? COLOR_STYLES.Generic;
  const dims =
    size === "xs"
      ? "h-2.5 w-2.5"
      : size === "md"
        ? "h-4 w-4"
        : "h-3 w-3";
  return (
    <span
      title={color}
      className={`inline-block shrink-0 rounded-full border border-white/30 shadow-sm ${dims} ${style.gem}`}
    />
  );
}

export function ColorBadge({ color }: { color: string }) {
  const style = COLOR_STYLES[color] ?? COLOR_STYLES.Generic;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${style.badge}`}
    >
      <ColorGem color={color} size="xs" />
      {color}
    </span>
  );
}

export function RarityBadge({
  rarity,
  compact = false,
}: {
  rarity: string;
  compact?: boolean;
}) {
  const cls = RARITY_STYLES[rarity] ?? RARITY_STYLES.Common;
  const shortLabel =
    rarity === "X-Rare"
      ? "X"
      : rarity === "Master Rare"
        ? "M"
        : rarity === "Uncommon"
          ? "U"
          : rarity === "Common"
            ? "C"
            : rarity === "Rare"
              ? "R"
              : "P";
  return (
    <span
      title={rarity}
      className={`inline-flex items-center rounded border font-bold tracking-wide uppercase ${
        compact ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-0.5 text-[11px]"
      } ${cls}`}
    >
      {compact ? shortLabel : rarity}
    </span>
  );
}

export function SymbolPips({
  items,
  emptyLabel = "None",
}: {
  items: SymbolCount[];
  emptyLabel?: string;
}) {
  if (!items || items.length === 0) {
    return <span className="text-xs text-slate-500">{emptyLabel}</span>;
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-1">
      {items.flatMap((entry, idx) =>
        Array.from({ length: entry.count }).map((_, pipIdx) => (
          <ColorGem
            key={`${entry.color}-${idx}-${pipIdx}`}
            color={entry.color}
            size="sm"
          />
        ))
      )}
    </div>
  );
}

export function FormattedEffectText({ text }: { text: string }) {
  if (!text) {
    return (
      <p className="text-sm italic text-slate-500">
        No printed effect text.
      </p>
    );
  }

  const lines = decodeEffectEntities(text).split("\n");

  const renderSegment = (line: string) => {
    const parts = line.split(/(\[[^\]]+\]|\([^)]+\))/g);
    return parts.map((part, i) => {
      if (!part) return null;
      if (/^\[LV\d+/i.test(part)) {
        return (
          <span
            key={i}
            className="mr-1 inline-block rounded bg-slate-700/90 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-300"
          >
            {part}
          </span>
        );
      }
      if (/^\[(Main|Flash|When Braved)\]/i.test(part)) {
        return (
          <span
            key={i}
            className="mr-1 inline-block rounded border border-sky-400/40 bg-sky-500/20 px-1.5 py-0.5 text-[11px] font-bold text-sky-200 uppercase"
          >
            {part.slice(1, -1)}
          </span>
        );
      }
      if (/^\[[^\]]+\]$/.test(part)) {
        return (
          <span
            key={i}
            className="mx-0.5 inline-block rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-bold text-amber-200"
          >
            {part.slice(1, -1)}
          </span>
        );
      }
      if (
        /^\((When |Your |Opponent's |During |Once per turn)/i.test(part)
      ) {
        return (
          <span key={i} className="font-semibold text-emerald-300">
            {part}
          </span>
        );
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-200">
      {lines.map((line, idx) =>
        line.trim() === "" ? (
          <div key={idx} className="h-1" />
        ) : (
          <p key={idx}>{renderSegment(line)}</p>
        )
      )}
    </div>
  );
}
