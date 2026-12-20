"use client";
import { useEffect, useState } from "react";
import { useMapsStore } from "@maps/stores/maps-store";
import { sampleCategories } from "@maps/features/timeline/sample-events";

export function CategoryFilters() {
  const active = useMapsStore((state) => state.activeCategories); const toggle = useMapsStore((state) => state.toggleCategory); const [categories, setCategories] = useState<Array<{ slug: string; name: string }>>([]);
  const source = useMapsStore((s) => s.scheduleSource);
  useEffect(() => { if (source === "sample") { setCategories([...sampleCategories]); return; } let active = true; fetch("/api/categories").then((response) => response.ok ? response.json() : { items: [] }).then((data) => { if (active) setCategories(data.items ?? []); }).catch(() => { if (active) setCategories([]); }); return () => { active = false; }; }, [source]);
  return <div className="filter-row" aria-label="Event categories">{categories.map((category) => <button key={category.slug} className={active.includes(category.slug) ? "filter-chip active" : "filter-chip"} onClick={() => toggle(category.slug)}><span>✦</span>{category.name}</button>)}</div>;
}
