export function mountSchedule(root) {
  'use strict';

  const abort = new AbortController();
  const on = (target, type, fn, options = {}) => target.addEventListener(type, fn, { ...options, signal: abort.signal });
  const $ = id => root.querySelector('#' + id);
  const tabs = [...root.querySelectorAll('[data-day]')];
  const pref = matchMedia('(prefers-reduced-motion: reduce)');
  let day = 1;
  let motion = !pref.matches;

  let pointer = null;
  let nearby = null;
  let proximityFrame = 0;

  function wrapText(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const labels = [];
    while (walker.nextNode()) {
      const label = walker.currentNode;
      if (label.data.trim() && label.parentElement && !label.parentElement.closest('select, script, style, svg, .proximity')) {
        labels.push(label);
      }
    }

    for (const label of labels) {
      const bounds = document.createElement('span');
      bounds.className = 'proximity';
      const text = document.createElement('span');
      text.className = 'proximity-text';
      label.replaceWith(bounds);
      bounds.append(text);
      text.append(label);
    }
  }

  function refreshProximity() {
    if (proximityFrame) return;
    proximityFrame = requestAnimationFrame(() => {
      proximityFrame = 0;
      let closest = null;
      let distance = 28;
      if (pointer && motion && !pref.matches) {
        const searchRoot = root;
        for (const label of searchRoot.querySelectorAll('.proximity')) {
          const rect = label.getBoundingClientRect();
          if (!rect.width || !rect.height) continue;
          const x = Math.max(rect.left - pointer.x, pointer.x - rect.right, 0);
          const y = Math.max(rect.top - pointer.y, pointer.y - rect.bottom, 0);
          const gap = Math.hypot(x, y);
          if (gap < distance) {
            closest = label;
            distance = gap;
          }
        }
      }
      if (nearby === closest) return;
      nearby?.classList.remove('is-near');
      nearby = closest;
      nearby?.classList.add('is-near');
    });
  }

  on(root, 'pointermove', event => {
    if (event.pointerType === 'touch') return;
    pointer = { x: event.clientX, y: event.clientY };
    refreshProximity();
  }, { passive: true });
  on(root, 'pointerleave', () => {
    pointer = null;
    refreshProximity();
  });
  on(window, 'scroll', refreshProximity, { passive: true });
  on(window, 'resize', refreshProximity, { passive: true });

  function createRain() {
    const drops = document.createDocumentFragment();
    for (let i = 0; i < 36; i++) {
      const drop = document.createElement('span');
      drop.className = 'rain-drop';
      const duration = 9 + Math.random() * 7;
      drop.style.setProperty('--left', `${2 + Math.random() * 101}%`);
      drop.style.setProperty('--width', `${2 + Math.random() * 2}px`);
      drop.style.setProperty('--height', `${10 + Math.random() * 15}px`);
      drop.style.setProperty('--opacity', 0.38 + Math.random() * 0.36);
      drop.style.setProperty('--duration', `${duration}s`);
      drop.style.setProperty('--delay', `${-Math.random() * duration}s`);
      drops.append(drop);
    }
    $('rain').append(drops);
  }

  function render() {
    refreshProximity();
  }

  function choose(i, focus = false) {
    day = i;
    tabs.forEach((t, j) => {
      t.setAttribute('aria-selected', String(j === i));
      t.tabIndex = j === i ? 0 : -1;
    });
    $('schedule-panel').setAttribute('aria-labelledby', 'day' + i);
    if (focus) tabs[i].focus();
    render();
  }

  tabs.forEach((t, i) => {
    on(t, 'click', () => choose(i));
    on(t, 'keydown', e => {
      const next =
        e.key === 'ArrowRight'
          ? (day + 1) % 4
          : e.key === 'ArrowLeft'
            ? (day + 3) % 4
            : e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? 3
                : null;
      if (next !== null) {
        e.preventDefault();
        choose(next, true);
      }
    });
  });

  function setMotion() {
    root.classList.toggle('no-motion', !motion);
    refreshProximity();
  }

  on(pref, 'change', e => {
    motion = !e.matches;
    setMotion();
  });

  wrapText(root);
  $('rain').replaceChildren();
  createRain();
  setMotion();
  choose(1);
  return () => {
    abort.abort();
    if (proximityFrame) cancelAnimationFrame(proximityFrame);
    // Strict Mode and route revisits start with clean DOM; preserve the original markup.
    root.classList.remove('no-motion');
    for (const el of root.querySelectorAll('.proximity')) {
      const text = el.querySelector('.proximity-text');
      if (text) el.replaceWith(...text.childNodes);
    }
    $('rain')?.replaceChildren();

  };
}
