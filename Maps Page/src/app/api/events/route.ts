import { NextResponse } from "next/server";
import { eventQuerySchema, parseSearchParams } from "@maps/server/contracts";
import { apiError, jsonPage } from "@maps/server/http";
import { listEvents } from "@maps/server/maps-repository";

export async function GET(request: Request) { try { const input = parseSearchParams(new URL(request.url).searchParams, eventQuerySchema); const result = await listEvents(input); return NextResponse.json(jsonPage(result.items, input.page, input.limit, result.total)); } catch (error) { return apiError(error); } }
