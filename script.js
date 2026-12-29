"use strict";
const STORE = "briefready-v1";
const SAMPLES = {
  web: "Hi! We need a website for our bakery. It should have a contact form and a photo gallery, but maybe online ordering later. Make it modern and simple. We will provide the photos. We want it live quickly.",
  mobile: "We want a mobile app for Android and iOS where members can book classes. It must send notifications. It should be user-friendly. Our budget is $5,000 and we need it within 8 weeks.",
  design: "Can you design a logo and a flyer for our cafe? We like something affordable but premium. Please deliver PNG and PDF files by Friday. Two rounds of revisions should be included.",
  software: "We need an inventory system for our warehouse staff. It must include login, search and reports. Not sure about barcode scanning yet. It should be fast and easy to use."
};

/* ---------- Analysis rules ---------- */
const TYPES = [["online store", /\b(online (store|shop)|e-?commerce)\b/i], ["landing page", /\blanding page\b/i],
  ["website", /\b(web ?site|web ?page)\b/i], ["mobile app", /\b(mobile|android|ios) app\b/i],
  ["web app", /\bweb app(lication)?\b/i], ["app", /\bapp\b/i], ["logo", /\blogo\b/i], ["dashboard", /\bdashboard\b/i],
  ["flyer", /\bflyer\b/i], ["poster", /\bposter\b/i], ["brochure", /\bbrochure\b/i], ["banner", /\bbanner\b/i], ["business card", /\bbusiness cards?\b/i],
  ["software system", /\b(software|system|portal|crm|tool)\b/i]];
const FEATURES = /\b(contact form|(photo |image )?gallery|log ?in|sign ?up|payments?|checkout|blog|search|booking|chat(bot)?|online ordering|shopping cart|newsletter|admin panel|notifications?|dashboard|reports?|user accounts?|maps?|booking system|book (classes|appointments))\b/i;
const REQUEST = /\b(need|needs|want|wants|build|create|design|develop|make|redesign|include|includes|should|must|require[sd]?|add|looking for|would like|deliver|fix|update|integrate|provide|send|budget|deadline)\b/i;
const HEDGE = /\b(maybe|might|may|possibly|perhaps|not sure|if possible|something like|thinking about|could be|we could|do you think|not decided|tbd|or so|around|approximately|roughly)\b/i;
const NEGATION = /\b(no|not|don'?t|don’t|without|never|won'?t|won’t)\b/i;
const VAGUE = [
  [/\bmodern\b/i, "the expected visual style"], [/\b(quick(ly)?|soon|asap|urgent(ly)?|fast)\b/i, "an exact deadline or speed target"],
  [/\bsimple\b/i, "what should be included and left out"], [/\b(nice|beautiful|attractive|cool|good|better|great)\b/i, "what a good result looks like, with examples"],
  [/\b(professional|premium|clean)\b/i, "the style, with reference examples"], [/\b(user[- ]friendly|easy to use|intuitive)\b/i, "who the users are and what they must do easily"],
  [/\b(cheap|affordable|reasonable)\b/i, "an actual budget"], [/\b(some|a few|several|various)\b/i, "the exact quantity or list"],
  [/\b(etc|and so on|and more|stuff)\b/i, "the complete list"], [/\bseo[- ]friendly\b/i, "the search goals"], [/\b(responsive|mobile[- ]friendly)\b/i, "which devices and screen sizes must be supported"],
  [/\b(secure|scalable|robust|smooth|seamless)\b/i, "a measurable requirement"], [/\b(minimal|elegant|fresh|sleek|catchy|eye[- ]catching|unique)\b/i, "the look, with reference examples"]
];
/* key, label, pattern that counts as stated, question, checklist group */
const TOPICS = [
  ["pages", "Number of pages", /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)[\s-]+(\w+\s)?pages?\b|\b(single|one)[- ]page\b/i, "How many pages should it include, and what are they?", "w"],
  ["features", "Required features", FEATURES, "What features do you need?", "wa"],
  ["audience", "Target audience", /\b(target (audience|users|customers)|audience (is|are)|aimed at|intended for|designed for|for (our |the )?(\w+ )?(students|customers|kids|children|businesses|patients|staff|employees|members|users)|where (members|customers|users|students) can)\b/i, "Who is the target audience?"],
  ["content", "Content and images", /\b(we|i)('ll| will| can)? (provide|send|supply|share|have)\b.*\b(content|images?|photos?|text|copy)\b|\byou('ll| will| should)? (write|create|source|provide)\b.*\b(content|images?|photos?|text|copy)\b/i, "Who will provide the content and images?"],
  ["budget", "Budget", /(₹|\$|€|£|\b(rs\.?|inr|usd))\s?\d|\d[\d,.]*\s?k?\s?(usd|inr|rupees|dollars|euros|lakhs?)\b|\bbudget\b.*\d/i, "What is your budget?"],
  ["tech", "Technology preferences", /\b(wordpress|shopify|react|angular|vue|node(\.js)?|python|django|php|laravel|flutter|html|css|javascript|wix|webflow|figma)\b/i, "Do you have technology or platform preferences?", "wa"],
  ["done", "Definition of completion", /\b(acceptance criteria|complete when|done when|success criteria|definition of done)\b/i, "How will you decide that the project is complete?"],
  ["deadline", "Exact deadline", /\b(by|before|within|in|due|deadline( is)?:?)\s+(today|tomorrow|(next )?(mon|tues|wednes|thurs|fri|satur|sun)day|\d+\s+(business |working )?(day|week|month)s?|\d{1,2}(st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*|(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}|\d{1,2}[\/-]\d{1,2})/i, "What is the exact deadline?"],
  ["platform", "Target platforms", /\b(android|ios|iphone|windows|mac|linux|browser|web[- ]based)\b/i, "Which platforms or devices must it run on?", "a"],
  ["hosting", "Hosting and domain", /\b(hosting|domain|server)\b/i, "Who will arrange hosting and the domain?", "w"],
  ["brand", "Brand assets and style references", /\b(brand (guide|colou?rs?|guidelines)|our (logo|colou?rs)|reference)\b/i, "Do you have brand colors, a logo or examples you like?", "wad"],
  ["formats", "File formats and sizes", /\b(png|jpe?g|svg|pdf|a[3-6]|\d+\s?x\s?\d+|print[- ]ready)\b/i, "Which file formats and sizes do you need?", "d"],
  ["revisions", "Revision rounds", /\b(\d+|one|two|three|unlimited)\s+(rounds? of )?revisions?\b|\brounds? of revisions\b/i, "How many revision rounds do you expect?"],
  ["support", "Maintenance after delivery", /\b(maintenance|support after|ongoing support|warranty)\b/i, "Do you need support or maintenance after delivery?", "wa"]
];

function analyze(text) {
  // Clauses are exact slices of the request, so every quote stays verbatim.
  const clauses = text.split(/(?<=[.!?])\s+|\n+|;\s*|,?\s+\bbut\b\s+/i).map(s => s.trim()).filter(Boolean);
  const type = (TYPES.find(([, re]) => re.test(text)) || [])[0];
  const confirmed = [], unclear = [], other = [], stated = new Set();
  let typeConfirmed = false;

  clauses.forEach(q => {
    const hedged = HEDGE.test(q), negated = NEGATION.test(q);
    let used = false;
    VAGUE.forEach(([re, ask]) => {
      const m = q.match(re);
      if (m) { unclear.push({ term: m[0], ask, quote: q }); used = true; }
    });
    if (hedged) {
      unclear.push({ term: q.match(HEDGE)[0], ask: "whether this is actually required", quote: q });
      return;
    }
    const hits = TOPICS.filter(t => t[2].test(q) && (!negated || t[0] === "content"));
    const hasType = TYPES.some(([, re]) => re.test(q));
    if (REQUEST.test(q) && (hasType || FEATURES.test(q) || negated) || hits.length || (REQUEST.test(q) && !used)) {
      hits.forEach(t => stated.add(t[0]));
      let label = hits.length ? `Stated: ${hits.map(t => t[1].toLowerCase()).join(", ")}` : "Stated by the client";
      if (negated) label = "Stated limit or exclusion";
      else if (hasType && !typeConfirmed && REQUEST.test(q)) {
        label = `${/^[aeio]/.test(type) ? "An" : "A"} ${type} is requested`;
        typeConfirmed = true;
        const items = [...new Set(q.toLowerCase().match(/\b(logo|flyer|poster|brochure|banner|business cards?)\b/g))];
        if (items.length > 1 && !/website|app|store|page/.test(type)) label = `Requested items: ${items.join(", ")}`;
      }
      confirmed.push(`${label}.\nOriginal quote: "${q}"`);
    } else if (!used) other.push(q);
  });

  const kind = !type || /web|store|page/.test(type) ? "w" : /app|software|dashboard/.test(type) ? "a" : "d";
  const webLike = kind === "w";
  const vagueTime = unclear.some(u => /deadline/.test(u.ask));
  const gaps = TOPICS.filter(t => !stated.has(t[0]) && (!t[4] || t[4].includes(kind))
    && !(t[0] === "pages" && type === "landing page")
    && !(t[0] === "deadline" && vagueTime));

  const questions = gaps.map(t => t[3]);
  unclear.forEach(u => questions.push(`When you say "${u.term}", can you clarify ${u.ask}?`));
  if (vagueTime && !stated.has("deadline")) questions.push("What is the exact deadline?");

  const checklist = [
    webLike ? "Confirm website pages with the client." : "Confirm the scope and screens or items with the client.",
    kind === "d" ? "Confirm sizes, file formats and revision rounds." : "Confirm required features.", "Confirm design and content responsibilities.",
    "Finalize the deadline and acceptance criteria."
  ];
  const name = type ? type.replace(/^./, c => c.toUpperCase()) : "";
  return {
    title: name ? `${name} project brief` : "Project brief (type needs client confirmation)",
    overview: `${type ? `The request mentions ${/^[aeio]/.test(type) ? "an" : "a"} ${type}.` : "The project type needs client confirmation."} Confirmed statements: ${confirmed.length}. Unclear points: ${unclear.length}. Missing topics: ${gaps.length}.`,
    confirmed,
    unclear: unclear.map(u => `"${u.term}": clarify ${u.ask}. Needs client confirmation.\nOriginal quote: "${u.quote}"`),
    missing: gaps.map(t => `${t[1]}: Needs client confirmation.`),
    deliverables: checklist.map(t => ({ text: t, done: false })),
    questions,
    original: text,
    other: other.join("\n")
  };
}

/* ---------- Rendering ---------- */
const SECTIONS = [
  ["overview", "Project title and overview"], ["confirmed", "Confirmed requirements", "Each item quotes the client's words."],
  ["unclear", "Unclear wording", "Needs client confirmation."], ["missing", "Missing information", "Not found in the request. Check it yourself too."],
  ["deliverables", "Deliverables checklist", "Suggested next steps, not client requirements."],
  ["questions", "Questions to ask the client"], ["original", "Original client request"]
];
const $ = id => document.getElementById(id);
let brief = null, timer;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
function field(value, label, onInput, rows = 2) {
  const box = el("textarea", { value, rows });
  box.setAttribute("aria-label", label);
  box.addEventListener("input", () => { onInput(box.value); save(); });
  return box;
}
// Original text with unclear and tentative words marked
function highlight(box, text) {
  const hits = [...VAGUE.map(v => v[0]), HEDGE]
    .flatMap(re => [...text.matchAll(new RegExp(re.source, "gi"))]).sort((a, b) => a.index - b.index);
  let end = 0;
  box.replaceChildren();
  hits.forEach(m => {
    if (m.index < end) return;
    box.append(text.slice(end, m.index), el("mark", { textContent: m[0] }));
    end = m.index + m[0].length;
  });
  box.append(text.slice(end));
}
function renderStats() {
  const done = brief.deliverables.filter(d => d.done).length;
  $("stats").replaceChildren(...[[brief.confirmed.length, "Confirmed"], [brief.unclear.length, "Unclear"],
    [brief.missing.length, "Missing"], [`${done}/${brief.deliverables.length}`, "Deliverables done"]]
    .map(([n, t]) => el("div", {}, el("b", { textContent: n }), t)));
}
function render() {
  $("results").hidden = !brief;
  $("empty").hidden = !!brief;
  $("sections").replaceChildren();
  if (!brief) return;
  renderStats();
  SECTIONS.forEach(([key, heading, hint]) => {
    const copy = el("button", { textContent: "Copy", onclick: () => copyText(sectionText(key, heading)) });
    copy.setAttribute("aria-label", "Copy " + heading);
    const card = el("section", { id: key, className: "card" },
      el("div", { className: "card-head" }, el("h2", { textContent: heading }), copy));
    if (hint) card.append(el("p", { className: "hint", textContent: hint }));

    if (key === "overview") {
      card.append(field(brief.title, "Project title", v => brief.title = v, 1),
        field(brief.overview, "Overview", v => brief.overview = v, 3));
    } else if (key === "original") {
      const marked = el("p", { className: "highlight" });
      highlight(marked, brief.original);
      card.append(field(brief.original, "Original request", v => { brief.original = v; highlight(marked, v); }, 6),
        el("label", { textContent: "Unclear words highlighted" }), marked,
        el("label", { textContent: "Statements not classified (review these)" }),
        field(brief.other, "Unclassified statements", v => brief.other = v, 3));
    } else {
      const isCheck = key === "deliverables";
      brief[key].forEach((item, i) => {
        const row = el("div", { className: "item" });
        if (isCheck) {
          const tick = el("input", { type: "checkbox", checked: item.done, onchange: () => { item.done = tick.checked; save(); renderStats(); } });
          tick.setAttribute("aria-label", "Mark done");
          row.append(tick);
        }
        row.append(field(isCheck ? item.text : item, heading, v => isCheck ? item.text = v : brief[key][i] = v),
          el("button", { className: "remove", textContent: "Remove", onclick: () => { brief[key].splice(i, 1); save(); render(); } }));
        card.append(row);
      });
      if (!brief[key].length) card.append(el("p", { className: "hint", textContent: "Nothing here yet. Add an item if needed." }));
      card.append(el("button", { textContent: "Add item", onclick: () => {
        brief[key].push(isCheck ? { text: "", done: false } : "");
        save(); render();
        const boxes = $(key).querySelectorAll("textarea");
        boxes[boxes.length - 1].focus();
      } }));
    }
    $("sections").append(card);
  });
}

/* ---------- Copy, save, feedback ---------- */
function sectionText(key, heading) {
  let body;
  if (key === "overview") body = `${brief.title}\n${brief.overview}`;
  else if (key === "original") body = brief.original + (brief.other.trim() ? `\n\nUnclassified statements:\n${brief.other}` : "");
  else if (key === "deliverables") body = brief[key].filter(i => i.text.trim()).map(i => `[${i.done ? "x" : " "}] ${i.text}`).join("\n");
  else body = brief[key].filter(t => t.trim()).map(t => "- " + t.replace(/\n/g, "\n  ")).join("\n");
  return `${heading.toUpperCase()}\n${body || "None listed."}`;
}
async function copyText(text) {
  let ok = true;
  try { await navigator.clipboard.writeText(text); }
  catch {
    const temp = el("textarea", { value: text });
    document.body.append(temp);
    temp.select();
    ok = document.execCommand("copy");
    temp.remove();
  }
  toast(ok ? "Copied" : "Copy failed. Select the text and copy it manually.");
}
function toast(message) {
  $("toast").textContent = message;
  $("toast").className = "show";
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $("toast").className = "", 2000);
}
function save() {
  try { localStorage.setItem(STORE, JSON.stringify({ request: $("request").value, brief })); }
  catch { toast("Could not save in this browser."); }
}
function setBusy(busy) {
  $("loading").hidden = !busy;
  document.querySelectorAll("#generate, [data-sample]").forEach(b => b.disabled = busy);
  $("request").readOnly = busy;
}
const fullText = () => SECTIONS.map(([k, h]) => sectionText(k, h)).join("\n\n");

/* ---------- Events ---------- */
$("generate").onclick = () => {
  const text = $("request").value.trim();
  $("error").textContent = !text ? "Paste a client request first, or try a sample."
    : text.split(/\s+/).length < 3 || !/[a-z]/i.test(text) ? "Enter at least three words describing the request." : "";
  if ($("error").textContent) return $("request").focus();
  if (brief && !confirm("Replace the current brief? Your edits will be lost.")) return;
  setBusy(true);
  $("results").hidden = $("empty").hidden = true;
  const stages = ["Reading the request…", "Finding confirmed requirements…", "Flagging unclear words…", "Preparing questions…"];
  let value = 0;
  $("progress").value = 0;
  $("stage").textContent = stages[0];
  timer = setInterval(() => {
    value += 5;
    $("progress").value = value;
    $("stage").textContent = stages[Math.min(3, Math.floor(value / 25))];
    if (value < 100) return;
    clearInterval(timer);
    brief = analyze(text);
    setBusy(false); render(); save();
    $("results").scrollIntoView();
  }, 60);
};
document.querySelectorAll("[data-sample]").forEach(button => button.onclick = () => {
  const current = $("request").value.trim();
  if (current && !Object.values(SAMPLES).includes(current) && !confirm("Replace your request text with this sample?")) return;
  $("request").value = SAMPLES[button.dataset.sample];
  $("error").textContent = "";
  save();
});
$("reset").onclick = () => {
  if (!confirm("Clear the request and the brief?")) return;
  clearInterval(timer); setBusy(false);
  brief = null; $("request").value = ""; $("error").textContent = "";
  try { localStorage.removeItem(STORE); } catch { /* storage unavailable */ }
  render();
};
$("request").oninput = () => { $("error").textContent = ""; save(); };
$("copyAll").onclick = () => copyText(fullText());
$("download").onclick = () => {
  const link = el("a", { href: URL.createObjectURL(new Blob([fullText()], { type: "text/plain" })), download: "project-brief.txt" });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  toast("Download started");
};
$("print").onclick = () => window.print();
window.addEventListener("beforeprint", () => $("printArea").textContent = brief ? fullText() : "No brief has been generated yet.");

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $("theme").textContent = theme === "dark" ? "☀️" : "🌙";
}
let theme = window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
try { theme = localStorage.getItem(STORE + "-theme") || theme; } catch { /* storage unavailable */ }
setTheme(theme);
$("theme").onclick = () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(next);
  try { localStorage.setItem(STORE + "-theme", next); } catch { /* storage unavailable */ }
};

/* Restore the last session */
try {
  const saved = JSON.parse(localStorage.getItem(STORE));
  if (saved) { $("request").value = saved.request || ""; brief = saved.brief; }
  render();
} catch { brief = null; render(); }
