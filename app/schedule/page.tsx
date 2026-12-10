import type { Metadata } from "next";
import ScheduleClient from "./ScheduleClient";
import "./schedule.css";

export const metadata: Metadata = { title: "Schedule · Spring Fest 2027" };

export default function Page() {
  return <ScheduleClient />;
}
