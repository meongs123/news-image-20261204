# Bundled fonts — licences

The SVG pipelines (`tools/render-svg.mjs` for v2, `tools/render-user-svg.mjs`
for v3-adopt) render with resvg pointed at these files explicitly
(`loadSystemFonts: false`), so the page renders the same serif/sans on any
machine. The files are redistributed unmodified from the system font
packages `fonts-liberation` and `fonts-dejavu-core` (Debian); nothing was
downloaded from a third-party site.

## Liberation Serif + Liberation Sans (5 files)

- `LiberationSerif-Regular.ttf`, `LiberationSerif-Bold.ttf`
- `LiberationSans-Regular.ttf`, `LiberationSans-Bold.ttf`
- `LiberationSans-Italic.ttf`
- v3-adopt note: `LiberationSans-Regular.ttf` and
  `LiberationSans-Bold.ttf` were added when the v3 layout arrived, so
  the layout's Arial text renders in Liberation Sans — metric-compatible
  with Arial, same source package and licence as the files already here
  (their sha256 match the system copies byte for byte).
- Licence: **SIL Open Font License, Version 1.1** — full text in
  `OFL-1.1.txt`.
- Copyright: digitized data copyright (c) 2010 Google Corporation with
  Reserved Font Names Arimo, Tinos and Cousine; copyright (c) 2012 Red
  Hat, Inc. with Reserved Font Name Liberation.
- The OFL allows the fonts to be used, studied, modified and redistributed
  freely as long as they are not sold by themselves; they may be bundled
  with software provided the Reserved Font Names are not used by
  derivative works. No file here was modified or renamed.

## DejaVu Sans (2 files)

- `DejaVuSans.ttf`, `DejaVuSans-Bold.ttf`
- Licence: **Bitstream Vera licence** — full text in `DejaVu-LICENSE.txt`.
- Copyright (c) 2003 by Bitstream, Inc. All Rights Reserved. Bitstream
  Vera is a trademark of Bitstream, Inc. DejaVu changes are in the public
  domain.
- The licence permits reproducing and distributing the Font Software,
  including selling copies as part of a larger software package, provided
  the copyright/trademark notices and the permission notice are included
  in all copies (both are in `DejaVu-LICENSE.txt`).

## Why these faces

- Serif: Liberation Serif — metric-compatible with Times New Roman and
  visually near-identical to the Georgia the Chromium build used (the
  masthead measures 528.8 px vs Chromium/Georgia's 548 px incl.
  letter-spacing — the same centred layout). Georgia itself is a
  commercial font and is absent on this Linux system, which is exactly
  why the trial render fell back to sans.
- Sans: DejaVu Sans — the face Chromium actually used on this machine
  (first in the CSS stack), so body-text wrapping matches the original
  in the v2 data-driven renderer. The v3-adopt renderer instead maps
  the user layout's Arial to Liberation Sans (metric-compatible with
  Arial; DejaVu Sans stays bundled as the fallback for glyphs
  Liberation lacks).
- Italic source lines: Liberation Sans Italic — resvg does not synthesise
  an oblique, so DejaVu Sans italic would render upright; Liberation Sans
  Italic is a true italic. It is ~7% narrower than Chromium's synthesised
  DejaVu oblique, so italic source lines end a few px earlier (worst
  case: brief 22's tail ends ~15 px left of Chromium's; text complete).
  The serif-italic and sans-bold-italic faces were removed (fix commit):
  no text in the page ever uses them, so they were 1.16 MB of dead files.

## File hashes (sha256)

```
5c1247acef7f2b8522a31742c76d6adcb5569bacc0be7ceaa4dc39dd252ce895  DejaVuSans-Bold.ttf
ae7b7855e115a5966d8b1b3f80f254ccc117ec86f9965e202ee2940453837280  DejaVuSans.ttf
3973aa5054fb467dd5627245d3dc82e37bf16fe075756156a570455871351582  LiberationSans-Bold.ttf
830c5fa600505fb4c1a271b4271c53c44bae43f492b2a240d0e98a3a7a380121  LiberationSans-Italic.ttf
4659bc0c58c5028dd488ec928d41d9265db43d9b669fc14ca8b0832daca7b144  LiberationSans-Regular.ttf
9e66c25e20868756bf12eb24a520a4552727c9cd108f577f7ae33e3c0110e39c  LiberationSerif-Bold.ttf
705903ae1382f0150f115d6f10a30f5b2f3d6ade649c474afe6366c39174fb65  LiberationSerif-Regular.ttf
```
