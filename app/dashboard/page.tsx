import type { Metadata } from "next";
import DashboardClient from "./DashboardClient";
import "./dashboard.css";

export const metadata: Metadata = { title: "Dashboard · Spring Fest 2027" };

export default function Page() {
  return <DashboardClient />;
}
