import { NextResponse } from "next/server";
import { routeRequestSchema } from "@maps/server/contracts";
import { apiError } from "@maps/server/http";
import { findRoute } from "@maps/server/maps-repository";

export async function POST(request: Request) { try { const body = routeRequestSchema.parse(await request.json()); return NextResponse.json(await findRoute(body)); } catch (error) { return apiError(error); } }
