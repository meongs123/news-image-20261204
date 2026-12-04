# THE WORLD IN ONE PAGE — Friday 4 December 2026

[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/meongs123/news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/meongs123/news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

**Friday, 4 December 2026 · 35 stories · 6 regions · 13 picture stories · 19 fields**

One image that sums up 4 December 2026's world news: a Russian strike
kills four at a Kyiv shopping mall, Nvidia's chief tells the Senate its AI
chips are being smuggled into China, and the UN warns the strongest El Niño
on record will peak in December–January.

## The picture

- **3 leads** (Kyiv mall strike, Nvidia Senate hearing, record El Niño)
- **10 picture cards** (Gaza floods, India bills, Carney climate target,
  China robot rules, Israel coalition race, UAE quits Sudan Quad, Nepal
  missing declared dead, Bitcoin crash, Ebola vaccine trials, Joe Louis
  pardon)
- **22 one-line briefs** — the rest of the day
- **Region split:** Europe 8 · Asia-Pacific 10 · Americas 6 · Middle East 5 ·
  Africa 4 · Global 2 (= 35, counted from the data before rendering)
- **Key numbers strip:** 4 killed in Kyiv · −14% Bitcoin in one day ·
  +3.7°C El Niño December anomaly · 20,000+ Gaza tents flooded · 500 troops
  for Gaza within 60 days · 3,915 Nepal missing declared dead
- **A location map** ("THE DAY ON THE MAP") with pins 1–13, one per picture
  story. The dot marks the exact city; the badge is nudged (relaxation, min
  19.8px apart) so badges never stack, and every dot and badge is verified
  on land by point-in-polygon against the map's own continent outlines.
- **DATE CHECK footer:** items deliberately left out (Buffett died 1 Dec;
  MLB lockout began 2 Dec; Kim–Xi talks 1 Dec; November heat data out
  2 Dec; Nobel chair ousted 2 Dec) plus items not yet happened on the
  morning of 4 Dec (RBI decision outcome, US jobs report, Gambia vote
  5 Dec, Nobel ceremony 10 Dec, Fed decision 9 Dec). The RBI and US jobs
  stories are carried as EXPECTATION, not outcome.
- **Proof tags (tier) on every story:** O = OFFICIAL, C = CONFIRMED
  (Reuters/AP/UN), R = REPORTED (single-outlet report), L = CLAIM
  (unverified). This page: 3 CONFIRMED, 32 REPORTED — stated in the footer.
- **13 drawn illustrations**, one per picture story — layered scene art
  (Kyiv mall at dusk, Senate hearing room, El Niño ocean and thermometer,
  Gaza tents in rain, Delhi parliament, Ottawa target, Beijing robot,
  Jerusalem old city, Khartoum Nile, Kathmandu Himalaya, New York markets
  and bitcoin, Goma clinic, Detroit boxing ring), not flat geometric shapes.

## How the picture was built

`tools/render.mjs` is a single-file monolith (Node 22, standard library
plus the repo's own vendored `@resvg/resvg-js` 2.6.2 in
`tools/node_modules`): data + layout + drawn scenes + locator map +
render. It builds a standalone SVG, measures every line with the same
resvg engine that renders it, wraps text to fit, and throws on any
overflow, any KPI that appears in no story, any map pin off land, or any
two pin badges closer than 18px. It then rasterises to `entry.png`
(1024×1024, under 1 MiB) with bundled fonts (`tools/fonts`, Liberation +
DejaVu, `loadSystemFonts: false`).

`main.ts` (repo root) does not render anything: it validates the committed
`entry.png` (PNG signature, ≤1 MiB, exact 1024×1024 IHDR, IEND trailer)
and copies it to `MAKEFUN_OUTPUT_DIR`. The entry is therefore
byte-identical across runs by construction.

Determinism: no network, no clock, no randomness, fixed zlib level.
Verified: two runs of `main.ts` from a clean copy write byte-identical
files (same sha256) — see BUILD-REPORT-2026-12-04.md in the workdir.

Rebuild (optional; the committed `entry.png` is the entry):

```sh
~/workspace/makefun/node22/bin/node tools/render.mjs
```

## Sources

Every story names its source on the page. The full per-story source list
with the research notes is in `SOURCES.md` (and `../research.md` in the
author's workdir).
