export function EventStatusBadge({ status }: { status: "live" | "upcoming" | "ended" }) {
  return <span className={`status-badge ${status}`}><i />{status === "live" ? "Happening now" : status === "upcoming" ? "Upcoming" : "Ended"}</span>;
}
