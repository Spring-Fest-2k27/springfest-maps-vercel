import { NextResponse } from "next/server";
import { apiError } from "@maps/server/http";
import { getMapBounds } from "@maps/server/maps-repository";

export async function GET() { try { return NextResponse.json({ bounds: await getMapBounds() }); } catch (error) { return apiError(error); } }
