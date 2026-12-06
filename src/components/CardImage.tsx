"use client";

import { useState } from "react";
import { COLOR_STYLES } from "@/lib/battle-spirits";
import { resolveCardImageUrl } from "@/lib/card-image-url";

export function CardImage({
  src,
  fallbackSrc,
  cardId,
  alt,
  primaryColor = "Red",
  className = "",
}: {
  src: string;
  fallbackSrc?: string | null;
  cardId?: string;
  alt: string;
  primaryColor?: string;
  className?: string;
}) {
  const imageSrc = resolveCardImageUrl(
    src || fallbackSrc || "",
    undefined,
    cardId
  );
  const [currentSrc, setCurrentSrc] = useState(imageSrc || fallbackSrc || "");
  const [failed, setFailed] = useState(!src && !fallbackSrc);
  const colorStyle = COLOR_STYLES[primaryColor] ?? COLOR_STYLES.Red;

  const handleError = () => {
    if (fallbackSrc && currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
      return;
    }
    setFailed(true);
  };

  if (failed || !currentSrc) {
    return (
      <div
        className={`flex aspect-[420/595] w-full flex-col items-center justify-center rounded-lg border bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-4 text-center ${colorStyle.border} ${className}`}
      >
        <div
          className={`mb-2 h-8 w-8 rounded-full opacity-60 ${colorStyle.gem}`}
        />
        <span className="line-clamp-3 text-xs font-semibold text-slate-300">
          {alt}
        </span>
        <span className="mt-1 text-[10px] text-slate-500">
          Image unavailable
        </span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={currentSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={handleError}
      className={`aspect-[420/595] w-full rounded-lg bg-slate-950 object-cover ${className}`}
    />
  );
}
