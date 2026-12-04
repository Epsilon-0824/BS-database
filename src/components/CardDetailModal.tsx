"use client";

import { useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { CardDetailData } from "@/lib/queries";
import { CardDetailPanel } from "./CardDetailPanel";

export function CardDetailModal({
  detail,
  loading,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  onFilterFamily,
  onFilterKeyword,
  onFilterSet,
}: {
  detail: CardDetailData | null;
  loading: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
  onFilterFamily: (family: string) => void;
  onFilterKeyword: (keyword: string) => void;
  onFilterSet: (setCode: string) => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && hasPrev) onPrev();
      if (e.key === "ArrowRight" && hasNext) onNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, onPrev, onNext, hasPrev, hasNext]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0b101b] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Controls */}
        <div className="flex items-center justify-between border-b border-slate-800/90 bg-[#0e1524] px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onPrev}
              disabled={!hasPrev}
              title="Previous card (Left arrow)"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900 text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={!hasNext}
              title="Next card (Right arrow)"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900 text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="ml-2 text-xs font-medium text-slate-400">
              {detail ? `${detail.card.id} — ${detail.card.name}` : "Loading card..."}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900 text-slate-300 transition hover:border-red-500/40 hover:bg-red-500/15 hover:text-red-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-4 sm:p-6">
          {loading || !detail ? (
            <div className="grid gap-6 md:grid-cols-[260px_1fr]">
              <div className="aspect-[420/595] w-full animate-pulse rounded-xl bg-slate-800/60" />
              <div className="space-y-4">
                <div className="h-8 w-2/3 animate-pulse rounded bg-slate-800/60" />
                <div className="h-20 w-full animate-pulse rounded-xl bg-slate-800/50" />
                <div className="h-36 w-full animate-pulse rounded-xl bg-slate-800/50" />
              </div>
            </div>
          ) : (
            <CardDetailPanel
              detail={detail}
              isModal
              onFilterFamily={onFilterFamily}
              onFilterKeyword={onFilterKeyword}
              onFilterSet={onFilterSet}
            />
          )}
        </div>
      </div>
    </div>
  );
}
