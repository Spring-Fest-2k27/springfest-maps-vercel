"use client";

import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

export function SfIdBarcode({ sfId }: { sfId?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const value = (sfId || "").trim().replace(/[^\x20-\x7e]/g, "");

  useEffect(() => {
    const el = svgRef.current;
    if (!el || !value) return;

    try {
      el.replaceChildren();
      JsBarcode(el, value, {
        format: "CODE128",
        background: "#fff8ea",
        lineColor: "#140406",
        width: 1.6,
        height: 42,
        margin: 8,
        displayValue: false,
      });
      el.style.width = "100%";
      el.style.height = "auto";
    } catch {
      el.replaceChildren();
    }
  }, [value]);

  if (!value) return null;

  return (
    <div className="sf-barcode" aria-label={`Barcode for ${value}`}>
      <svg ref={svgRef} role="img" aria-label={value} />
      <span className="sf-barcode-text">{value}</span>
    </div>
  );
}
