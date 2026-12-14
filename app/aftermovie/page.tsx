import type { Metadata } from "next";
import AftermovieClient from "./AftermovieClient";
import "./aftermovie.css";

export const metadata: Metadata = { title: "Aftermovie | Spring Fest 2027" };
export default function AftermoviePage() { return <AftermovieClient />; }
