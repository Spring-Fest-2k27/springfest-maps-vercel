import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { PerVisitor } from "../home-shell-context";
import AccommodationClient from "./AccommodationClient";
import LockForm from "./LockForm";
import { COOKIE, passIsValid } from "./lock";
import "../accommodation/accommodation.css";
import "../accommodation/stay.css";
import "./test-page.css";

/** Accommodation with payments switched on, for testing. Not linked anywhere and locked with a password. */
export const metadata: Metadata = { title: "Private page", robots: { index: false, follow: false } };

async function Gate() {
  const open = passIsValid((await cookies()).get(COOKIE)?.value);
  return open ? <PerVisitor><AccommodationClient /></PerVisitor> : <LockForm />;
}

export default function Page() {
  return <div className="apt-page"><Suspense fallback={null}><Gate /></Suspense></div>;
}
