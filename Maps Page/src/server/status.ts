export type BackendEventStatus = "UPCOMING" | "LIVE" | "COMPLETED" | "CANCELLED" | "RESCHEDULED";

export type StatusInput = { startsAt: string; endsAt: string; status: "upcoming" | "live" | "ended" | "completed" | "cancelled" | "rescheduled"; publicationStatus?: "draft" | "published" | "archived"; cancelledAt?: string | null };

export function calculateEventStatus(event: StatusInput, now = new Date()): BackendEventStatus {
  if (event.status === "cancelled" || event.cancelledAt) return "CANCELLED";
  if (event.status === "rescheduled") return "RESCHEDULED";
  if (event.publicationStatus && event.publicationStatus !== "published") return "UPCOMING";
  const startsAt = new Date(event.startsAt);
  const endsAt = new Date(event.endsAt);
  if (Number.isNaN(startsAt.valueOf()) || Number.isNaN(endsAt.valueOf()) || endsAt <= startsAt) throw new Error("INVALID_EVENT_WINDOW");
  if (now < startsAt) return "UPCOMING";
  if (now >= endsAt) return "COMPLETED";
  return "LIVE";
}

export function displayInKolkata(value: string | Date) {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(value));
}
