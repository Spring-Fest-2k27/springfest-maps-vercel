/*
 * Presentation data for each genre (the events themselves come from the API).
 * `banner` = the board artwork shown in the gate (files live in /public/events).
 * A genre with no `banner` (e.g. a new genre coming from the API) gets a generated
 * board in the same navy/gold style.
 */
export const PRESETS = {
  Dance: { banner: "/events/dance.webp", icon: "dance" },
  Music: { banner: "/events/music.webp", icon: "music" },
  Dramatics: { banner: "/events/dramatics.webp", icon: "dramatics" },
  Literary: { banner: "/events/literary.webp", icon: "literary" },
  "Film Fest": { banner: "/events/film-fest.webp", icon: "film" },
  Quiz: { banner: "/events/quiz.webp", icon: "quiz" },
  "Fine Arts": { banner: "/events/fine-arts.webp", icon: "fineart" },
  "Humor Fest": { banner: "/events/humor-fest.webp", icon: "humor" },
  Fashion: { banner: "/events/fashion.webp", icon: "fashion" },
  "Game Fest": { banner: "/events/game-fest.webp", icon: "game" },
  "Culinary Arts": { banner: "/events/culinary-arts.webp", icon: "culinary" },
};

export const FALLBACK_PRESET = { icon: "star" };

export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const PRESET_BY_SLUG = Object.fromEntries(Object.entries(PRESETS).map(([k, v]) => [slug(k), v]));
export const presetFor = (name) => PRESETS[name] || PRESET_BY_SLUG[slug(name)] || FALLBACK_PRESET;

/** shown immediately, before / without the API: same genres, no events yet */
export const placeholderGenres = () =>
  Object.keys(PRESETS).map((name) => ({ id: slug(name), name, events: [], ...PRESETS[name] }));

// Past events that are not in the 2027 rulebook: Retrowave, Hindi Poetry Slam and the old Poetry Slam entry,
// Just A Minute, Tell a Tale, Bran-D, Digital Illustration, Food Carving, Cinemania, Strokes on Streets.
// The server keeps them for old registrations.
const PAST_EVENTS = new Set([10, 21, 25, 27, 28, 35, 36, 46, 56, 59]);

export const buildGenres = (apiGenres) =>
  apiGenres.map((g) => ({
    id: slug(g.genre),
    name: g.genre,
    events: g.events.filter((e) => !PAST_EVENTS.has(Number(e.id))).sort((a, b) => Number(b.event_status) - Number(a.event_status)),
    ...presetFor(g.genre),
  }));

export const participationLabel = (ev) => {
  const min = ev.min_participation || 1;
  const max = ev.max_participation || min;
  if (max === 1) return "Solo";
  if (min === max) return min === 2 ? "Duo" : `Team of ${min}`;
  if (min === 1) return `Solo or team (up to ${max})`;
  return `Team of ${min} to ${max}`;
};
