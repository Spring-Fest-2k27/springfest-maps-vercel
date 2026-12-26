"use client";
import { useEffect, useRef } from "react";
import { LoopImage } from "./LoopImage";

/**
 * Hangs from the scroll under one link. When `target` changes it slides there on a spring, trails behind
 * its own movement and swings until it settles. Nothing runs while it is at rest.
 */
export function NavLantern({ target }: { target: string | null }) {
  const box = useRef<HTMLDivElement>(null);
  const body = useRef({ x: 0, v: 0, angle: 0, spin: 0, shown: false });

  useEffect(() => {
    const el = box.current;
    const nav = el?.parentElement;
    if (!el || !nav) return;
    const s = body.current;
    const link = target === null ? null : nav.querySelector<HTMLElement>(`[data-nav="${CSS.escape(target)}"]`);
    el.toggleAttribute("data-shown", !!link);
    if (!link) { s.shown = false; return; }

    const centre = () => link.offsetLeft + link.offsetWidth / 2;
    const draw = () => { el.style.transform = `translateX(${s.x.toFixed(2)}px) rotate(${s.angle.toFixed(4)}rad)`; };
    const still = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
    if (!s.shown || still) Object.assign(s, { x: centre(), v: 0, angle: 0, spin: still ? 0 : 1.6, shown: true });
    draw();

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
      }
      const resting = Math.abs(to - s.x) < 0.2 && Math.abs(s.v) < 2 && Math.abs(s.angle) < 0.004 && Math.abs(s.spin) < 0.03;
      if (resting) Object.assign(s, { x: to, v: 0, angle: 0, spin: 0 });
      draw();
      frame = resting ? 0 : requestAnimationFrame(step);
    };
    if (!still) frame = requestAnimationFrame(step);

    // late fonts and window changes move the links
    const watch = new ResizeObserver(() => { if (!frame) { s.x = centre(); draw(); } });
    watch.observe(nav);
    return () => { cancelAnimationFrame(frame); watch.disconnect(); };
  }, [target]);

  return (
    <div ref={box} className="nav-lantern" aria-hidden="true">
      <LoopImage name="lantern" className="nav-lantern-art" width={144} height={206} />
    </div>
  );
}
