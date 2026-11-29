# Ordinary ring houses as block faces, and a ride that feels smooth

Two linked plans from David's asks of 2026-11-29. They share one finding: **the project has been optimising
proxies.** For houses, a thin per-building read fed to a renderer that ignores most of it. For performance,
triangle and draw counts in a still scene while the complaint is long frames and uneven motion on a ride.

- **Part 1, buildings:** every ordinary ring house becomes a block-face chunk, the route behind the builds
  David likes, authored run by run by a cheap scripted pipeline instead of a free-roaming lane.
- **Part 2, smoothness:** make every hitch recordable and attributable in the real game first, gate on the
  frame-time tail of a real ride, then fix by cause. No more count-driven perf lanes.
- **Where they meet:** authored faces must reach the game baked into world cells, not as 30× more model
  files parsed on the main thread. That engine lane serves both parts.
- **Who runs it:** a new Opus executor session. Fable is called only for short, bounded runs at named
  checkpoints. No API-billed pipeline: model calls run on the Claude subscription, on local models or on
  free measurement code.

---

# Part 1: buildings

## Context

David: four plans for "generic" buildings "still suck", one-off runs "work great". His examples of great:
**Cornelis Schuytstraat 30–34 (7 houses)**, **P.C. Hooftstraat 13 (8 houses)**, **Hajenius, Rokin 92–96**.
His example of bad: the Ruyschstraat gate sheet. Goal: all ordinary ring buildings (59.5k pands, ~37k
non-minor still on per-building dice), quickly and cheaply, with good colour, windows and doors, roof and
gable, basic ornament.

### What the survey found

The liked runs and the failed plans use different evidence, a different description and a different renderer.

| | Liked runs (`schuyt-18-34`, `hooft-13-27`) | The "generic" plans since 11-10 |
|---|---|---|
| Evidence | one rectified strip of the street side, plots marked | one crop per building |
| Unit | the face, written in one sitting | the pand, read alone |
| Description | full front intent (131 front fields), measured storeys, eaves rows, palette | thin enum read |
| Renderer | recipe kit → chunk GLB; reads nearly every field | runtime mesher; reads ~20 fields, a per-building hash fills the rest |
| Missing part | the lane adds it (`segmentalHoods`, `bandImposts`, `windowCanopies`) | queued; dropped meanwhile |
| Check | same agent reads photo / render / overlay | gates, counts, "beats today" |

- **House line (11-10):** "the spec route drew only `gable` and `palette.brick`".
- **Shader facades (11-12):** off; made brick and window-kind errors worse.
- **D1 describer (11-13):** readings mostly right, staging kept storeys and bays; "might as well be random".
- **Belt review (11-20):** about 500 photo-vs-drawing differences on 42 Herengracht houses, 343 of them "the
  read says X, the drawing lacks X".
- **Design units (11-19):** right grouping, no facade description; round 3 added a sixth enum schema wired
  into the same mesher. Unmerged; its review #402 is still open.

**Reuse was tried once, by proxy score, and it is the source of bad installs.** `auto-place` installed 159
chunks (661 pands) with nobody looking, against 56 lane-authored (451 pands). Helmersbuurt placed 0 of 358.

**Ruyschstraat, traced.** One record, `du:ring:12494`: 11 plots, 1900, one architect, eaves within 17 cm.
Main draws 9 by dice. The grey pair is an auto-placed chunk (`ruysch-307-393-r1`): a type from another
street, palette overridden to grey, "not read off the photo". Installed models outrank everything. No
pipeline asks "how many designs are in this strip and which plot has which?".

**Whole-house types do not repeat enough to be a library.** 4,281 design families over 26,855 pands; 515
repeat across streets. Reuse lives in kit parts and inside a run, not in a catalogue of 30–40 house models.

**The cost was process.** October's 3 M tokens a house was cache re-reads in long lane sessions: one block
cost 68–146k output tokens and 14–45 M cache-read. A face intent is about 3 KB of JSON a house.

**Conclusion:** the one-off run is the method. The plans kept trying to skip per-run authoring. This plan
keeps it and makes each run cheap.

## Approach

1. **One description, one renderer.** Block-face intent, recipe kit. The runtime mesher is only the fallback
   for faces not yet done. No new schema and no new renderer for ordinary houses.
2. **The face is the unit of work.** On residential rows the first question is which plots share a design;
   shared designs are written once (Ruyschstraat: 2 designs, 11 plots). On mixed streets every house keeps
   its own design, as on P.C. Hooftstraat; there the saving is the lean loop.
3. **A script runs the loop.** Small fixed-context model calls, state in files, a hard cap per face. Each
   stage uses the cheapest thing that passes its calibration: measurement code, then a local model, then
   Haiku, Sonnet, Opus.
4. **Measured, not guessed.** Wall colour, eaves and window lines come from the strip measurement code. The
   model names materials and structure; it never writes a wall hex.
5. **The kit grows from recorded gaps.** A face held for a missing part re-runs when the weekly kit lane
   lands it.
6. **A ledger says why every remaining house is generic**, as the shopfront census does.

### The pipeline, per face

`intake`, `compile`, `review` and `batch.ts` are reused; new code is orchestration.

| Step | What | How |
|---|---|---|
| 0 Intake | strip, plot facts | `block-face:intake`, strip-quality gate, re-strip dates (exist) |
| 1 Seed | numbers with no model | `measureFace` (storeys, sill/head lines, bay pitch), skyline eaves, `wall-fit` colour, segment AHN eaves, register gables, D1 raw reads |
| 2 Partition | plots → designs, houses per pand, exceptions | image similarity between plot crops plus eaves and width first; a model call only for the unclear faces |
| 3 Design | one front per design, with `schemaLimits` | the measured draft (`typeDraft`) is corrected by one model call per design; cleanest plot upscaled; validator errors feed one repair call |
| 4 Expand | → today's `intent.json` | pure function: inline face-local types plus per-plot overrides (no schema change) |
| 5 Self-check | compile → sheet → numeric gates → patch | ≤ 2 rounds; openings counted independently of the author |
| 6 Judge | structure pass / hold + closed tags | fresh-context call on per-plot zoom crops |
| 7 Stage | `manifest-entry.json` | workers stop here; one serial installer; never `--force-install` |

The model sees a generated digest of the kit vocabulary (~5k tokens; lane-authored designs use 82 of the
fields) plus two real exemplars, not the 2,652-line schema.

### Models: no API dollars

- **Calls go through one typed module with three backends:**
  - the Claude CLI's print mode on the subscription (`claude -p --model … --tools Read --system-prompt …
    --json-schema … --output-format json`, never `--bare`, which needs an API key);
  - ollama for local models (`qwen3-vl:8b-instruct` is installed);
  - the existing Jev runner for typed yes/no facts, within its existing caps of a few dollars.
  The `ant` CLI is not used.
- **The 72 lane-authored faces (629 houses) are the answer key.** Before any batch, each stage is scored on
  held-out authored faces for every candidate: does the partition group the plots the lane grouped; do the
  design fields match; does the compiled face match the lane's on openings and outline. A stage runs on the
  cheapest candidate within tolerance of Opus. Earlier measurements suggest where this lands (the local and
  cheap models read facts well and write intents badly), but the calibration decides, not this plan.
- **Local models share the Mac's GPU with the game.** Their batches run only when no ride or gate is running.

### Acceptance

- **Structure** on the strip sheet by the judge: roofline, gable, cornice; white detail; window rows; house
  count; identical plots identical. Calibration before use: it must pass `nassau-145-152`, `schuyt-18-34`,
  `hooft-13-27` and fail `ruysch-307-393-r1` and the Bloemgracht review holds.
- **Colour** by numbers (`measureWallColour`, strip-over-drawn 0.8–1.25) and in game, because the game lifts
  walls by a measured exposure the sheet does not show.
- **David:** the pilot page (12 faces, good / wrong + pin), then the first faces of each new kind and a
  weekly sample of ~30. Never field-level audits.

## Phases

**Phase 0: ledger and clean-up.** `ring-ledger` (route and reason per ring pand; replaces stale
`coverage-v1`). Audit the 159 auto-placed chunks: 54 cover part of a ring segment and go straight to
re-authoring their parent face; the rest get one judge call each (~1 M tokens total); failures are replaced
or uninstalled. Sharded chunk manifest (one `install.json` per face, `chunks.json` built by script), since a
lane already lost three chunks to a concurrent write. Board updated.

**Phase 1: pilot, 12 faces.**
- `ruysch-307-393` (whole face); regressions `nassau-145-152`, `schuyt-18-34`, `bilder-236022-167243`;
  `verhulst-64-104`, `ceintuurbaan-157-191` (shops), `baerle-53-65` (corner), `commelin-2-250`; and
  Rustenburgerstraat, Van Ostadestraat, Blasiusstraat, Jan Luijkenstraat from the gate rows.
- Gates: David marks ≥ 9 of 12 good; the Schuytstraat re-run matches the lane-built face on the blind
  rubric; Ruyschstraat's identical plots land in one instancing group; measured subscription tokens per face and
  the per-stage calibration table reported.
- If David's gate fails: no batch. Classify misses as partition, design, kit or render and fix by class.

**Phase 2: the face tier in the engine** (see "Where the parts meet").

**Phase 3: Ring rollout.** Ride-ranked buurten; first the 937 faces that already have a strip record, then
survey and intake for the ~150 ring buurten not surveyed. Parallel workers, serial installer, one
regeneration per batch. Plots with no usable photo take the design of authored plots in their own segment
(marked inferred) or stay on the fallback, and the ledger says which.

**Phase 4: Centrum, belt.** Same pipeline, mostly one design a house. Post-war blocks stay on the large kit.

## Budget and stop rules

- API dollars: none, apart from Jev within its existing caps.
- Subscription tokens, estimated: about 0.1 M a face if every model stage ran on Claude (each print-mode call
  re-sends its prompt once after reading the images), so 0.7–1 B for the ring's 6,000–8,000 faces. On
  10-29, 556 M tokens was 14% of the weekly allowance, so that is roughly a quarter of one week, spread over
  the rollout. Free partition, measured drafts and cheaper models per stage should cut it; the pilot
  measures, and the first live call records the real per-call overhead.
- Hard cap per face 150k tokens; a face over the cap stops and is logged, never retried automatically.
- Pilot ≤ 20 M tokens including building the pipeline. No batch before David has seen the measured cost
  per face and the per-stage model choices.
- Lanes follow the standing model rule: Haiku for mechanical work, Opus by default, model set on every spawn.

## Decisions this part needs from David

- **Policy:** this supersedes 2026-11-13 "no new per-house models; ordinary houses through HouseSpec on the
  ordinary renderer". Block faces become the route for every ordinary ring house.
- **Review rule:** START-HERE §3a rule 1 (every verdict needs in-game frames) becomes: structure on the
  sheet for bulk faces, mesh gates stay hard, in-game frames for David's pages, each new kind and a 10%
  sample per batch.
- **Shops (at the pilot):** a chunk replaces the building, so its retail-template shopfront disappears. 960
  pands on 323 un-authored faces carry one. `ceintuurbaan-157-191` is shown both ways; until he rules those
  faces are held as `retail-conflict`.
- **Model choices (at the pilot):** the calibration table per stage, with the measured tokens per face.
- **Stops:** route A spec wiring, shader facades, D1, the design-units drawing path, belt-review field
  reads. Their data become seeds. #402 can be closed unreviewed.

---

# Part 2: smoothness

## Context

David: "We've wasted a zillion tokens on optimizing it and I still find it's hitching janky." His answers
today: it happens entering new streets, all the time, on camera moves and at ride start; it feels like
single freezes, constant micro-stutter and pop-in (not a low frame rate); Chrome on the laptop screen;
not sure what else was running.

### What the survey found

- **Every gate that can fail a merge counts things in a still scene:** triangles, draws, programs, GPU MB at
  13 settled poses, on CI's software GL. Nothing automatic measures a long frame on a ride. The one ride
  test (`MOTION_BUDGET`) is opt-in, dpr 1, headless, in no CI job. The tail rows were archived on 11-28 as
  "never gated".
- **The game cannot record a hitch.** The HUD shows one p99 while open. The governor ignores single spikes by
  design and discards gaps over 1 s. Sentry reports only six frames ≥ 250 ms in 10 s. Feedback notes carry
  no frame data. Nobody can say which frame was long, how long, or why, for a ride on David's Mac.
- **About 11 perf verdicts were explained by machine load, another GPU job, the harness or a stale deploy.**
  His ride on a quiet machine is still owed. Quiet lab runs show 0–1 frames over 34 ms in 40 s; contended
  ones 56 a minute with 167–534 ms freezes. Which of those he lives in has never been measured.
- **Only one positive felt verdict is on record** (11-08, aerial pan). The rounds that targeted spikes
  (10-16, 11-01, 11-05) did cut the longest frames; the rounds since 11-27 cut averages (60 fps cap, cell
  skip: triangles −7.6%, GPU −3–4%) on a frame that already costs ~6 ms of GPU.
- **The 11-28 end-game plan put count gates and the governor first and arrivals fourth.** Its own text names
  arrivals as the cause of long frames and notes that frames over 34 ms were never recorded on a quiet run.
  Lane 4 has not started.

### Hitch sources in the code, matched to what he feels

| He feels | Likely sources (from the code; sizes mostly inferred) |
|---|---|
| Freezes entering new streets | Landmark and chunk GLBs parsed and merged on the main thread, ~4 a second. One ground-cell install triggers an unsliced chain: building-base refresh, whole-cell position re-uploads, a full tree rebuild, ribbon rebuilds, shadow invalidation. 1 km baked cells installed whole (10–18 MB upload). Building features cloned to and from workers (289k strings). |
| Freezes at ride start | A major GC of 125–165 ms per cold start (its fix lane was archived unmerged). A tier re-probe with `readPixels` 15 s in. First-highlight shader links. |
| Constant micro-stutter | Each subsystem has its own per-frame budget (8 + 4 + 4 ms…) with no shared total, so sliced jobs together reach 22–28 ms and miss a 16.7 ms slot; the 60 fps cap then catches up 8.3 ms later on the 120 Hz screen. Several camera eases are per frame, not per second. The camera gets raw dt while the bike's is clamped. The shadow map redraws on ~40% of frames. Labels re-place at 2.5 Hz. A forced layout every frame. 33–50 MB/s of allocation on a heap swinging 430–1,170 MB. |
| Camera moves | Eye-clearance pull-in is instant. A detail-centre change re-groups ~36k features synchronously. |
| Pop-in | Detail-ring and model swaps; shells without the chunk's exposure gain; governor notch changes mid-view. Under outside GPU load the governor sits at its floor (pixel ratio 0.75, notch 4). |

None of this is confirmed on his machine. That is the first job.

## Approach

1. **Record first, always on.** A flight recorder in the shipped game, allocation-free:
   - a ring of frame intervals and in-frame CPU for the last 60 s;
   - arrival marks from each subsystem (model parsed, ground install, cell install, features set, tree
     rebuild, shadow redraw, notch change, new program, large upload);
   - Chrome's long-animation-frame attribution for frames over 50 ms;
   - a class per long frame: script (named function), GC, arrival (named kind), waiting on the GPU or
     system, unknown. The classifier on the unmerged `lane/desktop-gpu-20261128` is the starting point.
   - a key for "that was a hitch" that files the last 10 s through the existing feedback note;
   - an end-of-ride summary in the `perf` analytics event, so real players report too;
   - on localhost, the dev server adds load average and per-process GPU use, so every dump says whether
     the Mac was quiet.
2. **One gate that matches the feel.** A headed ride on the real GPU at dpr 2 and native refresh, scripted
   over a cold and a warm cache, reading the recorder: frames over 25 / 34 / 50 / 100 ms per minute, the
   longest, and **motion evenness** (camera travel per frame over dt on a straight run). Target from the
   end-game plan: ≤ 1 frame over 34 ms a minute, none over 100. It refuses to run on a loaded machine. The
   count ceilings stay as no-growth guards only.
3. **David rides once with the recorder, whatever is running.** Three minutes, pressing the key when it
   hitches. That replaces the owed quiet-machine ride and ranks the causes by what he felt.
4. **Fix by ranked cause, one class per lane, each proven on the gate or reverted.** Expected order:
   - **A. Arrivals:** one scheduler with one shared per-frame budget for all install work; model parse and
     merge in a worker (or pre-merged at build time); byte caps on cell installs; update ranges on lifts.
   - **B. The ground-install chain:** incremental trees at street level (`?treesIncremental=all` exists),
     sliced base refresh, coalesced shadow invalidation.
   - **C. Pacing:** every ease per second; camera and bike on one dt; eased eye-clearance; strict
     alternate-vsync cap without the catch-up burst; shadow redraws on an even cadence.
   - **D. Allocation and GC:** under 10 MB/s; revive the cold-start GC fix.
   - **E. One-offs:** async tier re-probe, precompiled highlight variants, rerouting off the main thread,
     no forced layout in the frame.
   - **F. Pop-in,** as its own measured item: visible swaps per minute and colour step at the swap.
5. **Stop** end-game lanes 3–5 and further triangle or governor work until the recorder shows GPU-bound
   frames on a quiet machine.

## Phases

- **P-A (first):** recorder, headed gate, localhost machine-load endpoint. Archive the only existing
  per-hitch captures (an earlier session's temp folder: `gpu/hitch1.json`, `plain*.json`, the 11-27
  cpuprofiles) and the desktop-gpu doc that TODO cites but main lacks. Fix `motion-stutter.mjs` (its dpr
  default is 1) and give it a committed series file.
- **P-B:** David's instrumented ride; a ranked cause table from his dump and the gate's.
- **P-C:** lanes A–F in the ranked order, at most two at a time (they share the frame loop).
- **Rule:** no perf lane without a recorder-ranked cause, and nothing is reported as a perf result unless
  the gate or his dump shows it.

---

# Where the parts meet

Authored faces enter the game today as one model file each through the landmark loader: full detail from 0
to 2 km (no reduced level at street level), parsed on the main thread, listed in one manifest. That cannot
take 30× more houses (2.1 GB of models, an ~80 MB manifest, ~5 arrivals a second).

- **Now, on the current path:** room for about 1,500 more houses (~300 faces), keeping within today's densest
  area (≤ ~40 chunks or 250 houses per 500 m) and outside the pinned perf poses. An estimate until measured:
  add poses on P.C. Hooftstraat, Van Baerlestraat, Kinkerstraat and Bilderdijkstraat, each with a
  `?streetChunks=retired` twin, and build the reduced level the 16 newest chunks lack.
- **The face tier (6–8 days, design first, flag `?faceTier=0`):** kit geometry baked per pand into world
  cells, decoded in the worker, substituted for the generic house in the near ring so hiding, picking and
  highlight reuse existing ranges. About 17.5 kB a house gzipped (~650 MB before sharing identical plots).
  No model file, manifest entry or covers entry per face. Installs become `world:compile --changed` per
  batch with the heavy regeneration once a night.
- **Beyond the near ring:** shells take the face's eaves, crown and exposure-matched colour, and far prisms
  stop omitting face pands (today a non-resident chunk is a hole from the air). Authored faces would then
  swap to shells at ~300 m where chunks are full to 2 km today; a blind test decides whether a mid level
  (+93 MB) is needed.
- **It is built to Part 2's rules:** decode off the main thread, install under the shared budget, and its
  acceptance includes the smoothness gate on a fully authored street.
- Authoring is offline and does not wait for any of this; finished faces queue as staged entries.

## Execution and hand-off

- **Executor:** a new Opus session in its own worktree of main. It owns the lanes, integration, the board
  and pushes for both parts, under the repo's standing rules (CLAUDE.md, the memory index).
- **Fable only for short runs.** The executor spawns a Fable subagent with a written question and file
  pointers, a cap of about 30 tool calls, and the answer returned as a file in `docs/handoffs/`. The
  checkpoints:
  1. the hitch recorder's classification and the arrival scheduler design, before those lanes start;
  2. the face-tier cell format and substitution design, before that lane starts;
  3. ranking the causes from David's first recorder dump and the gate's data;
  4. the pilot post-mortem, only if David's gate fails;
  5. any proposal to add a description schema, a renderer or a perf metric that this plan does not name.
  Everything else is the executor's own judgement.
- **On approval, this session does three things and stops:**
  1. writes the executor brief next to this plan (`~/.claude/plans/`), for the executor to commit with the
     plan under `docs/handoffs/faces-and-smoothness-*-20261129.md`;
  2. starts the Opus executor with that brief;
  3. sends the running "Start from here" session a short note: stop perf end-game lanes 3–5 and further
     count or governor work; leave ordinary houses and smoothness to the executor; keep landmarks and
     shopfronts; coordinate on the engine files through the board.
- It also records the standing points from today in memory: the liked bar is block-face chunks; no
  API-billed pipelines; perf results need the recorder or the ride gate.

## Order of work

1. Recorder and headed gate (P-A); ledger and auto-placed audit (Phase 0).
2. David's instrumented ride (P-B); the face pipeline and 12-face pilot (Phase 1).
3. Arrival and pacing lanes (P-C A–C); face tier design and build; first ~300 faces on the current path.
4. Ring rollout through the face tier; weekly kit lane; remaining perf classes.

## Critical files

Buildings, reused: `scripts/block-face/{intake,compile,review,batch}.ts`; `src/canalRecall/blockFace/`
(`intent.ts`, `houseType.ts`, `strip*.ts`, `typeDraft.ts`, `instancing.ts`); `buildingRecipe/{intent,fit,
measureFacade}.ts`; `design-units-v1/segments.json`; `scripts/retail-ground/high-street-census.ts` (ledger
pattern); `scripts/jev/run.mjs`.
Buildings, new: `scripts/lib/modelCall.ts` (backends `claude -p`, ollama, Jev; images by path; result
cache; usage ledger); `src/canalRecall/blockFace/lean/{kitDigest,designs}.ts`;
`scripts/block-face/lean/{facts,partition,author,selfCheck,judge,calibrate,ledger,install-entries}.ts`;
`faces/<face>/{lean,install}.json`.
Smoothness: `src/canalRecall/engine/{frameHost,framePhases,perfHud,detailGovernor,frameCap,arrivalPace}.ts`,
new `engine/hitchRecorder.ts`; `monitoring.ts`, `rideTracker.ts`, `feedback/browser.ts`;
`scripts/motion-stutter.mjs`, `scripts/perf/`; `public/canal-drive/js/signature-landmarks-source.js`,
`inventory-trees-source.js`, `game.js`; `ownGround/gameGround.ts`, `engine/bakedCoarse.ts`,
`threeBuildingsBrowser.ts`, `world/worldCells.ts`.
Face tier: `world/cellFormat.ts`, `scripts/world/compile.ts`, `world/worldCells.ts`,
`threeBuildingFeatures.ts`, `scripts/world/shellBake.ts`, `houseSpec/adapters.ts`.
Docs: `START-HERE-buildings.md` §2C/§3a, `CLAUDE.md`, `docs/MONITORING.md`, `TODO.md`, `HISTORY.md`.

## Verification

- **Buildings.** Unit: `expandToIntent` round-trips `nassau-145-152` and `hooft-13-27`; the digest test
  breaks on a new enum; existing faces compile byte-identical (`test:block-face`, `test:building-recipes`,
  `test:blockfaces`). One live `claude -p` call on the `nassau-145-152` strip returns schema-valid JSON and
  its usage; an identical second call is served from cache. The calibration table on held-out authored
  faces. Named regressions: Ruyschstraat 307–393, Nassaukade 145–152. Per face: strip sheet,
  numeric gates, judge JSON, install audit and plot-true. In game: `house:frames` on compiled cells on a
  private `PW_PORT`. Progress: the ring ledger before and after each batch.
- **Smoothness.** Recorder unit tests (classification, zero allocation in the frame path). The headed gate's
  series committed per run, with machine load. David's dump reproduced by the gate on the same route. Each
  fix lane: its class's long frames per minute before and after, on a quiet machine.
- **Face tier.** Pixel parity with the GLB path on the chunk-street poses; those poses at or below their
  retired twins; `world:verify`; the smoothness gate on P.C. Hooftstraat.
- Before integration `npm run check:canal`; after the push, main's CI.
