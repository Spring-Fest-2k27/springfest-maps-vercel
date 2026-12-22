"use client";

import { useEffect, useRef } from "react";
import { accommodationMarkup } from "./markup";
import { mountAccommodation } from "./accommodation-runtime";

export default function AccommodationClient() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!root.current) return;
    return mountAccommodation(root.current);
  }, []);

  // The trusted static shell is owned by the accommodation runtime after mount.
  return <div className="sf-accommodation" ref={root} dangerouslySetInnerHTML={{ __html: accommodationMarkup }} />;
}
