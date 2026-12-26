import { PerVisitor } from "../home-shell-context";
import AccommodationClient from "./AccommodationClient";
import "./accommodation.css";
import "./stay.css";

export default function Page() {
  return <PerVisitor><AccommodationClient /></PerVisitor>;
}
