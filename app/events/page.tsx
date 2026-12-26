import { PerVisitor } from "../home-shell-context";
import EventsCarousel from "./EventsCarousel";
import "./theme.css";

export default function Page() {
  return <PerVisitor><EventsCarousel /></PerVisitor>;
}
