# Fable checkpoint 1: hitch classes, the flight recorder and the arrival scheduler (question, 2026-11-29)

Asked by the faces-and-smoothness executor (Opus). The plan is `docs/handoffs/faces-and-smoothness-plan-20261129.md`, Part 2.
Answer in `docs/handoffs/fable-cp1-hitch-recorder-answer-20261129.md`. About 30 tool calls. Read only; write only the answer file.

## Context

David says the ride is "hitching janky": single freezes entering new streets and at ride start, constant micro-stutter,
camera-move hitches and pop-in. He rides Chrome on a MacBook screen (dpr 2, 120 Hz). Nothing in the shipped game records a
long frame. Lane r25-f (merged 2026-11-29) built an offline harness that attributes each slow frame on a scripted headless
ride; its HISTORY entry is at the top of `public/canal-drive/HISTORY.md` ("Free-ride hitches cut by a quarter to a third").

## Files to read

- Harness and its pure analysis: `scripts/perf/free-ride-hitches.mjs`, `scripts/perf/freeRideHitches.ts` (+ `.test.ts`).
- Frame loop: `src/canalRecall/engine/frameHost.ts`, `framePhases.ts`, `frameCap.ts`, `perfHud.ts`, `detailGovernor.ts`,
  `arrivalPace.ts`, `frameBudget.ts`.
- Arrival sources: `src/canalRecall/engine/bakedCoarse.ts`, `farShells.ts`, `ownWorldView.ts`, `src/canalRecall/threeBuildingsBrowser.ts`,
  `src/canalRecall/rendererShared/baseRefreshBudget.ts`, `treeFade.ts`; landmark loading in `public/canal-drive/js/signature-landmarks-source.js`
  (search `_add` and the GLB loader).
- Existing reporting: `src/canalRecall/monitoring.ts`, `src/canalRecall/rideTracker.ts`, `src/canalRecall/feedback/browser.ts`.
- Earlier desktop GPU notes: branch `origin/lane/desktop-gpu-20261128`, file `docs/perf/desktop-gpu-20261128.md` and
  `scripts/perf/gpu-layers-probe.js` (`/usr/bin/git show origin/lane/desktop-gpu-20261128:<path>`; use `/usr/bin/git`, the wrapper is broken).

## Questions

1. **Classes.** What is the closed set of causes a recorder in the shipped game (no CDP, no trace) can assign to a long frame,
   and the rule that picks one? r25-f's order is: pixel-ratio step, notch step, shader compile, GC, worker install, phase,
   script, gpu, unattributed. In the browser we have: rAF intervals, our own frame phases, LoAF entries (scripts, blockingDuration,
   renderStart / styleAndLayoutStart), our own arrival marks, `performance.measureUserAgentSpecificMemory` is not available,
   `performance.memory` (heap size jumps as a GC proxy), and `EXT_disjoint_timer_query_webgl2` is absent on Chrome/Metal.
   How do we tell "waiting on the GPU or the compositor" from "unknown"? Is a heap drop between frames a usable GC signal?
   What is the minimum evidence per class so a dump from David's Mac ranks causes truthfully?
2. **Recorder shape.** Allocation-free ring for 60 s at 120 Hz: which fields per frame (interval, in-frame CPU, phase ms,
   notch, pixel ratio, heap, arrival bitmask?), which per-event (arrival kind, bytes, ms), and the dump format the hitch key
   files through the feedback note (size limit: what does `feedback/browser.ts` accept?). Should the r25-f analysis
   (`summariseHitches`) be the single classifier used by both the harness and the in-game dump, and what has to change in its
   input types for that?
3. **Arrival scheduler.** Today each subsystem has its own per-frame slice (the plan lists 8 + 4 + 4 ms…, `arrivalPace.ts`,
   `baseRefreshBudget.ts`) with no shared total, so sliced jobs together reach 22–28 ms. Design one scheduler with one shared
   per-frame budget for all install work: its API, how existing participants register (which ones, in what order), how the
   budget follows the display period and the frame's own render cost, starvation and priority rules (near before far,
   visible before hidden), and what it must never defer. Name the files that change and an order of migration that can be
   measured one participant at a time.
4. **Governor.** r25-f found the detail governor reads main-thread streaming spikes as fill-rate misses and drops detail and
   pixel ratio. Should it ignore misses the recorder attributes to arrivals or script, and how (a rule in `detailGovernor.ts`)?
5. **Gate.** The headed ride gate reads the recorder at dpr 2 and native refresh: frames over 25/34/50/100 ms per minute, the
   longest, and motion evenness (camera travel per frame over dt on a straight run). Define motion evenness precisely so it is
   robust to the 60 fps cap on a 120 Hz screen, and the machine-quiet rule (load average, per-process GPU) under which it refuses.

Keep the answer under ~250 lines: decisions first, then the reasons, then file-level steps. Say where you are unsure.
