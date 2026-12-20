"use client";

import { useEffect, useMemo, useState } from "react";
import { useMapsStore } from "@maps/stores/maps-store";
import { sampleEvents } from "@maps/features/timeline/sample-events";
import { dateKey, dateStart, eventsOnDate, formatDate, formatReadableCursor, formatTime, minutesFromDateStart, statusAt, type TimelineEvent } from "@maps/features/timeline/timeline-utils";

function minutesLabel(minutes: number) {
  const hour = Math.floor(minutes / 60) % 24;
  return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}

export function Timeline() {
  const [officialEvents, setOfficialEvents] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const source = useMapsStore((s) => s.scheduleSource);
  const setSource = useMapsStore((s) => s.setScheduleSource);
  const minutes = useMapsStore((s) => s.timelineMinutes);
  const selectedDate = useMapsStore((s) => s.timelineDate);
  const mode = useMapsStore((s) => s.timelineMode);
  const playing = useMapsStore((s) => s.isTimelinePlaying);
  const speed = useMapsStore((s) => s.playbackSpeed);
  const setMinutes = useMapsStore((s) => s.setTimelineMinutes);
  const setDate = useMapsStore((s) => s.setTimelineDate);
  const setMode = useMapsStore((s) => s.setTimelineMode);
  const setCursor = useMapsStore((s) => s.setTimelineCursor);
  const setEvent = useMapsStore((s) => s.setSelectedEvent);
  const toggle = useMapsStore((s) => s.toggleTimeline);
  const setSpeed = useMapsStore((s) => s.setPlaybackSpeed);
  const categories = useMapsStore((s) => s.activeCategories);
  const events = source === "sample" ? sampleEvents : officialEvents;
  const dates = useMemo(() => [...new Set(events.map((event) => dateKey(event.startsAt)))].sort(), [events]);
  const date = selectedDate && dates.includes(selectedDate) ? selectedDate : dates[0] ?? null;
  const cursor = useMemo(() => date ? new Date(dateStart(date).getTime() + minutes * 60_000) : new Date(), [date, minutes]);

  useEffect(() => {
    if (source !== "official") return;
    let active = true;
    const load = () => {
      setLoading(true);
      fetch("/api/timeline?limit=100").then(async (response) => {
        if (!response.ok) throw new Error(response.status === 503 ? "Connect the maps database to load official events." : "Could not load official events.");
        return response.json();
      }).then((data) => { if (active) { setOfficialEvents(data.items ?? []); setError(null); } })
        .catch((reason: Error) => { if (active) { setOfficialEvents([]); setError(reason.message); } })
        .finally(() => { if (active) setLoading(false); });
    };
    load();
    const stream = "EventSource" in window ? new EventSource("/api/events/stream") : null;
    stream?.addEventListener("event.updated", load);
    const timer = window.setInterval(load, 60_000);
    return () => { active = false; stream?.close(); window.clearInterval(timer); };
  }, [source]);

  useEffect(() => {
    if (!date) return;
    setCursor(cursor.toISOString());
  }, [date, cursor, setCursor]);
  useEffect(() => {
    if (source !== "official" || mode !== "live" || !dates.length) return;
    const update = () => {
      const now = new Date();
      const today = dateKey(now);
      const liveDate = dates.includes(today) ? today : dates[0];
      setDate(liveDate);
      setMinutes(Math.max(0, Math.min(1440, minutesFromDateStart(now, liveDate))));
    };
    update();
    const timer = window.setInterval(update, 30_000);
    return () => window.clearInterval(timer);
  }, [source, mode, dates, setDate, setMinutes]);
  useEffect(() => {
    if (!playing || mode !== "explore" || !date) return;
    const timer = window.setInterval(() => {
      const next = minutes + 5 * speed;
      if (next >= 1440) { setMinutes(1440); toggle(); } else setMinutes(next);
    }, 500);
    return () => window.clearInterval(timer);
  }, [playing, mode, date, minutes, speed, setMinutes, toggle]);

  function changeSource(next: "sample" | "official") {
    setSource(next); setDate(null); setMode(next === "sample" ? "explore" : "live");
    setMinutes(next === "sample" ? 540 : 0); setCursor(null);
  }
  function chooseEvent(event: TimelineEvent) {
    const eventDate = dateKey(event.startsAt);
    setMode("explore"); setDate(eventDate);
    setMinutes(Math.max(0, Math.min(1440, minutesFromDateStart(event.startsAt, eventDate))));
    setEvent(event.id);
  }
  function moveDate(direction: -1 | 1) {
    if (!date) return;
    const next = dates[dates.indexOf(date) + direction];
    if (next) { setDate(next); setMinutes(0); setMode("explore"); }
  }
  const dayEvents = date ? eventsOnDate(events, date).filter((event) => !categories.length || categories.includes(event.category)) : [];
  const visibleEvents = dayEvents.filter((event) => statusAt(event, cursor) !== "COMPLETED");

  return <section className={collapsed ? "timeline collapsed" : "timeline"} aria-label="Event timeline">
    <div className="timeline-head">
      <div><span className="eyebrow">{source === "sample" ? "Sample programme · Asia/Kolkata" : mode === "live" ? "Live now · Asia/Kolkata" : "Official timeline"}</span><strong>{date ? formatDate(date) : "Festival schedule"}</strong></div>
      <div className="timeline-mode-actions">
        <button className={source === "sample" ? "date-selector active" : "date-selector"} onClick={() => source !== "sample" && changeSource("sample")} aria-pressed={source === "sample"}>Sample</button>
        <button className={source === "official" ? "date-selector active" : "date-selector"} onClick={() => source !== "official" && changeSource("official")} aria-pressed={source === "official"}>Official</button>
        <button className="date-selector" onClick={() => { if (source === "sample") { setMode("explore"); setMinutes(540); } else setMode("live"); }}>{source === "sample" ? "Start of day" : "● Live now"}</button>
        <select className="date-selector" aria-label="Choose festival date" value={date ?? ""} onChange={(event) => { setDate(event.target.value); setMode("explore"); setMinutes(0); }}><option value="" disabled>Select date</option>{dates.map((day) => <option key={day} value={day}>{formatDate(day)} · {eventsOnDate(events, day).length} events</option>)}</select>
        <button className="timeline-collapse" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Expand festival schedule" : "Collapse festival schedule"} aria-expanded={!collapsed}>{collapsed ? "⌃" : "⌄"}</button>
      </div>
    </div>
    {source === "sample" && <p className="preview-note">Illustrative schedule · 20 sample events per day, December 21–25, 2026. Times and venue placements are for preview only.</p>}
    {source === "official" && loading ? <div className="timeline-empty">Loading official event schedule…</div> : source === "official" && error ? <div className="timeline-empty"><strong>Official timeline unavailable</strong><span>{error}</span></div> : !dates.length ? <div className="timeline-empty">No published festival events yet.</div> : <>
      <div className="timeline-date-nav"><button onClick={() => moveDate(-1)} disabled={!date || dates.indexOf(date) <= 0}>← Previous day</button><span>{date ? `${eventsOnDate(events, date).length} events on ${formatDate(date)}` : ""}</span><button onClick={() => moveDate(1)} disabled={!date || dates.indexOf(date) >= dates.length - 1}>Next day →</button></div>
      <div className="timeline-track-wrap"><button className="play-button" onClick={() => { setMode("explore"); toggle(); }} aria-label={playing ? "Pause timeline" : "Play timeline"}>{playing ? "Ⅱ" : "▶"}</button><div className="timeline-track"><div className="timeline-progress" style={{ width: `${minutes / 1440 * 100}%` }} /><input aria-label="Timeline time" type="range" min="0" max="1440" step="5" value={minutes} onChange={(event) => { setMode("explore"); setMinutes(Number(event.target.value)); }} />{dayEvents.map((event) => {
        const minute = Math.max(0, Math.min(1440, minutesFromDateStart(event.startsAt, date!)));
        return <button key={event.id} className="timeline-event-dot" style={{ left: `${minute / 1440 * 100}%`, background: statusAt(event, cursor) === "LIVE" ? "#b5263d" : "#c9a45c" }} onClick={() => chooseEvent(event)} aria-label={`Show ${event.title}`} />;
      })}<div className="timeline-now" style={{ left: `${minutes / 1440 * 100}%` }}><span>{minutesLabel(minutes)}</span></div></div></div>
      <div className="timeline-labels"><span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>12 AM</span></div>
      <div className="timeline-list">{visibleEvents.length ? visibleEvents.map((event) => <button key={event.id} onClick={() => chooseEvent(event)}><i className={statusAt(event, cursor) === "LIVE" ? "timeline-live-dot" : "timeline-upcoming-dot"} /><span><strong>{event.title}</strong><small>{formatTime(event.startsAt)}–{formatTime(event.endsAt)} · {event.venueName} · {event.categoryName ?? event.category}</small></span><b>{statusAt(event, cursor)}</b></button>) : <div className="timeline-empty compact">No live or upcoming events at this time.</div>}</div>
      <div className="timeline-footer"><span>Selected: {formatReadableCursor(cursor)}</span><label>Speed <select value={speed} onChange={(event) => setSpeed(Number(event.target.value))}><option value="0.5">0.5×</option><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select></label></div>
    </>}
  </section>;
}
