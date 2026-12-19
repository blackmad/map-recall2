# Modeling guide for Gemini / Antigravity: Amsterdam buildings at the right fidelity

Read this before you add or change any building model in this repository. It is
written for Gemini running in Antigravity, but it applies to every agent. It
does not replace [`START-HERE-buildings.md`](START-HERE-buildings.md) (setup,
tracks, commands, hand-back) or [`CLAUDE.md`](../CLAUDE.md) (working
agreement); it tells you what "good enough" means here and where earlier models
fell short.

## 1. Why this guide exists

On 13–14 December 2026 Antigravity added 65 bespoke building models. The
maintainer called them awful, and the numbers agree:

| | Median triangles | Triangles per m² of bounding-box wall |
| --- | --- | --- |
| Antigravity models, 13–14 Dec (39, Kinkerstraat excluded) | 5,828 | 1.1 |
| Other agent lanes, 7–12 Dec (177 models) | 16,334 | 3.4 |
| Landmark budget | 40,000 max | |

26 of them had to be rebuilt or given a facade pass the following week
(HISTORY.md, "Low-poly Antigravity landmarks upgraded", 2026-12-17). A few
before → after triangle counts: houtveemloods 2,032 → 21,274; oba-molenwijk
492 → 2,192; oba-ganzenhoef 3,956 → 22,608; onze-lieve-vrouwekerk
3,540 → 14,863; oba-waterlandplein 8,356 → 35,794 (its 65 m tower was missing).

Nearly every model failed in one of three ways. Learn them; the gates now
catch some of them, but not all.

1. **One modeled front, a bare box behind.** Side and rear walls had no
   openings. Eleven models had blank walls of 200–460 m². Huis met de
   Kabouters had its entire front on the garden side.
2. **Sticker facades.** Windows were flat glass quads on the wall plane: no
   reveal, frame, sill or lintel, and no plinth, string course or cornice.
   From the street they read as wallpaper.
3. **Massing only.** A correct footprint extruded to height with a roof slab.
   Houtveemloods was a 130 m warehouse in 2,032 triangles, with no loading
   doors, bays, roof lights, gutters or cladding rhythm.

The 26 custom Kinkerstraat blocks had a fourth failure: each was **coarser
than the kit chunk it replaced** (no frames, sills, lintels, plinth, bands or
cornice; shopfronts as plain glass slabs; roof spikes poking through the
gables). A model that is worse than what it replaces is a regression, however
many triangles it has.

## 2. First decide whether you should build a model at all

- **Ordinary houses do not get per-house models** (policy since 2026-11-13).
  Their facts go in a `HouseSpec` and the ordinary renderer draws them as part
  of a row. Read [`house-line.md`](house-line.md) and the "House rows" rules in
  `CLAUDE.md`. Lanes stage specs (`npm run house:stage`); they never publish.
- **Repeated rows** go through block faces and the shared type library
  (START-HERE §2C). One type that fixes a hundred fronts beats one bespoke house.
- **Grid-fronted modern and civic buildings** (schools, libraries, offices,
  halls) go through the large recipe on the 3DBAG shell (START-HERE §2B).
- **Bespoke landmark builders** (START-HERE §2A) are for destinations and
  recognisable buildings only: churches, museums, theatres, stations,
  ornamented historic fronts.
- Check nobody has done it already (START-HERE §1, "Before you start").

## 3. Fidelity targets

These are floors. A model below them is not done, unless the hand-back
explains, with a photo, why the real building is that plain.

| Kind | Triangle budget | Density floor | Size |
| --- | --- | --- | --- |
| Bespoke landmark | ≤ 40,000 | ≥ 2.5 tris/m² of bounding-box wall (compact footprint); aim for the 3.4 median | ≤ 500 KB, no textures |
| Large recipe | ≤ 12,000 | the kit's facade system on every wall group | |
| Block-face front | ≤ 3,000 per front | at least as detailed as the chunk it replaces (~20 tris/m² of frontage) | |

`npm run audit:glb` warns as `flat-facade` under 1.5 tris/m², and since
2026-12-18 a newly exported GLB **fails** on any undeclared blank wall over
100 m² (`scripts/audit-glb-quality.ts`). Passing these gates is the minimum,
not the target: the low-poly models would have passed most other gates.

Every street-visible wall must have:

- **Its openings, cut into the wall with depth.** Glass sits at the back of a
  reveal (typically 0.10–0.25 m; deeper for thick historic walls), with jambs,
  head and sill. Add a frame, and a sill or lintel where the photo shows one.
  Never a glass quad on, or a thin box proud of, the wall plane.
- **The horizontal lines that make a facade read:** plinth, string courses or
  bands, cornice or parapet, spandrels between storeys on modern grids.
- **A ground floor** with the real entrance (door, recess, canopy, steps) and,
  where the building trades, a shopfront with door, piers and fascia, not a
  glass slab.
- **The roof's real features:** dormers, chimneys, roof lights, plant, ribs,
  gutters, parapets. Roofs come from the front (a measured crown or eaves
  line), not from 3DBAG planes, and gables are symmetric unless a photo says
  otherwise.
- **Every ornament in the inventory:** reliefs, gable stones, crests, clocks,
  signs, canopies, balconies. "No component exists" is not a reason to skip
  one (see §6).

A wall may stay blank only if it is a real party wall (a neighbour stands
against it) or the photo shows it genuinely blank. Declare a party wall in
`<id>-spec.json` `partyWallBearings`, with the neighbour's BAG pand id as
evidence. Every other wall gets openings. Where no panorama shows a wall,
model it from the visible walls' system and mark it `inferred` in the
inventory.

## 4. Workflow

1. **Evidence before geometry.** Never describe a building from memory or
   from a model's general knowledge of "what Amsterdam looks like". Start with
   `node --import tsx scripts/landmarks/landmark-brief.ts --pand=<BAG id> --id=<id>`,
   which writes a brief and an inventory skeleton from the city panoramas.
   For wall-by-wall photos use
   `node --import tsx scripts/pand-reference/all-walls.ts --pand=<pand> --archive`.
   The panorama API directly: `https://api.data.amsterdam.nl/panorama/panoramas/?near=<lon>,<lat>&radius=30`,
   then `/panorama/thumbnail/<id>/?heading=<deg>&fov=100`. Allowed sources are
   listed in START-HERE §3 "Open data only". **Never use Google or Apple
   imagery, Street View or photorealistic 3D tiles, and never put photo
   pixels on a model.** Record every panorama id and date.
2. **Inventory every wall.** For each street-visible wall write storeys,
   openings per storey (shape, head, pane layout, how they diminish upward),
   entrance, plinth, bands, cornice, roof features and ornaments, in
   `<id>-inventory.json` and `<id>-elevations.json`. `compare:facades` checks
   the model against the elevations file, so a missing elevations file means
   that check cannot run (none of the 26 Kinkerstraat blocks had one).
3. **Classify every wall:** modeled, party wall (declared), or inferred.
4. **Build from the shared helpers**, not hand-placed quads (§5).
5. **Export and gate.** `build-manual-landmarks.ts --only=<id>`, then
   `audit:glb`, `check-glb-openings.ts`, `check:landmark-inventory`,
   `check:manual-landmarks`, `compare:facades`, `check:osm-under-models`,
   `test:building-taxonomy` (exact commands in START-HERE §2A).
6. **Look at it from all four sides and from the street.** Render in Node:
   `node scripts/landmarks/landmark-views.mjs <id> - <outDir>`. Then
   `npm run review:sheet -- --id=<id> --inventory --port=<port>` (photo |
   matched render | overlay | in game, per wall). Open the gallery card at full
   size: downscaled strips have hidden "a door without a building" before.
   Put each render next to its photo and list what differs. If you would not
   recognise the building from the street-level frame, it is not done.
7. **Hand back** (START-HERE §6 report), adding the numbers in §8 below.

## 5. Use these helpers

| Need | Use | Where |
| --- | --- | --- |
| Windows laid out per straight wall, set in a reveal | `wallRuns`, `layoutColumns`, `wallRunOpenings` | `src/canalRecall/landmarks/wallRunOpenings.ts` |
| Cut real holes in a wall (jambs, head, sill) | `holedWall`; `cutWall` + `gridOpenings` | `src/canalRecall/landmarks/holedWall.ts`, `scripts/landmarks/block-massing-kit.ts` |
| Fix an existing builder's proud "sticker" panes | window set-in pass | `src/canalRecall/landmarks/windowSetIn.ts` |
| Arched openings | `archOpeningWall` | `src/canalRecall/landmarks/archOpeningWall.ts` |
| Massing from 3DBAG roof levels, ring tidying, spike shaving | `roofLevelBlocks`, `cleanRing`, `simplifyRing`, `straightenRing`, `shaveSpikes` | `scripts/landmarks/block-massing-kit.ts` |
| Shared builder tools, footprint shells, roof planes | `BuildingTools`; `house-geometry.ts` | `scripts/landmarks/cultural-builders.ts` |
| Ornament components (bays, turrets, balustrades, lettering, crowns, …) | one module each, with tests | `src/canalRecall/landmarks/` |

Good builders to read first: `westerkerk-builder.ts` (30,574 triangles; a
historic church done properly), `europarking-marnixstraat-builder.ts`,
`squash-city-builder.ts`. The rebuilt houtveemloods, oba-ganzenhoef and
onze-lieve-vrouwekerk builders show the before/after of exactly the mistakes
in §1 (`git log -p --follow scripts/landmarks/<id>-builder.ts`).

A rebuild of a 90–110 line builder that is all `box()` calls is usually
faster than patching it.

## 6. When the kit cannot express what the photo shows

Do not fit the nearest existing option. Add the component: typed, with a unit
test, and byte-identical output for every model that does not use it. List
what the kit still cannot express in your hand-back. Known gaps as of
2026-12-17: curved or wavy walls, slabs and roof edges; non-rectangular
openings in `holedWall` (pointed-arch doors, segmental heads, round vents,
glazed tracery bays); lowercase and diagonal lettering in `blockLetters`;
glazing that wraps faceted curved corners; deep open canopies.

## 7. Gotchas that have cost earlier lanes days

- **Materials.** Every material has a `materialSlot` and a `tint`; the city
  look recolours by slot. Slot tags per builder palette live in
  `scripts/landmarks/material-slot-tags.ts`. A palette name is just a name:
  `greyBrick` on a flat roof draws the city brick texture ("speckled brick"),
  so give a flat roof a name tagged `bitumen`. Editing
  `material-slot-tags.ts` changes the toolchain hash, so
  `modelSourceHashes.json` moves for every model: say so in the hand-back.
- **Colours from sunlit crops.** Overcast panoramas read dark and the city
  already reads too dark. Never darken a colour to make it feel historic.
  Correct a crop's colour cast (2025 panoramas are often cyan) against the
  white frames.
- **Z-fighting.** Trim sits at least 5 cm off the wall (10 cm for roof
  sheets) or in a cut hole, never flush and never 2–3 cm proud. Windows sit
  on a real wall, never across a corner.
- **Footprints.** Use the BAG polygon, never its bounding box. Never pad a
  footprint into a rectangle that hides a neighbour. Courtyards, passages and
  underpasses stay open. Two models on one ground fail
  `test:building-taxonomy`; hold or shadow the old one in the same commit.
- **Which side is the front.** Check the street side against the BAG ring and
  the panorama camera position. Huis met de Kabouters shipped with its front
  on the garden.
- **LODs are the integrator's.** Far views use `lod1`/`lod2` GLBs built by
  `npm run build:landmark-lods`; a detailed model may need a per-id lod2 cap.
  Report the need; don't regenerate shared LOD data yourself.
- **The live game loads pre-built world cells.** A new or changed model does
  not appear in the default game until the integrator recompiles. Judge with
  the gallery (`/canal-drive/manual-landmarks.html?only=<id>`) and
  `review:sheet`, which build fresh.
- **Never weaken a check.** No raised baselines, loosened thresholds or new
  allowlist entries to get green. A failing gate is reported as failing.

## 8. Self-check before you hand back

Answer each with a number or a yes, in the hand-back:

- [ ] Triangles, GLB KB, and tris/m² of bounding-box wall (from `audit:glb`).
- [ ] Every wall listed as modeled, party (with neighbour pand id) or inferred.
      Largest blank wall in m², and why.
- [ ] Every opening is cut with a reveal; zero glass quads on a wall plane.
- [ ] Plinth, bands, cornice/parapet present where the photo has them.
- [ ] Entrance modeled; shopfront modeled where the building trades.
- [ ] Roof features from the photo present; gables symmetric.
- [ ] Every inventory item placed, or listed as "kit cannot express".
- [ ] Renders from four sides and one street-level frame, each beside its
      photo, with the differences written down.
- [ ] The model beats what the game drew there before (chunk, route A or the
      plain 3DBAG box). "Do not install" is a valid outcome.
- [ ] Gates run, one summary line each; failures reported as failures.

## 9. Working in this repository

- One worktree, branch and port per lane (`scripts/worktrees/new.sh`). Stop
  your dev server by its port's PID when done.
- Don't edit the integrator's files: `TODO.md`, `HISTORY.md`, `package.json`,
  lockfiles, `game.js`, `index.html`, generated bundles, `covers.json`,
  baselines and goldens. Put the regeneration command in your report.
- Commit in small, coherent, verified steps. End each commit message with a
  trailer naming the agent, for example `Agent: Antigravity (Gemini)`, so your
  work can be found later. Commits without a trailer are hard to attribute.
- Push your branch and open a pull request with before/after images; don't
  merge it yourself. An integrator lands PRs.
