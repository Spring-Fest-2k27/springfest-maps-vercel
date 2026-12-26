// Turns the raw rule lines from the server (hard line breaks, mixed numbering, headings and
// scores all in one list) into rounds of numbered points plus the judging criteria.

const CRITERIA = /^(?:\d+\s*[.)]\s*)?judg?ing\s+criteri(?:a|on)\b(?:\s+includes?)?\s*:?\s*(.*)$/i;
const SCORE = /^(?:[a-z]\.\s*|•\s*)?(.+?)[\s(]*\(\s*(\d+)\s*points?\s*\)+\.?$/i;
const ROUND = /^(?:prelims?|pre[\s-]?finals?|finals?)\b[^.]{0,30}$/i;
const NUMBERED = /^(\d{1,2})\s*[.)](?!\d)[\s.]*(.*)$/;

// long dashes are not used on the site: a number range reads "2 to 5", anything else gets a colon
const withoutDashes = (s) =>
  s.replace(/(\d)\s*[\u2013\u2014]\s*(?=\d)/g, "$1 to ").replace(/\s*[\u2013\u2014]\s*/g, ": ");
const tidy = (s) => s.replace(/\s+/g, " ").replace(/\s+([,.])/g, "$1").trim();
const sentence = (s) => (s === s.toUpperCase() ? s[0] + s.slice(1).toLowerCase() : s);

/** "Equipment: a. One amp b. One mic" or "...: • Logo • Tagline" becomes a lead and its sub-points. */
function splitSubs(text) {
  if (text.includes("•")) {
    const [lead, ...subs] = text.split("•").map(tidy);
    return { text: lead, subs: subs.filter(Boolean) };
  }
  const cuts = [];
  for (let from = 0, code = 97; code < 123; code++) {
    const m = new RegExp(`(?:^|\\s)${String.fromCharCode(code)}\\.\\s`).exec(text.slice(from));
    if (!m) break;
    cuts.push([from + m.index, from + m.index + m[0].length]);
    from += m.index + m[0].length - 1;
  }
  if (cuts.length < 2) return { text: tidy(text), subs: [] };
  return {
    text: tidy(text.slice(0, cuts[0][0])),
    subs: cuts.map(([, start], i) => tidy(text.slice(start, cuts[i + 1]?.[0]))),
  };
}

/** A short label before a colon ("Time limit: 5 minutes") is shown on its own. */
function splitLabel(text) {
  const m = /^([A-Z][A-Za-z ]{2,26})(?::| -(?!.* - ))\s+(\S.*)$/.exec(text);
  return m ? { label: sentence(m[1].trim()), text: m[2] } : { label: "", text };
}

export function parseRules(raw) {
  const rounds = [];
  const criteria = [];
  let note = "";
  let hasCriteria = false;
  let inCriteria = false;
  let item = null;

  const round = (title) => {
    rounds.push({ title, items: [] });
    item = null;
    inCriteria = false;
  };
  const add = (text) => {
    if (!rounds.length) round("");
    item = { text };
    rounds[rounds.length - 1].items.push(item);
    inCriteria = false;
  };
  const addCriterion = (label, points) => {
    const clean = tidy(label).replace(/^[•·]\s*/, "");
    if (clean && !criteria.some((c) => c.label.toLowerCase() === clean.toLowerCase())) {
      criteria.push({ label: clean[0].toUpperCase() + clean.slice(1), points });
    }
  };

  for (const entry of Array.isArray(raw) ? raw : []) {
    withoutDashes(String(entry ?? "")).split("\n").map((l) => l.trim()).filter(Boolean).forEach((line, i) => {
      const heading = CRITERIA.exec(line);
      if (heading) {
        hasCriteria = inCriteria = true;
        item = null;
        heading[1].split("·").forEach((c) => addCriterion(c, 0));
        return;
      }
      const score = SCORE.exec(line);
      if (score && hasCriteria) return addCriterion(score[1], Number(score[2]));
      if (ROUND.test(line)) return round(sentence(line.replace(/\s*:$/, "")));

      const numbered = i === 0 && NUMBERED.exec(line);
      if (numbered) {
        if (numbered[2]) add(numbered[2]);
        return;
      }
      if (inCriteria) {
        if (line.includes("·")) line.split("·").forEach((c) => addCriterion(c, 0));
        else if (note || /[.,]$/.test(line) || line.length > 45 || /^for the /i.test(line)) note += ` ${line}`;
        else addCriterion(line, 0);
        return;
      }
      if (item) item.text += ` ${line}`; // a sentence the server broke over two lines
      else add(line);
    });
  }

  const out = rounds
    .map((r) => ({
      title: r.title,
      items: r.items.map((it) => {
        const { text, subs } = splitSubs(it.text);
        return { ...splitLabel(text), subs };
      }),
    }))
    .filter((r) => r.items.length);
  // a lone word or two is a placeholder, not a rule
  const empty = out.every((r) => r.items.every((it) => !it.subs.length && it.text.length < 20));
  return { rounds: empty ? [] : out, criteria, note: tidy(note) };
}
