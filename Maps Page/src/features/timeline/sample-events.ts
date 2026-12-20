import type { TimelineEvent } from "./timeline-utils";
import { sampleVenues } from "./sample-venues";

export const sampleCategories = [
  { slug: "competitions", name: "Competitions" },
  { slug: "performances", name: "Performances" },
  { slug: "workshops", name: "Workshops" },
  { slug: "literary-events", name: "Literary events" },
  { slug: "cultural-events", name: "Cultural events" },
  { slug: "informal-events", name: "Informal events" },
] as const;

const categories = { C: "competitions", P: "performances", W: "workshops", L: "literary-events", U: "cultural-events", I: "informal-events" } as const;
type Category = keyof typeof categories;
type Entry = readonly [title: string, category: Category, venue: string];

// Fictional programme for map and timeline rehearsals. Times are in Asia/Kolkata.
const programme: readonly (readonly Entry[])[] = [
  [
    ["Festival welcome desk", "I", "gymkhana-front"], ["Campus photography walk", "W", "cse"],
    ["Poetry open call", "L", "gargi-maitri"], ["Quiz qualifiers", "C", "vikramshila-v1"],
    ["Introduction to stage lighting", "W", "bhatnagar"], ["Clay art studio", "U", "gymkhana-back"],
    ["Debate preliminaries", "C", "raman"], ["Storytelling circle", "L", "vikramshila-v2"],
    ["Poster design lab", "W", "vikramshila-v3"], ["Campus folk traditions", "U", "gargi-maitri"],
    ["Acoustic rehearsal", "P", "netaji"], ["Word puzzle sprint", "C", "vikramshila-v4"],
    ["Open board games", "I", "mg-ground"], ["Creative writing lab", "W", "raman"],
    ["Street theatre showcase", "P", "toat"], ["Lantern painting", "U", "gymkhana-back"],
    ["Battle of bands qualifiers", "C", "netaji"], ["Sunset rhythm session", "P", "toat"],
    ["Spoken word evening", "L", "bhatnagar"], ["Opening night concert", "P", "toat"],
  ],
  [
    ["Morning movement meetup", "I", "gymkhana-front"], ["Digital illustration lab", "W", "cse"],
    ["Flash fiction challenge", "L", "gargi-maitri"], ["General quiz semifinals", "C", "vikramshila-v1"],
    ["Sound mixing workshop", "W", "bhatnagar"], ["Alpana art session", "U", "gymkhana-back"],
    ["Parliamentary debate heats", "C", "raman"], ["Author discussion circle", "L", "vikramshila-v2"],
    ["Short film editing lab", "W", "vikramshila-v3"], ["Regional crafts exhibition", "U", "gargi-maitri"],
    ["Student dance recital", "P", "netaji"], ["Crossword championship", "C", "vikramshila-v4"],
    ["Campus treasure hunt", "I", "mg-ground"], ["Voice and diction lab", "W", "raman"],
    ["Outdoor percussion show", "P", "toat"], ["Textile printing studio", "U", "gymkhana-back"],
    ["Solo vocal semifinals", "C", "netaji"], ["Indie music showcase", "P", "toat"],
    ["Poetry and music salon", "L", "bhatnagar"], ["Folk fusion night", "P", "toat"],
  ],
  [
    ["Morning sketch walk", "I", "gymkhana-front"], ["Creative coding studio", "W", "cse"],
    ["Haiku exchange", "L", "gargi-maitri"], ["Music quiz finals", "C", "vikramshila-v1"],
    ["Theatre movement lab", "W", "bhatnagar"], ["Mask making studio", "U", "gymkhana-back"],
    ["Extempore competition", "C", "raman"], ["Book club live", "L", "vikramshila-v2"],
    ["Animation fundamentals", "W", "vikramshila-v3"], ["Illustrated stories exhibit", "U", "gargi-maitri"],
    ["Campus jazz ensemble", "P", "netaji"], ["Designathon finals", "C", "vikramshila-v4"],
    ["Giant games carnival", "I", "mg-ground"], ["Guitar techniques lab", "W", "raman"],
    ["Dance theatre showcase", "P", "toat"], ["Block printing session", "U", "gymkhana-back"],
    ["Choreography finals", "C", "netaji"], ["Sunset acoustic set", "P", "toat"],
    ["Mystery fiction readings", "L", "bhatnagar"], ["Rock under the stars", "P", "toat"],
  ],
  [
    ["Festival runners meetup", "I", "gymkhana-front"], ["Interactive art lab", "W", "cse"],
    ["Translation slam", "L", "gargi-maitri"], ["Debate semifinals", "C", "vikramshila-v1"],
    ["Costume design workshop", "W", "bhatnagar"], ["Traditional music exhibition", "U", "gymkhana-back"],
    ["Screenwriting contest", "C", "raman"], ["Literary criticism forum", "L", "vikramshila-v2"],
    ["Stage makeup studio", "W", "vikramshila-v3"], ["Handmade journals fair", "U", "gargi-maitri"],
    ["Student orchestra", "P", "netaji"], ["Improv championship", "C", "vikramshila-v4"],
    ["Community picnic", "I", "mg-ground"], ["Photography lighting lab", "W", "raman"],
    ["Street dance showcase", "P", "toat"], ["Decorative lantern studio", "U", "gymkhana-back"],
    ["Theatre finals", "C", "netaji"], ["World music set", "P", "toat"],
    ["Evening literary cafe", "L", "bhatnagar"], ["Dance celebration night", "P", "toat"],
  ],
  [
    ["Farewell campus walk", "I", "gymkhana-front"], ["Digital mural lab", "W", "cse"],
    ["Poetry finals readings", "L", "gargi-maitri"], ["Festival quiz finals", "C", "vikramshila-v1"],
    ["Live production workshop", "W", "bhatnagar"], ["Community art wall", "U", "gymkhana-back"],
    ["Public speaking finals", "C", "raman"], ["Fiction writers roundtable", "L", "vikramshila-v2"],
    ["Performance coaching", "W", "vikramshila-v3"], ["Festival memories exhibit", "U", "gargi-maitri"],
    ["Student choir finale", "P", "netaji"], ["Creative challenge finals", "C", "vikramshila-v4"],
    ["Farewell games", "I", "mg-ground"], ["Creative collaboration lab", "W", "raman"],
    ["Grand theatre showcase", "P", "toat"], ["Cultural arts parade", "U", "gymkhana-back"],
    ["Band championship final", "C", "netaji"], ["Closing acoustic set", "P", "toat"],
    ["Festival reflections", "L", "bhatnagar"], ["Closing concert", "P", "toat"],
  ],
];

const times = ["09:00","09:30","10:00","10:30","11:00","11:30","12:00","12:30","13:00","13:30","14:00","14:30","15:00","15:30","16:00","16:30","17:00","18:00","19:00","20:00"];
export const sampleEvents: TimelineEvent[] = programme.flatMap((entries, day) => entries.map(([title, category, venueKey], index) => {
  const venue = sampleVenues.find((item) => item.key === venueKey);
  if (!venue) throw new Error(`Unknown sample venue: ${venueKey}`);
  const date = `2026-12-${21 + day}`;
  const startsAt = `${date}T${times[index]}:00+05:30`;
  const endsAt = new Date(new Date(startsAt).getTime() + (index % 3 === 0 ? 90 : 60) * 60_000).toISOString();
  return {
    id: `d3e00000-0000-4000-8000-${String(day * 20 + index + 1).padStart(12, "0")}`,
    title: `Sample · ${title}`,
    description: "Illustrative event for exploring the Maps timeline. This is not an official Spring Fest announcement.",
    startsAt, endsAt, venueId: venue.id, venueName: venue.name, category: categories[category],
    categoryName: sampleCategories.find((item) => item.slug === categories[category])?.name,
    status: "UPCOMING" as const, publicationStatus: "sample",
    representativePoint: { type: "Point" as const, coordinates: [...venue.point] as [number, number] },
  };
}));

export function getSampleEvent(id: string) { return sampleEvents.find((event) => event.id === id); }
