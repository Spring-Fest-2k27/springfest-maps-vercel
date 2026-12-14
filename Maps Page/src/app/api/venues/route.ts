import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, jsonPage } from "@maps/server/http";
import { listVenues } from "@maps/server/maps-repository";
import { paginationSchema, parseSearchParams } from "@maps/server/contracts";

export async function GET(request: Request) {
  try { const input = parseSearchParams(new URL(request.url).searchParams, paginationSchema.extend({ q: z.string().trim().max(120).optional() })); const result = await listVenues(input); return NextResponse.json(jsonPage(result.items, input.page, input.limit, result.total)); } catch (error) { return apiError(error); }
}
