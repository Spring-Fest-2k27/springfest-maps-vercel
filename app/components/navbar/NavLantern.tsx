"use client";
import { useEffect, useRef } from "react";
import { LoopImage } from "../LoopImage";

/** Where the cord runs inside its own drawing, and how far the lantern's weight pulls it down. */
const CORD_Y = 5;
const DIP = 4;

function cord(width: number, x: number, dip: number) {
  if (!dip) return `M0 ${CORD_Y}H${width}`;
  const left = Math.min(34, x * 0.4);
  const right = Math.min(34, (width - x) * 0.4);
  const y = (CORD_Y + dip).toFixed(2);
  const at = x.toFixed(1);
  return `M0 ${CORD_Y}C${(x * 0.5).toFixed(1)} ${CORD_Y} ${(x - left).toFixed(1)} ${y} ${at} ${y}C${(x + right).toFixed(1)} ${y} ${((x + width) / 2).toFixed(1)} ${CORD_Y} ${width} ${CORD_Y}`;
}

/** The curled cloud each end of the cord is tied to, drawn twice: ink first, gold on top. */
function Cloud({ side }: { side: "left" | "right" }) {
  const lines = (
    <>
      <path d="M58 25H28C17 25 13 17 18 11.500C23 6 32 9 31 15.500C30.3 20 24 20 24 16" />
      <path d="M30 11C33 4 43 4.5 43.5 11.500C43.8 16.5 37.5 17.5 37 13.5" />
      <path d="M30 25H11C3 25 2 16.5 8 15.500C12.5 15 13.5 20 10 20.5" />
    </>
  );
  return (
    <svg className={`nav-cloud ${side}`} viewBox="0 0 60 32" width="60" height="32" aria-hidden="true">
      <g className="ink">{lines}</g>
      <g className="gold">{lines}</g>
    </svg>
  );
}

/**
 * The gold cord under the links and the lantern that hangs from it. When `target` changes the lantern slides
 * along the cord on a spring, trails behind its own movement and swings until it settles, and the cord dips
 * under it. Nothing runs while it is at rest.
 */
export function NavLantern({ target }: { target: string | null }) {
  const rope = useRef<SVGSVGElement>(null);
  const box = useRef<HTMLDivElement>(null);
  /** Where each name's middle is, and the cord's length. Read only when the row itself changes size: reading them
   *  while the lantern moves would make the browser lay out the page that is just being built, on every frame. */
  const row = useRef({ width: 0, middles: new Map<string, number>() });
  const redraw = useRef<() => void>(() => {});
  const body = useRef({ x: 0, v: 0, angle: 0, spin: 0, dip: 0, pull: 0, shown: false });

  useEffect(() => {
    const nav = box.current?.parentElement;
    if (!nav) return;
    const names = [...nav.querySelectorAll<HTMLElement>("[data-hang]")];
    // late fonts and window changes move the names; this runs right after the browser's own layout, so it costs nothing
    const watch = new ResizeObserver(() => {
      const drawn = !!box.current?.offsetParent; // not on phones
      row.current = { width: drawn ? nav.clientWidth : 0, middles: new Map(names.map((n) => [n.dataset.hang!, n.offsetLeft + n.offsetWidth / 2])) };
      redraw.current();
    });
    watch.observe(nav);
    names.forEach((n) => watch.observe(n));
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const s = body.current;
    const paths = rope.current?.querySelectorAll("path") ?? [];
    const centre = () => (target === null ? s.x : row.current.middles.get(target) ?? s.x);
    const draw = () => {
      el.style.transform = `translate(${s.x.toFixed(2)}px,${s.dip.toFixed(2)}px) rotate(${s.angle.toFixed(4)}rad)`;
      const d = cord(row.current.width, s.x, s.dip);
      paths.forEach((p) => p.setAttribute("d", d));
    };
    const still = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
    const weight = target === null ? 0 : DIP;
    const begin = () => {
      el.toggleAttribute("data-shown", target !== null);
      if (target !== null && (!s.shown || still)) Object.assign(s, { x: centre(), v: 0, angle: 0, spin: still ? 0 : 1.6 });
      if (still) Object.assign(s, { dip: weight, pull: 0 });
      s.shown = target !== null;
      draw();
      if (!still) frame = requestAnimationFrame(step);
    };

    let frame = 0;
    let last = 0;
    const step = (now: number) => {
      let left = Math.min((now - (last || now - 16)) / 1000, 0.05);
      last = now;
      const to = centre();
      for (; left > 0; left -= 1 / 240) {
        const dt = Math.min(left, 1 / 240);
        s.v += (75 * (to - s.x) - 15.5 * s.v) * dt;
        s.x += s.v * dt;
        const lean = Math.max(-0.5, Math.min(0.5, s.v * 0.0008));
        s.spin += (130 * (lean - s.angle) - 4.2 * s.spin) * dt;
        s.angle += s.spin * dt;
        s.pull += (260 * (weight + Math.min(4, Math.abs(s.v) * 0.005) - s.dip) - 9 * s.pull) * dt;
        s.dip += s.pull * dt;
      }
      const resting = Math.abs(to - s.x) < 0.2 && Math.abs(s.v) < 2 && Math.abs(s.angle) < 0.004 && Math.abs(s.spin) < 0.03 && Math.abs(weight - s.dip) < 0.05 && Math.abs(s.pull) < 0.5;
      if (resting) Object.assign(s, { x: to, v: 0, angle: 0, spin: 0, dip: weight, pull: 0 });
      draw();
      frame = resting ? 0 : requestAnimationFrame(step);
    };
    redraw.current = () => {
      if (!row.current.width) return;
      if (!begun) { begun = true; begin(); }
      else if (!frame) { s.x = centre(); draw(); }
    };
    // the very first time, the row has not been measured yet: the observer above starts it
    let begun = false;
    redraw.current();
    return () => { cancelAnimationFrame(frame); redraw.current = () => {}; };
  }, [target]);

  return (
    <>
      <Cloud side="left" />
      <Cloud side="right" />
      <svg ref={rope} className="nav-cord" aria-hidden="true">
        <path className="ink" d={cord(3000, 0, 0)} />
        <path className="gold" d={cord(3000, 0, 0)} />
      </svg>
      <div ref={box} className="nav-lantern" aria-hidden="true">
        <LoopImage path="/navbar/lantern" media="(min-width:1181px)" className="nav-lantern-art" width={144} height={206} lazy />
      </div>
    </>
  );
}
