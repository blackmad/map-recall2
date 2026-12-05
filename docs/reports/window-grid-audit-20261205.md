# Window-grid audit, 2026-12-05 (lane window-grid-20261205)

Trigger: David's ride shot of the Stopera (`stadhuis`), "similar flat weird windows that aren't quite aligned. do we need to do a systemic pass?" Measured over every installed landmark GLB in `public/canal-drive/models` (not lod1/lod2) with `src/canalRecall/landmarks/windowGridAudit.ts` via `node --import tsx scripts/landmarks/window-grid-audit.ts --json=… --md=…`. Report only: not wired into `check:canal`.

## What is measured

- **Facades**: vertical non-opening, non-roof triangles clustered into planes (3°, 8 cm), split into runs at coverage gaps over 3 m, and near-coincident runs (within 0.6 m, overlapping along the wall) grouped into one facade, so a straight wall that OSM splits into several collinear edges is one facade.
- **Panes**: welded glass components 0.25–5 m wide and up to 6.5 m tall, attached to the outermost wall plane on their side whose surface surrounds them (a ring 0.3 m around the pane is mostly covered); mullion- or transom-split lights are merged.
- **Stickers**: pane front face minus wall plane along the outward normal (`reveal`); anything at or in front of −4 cm (proud or flush) is a sticker.
- **Off-grid**: share of panes beside a column *break* (a gap width found nowhere else on the facade), a *pitch step* (a gap within 15 % of the facade's commonest bay but off it by more than 2.5 %: the signature of a per-edge layout), or *misstacked* over/under a same-width pane by 0.12 m to 0.45 bay. Paired windows (two repeating gaps) and mirror-symmetric centre bays are not flagged.
- **Score** = 0.5 × sticker share + 0.5 × min(1, 2 × off-grid share). Models with fewer than 12 panes are not ranked.

## Population (630 GLBs; 425 ranked, 150 without glass panes)

| band | models |
|---|---:|
| A good (<0.15) | 25 |
| B fair (0.15-0.35) | 40 |
| C poor (0.35-0.55) | 128 |
| D bad (>=0.55) | 232 |

| count | models |
|---|---:|
| sticker>=0.5 | 326 |
| sticker<0.2 (inset) | 87 |
| offGrid>=0.2 | 214 |
| offGrid>=0.2 and >=60 panes | 132 |

Median reveal over ranked models: +0.095 m (positive = in front of the wall). **Stickers are near universal**: the landmark builders almost all place glass as boxes 5–25 cm proud of a solid wall. Column drift is the narrower problem.

## Worst 30 by combined score

| # | model | panes | stickers | off-grid | reveal median (m) | score |
|---|---|---:|---:|---:|---:|---:|
| 1 | schreierstoren | 19 | 1.00 | 0.92 | +0.172 | 1.00 |
| 2 | haparandaweg-746-786 | 58 | 1.00 | 0.81 | +0.074 | 1.00 |
| 3 | sea-palace | 67 | 1.00 | 0.80 | +0.101 | 1.00 |
| 4 | de-rede | 18 | 1.00 | 0.78 | +0.090 | 1.00 |
| 5 | haparandaweg-952-1002 | 80 | 1.00 | 0.78 | +0.136 | 1.00 |
| 6 | wine-guildhall | 19 | 1.00 | 0.73 | +0.205 | 1.00 |
| 7 | waldorf-astoria-herengracht | 122 | 1.00 | 0.70 | +0.060 | 1.00 |
| 8 | ljg-synagoge | 37 | 1.00 | 0.70 | +0.140 | 1.00 |
| 9 | pakhuis-de-zwijger | 40 | 1.00 | 0.70 | +0.125 | 1.00 |
| 10 | toekomstmuziek | 15 | 1.00 | 0.67 | +0.120 | 1.00 |
| 11 | oba-spaarndammerbuurt | 60 | 1.00 | 0.65 | +0.090 | 1.00 |
| 12 | haparandaweg-870-900 | 17 | 1.00 | 0.64 | +0.090 | 1.00 |
| 13 | west-indisch-pakhuis | 109 | 1.00 | 0.60 | +0.119 | 1.00 |
| 14 | oostenburgermiddenstraat-228 | 138 | 1.00 | 0.57 | +0.140 | 1.00 |
| 15 | national-holocaust-museum | 14 | 1.00 | 0.57 | +0.280 | 1.00 |
| 16 | victoria-hotel | 109 | 1.00 | 0.56 | +0.140 | 1.00 |
| 17 | damrak-37 | 14 | 1.00 | 0.54 | +0.227 | 1.00 |
| 18 | fire-station-dirk | 68 | 1.00 | 0.51 | +0.214 | 1.00 |
| 19 | overtoom-197 | 83 | 1.00 | 0.51 | +0.100 | 1.00 |
| 20 | diamant-museum | 32 | 1.00 | 0.50 | +0.045 | 1.00 |
| 21 | fatih-moskee | 21 | 1.00 | 0.50 | +0.102 | 1.00 |
| 22 | red-light-secrets | 24 | 1.00 | 0.50 | +0.081 | 1.00 |
| 23 | de-beurs-van-berlage | 349 | 0.99 | 0.54 | +0.163 | 1.00 |
| 24 | jungle-swindenstraat | 106 | 0.99 | 0.53 | +0.108 | 1.00 |
| 25 | trippenhuis | 68 | 0.99 | 0.58 | +0.090 | 0.99 |
| 26 | cromhouthuizen | 58 | 0.98 | 0.52 | +0.061 | 0.99 |
| 27 | fire-station-victor | 47 | 0.98 | 0.83 | +0.210 | 0.99 |
| 28 | hirschgebouw | 279 | 0.98 | 0.54 | +0.040 | 0.99 |
| 29 | tramremise-lekstraat | 127 | 0.98 | 0.51 | +0.054 | 0.99 |
| 30 | politiebureau-raampoort | 41 | 0.98 | 0.53 | +0.180 | 0.99 |

Stadhuis ranks 204 of 425 (score 0.60, band D): stickers 0.98, off-grid 0.11 overall, but its south-east facade (246 panes) has 17 pitch steps (bays 3.6–3.9 m along one straight wall) and 0.44 of its panes off-grid; the Zwanenburgwal and north facades are regular.

## Large repetitive facades with real drift (≥ 60 panes, off-grid ≥ 0.2)

These are where the drift signal is trustworthy and the helper applies directly:

| model | panes | off-grid | stickers | rank |
|---|---:|---:|---:|---:|
| valley | 1585 | 0.61 | 0.91 | 44 |
| westerdoksdijk-215 | 1489 | 0.46 | 0.00 | 335 |
| westerdok-4 | 2075 | 0.26 | 0.00 | 376 |
| pakhuis-afrika | 584 | 0.83 | 0.16 | 217 |
| hva-wibautstraat-3 | 1032 | 0.46 | 1.00 | 39 |
| albatrospad-1 | 960 | 0.43 | 0.00 | 343 |
| oranje-nassau-kazerne | 651 | 0.49 | 0.00 | 316 |
| andreas-ensemble | 893 | 0.29 | 0.08 | 367 |
| rinus-michelslaan-1 | 774 | 0.33 | 0.00 | 368 |
| wiborgeiland-76 | 541 | 0.46 | 0.09 | 250 |
| rapenburgerstraat-220 | 518 | 0.48 | 0.00 | 325 |
| valkenburgerstraat-69 | 497 | 0.48 | 0.00 | 326 |
| houthavenkade-26 | 371 | 0.57 | 0.83 | 58 |
| tweede-atjehstraat-2 | 491 | 0.42 | 0.00 | 348 |
| pulitzer-amsterdam | 513 | 0.40 | 0.94 | 73 |

## Spot check (top 5, worst facade rendered; sheets in `artifacts/window-grid-20261205/spot/`)

The first drift measure (residual from one shared pitch) fooled itself on paired windows (ketelhuis, Heineken, Electric Ladyland, Sportfondsenbad all ranked top on legitimate pairs) and missed the Stopera, so it was replaced by breaks / pitch steps / misstacks. With that measure:

- **wine-guildhall**: genuine historic irregularity (entrance portal shifts the ground row) plus stickers: the drift half is a false positive; stickers are real.
- **de-rede**: irregular Art Nouveau bays and shutters: drift is design, not a defect.
- **ljg-synagoge**: the star-shaped glazing and scattered windows are design; flagged correctly as irregular, not as a defect.
- **haparandaweg-746-786**: balcony bands with recessed glazing at mixed widths: partly real (panes of different widths share rows), partly design.
- **toekomstmuziek**: 9 panes; too few for a rhythm and genuinely irregular.

So on small or historic facades the off-grid half reports *irregularity*, not *error*. On long repetitive modern facades (the table above, and the Stopera) it finds the per-edge defect. The sticker half is reliable everywhere (checked on the Stopera, Westerkerk and Centraal Station, which is inset: stickers 0.00).

## Proposed threshold (not wired)

- **Stickers**: ratchet, not a hard gate: a newly built or rebuilt landmark should have sticker share ≤ 0.2 (reveal ≤ −4 cm); legacy models get a per-model baseline that may only go down, like `opening-wall-allowlist.json`.
- **Drift**: gate only facades with ≥ 20 panes in ≥ 3 storey rows: pitch steps = 0 and breaks ≤ 1. Do not gate small or historic facades on drift; report them.

## Stopera pilot (installed on this branch)

Photos (Commons): *Amsterdam - Staalstraat - Zwanenburgwal - View ESE towards the Stopera*, *Waterlooplein - View West along the Stopera*, *Amstel - View East on Stopera Theatre - City Hall*, *Stadhuis Amsterdam (29668542343)*. Pale office wings: dense grid of paired lights (2.6 m bays, 1.9 m openings with a central bar, 3.3 m storeys). Brick wings: narrow office windows at 1.4 m over 2.8 m glazed ground bays; raised 3 m brick rings keep one row. Openings sit in a 25 cm reveal, glass 9 cm in front of the mass.

An opening is dropped only when `openingBlocked` finds another part's solid in front of any part of its rectangle (5 cm: a wall on the same line; 0.6 m: a slot), or when it would reach into the glass canopy roofs. Point probes (the first attempt) either blanked the tall wing's street wall and the brick upper storeys or let windows face a 0.5 m slot. The 8 overhanging panes at y 8.95 (x -30..-17, z 13..32) were legacy foyer panes facing that slot; the foyer drops panes on an edge within 0.8 m of a neighbour.

| | main | pilot |
|---|---:|---:|
| window-grid score | 0.60 | 0.04 |
| sticker share | 0.98 | 0.04 (untouched foyer and glass parts) |
| off-grid share | 0.11 | 0.02 |
| reveal median (m) | +0.11 | -0.16 |
| panes | 1676 | 2395 |
| SE facade bay / pitch steps | 3.83 m / 17 | 2.60 m / 0 |
| triangles (lod0 / lod1 / lod2) | 29,627 / 4,631 / 6,950 | 58,413 / 28,688 / 2,189 |
| bytes (lod0 / lod1 / lod2) | 431,608 / 84,924 / 122,704 | 713,956 / 341,180 / 37,940 |
| openings gate | poke 1, outside 180 (allow-list) | poke 0, outside 2 (allow-list lowered) |
| audit:glb | see-through 25/409 FAIL | see-through 25/409 FAIL (unchanged); holes back to the 12.9 m loop on main |
