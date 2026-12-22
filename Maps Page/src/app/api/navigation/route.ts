import { NextResponse } from "next/server";
import { routeRequestSchema } from "@maps/server/contracts";
import { apiError } from "@maps/server/http";
import { findBundledRoute } from "@maps/server/bundled-routing";

export async function POST(request: Request) { try { const body = routeRequestSchema.parse(await request.json()); const route = findBundledRoute(body); if (!route) throw new Error("NOT_FOUND"); return NextResponse.json(route); } catch (error) { return apiError(error); } }
