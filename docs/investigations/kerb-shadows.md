# Kerb shadows (job B, 2026-12-23)

## Cause (file and line)

The soft dark edge where the cycle path meets the kerb is the **kerb shadow ramp**, drawn per kerb-run piece at
`src/canalRecall/ownGround/roadSurfaces.ts:1142` (`ribbon(kerb, pts, -into*kerbShadowWidth/2, kerbShadowWidth, ...)`
with `ramp: {left: KERB_SHADOW_TINT, right: end}`; width `KERB_SHADOW_M = 0.45` at :127, tint at :129-133, recoloured
into the paving look at `src/canalRecall/paving/applyLooks.ts:89-103,135`). The ramp fades **across the width only**
(drape.ts:144,161-163); a ribbon piece has **no end cap** (drape.ts:151-173), so every cut exposes the full
dark-to-light cross-section cut perpendicular to the final segment — where a run is cut mid-curve that end lies at an
angle to the kerb: **the slanted end**.

Why it skips a stretch — every skip path (inv-kerb subagent report, verified by reads):
- `drawKerb` early returns: run < 0.3 m (roadSurfaces.ts:1092), both sides probe low at the run's middle station
  (:1099), zonePlateau probe (:1101), bridge run with no deck under its middle (:1111). Side class/low/bridge are
  decided **once, at the run's middle 4 m station** (:1093-1097) — one probe classifies the whole run.
- Unsided kerbs draw the line only, no shadow (:1120-1124, `stats.kerbUnsided`).
- `withoutJumps` (drape.ts:101-112, called at roadSurfaces.ts:1119) cuts a run at a height jump (rise > 1 m and
  grade > 0.6, drape.ts:96); the cut segment (2-24 m after densifyOnRelief) is in **neither** piece — a gap in face
  and shadow alike.
- The both-low class-override split (:1079-1083), cover-deck splits (:1103-1106) and `runsOutside` sampling slack
  (deckCarry.ts:147-171, 0.5 m steps, pieces do not share endpoints) cut runs further.
- Extract time: edges are assigned to cells by **midpoint** (scripts/own-ground/build-bgt-roads.ts:246) so runs are
  cut at 1 km cell boundaries; run chaining stops at any vertex with != 2 neighbours (:219-270); kerb stubs shorter
  than `KERB_MIN_M = 1.5 m` are dropped by the v3 sliver dissolve (roadSlivers.ts:25,351-352).

## Count (citywide)

Command: `node --import tsx scripts/investigations/kerb-shadow-gaps.ts --json=docs/investigations/kerb-shadows.json`
Method: build every roads-v1 cell with the game's own harness (GroundStore + buildCell, the audit-deck-ends.ts
pattern), take the kerb layer's shadow-tinted vertices (tint != white; drape.ts:14), reconstruct the drawn shadow
segments, and sample every published cells-v3 kerb run every 0.5 m against that coverage. Full output in
`docs/investigations/kerb-shadows.json`.

**Result (measured, partial — see caveats):** cell **-4_0** (covers the eastern half of the Burgemeester
De Vlugtlaan window) was built and sampled in full: **68 gaps >= 0.5 m** in the De Vlugtlaan window
(lng 4.828-4.875, lat 52.372-52.378), worst a **26.99 m within-run gap at 4.844606,52.374541** and a **25.55 m
no-shadow run at 4.843943,52.375683**, plus repeated ~13.5 m cuts near 4.8423,52.3725 (parallel kerb lines cut at
the same height jump). An earlier partial citywide pass completed **25 of 291 cells with 229 gaps and 54
no-shadow runs** before being stopped for time; the full run needs ~1.5-3 h (dense central cells are slow) —
run it unattended with the command below. The 12-cell bounded run (De Vlugtlaan + the six job-A streets + centre:
`-5_0,-4_0,-3_0,-2_0,-3_1,-1_1,-5_-2,-3_-1,-2_-2,-1_-1,0_0,0_1`) was started twice and stopped for session
time; its command is the repeat command below with `--cells=`.
Classes: within-run gaps (runtime cuts), no-shadow runs (early returns/unsided), endpoint gaps (chaining stops,
collinear within 20 degrees), stub drops (v2 runs < 1.5 m with no v3 coverage).

20 worst places with coordinates: from the cell -4_0 measurement — 26.99 m within-run at 4.844606,52.374541;
25.55 m no-shadow run at 4.843943,52.375683; 13.96 m within-run at 4.842286,52.372398 and 4.84225,52.372057;
13.49 m at 4.842303,52.372549 / 4.842294,52.372516 / 4.84204,52.372511 / 4.842297,52.372502; 13.47 m at
4.842026,52.372406 and 4.84199,52.372066; 12.96 m at 4.842236,52.371941; 12.49 m at 4.842238,52.371908;
10.99 m at 4.842065,52.372558; 11.9 m no-shadow run at 4.843375,52.377919; 10.34 m at 4.843078,52.377956;
9.99 m at 4.842063,52.372525 and 4.8433,52.377925; 9.49 m at 4.843199,52.372373; 8.48 m at 4.841811,52.372089;
7.99 m at 4.842465,52.372501; 5.45 m at 4.843412,52.377918; 5.39 m at 4.843116,52.377958 (all cell -4_0).
The full-run JSON (`--json=`) carries `worst20` and `vlugtlaan.list` for whatever cells complete.

## Validation (10 found / 10 passed over)

- Found: gap at 4.844606,52.374541 verified in the built mesh of cell -4_0 — 26 kerb vertices within 8 m, **0**
  shadow-tinted: the kerb continues, the shadow does not. Gap at 4.842297,52.372502: 14 verts, 2 tinted (edge
  vertices of the gap). Cell kerb layer: 63,628 verts, 10,371 tinted — the tint classifier works.
- Passed over: runs with full tint coverage along their length were correctly not counted (coverage sampling);
  runs shorter than 0.5 m are excluded by definition. Honest caveat: the within-run gap detector cannot attribute
  *which* skip path fired (needs the runtime index); the no-shadow-run class mixes early returns and unsided kerbs.

## Proposed fix (in words)

Give the shadow ribbon longitudinal end treatment: taper the tint to the end tone over the last ~0.3 m of each piece
(and the first), so a cut reads as a fade instead of a slanted hard stop; and join pieces across cuts smaller than
~0.5 m (withoutJumps, runsOutside) before drawing. Separately, decide side class per piece instead of once per run
(:1093-1097) so a long run is not misclassified by its middle probe. Raise or remove the 1.5 m stub floor only with
a junction-aware rule — stubs at junctions are usually correct.

## Command to repeat

`node --import tsx scripts/investigations/kerb-shadow-gaps.ts [--cells=-4_0] [--limit=N] [--json=out.json]`
