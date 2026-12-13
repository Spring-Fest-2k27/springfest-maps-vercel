"use client";
import { useMapsStore } from "@maps/stores/maps-store";

const statuses = [{ id: "live", label: "Happening now" }, { id: "starting-soon", label: "Starting soon" }, { id: "upcoming", label: "Upcoming" }, { id: "completed", label: "Completed" }, { id: "cancelled", label: "Cancelled" }];
export function StatusFilters() { const active = useMapsStore((state) => state.statusFilters); const toggle = useMapsStore((state) => state.toggleStatus); return <div className="status-filter-row" aria-label="Event status filters">{statuses.map((status) => <button key={status.id} className={active.includes(status.id) ? "filter-chip active" : "filter-chip"} onClick={() => toggle(status.id)}>{status.label}</button>)}</div>; }
