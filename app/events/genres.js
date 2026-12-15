/*
 * Presentation data for each genre card (the events themselves come from the API).
 * `focus(x, y)` = where on the background image (0–1) the card artwork is centred.
 * Optional: add `date` / `venue` to a preset and they appear in the details panel.
 * Optional: add `img: "/events/dance.jpg"` to use your own artwork on the card.
 */
const focus = (fx, fy) => {
  const px = Math.max(0, Math.min(100, ((fx * 1085 - 145) / 795) * 100));
  const py = Math.max(0, Math.min(100, ((fy * 640 - 160) / 320) * 100));
  return `${px.toFixed(0)}% ${py.toFixed(0)}%`;
};

export const PRESETS = {
  Dance: {
    icon: "dance",
    focus: focus(0.12, 0.5),
    tagline: "Move. Flow. Celebrate.",
    desc: "Rhythm, grace and raw energy collide on one stage. From classical forms to high-voltage street battles, every beat becomes a story told with the body.",
  },
  Music: {
    icon: "music",
    focus: focus(0.46, 0.22),
    tagline: "Feel the sound.",
    desc: "Bands, soloists and DJs take over the night. Strings, drums and voices rise together in a celebration of every genre you can imagine.",
  },
  Dramatics: {
    icon: "dramatics",
    focus: focus(0.76, 0.3),
    tagline: "Act. Perform. Inspire.",
    desc: "Step into the spotlight and witness stories come alive. From powerful performances to compelling narratives, Dramatics brings emotions, imagination and expression together.",
  },
  Literary: {
    icon: "literary",
    focus: focus(0.07, 0.14),
    tagline: "Words that wake the night.",
    desc: "Debates, poetry slams, word games and storytelling for those who think in sentences. Bring your voice and let the written word take the lead.",
  },
  "Film Fest": {
    icon: "film",
    focus: focus(0.88, 0.62),
    tagline: "Lights. Camera. Crimson.",
    desc: "Short films, documentaries, reels and photo stories. Show the festival through your lens and let the screen do the talking.",
  },
  Quiz: {
    icon: "quiz",
    focus: focus(0.5, 0.55),
    tagline: "Think fast. Win bigger.",
    desc: "From general knowledge to business, sports, cinema and anime, put your trivia instincts against the sharpest minds on campus.",
  },
  "Fine Arts": {
    icon: "fineart",
    focus: focus(0.28, 0.86),
    tagline: "Where imagination meets canvas.",
    desc: "Sketch, paint, carve and design. Turn blank paper, bare roads and everyday materials into something unforgettable.",
  },
  "Humor Fest": {
    icon: "humor",
    focus: focus(0.62, 0.1),
    tagline: "Laugh louder.",
    desc: "Stand-up, improv and quick wit. Take the mic, find the punchline and own the room.",
  },
  Fashion: {
    icon: "fashion",
    focus: focus(0.93, 0.28),
    tagline: "Own the ramp.",
    desc: "Runway shows, paper couture and cosplay. Dress boldly, walk confidently and let your style do the talking.",
  },
  "Game Fest": {
    icon: "game",
    focus: focus(0.7, 0.93),
    tagline: "Press start.",
    desc: "Strategy, reflexes and teamwork. Bring your squad and play for glory.",
  },
  "Culinary Arts": {
    icon: "culinary",
    focus: focus(0.22, 0.42),
    tagline: "Taste the artistry.",
    desc: "Cook, carve, mix and decorate. Where flavour meets presentation, and the judges bring their appetite.",
  },
};

export const FALLBACK_PRESET = {
  icon: "star",
  focus: focus(0.5, 0.5),
  tagline: "Compete. Create. Celebrate.",
  desc: "Explore the competitions in this category and pick the ones you want to take part in.",
};

export const presetFor = (name) => PRESETS[name] || FALLBACK_PRESET;
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** shown immediately, before / without the API: same genres, no events yet */
export const placeholderGenres = () =>
  Object.keys(PRESETS).map((name) => ({ id: slug(name), name, events: [], ...PRESETS[name] }));

export const buildGenres = (apiGenres) =>
  apiGenres.map((g) => ({
    id: slug(g.genre),
    name: g.genre,
    events: [...g.events].sort((a, b) => Number(b.event_status) - Number(a.event_status)),
    ...presetFor(g.genre),
  }));

/* small helpers used by the UI */
export const participationLabel = (ev) => {
  const min = ev.min_participation || 1;
  const max = ev.max_participation || min;
  if (max === 1) return "Solo";
  if (min === max) return min === 2 ? "Duo" : `Team of ${min}`;
  if (min === 1) return `Solo or team (up to ${max})`;
  return `Team of ${min}–${max}`;
};

export const genreMix = (events) => {
  if (!events.length) return "";
  const solo = events.some((e) => (e.min_participation || 1) === 1);
  const team = events.some((e) => (e.max_participation || 1) > 1);
  return solo && team ? "Solo & team" : team ? "Team events" : "Solo events";
};
