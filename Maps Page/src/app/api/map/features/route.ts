import { NextResponse } from "next/server";
import { apiError } from "@maps/server/http";
import { getMapFeatures } from "@maps/server/maps-repository";

export async function GET() { try { return NextResponse.json({ type: "FeatureCollection", features: await getMapFeatures() }); } catch (error) { return apiError(error); } }
