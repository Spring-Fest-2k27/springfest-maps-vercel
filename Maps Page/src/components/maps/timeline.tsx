"use client";

import { useEffect, useMemo, useState } from "react";
import { useMapsStore } from "@maps/stores/maps-store";
import { dateKey, dateStart, eventsOnDate, formatDate, formatReadableCursor, formatTime, minutesFromDateStart, statusAt, type TimelineEvent } from "@maps/features/timeline/timeline-utils";

function minutesLabel(minutes: number) { const hour = Math.floor(minutes / 60) % 24; const minute = minutes % 60; const suffix = hour >= 12 ? "PM" : "AM"; const displayHour = hour % 12 || 12; return `${displayHour}:${String(minute).padStart(2, "0")} ${suffix}`; }

export function Timeline() {
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const minutes = useMapsStore((state) => state.timelineMinutes);
  const mode = useMapsStore((state) => state.timelineMode);
  const playing = useMapsStore((state) => state.isTimelinePlaying);
  const speed = useMapsStore((state) => state.playbackSpeed);
  const setMinutes = useMapsStore((state) => state.setTimelineMinutes);
  const setDate = useMapsStore((state) => state.setTimelineDate);
  const setMode = useMapsStore((state) => state.setTimelineMode);
  const setCursor = useMapsStore((state) => state.setTimelineCursor);
  const setEvent = useMapsStore((state) => state.setSelectedEvent);
  const toggle = useMapsStore((state) => state.toggleTimeline);
  const setSpeed = useMapsStore((state) => state.setPlaybackSpeed);

  useEffect(() => { let active = true; const loadEvents = () => fetch("/api/timeline?limit=100").then(async (response) => { if (!response.ok) throw new Error(response.status === 503 ? "Connect the maps database to load official events." : "Could not load events."); return response.json(); }).then((data) => { if (!active) return; setEvents(data.items ?? []); setError(null); }).catch((reason: Error) => { if (active) setError(reason.message); }).finally(() => { if (active) setLoading(false); }); loadEvents(); const source = typeof window !== "undefined" && "EventSource" in window ? new EventSource("/api/events/stream") : null; source?.addEventListener("event.updated", loadEvents); const fallback = window.setInterval(loadEvents, 60_000); return () => { active = false; source?.close(); window.clearInterval(fallback); }; }, []);

  const dates = useMemo(() => [...new Set(events.map((event) => dateKey(event.startsAt)).concat(events.flatMap((event) => dateKey(event.endsAt) !== dateKey(event.startsAt) ? [dateKey(event.endsAt)] : [])))].sort(), [events]);
  // The selected date is initialized after the backend response arrives.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (!selectedDate && dates[0]) { setSelectedDate(dates[0]); setDate(dates[0]); } }, [dates, selectedDate, setDate]);
  // Live mode mirrors the current clock into the shared timeline state.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (mode !== "live" || !dates.length) return; const today = dateKey(new Date()); const liveDate = dates.includes(today) ? today : dates[0]; setSelectedDate(liveDate); setDate(liveDate); const now = new Date(); const liveMinutes = Math.max(0, Math.min(1440, minutesFromDateStart(now, liveDate))); setMinutes(liveMinutes); setCursor(now.toISOString()); }, [mode, dates, setDate, setMinutes, setCursor]);
  useEffect(() => { if (mode !== "live" || !selectedDate) return; const update = () => { const now = new Date(); setMinutes(Math.max(0, Math.min(1440, minutesFromDateStart(now, selectedDate)))); setCursor(now.toISOString()); }; const timer = window.setInterval(update, 30_000); return () => window.clearInterval(timer); }, [mode, selectedDate, setMinutes, setCursor]);

  const dayEvents = selectedDate ? eventsOnDate(events, selectedDate) : [];
  const cursor = useMemo(() => selectedDate ? new Date(dateStart(selectedDate).getTime() + minutes * 60000) : new Date(), [selectedDate, minutes]);
  const visibleEvents = dayEvents.filter((event) => statusAt(event, cursor) !== "COMPLETED");
  const timelineEnd = 1440;

  useEffect(() => { if (selectedDate) setCursor(cursor.toISOString()); }, [selectedDate, minutes, cursor, setCursor]);
  useEffect(() => { if (!playing || mode !== "explore" || !selectedDate) return; const timer = window.setInterval(() => { const next = minutes + 5 * speed; if (next >= timelineEnd) { setMinutes(timelineEnd); toggle(); } else setMinutes(next); }, 500); return () => window.clearInterval(timer); }, [playing, mode, selectedDate, minutes, speed, setMinutes, toggle]);

  function chooseEvent(event: TimelineEvent) { if (!selectedDate) return; setMode("explore"); setSelectedDate(dateKey(event.startsAt)); setDate(dateKey(event.startsAt)); setMinutes(Math.max(0, Math.min(1440, minutesFromDateStart(event.startsAt, dateKey(event.startsAt))))); setEvent(event.id); }
  function moveDate(direction: -1 | 1) { if (!selectedDate) return; const index = dates.indexOf(selectedDate); const next = dates[index + direction]; if (next) { setSelectedDate(next); setDate(next); setMinutes(0); setMode("explore"); } }
  function goLive() { setMode("live"); setMinutes(minutesFromDateStart(new Date(), selectedDate ?? dateKey(new Date()))); }

  return <section className={collapsed ? "timeline collapsed" : "timeline"} aria-label="Event timeline">
    <div className="timeline-head"><div><span className="eyebrow">{mode === "live" ? "Live now · Asia/Kolkata" : "Explore timeline"}</span><strong>{selectedDate ? formatDate(selectedDate) : "Festival schedule"}</strong></div><div className="timeline-mode-actions"><button className={mode === "live" ? "date-selector active" : "date-selector"} onClick={goLive}>● Live now</button><select className="date-selector" aria-label="Choose festival date" value={selectedDate ?? ""} onChange={(event) => { setSelectedDate(event.target.value); setDate(event.target.value); setMode("explore"); setMinutes(0); }}><option value="" disabled>Select date</option>{dates.map((date) => <option key={date} value={date}>{formatDate(date)} · {eventsOnDate(events, date).length} events</option>)}</select><button className="timeline-collapse" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Expand festival schedule" : "Collapse festival schedule"} aria-expanded={!collapsed}>{collapsed ? "⌃" : "⌄"}</button></div></div>
    {loading ? <div className="timeline-empty">Loading official event schedule…</div> : error ? <div className="timeline-empty"><strong>Timeline unavailable</strong><span>{error}</span></div> : !dates.length ? <div className="timeline-empty"><strong>No published festival events yet</strong><span>Dates will appear automatically when the backend event dataset is published.</span></div> : <>
      <div className="timeline-date-nav"><button onClick={() => moveDate(-1)} disabled={!selectedDate || dates.indexOf(selectedDate) <= 0}>← Previous day</button><span>{selectedDate ? `${eventsOnDate(events, selectedDate).length} events on ${formatDate(selectedDate)}` : ""}</span><button onClick={() => moveDate(1)} disabled={!selectedDate || dates.indexOf(selectedDate) >= dates.length - 1}>Next day →</button></div>
      <div className="timeline-track-wrap"><button className="play-button" onClick={() => { setMode("explore"); toggle(); }} aria-label={playing ? "Pause timeline" : "Play timeline"}>{playing ? "Ⅱ" : "▶"}</button><div className="timeline-track"><div className="timeline-progress" style={{ width: `${(minutes / timelineEnd) * 100}%` }} /><input aria-label="Timeline time" type="range" min="0" max={timelineEnd} step="5" value={minutes} onChange={(event) => { setMode("explore"); setMinutes(Number(event.target.value)); }} />{dayEvents.map((event) => { const eventMinute = Math.max(0, Math.min(timelineEnd, minutesFromDateStart(event.startsAt, selectedDate!))); return <button key={event.id} className="timeline-event-dot" style={{ left: `${(eventMinute / timelineEnd) * 100}%`, background: statusAt(event, cursor) === "LIVE" ? "#b5263d" : "#c9a45c" }} onClick={() => chooseEvent(event)} aria-label={`Show ${event.title}`} />; })}<div className="timeline-now" style={{ left: `${(minutes / timelineEnd) * 100}%` }}><span>{minutesLabel(minutes)}</span></div></div></div>
      <div className="timeline-labels"><span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>12 AM</span></div>
      <div className="timeline-list">{visibleEvents.length ? visibleEvents.map((event) => <button key={event.id} onClick={() => chooseEvent(event)}><i className={statusAt(event, cursor) === "LIVE" ? "timeline-live-dot" : "timeline-upcoming-dot"} /><span><strong>{event.title}</strong><small>{formatTime(event.startsAt)}–{formatTime(event.endsAt)} · {event.venueName} · {event.categoryName ?? event.category}</small></span><b>{statusAt(event, cursor)}</b></button>) : <div className="timeline-empty compact">No live or upcoming events at this time.</div>}</div>
      <div className="timeline-footer"><span>Selected: {formatReadableCursor(cursor)}</span><label>Speed <select value={speed} onChange={(event) => setSpeed(Number(event.target.value))}><option value="0.5">0.5×</option><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select></label></div>
    </>}
  </section>;
}
