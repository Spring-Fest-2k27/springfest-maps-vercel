// Drives the accommodation page: tabs, heading reveal, parallax and the ember/petal canvas.
export function mountAccommodation(root) {
  const ac = new AbortController();
  const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: ac.signal });
  let raf = 0;

  const tabs = [...root.querySelectorAll(".tab")];
  const panelOf = (t) => root.querySelector("#" + t.getAttribute("aria-controls"));

  const tabList = root.querySelector('[role="tablist"]');
  const mobile = matchMedia("(max-width: 760px), (max-width: 1024px) and (orientation: portrait) and (pointer: coarse)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const syncOrientation = () => {
    tabList.setAttribute("aria-orientation", mobile.matches ? "horizontal" : "vertical");
  };
  syncOrientation();
  on(mobile, "change", syncOrientation);

  function centre(tab) {
    if (!mobile.matches) return;
    const listBounds = tabList.getBoundingClientRect();
    const tabBounds = tab.getBoundingClientRect();
    tabList.scrollTo({
      left: tabList.scrollLeft + tabBounds.left - listBounds.left
        - (listBounds.width - tabBounds.width) / 2,
      behavior: reducedMotion.matches ? "instant" : "smooth",
    });
  }
  function select(t) {
    tabs.forEach((x) => {
      const active = x === t;
      x.setAttribute("aria-selected", String(active));
      x.tabIndex = active ? 0 : -1;
      panelOf(x).hidden = !active;
      if (active) centre(x);
    });
  }
  function stagger(p) {
    if (reducedMotion.matches) return;
    [...p.children].forEach((c, i) => {
      c.style.setProperty("--s", i);
      c.style.animation = "none";
      void c.offsetHeight;
      c.style.animation = "";
    });
  }
  tabs.forEach((t, i) => {
    on(t, "click", () => { select(t); stagger(panelOf(t)); });
    on(t, "keydown", (e) => {
      const previous = mobile.matches ? "ArrowLeft" : "ArrowUp";
      const next = mobile.matches ? "ArrowRight" : "ArrowDown";
      let target;
      if (e.key === "Home") target = 0;
      else if (e.key === "End") target = tabs.length - 1;
      else if (e.key === next) target = (i + 1) % tabs.length;
      else if (e.key === previous) target = (i + tabs.length - 1) % tabs.length;
      else return;

      e.preventDefault();
      const n = tabs[target];
      n.focus({ preventScroll: true });
      select(n);
      stagger(panelOf(n));
    });
  });
  select(root.querySelector("#t-info"));

  const h = root.querySelector("h1");
  const text = h.textContent;
  h.setAttribute("aria-label", text);
  h.innerHTML = [...text].map((c, i) => `<span class="ch" aria-hidden="true" style="--i:${i}">${c}</span>`).join("");

  if (!reducedMotion.matches) {
    const sky = root.querySelector(".sky");
    on(window, "pointermove", (e) => {
      root.style.setProperty("--mx", e.clientX + "px");
      root.style.setProperty("--my", e.clientY + "px");
      sky.style.setProperty("--px", (e.clientX / innerWidth - 0.5) * -24 + "px");
      sky.style.setProperty("--py", (e.clientY / innerHeight - 0.5) * -16 + "px");
    });

    const cv = root.querySelector("#fx");
    const cx = cv.getContext("2d");
    if (!cx) return () => ac.abort();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let W = 0, H = 0;
    const size = () => { W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; };
    size();
    on(window, "resize", size);
    const mk = (y) => {
      const petal = Math.random() < 0.25;
      return { x: Math.random() * W, y: y ?? (petal ? -20 : H + 20), r: (Math.random() * 2 + 0.6) * dpr, v: (Math.random() * 0.6 + 0.2) * dpr, w: Math.random() * 6.28, petal, a: Math.random() * 0.6 + 0.3, rot: Math.random() * 6 };
    };
    const P = Array.from({ length: innerWidth < 760 ? 35 : 80 }, () => mk(Math.random() * H));
    const tick = (t) => {
      if (document.hidden) { raf = 0; return; }
      cx.clearRect(0, 0, W, H);
      for (const p of P) {
        p.y += p.petal ? p.v * 0.8 : -p.v;
        p.x += Math.sin(t / 1400 + p.w) * 0.5 * dpr + (p.petal ? 0.6 : 0);
        p.rot += 0.01;
        if (p.y < -20 || p.y > H + 30 || p.x > W + 30) Object.assign(p, mk());
        if (p.petal) {
          cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot);
          cx.fillStyle = `rgba(230,90,95,${p.a * 0.7})`;
          cx.beginPath(); cx.ellipse(0, 0, p.r * 2.6, p.r * 1.3, 0, 0, 6.28); cx.fill(); cx.restore();
        } else {
          const fl = 0.6 + 0.4 * Math.sin(t / 300 + p.w);
          cx.fillStyle = `rgba(255,${(120 + fl * 60) | 0},80,${p.a * fl})`;
          cx.shadowColor = "rgba(255,90,60,.9)"; cx.shadowBlur = 8 * dpr;
          cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.28); cx.fill(); cx.shadowBlur = 0;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    on(document, "visibilitychange", () => { if (!document.hidden && !raf) raf = requestAnimationFrame(tick); });
    raf = requestAnimationFrame(tick);
  }

  return () => { ac.abort(); cancelAnimationFrame(raf); };
}
