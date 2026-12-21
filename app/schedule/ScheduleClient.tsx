"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { sampleEvents } from "@maps/features/timeline/sample-events";
import { scheduleMarkup } from "./markup";
import { mountSchedule } from "./schedule-runtime";

export default function ScheduleClient() {
  const root = useRef<HTMLDivElement>(null);
  const [sampleOpen, setSampleOpen] = useState(false);
  const [day, setDay] = useState(0);
  const sampleDays = [21, 22, 23, 24, 25];
  const dayEvents = sampleEvents.slice(day * 20, (day + 1) * 20);
  useEffect(() => {
    if (!root.current) return;
    return mountSchedule(root.current);
  }, []);

  // The trusted static shell is owned by the schedule runtime after mount.
  return <div className="sf-schedule" ref={root}>
    <div dangerouslySetInnerHTML={{ __html: scheduleMarkup }} />
    <button type="button" className="sample-open" onClick={() => setSampleOpen(true)}>Explore sample events</button>
    {sampleOpen && <aside className="sample-programme" aria-label="Sample event programme">
      <div className="sample-programme-head"><div><span>Illustrative programme · 2026</span><h2>Campus events</h2></div><button type="button" aria-label="Close sample events" onClick={() => setSampleOpen(false)}>×</button></div>
      <p>Preview data from Campus Maps. These are not official event times or announcements.</p>
      <div className="sample-days" role="group" aria-label="Choose sample day">{sampleDays.map((date, index) => <button key={date} type="button" aria-pressed={day === index} onClick={() => setDay(index)}>{date} Dec</button>)}</div>
      <div className="sample-event-list">{dayEvents.map((event) => <Link key={event.id} href={`/maps?sampleEvent=${encodeURIComponent(event.id)}`}><time dateTime={event.startsAt}>{new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(new Date(event.startsAt))}</time><span><strong>{event.title}</strong><small>{event.venueName}</small></span><span aria-hidden="true">↗</span></Link>)}</div>
    </aside>}
  </div>;
}
