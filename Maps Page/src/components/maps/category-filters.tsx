"use client";
import { useEffect, useState } from "react";
import { useMapsStore } from "@maps/stores/maps-store";

export function CategoryFilters() {
  const active = useMapsStore((state) => state.activeCategories); const toggle = useMapsStore((state) => state.toggleCategory); const [categories, setCategories] = useState<Array<{ slug: string; name: string }>>([]);
  useEffect(() => { fetch("/api/categories").then((response) => response.ok ? response.json() : { items: [] }).then((data) => setCategories(data.items ?? [])).catch(() => setCategories([])); }, []);
  return <div className="filter-row" aria-label="Event categories">{categories.map((category) => <button key={category.slug} className={active.includes(category.slug) ? "filter-chip active" : "filter-chip"} onClick={() => toggle(category.slug)}><span>✦</span>{category.name}</button>)}</div>;
}
