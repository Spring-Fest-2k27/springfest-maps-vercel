import { NextResponse } from "next/server";
import { apiError } from "@maps/server/http";
import { listCategories } from "@maps/server/maps-repository";

export async function GET() { try { return NextResponse.json({ items: await listCategories() }); } catch (error) { return apiError(error); } }
