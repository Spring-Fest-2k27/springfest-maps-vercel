// Names and aliases are lookup hints, never geographic evidence.
export const landmarks = [
  { key: "netaji", name: "Netaji Auditorium", aliases: ["Netaji"], category: "auditorium", height: 14, osm: "node/13584134294", parentOsm: "way/1481028115", evidence: "https://student.iitkgp.ac.in/docs/UGAdmManual2024.pdf#page=6" },
  { key: "raman", name: "Raman Auditorium", aliases: ["Raman"], category: "auditorium", height: 12, parentOsm: "way/1481028115", evidence: "https://cse.iitkgp.ac.in/pds/semester/2018a/files/ct1_sitting.pdf" },
  { key: "gymkhana-front", name: "Gymkhana Frontside", aliases: ["TSG Frontside", "Technology Student Gymkhana Frontside"], category: "outdoor", height: 0, parentOsm: "way/1481028042", evidence: "OSM node/1471017863 inside parent; https://international.iitkgp.ac.in/campus-life/", requiresFourCorners: true },
  { key: "gymkhana-back", name: "Gymkhana Backside", aliases: ["TSG Backside", "Technology Student Gymkhana Backside"], category: "outdoor", height: 0, parentOsm: "way/1481028042", evidence: "OSM node/1471017863 inside parent; https://international.iitkgp.ac.in/campus-life/", requiresFourCorners: true },
  { key: "table-tennis", name: "Table Tennis Court", aliases: ["TT Court"], category: "sports", height: 4, requiresFourCorners: true },
  ...[1, 2, 3, 4].map((number) => ({ key: `vikramshila-v${number}`, name: `Vikramshila V${number}`, aliases: [`Vikramshila Auditorium ${number}`, `Ramanujan Complex V${number}`], category: "auditorium", height: 12, parentOsm: "way/1481028135", evidence: "OSM nodes/11254549315+11254549316 inside parent; https://cse.iitkgp.ac.in/pds/semester/2018a/files/ct1_sitting.pdf", requiresFourCorners: true })),
  { key: "gargi-maitri", name: "Gargi Maitri Foyer", aliases: ["Gargi Maitree Foyer", "Gargi Maitrayee Foyer", "Maitree Auditorium", "Maitrayee Auditorium", "Gargi Auditorium"], category: "foyer", height: 5, parentOsm: "way/1481028135", evidence: "https://student.iitkgp.ac.in/docs/UGAdmManual2024.pdf#page=6", requiresFourCorners: true },
  { key: "bhatnagar", name: "Bhatnagar Auditorium", aliases: ["Bhatnagar"], category: "auditorium", height: 12, parentOsm: "way/1481028115", evidence: "https://cse.iitkgp.ac.in/pds/semester/2018a/files/ct1_sitting.pdf" },
  { key: "toat", name: "Tagore Open Air Theatre", aliases: ["TOAT", "Tagore Open Air Theater"], category: "outdoor", height: 0, osm: "way/133660432" },
  { key: "cse", name: "CSE Department", aliases: ["DEPT OF COMPUTER SCIENCE AND ENGINEERING", "Computer Science and Engineering"], category: "academic", height: 13 },
  { key: "mg-ground", name: "MG Ground", aliases: ["M G Ground"], category: "outdoor", height: 0, osm: "way/1492008828" },
];
