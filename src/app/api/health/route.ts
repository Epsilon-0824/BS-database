import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { cards } from "@/db/schema";

export async function GET() {
  try {
    const rows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(cards);
    return NextResponse.json({
      ok: true,
      cardCount: rows[0]?.count ?? 0,
    });
  } catch (err) {
    console.error("GET /api/health error:", err);
    return NextResponse.json(
      { ok: false, error: "Database connection failed" },
      { status: 500 }
    );
  }
}
