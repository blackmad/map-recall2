# Map Recall development notes

This repository is an active product prototype. Work autonomously, preserve
working behavior, and leave it easier for the next session to continue.

## Working agreement

- Prefer TypeScript for new logic. Put reusable physics, routing, scoring, data
  transformation, and state logic in `src/` or typed scripts, then expose a
  small browser adapter when the legacy Canal Recall page needs a global.
- Do not expand large untyped files when a focused typed module is practical.
  Existing vanilla JavaScript is not a reason to add more untestable logic.
- Keep `public/canal-drive/TODO.md` current in the same change that moves an
  item, and move finished work into `public/canal-drive/HISTORY.md` in that same
  change. `TODO.md` is the handoff board and holds only unfinished work, ordered
  P0–P3; it must reflect reality, including blockers and measured results.
  `HISTORY.md` is append-at-the-top and records why a thing is the way it is.
- Every visible change gets a What's New note in the same commit
  (`public/canal-drive/whats-new-notes.json`), with a screenshot whenever the
  change can be seen. Screenshots go to the separate
  `blackmad/map-recall2-screenshots` repository (its README has the layout)
  and are linked from the note's `images`; never add them to this repository.
- Before publishing a What's New picture of a street, `npm run picture:read -- --pic after.jpg --at lat,lng,heading` lays it beside the
  street photo and says how to have a fresh Sonnet read it. Look at each fault it names, answer it, and fix the clear ones first.
- Make periodic, coherent commits after verification. Do not accumulate an
  entire long session into one opaque commit.
- Integrate completed branches back into `main` regularly. Before merging,
  inspect divergence and the worktree, use a normal non-destructive merge, run
  relevant checks, and push `main` so other sessions do not work from stale
  history.
- Preserve unrelated user changes. Never reset or discard a dirty worktree to
  make integration easier.
- Prune worktrees as part of every integration round, not when the disk is
  full: after pushing `main`, run `scripts/worktrees/triage.sh --remove-merged`
  from any checkout. It removes worktrees that are in `origin/main`, have no
  live process and were idle for 12 h, after staging their review sheets into
  `map-recall2-worktrees/_pruned-sheets/` and WIP-committing any dirt onto the
  lane branch. Each worktree costs ~1.2 GB; 64 of them filled the disk on
  2026-11-01. Unmerged or dirty-and-detached worktrees are reported, never
  removed; sweeping `_pruned-sheets` (`--sweep-sheets`) stays the user's call.
- For parallel agents, use a separate worktree and feature branch per agent.
  Give each agent an exclusive lane (presentation, routing, content/data, or
  domain logic) and a unique dev-server port.
- The integrating agent owns `game.js`, `index.html`, `package.json`, lockfiles,
  generated browser bundles/data, `TODO.md` and `HISTORY.md`, merges, and
  pushes. Leaf agents should return a commit SHA and verification results
  instead of editing those shared integration hotspots.
- Commit a typed source module and its generated browser bundle atomically.
  Data generators should write to a staging path, report coverage/diffs, and
  publish into versioned extracts only after review.

## Verification

- Turn every reported geographic failure into a named regression location.
  Screenshots and street names are valuable evidence; pin the relevant OSM
  junction/bridge/cul-de-sac in `scripts/check-canal-car.ts`, the reachability
  audit, or the driving harness before considering it fixed.
- Run focused checks first, then broader checks proportional to risk. Common
  commands are `npm run lint`, `npm run test:canal-car`,
  `npm run test:reachability`, `npm run test:canal-streets`, and focused
  Playwright specs.
- Pictures of the game come from `npm run frame -- --at lat,lng,heading` (`--before` adds the same view before the
  branch, beside the street photo; `--help` lists the rest). It uses the default compiled world on the bike and waits
  until everything is drawn; a picture it calls `DO NOT USE` is not evidence. Don't write another screenshot script.
- Playwright reuses any server already on its port, and other worktrees run
  dev servers. Set a private port (`PW_PORT=4388 npx playwright test …`) so
  e2e exercises this checkout, not someone else's.
- Checks run on our own machines, and a landing on `main` needs their record (David, 2026-12-22). `npm run gate` on a
  committed checkout runs every part and records the result for that exact tree; `-- --part=ground,joins` runs some, so
  several machines can share one tree. `npm run gate:land -- --pr=N` says whether it may land: the head contains
  current `main`, every part has a record, and nothing fails that `main`'s own record does not fail. `--merge` merges.
  When `main` is green, nothing may fail. GitHub runs everything once a night, uncached; a red night is fixed that
  morning. Records and remembered passes are shared through `/mnt/project-files/gate` (`GATE_SHARED`).
- `npm run check:canal` is the runner underneath: typed checks, named driving/reachability regressions, the
  production Storybook build, the city-wide ground checks and the boot smoke test. It writes no record.
- Neither lint nor the gate repeats work it has already done (`scripts/gate/`).
  `npm run lint` skips the type-check when this exact tree was checked green
  before, in any worktree; `npm run check:canal` skips a unit while everything
  it read is unchanged. `--no-cache` forces a full run of either, and
  `npm run check:canal -- --plan` says what a gate on this tree would run and
  why, before it is paid; `-- --explain=<unit>` answers for one unit. The nightly
  GitHub run is uncached. If a skip looks wrong, add the script to `NO_CACHE` in
  `scripts/check-canal/steps.ts` and say so in the hand-back.
- An audit over every item of a collection can remember each item's verdict
  (`scripts/gate/derived.ts`; the landmark abutter and under-model audits do).
  `GATE_DERIVED=off` computes everything, `GATE_DERIVED=verify` computes and
  fails on a remembered verdict that differs; the gate's `--no-cache` and
  `--cache=verify` set them, and CI is off. A new input to such an audit goes
  into its key or its data list (`scripts/lib/landmarkAuditMemory.test.ts`).
- Call `npm run lint`, never `tsc --noEmit` directly: only the script remembers.
- `npm run gate:report` lists recent gate runs, lint hits, the units that cannot
  be cached and who holds the machine's slots (`CANAL_SLOTS`, shared by every
  gate and type-check on the machine).
- How early detail appears on a phone ride: `npm run perf:popin` (40 s); compare two versions on one machine.
- Adding something the ride draws: `npm run perf:quick` (4 min, no graphics card) counts triangles, draws, programs, shaders
  built inside a frame, graphics memory and files at four views against `tests/perf/quick-counts.json`; the gate runs it. Heavier on
  purpose: `-- --record "<why>"`. Precompile only through `SharedFrame.compile`/`compileAsync`, never `renderer.compile`.
- A browser test that reads no pixels runs with `NO_DRAW=1` (`npm run test:e2e:state -- <spec>`), several times faster in the cloud.
- Use Storybook for deterministic visual states that are expensive to reach by
  driving. `npm run storybook` serves the workbench and
  `npm run build-storybook` verifies it compiles. Add desktop and mobile states
  for every new HUD/card combination.
- Inspect both desktop and phone layouts. A screen that works only for the
  default guest route is not done; exercise signed-in, home-route, expanded
  advanced settings, long names, missing images, and stacked notices.

## Disk hygiene

The disk is shared by every lane and has hit 99 % full. Rules:

- Create lane worktrees with `scripts/worktrees/new.sh`; it links `node_modules` and `.cache`.
- Archive sources through a sparse source-data worktree,
  `scripts/worktrees/new-source-data.sh <branch> <dir-in-repo>`, never a full checkout (20 GB each).
  Commit there only what cannot be made again: verdicts, labels, notes, manifests, web originals. Photos, strips,
  crops and downloads stay on the SSD, uncommitted (David, 2026-12-26; `docs/landmark-building-recipe.md`).
- Screenshot copies are worktrees of `~/Code/map-recall2-screenshots`, not new clones.
- Stop your dev server by its port's PID when the lane ends; an orphaned server keeps its worktree alive.
- Cleanup is automatic: user-level hooks in `~/.claude/hooks/map-recall2/` run `sweep.sh` after every push to
  `main` and at session start (at most every 6 h). It removes only clean, pushed, idle copies and merged
  worktrees (via `triage.sh`), plus cached panoramas older than 3 days. `sweep.sh --dry-run` shows what would
  go; the log is `sweep.log` beside it. Under 15 GB free, start no fetches or builds and tell the integrator.

## Canal Recall product principles

- Geographic learning outranks arcade spectacle. The street/canal under
  question must never be revealed by the HUD or map before the answer.
- Keep the driving corridor visible. Trivia and neighborhood cards belong near
  the bottom, should be compact, and must not dominate navigation.
- Use English encyclopedia text in the English game. Preserve original foreign
  text and provenance so translation passes remain resumable.
- Amsterdam street mode is cycling in the presentation, even while it reuses
  the proven road-routing physics internally.
- Prefer bounded, explainable learning mechanics: spaced review, novelty-aware
  routing with detour caps, and bonuses for meaningful infrastructure such as
  separated cycle paths.
- Building lanes (large recipes, block faces, ordinary kits) are expected
  to improve the kit as they go: when the photo shows something the kit
  cannot express, add the component or system in that lane (typed, tested,
  byte-identical when absent) instead of fitting the nearest existing
  option, and report what the kit still cannot say. Likeness to the photo
  is the acceptance bar, not gates passing.
- Treat OSM topology and display geometry as imperfect data. At junctions,
  bridges, boundaries, and split same-name ways, use measured tolerances,
  hysteresis, deduplication, and regression coverage rather than assumptions.

## Building work

- Adding or improving buildings (landmarks, large recipes, block faces, house
  types): start with `docs/START-HERE-buildings.md`. It holds the setup, the
  three kinds of building work, the acceptance bar and the hand-back report.

## Current architecture notes

- Canal Recall is served from `public/canal-drive/`; much of its runtime is
  legacy canvas JavaScript. Shared typed modules are bundled explicitly by npm
  scripts.
- Amsterdam extracts live in `public/data/extracts/amsterdam/`. Avoid runtime
  dependence on third-party APIs when a cached/versioned extract is suitable.
- `TODO.md` contains the unfinished work, prioritized, plus design notes for
  parked bets in `HISTORY.md`. Read `TODO.md` before choosing the next task, and
  update it — and `HISTORY.md` — before committing status changes.

### House rows

- Houses are drawn as members of a row, never one by one. A series (a run of one design) has one set of lines: cornice, storeys, window cell, wall family, roof. Read `docs/house-line.md` §16 and `docs/handoffs/house-rows-plan-20261114.md` first.
- Unstated never means dice: a described row draws only what its description or type states; an unstated field takes the series value, else a plain period default (cornice lid at the row line, the row's wall family, plain tall windows). No hash roof on a described house.
- No silent drops: a read field is drawn, settled by series consensus, or printed on the sheet as "read, not drawn" with the reason.
- Use what exists before reading anything new: block-face intents, street surveys, type libraries, the D1 answers.
- Likeness on the whole row is the bar, judged by someone who did not build it (`npm run house:row-sheet`, `scripts/house-specs/rows/blind-review.md`, `npm run check:rows`). "Closer than today" is retired. One row, then one street, then ten; David approves the first row of each kind.

### House line

- One record per house: `HouseSpec` (`src/canalRecall/houseSpec/`), the intent
  vocabulary plus a receipt per field; sources merge by evidence strength.
  Read `docs/house-line.md` before any house, block-face or buurt lane.
- House lanes write specs and stage them (`npm run house:specs` stages the
  extract and prints coverage); they never install, publish or recompile the
  world. Publishing (`house:specs -- --publish`, later `house:publish`) and the
  world recompile are the integrator's.
- `house:publish` is the integrator's; lanes stop at `npm run house:stage -- <spec|pandId>`
  (validates, attaches the preview receipt, writes `artifacts/house-specs/staging/`).
  The integrator publishes the whole staged batch once (`docs/house-line.md` section 3).
- First passes are Node; browsers are for in-game frames (`house:frames`), rides and
  timing. `render.ts` sheets, `landmark-views.mjs` and review-sheet GLB tiles draw in
  Node (`src/canalRecall/glbRaster`, `docs/house-line.md` §8); `--browser` keeps Chromium.
- What the kit cannot say goes in `schemaLimits` as `{component, what}`, never
  the nearest option. `?houseSpecs=0` / `HOUSE_SPECS=0` turns the line off.
- Builders are accepted on `npm run house:frames` pairs (the game's first-person
  frame beside the panorama cut to the same pose, `docs/house-line.md` §7), read by
  opus or a human; the elevation verdict is a pre-filter. Sonnet does not accept its own pairs.
