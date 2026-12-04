// news-image-20261204 — entry gate for "THE WORLD IN ONE PAGE", 4 Dec 2026.
//
// The broadsheet is pre-rendered and committed as entry.png (built by
// tools/render.mjs: data + drawn scenes + locator map, rasterised with the
// repo's own vendored @resvg/resvg-js and bundled fonts; no network, no
// clock, no randomness). This file renders nothing: it only proves the
// committed image is a well-formed PNG inside the make.fun limits and
// copies it to the output directory the kit provides.
//
// Checks, in order:
//   1. PNG magic bytes (89 50 4E 47 0D 0A 1A 0A)
//   2. file size at most 1 MiB (1,048,576 bytes)
//   3. first chunk is a 13-byte IHDR
//   4. IHDR dimensions are exactly 1024 x 1024
//   5. file ends with an IEND chunk (the literal "IEND" 8 bytes from the end)
// Any failure aborts with a message and a non-zero exit; nothing is copied.
// On success the copy is verified by size and the run is logged.
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ENTRY_URL = new URL("./entry.png", import.meta.url);
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const OUT_PATH = join(OUT_DIR, "entry.png");

const ONE_MIB = 1024 * 1024;

function abort(reason: string): never {
  console.error(`main.ts: entry.png rejected — ${reason}`);
  process.exit(1);
}

const png = readFileSync(ENTRY_URL);

const MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (png.length < 8 || !png.subarray(0, 8).equals(MAGIC)) {
  abort("missing PNG signature");
}
if (png.length > ONE_MIB) {
  abort(`size ${png.length} bytes exceeds the 1 MiB cap`);
}
if (png.length < 33 || png.toString("latin1", 12, 16) !== "IHDR") {
  abort("first chunk is not a 13-byte IHDR");
}
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
if (width !== 1024 || height !== 1024) {
  abort(`dimensions ${width}x${height} are not exactly 1024x1024`);
}
if (png.toString("latin1", png.length - 8, png.length - 4) !== "IEND") {
  abort("missing IEND trailer");
}

mkdirSync(OUT_DIR, { recursive: true });
copyFileSync(ENTRY_URL, OUT_PATH);
const copied = statSync(OUT_PATH);
if (copied.size !== png.length) {
  abort(`copy is ${copied.size} bytes, expected ${png.length}`);
}
console.log(`entry.png (${png.length} bytes, ${width}x${height}) -> ${OUT_PATH}`);
