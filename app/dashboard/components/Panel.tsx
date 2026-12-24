import { useEffect, useRef } from "react";

/** Lacquered board that holds one dashboard section. */
export function Panel({ title, art, children }: { title: string; art: string; children: React.ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  return (
    <section className="dsh-panel" aria-labelledby="dsh-panel-title">
      <header>
        <img src={art} alt="" />
        <h2 id="dsh-panel-title" ref={heading} tabIndex={-1}>{title}</h2>
      </header>
      <div className="dsh-scroll">{children}</div>
    </section>
  );
}

export function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className={"dsh-field" + (error ? " invalid" : "")}>
      <span>{label}</span>
      {children}
      {error && <em role="alert">{error}</em>}
    </label>
  );
}

/* green: being worked on, blue: finished, red: closed; anything else (such as Pending) is amber */
const TONES: Record<string, string> = { "in progress": "going", open: "going", resolved: "done", graded: "done", closed: "shut", cancelled: "shut" };

export function Status({ children }: { children: string }) {
  return <span className={"dsh-status " + (TONES[children.trim().toLowerCase()] || "waiting")}>{children}</span>;
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <p className="dsh-error" role="alert">
      {message} <button type="button" className="linklike" onClick={onRetry}>Try again</button>
    </p>
  );
}
