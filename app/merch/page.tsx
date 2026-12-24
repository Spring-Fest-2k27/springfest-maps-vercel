import type { Metadata } from "next";
import LivingScene from "../components/scene/LivingScene";
import { LANTERN_FESTIVAL } from "./scene";
import "./merch.css";

export const metadata: Metadata = { title: "Merch · Spring Fest" };

export default function Page() {
  return (
    <main className="merch-soon">
      <LivingScene src="/scenes/lantern-festival.webp" width={1670} height={941} motion={LANTERN_FESTIVAL} focus={0.09} from={1} />
      <h1>Merch<span> coming soon</span></h1>
    </main>
  );
}
