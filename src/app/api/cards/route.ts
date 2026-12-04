import { NextRequest, NextResponse } from "next/server";
import { searchCards, type CardSortOption } from "@/lib/queries";

function parseList(value: string | null): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}

function parseIntParam(value: string | null): number | undefined {
  if (!value) return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? undefined : parsed;
}

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const result = await searchCards({
      q: sp.get("q") ?? undefined,
      colors: parseList(sp.get("colors")),
      types: parseList(sp.get("types")),
      rarities: parseList(sp.get("rarities")),
      sets: parseList(sp.get("sets")),
      costMin: parseIntParam(sp.get("costMin")),
      costMax: parseIntParam(sp.get("costMax")),
      bpMin: parseIntParam(sp.get("bpMin")),
      bpMax: parseIntParam(sp.get("bpMax")),
      family: sp.get("family") ?? undefined,
      keyword: sp.get("keyword") ?? undefined,
      sort: (sp.get("sort") as CardSortOption) ?? "set_asc",
      page: parseIntParam(sp.get("page")) ?? 1,
      limit: parseIntParam(sp.get("limit")) ?? 60,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("GET /api/cards error:", err);
    return NextResponse.json(
      { error: "Failed to query cards" },
      { status: 500 }
    );
  }
}
