# Lane E (depth programme), wall finishes: plaster, stucco and painted walls that draw with no texture

Brief as given by the integrator of `integrate/depth-20261211`, 2026-12-11. Saved verbatim in substance.

## Where you work
- Worktree: `/Users/blackmad/Code/map-recall2-worktrees/wall-finish-20261211`, branch `lane/wall-finish-20261211`,
  based on `integrate/depth-20261211` at 1c55cde907. Dev port 4475. Work only there. `node_modules` is linked; never
  run `npm install`.
- Use `/usr/bin/git` for every git command. Commit with the pre-commit hook on (it runs `tsc --noEmit`, about ten
  minutes; run the commit in the background and wait). Never `--no-verify`. Do not push. Do not merge into other
  branches.
- Read `CLAUDE.md`, `docs/handoffs/depth-and-row-colour-plan-20261211.md` and the top two sections of
  `public/canal-drive/HISTORY.md` first.
- Not yours to edit: `public/canal-drive/game.js`, `index.html`, `package.json`, lockfiles, `TODO.md`, `HISTORY.md`,
  generated bundles, published data tiles. Other lanes are active in `look/windowSdf.ts`, `look/glassReflect.ts`,
  `look/cityLook.ts` (glass) and `look/runReadings.ts`, `look/runColourRead.ts` (run colour): stay out of those unless
  this brief says otherwise; one line in `cityLook.ts` needs asking first.

## The complaint
Two rider notes in the feedback queue, grouped by another session's triage as "blank walls: the plaster/stucco
families draw with no texture at all":
- `2a163e97`: "buildings with zero texture at all look bad".
- `4c7e50dc`: a white block with scattered, misaligned windows.
Fetch them with `node scripts/feedback/queue.mjs pull --status all --limit 400`. Mark both in-progress under this lane
if the queue tool supports it.

Third example: David's note be48c8da on Jacob van Lennepstraat. The real block (1981) is grey and white render with
white bay windows and a garage gate; the game draws a long plain brick block. Pose `c19-lennep-note` in
`scripts/perf/framePoses.ts` `DEPTH_POSE_DEFS`; panorama
`_pruned-sheets/depth-20261211/poses2/c19-lennep-note/pano.png`.

The triage's wider point: "unmeasured defaults read as wrong… prefer drawing less to drawing a guess", and "accept a
cause on a city-wide census, not on the note's pose".

## What the integrator knew (to verify)
- Wall colour from `look/wallFamilies.ts` (`look/wall-families.json`). `wallRuns` default on: one family per run;
  paint or render only where measured members say so. Audit: grey render right 7/13, paint 1/8. Painted or rendered
  fronts drawn 10,484 → 3,267.
- Walls painted per bay cell in `bayTextures.ts` into a texture array; `bayLook.ts` picks the preset; post-1945 fronts
  take their wall from `modernFacades.ts`.
- The procedural texture array is full (64 + 191 + 1 = 256; `contemporaryFamilyOn.test.ts` pins 191). No new layers,
  no new textures, program count must not grow.
- Brick tone (`?brickTone`) pulls brick swatches to the photographed brick; not paint or render.

## What to do, in order
1. **Census and photos before any drawing.** City-wide, without rendering: buildings drawing a paint or render wall,
   by family, by route (generic, described, kit, modern vocabulary, bare quad) and by period; what the wall surface
   is per route. Then 25 examples over those groups (including both notes and Lennep): the panorama cut and one line
   on the real surface. Count kinds: painted brick; smooth stucco with darker plinth; scored stucco ground floor;
   rendered post-war/1980s blocks with panel joints and bays; survey wrong (brick). Report census, counts and
   proposal by SendMessage before building.
2. **Build the finishes the photos show most, within the atlas.** Painted brick as the brick cell in paint colour (no
   new layer); smooth render with plinth, string course, faint mottling, scored ground floor where the period says
   so (spare cell or analytic from wall uv). Described houses, design units, block faces and kit fronts keep their
   walls and windows unless their description states the finish; no opening count changes; unstated never means
   dice. Flag `?wallFinish` (URL, page global, env, read like `look/c19Windows.ts`; forwarded to workers via
   `engine/workerPool.ts` `withWorkerFlags`), default off, off byte-identical (row hash, census hash, extras chunks).
3. **The misaligned windows of 4c7e50dc** are a second cause: find what draws them and report; fix only if in the
   wall path.
4. **Lennep block**: render is this lane's; bay windows are "read, not drawn": report what the data offers (3DBAG
   footprint steps, BAG year, face/spec) and what a bay-window component would need.

## Checks and frames
- Node: `npm run test:look`, `test:three-buildings`, `check:rows`, `test:fit-golden`, `house:row-hash`, own tests.
  New logic typed under `src/canalRecall/look/` with a test.
- Browser: build all four bundles (`build:canal-3d`, `build:canal-buildings`, `build:canal-three-buildings`,
  `build:canal-engine`), run `tests/e2e/street-depth.spec.ts` via `/tmp/canal-pw.sh` with `PW_PORT=4475`,
  `DEPTH_POSES`, `DEPTH_OUT`, `DEPTH_FLAGS` (always `world=live`), one run at a time. Diff every variant against
  flag-off first (0.00 % = flag did not arrive). Restore bundles (`git checkout -- public/canal-drive/js`), stop the
  dev server by PID. Add poses for the two notes to `DEPTH_POSE_DEFS` and `DEPTH_CRISP_SPOTS`.
- Frames go to `_pruned-sheets/depth-20261211/wall-finish/<set>/<pose>/frame.png` with `pano.png`; a blind judge
  reads them, not the builder.

## Machine and data rules
- Open data only; no paid APIs or model calls; User-Agent with the repo URL.
- `export PAND_REFERENCE_CACHE="$(bash .../_integrator-tools/pano-cache-attach.sh)" || exit 1` before fetching.
- Under 15 GB free start nothing. At most four worker processes, one heavy job.

## Reporting
SendMessage the step 1 findings and proposal first; final report: SHAs, per-route changes with counts, byte-identity
proofs, tests, cost changes, frame folders and flag sets, "read, not drawn", and what the kit still cannot say about
wall finishes.
