"use client";

import { useEffect, useRef } from "react";
import { scheduleMarkup } from "./markup";
import { mountSchedule } from "./schedule-runtime";

const scheduleMarkupWithoutLocalNavigation = scheduleMarkup.replace(/<header class="header">[\s\S]*?<\/header>\n/, "");

export default function ScheduleClient() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!root.current) return;
    return mountSchedule(root.current);
  }, []);

  // The trusted static shell is owned by the schedule runtime after mount.
  return <div className="sf-schedule" ref={root} dangerouslySetInnerHTML={{ __html: scheduleMarkupWithoutLocalNavigation }} />;
}
