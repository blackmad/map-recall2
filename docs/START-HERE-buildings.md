# Start here: adding buildings to Ride Amsterdam

> **House line (2026-11-10):** a house's facts now go in one record, the HouseSpec. Read
> [`docs/house-line.md`](house-line.md) first; the steps below that it supersedes are being replaced station by station.

This is the entry point for anyone, person or agent, who wants to add or
improve buildings in the game. Read it in full first. It is short on purpose,
and it links to the deeper docs instead of repeating them.

Read these next, in this order:

1. [`CLAUDE.md`](../CLAUDE.md): working agreement, product principles,
   verification rules. Codex, Claude and other agents should all follow it.
2. This doc, then [`MODELING-GUIDE-antigravity.md`](MODELING-GUIDE-antigravity.md)
   (fidelity floors and the low-poly mistakes of December 2026) if you will
   build or change a model.
3. The section of [`buildings-pipeline.md`](buildings-pipeline.md) for your
   kind of work (see §2). Don't read the whole 1,500 lines.
4. [`LOOK.md`](LOOK.md) "Palette and saturation", if you choose colours.
5. One or two installed examples of your kind (named in §2). There are 300+
   builders; don't read them all.

---

## 1. Setup

```sh
git clone --filter=blob:none https://github.com/blackmad/map-recall2.git   # ~1 GB; full history is much larger
cd map-recall2
npm ci
npm run dev                          # tsx server.ts on PORT (default 3000)
```

- The ride is at <http://localhost:3000/canal-drive/>. The gallery pages below
  are served from the same server.
- If several agents work at once, give each its own git worktree, its own
  branch and its own port: `PORT=4450 npx tsx server.ts`. Playwright reuses
  any server already on its port, so set `PW_PORT=<your port>` for e2e runs.
- Stop your server by its port's PID:
  `kill $(lsof -t -iTCP:<port> -sTCP:LISTEN)`. Never `pkill` by pattern,
  because other agents' servers match the same pattern.
- Run one browser-heavy job at a time per machine. The maintainer's machine
  has a lock wrapper at `/tmp/canal-pw.sh`; if it exists, run Playwright and
  `review:sheet` through it (`bash /tmp/canal-pw.sh <command>`).
  Wrap each capture or sheet separately, never a batch script that loops over
  several: the wrapper holds one of three machine-wide slots for the whole
  command, and a 50-minute batch starves every other lane and the
  integrator's gate (2026-11-07). The queue is first come, first served.
  Never wrap `house:frames`, because it takes its own slot; batch lists with
  `--lists`. Push your lane branch unwrapped: the pre-push hook runs the
  browser smoke only on pushes to `main` (docs/browser-queue.md).
- If `git` misbehaves in your agent's shell on the maintainer's Mac, use
  `/usr/bin/git`. That's a local wrapper issue, not a repo rule.
- Raw API responses are cached under `.cache/` (untracked). Review output goes
  to `artifacts/` and `staging/`. Don't commit either unless a doc says so.

Before you start any building, check that nobody has done it already:

```sh
git log --oneline origin/main -i --grep "<building or street name>" | head
grep -n "<id or BAG pand>" src/canalRecall/landmarks/manualCatalogue.json | head
ls scripts/landmarks scripts/building-recipes/houses scripts/block-face/faces | grep -i "<name>"
```

Two models on one ground fail `npm run test:building-taxonomy`
(`modelOverlap.test.ts`).

---

## 2. The three kinds of building work

Every placed model is exactly one category: `landmark`, `ordinary` or
`street-survey` (typed in `src/canalRecall/buildingCategory.ts`). The work
splits into three tracks.

### A. Bespoke landmarks (hand-written builder → GLB)

For destinations and recognisable buildings: churches, museums, theatres,
stations, ornamented historic fronts.

- **Code:** `scripts/landmarks/<id>-builder.ts` with
  `<id>-spec.json`, `<id>-footprints.json`, `<id>-elevations.json` and
  `<id>-inventory.json`. Shared tools: `BuildingTools` in
  `scripts/landmarks/cultural-builders.ts`, footprint shells and roof planes
  in `scripts/landmarks/house-geometry.ts`.
- **Register:** an entry in `src/canalRecall/landmarks/manualCatalogue.json`,
  plus one dispatcher line in `scripts/landmarks/build-manual-landmarks.ts`.
- **Gallery:** `/canal-drive/manual-landmarks.html?only=<id>`.
  The gallery and the game read the catalogue from the committed
  `js/signature-placement.bundle.js`, which a lane does not rebuild: until the
  integrator does, a new `<id>` is missing from both (`window.review.total`
  is 0, no `.view canvas`; the review sheet's IN GAME column used to time out
  on it, #139). For a scripted capture, call `routeFreshSignatureBundle(page)`
  from `scripts/landmarks/fresh-signature-bundle.ts` before `goto` (it serves
  an in-memory esbuild of the checkout's catalogue), then wait for
  `window.review.done && window.review.loaded.includes(id)` before
  screenshotting `.view canvas`. `review:sheet` and
  `scripts/landmarks/ingame-capture.ts` (desktop + phone in-game shots) do
  this already.
- **Queue:** `public/canal-drive/landmark-backlog.json` (regenerated by
  `scripts/landmarks/build-poi-backlog.ts`), requests in
  `public/canal-drive/poi-work-queue.json`, dashboard
  `/canal-drive/landmark-queue.html`.
- **Examples:** `westerkerk-builder.ts`, `noorderkerk-builder.ts`,
  `europarking-marnixstraat-builder.ts`.
- **Budget:** < 40,000 triangles, < 500 KB, no textures. Every material has a
  `materialSlot` and a `tint`.
- **Full recipe:** [`deepseek-modeling-lanes.md`](deepseek-modeling-lanes.md)
  §B5 (step by step), [`buildings-pipeline.md`](buildings-pipeline.md)
  "Bespoke landmark lane" and "Acceptance checklist", and
  [`landmark-building-recipe.md`](landmark-building-recipe.md) §2–§7
  (research sources, the elevations format).

```sh
node --import tsx scripts/landmarks/landmark-brief.ts --pand=<16-digit BAG id> --id=<id>   # brief + inventory skeleton from panoramas
node --import tsx scripts/landmarks/build-manual-landmarks.ts --only=<id>                   # export the GLB
npm run audit:glb -- --id=<id>                 # hard gates, inventory, z-fight
node --import tsx scripts/landmarks/check-glb-openings.ts --id=<id>   # openings stand on their walls (allow-list may only shrink; build-manual-landmarks runs it too)
npm run check:landmark-inventory -- --id=<id>
npm run check:manual-landmarks
npm run compare:facades -- --id=<id>           # openings per storey vs your elevations spec
npm run check:osm-under-models
npm run test:building-taxonomy
npm run review:sheet -- --id=<id> --inventory --port=<port>   # photo | matched render | overlay | IN GAME, per wall
```

### B. Large buildings (`kind: "large"` recipes on the 3DBAG shell)

For grid-fronted modern and civic buildings: schools, libraries, offices,
halls. It uses a facade system per wall group, on the 3DBAG LoD2.2 shell.

- **Code:** `scripts/building-recipes/houses/<id>/intent.json`, with the kit
  in `src/canalRecall/blockBuilding/` and `src/canalRecall/buildingRecipe/`.
- **Gallery:** `/canal-drive/manual-ordinary-buildings.html`.
- **Examples:** houses `oba-slotermeer`, `stadsloket-noord`,
  `politie-van-leijenberghlaan`, `amsterdams-lyceum`.
- **Budget:** ≤ 12k triangles.
- **Full recipe:** [`deepseek-modeling-lanes.md`](deepseek-modeling-lanes.md)
  §B6 and [`buildings-pipeline.md`](buildings-pipeline.md) "Large tier".

```sh
node --import tsx scripts/pand-reference/all-walls.ts --pand=<pand> --archive --min-len=8 --max=12   # wall photos
node --import tsx scripts/building-recipes/facts.ts --house=<id> --pand=<pand> --large
node --import tsx scripts/building-recipes/walls.ts --house=<id>          # which 3DBAG surfaces form which wall
node --import tsx scripts/building-recipes/measure.ts --house=<id> --write   # measured colour, glazing, windows, bays
node --import tsx scripts/building-recipes/large.ts --house=<id> --strict    # GLB + gates + contact sheet with likeness
npm run test:large-tier
node --import tsx scripts/building-recipes/install-large.ts --house=<id> --install
npm run check:stale-installs
```

If no street-facing wall has a usable panorama, stop and report "no
evidence". Don't build from a guess.

### C. Ordinary streets: block faces, house types, neighbourhoods

This is the work with the most leverage: one side of a street between two
cross streets, authored as one unit and compiled into one chunk GLB. It draws
on a shared library of house types that whole neighbourhoods reuse.

- **Code:** `scripts/block-face/faces/<face>/intent.json` (schema
  `src/canalRecall/blockFace/intent.ts`), with the type library in
  `scripts/block-face/types/<district>/<type>.json`. Per-house canal-house
  recipes (`kind: "canal-house"`) live in `scripts/building-recipes/houses/`.
- **Gallery:** `/canal-drive/street-surveys.html`.
- **Examples:** face `nassau-145-152` (the benchmark, see §3) and
  `clercq-236681`, and the `oud-west` type library.
- **Budget:** ≤ 3,000 triangles per front.
- **Full recipe:** [`buildings-pipeline.md`](buildings-pipeline.md)
  "Block-face authoring", "House types for street surveys", "Shared
  house-type library"; for whole neighbourhoods,
  [`buurt-generator-20261016.md`](buurt-generator-20261016.md).

```sh
node --import tsx scripts/block-face/intake.ts --face=<id> --street=<Street> --seed=<pand>   # rectified strip of the whole face
#   write scripts/block-face/faces/<id>/intent.json while looking at staging/block-face/<id>/strip-labelled.png
node --import tsx scripts/block-face/compile.ts --face=<id>             # chunk GLB + gates + interference (add --install on your branch)
node --import tsx scripts/block-face/review.ts --face=<id>              # photo | ortho model | 50 % overlay strip sheet
npm run test:block-face
PW_PORT=<port> npx playwright test tests/e2e/block-face.spec.ts --project=desktop --project=iphone
```

The current priority is kits and repeated buildings over one-off houses: a
type that fixes a hundred fronts beats one more bespoke house.

---

## 3. The acceptance bar

**Likeness to the photo is the bar. Passing gates is not.** Batches of
large-tier buildings that passed every gate were rejected as "awful", because
the photo showed dark brick and tall glazing and the model had tan brick with
punched windows. A wrong kit is worse than the plain 3DBAG box, and "do not
install" is a valid outcome.

- **Improve the kit; don't fit the nearest option.** When the photo shows
  something no component or system can express, add it in your change: typed,
  unit-tested, and byte-identical for every model that doesn't use it
  (`npm run test:building-recipes`; `fit-golden` must not move for other
  houses). Every report lists what the kit still cannot express.
- **Measure, don't guess.** Wall colour, glazing fraction, window shape and
  bay rhythm come from the rectified crop (`measure.ts`,
  `palette-from-strip.ts`). Take tints from sunlit crops; the city already
  reads too dark, so never darken a colour to make it "feel" historic.
- **Windows and white accents.** On canal houses, record the window kind,
  head shape and pane layout per storey, how storeys diminish upward, and
  the white accents: speklagen (white bands), arch rings, keystones, sills on
  consoles, quoins, eared surrounds, white frames. Review sheets show the
  window row against the photo.
- **The benchmark is Nassaukade 152–145** (`nassau-145-152`, write-up in
  [`nassaukade-506-20261014.md`](nassaukade-506-20261014.md)). It has narrow
  fronts painted near-black, brown and tan, continuous white bands at every
  lintel and sill, eared white surrounds with keystones, sash windows that
  diminish upward, timber balconies with turned white rails, a two-storey
  bay window and pediment dormers. Any change to the 1890s kit vocabulary is
  checked against this face's strip.
- **Roofs come from the front, not 3DBAG.** When a front has a measured
  crown, eaves line or parapet, generate the roof from it: a saddle under the
  crown, flat behind a parapet. Never put a roof plane above a measured crown
  (gate `roof-under-crown`). Use 3DBAG roofs only for rear wings and plain
  cornice fronts with no measurement.
- **Gables are symmetric.** Stepped, neck and bell gables are almost always
  symmetric. A lopsided gable means a 3DBAG plane above the crown, or a step
  count read off an occluded flank.
- **Rows are coherent.** In a run of three or more houses of one type built
  within ±2 years, clamp an unmeasured eaves or ridge more than 0.8 m off the
  row line to the line, unless the photo skyline confirms it. Print every
  clamp on the sheet.
- **Ornaments make the building.** For landmarks, inventory every relief,
  sculpture, crest, gable stone, sign, clock and canopy on every wall before
  writing geometry (`<id>-inventory.json`). "No component" is never a reason
  to skip one. The Hoofdbureau van Politie once shipped without its
  coat-of-arms relief because its brief was written from memory.
- **Never describe a building from memory.** Every feature comes from a
  photo or a cited source. A wall without a photo is labelled `inferred`.
- **Judge every wall, bay by bay.** "Recognisable from its best side" let
  blank walls through (Nassaukerk) and scattered windows on five identical
  bays (Het Pakhuis).
- **Review at gallery size, from all four sides.** Open the gallery card at
  full size and check that every part has a building behind it. Downscaled
  strips once hid a "door without a building" (Oudemanhuispoort). Then check
  the `review:sheet` IN GAME column from where riders pass.
- **Statues are not kit work.** Sculptures go to the reconstruction or
  impostor track ([`sculptures.md`](sculptures.md)), never primitive kits.
- **Uncertainty is a hold.** Anything you list as uncertain blocks the
  install. Never weaken a check: no raised baselines, loosened thresholds or
  allowlist entries to get green.

Geometry rules that gates enforce: metres, native scale 1; trim at least
5 cm off the wall (10 cm for roof sheets) or set into a cut hole, never flush
and never 2–3 cm proud (z-fighting; a new export may carry at most 0.5 m²);
windows on a real wall, never across a corner; roofs face up and meet their
supports; courtyards, holes, underpasses and passages stay open; never pad a
footprint into a rectangle that hides a neighbour.

### Open data only

Use the Amsterdam panorama API (CC BY 4.0), BAG (CC0), 3DBAG (CC BY 4.0),
AHN, BGT, the RCE monument register (CC0), the Stadsarchief Beeldbank (rights
per record), OSM, and Wikipedia/Wikimedia Commons (licence recorded).
**Never** use Google or Apple imagery, Street View, Earth or photorealistic 3D
tiles, even as a quick reference for a model. Never copy a third-party mesh,
and never put photo pixels on a model. The house style is texture-free flat
colour. Source details:
[`research/amsterdam-open-sources-20261009.md`](research/amsterdam-open-sources-20261009.md).

---

## 3a. House construction and review rules (2026-11-13, after the belt-20261113 rejection)

The user rejected the 175-house belt batch (round 125) from its What's New sheet: houses that
looked shifted into their neighbours, new gaps, a lost dormer, a bad gable, a house too small.
The batch had been accepted on counts and front-strip previews. These rules replace the old
reviewer checklist for every ordinary-house route (A generic mesher with specs, B shader
facades, C recipe GLBs) and for any per-house model.

### Construction

- The mesh plan is the pand's BAG polygon: not its bounding box, not the front width extruded.
- Party walls lie on the shared edges.
- Nothing crosses the front line except a stated stoop, awning, bay or hoist beam, and nothing
  reaches the carriageway.
- Hard gates are computed on the shipped mesh, per house (`scripts/building-recipes/install-audit.ts`,
  `src/canalRecall/buildingRecipe/installAudit.ts`): area outside the pand polygon; intrusion into a
  neighbouring pand over 0.2 m; uncovered street frontage over 0.2 m; front protrusion beyond the
  stated parts. A failing house is held (`hold-installs.ts`, `ordinary-buildings-data/held.json`)
  and falls back to route A with its measured spec.
- `footprintIoU` on catalogue entries was never a mesh measure: it was the mesh-sharing IoU
  (this footprint against the footprint of the house whose mesh it reuses). It is now
  `shareFootprintIoU`. Do not cite it as placement evidence.
- A crown read in the photo must survive into the model; a dropped crown is a hold, not a log line.
  The crown gate compares model with spec, so it cannot catch a wrong spec: an independent photo
  read (the D1 reader) is the check against the house.
- A flank that differs from what the neighbours expose is closed and plain: no windows on a party wall.
- Policy for ordinary houses (David, 2026-11-13, reversing 2026-11-10): no new per-house models.
  Their HouseSpecs are drawn by the ordinary renderer (route A). Per-house models continue for
  landmarks, bespoke buildings and repeated instanced types (kit types, block faces for genuinely
  repeated rows). Installed models stay where they pass the audit and the in-row review; no mass
  removal; a held one falls back to route A with its spec. Route C (the completer) stays parked.
  Houthaven unique buildings are bespoke/large-recipe work, not covered by this.

### Review

1. Nothing is reviewed outside the game. A verdict needs in-game frames of the house in its row:
   one square view (under 30°, whole front and crown in frame, nothing in front) and one oblique
   from each side with the party walls in view. A frame that is clipped, blocked, or flagged
   `otherBuilding` / `neighbourCovers` counts as not reviewed, and not reviewed means not published.
2. Read in this order, one written line each: (a) plan and position; (b) gaps and flanks;
   (c) outline against the sky; (d) rows and bays; (e) colour and dressings. A fail at (a), (b)
   or (c) ends the review.
   At (d), go door by door and along the roof edge: a stripe across a door, a door without depth, a pale
   back in an open landing, a dark board without a name, a gutter that steps at the joint. David stopped
   at each of these on 1 January 2027; `scripts/twins/README.md` has the list and what to do.
3. Every tool flag blocks the pand until it is fixed or waived in writing with a reason. Game edge
   error over 3 % is a flag.
4. The model must beat the fallback: the sheet is photo | route A with the same spec | the model.
5. The reviewer is a fresh agent that did not build the model and does not see the lane report.
   The integrator reads the row sheets before any publish.
6. One street row per publish, about 20 houses at most. Re-run the same frames on the published
   world before writing the note. The note's picture is the square view, and its text may not
   call a house with an open fail "close".
7. Counts are a report line, never an acceptance.
8. Acceptance frames are shot on the players' world: the default compiled cells (compile the
   cells round the spot with `npm run world:compile -- --shell --at=<lat>,<lng> --install`, never commit them), not `?world=live`; `world=live` is for iteration
   only. Every caption names camera, FOV, pixel ratio, engine and world.
9. Plot-true: every house the game draws, by any route (near chunk, baked shell, installed model,
   held fallback), keeps its walls on its BAG plot within 0.2 m, stated projecting parts excepted.
   Nothing moves a house to tidy a row. Held by `check:building-projection-scale` (named regression:
   Haarlemmerdijk 29, 0363100012167795) and `test:plot-true` (drawn wall vertices against BAG rings
   in the live scene). Background: until round 129 the generic layer was placed with MapLibre's
   mean-radius metre while its meshes are in equatorial metres, so every generic building sat 0.112 %
   of its distance from ORIGIN too far out (1.6 m at Haarlemmerdijk, 4.4 m at the city edge) on both
   engines; that, not the models, made the overlaps and gaps on the rejected belt sheet. A north-south
   curvature residual remains away from ORIGIN's latitude (calculated ~1.3 m at Zuidas).
10. Likeness frames are first-person 72°, 1440×900 at `?dpr=2`, pitched to hold the whole front and
   crown, with the photo cropped to the same window; if the front does not fit, step back, never
   widen the FOV. Each row sheet and What's New pair adds one as-played frame (default engine, default
   chase camera, dpr 2), and notes lead with it. Wide pano-FOV frames serve the tool flags only; their
   picture supports no acceptance. `thinFade=0` is an "is it drawn" check, never the look. Panels at
   least 700 px wide, three columns: photo | today | candidate. Before rule 10 every sheet showed about
   a quarter of the facade pixels David plays at, with thin white parts (speklagen, cornice trim)
   dithered out: verdicts on amount of white, band thickness or thin dressings from before 2026-11-13
   evening need a rule-10 re-look before they are quoted.

## 4. Landmark integration rules

A modelled landmark is part of three game surfaces, and is not complete until
all three are audited together:

1. a selectable route destination;
2. a geographically correct map pin and label;
3. a meaningful info card with research source links.

Reuse genuine extract identities. Parts of one complex share one POI; don't
manufacture duplicate destinations for aliases or mesh parts. A selected
destination never silently becomes another POI when it can't be reached.
Year-built-only metadata is not trivia: clicking such a building selects
nothing.

**Suppression.** A model hides the exact OSM/BAG identities it replaces
(`suppressOsmIds`), only after its GLB loads, and the fallback returns if
loading fails. That covers every ordinary building layer, including the
pyramidal-roof renderer. Neighbours stay visible: no padded rectangular
suppression. When a new model replaces an older one on the same ground, set
the old entry to `status: "held"` with a `heldReason`, or add it to
`SHADOWED_BY_LANDMARK` in `src/canalRecall/landmarks/ordinaryModels.ts`, in
the same commit.

**Signage.** Don't paint building names on for identification; the map
label names the POI. Model a real sign only when it is a defining
architectural feature. Fit it to its real panel and wall plane, and match
the lettering's family, weight and proportions as closely as geometry allows.
Record an approximate font match when the typeface is unknown.

**Research.** For a historic landmark, make one bounded address search in the
Stadsarchief Beeldbank and read its monument-register description early.
Compare dated drawings with current photos.
[`landmark-building-recipe.md`](landmark-building-recipe.md) §3 lists the
sources.

---

## 5. Source archiving

Every model keeps its evidence: original panorama crops, register pages,
survey and API responses, with provenance and dates.

- **Maintainers** archive per model id into the `map-recall2-source-data`
  checkout on the SSD:
  `python3 scripts/landmarks/archive-model-sources.py --only <id> --verify --destination <source-data worktree>`
  Push only what cannot be made again (verdicts, labels, notes, manifests, web
  originals); crops, strips and downloads stay on the SSD. See
  [`landmark-building-recipe.md`](landmark-building-recipe.md) "Archive every
  source, push only what cannot be made again".
- **Outside contributors** without access: keep the sources under
  `artifacts/` (untracked), and list every panorama id, URL and licence in
  your report so the maintainer can archive them.

Record panorama ids and source URLs in the intent's `sources[]` / `notes[]`,
or in the brief, so the evidence survives even if the crops don't.

---

## 6. What you may edit, and how to hand back

**You may edit:** your own builder, spec, footprint, elevations, inventory and
brief files under `scripts/landmarks/`; your houses, faces and types under
`scripts/building-recipes/houses/` and `scripts/block-face/`; the kit modules
your building needs (`src/canalRecall/blockBuilding/`,
`src/canalRecall/blockFace/`, `src/canalRecall/buildingRecipe/`,
`src/canalRecall/landmarks/`), each with a test; your entry in
`manualCatalogue.json` and one dispatcher line; the model outputs the build
writes for your id.

**The integrator owns these; don't edit them, ask instead:**
`public/canal-drive/TODO.md`, `public/canal-drive/HISTORY.md`,
`package.json` and lockfiles, `public/canal-drive/game.js`,
`public/canal-drive/index.html`, generated bundles
(`public/canal-drive/js/*.bundle.js`), `public/canal-drive/models/covers.json`,
and the baselines and goldens (`scripts/landmarks/geometry-audit-baseline.json`,
`scripts/building-recipes/fit-golden.json`, `large-mesh-golden.json`). If a
check needs one regenerated, put the exact command in your report.

**Hand back** a branch, a commit SHA and this report:

```
BRANCH: <branch>    HEAD: <SHA>    KIND: landmark | large | block-face/type    ITEM: <id / name>
OUTCOME: ready to install | held (why) | do not install (why) | blocked (why)
FILES: <new/changed files>
IDENTITY: pand ids replaced, OSM ways suppressed, neighbour kept visible
SOURCES: panorama ids + dates, URLs with licence
NUMBERS: triangles, GLB KB; z-fight m² before -> after; likeness per wall group
GATES: <command -> summary line, one per line>
SHEETS: paths to review sheets / contact sheets / gallery views from four sides
INFERRED: walls or parts with no photo evidence
KIT CANNOT YET EXPRESS: <list>
UNCERTAIN: <list; each one is a hold>
INTEGRATOR TODO: covers rebuild, bundle rebuilds, baseline changes, etc.
```

Report failures as failures. "Gate X still fails at Y m²" is useful.

**After an install, the integrator** rebuilds covers
(`npx tsx scripts/build-covers.ts`, copy `artifacts/bag-tiles/covers.json` to
`public/canal-drive/models/covers.json`, then `npm run check:covers`). They
rebuild the signature bundle if suppression or material overrides changed
(`npm run check:signature-bundle`), and the landmark LODs for a new GLB
(`npm run build:landmark-lods`, `npm run check:landmark-lods`). For block
faces they also run
`npx tsx scripts/look/build-chunk-wall-exposure.ts --write`. Then they run
`npm run check:canal` and update TODO/HISTORY.

---

## 7. Pitfalls earlier lanes hit

- **Fitting the nearest kit option** instead of extending the kit (§3).
- **Writing a brief from memory**, which missed the signature ornament.
- **3DBAG roofs above a crown, and lopsided gables:** the user's most
  repeated corrections.
- **Too dark.** Measured tints from overcast panoramas read dour; use sunlit
  crops.
- **Two models on one ground:** hold or shadow the old one in the same
  commit.
- **Treating gates or aerial strips as acceptance.** Look at the gallery card
  and the IN GAME frame.
- **Hand-merging generated files.** On a conflict in goldens, `covers.json` or
  bundles, take one side and regenerate. Never hand-edit them.
- **A shell timeout shorter than the job.** Surveys, builds and sheet runs
  take minutes, so give long-running commands a long timeout instead of
  polling in the background.

The living references are [`buildings-pipeline.md`](buildings-pipeline.md)
(pipeline, schemas, gates, measured results) and [`LOOK.md`](LOOK.md) (art
direction). [`README.md`](README.md) indexes the rest of `docs/`.
