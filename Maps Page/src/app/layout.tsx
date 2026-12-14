import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Spring Fest 2026 | Maps",
  description: "The Spring Fest 2026 campus map foundation.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-IN"><body>{children}</body></html>;
}
