# Fable checkpoint 1: answer (hitch classes, flight recorder, arrival scheduler, governor, gate), 2026-11-29

Answers `fable-cp1-hitch-recorder-question-20261129.md`; its listed files were read, except as noted under Unsure.
Symbols: **I** = a drawn-frame interval, **P** = the display period (8.3 ms on David's Mac), **T** = the target period
(16.7 ms under the 60 cap). Every threshold below is a starting value to calibrate on the harness, not a measured one.

## Decisions

1. **A long frame is a drawn-frame interval, snapped to whole display periods**, not a raw rAF interval. Record every rAF
   (also cap-skipped ones) as evidence; judge only drawn-to-drawn intervals while riding with no idle frame in between.
2. **Twelve closed classes** (table in §1), each with a free `detail` string. Every long frame also stores its
   **breakdown in ms** (arrival by kind, submit, other frame phases, unnamed main-thread, idle wait). Causes are ranked by
   summed ms, never by how many frames a class "won". `stacked` is its own class: it is the plan's 8 + 4 + 4 hypothesis.
3. **"Waiting on the GPU or compositor" needs positive evidence in one of two forms**; otherwise the frame is `busy`
   (main thread provably occupied, nobody named) or `unknown` (no proof either way). The new signal that separates them is
   **entry lag**: `performance.now()` at callback entry minus the rAF stamp, kept for every rAF.
4. **A heap drop is not a usable GC signal in David's ordinary Chrome.** Use a FinalizationRegistry canary plus unnamed
   main-thread time; use the precise heap only where it exists (the gate, launched with `--enable-precise-memory-info`).
5. **One classifier.** `summariseHitches` moves to `src/canalRecall/engine/hitchClassify.ts` and takes a neutral evidence
   shape; the harness and the in-game dump each get a small adapter. Trace evidence overrides the proxies when present.
6. **The recorder's mark call is the scheduler's accounting call.** Ship it first in account-only mode (no behaviour
   change): that alone confirms or refutes "sliced jobs together reach 22–28 ms".
7. **One arrival scheduler, one account per display frame**, pumped from `FrameHost.frame`. On a capped 120 Hz display it
   pumps in the cap-skipped callback, not in the drawn one. Pull jobs and claim-style jobs share the account.
8. **The governor does not judge frames whose miss is explained by non-render main-thread time.** They leave both the
   numerator and the denominator. Submit time and idle waits are never excused.
9. **Motion evenness is two numbers in ms per drawn frame**: hold error (cadence, in display periods) and step error
   (travel shown minus time elapsed). Headline: the share of straight-run frames with both inside tolerance.
10. **The gate refuses on a direct test** (an empty page cannot hold the display cadence, or a fixed spin runs slow), on
    another process's GPU share, and on load; a refusal is exit 3, never a pass or a fail. David's own ride never refuses.

## 1. Classes

Per rAF the recorder has: stamp `t`, entry lag, callback ms, flags, fixed phase slots, arrival ms and kinds charged, declared
upload bytes, `renderer.info` program and geometry/texture count deltas. Plus events: marks, LoAF (≥ 50 ms only), canary.

| # | class | minimum evidence (first that fits wins) | detail |
|---|---|---|---|
| 0 | `pause` | I > 1 s, or hidden / not riding / covered at either end. Counted apart, never a hitch. | reason |
| 1 | `step` | pixel-ratio, notch or tier-probe mark in [start − P, end] | from→to, its ms |
| 2 | `compile` | program count rose in a frame of I **and** submit ≥ 0.3 I (a link that cost nothing is not a cause) | programs |
| 3 | `gc` | strong: trace GC ≥ max(8, 0.4 I), or precise-heap drop ≥ 8 MB across I. Proxy: canary stamp in [start, end + 2P] **and** unnamed main-thread ms ≥ max(8, 0.4 I) | basis |
| 4 | `arrival <kind>` | largest kind's marks overlapping I ≥ 0.3 I; or submit ≥ 0.4 I with ≥ 1 MiB declared upload in this or the previous frame (`arrival upload:<kind>`) | kind, id, bytes |
| 5 | `stacked` | no kind ≥ 0.3 I, but marks from ≥ 2 kinds sum to ≥ 0.4 I | kinds |
| 6 | `gpu submit` | submit ≥ 0.4 I and ≥ 3× the ride's median submit, no program delta, declared upload < 1 MiB | upload in the last 250 ms |
| 7 | `frame <slot>` | in-frame CPU outside arrivals and submit ≥ 0.4 I; top phase slot named | slot, top participant |
| 8 | `script <fn>` | LoAF script outside our frame callback ≥ 0.3 I (I ≥ 50 ms only) | fn@file |
| 9 | `gpu present` | a rAF-stamp gap ≥ 1.5 P inside I, max entry lag < 2 ms, accounted main-thread ms (callbacks + marks + lag) ≤ 0.4 I, and for I ≥ 50 ms no LoAF covering ≥ 0.5 I | upload in the last 250 ms |
| 10 | `pacing` | every rAF stamp on cadence, lag < 2 ms, CPU normal: the cap or pace skipped a slot it should have drawn | cap skips |
| 11 | `busy` | max entry lag ≥ 0.4 I, or LoAF blocking ≥ 0.4 I with no script, and nothing named | lag, blocking |
| 12 | `unknown` | none of the above | |

- **GPU versus unknown.** Two observable forms. *Submit*: GL calls block inside three's render when the command queue is
  full; the desktop-gpu doc measured `_render` at 36–160 ms of CPU with no link and ≤ 2 MB uploaded under contention.
  *Present*: the browser did not issue frames although the main thread answered promptly each time it did. A main thread
  that was busy shows the opposite: the stamp is on time and the callback starts late (lag). If neither holds, say so.
- **Field limit.** In production the recorder cannot tell our own GPU load from another process's. The class is "GPU,
  compositor or system"; on localhost the dump's machine header qualifies it. A `gpu` frame within 250 ms of a ≥ 4 MiB
  declared upload carries that kind in `detail`: the GPU process draining an install belongs to arrivals, not fill rate.
- **GC.** I believe (from Blink's `memory_info.cc`, not verified here) that without cross-origin isolation or the precise
  flag, `performance.memory` is bucketed and cached for 20 minutes. The question says `measureUserAgentSpecificMemory` is
  unavailable, so the page is not isolated. Check in two minutes: log `usedJSHeapSize` once a second for 30 s on the live
  game. The canary: a 1 Hz timer (off the frame path) registers one throwaway object; its callback stamps a mark after a
  major GC. Minor GCs stay invisible one by one; they show as `busy` and as phase excess in the all-frames table.
- **Truthful ranking, minimum bar before David's ride:**
  - every hitch keeps `parts` (ms) and `basis` (`trace` or `proxy`); the summary ranks by ms and prints named ms / total;
  - each hitch carries `afterStepMs` when a governor step happened in the previous 1.5 s (rebuilds it caused);
  - calibration: run the recorder inside the r25-f harness with `--trace`; per hitch compare the proxy class to the trace
    class. Ready when agreement ≥ 85 % on frames over 34 ms and `busy` + `unknown` ≤ 15 % of long-frame ms;
  - forcing hooks on localhost, one spec each: `?gpuBurn` → `gpu`; a marked busy loop → `arrival`; an unmarked timer loop →
    `busy` or `script`; allocation churn → `gc`; a new material variant → `compile`; a notch change → `step`.
- **A flaw to check in r25-f's numbers.** On a 120 Hz grid a one-period slip is exactly 25.0 ms, and the harness counts
  `ms > 25`. Timestamp jitter then decides. Histogram the saved raw capture between 24.5 and 25.5 ms before trusting
  "80 hitches/min". Snapping (§5) removes it. Same for 33.3 against 33.4 and 50.0 against 50.

## 2. Recorder shape

**Per rAF, struct of typed arrays, 8,192 slots (68 s at 120 Hz), about 56 bytes a frame, 460 kB resident:**

| field | type | note |
|---|---|---|
| `t` | f64 | rAF stamp |
| `lag`, `cpu` | u16 ×2, 0.02 ms units | entry − stamp; callback duration (0 on a cap skip) |
| `flags` | u8 | drawn, capSkip, idle (nothing dirty), covered, pacedSkip, riding, aerial, hitch key |
| `ph[8]` | u16 ×8 | sim steps, game frame, world sync, beforeRender, shadow pass, submit, labels, post + listeners |
| `bpTop`, `bpMs` | u8, u16 | costliest beforeRender participant (id fixed at `register`) |
| `arrMs`, `arrMask` | u16, u32 | arrival ms charged since the previous rAF (in-frame and off-frame); kinds that ran |
| `upKB`, `dProg`, `dGeo` | u16, u8, u8 | declared upload; program delta; geometry + texture count delta |
| `notch`, `pr` | u8, u8 (×64) | state per frame, so an event-ring overflow cannot lose it |
| `ex`, `ey`, `brg`, `v` | f32, f32, i16, u16 | camera eye in metres from a ring origin, bearing, rider speed: for §5 |

No heap field per frame. Heap is sampled at 4 Hz off the frame path, and right after a long frame, only when precise.

**Per event, 2,048 slots, 24 bytes:** `t` f64, `ms` f32, `kind` u8, `where` u8 (in-frame scheduled, in-frame unscheduled,
off-frame task, idle callback), `waited` u16 (frames deferred), `bytes` u32, `id` u32 (index into a 256-entry label table
that stores existing key strings by reference). Only events ≥ 0.5 ms or ≥ 64 kB are stored; smaller work still adds to the
frame's `arrMs` and mask, so nothing is lost.

**Kinds (closed, ≤ 32):** landmark-parse, landmark-add, landmark-level, chunk-stage, chunk-install, baked-install,
far-install, ground-slice, ground-install, bases-buildings, bases-baked, bases-extras, features-set, detail-regroup,
tree-rebuild, ribbon-rebuild, label-place, shadow-redraw, notch-step, pixel-ratio-step, tier-probe, program, upload,
worker-message, reroute, gc-canary, loaf, hitch-key, pause, forced, other.

**LoAF ring, 64 slots:** start, duration, blockingDuration, renderStart, styleAndLayoutStart, top three scripts as
(ms, label id, invoker type). The observer callback is not the frame path, so its allocation is acceptable.

**What the feedback note accepts** (`feedback/note.ts`, `browser.ts`, `firestore.rules`):
- `text` ≤ 12,000 characters (rules); `screenshot` a JPEG data URL ≤ 240,000 characters, else dropped (client);
- `context` must be a map; no size rule; it is JSON-cloned before saving, so typed arrays do not survive;
- the Firestore document limit is 1 MiB. Firestore also rejects arrays of arrays and indexes every map field and array
  element, so columns of numbers must not go in as arrays.
- **So the dump is one string:** `context.hitch = "hr1:" + base64(deflate-raw(binary))`, hard cap 256 kB. Ten seconds at
  120 Hz is about 67 kB raw, an estimated 25–40 kB encoded. `CompressionStream` is async, which is fine at key time.
- File through `CanalFeedback.saveMany` (one doc, no dialog, no screenshot), with a generated one-line `text` so
  `feedback:queue` stays readable. It needs a Google sign-in; signed out, queue the dump and file at ride end.
  On localhost also POST it to the dev server, which adds load and per-process GPU and writes `artifacts/perf/hitch-dumps/`.
- The key never opens a dialog: snapshot the last 10 s, wait 500 ms for LoAF entries, show a small toast. `KeyH` looked
  free in `game.js` and `input.js`; the executor confirms.

**Single classifier: yes.** The decoded dump is `HitchCapture` v2: a header (build, flags, dpr, tier, learned period, cap,
heap precision, key times, the localhost machine block), frame columns, and event, LoAF and label rows. Input changes:
- `frames: [end, interval][]` becomes per-rAF rows with `lag`, `cpu`, flags; `drawn` becomes the series hitches are found on;
- `worker`, `calls`, `landmarks`, `gl`, `pr`, `notches` collapse into `marks: {t, ms, kind, bytes?, id?, where}`. The harness
  adapter maps its hooks onto the same kinds (`baked.refreshShellBases` → bases-baked, worker handler → by message type,
  GL compile/link → program, upload bytes → `upKB`);
- `phases: Record<string, number>` becomes fixed slots; `?framePhases=1` keeps its named detail for the harness;
- `trace` stays optional strong evidence (GC, GPU-process and main slices) and overrides the proxies;
- new: `canary`, `heap` samples, program deltas, motion columns;
- `Hitch` gains `class`, `detail`, `parts`, `basis`, `afterStepMs`; `cause` stays as `class + detail` for old reports;
- `HitchSummary` gains ms by class and by arrival kind, over long frames and over all frames, plus §5's numbers.
- Regression: the saved r25-f raw captures classify as before, apart from the new fields and the snapped thresholds.

**End-of-ride `perf` event** (`analytics/rideTracker.ts` emits only device and tier today): minutes, the four per-minute
counts, longest, top five classes by ms, evenness, slot overruns, cadence, cap, dpr, notch time shares. Under 1 kB.

## 3. Arrival scheduler

**What exists**, each with a private budget or none: own-ground prepare 8 ms a frame in tasks; chunk staging and install
4 ms + 1 MiB from its own rAF (`drainStaged`); baked cells a base slice every frame plus one whole-cell install
(`FrameAdmit`); far shells unpaced; labels 4 ms; landmarks two loads in flight, parse and `_add` unsliced; trees a whole
rebuild behind a 120 ms gap; `setFeatures` and the detail-centre regroup synchronous. **The building re-base is sliced
only on the aerial catch-up: at street level `refreshGroundBases()` runs unsliced** every ≥ 400 ms (`syncGroundConsumers`).

**API** (`src/canalRecall/engine/arrivalScheduler.ts`, pure, injected clock, one page-global instance like `pageFrameBudget`):

```ts
type Lane = 'now' | 'near' | 'far' | 'idle';
interface ArrivalJob {
  kind: ArrivalKind; lane: Lane;
  distance: number | (() => number);        // metres from the rider; re-read each frame
  visible?: () => boolean;                   // on screen sorts before hidden within a lane
  bytes?: number;                            // upload this job causes at the next render
  run(deadline: number): boolean;            // true when finished; false = call me again
  cancelled?(): boolean;                     // stale jobs are dropped unrun
}
post(job): Handle                            // pull mode: the scheduler calls run()
claim(kind, wantMs): number                  // claim mode: ms granted now, 0 = await nextFrame()
spent(kind, t0, ms, bytes?): void            // unsliceable legacy work: charged after the fact (= the recorder mark)
pump(now, ctx): void                         // FrameHost, once per rAF
```

**Budget.** One account per display frame:
- drawn frame: `B = clamp(P − C − R, 0, Bmax)`, with `C` the p90 of this ride's non-arrival callback cost over the last
  ~120 drawn frames (from the recorder) and `R` = 2 ms for style, paint and commit;
- cap-skipped or idle rAF: `B = P − 2.5 ms` (5.8 ms at 120 Hz). The pump runs there, before the next vsync;
- 60 Hz display (no skipped slot): `B = min(6, 16.7 − C − 2)` before the render; covered (loading, intro, menu): 30 ms;
- off-frame claims are charged to the next frame's account, because they delay its callback;
- bytes: 1 MiB declared upload a frame (today's `INSTALL_BUDGET_BYTES`). An oversized job runs alone, then
  `ceil(bytes / 4 MiB)` frames (at most 4) get no byte-carrying job. Byte-capped partial installs of baked cells are the
  real fix and belong to lane A.
- **Why the skipped slot.** With the 60 cap on a 120 Hz display, a drawn callback that overruns its 8.3 ms slot presents one
  period late while the next presents on time: 16.7, 25, 8.3 on screen with rAF stamps still even. The 11-27 doc puts the
  main thread at 6–8 ms a frame, so David's ride sits on that boundary and any 2–4 ms slice tips it. This would explain
  "constant micro-stutter". It is a model, not a measurement: see Unsure.

**Order and starvation.**
- Sort: lane, then visible before hidden, then distance (reuse `aheadRank` and `viewRank`), then age.
- Dependency order at equal rank: ground install → that cell's re-bases → chunk stage and install → landmark add → trees →
  ribbons and labels → one coalesced shadow invalidation at the end of a frame in which a caster changed. A cell posts its
  dependents when it finishes instead of calling them, which is what breaks the unsliced chain.
- Aging: a waiting job is promoted one lane after 250 ms (near), 1.5 s (far), 5 s (idle).
- Floor: every frame the first job runs, or 1 ms is granted, even at zero budget, so queues drain at uncapped 120 Hz.
- Fairness: one kind takes at most 60 % of a frame while another kind waits in the same lane (r25-f saw 572 base slices of
  4.2 ms in 55 s under everything else).
- A job is not started when its kind's running estimate exceeds what is left, unless it is first in the frame.

**Never deferred (`now`, or outside the scheduler):**
- the rider's ground cell and the one ahead within stopping distance;
- anything the loading cover or the reveal waits for;
- both halves of a swap in one frame (a landmark's `_add` and hiding its stand-in): never both, never neither;
- label and highlight changes that keep the street under question hidden, and answer feedback;
- evictions over the memory ceiling, disposal on context loss, cancellation of stale work;
- simulation, input, camera and HUD, which are not arrivals.

**Migration, one participant per step, each behind `?arrivals=<list>|0`, each measured as its kind's ms/min and `stacked`
ms/min on the gate:**
0. Account only: every site calls `spent()`. No behaviour change. Baseline table. (P-A)
1. Re-bases: `BaseRefreshSlicer` and `refreshShellBases` take their deadline from `claim`; the street-level unsliced
   `refreshGroundBases()` goes through the sliced path.
2. `drainStaged` becomes a pull source (drops its own rAF, 4 ms and byte budget).
3. Baked and far installs as jobs with bytes (`FrameAdmit` goes).
4. Own ground: `FrameBudget.yield` becomes `claim`; the rider's cell is `now`.
5. Landmarks: `_add` as a job; parse stays on the main thread but is charged; one load in flight when the last frame
   overran; pick-BVH and `_continueGroundBases` move to `idle`.
6. Trees, ribbons, `setFeatures`, detail-centre regroup: first as single jobs that get a frame to themselves.
7. Labels as a claim, last.
Then delete the private constants. `RingPacer` and `PacedDelivery` stay: they pace fetch and delivery upstream.

**Files:** new `engine/arrivalScheduler.ts`, `engine/hitchRecorder.ts`, `engine/hitchClassify.ts` (+ tests);
`engine/frameHost.ts` (stamps, pump in both branches), `engine/framePhases.ts` (numeric slots), `rendererShared/sharedFrame.ts`
(participant ids, shadow/submit split, program delta, coalesced invalidation), `engine/ownWorldView.ts`,
`threeBuildingsBrowser.ts`, `engine/bakedCoarse.ts`, `engine/farShells.ts`, `ownGround/frameBudget.ts`,
`rendererShared/baseRefreshBudget.ts`, `engine/arrivalPace.ts`, `public/canal-drive/js/signature-landmarks-source.js`,
`inventory-trees-source.js`; bundles rebuilt by the integrator in the same commits.

## 4. Governor

**Yes, ignore them.** Its levers (notches, pixel ratio) cut render cost only; r25-f showed it walking down on spikes they
cannot touch. Rule in `detailGovernor.ts`:

- `drawnFrame(intervalMs, excusedMs = 0)`. `excusedMs` = arrival ms charged to the interval + unnamed entry lag + the
  non-submit phase time above 1.5× that phase's running median. The scheduler account and the recorder have all three
  synchronously at the end of the frame; no LoAF is needed.
- If `intervalMs > MISS_FACTOR × target` but `intervalMs − excusedMs ≤ MISS_FACTOR × target`, the frame is **not judged**:
  it leaves `winFrames` and `winMissed`, and `stats.excused` counts it.
- Frames within 250 ms after a ≥ 4 MiB declared upload are not judged either.
- A window with under half its frames judged gives **no verdict**: it neither advances `slowRun` nor adds to `cleanMs`.
  Otherwise a stuttering stream would read as clean and step detail up into more arrivals.
- **Never excused:** submit time (GL back-pressure is how a loaded GPU appears on the main thread) and idle waits. Steady
  high frame cost is not "above its own median" either, so a slow device still steps down.
- Default 0 keeps today's behaviour byte for byte; `?governorExcuse=0` compares. `governDetail` gets `excusedMs?: () => number`.
- Accept on: the cold free ride on a quiet machine takes no feedback step; `?gpuBurn=1500` reaches today's end state within
  one window of today's time. Ship after migration step 0, since the excuse is only as good as the marks.

## 5. Gate

**Definitions** (learned period `P` from `Cadence`; modal slot count `n*` = 2 at 60-on-120, 1 at 60 Hz or uncapped):
- **Hold** `h_i = round(dt_i / P) × P`, with `dt_i` the difference of rAF stamps of consecutive drawn frames.
- **Counts per minute:** frames with `h_i ≥ 25 − P/2`, `≥ 33.3 − P/2`, `≥ 50 − P/2`, `≥ 100 − P/2`; and the longest.
- **Cadence breaks per minute:** frames with `round(dt_i / P) ≠ n*`. This counts the 8.3 ms catch-up frame too, which the
  "over N ms" counts cannot see.
- **Step error** `E_i = s_i / v − dt_i` in ms: `s_i` is the camera eye's travel along the run's fitted direction between
  the two drawn frames, `v` the slope of a rolling 1 s linear fit of position against stamp. It asks whether the frame
  showed as much travel as time passed. It does not depend on whether `dt` was 8.3, 16.7 or 25 ms, so the cap cannot move it.
  It catches per-frame eases, the clamped bike dt against the camera's raw dt, and interpolation errors.
- **Motion evenness** = share of straight-run drawn frames with `round(dt_i / P) = n*` and `|E_i| ≤ 1 ms`. Also report
  p95 and max `|E_i|`, RMS `E`, and the lateral residual (camera sway) apart.
- **Straight run:** rails at constant speed; windows of ≥ 5 s with heading change under 0.5°/s and speed within 2 % of its median.
- **Slot overruns per minute** (reported, not gated yet): drawn frames with `lag + cpu > P − 1.5 ms`. This is the proxy for
  frames presented a period late on a capped 120 Hz display.
- Non-integer `T / P` (90 or 144 Hz): the gate refuses, or runs with the cap at an integer divisor.
- **Provisional thresholds:** the plan's ≤ 1 hold ≥ 33 ms a minute and none ≥ 100 ms; evenness ≥ 99 %; max `|E|` ≤ 4 ms.
  The evenness number has no baseline yet: set it after the first headed runs and from where David's key presses cluster.

**Machine-quiet rule. The gate refuses (exit 3, reason printed and saved) when any of these fails:**
- **Empty-page cadence:** 3 s of an empty rAF loop in the gate's own window before the game loads; more than one interval
  off `P ± 1 ms`, or a learned period that is not the display's native one, refuses. This tests the thing being measured.
- **Spin:** twenty 50 ms chunks of a fixed JS workload; median over 1.15× the committed figure for this Mac, or p95 over
  1.3× the median, refuses (preemption or thermal throttling).
- **Other GPU users** (ioreg `accumulatedGPUTime` per process over 5 s, the fixed parser from `lane/desktop-gpu-20261128`,
  which main lacks): any one process other than the gate's Chrome and WindowServer over 5 %, their sum over 10 %, or
  WindowServer over 15 %. Read again during each window; a breached window is discarded and re-run, at most twice.
- **Load and state:** 1-minute load over 4 (the project's standing "quiet"), no exclusive `CANAL_PW_TIMING` slot, Low Power
  Mode, a thermal speed limit under 100, or the window not visible and frontmost.
- The series file records all of it at start and end. David's instrumented ride records the same block and never refuses.

## Unsure

- **Entry lag semantics.** I am fairly, not fully, sure Chrome hands a delayed callback the stamp of the frame it was
  issued for, and a fresh stamp after compositor back-pressure. Check with `?gpuBurn` (expect small lag, long stamps) and
  an unmarked 30 ms timer loop (expect large lag) before trusting classes 9–11.
- **The presentation model on capped 120 Hz** (§3) and the slot-overrun proxy. Validate once against a traced headed run
  (`PipelineReporter` dropped frames). If it holds, pacing work may matter as much as arrivals for the micro-stutter.
- **`performance.memory` caching** and whether the **canary** fires only on major GCs and how late: calibrate both against
  the harness's `--trace` GC slices.
- **Firestore:** I did not test a 100 kB string inside `context`; the 240 kB screenshot string suggests it saves. Save one
  test note on localhost first. I did not read the allowed `category` values.
- **All thresholds** (0.3 / 0.4 shares, 1 and 4 MiB, 250 ms, `Bmax`, the GPU percentages) come from reading code and one
  night's doc. The 5 / 10 / 15 % GPU limits in particular rest on two quiet runs.
- **Load ≤ 4 may refuse most of the time on this Mac** (the quiet runs in the doc had load 17–35 and still read 0–1 long
  frames). If so, drop the load test and rely on the empty-page and spin tests, which measure the effect directly.
- I did not read `game.js`, `gameGround.ts`, `worldCells.ts` or the tree layer's rebuild path in full; the migration steps
  for trees and features are the least certain.
