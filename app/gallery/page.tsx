import type { Metadata } from "next";
import GalleryClient from "./GalleryClient";
import "./gallery.css";

export const metadata: Metadata = { title: "Gallery · Spring Fest" };

export default function Page() { return <GalleryClient />; }
