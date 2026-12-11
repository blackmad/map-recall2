# Wall family audit: are the painted and rendered shares real? (2026-12-11)

Lane `wall-audit-20261211`. Nothing about drawing changed. Sampler: `scripts/look/wall-audit-sample.ts`.
Readings (one row per front, written as I went): `_pruned-sheets/depth-20261211/wall-audit/readings.csv` and `readings-joined.csv`.

## What the survey kept (step 1)

1. `scripts/look/wall-family-survey.ts` reads rectified wall crops, drops leaves and trim, lifts to sunlit exposure and classes with `wallFamilyOf` (L*, C*, hue). A pand's family is the median over its crops.
2. The per-crop readings (`artifacts/wall-colour/survey.json`) are **not stored anywhere on this machine** (no `artifacts/wall-colour`, no survey.json found by search). What survives: the shares (`strata`) and the 869 measured pands (`pands`: pand -> hex, family) in `src/canalRecall/look/wall-families.json`.
3. Of the 869 pands, 494 have crops in the source-data archive (`pand-reference-walls`). I sampled only from those 494. Only 5 ring19 pre-1945 grey-render pands have crops, so the requested 30+30 grey strata could not be filled; I filled with grey from all areas and added 20 postwar grey. Sample: 88 pands (grey 40, dark paint 20, light paint 8, brown/red brick control 20), seeded (20261211).
4. **Premise check.** The 17.9 % grey and 5.8 % dark paint are the 2026-12-01 table. `main` already carries the 2026-12-07 table (commit 1051c340ca): ring19 1900-1944 is grey 2 %, dark paint 2 %, light 3 %; ring19 pre1900 grey 3 %, dark 2 %, light 5 %. The old figures still describe the 869 stored per-pand calls (153 grey = 17.6 %, 94 dark paint = 10.8 %, 28 light = 3.2 %).
5. Only 8 of 88 sampled pands are ring-type houses that are really painted or rendered; most of the "grey render" calls are non-house buildings (see below). The 869 is a mixed set (office blocks, warehouses, postwar flats), not a ring-house sample.

## Method

Each crop sheet was shown to me without the survey family (blind, shuffled), and I recorded what the wall is: RB red brick, BB brown brick, DB dark brick, BUF buff brick, PL painted light, PD painted dark, RND render / concrete / metal cladding, CT cannot tell (tree, glass, construction, no crop). Also noted: a house or not, shade, ground-floor-only paint. I looked at the crops the survey archive holds (wall strips; a strip often contains a neighbour, a car or a tree, so some calls are on the pand's own crop only). For the 8 real painted or rendered houses I fetched a wider panorama view (data.amsterdam.nl thumbnail, fov 85, User-Agent naming the repo URL, sequential) and read the neighbours.

## Confusion table: survey family (rows) x what I saw (columns), all 88 sampled pands

| Survey call | n | RND (render/concrete/cladding) | PD | PL | painted or render, total | brick (RB+BB+DB+BUF) | CT |
|---|---|---|---|---|---|---|---|
| grey-render | 40 | 17 | 6 | 2 | 25 | 12 | 3 |
| dark-paint | 20 | 5 | 3 | 0 | 8 | 8 | 4 |
| light-paint | 8 | 1 | 0 | 0 | 1 | 5 | 2 |
| brown/red brick (control) | 20 | 2 | 1 | 1 | 4 | 14 | 2 |

Precision of "paint or render" (excluding CT): grey-render 25/37 = 68 %; dark-paint 8/16 = 50 %; light-paint 1/6 = 17 %; control brick calls were painted/rendered 4/18 = 22 % (false negatives).

The same, **houses only** (what the ring palette is about; 26 houses):

| Survey call | houses | really painted/rendered | brick |
|---|---|---|---|
| grey-render | 13 | 7 (PD 5, RND 1, PL 1) | 6 (BB 4, DB 1, RB 1) |
| dark-paint | 4 | 1 | 3 (all dark brick in shade) |
| light-paint | 4 | 0 | 4 (BB 3, DB 1) |
| brown/red brick control | 5 | 0 | 5 |

House precision: grey-render 7/13 = 54 %, dark paint 1/4 = 25 %, light paint 0/4.

Findings: (a) 22 of the 25 painted/render "grey-render" hits are not houses (grey metal cladding, concrete, glazed offices); they are real grey, but not a house-palette question. (b) Among houses, shaded or overcast brown and dark brick is the main error (confirms `brick-dull`): 12, 19, 22, 59, 74, 80, 82 are brick in shade. (c) Light-paint calls on houses were all brick: pale cream trim and sky-bright crops, not painted fronts.

## Corrected share estimate

Multiplying the survey's call shares by the house-level precision above (small n, rough):

| Stratum | survey call (12-01 table) | corrected (real paint/render) | n behind precision |
|---|---|---|---|
| ring19 1900-1944 | grey 17.9 + dark 5.8 + light 0.8 = 24.5 % | about 11 % (0.54 x 17.9 + 0.25 x 5.8 + 0 x 0.8) | 13 / 4 / 4 houses |
| ring19 before 1900 | grey 10.8 + dark 10.2 + light 3.2 = 24.2 % | about 8 % | same |

The 12-07 table now on `main` gives 7 % (1900-1944) and 10 % (pre-1900): already inside this corrected range. The sample is tiny (26 houses; 95 % interval roughly 0-25 points), so read it as "painted and rendered ring fronts are well under a quarter, probably 5-12 %", not as a measurement. Whole-sample (all building types, 88): the 869-pand calls over-state by roughly 0.3-0.5 for grey and dark paint, and miss about 1 in 5 painted fronts hiding in brick calls; do not use the 869 as a prevalence source.

## Single exceptions versus whole runs (8 real painted/rendered houses)

| Case | Reading | Neighbours |
|---|---|---|
| 50 (Kinkerbuurt, 1900) | dark painted corner house, white ornament | brown brick both sides: single exception |
| 60 (1751) | dark painted | brick neighbours: single exception |
| 84 (1725) | dark painted | brick neighbours: single exception |
| 4 (1773) | black painted | one dark neighbour, rest brick: pair in a brick run |
| 8 (1898, ring) | charcoal painted | one more dark neighbour among red brick: pair/cluster in a mixed row |
| 20 (1900, ring) | grey painted | dark/grey painted both sides: whole run (3) |
| 63 (1885, ring) | black painted | dark painted continues along the block: whole run |
| 36 (1719) | cream painted | cream-painted and dark neighbours (commercial street): mostly painted run |

3 single exceptions, 2 pairs/clusters inside a brick run, 3 whole or mostly painted runs. Painted fronts are therefore not only isolated exceptions.

## Ten example crops (`_pruned-sheets/depth-20261211/wall-audit/examples/`)

Correct: `n63-0363100012158968-w01-68.jpg` (dark-paint, black painted, a whole run); `n20-0363100012161422-w02-84.jpg` (grey-render, grey painted house, run of three); `n60-0363100012180424-w01-35.jpg` (grey-render, dark painted, single exception).
Wrong: `n22-0363100012157291-w01-276.jpg` (grey-render, shaded brown brick); `n26-0363100012182492-w01-73.jpg` (grey-render, brown brick canal house); `n66-0363100012158494-w01-74.jpg` (grey-render, red brick); `n19-0363100012167896-w01-103.jpg` (dark-paint, shaded dark brick, white frames); `n37-0363100012233410-w01-347.jpg` (light-paint, very dark brown brick); `n77-0363100012233580-w01-68.jpg` (light-paint, brown brick with white ornament); `n80-0363100012158543-w02-185.jpg` (grey-render, shaded red-brown brick). Neighbour views: `.../wall-audit/neigh/`.

## Does "paint and render only with a measurement" lose anything a rider would miss?

Little, with two exceptions. For the ring, real paint and render is 5-12 % of fronts, and the survey's measured calls are wrong about half the time on houses (shaded brick read as grey or dark paint, bright trim read as light paint), so drawing the stratum shares as dice paints brick houses charcoal and cream; drawing them only where a house has its own reading cannot be much worse, and for unmeasured houses removes the visible error David reports. What is lost: (1) the 3 of 8 real painted fronts that belong to whole painted runs (black-painted blocks, a cream commercial strip) would draw as brick unless some run member is measured and the run takes it (the plan's "evidence before dice" step covers this), and (2) the single dark-painted fronts in a brick row (3-5 of 8) vanish when unmeasured; a rider would hardly miss one, but the Kinkerbuurt-type painted corner is a recognisable accent. Also keep the measured calls themselves honest: a house measured as grey render or dark paint from a shaded or overcast crop is likely shaded brick (house precision 54 % and 25 %), so "own reading" should require an exposure/shade guard, or the same error returns through the measured path. Not checked: only 26 house fronts and 8 real painted ones were read (too few for a stratum-level share); only 5 ring19 pre-1945 grey pands had archived crops; the 375 pands without crops and the per-crop survey readings were unavailable; crops are wall strips so a mixed strip may show a neighbour rather than the pand; I did not look at neighbours of brick-called pands (no count of painted fronts hidden in brick runs beyond the 4/18 control miss); I could not check seasonal or time-of-day variation of the same front.
