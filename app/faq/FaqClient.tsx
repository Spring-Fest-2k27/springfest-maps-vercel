"use client";

import { useState, type CSSProperties, type KeyboardEvent } from "react";
import LivingScene from "../components/scene/LivingScene";
import { TOPICS } from "./questions";
import { LOTUS_LAKE, LOTUS_LAKE_TALL } from "./scene";
import "./faq.css";

/** Lanterns that keep rising behind the scroll: left edge (%), width (px), seconds to cross, head start (s). */
const RISING = [[13, 34, 38, 6], [31, 24, 52, 30], [67, 28, 46, 14], [84, 38, 34, 24]];

export default function FaqClient() {
  const [topic, setTopic] = useState(0);
  const [open, setOpen] = useState(0);

  const choose = (index: number) => {
    setTopic(index);
    setOpen(0);
  };

  const onArrow = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (topic + step + TOPICS.length) % TOPICS.length;
    choose(next);
    e.currentTarget.querySelectorAll<HTMLElement>("[role=tab]")[next].focus();
  };

  return (
    <div className="lake">
      <LivingScene
        src="/scenes/lotus-lake.webp" width={1668} height={943} motion={LOTUS_LAKE} focus={0.5} from={0.9}
        tall={{ src: "/scenes/lotus-lake-tall.webp", width: 941, height: 1672, motion: LOTUS_LAKE_TALL, focus: 0.5, from: 0.1 }}
      />
      <div className="lake-sky" aria-hidden="true">
        {RISING.map(([x, w, s, d]) => (
          <img key={x} src="/faq/sky-lantern.webp" alt="" style={{ left: `${x}%`, width: w, animationDuration: `${s}s, 5s`, animationDelay: `-${d}s, -${d / 5}s` }} />
        ))}
      </div>

      <h1>FAQ</h1>

      {/* a new key unrolls the scroll again for each topic */}
      <section key={topic} className="lake-scroll" role="tabpanel" id="faq-panel" aria-labelledby={`faq-${TOPICS[topic].id}`}>
        <div className="lake-cloth">
          <div>
            {TOPICS[topic].questions.map(({ q, a }, i) => (
              <div key={q} className={"lake-q" + (open === i ? " open" : "")}>
                <h2>
                  <button type="button" aria-expanded={open === i} aria-controls={`faq-a${i}`} onClick={() => setOpen(open === i ? -1 : i)}>
                    {q}
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
                  </button>
                </h2>
                <div className="lake-a" id={`faq-a${i}`} inert={open !== i}><p>{a}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="lake-tabs" role="tablist" aria-label="Topics" onKeyDown={onArrow}>
        {TOPICS.map(({ id, name }, i) => (
          <button key={id} type="button" role="tab" id={`faq-${id}`} aria-controls="faq-panel" aria-selected={topic === i} tabIndex={topic === i ? 0 : -1}
            style={{ "--i": i } as CSSProperties} onClick={() => choose(i)}>
            <span className="lotus"><img src="/faq/lotus.webp" alt="" draggable={false} /></span>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
