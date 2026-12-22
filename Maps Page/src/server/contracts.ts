import { z } from "zod";

export const uuidSchema = z.string().uuid();
export const paginationSchema = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(25) });
export const eventQuerySchema = paginationSchema.extend({ category: z.string().optional(), venueId: uuidSchema.optional(), q: z.string().trim().max(120).optional(), from: z.string().datetime({ offset: true }).optional(), to: z.string().datetime({ offset: true }).optional() });
export const routeRequestSchema = z.object({ origin: z.tuple([z.number(), z.number()]), originVenueId: uuidSchema.optional(), originFeatureId: z.string().max(120).optional(), destinationVenueId: uuidSchema, accessibleOnly: z.boolean().default(false) });
export const savedEventRequestSchema = z.object({ eventId: uuidSchema });
const adminEventFields = z.object({ title: z.string().trim().min(1).max(240), description: z.string().max(10000).default(""), categoryId: uuidSchema, startsAt: z.string().datetime({ offset: true }), endsAt: z.string().datetime({ offset: true }), venueId: uuidSchema, status: z.enum(["upcoming", "live", "completed", "cancelled", "rescheduled"]).default("upcoming"), posterUrl: z.string().url().nullable().optional(), registrationUrl: z.string().url().nullable().optional(), organiserName: z.string().max(240).nullable().optional(), organiserContact: z.string().max(240).nullable().optional(), publicationStatus: z.enum(["draft", "published", "archived"]).default("draft") });
export const adminEventSchema = adminEventFields.refine((value) => new Date(value.endsAt) > new Date(value.startsAt), { message: "End time must be after start time", path: ["endsAt"] });
export const adminEventPatchSchema = adminEventFields.partial().superRefine((value, context) => { if (value.startsAt && value.endsAt && new Date(value.endsAt) <= new Date(value.startsAt)) context.addIssue({ code: "custom", message: "End time must be after start time", path: ["endsAt"] }); });
const campusCorner = z.tuple([z.number().min(87.24).max(87.38), z.number().min(22.24).max(22.39)]);
export const adminVenueSchema = z.object({ name: z.string().trim().min(1).max(240), category: z.enum(["academic", "hostel", "auditorium", "sports", "ground", "landmark", "other"]), description: z.string().max(10000).default(""), corners: z.tuple([campusCorner, campusCorner, campusCorner, campusCorner]), parentOsmId: z.string().regex(/^way\/\d+$/).nullable().optional(), alternativeNames: z.array(z.string().trim().max(120)).default([]), verificationStatus: z.enum(["unverified", "pending_review", "verified", "rejected"]).default("pending_review") }).superRefine((value, context) => { const [a,b,c,d] = value.corners; const cross = (p: number[], q: number[], r: number[]) => (q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]); const turns = [cross(a,b,c),cross(b,c,d),cross(c,d,a),cross(d,a,b)]; if (turns.some((n) => Math.abs(n) < 1e-9) || turns.some((n) => Math.sign(n) !== Math.sign(turns[0]))) context.addIssue({ code: "custom", path: ["corners"], message: "Choose four separate corners around the venue in order, without crossing lines." }); });
export const venueReviewSchema = z.object({ scope: z.enum(["parent", "area"]), decision: z.enum(["accepted", "rejected"]) });
export const adminCategorySchema = z.object({ slug: z.string().regex(/^[a-z0-9-]+$/), name: z.string().trim().min(1).max(120), sortOrder: z.number().int().min(0).max(999).default(0) });

export function parseSearchParams<T>(searchParams: URLSearchParams, schema: z.ZodType<T>): T {
  const raw = Object.fromEntries(searchParams.entries());
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new Error(`VALIDATION_ERROR:${parsed.error.issues.map((issue) => issue.message).join(", ")}`);
  return parsed.data;
}
