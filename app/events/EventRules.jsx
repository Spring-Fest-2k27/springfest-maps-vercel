"use client";
import { Fragment, useMemo } from "react";
import { parseRules } from "./rules";

/** Email addresses in the rules become tappable. */
function Text({ children }) {
  return children.split(/([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/).map((part, i) =>
    i % 2 ? <a key={i} href={`mailto:${part}`}>{part}</a> : <Fragment key={i}>{part}</Fragment>
  );
}

function Criteria({ criteria, note }) {
  const scored = criteria.some((c) => c.points > 0);
  const top = Math.max(...criteria.map((c) => c.points));
  return (
    <section className="rl-judge" aria-label="Judging criteria">
      <h3 className="rl-h">Judging criteria</h3>
      <ul className={scored ? "rl-scores" : "rl-tags"}>
        {criteria.map((c) => (
          <li key={c.label}>
            <span className="rl-what">{c.label}</span>
            {scored && (
              <>
                <span className="rl-pts"><b>{c.points}</b> points</span>
                <span className="rl-bar" aria-hidden="true"><i style={{ width: `${(c.points / top) * 100}%` }} /></span>
              </>
            )}
          </li>
        ))}
      </ul>
      {note && <p className="rl-note">{note}</p>}
    </section>
  );
}

export default function EventRules({ rules }) {
  const { rounds, criteria, note } = useMemo(() => parseRules(rules), [rules]);
  if (!rounds.length && !criteria.length) return null;

  return (
    <>
      {rounds.length > 0 && (
        <details className="rules" open>
          <summary className="rl-h">Rules</summary>
          {rounds.map((r, i) => (
            <section className="rl-round" key={i}>
              {r.title && <h4 className="rl-title">{r.title}</h4>}
              <ol className="rl-list">
                {r.items.map((it, j) => (
                  <li key={j}>
                    {it.label && <strong className="rl-label">{it.label}</strong>}
                    <Text>{it.text}</Text>
                    {it.subs.length > 0 && (
                      <ul className="rl-subs">
                        {it.subs.map((s, k) => <li key={k}><Text>{s}</Text></li>)}
                      </ul>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </details>
      )}
      {criteria.length > 0 && <Criteria criteria={criteria} note={note} />}
    </>
  );
}
