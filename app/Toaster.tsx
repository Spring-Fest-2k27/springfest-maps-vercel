"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushPendingToast, type ToastType } from "./toast";
import "./toaster.css";

type Item = { id: number; message: string; type: ToastType };

const ICONS: Record<ToastType, string> = {
  success: "M5 12.5l4.6 4.6L19.5 7",
  error: "M12 5v8.5M12 18.6v.4",
  info: "M12 11v8M12 5v.4",
};
const SPOKEN: Record<ToastType, string> = { success: "", error: "Problem: ", info: "" };
const ROLL_UP_MS = 380;

/** One notice: a parchment that unrolls (edge to edge on phones), is stamped with a seal, and rolls up again. */
function Notice({ item, onGone }: { item: Item; onGone: (id: number) => void }) {
  const { id, message, type } = item;
  const [state, setState] = useState<"opening" | "open" | "closing">("opening");
  const [held, setHeld] = useState(false);
  const closing = state === "closing";

  // Longer messages stay longer, and none leaves while it is being pointed at.
  useEffect(() => {
    if (closing || held) return;
    const time = (type === "error" ? 6000 : 4000) + Math.max(0, message.length - 40) * 40;
    const timer = window.setTimeout(() => setState("closing"), time);
    return () => clearTimeout(timer);
  }, [closing, held, message, type]);

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => onGone(id), ROLL_UP_MS);
    return () => clearTimeout(timer);
  }, [closing, id, onGone]);

  return (
    <div
      className={`sf-toast ${type} is-${state}`}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      // "open" has no animation, so re-opening the popover for a newer notice does not replay this one
      onAnimationEnd={(e) => e.animationName === "sf-stamp" && setState((s) => (s === "opening" ? "open" : s))}
    >
      <div className="sf-toast-paper">
        <span className="sf-seal" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={ICONS[type]} /></svg></span>
        <p>{SPOKEN[type] && <span className="sf-spoken">{SPOKEN[type]}</span>}{message}</p>
        <button type="button" aria-label="Dismiss" onClick={() => setState("closing")}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>
        </button>
      </div>
      <i className="sf-rod" aria-hidden="true" />
      <i className="sf-rod" aria-hidden="true" />
    </div>
  );
}

/** Site-wide notices, sent with toast() from app/toast.ts. */
export default function Toaster() {
  const [items, setItems] = useState<Item[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const remove = useCallback((id: number) => setItems((list) => list.filter((t) => t.id !== id)), []);

  useEffect(() => {
    let lastId = 0;
    const onToast = (e: Event) => {
      const { message, type = "success" } = (e as CustomEvent<{ message?: string; type?: ToastType }>).detail || {};
      if (!message) return;
      const id = ++lastId;
      setItems((list) => [...list.filter((t) => t.message !== message), { id, message, type }].slice(-3));
      // Re-opening the popover puts it above any <dialog> or Razorpay overlay opened since the last notice.
      const el = box.current;
      if (el?.showPopover) {
        if (el.matches(":popover-open")) el.hidePopover();
        el.showPopover();
      }
    };
    window.addEventListener("sf-toast", onToast);
    flushPendingToast();
    return () => window.removeEventListener("sf-toast", onToast);
  }, []);

  return (
    <div ref={box} popover="manual" className="sf-toasts" aria-live="polite">
      {items.map((t) => <Notice key={t.id} item={t} onGone={remove} />)}
    </div>
  );
}
