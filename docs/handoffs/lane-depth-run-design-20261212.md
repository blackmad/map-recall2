# Lane: one design per run (A2, `?runDesign`) (2026-12-12)

Read `lane-depth-common-20261211.md` first; its rules apply. Then the plan's Track A, item 6
(`depth-and-row-colour-plan-20261211.md`) and the wall-runs brief (`lane-depth-wall-runs-20261211.md`), which
built the run seed this lane reuses. The integrator is the session "fix-building-depth-and-colour".

- Worktree `/Users/blackmad/Code/map-recall2-worktrees/run-design-20261212`, branch `lane/run-design-20261212`,
  base `integrate/depth-20261211`, port 4742. Create it from the integration worktree with
  `BASE=integrate/depth-20261211 scripts/worktrees/new.sh lane/run-design-20261212 /Users/blackmad/Code/map-recall2-worktrees/run-design-20261212 4742`.
- Model: Opus. Sheets: `_pruned-sheets/depth-20261211/run-design/`.
- Your files: `src/canalRecall/threeBuildingMesh.ts` (the layout scale and the crown choice only),
  `src/canalRecall/look/runDesign.ts` (new) and its test, `src/canalRecall/engine/workerPool.ts` (one flag name),
  `scripts/check-street-ensembles.ts`, and a census script of your own under `scripts/look/`. Another lane
  (`lane/blank-walls-20261212`) is reading, not writing, the same mesh code.

## Why

A builder's terrace is one design: one cornice line, floors that line up, one window. The game now gives a
run one wall colour (`wallRuns`, on `main`) and one window design (the window lane seeds its pick on the run,
`bayLook.ts` `c19Pick`). It still draws each house's storey height, ground-floor height and crown by its own
dice: `threeBuildingMesh.ts` near line 1142,
`storey: (b.storeyScale ?? 1) * (0.93 + hash01(sid + ':storey') * 0.16), ground: 0.92 + hash01(sid + ':ground') * 0.2`.
Two neighbours of one run can differ by 16 % in storey height, so their floor lines, sills and string
courses step at every party wall. The 2026-10-03 street-ensembles study measured this as "one builder's
terrace drawn as one: 0 %".

## Step 0: one thing to trace first

The window lane found that the window flags change `storeyM` on some walls (2.504 → 2.601 on the wall it
traced; floor cornices move on 991 of 15,989 buildings on four tiles). It did not find why. Find why, with
file and line, and say whether it is intended (a corrected preset that states its own storey proportion) or
a leak. Do not change it; report it.

## Step 1: measure today (no code changes)

On the map tiles holding Brederodestraat 32–60, Kinkerstraat 1903 and Javastraat (one tile at a time), for
every run with at least three generic members that no model hides (`scripts/look/modelCovered.ts`):

- the spread of drawn storey height and ground-floor height inside the run (max minus min, in metres), and
  the step in the first-floor line between each pair of neighbours;
- how many different crowns the run draws, and which choice in the code makes them differ;
- which other per-house draws still differ inside a run (bay width scale, door side, anything seeded on the
  pand that shows on the front). List them; do not fix them yet.

Then the same three figures for the real rows: read five runs against the city panorama and say whether the
floor lines and the cornice are continuous. If real runs step as much as the game's, stop and say so.

## Step 2: build it behind `?runDesign`

- `look/runDesign.ts`: the flag (`?runDesign=1`, `globalThis.__canalRecallRunDesign`, `RUN_DESIGN=1`, default
  off), in the shape of `runBuffEnabled` in `look/wallFamilies.ts`, and the seed rule: a house with a run seed
  draws storey scale, ground scale and crown from the run seed; a house in no run keeps its own. Use the
  finalised hash the wall-runs lane added (`mixedHash01`), not bare `hash01`, for the run draws.
- A described house keeps what its description states: a HouseSpec, a recipe, a block face, `layoutScale`
  from a kit, a stated crown or a measured eaves line all win over the run draw. Unstated never means dice
  on a described house (CLAUDE.md, House rows); if you find a described field that falls back to the pand
  dice today, report it and leave it.
- A run whose members have very different measured heights must not be forced to one storey count. The run
  shares the scale, not the number of storeys; say what happens at a member one storey taller.
- Bay width scale stays per house unless step 1 shows it steps visibly; if you move it, give the reason.
- Forward the flag to the workers (`withWorkerFlags`, the one long `flags` line in `engine/workerPool.ts`).
- Tests: flag off is byte-identical (the same arrays for a fixture tile); on, two members of one run share
  storey scale, ground scale and crown; a house in no run is unchanged; a described house is unchanged.

## Step 3: numbers after

The step 1 figures with the flag on, for the same runs, and `scripts/check-street-ensembles.ts` extended
with "runs drawing one storey scale and one crown" (0 % today; the gate is 90 %). Triangles per tile before
and after (the change should be near zero; say if it is not).

## Checks

`npm run test:look`, `test:three-buildings`, `test:facade-extras`, `check:rows`, `test:fit-golden` (all 448
identical), `npm run house:row-hash` with the flag off against your base, one at a time. The commit hook
stays on.

## Limits while the gate runs

The session that pushes `main` is building round 47 and has the machine until the integrator says
otherwise. Until then: no browser runs, no bundle builds, no whole-city jobs; one Node job at a time with
`NODE_OPTIONS=--max-old-space-size=2048`; panorama fetches one at a time. Steps 0 to 3 fit inside that. The
integrator shoots the frames and runs the blind read; do not shoot your own.

## Hand-back

Send steps 0 and 1 to the integrator by SendMessage as soon as they are done, then go on with steps 2 and 3
unless step 1 told you to stop. Final message: one SHA, the tables, the checks, what is not done.
