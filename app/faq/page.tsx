import type { Metadata } from "next";
import FaqClient from "./FaqClient";

export const metadata: Metadata = { title: "FAQ · Spring Fest 2027" };

export default function FaqPage() {
  return <FaqClient />;
}
