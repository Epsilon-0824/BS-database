export function decodeEffectEntities(text: string): string {
  return text.replace(/&rarr;/gi, "→");
}
