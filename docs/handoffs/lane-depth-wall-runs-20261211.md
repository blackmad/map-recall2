# Lane A: one wall colour per run

- Worktree `/Users/blackmad/Code/map-recall2-worktrees/wall-runs-20261211`, branch
  `lane/wall-runs-20261211`, port 4732. Model: Opus.
- Rules: `lane-depth-common-20261211.md` in this folder. Plan: `depth-and-row-colour-plan-20261211.md`,
  Track A items 1–5 (item 6, run design, is a later lane).
- Your files: `src/canalRecall/look/wallFamilies.ts`, `look/wallRows.ts`, `bayLook.ts` (the family seed
  only), `threeBuildingFeatures.ts` (only to carry the run seed), `threeBuildingMesh.ts` (the tone jitter
  at about lines 940 and 1586 only), `look/facadeRecord.ts` (its jitter line), `streetEnsembles.ts`,
  `scripts/look/build-wall-rows.ts`, `scripts/check-street-ensembles.ts`, a new
  `scripts/look/street-colour-report.ts`, their tests, and the worker flag list in
  `engine/workerPool.ts`.

## Why

David, 2026-12-11: "we change house colors way too often / unrealistically". He said the same on
2026-10-24 and 2026-10-03. On Brederodestraat the game alternates red, charcoal, cream and orange house
by house; the street is long runs of one brown-red brick. Colour changes per building campaign (5–20
houses). A painted or rendered front is an exception inside a run.

What the survey of the code found (confirm it, step 1):
- The default generic path draws the wall family per pand: `bayLook.ts` calls
  `wallFamilyFor(id, pandId, …)` and `familyDraw` hashes that seed against the area-and-period shares in
  `look/wall-families.json`. A painted family also switches the wall to the smooth painted cells.
- `threeBuildingMesh.ts` then multiplies each house's wall by 0.9–1.1.
- Party-wall rows are already stamped into the building-facts tiles (`rows`, written by
  `scripts/look/build-wall-rows.ts`, decoded by `decodeWallRows`) and used only by `?walls=measured`,
  which is off. Ordekaart design units (`public/data/extracts/amsterdam/design-units-v1/segments.json`,
  ring layer, 13,730 pands) are used only by `?designUnits=1`, also off.
- The draw's hash is FNV-1a with no final mix, so seeds that differ only in their last characters land
  close together (the 13 segment seeds `du:ring:15751`…`15765` all fall in 0.84–0.95).

## Steps

1. **Measure.**
   - `npx tsx scripts/check-street-ensembles.ts` on main: record the share of ensemble runs that draw one
     wall colour (the 2026-10-03 study read 0 %).
   - Write `scripts/look/street-colour-report.ts`: for a street name and a point, list the pands of each
     side in street order with house number, BAG year, the run it belongs to (party-wall row, Ordekaart
     segment), the family and hex the default path draws, and the source (measured or dice). Print
     family changes per 100 m of frontage and the share that is not red or brown brick. Run it for
     Brederodestraat near 52.3615, 4.8655. The survey's estimate was 42 % not red or brown, with nos.
     32–60 in one segment, `du:ring:15752`.
   - Check that `rows` really is present in the published building-facts tiles, and what share of
     pre-1945 pands sit in a row; `build-wall-rows.ts` without `--publish` prints coverage, row sizes and
     year spans.
   If the default path does not draw per pand, or rows are not in the tiles, stop and report.
2. **Runs.** In `build-wall-rows.ts` and `wallRows.ts`: an Ordekaart segment overrides the party-wall row
   for its members; a row breaks where neighbouring eaves differ by more than 1.6 m (the
   street-ensembles rule) as well as on the year gap. Stage the tiles
   (`staging/building-facts-rows/`), report coverage, sizes and bytes against today's. Do not publish.
3. **The draw, behind `?wallRuns=1`** (default off in this lane):
   - `bayLook.ts` passes the run seed to the family draw; a pand in no run keeps its pand id.
   - Evidence first: if any member of the run has a measured wall (`wall-families.json` `pands`, or an
     accepted reading the mesher already honours), the run takes the median measured brick, in Lab,
     ignoring painted and rendered members.
   - Paint and render need a measurement: an unmeasured run draws among the brick families only (red,
     brown, dark brick, buff), the stratum's shares renormalised. Dark paint, light paint and grey render
     appear only on a pand with its own reading, which keeps its reading inside the run. Put the set in
     one named constant; a sibling lane is auditing whether the survey's grey-render share is real and
     the integrator may change the set.
   - Mixed hash: add a finaliser (murmur3's fmix32 on the FNV state) for the run path only, so the old
     path stays byte-identical. Test that 100 consecutive seeds spread evenly over the families.
   - Tone: under the flag the per-house jitter is ±3 % and the run carries its own ±6 %.
4. **Gate.** Extend `scripts/check-street-ensembles.ts` so the default-path figure and the `wallRuns`
   figure are both printed. Target: at least 90 % of ensemble runs draw one family under the flag.
   Pins: the Kinkerstraat 1903 run near 4.861654, 52.364465; the Javastraat run near 4.933378, 52.36355;
   Brederodestraat 32–60. Rozengracht near 4.881577, 52.373621, Haarlemmerdijk and Utrechtsestraat must
   stay ungrouped (organic streets: no run longer than two houses appears there).
5. **Frames.** The baked world carries the old colours, so shoot in `?world=live`. Use the poses lane's
   spec (`tests/e2e/street-depth.spec.ts` on branch `lane/depth-poses-20261211`; merge that branch when
   its SHA is announced, or ask the integrator) at `brederode-25-wsw` and `brederode-67-wsw`, flag off
   and on. Also one frame each at the Kinkerstraat pin and at Rozengracht, to show a terrace changing and
   an organic street not changing.

## Checks

`npm run test:look`, `npm run test:three-buildings`, `npm run check:rows`, `npm run house:row-hash`
(byte-identical with the flag off), `npx tsx scripts/check-street-ensembles.ts`, `npm run lint` on the
files you touched.

## Report as well

- How many pands city-wide change family under the flag, and how many painted or rendered fronts remain
  (measured ones) against today's.
- What the described-row path (row-front records) and block-face installs do today, in one line each, so
  the integrator knows they were not touched.
- What a world recompile will need (which streams change).
