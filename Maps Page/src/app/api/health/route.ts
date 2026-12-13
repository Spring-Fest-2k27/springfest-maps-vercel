import { NextResponse } from "next/server";
import { query } from "@maps/server/db";

export async function GET() {
  if (!process.env.DATABASE_URL) return NextResponse.json({ status: "degraded", database: "not_configured" }, { status: 503 });
  try { await query("SELECT 1"); return NextResponse.json({ status: "ok", database: "ok", timezone: "Asia/Kolkata" }); }
  catch { return NextResponse.json({ status: "degraded", database: "unavailable" }, { status: 503 }); }
}
