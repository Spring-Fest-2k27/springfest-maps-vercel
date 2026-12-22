"use client";

import { useState } from "react";
import Link from "next/link";
import { sampleEvents } from "@maps/features/timeline/sample-events";

const dates = ["Thursday", "Friday", "Saturday", "Sunday"];
const clock = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata",
});

export default function ScheduleClient() {
  const [day, setDay] = useState<number | null>(null);
  // Maps owns the full five-day sample programme. Only the four poster dates are selectable.
  const dayEvents = day === null ? [] : sampleEvents.slice(day * 20, (day + 1) * 20);

  return (
    <div className="sf-schedule" onKeyDown={(e) => {
      if (e.key === "Escape" && day !== null) {
        e.currentTarget.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')?.focus();
        setDay(null);
      }
    }}>
      <div className="schedule-scene">
        <h1><img src="/schedule/heading.webp" alt="Schedule" /></h1>
        <section aria-label="Festival dates">
          {dates.map((weekday, index) => (
            <button
              key={weekday}
              type="button"
              aria-label={`${weekday} ${21 + index} January 2027, Day 0${index}`}
              aria-pressed={day === index}
              aria-expanded={day === index}
              onClick={() => setDay(current => current === index ? null : index)}
              onKeyDown={(e) => {
                const forward = e.key === "ArrowDown" || e.key === "ArrowRight";
                if (!forward && e.key !== "ArrowUp" && e.key !== "ArrowLeft") return;
                e.preventDefault();
                const next = (index + (forward ? 1 : -1) + dates.length) % dates.length;
                e.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
                setDay(next);
              }}
            >
              <img src={`/schedule/day-${index + 1}.webp`} alt="" />
            </button>
          ))}
        </section>
      </div>
      {day !== null && (
        <aside key={day} aria-label={`Events for ${21 + day} January`}>
          <div className="schedule-list">
            {dayEvents.map(event => {
              const [time, period] = clock.format(new Date(event.startsAt)).split(/\s+/);
              return (
                <Link key={event.id} href={`/maps?sampleEvent=${encodeURIComponent(event.id)}`}>
                  <time dateTime={event.startsAt}>{time} <b>{period}</b></time>
                  <span>{event.title}<small>{event.venueName}</small></span>
                  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 14L14 2M3 2H14V13" /></svg>
                </Link>
              );
            })}
          </div>
        </aside>
      )}
    </div>
  );
}
