"use client";

import { useState } from "react";
import { Select } from "../components/Sheet";
import LiquidCard from "../components/scene/LiquidCard";
import LivingScene from "../components/scene/LivingScene";
import { programme } from "./programme";
import { CAVE_FALL, CAVE_FALL_TALL } from "./scene";

const dates = ["Thursday", "Friday", "Saturday", "Sunday"];
const festival = programme.flatMap((slots, day) => slots.map(([time, title, type, venue]) => ({ day, time, title, type, venue })));
const pick = (all: string, values: string[]) => [
  { value: "", label: all },
  ...[...new Set(values)].sort((a, b) => a.localeCompare(b, "en", { numeric: true })).map((v) => ({ value: v, label: v })),
];
const TYPES = pick("All events", festival.map((e) => e.type));
const VENUES = pick("All venues", festival.map((e) => e.venue));
/** "14:30" to "2:30 pm" */
const clock = (time: string) => {
  const [h, m] = time.split(":");
  return `${Number(h) % 12 || 12}:${m} ${Number(h) < 12 ? "am" : "pm"}`;
};

export default function ScheduleClient() {
  const [day, setDay] = useState<number | null>(0); // opens on the first day
  // The filters stay on when another day is opened.
  const [type, setType] = useState("");
  const [venue, setVenue] = useState("");
  const matches = festival.filter((e) => (!type || e.type === type) && (!venue || e.venue === venue));
  // Only the four poster dates are selectable.
  const dayEvents = matches.filter((e) => e.day === day);
  const otherDays = [...new Set(matches.map((e) => e.day))];

  const close = (root: HTMLElement | null) => {
    root?.querySelector<HTMLButtonElement>('.sch-days button[aria-pressed="true"]')?.focus();
    setDay(null);
  };

  return (
    <div className="sf-schedule" onKeyDown={(e) => {
      if (e.key === "Escape" && day !== null) close(e.currentTarget);
    }}>
      <LivingScene
        src="/scenes/cave-fall.webp" width={1670} height={942} motion={CAVE_FALL} focus={0.5} from={0.15}
        tall={{ src: "/scenes/cave-fall-tall.webp", width: 941, height: 1672, motion: CAVE_FALL_TALL, focus: 0.35, from: 1 }}
      />

      <div className="sch-days">
        <h1>Schedule</h1>
        <section aria-label="Festival dates">
          {dates.map((weekday, index) => (
            <LiquidCard
              key={weekday}
              tone="water"
              index={index}
              icon={null}
              label={`${21 + index} Jan`}
              hint={<><span>{weekday.slice(0, 3)}</span> <span>Day 0{index}</span></>}
              aria-label={`${weekday} ${21 + index} January 2027, Day 0${index}`}
              aria-pressed={day === index}
              onClick={() => setDay(current => current === index ? null : index)}
              onKeyDown={(e) => {
                const forward = e.key === "ArrowDown" || e.key === "ArrowRight";
                if (!forward && e.key !== "ArrowUp" && e.key !== "ArrowLeft") return;
                e.preventDefault();
                const next = (index + (forward ? 1 : -1) + dates.length) % dates.length;
                e.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
                setDay(next);
              }}
            />
          ))}
        </section>
      </div>

      {day !== null && (
        <aside key={day} className="sch-panel" aria-label={`Events for ${21 + day} January`}>
          <header>
            <div>
              <h2>{dates[day]} {21 + day} January</h2>
              <p>Tentative: times and venues may change</p>
            </div>
            <button type="button" aria-label="Close events" onClick={(e) => close(e.currentTarget.closest<HTMLElement>(".sf-schedule"))}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
            </button>
          </header>
          <svg className="sch-wave" viewBox="0 0 600 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12C50 0 100 0 150 12S250 24 300 12 400 0 450 12 550 24 600 12" /></svg>
          <div className="sch-filters" role="group" aria-label="Filter events">
            <Select label="Event type" title="Event type" placeholder="All events" options={TYPES} value={type} onChange={setType} />
            <Select label="Venue" title="Venue" placeholder="All venues" options={VENUES} value={venue} onChange={setVenue} />
          </div>
          <p className="sch-count" role="status">
            {(type || venue) && dayEvents.length > 0 ? `${dayEvents.length} ${dayEvents.length === 1 ? "event" : "events"}` : ""}
          </p>
          <div key={type + venue} className="schedule-list" tabIndex={0} role="region" aria-label="Event list">
            {dayEvents.length === 0 && (
              <div className="sch-none">
                <p>{otherDays.length ? `Nothing matches on ${21 + day} January. Try ${otherDays.map((d) => 21 + d).join(", ")} January.` : "No events match these filters."}</p>
                <button type="button" onClick={() => { setType(""); setVenue(""); }}>Clear filters</button>
              </div>
            )}
            {dayEvents.map((event, i) => (
              <article key={event.time + event.title + event.venue} style={{ "--i": Math.min(i, 9) } as React.CSSProperties}>
                <time dateTime={`2027-01-${21 + day}T${event.time}+05:30`}>{clock(event.time)}</time>
                <span>{event.title}<small>{event.venue}</small></span>
              </article>
            ))}
          </div>
        </aside>
      )}
    </div>
  );
}
