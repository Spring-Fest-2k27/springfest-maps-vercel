import { NextResponse } from "next/server";
import { adminCategorySchema } from "@maps/server/contracts";
import { getAdminActor } from "@maps/server/admin-auth";
import { apiError } from "@maps/server/http";
import { query } from "@maps/server/db";
export async function GET() { try { if (!await getAdminActor()) return NextResponse.json({ error: "Administrator authentication required" }, { status:401 }); return NextResponse.json({ items:(await query("SELECT id,slug,name,sort_order AS \"sortOrder\" FROM event_categories WHERE is_active=true ORDER BY sort_order,name")).rows }); } catch(error) { return apiError(error); } }
export async function POST(request: Request) { try { const actor=await getAdminActor(); if(!actor) return NextResponse.json({error:"Administrator authentication required"},{status:401}); const body=adminCategorySchema.parse(await request.json()); const result=await query<{id:string}>("INSERT INTO event_categories(slug,name,sort_order) VALUES($1,$2,$3) RETURNING id",[body.slug,body.name,body.sortOrder]); await query("INSERT INTO admin_audit_log(actor,action,entity_type,entity_id,new_value) VALUES($1,'created','category',$2,$3)",[actor,result.rows[0].id,JSON.stringify(body)]); return NextResponse.json({id:result.rows[0].id},{status:201}); } catch(error) { return apiError(error); } }
