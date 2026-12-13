import { NextResponse } from "next/server";
import { createAdminSession, verifyAdminCredentials } from "@maps/server/admin-auth";
import { z } from "zod";

export async function POST(request: Request) { const body = z.object({ actor: z.string().min(1).max(160), password: z.string().min(1) }).safeParse(await request.json()); if (!body.success || !verifyAdminCredentials(body.data.actor, body.data.password)) return NextResponse.json({ error: "Invalid administrator credentials" }, { status: 401 }); const response = NextResponse.json({ ok: true }); response.cookies.set(createAdminSession(body.data.actor)); return response; }
