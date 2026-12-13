import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function apiError(error: unknown) {
  const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
  const databaseCode = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  if (message.startsWith("VALIDATION_ERROR") || error instanceof ZodError) return NextResponse.json({ error: "Invalid request", code: "VALIDATION_ERROR" }, { status: 400 });
  if (message === "DATABASE_NOT_CONFIGURED") return NextResponse.json({ error: "Maps database is not configured", code: message }, { status: 503 });
  if (["28P01", "28000", "3D000", "42501", "ECONNREFUSED", "ETIMEDOUT", "ENOTFOUND", "57P03"].includes(databaseCode)) return NextResponse.json({ error: "Maps database is unavailable", code: "DATABASE_UNAVAILABLE" }, { status: 503 });
  if (["42P01", "42704", "58P01"].includes(databaseCode)) return NextResponse.json({ error: "Maps database schema is incomplete", code: "DATABASE_SCHEMA_MISSING" }, { status: 503 });
  if (message === "AUTH_REQUIRED") return NextResponse.json({ error: "Authentication required", code: message }, { status: 401 });
  if (message === "NOT_FOUND") return NextResponse.json({ error: "Resource not found", code: message }, { status: 404 });
  if (message === "ROUTE_UNAVAILABLE") return NextResponse.json({ error: "A verified pedestrian network is not available for this route yet", code: message }, { status: 409 });
  return NextResponse.json({ error: "Internal server error", code: "INTERNAL_ERROR" }, { status: 500 });
}

export function jsonPage<T>(items: T[], page: number, limit: number, total: number) {
  return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}
