import type { CSSProperties } from "react";
import "./sponsors.css";

/** Festivals hang a wall of paper lanterns with a sponsor's name on each. Ours is still going up: the lit ones
 *  spell the news, the unlit ones are waiting. A dot is an unlit lantern. */
const WIDE = [".COMING.", "..SOON.."];
const TALL = ["......", "COMING", ".SOON.", "......"];

function Wall({ rows, className }: { rows: string[]; className: string }) {
  const cells = rows.flatMap((row, r) => [...row].map((letter, c) => ({ letter: letter === "." ? "" : letter, r, c })));
  const order = cells.filter((cell) => cell.letter);
  return (
    <div className={"sw-wall " + className} aria-hidden="true">
      {order.map((cell, i) => (
        <i key={i} className="sw-streak" style={{ "--c": cell.c, "--i": i } as CSSProperties} />
      ))}
      <div className="sw-frame" />
      {cells.map((cell, n) => (
        <div key={n} className={"sw-lantern" + (cell.letter ? " is-lit" : "")}
          style={{ "--c": cell.c, "--r": cell.r, "--i": Math.max(0, order.indexOf(cell)), "--n": (n * 7) % 11 } as CSSProperties}>
          <div className="sw-swing">
            <div className="sw-light">{cell.letter && <b>{cell.letter}</b>}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Page() {
  return (
    <main className="sw">
      <picture>
        <source media="(orientation: portrait)" srcSet="/sponsors/courtyard-tall.webp" />
        <img className="sw-court" src="/sponsors/courtyard.webp" alt="" />
      </picture>
      <h1 className="sw-title">Sponsors, coming soon</h1>
      <Wall rows={WIDE} className="is-wide" />
      <Wall rows={TALL} className="is-tall" />
      <p className="sw-note">Every lantern on this wall will carry a sponsor&rsquo;s name.</p>
    </main>
  );
}
