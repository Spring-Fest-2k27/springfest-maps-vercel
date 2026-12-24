import type { Metadata } from "next";
import AccommodationClient from "./AccommodationClient";
import "./accommodation.css";
import "./stay.css";

export const metadata: Metadata = { title: "Accommodation · Spring Fest" };

export default function Page() {
  return <AccommodationClient />;
}
