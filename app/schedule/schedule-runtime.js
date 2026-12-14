const venueData={C:['SF Cafe','22.318089897840217,87.30148009849022'],V:['Vikramshila V1–V4','22.31674560685215,87.31047663846002'],S:['SN Bose Auditorium','22.31920787873608,87.31039942681694'],K:['Kalidas Auditorium','22.316717483532763,87.31053397996062'],N:['Netaji Auditorium','22.319083481156866,87.3099223818101'],G:['Gymkhana TT Court','22.318769208429792,87.3026433822796'],R:['Raman Auditorium','22.31979213521921,87.31340321014174'],P:['Pronites Ground','22.31411199278375,87.31715402257447'],L:['Gaming Arena (LLR Court)','22.320632904848335,87.3035118305529'],A:['SF Arena','22.318407412370398,87.30847529215106'],J:['JCB Hall',''],T:['TOAT',''],B:['Basketball Court',''],H:['Bhatnagar Auditorium',''],Q:['PAN Loop Court',''],M:['Gargi Maitri',''],Y:["Technology Student’s Gymkhana",'']};
const raw=[`11:00 AM|K|Rangmanch Lights Practice|Drama
11:00 AM|N|ETMS Sound Check|Music
5:30 PM|N|Inauguration|Special
6:00 PM|N|Classical Night|Music
8:30 PM|N|ETMS Production|Music`,`7:00 AM|C|Youth Marathon|Special
8:00 AM|V|I Me Myself Prelims|Literary
8:30 AM|S|SF Idol Prelims|Music
9:00 AM|K|Rangmanch Prelims|Drama
9:00 AM|N|Shake A Leg Prelims|Dance
9:00 AM|C|Rapmania Prelims|Music
9:30 AM|V|English Poetry Slam Prelims|Literary
9:30 AM|G|Shuffle Prelims Solo|Dance
11:00 AM|R|Sketch It|Fine arts
12:00 PM|C|Can You Duet Prelims|Music
1:30 PM|V|A Mighty Pen|Literary
2:00 PM|V|Hindi Poetry Slam Prelims|Literary
2:00 PM|C|Lake Side Dreams - Solo|Music
2:00 PM|G|Shuffle Prelims Group|Dance
2:00 PM|N|HPCL Workshop|Workshop
2:00 PM|P|Sound Check|Special
3:00 PM|R|Paint It|Fine arts
3:30 PM|L|Gaming Fest|Gaming
4:00 PM|A|Perpz|Special
4:30 PM|N|Kavi Sammelan|Literary
7:00 PM|P|Anubhay Night|Pronite
10:30 PM|L|Gaming Fest|Gaming`,`8:00 AM|N|Nrityakala|Dance
8:00 AM|J|Nukkad Prelims|Drama
8:00 AM|K|Rangmanch Finals|Drama
8:00 AM|V|A Mighty Pen|Literary
9:00 AM|T|Wildfire Prefinals|Music
9:00 AM|S|Notes Less Travelled|Music
9:00 AM|R|Soapaholic|Fine arts
9:30 AM|B|RapMania Prefinals|Music
9:30 AM|V|A Picture Tale|Literary
10:00 AM|V|SpEnt|Special
10:30 AM|C|Can You Duet|Music
10:30 AM|V|Impromptu|Literary
11:00 AM|B|RapMania Cypher|Music
11:00 AM|H|Alum Meeting with Director|Special
11:30 AM|B|RapMania Finals|Music
11:30 AM|N|Centrifuge|Dance
12:30 PM|R|Fine Arts Workshop|Workshop
1:00 PM|J|Stunt Show|Special
1:00 PM|A|Panache|Special
1:30 PM|V|Hilarity Ensues|Literary
1:30 PM|V|ChromeBook Workshop|Workshop
2:00 PM|Q|Shuffle Prefinals|Dance
2:00 PM|R|Road Painting|Fine arts
2:00 PM|S|Tell a Tale|Literary
2:00 PM|J|Nukkad Prelims|Drama
2:00 PM|K|Keshav - GL|Special
2:00 PM|V|Bran-D|Special
2:00 PM|A|Peek A Who|Special
2:30 PM|V|Otakon Quest|Special
2:30 PM|V|I Me Myself Finals|Literary
3:00 PM|R|Finger Dab|Fine arts
3:00 PM|M|Chef's Corner|Special
3:30 PM|C|Retrowave|Music
4:00 PM|Y|Gaming Fest & Irish Workshop|Gaming
4:00 PM|J|Stunt Show|Special
4:00 PM|A|Perpz (joy dj)|Special
4:30 PM|Q|Dance Cypher|Dance
5:00 PM|Y|Gaming Fest|Gaming
5:00 PM|Q|Shuffle Finals|Dance
5:00 PM|J|Salsa Workshop|Workshop
6:30 PM|K|Classical Night|Music
7:00 PM|P|EDM Night|Pronite
9:00 PM|N|Movie Screening (Alums)|Special
11:30 PM|C|Band indie (circle)|Music
11:30 PM|Q|Silent DJ|Music
12:30 PM|C|Flute Boxer|Music`,`1:30 AM|B|Shuffle Prefinals (Group)|Dance
7:00 AM|Y|Youth Marathon|Special
8:00 AM|T|Sargam|Music
8:00 AM|J|Nukkad Finals|Drama
8:30 AM|S|SF Idol Finals|Music
8:30 AM|V|English Poetry Slam Finals|Literary
8:30 AM|V|India Calling|Special
9:00 AM|N|Shake A Leg Finals|Dance
9:00 AM|K|Mr. And Ms. SF|Special
9:00 AM|V|Dumb-C|Literary
9:00 AM|V|Mary Bucknel Trophy|Literary
9:00 AM|A|Junk Art|Fine arts
10:00 AM|C|Lake Side Dreams - Groups|Music
10:00 AM|B|Beat It Prelims|Music
11:00 AM|M|National Level Debate Prelims|Literary
11:30 AM|B|Beat It Finals|Music
12:00 PM|K|Qoneqt GL|Special
12:00 PM|V|Crafting Stories Workshop|Workshop
12:30 PM|S|Banter Bout|Literary
1:00 PM|J|Stunt Show|Special
1:00 PM|V|Dumbstruck|Literary
1:00 PM|A|Face Canvas|Fine arts
1:30 PM|K|Navyata|Special
1:30 PM|V|Rea City Seminar|Workshop
2:00 PM|N|Two For A Tango|Dance
2:00 PM|J|Nukkad Finals|Drama
2:00 PM|V|Jumble The Good Word|Literary
2:30 PM|T|Wildfire Finals|Music
2:30 PM|V|Rangoli|Fine arts
2:30 PM|V|Hindi Poetry Slam Finals|Literary
3:00 PM|V|Short Film Making|Fine arts
3:30 PM|M|National Level Debate Finals|Literary
4:00 PM|Y|Gaming Fest|Gaming
4:00 PM|C|War Of DJs|Music
4:00 PM|J|Stunt Show|Special
4:00 PM|A|Perpz (lady dj)|Special
4:30 PM|B|Shuffle Finals (Group)|Dance
7:00 PM|P|Pal Night|Pronite`];
const schedule=raw.map((d,day)=>d.split('\n').map((line,i)=>{const [time,code,name,cat]=line.split('|');return {id:`${day}-${i}`,day,time,code,name,cat}}));

export function mountSchedule(root) {
  'use strict';

  const abort = new AbortController();
  const on = (target, type, fn, options = {}) => target.addEventListener(type, fn, { ...options, signal: abort.signal });
  const $ = id => root.querySelector('#' + id);
  const tabs = [...root.querySelectorAll('[data-day]')];
  const pref = matchMedia('(prefers-reduced-motion: reduce)');
  let day = 1;
  let prevDay = 1;
  let motion = !pref.matches;
  let animations = [];
  let returnFocus = null;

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
        const dialog = $('detail');
        const searchRoot = dialog.open ? dialog : root;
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

  const node = (tag, cls, txt) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (txt !== undefined) el.textContent = txt;
    return el;
  };

  const mins = s => {
    const m = s.match(/(\d+):(\d+) (AM|PM)/);
    return m ? (+m[1] % 12) * 60 + +m[2] + (m[3] === 'PM' ? 720 : 0) : 0;
  };

  const maps = e => {
    const [venue, coords] = venueData[e.code];
    return coords
      ? `https://www.google.com/maps?q=${encodeURIComponent(coords)}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue + ' IIT Kharagpur')}`;
  };

  function openDetail(e, button) {
    returnFocus = button;
    $('detail-title').textContent = e.name;
    $('detail-time').textContent = `${21 + day} January · ${e.time} · ${e.cat}`;
    $('detail-venue').textContent = venueData[e.code][0];
    $('map').href = maps(e);
    wrapText($('detail'));
    $('detail').showModal();
    refreshProximity();
    $('close').focus();
  }

  function row(e) {
    const r = node('li', 'event');
    const t = node('time', 'time', e.time);
    const d = node('div', 'details');
    const h = node('h3', '', e.name);
    const meta = node('div', 'meta-row');
    const a = node('a', 'venue', venueData[e.code][0]);
    a.href = maps(e);
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.title = 'Open venue in Google Maps';
    const cat = node('span', 'cat-pill', e.cat);
    meta.append(a, cat);
    d.append(h, meta);

    const b = node('button', 'arrow');
    b.type = 'button';
    b.setAttribute('aria-label', 'Details for ' + e.name);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13m-5-5 5 5-5 5"/></svg>';
    b.onclick = () => openDetail(e, b);
    r.onclick = ev => {
      if (!ev.target.closest('a, button')) openDetail(e, b);
    };
    r.append(t, d, b);
    return r;
  }

  function stopAnimation() {
    for (const a of animations) a.cancel();
    animations = [];
  }

  // The original Crimson date-deck deal, adapted to this layout.
  // Only the first six cards animate; the rest are immediately readable.
  function revealEventCards(dir) {
    if (!motion || pref.matches) return;
    const cards = [...$('events').querySelectorAll('.event')].slice(0, 6);
    if (!cards.length) return;
    const origin = tabs[day].getBoundingClientRect();
    const destinations = cards.map(card => card.getBoundingClientRect());
    cards.forEach((card, index) => {
      const dest = destinations[index];
      const x = origin.left + origin.width * 0.5 - dest.left - dest.width * 0.5;
      const y = origin.bottom - dest.top - 15;
      const animation = card.animate(
        [
          { opacity: 0, visibility: 'hidden', transform: `translate(${x}px, ${y}px) perspective(1000px) rotateY(-38deg) rotate(-8deg) scale(0.23, 0.6)`, filter: 'blur(3px)' },
          { opacity: 0.85, visibility: 'visible', transform: 'translate(10px, 5px) perspective(1000px) rotateY(6deg) rotate(1deg) scale(1.025)', filter: 'blur(0px)', offset: 0.74 },
          { opacity: 1, visibility: 'visible', transform: 'none', filter: 'blur(0px)' }
        ],
        {
          duration: 680,
          delay: 240 + index * 115,
          easing: 'cubic-bezier(0.18, 0.75, 0.22, 1)',
          fill: 'backwards'
        }
      );
      animations.push(animation);
      animation.onfinish = () => {
        animations = animations.filter(active => active !== animation);
      };
    });
  }

  function render(animate = false, dir = 1) {
    stopAnimation();
    const q = $('search').value.trim().toLowerCase();
    const cat = $('category').value;
    const venue = $('venue').value;
    const entries = [...schedule[day]]
      .sort((a, b) => mins(a.time) - mins(b.time))
      .filter(
        e =>
          (!q || `${e.name} ${venueData[e.code][0]} ${e.cat}`.toLowerCase().includes(q)) &&
          (!cat || e.cat === cat) &&
          (!venue || e.code === venue)
      );

    $('date-title').textContent = `${21 + day} January`;
    $('count').textContent = `${entries.length} ${entries.length === 1 ? 'event' : 'events'}`;
    $('events').replaceChildren(...entries.map(row));
    if (!entries.length) $('events').append(node('li', 'empty', 'No matching events.'));
    for (const id of ['date-title', 'count', 'events']) wrapText($(id));
    if (animate) revealEventCards(dir);
    refreshProximity();
  }

  function choose(i, focus = false, animate = true) {
    const dir = i >= prevDay ? 1 : -1;
    prevDay = i;
    day = i;
    tabs.forEach((t, j) => {
      t.setAttribute('aria-selected', String(j === i));
      t.tabIndex = j === i ? 0 : -1;
    });
    $('schedule-panel').setAttribute('aria-labelledby', 'day' + i);
    if (focus) tabs[i].focus();
    render(animate, dir);
  }

  tabs.forEach((t, i) => {
    t.onclick = () => choose(i);
    t.onkeydown = e => {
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
    };
  });

  for (const cat of [...new Set(schedule.flat().map(e => e.cat))].sort()) {
    $('category').add(new Option(cat, cat));
  }
  for (const [code, [name]] of Object.entries(venueData).sort((a, b) => a[1][0].localeCompare(b[1][0]))) {
    $('venue').add(new Option(name, code));
  }

  $('filter-toggle').onclick = () => {
    const show = $('filters').hidden;
    $('filters').hidden = !show;
    $('filter-toggle').setAttribute('aria-expanded', String(show));
    if (show) $('search').focus();
  };

  $('search').oninput = () => render();
  $('category').onchange = () => render();
  $('venue').onchange = () => render();
  $('clear').onclick = () => {
    $('search').value = '';
    $('category').value = '';
    $('venue').value = '';
    render();
    $('search').focus();
  };

  function setMotion() {
    root.classList.toggle('no-motion', !motion);
    $('motion')?.setAttribute('aria-pressed', String(motion));
    $('motion')?.setAttribute('aria-label', motion ? 'Disable animations' : 'Enable animations');
    if (!motion) stopAnimation();
    refreshProximity();
  }

  $('motion')?.addEventListener('click', () => {
    motion = !motion;
    setMotion();
  }, { signal: abort.signal });

  on(pref, 'change', e => {
    motion = !e.matches;
    setMotion();
  });

  $('menu')?.addEventListener('click', () => {
    const open = $('nav').classList.toggle('open');
    $('menu')?.setAttribute('aria-expanded', String(open));
    $('menu')?.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }, { signal: abort.signal });

  function closeNav() {
    $('nav')?.classList.remove('open');
    $('menu')?.setAttribute('aria-expanded', 'false');
    $('menu')?.setAttribute('aria-label', 'Open navigation');
  }

  $('nav')?.querySelectorAll('a').forEach(a => on(a, 'click', closeNav));
  on(root, 'keydown', e => {
    if (e.key === 'Escape') closeNav();
  });

  $('close').onclick = () => $('detail').close();
  on($('detail'), 'click', e => {
    if (e.target === $('detail')) {
      const r = $('detail').getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
        $('detail').close();
      }
    }
  });
  on($('detail'), 'close', () => {
    refreshProximity();
    if (returnFocus?.isConnected) returnFocus.focus();
  });

  on(window, 'resize', stopAnimation, { passive: true });
  $('nav')?.classList.remove('open');
  $('menu')?.setAttribute('aria-expanded', 'false');
  $('filters').hidden = true;
  $('filter-toggle').setAttribute('aria-expanded', 'false');
  wrapText(root);
  $('rain').replaceChildren();
  createRain();
  setMotion();
  choose(1);
  return () => {
    abort.abort();
    stopAnimation();
    if (proximityFrame) cancelAnimationFrame(proximityFrame);
    if ($('detail')?.open) $('detail').close();
    // Strict Mode and route revisits start with clean DOM; preserve the original markup.
    root.classList.remove('no-motion');
    for (const el of root.querySelectorAll('.proximity')) {
      const text = el.querySelector('.proximity-text');
      if (text) el.replaceWith(...text.childNodes);
    }
    $('rain')?.replaceChildren();
    $('events')?.replaceChildren();
    for (const id of ['category', 'venue']) {
      const select = $(id);
      if (select) while (select.options.length > 1) select.remove(1);
    }
    for (const t of tabs) { t.onclick = null; t.onkeydown = null; }
    for (const id of ['filter-toggle','search','category','venue','clear','motion','menu','close']) {
      const el = $(id);
      if (el) { el.onclick = null; el.onchange = null; el.oninput = null; }
    }
  };
}
