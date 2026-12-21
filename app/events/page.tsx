import type { Metadata } from "next";
import EventsCarousel from "./EventsCarousel";
import "./events-v4.css";

export const metadata: Metadata = { title: "Events · Spring Fest 2027" };

export default function Page() {
  return <EventsCarousel />;
}
