import type { Metadata } from "next";
import GalleryApp from "./GalleryApp";
import "./source.css";

export const metadata: Metadata = { title: "Gallery · Spring Fest" };

export default function Page() { return <GalleryApp />; }
