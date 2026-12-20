"use client";

import { useEffect, useRef, useState } from "react";

const FAQS = [
  {
    title: "General",
    items: [
      {
        q: "What is Spring Fest?",
        a: "Spring Fest is the annual socio-cultural festival of IIT Kharagpur, one of the largest college festivals in Asia. It features a diverse range of events including music, dance, drama, literary arts, and much more.",
      },
      {
        q: "When and where is Spring Fest held?",
        a: "Spring Fest is held annually at the IIT Kharagpur campus. The exact dates are announced each year on our official website and social media channels.",
      },
      {
        q: "Who can participate in Spring Fest?",
        a: "Spring Fest is open to students from colleges and universities across India. Some events may have specific eligibility criteria which will be mentioned in the event details.",
      },
    ],
  },
  {
    title: "Registration",
    items: [
      {
        q: "How do I register for Spring Fest?",
        a: "You can register by creating an account on our website. Click on ‘Sign Up’, fill in your details, and you’re ready to participate in various events.",
      },
      {
        q: "Is there a registration fee?",
        a: "Basic registration is free. However, some premium events or accommodation may have separate charges. Check the specific event or accommodation page for details.",
      },
      {
        q: "Can I register as a team?",
        a: "Yes! For group events, you can register as a team. The team leader should register first and then add team members through the dashboard.",
      },
    ],
  },
  {
    title: "Events",
    items: [
      {
        q: "What types of events are available?",
        a: "We have a wide variety of events including music competitions, dance battles, drama performances, literary events, art exhibitions, gaming tournaments, and many more.",
      },
      {
        q: "How do I register for specific events?",
        a: "After logging in, go to the Events page, browse through the categories, select your desired event, and click ‘Register’. Make sure to read the rules and eligibility criteria.",
      },
      {
        q: "Can I participate in multiple events?",
        a: "Yes, you can participate in multiple events as long as there are no scheduling conflicts. Check the event timings carefully before registering.",
      },
    ],
  },
  {
    title: "Accommodation",
    items: [
      {
        q: "Is accommodation provided for outstation participants?",
        a: "Yes, we provide accommodation for outstation participants on a first-come-first-served basis. You can book accommodation through your dashboard after registration.",
      },
      {
        q: "What are the accommodation charges?",
        a: "Accommodation charges vary based on the type and duration. Please check the Accommodation page on our website for detailed pricing.",
      },
      {
        q: "What facilities are included in accommodation?",
        a: "Basic accommodation includes a bed, mattress, and access to common facilities. Meals can be purchased separately from the food stalls on campus.",
      },
    ],
  },
  {
    title: "Support",
    items: [
      {
        q: "How can I contact the organizers?",
        a: (
          <>
            You can reach us through the Contact page on our website, email us at{" "}
            <a href="mailto:support@springfest.in">support@springfest.in</a>, or
            reach out on our social media handles.
          </>
        ),
      },
      {
        q: "I have a complaint. How do I report it?",
        a: "You can submit a complaint through the Complaints section in your dashboard. Our team will address it as soon as possible.",
      },
      {
        q: "I forgot my password. What should I do?",
        a: "Click on ‘Forgot Password’ on the Sign In page. Enter your email address and follow the instructions sent to your email to reset your password.",
      },
    ],
  },
];

const DUR = 1100; // keep in sync with --dur in CSS
const easeIO = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export default function FaqPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const refs = useRef<(HTMLElement | null)[]>([]);

  // Toggle a scroll and keep it anchored on screen while everything animates
  const glide = (index: number) => {
    const el = refs.current[index];
    if (!el) return;
    const open = openIndex !== index;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const startTop = el.getBoundingClientRect().top;
    const endTop = open ? Math.min(startTop, 24) : startTop;

    setOpenIndex(open ? index : null); // one open at a time

    if (still) {
      requestAnimationFrame(() =>
        el.scrollIntoView({ block: open ? "start" : "nearest" })
      );
      return;
    }

    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / DUR);
      const want = startTop + (endTop - startTop) * easeIO(p);
      const delta = el.getBoundingClientRect().top - want;
      if (Math.abs(delta) > 0.5) {
        window.scrollBy({ top: delta, behavior: "instant" as ScrollBehavior });
      }
      if (now - t0 < DUR + 100) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenIndex(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleClick = (e: React.MouseEvent, index: number) => {
    // let links and text selection work
    if ((e.target as HTMLElement).closest("a")) return;
    if (String(window.getSelection())) return;
    glide(index);
  };

  return (
    <div className="faq-root">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="bg" aria-hidden="true" />
      <h1 className="gold">FAQ</h1>

      <main>
        {FAQS.map((section, i) => {
          const open = openIndex === i;
          return (
            <section
              key={section.title}
              ref={(el) => {
                refs.current[i] = el;
              }}
              className={`scroll${open ? " open" : ""}`}
              onClick={(e) => handleClick(e, i)}
            >
              <h2>
                <button
                  className="rod head"
                  type="button"
                  aria-expanded={open}
                  aria-controls={`p${i}`}
                >
                  <span className="gold">{section.title}</span>
                </button>
              </h2>

              <div className="unroll" id={`p${i}`}>
                <div className="clip">
                  <span className="tassel l" />
                  <span className="tassel r" />
                  <div className="cloth">
                    <span className="band" />
                    <div className="content">
                      {section.items.map((item) => (
                        <article key={item.q}>
                          <h3>{item.q}</h3>
                          <p>{item.a}</p>
                        </article>
                      ))}
                    </div>
                    <span className="band" />
                  </div>
                </div>
              </div>

              <div className="rod foot" />
            </section>
          );
        })}
      </main>
    </div>
  );
}

const CSS = `
@font-face{font-family:Deco;src:url(/faq/deco-700.woff2) format("woff2");font-weight:700}
@font-face{font-family:Deco;src:url(/faq/deco-900.woff2) format("woff2");font-weight:900}
@font-face{font-family:Corm;src:url(/faq/corm-500.woff2) format("woff2");font-weight:500}
@font-face{font-family:Corm;src:url(/faq/corm-700.woff2) format("woff2");font-weight:700}

.faq-root{
  --cream:#fff1d6;--gold:#ffd77e;
  --roll:url(/faq/roll.webp);
  --band:url(/faq/band.webp);
  --damask:url(/faq/damask.webp);
  --tassel:url(/faq/tassel.webp);
  min-height:100vh;min-height:100dvh;display:grid;place-content:center;justify-items:center;gap:30px;
  padding:28px 10px;background:#0c0105;font-family:Corm,Georgia,serif;font-weight:500;color:var(--cream);
}
.faq-root *{box-sizing:border-box;margin:0;padding:0}
.faq-root .bg{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;
  background:linear-gradient(#0c010544,#0c010588),url(/faq/bg.jpg) center/cover no-repeat;z-index:-2}
.faq-root .gold{font-family:Deco,serif;font-weight:700;text-align:center;line-height:1.3;
  background:linear-gradient(105deg,#d99a32 0%,#ffe7a3 20%,#c8862a 36%,#ffd77e 46%,#fffdf0 50%,#ffd77e 54%,#c8862a 66%,#ffe7a3 82%,#d99a32 100%) 0 0/250% 100%;
  -webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 1px #2a0004);animation:faq-glint 5s linear infinite}
@keyframes faq-glint{to{background-position:-250% 0}}
.faq-root h1.gold{font-weight:900;font-size:clamp(2.6rem,10vw,5.2rem);filter:drop-shadow(0 0 14px #e0103a) drop-shadow(0 3px 2px #000)}
.faq-root main{display:grid;gap:20px;width:min(660px,calc(100vw - 20px))}
.faq-root .scroll{position:relative;display:block;width:100%;--h:72px;--dur:1100ms;--ease:cubic-bezier(.45,.05,.15,1);cursor:pointer}
.faq-root .rod{position:relative;z-index:2;display:block;height:var(--h);border:solid transparent;border-width:0 calc(var(--h)*2.15);border-image:var(--roll) 0 172 fill / 1 / 0 stretch;filter:drop-shadow(0 6px 5px #000a)}
.faq-root .band{display:block;height:calc(var(--h)*1.15);background:var(--band) center/auto 100% repeat-x;box-shadow:0 3px 7px #0007}
.faq-root .tassel{position:absolute;z-index:3;top:0;width:calc(var(--h)*1.1);height:calc(var(--h)*4.95);background:var(--tassel) center/100% 100%;transform-origin:top center;animation:faq-sway 4.5s ease-in-out infinite alternate;pointer-events:none;filter:drop-shadow(3px 5px 4px #0008)}
.faq-root .tassel.l{left:calc(var(--h)*.3)}
.faq-root .tassel.r{right:calc(var(--h)*.3);animation-delay:-2.2s}
@keyframes faq-sway{from{transform:rotate(-2.2deg)}to{transform:rotate(2.2deg)}}
.faq-root h2{font:inherit}
.faq-root .head{width:100%;background:none;cursor:pointer;color:inherit;display:flex;align-items:center;justify-content:center;transition:transform .25s,filter .25s}
.faq-root .head .gold{font-size:clamp(.85rem,4vw,1.9rem);white-space:nowrap;margin:0 -40px}
.faq-root .scroll:not(.open) .head:hover,.faq-root .head:focus-visible{transform:scale(1.025);filter:drop-shadow(0 0 16px #ff2b4e)}
.faq-root :focus-visible{outline:3px solid var(--gold);outline-offset:4px}
.faq-root .unroll{display:grid;grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows var(--dur) var(--ease),visibility 0s var(--dur)}
.faq-root .clip{position:relative;min-height:0;overflow:hidden;margin-top:calc(var(--h)*-.22)}
.faq-root .cloth{position:relative;z-index:1;display:block;margin:0 calc(var(--h)*.95);background:var(--damask);box-shadow:inset 16px 0 18px -12px #30000b,inset -16px 0 18px -12px #30000b;border-inline:3px solid #c99532}
.faq-root .foot{height:0;opacity:0;margin-top:0;transition:height var(--dur) var(--ease),opacity .3s .5s,margin var(--dur) var(--ease)}
.faq-root .open .unroll{grid-template-rows:1fr;visibility:visible;transition:grid-template-rows var(--dur) var(--ease),visibility 0s}
.faq-root .open .foot{height:var(--h);opacity:1;margin-top:calc(var(--h)*-.22);transition:height var(--dur) var(--ease),opacity .3s,margin var(--dur) var(--ease)}
.faq-root .content{padding:10px clamp(calc(var(--h)*.5),6vw,56px) 16px;text-shadow:0 1px 2px #2a0006;opacity:0;transform:translateY(-14px);transition:opacity .45s ease,transform .6s var(--ease)}
.faq-root .open .content{opacity:1;transform:none;transition:opacity .7s ease .3s,transform .9s var(--ease) .2s}
.faq-root article{padding:12px 0}
.faq-root article+article::before{content:"\\2726";display:block;text-align:center;color:var(--gold);margin:-14px 0 10px}
.faq-root h3{font:700 clamp(1.25rem,5vw,1.65rem)/1.2 Corm,serif;color:var(--gold);margin-bottom:4px}
.faq-root p{font-size:clamp(1.12rem,4.4vw,1.3rem);line-height:1.4}
.faq-root p a{color:var(--gold);overflow-wrap:anywhere}
@media (max-width:540px){
  .faq-root .scroll{--h:40px}
  .faq-root .tassel{width:calc(var(--h)*.8);height:calc(var(--h)*3.6)}
  .faq-root .content{padding-inline:20px}
}
@media (prefers-reduced-motion:reduce){
  .faq-root *{animation:none!important;transition:none!important}
}
`;
