import { NextResponse } from "next/server";
import { apiError } from "@maps/server/http";
import { listEvents } from "@maps/server/maps-repository";

export async function GET(request: Request) { try { const url = new URL(request.url); const result = await listEvents({ page: 1, limit: 100, mode: "upcoming", from: url.searchParams.get("from") ?? undefined }); return NextResponse.json({ items: result.items }); } catch (error) { return apiError(error); } }
