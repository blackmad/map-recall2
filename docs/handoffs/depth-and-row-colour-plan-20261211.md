# Depth and row colour for ordinary buildings

## Context

David's first-person frame on Brederodestraat (Oud-West) reads flat and staid beside the real street
(his reference shots at nos. 25 and 67, looking west-south-west). Two complaints:

1. **No depth**, by default, on generic, kit and HouseSpec buildings.
2. **Wall colour changes far too often.** The game alternates red, charcoal, cream and orange house by
   house; the real street is long runs of one brown-red brick with white trim.

| In the photo | In the game frame | Cause found in the code |
|---|---|---|
| One brick for 5–20 houses | A new colour nearly every house | Colour is a dice roll per house (`look/wallFamilies.ts` `familyDraw`, seeded by pand id at `bayLook.ts:384`). A re-run of the draw for Brederodestraat gives 42 % of its 64 houses something other than red or brown brick; 15 of them are one building campaign in the city's own data. |
| Windows are dark holes, or mirror the sky | Pale grey panels | Glass is one flat gradient at the *mean* luma measured over 1,921 fronts (`look/cityGlass.ts`). The mean is right; real glass is either dark or bright, never the mean. |
| Dark creases under cornices, sills, balconies, at the pavement | None | There is no contact shade or ambient occlusion anywhere. The sun shadow map cannot make it: `normalBias` is 0.25 m and a texel is 10–16 cm (`lightRig.ts`, `shadowFit.ts`). |
| Shadows across the road and up the far wall | Barely visible | A cast shadow removes only half the sun (`SHADOW_FILL` 0.5). |
| Windows set back in the wall | Flush, or standing proud | Generic houses: windows are painted in the texture and shader on a flat quad. Kit houses: frame and glass sit 1.5–13.5 cm *in front of* the wall (`canalhouseRecipes.ts`). |

Not new: the board already holds "P2 Window depth" (2026-11-13), a contact-shade bake "waiting on David"
(`TODO.md:100`), and the 2026-10-03 street-ensembles study, which measured that the game draws one wall
colour on a builder's terrace 0 % of the time. A row-colour rule was built on 2026-10-24 after the same
complaint on Nassaukade (`look/measuredWalls.ts`, `?walls=measured`) and was never made the default.

Outcome wanted: at the pinned Brederodestraat poses the frame has the photo's tonal pattern (runs of one
brick, dark or mirroring windows, shade in every crease) with no frame-time cost and no darker city.

## Correction, 2026-12-11 (after the audit lane's hand-back)

Two figures above are wrong for `main`. "42 % of its 64 houses something other than red or brown brick"
and "17.9 % grey render" were read from a checkout 479 commits behind `main`. `wall-families.json` was
re-weighted on 2026-12-07 (1051c340ca): the ring's paint and render shares are now about 7–10 %. The
draw is still per pand, so neighbours in one building campaign still differ; Lane A reports the figures
it measures on `main`.

The audit (`docs/reports/wall-family-audit-20261211.md`, lane/wall-audit-20261211 e4b83b669d) read 26
house fronts among the 869 measured pands: "grey render" was right 7 of 13 times, "dark paint" 1 of 4,
"light paint" 0 of 4 (shaded brick and bright trim). Track A item 3 therefore changes: a run is painted
or rendered only when at least two of its measured members agree; a single measured painted reading
takes the run's brick. This is a judgement on a small sample and the two thresholds are named constants.

## Step 0: pin the pose and measure (first, small)

- Named regression poses `brederode-25-wsw` (52.36180, 4.86645, heading 254°) and `brederode-67-wsw`
  (52.36133, 4.86456, heading 249°), first-person eye, in `scripts/perf/framePoses.ts` and
  `scripts/look/crispSpots.ts`. Reference image: the city panorama nearest each pose (open data); the
  pasted Street View shots are not archived.
- New `tests/e2e/street-depth.spec.ts`: settled frame at dpr 2, plus what the engine was doing: tier,
  notch, shadows on or off, caster count. Cast shadows look absent in David's frame; confirm whether a
  tier or the governor dropped them before any lane assumes a cause.
- Baseline numbers, game against panorama: colour-family changes per 100 m of frontage; darkest 5 % luma
  and local luma spread on facade pixels; mean frame luma.

## Track A: one colour per run

Files: `look/wallFamilies.ts`, `bayLook.ts`, `look/wallRows.ts`, `scripts/look/build-wall-rows.ts`,
`threeBuildingMesh.ts:940,1586`, `look/facadeRecord.ts:223`. Flag `?wallRuns=0` restores today.

1. **The run is the seed.** `build-wall-rows.ts` already stamps party-wall rows (BAG years close) into
   the building-facts tiles, city-wide, read by both the live and the baked path. Tighten it: an
   Ordekaart segment (`design-units-v1/segments.json`, 13,730 ring pands) overrides the party-wall row,
   and a row breaks where eaves differ by more than 1.6 m (the street-ensembles rule). `bayLook.ts`
   passes the run seed to `wallFamilyFor`; a house in no run keeps its pand id.
2. **Evidence before dice.** If any member has a measured wall (the 869 in `wall-families.json`, accepted
   readings), the run takes the median measured brick.
3. **Paint and render need a measurement.** An unmeasured run draws among the brick families only,
   shares renormalised. Dark paint, light paint and grey render appear only on a house with its own
   reading, so a painted front is an exception inside its run. Audit first: read 60 crops the survey
   called grey render in the ring (17.9 % of that table looks high; shaded brown brick is a known
   confusion, `measuredWalls.ts` `brick-dull`).
4. **Mixed hash.** The draw's FNV-1a has no final mix, so seeds that differ in their last characters
   land together (all 13 Brederodestraat segment seeds fall in 0.84–0.95). Add a finaliser, new path only.
5. **Tone.** Per-house jitter ±10 % becomes ±3 % inside a run; the run keeps a ±6 % tone of its own.
6. **A2, same seed, own flag `?runDesign=0`:** crown choice, window style and the per-building storey
   and ground-floor scale (0.93–1.09, 0.92–1.12) are drawn once per run, so floor lines and cornices
   line up. This is the 2026-10-03 "one builder's terrace drawn as one" item.

Gate: `scripts/check-street-ensembles.ts`, runs drawing one wall family, 0 % → at least 90 %; pins
Kinkerstraat 1903, Javastraat, and new Brederodestraat 32–60; Rozengracht and Haarlemmerdijk stay
ungrouped. Needs a world recompile (`world:compile --no-policy --shell`, shells and far installed).

## Track B: darks, contact shade, relief

**B1. Glass with a view** (shader only; generic windows and the kit glass slot). Flag `?glassView=0`.
`look/windowSdf.ts`, `look/cityGlass.ts`, `look/glassReflect.ts`, `look/cityLook.ts`.
Ordinary glass takes the analytic environment that tagged landmark glass already uses (`glassReflect.ts`:
sky above the skyline, the row opposite at it, the street below, Fresnel) over a dark interior. A window
seen square-on goes dark; one seen at a glancing angle or above the skyline mirrors the sky; it changes
as you ride. Interior lightness varies ±15 % per window. Constraint: mean glass luma over the pinned
frame stays within 10 % of `CITY_GLASS_RULE`, so this is the measured glass with its real spread.
`glassReflect` measured no frame or GPU cost on 2026-11-16.

**B2. Contact shade, baked** (no run-time cost). Flag `?contactShade=0`, byte-identical when off.
- Generic houses (`threeBuildingMesh.ts`, `facadeExtraCore.ts`, `facadeExtras.ts`, `facadeOrnaments.ts`):
  the wall quad is split into bands whose vertices carry a darker `tint.rgb` with the same `layer` and
  `uv`, so the brick runs on through the shade: under the crown, at the pavement, under balcony slabs,
  erkers and door canopies. A sun-facing wall gets the crown's real shadow depth (projection ×
  tan 40° ÷ cos of the wall's angle to the sun; the sun is fixed); other walls get a soft gradient.
  `FlatTri` gains an `ao` factor for soffits and re-entrant faces (0.68 / 0.72 / 0.55, from
  `docs/plans/storefronts-3d-neon-plan.md`), folded into the colour because the lit path ignores
  `tint.a`. Strips at least 8 cm proud get end faces. Near chunk only.
- Kit houses: the contact-shade bake already proposed on the board (`TODO.md:100`), in
  `buildingRecipe/fit.ts` and `blockBuilding/dressings.ts`; approving this plan approves it. Ships in B5.

**B3. Shadow strength: David's pick from a strip.** `SHADOW_FILL` 0.5 / 0.35 / 0.25 at the pinned poses
and the five calm-look spots. `SUNNY_SHADE_RATIO` stays 0.55 (his 2026-10-16 ruling). Same lane tries a
street-level shadow box (half-size 60 m, `normalBias` 0.08 when the eye is under 5 m) so balconies and
cornices shadow their own wall; it ships only with no acne on grazing walls and a clean ride gate.

**B4. Window reveal in the facade shader** (generic houses). `look/windowSdf.ts`. The pane is drawn
10 cm (brick) or 4 cm (render) behind the wall along the view ray, the frame from screen derivatives of
the facade uv, no new vertex data; the uncovered strip is the reveal, lit by side, with the sun's shadow
of head and jamb across frame and glass. It fades with the existing small-window fade. A shader reveal
alone was at the blind judge's noise floor on large buildings (HISTORY, round 3), so this comes after B1
and B2 and is dropped if a blind A/B cannot tell B1+B2 from B1+B2+B4.

**B5. Kit faces: recessed windows by default.** `canalhouseOpeningRecess.ts`, `canalhouseRecipes.ts`,
`buildingRecipe/fit.ts`. Ordinary kit windows get `recessM` (a cut hole with four reveal faces, as doors
and the large tier already have) in place of proud frames, plus B2's bake. Pilot on helmers-79-97,
nassau-145-152 and schuyt-18-34, in-game frames, David approves, then one batch re-export of the
installed chunks (goldens `--write`, lods, `block-face:shards --import`, covers, shells).

## Left out, and why

- **Screen-space ambient occlusion.** Covers everything at once, but costs a render-target pass and GPU
  time every frame and can shimmer in motion. Revisit only if the bake falls short, with a ride-gate read.
- **More dice extras** (balconies, downpipes, fins, bikes). Each was cut back or removed on David's
  feedback. Parts that stick out come from faces and specs with evidence.
- **A darker shade side.** Lifted on his ruling; the depth here comes from local darks.
- **Local branch `lane/citywide-generic-look-20261208`** (one unmerged commit of painted sill and window
  shading that ignores the sun). Its pavement-contact idea is in B2; the rest is superseded by B1 and B4.

## Order and ownership

Lanes run on Opus, Sonnet or Haiku only (David, 2026-12-11); the model is set on every spawn. One
worktree per lane via `scripts/worktrees/new.sh`, each with its own dev-server port.

| Round | Lane | Model |
|---|---|---|
| 1 | Step 0: poses, `street-depth.spec.ts`, baseline numbers | Sonnet |
| 1 | A: row colour (after Step 0's baseline) | Opus |
| 1 | A audit: read 60 grey-render crops | Sonnet |
| 1 | B1: glass with a view | Opus |
| 2 | B2: generic contact shade | Opus |
| 2 | B3: shadow-strength strip | Sonnet |
| 2 | B3b: street-level shadow box trial | Opus |
| 2 | A2: run design | Opus |
| 3 | B4: window reveal | Opus |
| 3 | B5: kit pilots (three faces) | Opus |
| 3 | B5 batch re-export, goldens, lods, covers | Haiku |
| each | Blind A/B judge, never the builder; Sonnet does not accept its own pairs | Opus |
| each | Pose registry entries, board and notes upkeep, worktree setup | Haiku |

This session writes the briefs (including the B1 and B4 shader maths), reads the pairs and integrates
on `integrate/depth-20261211` in its own worktree. `map-recall2-55` is the busy session pushing `main`: ask it before any push or world compile,
one compile at a time. Each default flips only on David's page for that round. `TODO.md` moves the three
board items above under this plan; `HISTORY.md`, a What's New note and screenshots-repo images go with
each visible flip.

## Verification

- **Page per round** (a local page, `artifacts/depth/<round>/`): panorama, before, after at the two
  pinned poses, world settled, dpr 2. Pairs are diffed first; an invisible change is dropped.
- **Blind A/B** by an Opus judge that did not build it: which frame is closer to the panorama, at the two
  poses plus Nassaukade 506, one canal front and one post-war street (the no-harm spot); 4 of 5 to claim.
- **Numbers:** colour-family changes per 100 m against the panorama; ensemble runs in one family ≥ 90 %;
  darkest-5 % luma and local spread move toward the panorama; mean frame luma within 3 %; mean glass
  luma within 10 % of the measured rule.
- **Perf:** headed ride gate at dpr 2, `npm run perf:free-ride-hitches -- --real`, alternating on/off
  pairs, same sign in both; `npm run perf:counts` (programs ≤ 45, no new textures, near-chunk triangle
  growth from B2 and B5 reported against `tests/perf/frame-budget.json`). Lanes hold while David rides.
- **Checks:** `npm run test:look`, `test:three-buildings`, `test:facade-extras`, `check:rows`,
  `house:row-hash` byte-identical with every new flag off; `test:fit-golden` for B5;
  `test:canal-game-structure` after each merge; `check:canal` before integration; main CI after a push.

## Amendment, 2026-12-11 afternoon: real openings replace the shader reveal on generic houses

David asked "are we doing anything to give flat generic houses some 3d structure?". As approved, the plan
gave generic houses shade (B2) and a shader-drawn reveal (B4), and kept real recessed geometry for kit
houses (B5). That is not structure. B4 becomes a geometry lane: window and door openings cut into the
generic wall, with reveal faces and the window drawn on a set-back quad (10–12 cm; doors and shared
entrances 30–60 cm), near the rider only, flag `?wallOpenings`, default off, byte-identical off. It
reuses B2's wall grid (`wallShadeGrid.ts` marks cells by rectangle so they can be skipped or set back) and
runs after B2 on the same files. Step 1 is the triangle cost at the pinned poses against
`tests/perf/frame-budget.json`. Parts that stick out (balcony ironwork, bay windows, door steps, deeper
cornices) are drawn once per run in A2, from evidence, not as per-house dice.
