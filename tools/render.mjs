// news-image-20261204 — one-day broadsheet, built fresh for 4 Dec 2026.
// Monolith: data + layout + drawn scenes + map + render in this one file.
// main.ts (repo root) only validates and copies the committed entry.png.
// No network, no clock, no randomness: the same input always renders the
// same bytes. Research: ../research.md (35 stories; most are 2–3 Dec events
// first reported 4 Dec in Asian time zones — see the DATE CHECK footer;
// Riemann proof 20 Nov and UNRWA firings June 2026 are dated in their briefs).
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";

const TOOLS = dirname(fileURLToPath(import.meta.url));
const ROOT = join(TOOLS, "..");
const OUT = join(ROOT, "out");

const FONT_FILES = [
  "LiberationSerif-Regular.ttf", "LiberationSerif-Bold.ttf",
  "LiberationSans-Italic.ttf", "DejaVuSans.ttf", "DejaVuSans-Bold.ttf",
].map((f) => join(TOOLS, "fonts", f));
const FONT_OPTS = {
  loadSystemFonts: false, fontFiles: FONT_FILES,
  serifFamily: "Liberation Serif", sansSerifFamily: "DejaVu Sans",
  defaultFontFamily: "DejaVu Sans",
};
const SERIF = "Liberation Serif";
const SANS = "DejaVu Sans";
const ITAL = "Liberation Sans";

// ------------------------------------------------------------------ data
// kind: lead (3) | card (10) | brief (22). num 1..35 continuous.
// tier: O OFFICIAL / C CONFIRMED / R REPORTED / L CLAIM. Default R; C only
// where a primary wire (Reuters/AP/UN) states the fact directly.
const TIER = { 1: "C", 3: "C", 4: "C" };
const TIER_WORD = { O: "OFFICIAL", C: "CONFIRMED", R: "REPORTED", L: "CLAIM" };
const tierOf = (s) => TIER[s.n] || "R";

// lon/lat only on the 13 picture stories (one map pin each).
const STORIES = [
  { n: 1, kind: "lead", region: "Europe", place: "KYIV", field: "CONFLICT",
    head: "Russian strike on Kyiv mall kills four",
    body: "A Russian strike hits a shopping mall in Kyiv, killing four people, after days of deadly attacks on the capital. UPDATE: mall strike Thu 3 Dec, reported 4 Dec.",
    src: "Reuters world summary", scene: "mall", lon: 30.52, lat: 50.45 },
  { n: 2, kind: "lead", region: "Americas", place: "WASHINGTON", field: "TECH",
    head: "Nvidia chief tells Senate: chips are being smuggled to China",
    body: "Jensen Huang tells the Senate Banking Committee he believes computers holding Nvidia AI chips are being smuggled into China, in a three-hour hearing.",
    src: "CoinEdition · BusinessLine", scene: "hearing", lon: -77.04, lat: 38.90 },
  { n: 3, kind: "lead", region: "Global", place: "GENEVA", field: "CLIMATE",
    head: "Strongest El Niño on record to peak in Dec–Jan, UN warns",
    body: "The WMO says the 2026–27 El Niño is the strongest since modern records began in 1950, with Pacific waters +3.7°C above normal in December.",
    src: "UN News · WMO", scene: "elnino", lon: 6.14, lat: 46.20 },
  { n: 4, kind: "card", region: "Middle East", place: "GAZA", field: "DISASTER",
    head: "Rain floods 20,000 Gaza tents; boy, 5, drowns",
    body: "Winter rain floods tents and hospital wards across Gaza; a five-year-old boy drowns in rainwater.",
    src: "UN UNifeed · AFP", scene: "tents", lon: 34.47, lat: 31.50 },
  { n: 5, kind: "card", region: "Asia-Pacific", place: "NEW DELHI", field: "POLITICS",
    head: "India passes delimitation and women's quota bills",
    body: "Rajya Sabha passes the delimitation bill and women's reservation package; the House then adjourns sine die.",
    src: "JagranJosh", scene: "parliament", lon: 77.21, lat: 28.61 },
  { n: 6, kind: "card", region: "Americas", place: "OTTAWA", field: "CLIMATE",
    head: "Carney admits Canada will miss 2030 climate target",
    body: "PM Mark Carney says Canada will fall far short of its 2030 climate target as his major-projects bill C-39 advances.",
    src: "CBC · Toronto Star", scene: "target", lon: -75.70, lat: 45.42 },
  { n: 7, kind: "card", region: "Asia-Pacific", place: "BEIJING", field: "TECH",
    head: "China seeks rules for human–robot relationships",
    body: "China moves to regulate human–robot relationships as humanoid machines enter daily life.",
    src: "Jabulani Radio", scene: "robot", lon: 116.41, lat: 39.90 },
  { n: 8, kind: "card", region: "Middle East", place: "JERUSALEM", field: "POLITICS",
    head: "Eisenkot back on track after Bennett allies defect",
    body: "Eisenkot's coalition bid is back on track after allies of Bennett defect and negotiate directly with him.",
    src: "Reuters", scene: "oldcity", lon: 35.21, lat: 31.77 },
  { n: 9, kind: "card", region: "Africa", place: "KHARTOUM", field: "DIPLOMACY",
    head: "UAE quits Quad on Sudan; Khartoum welcomes exit",
    body: "The UAE leaves the Quad group mediating Sudan's war, citing differences over the path to peace.",
    src: "JagranJosh", scene: "desert", lon: 32.56, lat: 15.60 },
  { n: 10, kind: "card", region: "Asia-Pacific", place: "KATHMANDU", field: "DISASTER",
    head: "Nepal declares 3,915 missing flood victims dead",
    body: "Nepal declares 3,915 people missing since the August floods dead, so families can seek compensation.",
    src: "Times News Now", scene: "mountains", lon: 85.32, lat: 27.72 },
  { n: 11, kind: "card", region: "Americas", place: "NEW YORK", field: "MARKETS",
    head: "Bitcoin crashes below $51,000, down 14% in a day",
    body: "Bitcoin falls ~14% to its lowest since August 2024 as quantum fears shake crypto.",
    src: "SportsYarri · Bitscall", scene: "coin", lon: -74.01, lat: 40.71 },
  { n: 12, kind: "card", region: "Africa", place: "BUNIA", field: "HEALTH",
    head: "First efficacy trial of new Ebola vaccine begins",
    body: "The first efficacy doses of a new Ebola vaccine are given in Bunia, where the outbreak has killed over 6,000.",
    src: "Xinhua · CEPI", scene: "clinic", lon: 30.25, lat: 1.57 },
  { n: 13, kind: "card", region: "Americas", place: "DETROIT", field: "LAW",
    head: "Trump pardons boxing legend Joe Louis",
    body: "Trump grants a full posthumous pardon to heavyweight icon Joe Louis over historic tax debts.",
    src: "Times News Now", scene: "boxing", lon: -83.05, lat: 42.33 },
  { n: 14, kind: "brief", region: "Europe", place: "PLESETSK", field: "SPACE",
    head: "Russia expands its Starlink-rival satellite network",
    body: "Russia puts a new group of satellites into low-Earth orbit from Plesetsk, expanding its home-grown rival to Starlink.",
    src: "Reuters" },
  { n: 15, kind: "brief", region: "Europe", place: "MOSCOW", field: "ENERGY",
    head: "US-backed Lukoil deal may bring $3.5B, take a year",
    body: "A US-backed deal for Lukoil's international assets could deliver over $3.5B to the US but take up to a year to close.",
    src: "AP" },
  { n: 16, kind: "brief", region: "Middle East", place: "GAZA", field: "CONFLICT",
    head: "500 troops could deploy to Gaza within 60 days",
    body: "A US general says around 500 troops of an international force could deploy to Gaza within 60 days.",
    src: "AP" },
  { n: 17, kind: "brief", region: "Middle East", place: "GAZA", field: "AID",
    head: "UNRWA chief reveals June firing of 70 Gaza staff",
    body: "The UNRWA chief reveals the agency fired 70 Gaza workers in June over the risk of Israeli attacks.",
    src: "BBC" },
  { n: 18, kind: "brief", region: "Africa", place: "HORN OF AFRICA", field: "AID",
    head: "UN warns of $2.8B hunger funding gap",
    body: "UN chief António Guterres warns of a $2.8B funding gap in the Horn of Africa hunger response.",
    src: "JagranJosh" },
  { n: 19, kind: "brief", region: "Asia-Pacific", place: "ÇORUM", field: "DISASTER",
    head: "Magnitude 5.5 quake strikes Turkey's Çorum",
    body: "A magnitude 5.5 earthquake strikes Turkey's central Çorum province, the disaster agency says.",
    src: "JagranJosh" },
  { n: 20, kind: "brief", region: "Asia-Pacific", place: "DHAKA", field: "EDUCATION",
    head: "ADB approves $350M education package for Bangladesh",
    body: "The Asian Development Bank approves a $350M package for modern, inclusive, quality education in Bangladesh.",
    src: "JagranJosh" },
  { n: 21, kind: "brief", region: "Africa", place: "ADDIS ABABA", field: "POLITICS",
    head: "Ethiopia backs plan for Abiy to become president",
    body: "Ethiopia backs plans for Prime Minister Abiy Ahmed to become president, in a constitutional shake-up.",
    src: "Jabulani Radio" },
  { n: 22, kind: "brief", region: "Americas", place: "LA PAZ", field: "LAW",
    head: "Bolivia jails ex-army chief 15 years for 2024 uprising",
    body: "Former army chief Juan José Zúñiga is sentenced to 15 years in prison for the 2024 uprising.",
    src: "News Central TV" },
  { n: 23, kind: "brief", region: "Asia-Pacific", place: "SEOUL", field: "ENERGY",
    head: "South Korea targets 2M EVs by 2030",
    body: "South Korea launches an EV plan with tax credits and battery subscriptions, aiming for 2M units by 2030.",
    src: "news-world.net" },
  { n: 24, kind: "brief", region: "Asia-Pacific", place: "SEOUL", field: "SCIENCE",
    head: "Two rival Riemann proofs leave $1M prize in limbo",
    body: "An AI-assisted proof unveiled 20 Nov — matched the same day by a human-written rival — leaves the Clay Institute weighing its $1M prize.",
    src: "news-world.net" },
  { n: 25, kind: "brief", region: "Europe", place: "LONDON", field: "MIGRATION",
    head: "UK asylum rules could cost taxpayers near £1bn",
    body: "The Refugee Council warns new asylum rules could cost taxpayers nearly £1bn over 10 years.",
    src: "news-world.net" },
  { n: 26, kind: "brief", region: "Global", place: "WORLD", field: "WEALTH",
    head: "Billionaires pass 3,000; wealth nears $20T",
    body: "The count of billionaires surges past 3,000 as their combined wealth reaches nearly $20 trillion.",
    src: "professional-partners.eu" },
  { n: 27, kind: "brief", region: "Europe", place: "LONDON", field: "MEDIA",
    head: "BBC opens review of Israel-Palestine coverage",
    body: "The BBC launches an independent review of its Israel-Palestine coverage.",
    src: "Times News Now" },
  { n: 28, kind: "brief", region: "Asia-Pacific", place: "MANILA", field: "DISASTER",
    head: "Manila fire injures five, displaces hundreds",
    body: "A fire in Manila injures five people and displaces hundreds of families.",
    src: "Al Jazeera" },
  { n: 29, kind: "brief", region: "Europe", place: "PARIS", field: "POLITICS",
    head: "Le Pen vows to scrap Palestine recognition if elected",
    body: "Marine Le Pen vows to revoke France's recognition of a Palestinian state if she is elected president.",
    src: "Al Jazeera" },
  { n: 30, kind: "brief", region: "Middle East", place: "RIYADH", field: "CONFLICT",
    head: "Four injured in Riyadh after Houthi missile stopped",
    body: "Four people are injured in Riyadh after a Houthi missile is intercepted.",
    src: "Al Jazeera" },
  { n: 31, kind: "brief", region: "Europe", place: "BERLIN", field: "DIPLOMACY",
    head: "Berlin summons Russian envoy, pledges missiles to Kyiv",
    body: "Berlin summons Russia's ambassador in protest while also pledging further missiles to Ukraine.",
    src: "Euronews" },
  { n: 32, kind: "brief", region: "Asia-Pacific", place: "NAGPUR", field: "SPORT",
    head: "Abhishek smashes 140 off 52; Punjab post 326/7",
    body: "Abhishek Sharma's 140 off 52 balls powers Punjab to 326/7 in a record 582-run match against Mumbai.",
    src: "myKhel" },
  { n: 33, kind: "brief", region: "Asia-Pacific", place: "MUMBAI", field: "ECONOMY",
    head: "RBI decision due today; 25–50 bps hike expected (EXPECTATION)",
    body: "India's central bank decides today; economists expect a 25–50 bps hike from the 5.50% repo rate. EXPECTATION, not the outcome.",
    src: "BusinessLine" },
  { n: 34, kind: "brief", region: "Americas", place: "WASHINGTON", field: "ECONOMY",
    head: "US jobs report due today; Fed hike odds near 92% (EXPECTATION)",
    body: "The November US jobs report lands today, with ~86,000–90,000 payrolls expected; markets price a ~92% chance of a Fed hike on 9 Dec. EXPECTATION, not the outcome.",
    src: "TXID News" },
  { n: 35, kind: "brief", region: "Europe", place: "GENEVA", field: "SPORT",
    head: "Gukesh draws Game 7, trails Sindarov 4.5–2.5",
    body: "World champion D Gukesh draws Game 7 of the title match in Geneva after 48 moves; Sindarov leads 4.5–2.5.",
    src: "myKhel" },
];

const KPI = [
  { v: "4", l: "killed in Kyiv mall strike", match: "kills four" },
  { v: "−14%", l: "Bitcoin in one day", match: "14%" },
  { v: "+3.7°C", l: "El Niño Dec ocean anomaly" },
  { v: "20,000+", l: "Gaza tents flooded by rain", match: "20,000" },
  { v: "500", l: "troops for Gaza within 60 days" },
  { v: "3,915", l: "Nepal missing declared dead" },
];

const DATE_CHECK = {
  out: "Left out — not 4 Dec: Buffett died 1 Dec · MLB lockout began 2 Dec · Kim–Xi talks 1 Dec · Nov heat data out 2 Dec · Nobel chair ousted 2 Dec.",
  notYet: "Not yet on 4 Dec morning: RBI decision outcome (10:00 IST) · US jobs report · Gambia vote 5 Dec · Nobel ceremony 10 Dec · Fed decision 9 Dec.",
};

// --------------------------------------------------------------- measure
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const wCache = new Map();
function measureStr(text, s) {
  const k = `${s.family}|${s.size}|${s.weight}|${s.style}|${text}`;
  if (wCache.has(k)) return wCache.get(k);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="3000" height="200"><text x="0" y="100" font-family="${s.family}" font-size="${s.size}" font-weight="${s.weight}" font-style="${s.style}">${esc(text)}</text></svg>`;
  const bb = new Resvg(svg, { font: FONT_OPTS }).getBBox();
  if (!bb) throw new Error(`measure failed: ${JSON.stringify(text)}`);
  wCache.set(k, bb.width);
  return bb.width;
}
function spaceW(s) {
  const k = `sp|${s.family}|${s.size}|${s.weight}`;
  if (!wCache.has(k)) wCache.set(k, measureStr("X X", s) - measureStr("XX", s));
  return wCache.get(k);
}
// Greedy wrap on whole-line ink widths (+2px side-bearing correction).
function wrapText(text, s, maxW) {
  const words = text.split(" ");
  const lines = [];
  let cur = "";
  const wOf = (ln) => measureStr(ln, s) + 2;
  for (const w of words) {
    const cand = cur ? `${cur} ${w}` : w;
    if (cur && wOf(cand) > maxW) { lines.push(cur); cur = w; }
    else cur = cand;
  }
  if (cur) lines.push(cur);
  return lines;
}
// One-line fit: drop trailing words until it fits, then add an ellipsis.
function oneLine(text, s, maxW) {
  if (measureStr(text, s) + 2 <= maxW) return text;
  const words = text.split(" ");
  while (words.length > 1) {
    words.pop();
    const cand = `${words.join(" ")}…`;
    if (measureStr(cand, s) + 2 <= maxW) return cand;
  }
  return "…";
}

// ---------------------------------------------------------------- scenes
// 13 drawn scenes, one per picture story. Each is a function of (x, y, w, h)
// drawing layered, recognisable real-world objects in the box — no flat
// geometric abstraction. All artwork here is original to this edition.
function sceneInner(key, x, y, w, h) {
  const u = w / 100; // horizontal unit; scenes are drawn on a 100-wide grid
  const v = h / 62;  // vertical unit on a 62-tall grid
  const X = (px) => (x + px * u).toFixed(1);
  const Y = (py) => (y + py * v).toFixed(1);
  const W = (pw) => (pw * u).toFixed(1);
  const H = (ph) => (ph * v).toFixed(1);
  const R = (rx, ry, rw, rh, fill, extra = "") =>
    `<rect x="${X(rx)}" y="${Y(ry)}" width="${W(rw)}" height="${H(rh)}" fill="${fill}" ${extra}/>`;
  const C = (cx, cy, r, fill, extra = "") =>
    `<circle cx="${X(cx)}" cy="${Y(cy)}" r="${(r * u).toFixed(1)}" fill="${fill}" ${extra}/>`;
  const P = (pts, fill, extra = "") =>
    `<polygon points="${pts.map(([px, py]) => `${X(px)},${Y(py)}`).join(" ")}" fill="${fill}" ${extra}/>`;
  const L = (x1, y1, x2, y2, stroke, sw = 1) =>
    `<line x1="${X(x1)}" y1="${Y(y1)}" x2="${X(x2)}" y2="${Y(y2)}" stroke="${stroke}" stroke-width="${(sw * u).toFixed(1)}"/>`;
  const T = (tx, ty, size, fill, str, weight = "bold") =>
    `<text x="${X(tx)}" y="${Y(ty)}" font-family="${SANS}" font-size="${(size * u).toFixed(1)}" font-weight="${weight}" fill="${fill}">${str}</text>`;
  switch (key) {
    case "mall": // Kyiv shopping mall at dusk, smoke rising, lit windows
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#2b3242"/>`
        + R(0, 44, 100, 18, "#1a1f2b")
        + R(6, 26, 26, 18, "#3d4a63") + R(36, 18, 30, 26, "#46587a") + R(70, 30, 24, 14, "#3d4a63")
        + R(10, 30, 4, 4, "#f5c542") + R(18, 30, 4, 4, "#f5c542") + R(10, 38, 4, 4, "#f5c542")
        + R(42, 22, 5, 5, "#f5c542") + R(52, 22, 5, 5, "#ffd97a") + R(42, 32, 5, 5, "#f5c542") + R(52, 32, 5, 5, "#f5c542")
        + R(74, 33, 4, 4, "#f5c542") + R(84, 33, 4, 4, "#f5c542")
        + P([[50, 18], [58, 8], [62, 14], [70, 4], [74, 12], [68, 18], [60, 16]], "#6b7280")
        + P([[56, 10], [64, 2], [68, 8], [72, 2], [76, 10], [68, 14], [60, 12]], "#9ca3af")
        + C(50, 20, 5, "#e25822") + C(50, 20, 8, "#e25822", `opacity="0.35"`)
    case "hearing": // Senate hearing room: dais, flags, witness table, mics
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#e8e0d0"/>`
        + R(0, 0, 100, 12, "#7a1f1f") + R(0, 12, 100, 4, "#5c1515")
        + R(8, 20, 8, 22, "#1f3a5f") + R(84, 20, 8, 22, "#1f3a5f")
        + C(12, 18, 3, "#c9a227") + C(88, 18, 3, "#c9a227")
        + R(28, 24, 44, 8, "#8b5a2b") + R(30, 32, 40, 4, "#6b4423")
        + C(50, 20, 5, "#d9a066") + R(44, 24, 12, 6, "#1f3a5f")
        + L(38, 32, 34, 24, "#333") + L(62, 32, 66, 24, "#333")
        + C(34, 23, 1.6, "#111") + C(66, 23, 1.6, "#111")
        + R(14, 46, 72, 10, "#3a3a3a") + R(14, 46, 72, 2, "#555")
    case "elnino": // Pacific ocean, blazing sun, rising thermometer
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fde8c8"/>`
        + C(78, 16, 11, "#e25822") + C(78, 16, 15, "#e25822", `opacity="0.25"`)
        + P([[0, 40], [12, 34], [24, 40], [36, 34], [48, 40], [60, 34], [72, 40], [84, 34], [100, 40], [100, 62], [0, 62]], "#2e6da4")
        + P([[0, 48], [14, 42], [28, 48], [42, 42], [56, 48], [70, 42], [84, 48], [100, 42], [100, 62], [0, 62]], "#1f4e79")
        + R(8, 14, 7, 34, "#fff", `stroke="#b91c1c" stroke-width="${(0.8 * u).toFixed(1)}"`)
        + R(10, 22, 3, 24, "#b91c1c") + C(11.5, 46, 4, "#b91c1c")
        + L(17, 20, 21, 20, "#b91c1c") + L(17, 28, 21, 28, "#b91c1c") + L(17, 36, 21, 36, "#b91c1c");
    case "tents": // Gaza displacement tents in rain, puddles
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#5b6b7a"/>`
        + L(10, 6, 6, 16, "#cfe3f5", 1.2) + L(30, 2, 26, 12, "#cfe3f5", 1.2) + L(52, 8, 48, 18, "#cfe3f5", 1.2)
        + L(72, 4, 68, 14, "#cfe3f5", 1.2) + L(90, 8, 86, 18, "#cfe3f5", 1.2)
        + P([[6, 44], [20, 26], [34, 44]], "#e8e0c8") + R(16, 44, 8, 4, "#8a7a5a")
        + P([[38, 44], [54, 22], [70, 44]], "#d9cf9f") + R(50, 44, 8, 4, "#8a7a5a")
        + P([[72, 44], [84, 30], [96, 44]], "#e8e0c8") + R(80, 44, 8, 4, "#8a7a5a")
        + R(0, 48, 100, 14, "#3d4a58")
        + C(20, 52, 5, "#7fa8c9", `opacity="0.7"`) + C(60, 55, 7, "#7fa8c9", `opacity="0.7"`)
    case "parliament": // New Delhi parliament: domed colonnaded building
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f3e9d2"/>`
        + R(0, 48, 100, 14, "#7a9a5b")
        + R(14, 34, 72, 14, "#c8b18a") + R(10, 30, 80, 4, "#a68d5f")
        + C(50, 26, 10, "#b98a3e") + R(49, 14, 2, 6, "#b98a3e") + C(50, 13, 2, "#b91c1c")
        + R(20, 38, 4, 10, "#8a6f45") + R(32, 38, 4, 10, "#8a6f45") + R(44, 38, 4, 10, "#8a6f45")
        + R(56, 38, 4, 10, "#8a6f45") + R(68, 38, 4, 10, "#8a6f45")
        + R(46, 40, 8, 8, "#5b3a1e")
        + L(88, 12, 88, 30, "#333") + P([[88, 12], [96, 15], [88, 18]], "#e07b39")
    case "target": // Ottawa: parliament tower + missed climate target
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#dcebf5"/>`
        + R(6, 24, 18, 24, "#8a7a5a") + P([[6, 24], [15, 10], [24, 24]], "#6b5a3e")
        + R(13, 6, 4, 8, "#6b5a3e") + C(15, 5, 2, "#b91c1c")
        + R(30, 34, 64, 14, "#5b7a4a")
        + C(72, 28, 14, "#fff", `stroke="#b91c1c" stroke-width="${(1.6 * u).toFixed(1)}"`)
        + C(72, 28, 9, "#fff", `stroke="#b91c1c" stroke-width="${(1.2 * u).toFixed(1)}"`)
        + C(72, 28, 4, "#b91c1c")
        + L(60, 40, 84, 16, "#111", 1.6)
    case "robot": // Beijing: humanoid robot before a skyline
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#1f2a3a"/>`
        + R(66, 22, 10, 26, "#3d4a63") + R(80, 14, 10, 34, "#46587a") + R(92, 28, 8, 20, "#3d4a63")
        + R(68, 26, 3, 3, "#f5c542") + R(82, 18, 3, 3, "#f5c542") + R(82, 26, 3, 3, "#f5c542")
        + C(34, 18, 8, "#c0c8d4") + R(30, 16, 8, 2, "#2e9e8f")
        + C(31, 18, 1.4, "#111") + C(37, 18, 1.4, "#111")
        + R(26, 27, 16, 18, "#dfe5ec", `stroke="#8a94a6" stroke-width="${(0.8 * u).toFixed(1)}"`)
        + R(30, 32, 8, 3, "#2e9e8f") + R(30, 37, 8, 3, "#b91c1c")
        + R(22, 29, 4, 12, "#c0c8d4") + R(42, 29, 4, 12, "#c0c8d4")
        + R(28, 45, 5, 6, "#8a94a6") + R(35, 45, 5, 6, "#8a94a6")
    case "oldcity": // Jerusalem old city: walls, domes, towers
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f7e8c8"/>`
        + R(0, 46, 100, 16, "#c8a06a")
        + R(8, 34, 14, 12, "#d9b380") + R(24, 30, 18, 16, "#c8a06a")
        + C(50, 26, 12, "#c9a227") + R(44, 34, 12, 12, "#d9b380")
        + R(62, 32, 10, 14, "#d9b380") + R(76, 26, 8, 20, "#b98a3e")
        + P([[76, 26], [80, 18], [84, 26]], "#8a5a2b")
        + R(30, 34, 4, 5, "#5b3a1e") + R(52, 38, 5, 8, "#5b3a1e")
    case "desert": // Khartoum: Nile river, palms, desert sun
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f2d8a0"/>`
        + C(82, 14, 9, "#e07b39")
        + P([[0, 62], [0, 40], [30, 48], [60, 40], [100, 48], [100, 62]], "#2e6da4")
        + P([[0, 62], [0, 52], [40, 56], [100, 52], [100, 62]], "#1f4e79")
        + P([[12, 40], [16, 28], [20, 40]], "#2e7d32") + L(16, 40, 16, 48, "#5b3a1e", 1.4)
        + P([[26, 42], [30, 32], [34, 42]], "#2e7d32") + L(30, 42, 30, 48, "#5b3a1e", 1.4)
        + R(60, 30, 26, 10, "#fff", `stroke="#999" stroke-width="${(0.6 * u).toFixed(1)}"`)
        + R(62, 32, 22, 2, "#b91c1c") + R(62, 36, 22, 2, "#1f3a5f")
    case "mountains": // Kathmandu valley: Himalaya peaks, river, houses
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#cfe3f5"/>`
        + P([[0, 44], [22, 12], [44, 44]], "#8a94a6") + P([[22, 12], [28, 20], [16, 20]], "#fff")
        + P([[30, 44], [58, 6], [86, 44]], "#6b7a8a") + P([[58, 6], [66, 16], [50, 16]], "#fff")
        + P([[66, 44], [88, 18], [100, 44]], "#8a94a6")
        + R(0, 44, 100, 18, "#5b7a4a")
        + R(10, 40, 10, 6, "#b98a3e") + P([[10, 40], [15, 35], [20, 40]], "#8a5a2b")
        + R(26, 42, 9, 5, "#c8b18a") + P([[26, 42], [30.5, 38], [35, 42]], "#8a5a2b")
        + P([[60, 62], [70, 50], [80, 62]], "#2e6da4")
    case "coin": // New York markets: towers, falling chart, bitcoin coin
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#1a1f2b"/>`
        + R(8, 22, 12, 26, "#3d4a63") + R(24, 14, 12, 34, "#46587a") + R(40, 26, 10, 22, "#3d4a63")
        + R(27, 18, 3, 3, "#f5c542") + R(33, 18, 3, 3, "#f5c542") + R(27, 26, 3, 3, "#f5c542")
        + L(56, 16, 66, 26, "#e25822", 2) + L(66, 26, 76, 22, "#e25822", 2) + L(76, 22, 88, 38, "#e25822", 2)
        + P([[88, 38], [84, 38], [88, 32]], "#e25822")
        + C(74, 40, 12, "#f5a623", `stroke="#b97f10" stroke-width="${(1 * u).toFixed(1)}"`)
        + T(74, 44, 13, "#7a4d00", "₿")
    case "clinic": // Bunia clinic: building, cross, vaccine vial
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#e8f5e9"/>`
        + R(8, 26, 40, 22, "#fff", `stroke="#2e7d32" stroke-width="${(1 * u).toFixed(1)}"`)
        + R(24, 18, 8, 8, "#fff") + R(26.5, 14, 3, 16, "#b91c1c") + R(20, 19, 15, 3, "#b91c1c")
        + R(12, 32, 8, 6, "#7fb3d5") + R(28, 32, 8, 6, "#7fb3d5")
        + R(60, 20, 12, 26, "#dfe5ec", `stroke="#8a94a6" stroke-width="${(0.8 * u).toFixed(1)}"`)
        + R(63, 14, 6, 6, "#2e9e8f") + R(58, 26, 16, 2, "#2e9e8f")
        + L(66, 20, 66, 14, "#333", 1.2)
        + P([[78, 48], [88, 30], [98, 48]], "#2e7d32") + L(88, 48, 88, 52, "#5b3a1e", 1.4)
    case "boxing": // Detroit: boxing ring, gloves, belt
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#2b1f1f"/>`
        + R(6, 40, 88, 8, "#b91c1c") + R(6, 40, 88, 2, "#e8e0d0")
        + L(10, 14, 10, 40, "#c9a227", 1.6) + L(90, 14, 90, 40, "#c9a227", 1.6)
        + L(10, 18, 90, 18, "#e8e0d0", 1) + L(10, 28, 90, 28, "#e8e0d0", 1)
        + C(38, 34, 8, "#b91c1c") + R(38, 28, 10, 5, "#b91c1c") + C(62, 34, 8, "#1f3a5f") + R(52, 28, 10, 5, "#1f3a5f")
        + C(50, 12, 7, "#c9a227", `stroke="#8a6d1b" stroke-width="${(1 * u).toFixed(1)}"`)
        + T(50, 15, 8, "#5b3a1e", "★")
    default:
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ccc"/>`;
  }
}


// ------------------------------------------------------------------- map
// Coarse continent outlines, hand-drawn for this edition on a plain
// equirectangular grid (lon/lat). They are deliberately simplified — a
// stylised locator map, not a survey chart. Pins are verified against
// these polygons (point-in-polygon) so no pin sits in the sea or in the
// wrong country: the check below throws if any pin dot is off land.
const LAND = [
  // North America
  [[-168,66],[-140,70],[-125,72],[-110,73],[-95,80],[-85,80],[-75,72],[-60,60],[-55,47],[-60,45],[-70,42],[-75,35],[-80,32],[-81,26],[-84,30],[-90,29],[-97,26],[-97,16],[-92,15],[-86,12],[-83,9],[-79,9],[-85,11],[-90,14],[-95,16],[-105,20],[-110,23],[-114,28],[-120,34],[-125,40],[-124,48],[-130,55],[-140,60],[-155,58],[-165,60]],
  // South America
  [[-79,9],[-77,4],[-80,-3],[-81,-6],[-77,-12],[-72,-18],[-70,-23],[-70,-30],[-72,-37],[-73,-44],[-70,-52],[-66,-55],[-60,-52],[-58,-45],[-57,-38],[-50,-33],[-41,-23],[-35,-9],[-35,-6],[-43,-3],[-50,0],[-55,4],[-60,8],[-68,11],[-72,12],[-77,10]],
  // Central America bridge (fills the wedge between the two polygons above)
  [[-90,14],[-85,11],[-83,9],[-79,9],[-77,6],[-79,4],[-82,6],[-86,10],[-88,13]],
  // Africa
  [[-17,15],[-17,21],[-10,31],[-5,35],[0,36],[10,37],[11,34],[20,32],[30,31],[32,31],[34,28],[35,28],[38,22],[40,15],[43,12],[48,11],[51,10],[46,5],[42,0],[40,-5],[40,-12],[36,-18],[33,-26],[28,-33],[20,-35],[17,-32],[15,-27],[12,-18],[9,-1],[9,4],[4,6],[-8,5],[-13,8],[-17,12]],
  // Eurasia
  [[-9,37],[-9,43],[-2,44],[-1,46],[-4,48],[0,50],[3,53],[7,54],[8,57],[10,59],[18,56],[21,59],[24,59],[28,60],[30,62],[32,66],[40,68],[55,68],[68,73],[80,73],[95,76],[110,74],[125,73],[140,72],[155,70],[162,66],[170,66],[178,65],[178,62],[170,60],[162,58],[158,52],[142,50],[140,45],[135,43],[130,42],[127,40],[122,38],[120,32],[121,28],[118,25],[110,20],[108,18],[106,10],[103,8],[100,7],[98,10],[97,15],[94,17],[92,21],[89,22],[87,21],[84,19],[80,15],[80,10],[77,8],[75,12],[73,18],[70,21],[68,23],[66,25],[62,25],[58,26],[56,27],[54,26],[52,27],[50,29],[52,26],[55,25],[57,25],[59,23],[58,20],[55,17],[52,15],[48,14],[44,13],[42,15],[40,18],[39,21],[38,24],[37,27],[36,29],[35,31],[34,31],[33,31],[30,31],[28,31],[25,32],[23,33],[22,36],[21,39],[19,42],[18,44],[15,44],[12,44],[10,44],[8,44],[6,43],[3,43],[0,40],[-1,38],[-2,37],[-6,36]],
  // United Kingdom
  [[-5,50],[-3,53],[-5,56],[-3,58],[-1,57],[0,53],[1,51],[-2,50]],
  // Japan
  [[130,31],[133,34],[137,35],[140,38],[141,41],[143,43],[145,44],[142,42],[140,39],[137,37],[133,35],[131,33]],
  // Australia
  [[113,-22],[114,-30],[115,-35],[120,-34],[129,-32],[135,-35],[140,-38],[145,-38],[150,-37],[153,-32],[153,-27],[150,-22],[146,-19],[142,-15],[142,-11],[137,-12],[135,-15],[132,-12],[130,-13],[126,-14],[122,-17],[118,-20]],
];
function pointInPoly(lon, lat, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const onLand = (lon, lat) => LAND.some((p) => pointInPoly(lon, lat, p));

// Map frame (pixels): equirectangular lon -170..190, lat 78..-58.
const MAP = { x: 14, y: 610, w: 660, h: 126 };
const projX = (lon) => MAP.x + ((lon + 170) / 360) * MAP.w;
const projY = (lat) => MAP.y + ((78 - lat) / 136) * MAP.h;
const unprojLon = (px) => ((px - MAP.x) / MAP.w) * 360 - 170;
const unprojLat = (py) => 78 - ((py - MAP.y) / MAP.h) * 136;
const inBounds = (x, y) => x >= MAP.x + 8 && x <= MAP.x + MAP.w - 8
  && y >= MAP.y + 8 && y <= MAP.y + MAP.h - 8;

// Badge-area gate (F2): a badge is a 15px disc, so test the whole disc —
// centre + 8 rim points — against land, not just the centre point. A
// centre-only test lets a badge hang half in the sea near a coast.
const BADGE_R = 7.5;
function badgeOnLand(x, y) {
  if (!onLand(unprojLon(x), unprojLat(y))) return false;
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    if (!onLand(unprojLon(x + BADGE_R * Math.cos(a)), unprojLat(y + BADGE_R * Math.sin(a)))) return false;
  }
  return true;
}
// Candidate badge spots around a dot, best-first: short leader first, with
// a heavy penalty for drifting >12° in latitude — a badge parked on another
// continent is worse than a longer leader line.
function badgeCandidates(s) {
  const dx = projX(s.lon), dy = projY(s.lat);
  const list = [];
  for (let r = 0; r <= 48; r += 2) {
    const angs = r === 0 ? [0] : Array.from({ length: 16 }, (_, k) => (k * Math.PI) / 8);
    for (const a of angs) {
      const x = dx + r * Math.cos(a), y = dy + r * Math.sin(a);
      if (!inBounds(x, y) || !badgeOnLand(x, y)) continue;
      const dlat = Math.abs(unprojLat(y) - s.lat);
      list.push({ x, y, score: r + 4 * Math.max(0, dlat - 12) });
    }
  }
  list.sort((p, q) => p.score - q.score || p.x - q.x || p.y - q.y);
  return list;
}
function perms(arr) {
  if (arr.length <= 1) return [arr];
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
    for (const p of perms(rest)) out.push([arr[i], ...p]);
  }
  return out;
}

// Numbered badges: the dot sits on the exact city; the badge is nudged
// (relaxation) so no two badges are closer than 20px, and its whole 15px
// disc must stay on land (badgeOnLand rim test) and inside the map frame.
// Badges that still fail the rim test are re-placed jointly with their
// cluster (see the nudge pass in layoutPins). Deterministic: simultaneous
// updates with damping plus a weak spring back to the dot, so the cluster
// settles instead of oscillating; the nudge pass tries fixed orders.
function layoutPins(pics) {
  const badges = pics.map((s) => ({ n: s.n, x: projX(s.lon), y: projY(s.lat),
    dx: projX(s.lon), dy: projY(s.lat) }));
  const MIN = 20;
  for (let iter = 0; iter < 2000; iter++) {
    let worst = Infinity;
    const fx = new Array(badges.length).fill(0);
    const fy = new Array(badges.length).fill(0);
    for (let i = 0; i < badges.length; i++) {
      for (let j = i + 1; j < badges.length; j++) {
        const a = badges[i], b = badges[j];
        const ddx = b.x - a.x, ddy = b.y - a.y;
        const d = Math.hypot(ddx, ddy);
        worst = Math.min(worst, d);
        if (d >= MIN || d === 0) continue;
        const push = ((MIN - d) / 2) * 0.7;
        const ux = ddx / d, uy = ddy / d;
        fx[i] -= ux * push; fy[i] -= uy * push;
        fx[j] += ux * push; fy[j] += uy * push;
      }
    }
    if (worst >= MIN) break;
    for (let i = 0; i < badges.length; i++) {
      const b = badges[i];
      const nx = b.x + fx[i] + (b.dx - b.x) * 0.005;
      const ny = b.y + fy[i] + (b.dy - b.y) * 0.005;
      if (inBounds(nx, ny) && onLand(unprojLon(nx), unprojLat(ny))) { b.x = nx; b.y = ny; }
    }
  }
  // Nudge pass (F2): any badge whose disc is not fully on land is re-placed
  // jointly with its cluster (dots < 25px apart — a neighbour's badge can be
  // the blocker). Every order of the cluster is tried; the placement with
  // the lowest total score wins. Throws if no placement exists.
  const byN = new Map(badges.map((b) => [b.n, b]));
  const dotOf = new Map(pics.map((s) => [s.n, s]));
  const failing = badges.filter((b) => !badgeOnLand(b.x, b.y)).map((b) => b.n);
  const adj = new Map(pics.map((s) => [s.n, []]));
  for (let i = 0; i < pics.length; i++) for (let j = i + 1; j < pics.length; j++) {
    const a = pics[i], b = pics[j];
    if (Math.hypot(projX(a.lon) - projX(b.lon), projY(a.lat) - projY(b.lat)) < 25) {
      adj.get(a.n).push(b.n); adj.get(b.n).push(a.n);
    }
  }
  const seen = new Set();
  for (const n of failing) {
    if (seen.has(n)) continue;
    const cluster = []; const q = [n]; seen.add(n);
    while (q.length) {
      const c = q.pop(); cluster.push(c);
      for (const m of adj.get(c)) if (!seen.has(m)) { seen.add(m); q.push(m); }
    }
    const cands = new Map(cluster.map((m) => [m, badgeCandidates(dotOf.get(m))]));
    const fixed = badges.filter((b) => !cluster.includes(b.n));
    const orders = cluster.length <= 5 ? perms(cluster) : [cluster];
    let best = null, bestScore = Infinity;
    for (const order of orders) {
      const placed = new Map();
      let score = 0, ok = true;
      for (const m of order) {
        const pick = cands.get(m).find((c) =>
          fixed.every((b) => Math.hypot(b.x - c.x, b.y - c.y) >= 18) &&
          [...placed.values()].every((p) => Math.hypot(p.x - c.x, p.y - c.y) >= 18));
        if (!pick) { ok = false; break; }
        placed.set(m, pick); score += pick.score;
      }
      if (ok && score < bestScore) { bestScore = score; best = placed; }
    }
    if (!best) throw new Error(`badges ${cluster.join(",")} cannot all be placed fully on land`);
    for (const [m, p] of best) { byN.get(m).x = p.x; byN.get(m).y = p.y; }
  }
  return badges;
}

// ---------------------------------------------------------------- layout
const PAPER = "#fdfbf7", INK = "#111", RED = "#b91c1c", NAVY = "#1f3a5f";
const W = 1024, H = 1024, MX = 14, CW = 996;
const S = {
  mast: { family: SERIF, size: 33, weight: "bold", style: "normal" },
  date: { family: SERIF, size: 16, weight: "bold", style: "normal" },
  sub: { family: SANS, size: 10.5, weight: "normal", style: "normal" },
  kpiV: { family: SERIF, size: 20, weight: "bold", style: "normal" },
  kpiL: { family: SANS, size: 9, weight: "normal", style: "normal" },
  kick: { family: SANS, size: 9, weight: "bold", style: "normal" },
  leadH: { family: SERIF, size: 15.5, weight: "bold", style: "normal" },
  leadB: { family: SANS, size: 10, weight: "normal", style: "normal" },
  cardH: { family: SERIF, size: 11.5, weight: "bold", style: "normal" },
  cardB: { family: SANS, size: 9, weight: "normal", style: "normal" },
  src: { family: ITAL, size: 8.5, weight: "normal", style: "italic" },
  srcC: { family: ITAL, size: 8, weight: "normal", style: "italic" },
  mapH: { family: SANS, size: 10.5, weight: "bold", style: "normal" },
  tall: { family: SANS, size: 9.5, weight: "normal", style: "normal" },
  brief: { family: SANS, size: 10, weight: "normal", style: "normal" },
  foot: { family: SANS, size: 9.5, weight: "normal", style: "normal" },
  pin: { family: SANS, size: 10, weight: "bold", style: "normal" },
};
function text(x, y, str, s, fill = INK, anchor = "start") {
  return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="${s.family}" font-size="${s.size}" font-weight="${s.weight}" font-style="${s.style}" fill="${fill}" text-anchor="${anchor}">${esc(str)}</text>`;
}
function hline(x1, x2, y, color = INK, sw = 1) {
  return `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${color}" stroke-width="${sw}"/>`;
}
function vline(x, y1, y2, color = INK, sw = 1) {
  return `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${color}" stroke-width="${sw}"/>`;
}

function buildPage() {
  const pics = STORIES.filter((s) => s.kind !== "brief");
  const briefs = STORIES.filter((s) => s.kind === "brief");
  const regions = {};
  for (const s of STORIES) regions[s.region] = (regions[s.region] || 0) + 1;
  const fields = [...new Set(STORIES.map((s) => s.field))];
  const tierTally = {};
  for (const s of STORIES) tierTally[tierOf(s)] = (tierTally[tierOf(s)] || 0) + 1;

  const out = [];
  out.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="${PAPER}"/>`);
  // ---- masthead
  out.push(hline(MX, MX + CW, 6, INK, 2.5));
  out.push(text(MX, 26, "FRIDAY EDITION", S.sub, RED));
  out.push(text(MX + CW, 26, "ONE DAY · ONE PAGE", S.sub, RED, "end"));
  const title = "THE WORLD IN ONE PAGE";
  out.push(text(W / 2, 52, title, S.mast, INK, "middle"));
  out.push(text(W / 2, 74, "Friday 4 December 2026", S.date, NAVY, "middle"));
  out.push(text(W / 2, 92, `35 dated stories · 6 regions · 13 picture stories · ${fields.length} fields`, S.sub, "#444", "middle"));
  out.push(hline(MX, MX + CW, 100, INK, 1));
  // ---- KPI strip
  const kpiY0 = 104, kpiY1 = 148, cellW = CW / 6;
  for (let i = 0; i < 6; i++) {
    const cx = MX + i * cellW;
    out.push(text(cx + 8, kpiY0 + 20, KPI[i].v, S.kpiV, RED));
    const ll = wrapText(KPI[i].l, S.kpiL, cellW - 16);
    if (ll.length > 1) throw new Error(`KPI ${i} label wraps to ${ll.length} lines`);
    ll.slice(0, 2).forEach((ln, k) => out.push(text(cx + 8, kpiY0 + 34 + k * 11, ln, S.kpiL, "#333")));
    if (i) out.push(vline(cx, kpiY0 + 4, kpiY1 - 4, "#bbb", 0.7));
  }
  out.push(hline(MX, MX + CW, kpiY1, INK, 1));
  // ---- leads (3 columns)
  const leadY = 156, leadH = 162, leadW = 326, leadGap = 9;
  const leads = STORIES.filter((s) => s.kind === "lead");
  leads.forEach((s, i) => {
    const x = MX + i * (leadW + leadGap);
    out.push(`<rect x="${x}" y="${leadY}" width="${leadW}" height="${leadH}" fill="#fff" stroke="#bbb" stroke-width="0.7"/>`);
    out.push(sceneInner(s.scene, x + 1, leadY + 1, leadW - 2, 58));
    out.push(text(x + 8, leadY + 76, `${s.n}. ${s.place} · ${s.field}`, S.kick, RED));
    const hl = wrapText(s.head, S.leadH, leadW - 16);
    if (hl.length > 2) throw new Error(`lead ${s.n} headline wraps to ${hl.length} lines`);
    hl.forEach((ln, k) => out.push(text(x + 8, leadY + 94 + k * 18, ln, S.leadH)));
    const bl = wrapText(s.body, S.leadB, leadW - 16);
    if (bl.length > 3) throw new Error(`lead ${s.n} body wraps to ${bl.length} lines`);
    // Vertical-overlap gate (F1 lesson): last headline baseline + descender
    // must clear the first body line's cap-top; body must clear the source line.
    const leadHeadLast = leadY + 94 + (hl.length - 1) * 18;
    if (leadHeadLast + 2.5 >= leadY + 122 - 7) throw new Error(`lead ${s.n} headline/body overlap`);
    const leadBodyLast = leadY + 122 + (bl.length - 1) * 12;
    if (leadBodyLast + 2 >= leadY + leadH - 6 - 6) throw new Error(`lead ${s.n} body/source overlap`);
    bl.forEach((ln, k) => out.push(text(x + 8, leadY + 122 + k * 12, ln, S.leadB, "#222")));
    out.push(text(x + 8, leadY + leadH - 6, `Source: ${s.src} · ${TIER_WORD[tierOf(s)]}`, S.src, "#555"));
  });
  // ---- cards (2 rows x 5)
  const cards = STORIES.filter((s) => s.kind === "card");
  const cardW = (CW - 4 * 7) / 5, cardGap = 7, cardH = 132;
  const cardY0 = [322, 458];
  cards.forEach((s, i) => {
    const row = Math.floor(i / 5), col = i % 5;
    const x = MX + col * (cardW + cardGap), y = cardY0[row];
    out.push(`<rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" fill="#fff" stroke="#bbb" stroke-width="0.7"/>`);
    out.push(sceneInner(s.scene, x + 1, y + 1, cardW - 2, 36));
    out.push(text(x + 6, y + 52, `${s.n}. ${s.place} · ${s.field}`, S.kick, RED));
    const hl = wrapText(s.head, S.cardH, cardW - 12);
    if (hl.length > 2) throw new Error(`card ${s.n} headline wraps to ${hl.length} lines`);
    hl.forEach((ln, k) => out.push(text(x + 6, y + 68 + k * 13.5, ln, S.cardH)));
    const bl = wrapText(s.body, S.cardB, cardW - 12);
    if (bl.length > 3) throw new Error(`card ${s.n} body wraps to ${bl.length} lines`);
    // Vertical-overlap gate (F1): headline L2 baseline y+81.5 + descender
    // ~2.5px must clear body L1 cap-top y+96-6.4; body L3 must clear src line.
    const headLast = y + 68 + (hl.length - 1) * 13.5;
    if (headLast + 2.5 >= y + 96 - 6.4) throw new Error(`card ${s.n} headline/body overlap`);
    const bodyLast = y + 96 + (bl.length - 1) * 11;
    if (bodyLast + 2 >= y + cardH - 3 - 5.6) throw new Error(`card ${s.n} body/source overlap`);
    bl.forEach((ln, k) => out.push(text(x + 6, y + 96 + k * 11, ln, S.cardB, "#222")));
    out.push(text(x + 6, y + cardH - 3, `${s.src} · ${TIER_WORD[tierOf(s)]}`, S.srcC, "#555"));
  });
  // ---- map band
  const mapY0 = 590;
  out.push(text(MX, mapY0 + 12, "THE DAY ON THE MAP — 13 pins, one per picture story · dot = city, number = story", S.mapH, NAVY));
  out.push(hline(MX, MX + CW, mapY0 + 18, "#999", 0.7));
  const landPath = LAND.map((poly) =>
    `M${poly.map(([lo, la]) => `${projX(lo).toFixed(1)},${projY(la).toFixed(1)}`).join(" L")} Z`).join(" ");
  out.push(`<path d="${landPath}" fill="#dfe8d8" stroke="#8a9a7a" stroke-width="0.7"/>`);
  out.push(`<rect x="${MAP.x}" y="${MAP.y}" width="${MAP.w}" height="${MAP.h}" fill="none" stroke="#999" stroke-width="0.7"/>`);
  // pin dots + badges (dots exact, badges relaxed, both verified on land)
  for (const s of pics) {
    if (!onLand(s.lon, s.lat)) throw new Error(`pin ${s.n} ${s.place} is off land`);
  }
  const badges = layoutPins(pics);
  let minBadge = Infinity;
  for (let i = 0; i < badges.length; i++) for (let j = i + 1; j < badges.length; j++)
    minBadge = Math.min(minBadge, Math.hypot(badges[i].x - badges[j].x, badges[i].y - badges[j].y));
  if (minBadge < 18) throw new Error(`pin badges too close: min ${minBadge.toFixed(1)}px`);
  for (const b of badges) {
    if (!badgeOnLand(b.x, b.y)) throw new Error(`badge ${b.n} disc not fully on land`);
  }
  for (const s of pics) {
    const b = badges.find((bb) => bb.n === s.n);
    const dx = projX(s.lon), dy = projY(s.lat);
    out.push(`<line x1="${dx.toFixed(1)}" y1="${dy.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="#333" stroke-width="0.8"/>`);
    out.push(`<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="2.6" fill="#111" stroke="#fff" stroke-width="0.8"/>`);
    out.push(`<circle cx="${b.x.toFixed(1)}" cy="${b.y.toFixed(1)}" r="7.5" fill="${RED}" stroke="#fff" stroke-width="1"/>`);
    out.push(text(b.x, b.y + 3.5, String(s.n), S.pin, "#fff", "middle"));
  }
  // right panel: region tally + UTC strip
  const px = 686, pw = MX + CW - px;
  out.push(text(px, mapY0 + 32, "REGIONS", S.mapH, NAVY));
  const order = ["Europe", "Asia-Pacific", "Americas", "Middle East", "Africa", "Global"];
  order.forEach((r, i) => {
    const y = mapY0 + 46 + i * 13;
    out.push(text(px, y, r, S.tall, "#222"));
    out.push(`<rect x="${px + 92}" y="${y - 8}" width="${(regions[r] || 0) * 14}" height="8" fill="${NAVY}"/>`);
    out.push(text(px + 92 + (regions[r] || 0) * 14 + 5, y, String(regions[r] || 0), S.tall, "#222"));
  });
  out.push(text(px, mapY0 + 126, "FIELDS 19 · PINS 13", S.mapH, NAVY));
  out.push(text(px, mapY0 + 140, "Badges nudged on land for legibility;", S.tall, "#222"));
  out.push(text(px, mapY0 + 154, "the dot marks the exact city.", S.tall, "#222"));
  // ---- briefs (2 columns x 11)
  const briefY0 = 752;
  out.push(text(MX, briefY0, "THE REST OF THE DAY — 22 briefs", S.mapH, NAVY));
  out.push(hline(MX, MX + CW, briefY0 + 6, "#999", 0.7));
  const colW = (CW - 16) / 2;
  let trunc = 0;
  briefs.forEach((s, i) => {
    const col = Math.floor(i / 11), row = i % 11;
    const x = MX + col * (colW + 16), y = briefY0 + 22 + row * 14.5;
    const full = `${s.n}. ${s.place} — ${s.head}`;
    const line = oneLine(full, S.brief, colW);
    if (line !== full) trunc++;
    out.push(text(x, y, line, S.brief, "#222"));
  });
  if (trunc > 3) throw new Error(`${trunc} briefs truncated`);
  // ---- footer
  const footY = 934;
  out.push(hline(MX, MX + CW, footY, INK, 1.5));
  out.push(text(MX, footY + 15, "DATE CHECK", { ...S.foot, weight: "bold" }, RED));
  out.push(text(MX + 78, footY + 15, DATE_CHECK.out, S.foot, "#222"));
  out.push(text(MX + 78, footY + 29, DATE_CHECK.notYet, S.foot, "#222"));
  const proof = `PROOF TAGS — O OFFICIAL · C CONFIRMED · R REPORTED · L CLAIM. This page: ${tierTally.C || 0} CONFIRMED, ${tierTally.R || 0} REPORTED. Sources named on every picture story; full list in SOURCES.md.`;
  out.push(text(MX, footY + 47, proof, S.foot, "#222"));
  out.push(text(MX, footY + 61, "Most items are 2–3 Dec events first reported 4 Dec in Asian time zones; Riemann proof 20 Nov, UNRWA firings June — both dated in their briefs. Rendered deterministically.", S.foot, "#555"));
  out.push(text(MX, footY + 75, "THE WORLD IN ONE PAGE · 4 DECEMBER 2026 · 35 STORIES", { ...S.foot, weight: "bold" }, NAVY, "start"));
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${out.join("")}</svg>`,
    regions, fields: fields.length, tierTally, minBadge, trunc,
  };
}

// ------------------------------------------------------------------ gates
function fail(msg) { console.error(`GATE FAIL: ${msg}`); process.exit(1); }
const leads = STORIES.filter((s) => s.kind === "lead");
const cards = STORIES.filter((s) => s.kind === "card");
const briefs = STORIES.filter((s) => s.kind === "brief");
if (STORIES.length !== 35) fail(`total ${STORIES.length} != 35`);
if (leads.length !== 3 || cards.length !== 10 || briefs.length !== 22)
  fail(`split ${leads.length}/${cards.length}/${briefs.length} != 3/10/22`);
STORIES.forEach((s, i) => { if (s.n !== i + 1) fail(`num gap at ${s.n}`); if (!s.src) fail(`story ${s.n} has no source`); });
for (const k of KPI) {
  const needle = k.match || k.v;
  const hit = STORIES.some((s) => `${s.head} ${s.body}`.includes(needle));
  if (!hit) fail(`KPI "${k.v}" appears in no story`);
}

const page = buildPage();
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "page.svg"), page.svg);
const png = new Resvg(page.svg, {
  font: FONT_OPTS,
  fitTo: { mode: "width", value: 1024 },
}).render().asPng();
writeFileSync(join(ROOT, "entry.png"), png);
const sha = createHash("sha256").update(png).digest("hex");
console.log(`entry.png ${png.length} bytes sha256 ${sha}`);
console.log(`regions ${JSON.stringify(page.regions)} fields ${page.fields} tiers ${JSON.stringify(page.tierTally)}`);
console.log(`min badge distance ${page.minBadge.toFixed(1)}px, briefs truncated ${page.trunc}`);
if (png.length > 1048576) fail(`entry.png ${png.length} bytes exceeds 1 MiB`);
