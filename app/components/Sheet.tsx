import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./sheet.css";

/** Pop-up over the page: rises from the bottom on phones, sits in the middle on larger screens. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!el.open) el.showModal();
    el.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "center" });
    // pop-ups underneath listen for these on window, and would close along with this one
    const keep = (e: KeyboardEvent) => { if (e.key === "Escape" || e.key === "Tab") e.stopPropagation(); };
    el.addEventListener("keydown", keep);
    return () => { el.removeEventListener("keydown", keep); el.close(); };
  }, []);

  return (
    <dialog
      ref={ref}
      className="dsh-sheet"
      aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="dsh-sheet-in">
        <header>
          <h2 id={id}>{title}</h2>
          <button type="button" className="dsh-close" aria-label="Close" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

type Option = { value: string; label: string };
type SelectProps = {
  label: string; placeholder: string; /** heading of the pop-up, if not the placeholder */ title?: string; options: readonly (string | Option)[]; value: string; onChange: (value: string) => void;
  id?: string; "aria-invalid"?: boolean; "aria-describedby"?: string;
};

/** Stands in for a <select>: its choices open in our own Sheet instead of the phone's grey list. */
export function Select({ label, placeholder, title = placeholder, options, value, onChange, ...field }: SelectProps) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => { setOpen(false); requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true })); };
  const items = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  const shown = items.find((o) => o.value === value)?.label || placeholder;

  return (
    <>
      <button {...field} ref={trigger} type="button" className={"dsh-pick" + (value ? "" : " is-empty")} aria-haspopup="dialog" aria-expanded={open} aria-label={`${label}: ${shown}`} onClick={() => setOpen(true)}>
        <span>{shown}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6" /></svg>
      </button>
      {/* in <body>, so the form around the field does not restyle it */}
      {open && createPortal(
        <Sheet title={title} onClose={close}>
          <ul className="dsh-options">
            {items.map((o) => (
              <li key={o.value}>
                <button type="button" aria-pressed={o.value === value} onClick={() => { onChange(o.value); close(); }}>
                  {o.label}
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19.5 7" /></svg>
                </button>
              </li>
            ))}
          </ul>
        </Sheet>,
        document.body
      )}
    </>
  );
}
