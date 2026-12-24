// Prompt 2 preview-only data. These relative positions are illustrative UI geometry,
// not IIT Kharagpur coordinates and must never be promoted to production geography.
export type PreviewCategory = "music" | "dance" | "theatre" | "literary" | "food";

export type PreviewVenue = {
  id: string;
  name: string;
  category: "auditorium" | "ground" | "landmark" | "academic";
  x: number;
  y: number;
  description: string;
};

export type PreviewEvent = {
  id: string;
  title: string;
  venueId: string;
  category: PreviewCategory;
  startsAt: string;
  endsAt: string;
  description: string;
  accent: string;
};

export const previewVenues: PreviewVenue[] = [
  { id: "venue-1", name: "Main Stage", category: "ground", x: 58, y: 34, description: "Preview stage footprint for the main festival programme." },
  { id: "venue-2", name: "Open Air Theatre", category: "auditorium", x: 37, y: 58, description: "Preview amphitheatre footprint for performance events." },
  { id: "venue-3", name: "Literary Courtyard", category: "academic", x: 68, y: 66, description: "Preview courtyard footprint for talks and literary events." },
  { id: "venue-4", name: "Lantern Lake", category: "landmark", x: 23, y: 27, description: "Preview water landmark used for the visual foundation only." },
];

export const previewEvents: PreviewEvent[] = [
  { id: "event-1", title: "Alaap: The Opening Note", venueId: "venue-1", category: "music", startsAt: "2027-01-21T18:00:00+05:30", endsAt: "2027-01-21T19:30:00+05:30", description: "A luminous opening concert that sets the evening in motion.", accent: "#c9a45c" },
  { id: "event-2", title: "Nritya: Bodies in Light", venueId: "venue-2", category: "dance", startsAt: "2027-01-21T19:00:00+05:30", endsAt: "2027-01-21T20:30:00+05:30", description: "Contemporary and classical movement beneath the lantern glow.", accent: "#e16b77" },
  { id: "event-3", title: "The Red Thread", venueId: "venue-3", category: "literary", startsAt: "2027-01-21T20:00:00+05:30", endsAt: "2027-01-21T21:15:00+05:30", description: "A close-reading salon for stories, memory and place.", accent: "#b8c38a" },
  { id: "event-4", title: "Crimson Canvas", venueId: "venue-1", category: "theatre", startsAt: "2027-01-21T21:30:00+05:30", endsAt: "2027-01-21T23:00:00+05:30", description: "A theatre showcase staged for the festival night.", accent: "#d3a0b4" },
  { id: "event-5", title: "Midnight Bao Social", venueId: "venue-4", category: "food", startsAt: "2027-01-22T00:00:00+05:30", endsAt: "2027-01-22T01:30:00+05:30", description: "A late-night food discovery trail around the lake.", accent: "#e7b66e" },
];

export const previewCategories: Array<{ id: PreviewCategory | "all"; label: string; icon: string }> = [
  { id: "all", label: "All events", icon: "✦" },
  { id: "music", label: "Music", icon: "◖" },
  { id: "dance", label: "Dance", icon: "◌" },
  { id: "theatre", label: "Theatre", icon: "◈" },
  { id: "literary", label: "Literary", icon: "文" },
  { id: "food", label: "Food", icon: "⌁" },
];
