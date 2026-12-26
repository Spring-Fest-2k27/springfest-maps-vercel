import { PerVisitor } from "../home-shell-context";
import DashboardClient from "./DashboardClient";
import "./dashboard.css";

export default function Page() {
  return <PerVisitor><DashboardClient /></PerVisitor>;
}
