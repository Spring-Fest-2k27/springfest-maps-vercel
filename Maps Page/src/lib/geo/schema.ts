import { z } from "zod";

export const coordinatesSchema = z.tuple([z.number(), z.number()]);

export const venueSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.enum(["academic", "hostel", "auditorium", "sports", "ground", "landmark", "other"]),
  verified: z.boolean(),
  geometry: z.record(z.string(), z.unknown()),
});

export const eventSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  venueId: z.string().min(1),
  category: z.string().min(1),
  startsAt: z.string().datetime({ offset: true }),
  endsAt: z.string().datetime({ offset: true }),
  timezone: z.literal("Asia/Kolkata"),
  status: z.enum(["upcoming", "live", "ended", "cancelled"]),
});

export type Venue = z.infer<typeof venueSchema>;
export type Event = z.infer<typeof eventSchema>;
