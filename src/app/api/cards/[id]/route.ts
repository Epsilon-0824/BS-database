import { NextResponse } from "next/server";
import { getCardById } from "@/lib/queries";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const detail = await getCardById(id);
    if (!detail) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }
    return NextResponse.json(detail);
  } catch (err) {
    console.error("GET /api/cards/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to load card" },
      { status: 500 }
    );
  }
}
