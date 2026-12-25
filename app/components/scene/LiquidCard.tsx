import Link from "next/link";
import "./scene.css";

type Props = {
  label: string;
  hint?: React.ReactNode;
  icon: React.ReactNode;
  /** what rises inside the card */
  tone: "gold" | "water";
  index?: number;
  className?: string;
  href?: string;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "type">;

const WAVE = "M0 12C50 0 100 0 150 12S250 24 300 12 400 0 450 12 550 24 600 12V40H0Z";

/** Rock-cut card holding a little liquid that wells up on hover, focus or press. Renders a link when given `href`. */
export default function LiquidCard({ label, hint, icon, tone, index = 0, className = "", href, ...button }: Props) {
  const body = (
    <>
      <span className="lq-plate" aria-hidden="true">
        <span className="lq-face">
          <span className="lq-fluid">
            <svg className="back" viewBox="0 0 600 40" preserveAspectRatio="none"><path d={WAVE} /></svg>
            <svg className="front" viewBox="0 0 600 40" preserveAspectRatio="none"><path d={WAVE} /></svg>
            <i /><i /><i /><i /><i />
          </span>
        </span>
      </span>
      <span className="lq-icon" aria-hidden="true">{icon}</span>
      <span className="lq-text"><b>{label}</b>{hint && <small>{hint}</small>}</span>
    </>
  );
  const shared = { className: `lq-card ${tone} ${className}`, style: { "--i": index } as React.CSSProperties };
  if (href?.startsWith("#")) return <a {...shared} href={href}>{body}</a>; // the router would not fire "hashchange"
  if (href) return <Link {...shared} href={href}>{body}</Link>;
  return <button {...button} {...shared} type="button">{body}</button>;
}
