import { useEffect, useId, useRef, useState } from "react";

/** Pop-up over the dashboard: rises from the bottom on phones, sits in the middle on larger screens. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    return () => el?.close();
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

type PickerProps = { label: string; placeholder: string; options: string[]; value: string; error?: string; onChange: (value: string) => void };

/** A form field whose choices open in our own Sheet instead of the phone's grey list. */
export function Picker({ label, placeholder, options, value, error, onChange }: PickerProps) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const close = () => { setOpen(false); requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true })); };

  // not a <label>: clicks inside the Sheet would bubble to it and press the button again
  return (
    <div className={"dsh-field" + (error ? " invalid" : "")}>
      <span id={id}>{label}</span>
      <button ref={trigger} type="button" className={"dsh-pick" + (value ? "" : " is-empty")} id={id + "v"} aria-haspopup="dialog" aria-expanded={open} aria-labelledby={`${id} ${id}v`} onClick={() => setOpen(true)}>
        {value || placeholder}
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6" /></svg>
      </button>
      {error && <em role="alert">{error}</em>}
      {open && (
        <Sheet title={placeholder} onClose={close}>
          <ul className="dsh-options">
            {options.map((o) => (
              <li key={o}>
                <button type="button" aria-pressed={o === value} onClick={() => { onChange(o); close(); }}>
                  {o}
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19.5 7" /></svg>
                </button>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </div>
  );
}
