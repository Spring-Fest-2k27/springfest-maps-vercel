// Static, trusted content for the accommodation page. The runtime handles dialog interaction.
const arrow = '<span class="acc-arrow" aria-hidden="true">→</span>';
const icons = {
  join: '<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><circle cx="32" cy="15" r="9"/><circle cx="12" cy="24" r="7"/><circle cx="52" cy="24" r="7"/><path d="M19 34c0-7 6-12 13-12s13 5 13 12v23H19zM2 39c0-6 5-11 11-11 2 0 4 1 6 2-3 3-4 7-4 11v16H2zM62 39c0-6-5-11-11-11-2 0-4 1-6 2 3 3 4 7 4 11v16h13z"/></svg>',
  create: '<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><path d="m32 2 4 9h-8zM20 27l12-16 12 16h-5v5H25v-5zM27 36h10v7h-10zM18 55h9V43h10v12h9V33H18zM5 26l6-12 6 12zM7 29h8v27H7zM47 26l6-12 6 12zM49 29h8v27h-6V38h-4zM0 57h64v4H0z"/><path d="M1 37h5v18H1zm57 0h5v18h-5z"/></svg>',
  info: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="currentColor"/><path d="M16 14v9m-4 0h8m-8-9h4" stroke="#ffca82" stroke-width="2.8" stroke-linecap="round"/><circle cx="16" cy="9" r="1.9" fill="#ffca82"/></svg>',
  rules: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="2" width="24" height="28" rx="3" fill="currentColor"/><path d="M14 9h9M14 16h9M14 23h9" stroke="#ffca82" stroke-width="2.3" stroke-linecap="round"/><path d="m8 9 1 1 2-3m-3 9 1 1 2-3m-3 9 1 1 2-3" fill="none" stroke="#ffca82" stroke-linecap="round" stroke-width="1.8"/></svg>',
  faq: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="currentColor"/><path d="M11.5 11a4.5 4.5 0 1 1 7 3.8c-1.8 1.2-2.5 2-2.5 3.8" fill="none" stroke="#ffca82" stroke-width="2.8" stroke-linecap="round"/><circle cx="16" cy="23" r="1.6" fill="#ffca82"/></svg>',
  map: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 1C9.6 1 5 5.7 5 12c0 8 11 19 11 19s11-11 11-19C27 5.7 22.4 1 16 1z" fill="currentColor"/><circle cx="16" cy="12" r="5" fill="#ffca82"/></svg>',
};

const action = (id: "join" | "create", title: string, description: string) =>
  `<button class="acc-action" type="button" data-open="${id}" aria-haspopup="dialog" aria-controls="acc-${id}"><span class="acc-action-icon">${icons[id]}</span><span class="acc-action-title">${title}<br>Contingent</span><span class="acc-action-description">${description}</span>${arrow}</button>`;

const board = (id: "info" | "rules" | "faq" | "map", title: string) =>
  `<button type="button" class="acc-board" data-open="${id}" aria-haspopup="dialog" aria-controls="acc-${id}"><span class="acc-board-face"><span class="acc-board-icon">${icons[id]}</span><span class="acc-board-label">${title}</span>${arrow}</span></button>`;

const dialog = (id: string, title: string, body: string) =>
  `<dialog class="acc-dialog" id="acc-${id}" aria-labelledby="acc-${id}-title"><div class="acc-dialog-inner"><div class="acc-dialog-heading"><h2 id="acc-${id}-title">${title}</h2><button type="button" class="acc-close" data-close aria-label="Close ${title}" autofocus>×</button></div><div class="acc-dialog-body">${body}</div></div></dialog>`;

export const accommodationMarkup = `
<div class="acc-background" aria-hidden="true"><div class="acc-scene"><span class="acc-banner-cover">Welcome</span></div></div>
<div class="acc-main">
  <header class="acc-hero">
    <p class="acc-eyebrow">Spring Fest <span aria-hidden="true"></span></p>
    <h1>Accommodation</h1>
    <p class="acc-tagline">Stay connected. Make the most of Spring Fest.</p>
  </header>
  <section class="acc-actions" aria-label="Contingent accommodation">
    ${action("join", "Join", "Be a part of a group and stay together at the fest.")}
    ${action("create", "Create", "Form your own group and get accommodation.")}
  </section>
  <nav class="acc-board-list" aria-label="Accommodation information">
    ${board("info", "Info")}
    ${board("rules", "Rules")}
    ${board("faq", "FAQ")}
    ${board("map", "Map")}
  </nav>
</div>
${dialog("join", "Join Contingent", `<p class="acc-status">Registration is not available yet.</p><p>When contingent registration opens, you will be able to join a group to plan your stay together.</p><p>In the meantime, explore the <a href="/maps">campus map</a> or check the accommodation information.</p>`)}
${dialog("create", "Create Contingent", `<p class="acc-status">Registration is not available yet.</p><p>Plan your group size and arrival time before travelling. Contingent creation will require the official accommodation registration service.</p><p>No contingent is created or booking confirmed on this page yet.</p>`)}
${dialog("info", "Accommodation Info", `<article><h3>About Spring Fest</h3><p>Spring Fest, since its inception in 1960, has stood as a celebration of art and culture, with diverse events, performances and visitors from across the country.</p></article><article><h3>Getting to Kharagpur</h3><p>Kharagpur is about 140 km west of Kolkata and is well connected by road and rail. The IIT Kharagpur campus is a short ride from Kharagpur station.</p><p><a href="/maps">Explore the campus map →</a></p></article><article><h3>Accommodation availability</h3><p>Official booking dates, fees and allotment details have not been published on this page yet.</p></article>`)}
${dialog("rules", "Accommodation Rules", `<p>We care about our campus as much as we care about making Spring Fest memorable for everyone.</p><p>Respect the campus and other guests, keep shared spaces clean, and follow instructions from the accommodation team.</p><p class="acc-status">The official accommodation rulebook is awaiting publication.</p>`)}
${dialog("faq", "Frequently Asked Questions", `<details open><summary>When will accommodation registration open?</summary><p>Booking dates have not been announced on this page yet.</p></details><details><summary>Can I stay with my contingent?</summary><p>The contingent options are intended for group stays. Group allotment will depend on the official accommodation policy.</p></details><details><summary>How far is IIT Kharagpur from Kolkata?</summary><p>Kharagpur is about 140 km west of Kolkata and is connected by road and rail.</p></details><details><summary>Where can I find the campus map?</summary><p>Use the Map signboard or <a href="/maps">open the campus map</a>.</p></details>`)}
${dialog("map", "Campus Map", `<p>Explore IIT Kharagpur and plan where to meet your contingent.</p><div class="acc-map"><iframe title="Map of IIT Kharagpur" loading="lazy" data-map-src="https://www.openstreetmap.org/export/embed.html?bbox=87.296%2C22.304%2C87.326%2C22.326&amp;layer=mapnik"></iframe></div><a class="acc-map-link" href="/maps">Open interactive campus map →</a>`)}
`;
