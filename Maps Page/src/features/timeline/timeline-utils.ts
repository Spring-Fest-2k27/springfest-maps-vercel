export type TimelineStatus = "UPCOMING" | "LIVE" | "COMPLETED" | "CANCELLED" | "RESCHEDULED";

export type TimelineEvent = {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  venueId: string;
  venueName: string;
  category: string;
  categoryName?: string;
  status: TimelineStatus;
  publicationStatus?: string;
  posterUrl?: string | null;
  representativePoint?: { type: "Point"; coordinates: [number, number] } | null;
};

const kolkataParts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export function partsInKolkata(value: string | Date) { return Object.fromEntries(kolkataParts.formatToParts(new Date(value)).filter((part) => part.type !== "literal").map((part) => [part.type, part.value])); }
export function dateKey(value: string | Date) { const parts = partsInKolkata(value); return `${parts.year}-${parts.month}-${parts.day}`; }
export function dateStart(date: string) { return new Date(`${date}T00:00:00+05:30`); }
export function dateEnd(date: string) { return new Date(dateStart(date).getTime() + 24 * 60 * 60 * 1000); }
export function minutesFromDateStart(value: string | Date, date: string) { return Math.round((new Date(value).getTime() - dateStart(date).getTime()) / 60000); }
export function eventsOnDate(events: TimelineEvent[], date: string) { const start = dateStart(date).getTime(); const end = dateEnd(date).getTime(); return events.filter((event) => new Date(event.endsAt).getTime() > start && new Date(event.startsAt).getTime() < end).sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()); }
export function statusAt(event: TimelineEvent, cursor: Date): TimelineStatus { if (event.status === "CANCELLED") return "CANCELLED"; if (event.status === "RESCHEDULED") return "RESCHEDULED"; if (new Date(cursor) < new Date(event.startsAt)) return "UPCOMING"; if (new Date(cursor) >= new Date(event.endsAt)) return "COMPLETED"; return "LIVE"; }
export function matchesStatusFilter(event: TimelineEvent, cursor: Date, statuses: string[]) {
  const status = statusAt(event, cursor);
  const startsIn = new Date(event.startsAt).getTime() - cursor.getTime();
  return statuses.length
    ? statuses.includes(status.toLowerCase()) || (statuses.includes("starting-soon") && status === "UPCOMING" && startsIn <= 30 * 60_000)
    : status !== "COMPLETED";
}
export function formatTime(value: string | Date) { return new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(new Date(value)); }
export function formatDate(date: string) { return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "2-digit", month: "short", timeZone: "Asia/Kolkata" }).format(dateStart(date)); }
export function formatReadableCursor(value: Date) { return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "2-digit", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(value); }
