export function resolveCardImageUrl(
  src: string,
  baseUrl = process.env.NEXT_PUBLIC_CARD_IMAGE_BASE_URL,
  cardId?: string
): string {
  const storageBaseUrl = baseUrl?.replace(/\/+$/, "");
  const cardPath = src.startsWith("cards/") ? `/${src}` : src;
  if (cardPath.startsWith("/cards/")) {
    return storageBaseUrl ? `${storageBaseUrl}${cardPath}` : cardPath;
  }

  if (storageBaseUrl && cardId && /^https?:\/\//i.test(src)) {
    const safeCardId = cardId.replace(/[^A-Za-z0-9_-]/g, "_");
    return `${storageBaseUrl}/cards/${safeCardId}.webp`;
  }

  return src;
}
