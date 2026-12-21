/*
 * Presentation data for each genre (the events themselves come from the API).
 * `banner` = the board artwork shown in the gate (files live in /public/events).
 * A genre with no `banner` (e.g. Music, or a new genre coming from the API) gets a
 * generated board in the same navy/gold style. Drop a `music.webp` into public/events
 * and set `banner: "/events/music.webp"` to replace it with real art.
 */
export const PRESETS = {
  Dance: {
    banner: "/events/dance.webp",
    icon: "dance",
    tagline: "Move. Flow. Celebrate.",
    desc: "Rhythm, grace and raw energy collide on one stage. From classical forms to high-voltage street battles, every beat becomes a story told with the body.",
  },
  Music: {
    banner: "/events/music.webp",
    icon: "music",
    tagline: "Feel the sound.",
    desc: "Bands, soloists and DJs take over the night. Strings, drums and voices rise together in a celebration of every genre you can imagine.",
  },
  Dramatics: {
    banner: "/events/dramatics.webp",
    icon: "dramatics",
    tagline: "Act. Perform. Inspire.",
    desc: "Step into the spotlight and witness stories come alive. From powerful performances to compelling narratives, Dramatics brings emotions, imagination and expression together.",
  },
  Literary: {
    banner: "/events/literary.webp",
    icon: "literary",
    tagline: "Words that wake the night.",
    desc: "Debates, poetry slams, word games and storytelling for those who think in sentences. Bring your voice and let the written word take the lead.",
  },
  "Film Fest": {
    banner: "/events/film-fest.webp",
    icon: "film",
    tagline: "Lights. Camera. Crimson.",
    desc: "Short films, documentaries, reels and photo stories. Show the festival through your lens and let the screen do the talking.",
  },
  Quiz: {
    banner: "/events/quiz.webp",
    icon: "quiz",
    tagline: "Think fast. Win bigger.",
    desc: "From general knowledge to business, sports, cinema and anime, put your trivia instincts against the sharpest minds on campus.",
  },
  "Fine Arts": {
    banner: "/events/fine-arts.webp",
    icon: "fineart",
    tagline: "Where imagination meets canvas.",
    desc: "Sketch, paint, carve and design. Turn blank paper, bare roads and everyday materials into something unforgettable.",
  },
  "Humor Fest": {
    banner: "/events/humor-fest.webp",
    icon: "humor",
    tagline: "Laugh louder.",
    desc: "Stand-up, improv and quick wit. Take the mic, find the punchline and own the room.",
  },
  Fashion: {
    banner: "/events/fashion.webp",
    icon: "fashion",
    tagline: "Own the ramp.",
    desc: "Runway shows, paper couture and cosplay. Dress boldly, walk confidently and let your style do the talking.",
  },
  "Game Fest": {
    banner: "/events/game-fest.webp",
    icon: "game",
    tagline: "Press start.",
    desc: "Strategy, reflexes and teamwork. Bring your squad and play for glory.",
  },
  "Culinary Arts": {
    banner: "/events/culinary-arts.webp",
    icon: "culinary",
    tagline: "Taste the artistry.",
    desc: "Cook, carve, mix and decorate. Where flavour meets presentation, and the judges bring their appetite.",
  },
};

export const FALLBACK_PRESET = {
  icon: "star",
  tagline: "Compete. Create. Celebrate.",
  desc: "Explore the competitions in this category and pick the ones you want to take part in.",
};

export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const PRESET_BY_SLUG = Object.fromEntries(Object.entries(PRESETS).map(([k, v]) => [slug(k), v]));
export const presetFor = (name) => PRESETS[name] || PRESET_BY_SLUG[slug(name)] || FALLBACK_PRESET;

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
