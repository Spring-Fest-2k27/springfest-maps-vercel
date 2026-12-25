"use client";

import { useState } from "react";
import { sampleEvents } from "@maps/features/timeline/sample-events";
import LiquidCard from "../components/scene/LiquidCard";
import LivingScene from "../components/scene/LivingScene";
import { CAVE_FALL, CAVE_FALL_TALL } from "./scene";

const dates = ["Thursday", "Friday", "Saturday", "Sunday"];
const clock = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata",
});

export default function ScheduleClient() {
  const [day, setDay] = useState<number | null>(0); // opens on the first day
  // Only the four poster dates are selectable.
  const dayEvents = day === null ? [] : sampleEvents.slice(day * 20, (day + 1) * 20);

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
            <h2>{dates[day]} {21 + day} January</h2>
            <button type="button" aria-label="Close events" onClick={(e) => close(e.currentTarget.closest<HTMLElement>(".sf-schedule"))}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
            </button>
          </header>
          <svg className="sch-wave" viewBox="0 0 600 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12C50 0 100 0 150 12S250 24 300 12 400 0 450 12 550 24 600 12" /></svg>
          <div className="schedule-list" tabIndex={0} role="region" aria-label="Event list">
            {dayEvents.map((event, i) => {
              const [time, period] = clock.format(new Date(event.startsAt)).split(/\s+/);
              return (
                <article key={event.id} style={{ "--i": Math.min(i, 9) } as React.CSSProperties}>
                  <time dateTime={event.startsAt}>{time} {period}</time>
                  <span>{event.title}<small>{event.venueName}</small></span>
                </article>
              );
            })}
          </div>
        </aside>
      )}
    </div>
  );
}
