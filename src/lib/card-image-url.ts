export function resolveCardImageUrl(
  src: string,
  baseUrl = process.env.NEXT_PUBLIC_CARD_IMAGE_BASE_URL
): string {
  const cardPath = src.startsWith("cards/") ? `/${src}` : src;
  if (!cardPath.startsWith("/cards/")) {
    return src;
  }
  if (!baseUrl) {
    return cardPath;
  }

  return `${baseUrl.replace(/\/+$/, "")}${cardPath}`;
}
