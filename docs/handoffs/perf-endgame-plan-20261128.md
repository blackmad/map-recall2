# Perf end-game plan (2026-11-28)

For David's "it's been weeks, how are we still working on perf?". Read from the engine worktree at f8f17049dc
(main eb7e2b0570 + 2), the perf docs, the three engine plans, `budgets.json` and its readers, and tonight's two
runs (`zoom/z100.json`, `z150.json`). Nothing in the repo was changed.

## The answer in short

Perf keeps coming back because nothing in the engine or the build limits what one frame draws, nothing fails a
merge when a frame gets heavier, and the one automatic control (the render governor) can only lower the pixel
ratio and shadows, which on the M4 Pro changes nothing. Every round shaved the top owner; content then grew
into the space.

The fix is three things that hold by construction, then no more perf rounds:

1. **A fixed frame budget in counts** (triangles and draws per tier). One selector picks each tier's level of
   detail so the frame fits; more content lowers detail at a distance in dense places, never the frame rate.
2. **A governor that trades detail on missed frames**, in named steps ("notches"), with the pixel ratio last.
3. **Count gates that fail a merge**, taken at pinned poses. Counts do not depend on machine load, so they are
   stable on the shared Mac and on the CI runner. Timing moves to a bench that refuses to run on a busy machine.

Five lanes, 23–32 lane-days, about two weeks elapsed with three running side by side. Three decisions for
David at the end.

## What the numbers do and do not say

The docs hold two pictures of the same ride (Geldersekade rails, dpr 2, 60 fps cap, 2.3 M triangles, ~290 draws):

| | quiet runs, 11-27 (cell-skip doc) | 11-28 "quiet" re-measure | tonight (z100 / z150) |
|---|---|---|---|
| drawn frames / s | 60.0 | not given | 54.6 / 52.5 |
| GPU ms / drawn frame p50 | 5.0 | 22–36 | 16.1 / 15.8 (p95 65 / 71) |
| GPU ms / s | 307 | 1,575–1,795 | 1,381 |
| Apple GPU busy, machine-wide | not given | not given | 90 % / 87 % |
| CPU, all processes | 1.29 cores | 1.93–2.30 | 2.56 / 2.65 |
| drawn frames over 34 ms | not given | not given | 72 / 90 in ~42 s; longest 342 / 534 ms |
| load average | 8–23 | 4–9 | 10–15 |

- A GPU cannot do 1,381 ms of work in a second. Above 1,000 the frames' timer queries overlap: they measure how
  long a frame took to pass through a busy pipeline, not how much GPU it used. So "16 ms p50" is latency, and
  only the first column (60 × 5.0 ≈ 307) can be read as a cost.
- The harness records neither the power source nor other GPU users. At 22:11 UTC, 15 minutes after tonight's
  runs, the Mac was on battery (70 %, discharging) and two iOS simulators had been booted for 34 hours. The GPU
  lane's own ride was running then, so the 91–98 % GPU I read says nothing about the game alone.
- So I cannot tell whether the ride alone needs 5 ms of GPU a frame (3× headroom at 60 fps) or 16 ms (none).
  The 5 ms picture is the only self-consistent one, and the 16–36 ms readings look like the cell-skip doc's
  "GPU busy with other work" runs (31–35 ms, 86–93 %, ~52 fps). **This is the first thing the GPU lane must
  settle.** The design below is the same either way; only the Mac's triangle ceiling changes (slot A, §7).
- What is solid in both pictures: about 2 drawn frames a second over 34 ms and a longest frame of 0.3–0.5 s.
  Those are arrivals (43–53 landmark arrivals, 14–15 chunk builds, 75–84 evictions in 42 s; all 28 chunk keys
  asked had been asked before), not steady load. They need their own fix (lane 4).

## 1. Why perf keeps coming back

| cause | evidence |
|---|---|
| **No per-frame budget.** The only caps are on what is resident: baked cells 96 cells / 3.5 M triangles, landmarks 256 MB, 60 k triangles a GLB. Nothing bounds a frame. | The belt frame is 2.4–2.5 M triangles (3.0 M at one pose before the cell skip). The baked shells are 11.16 M triangles city-wide today (10.2 M on 11-07) and 75.5 MB gzip (48.5 MB on 11-07); the densest cell is 282 k in one draw. Landmarks: 459 models had a lod2 on 11-07; the inventory is 684 now, and 285 are resident on the ride. |
| **Budgets are records, not limits.** | `budgets.json` has 36 rows, 16 report-only. `perf-gate.mjs` measures 6 itself, prints "OVER BUDGET (findings, budgets unchanged)" and exits 0, and no npm script or CI job runs it. GL programs: 32 → 40 → 43 → 45, each "measured max + 1". `aerialGlMaxMB` is 700 with 759 measured in the same row. There is no desktop triangles row; `draws: 851` dates from MapLibre (today ~290). The P4 targets (0 uploads over 1 MB after warm-up; measured 49) are read by nothing. |
| **The governor has the wrong lever and the wrong trigger.** It steps pixel ratio, then shadows, when the p75 frame interval passes 26 ms. | On the M4 Pro dpr 2 → 1.5 changed nothing (5.87 vs 5.87 ms) and shadows off was noise. Tonight: 0 steps, with 72–90 frames over 34 ms. The tier probe times six full-screen fills: the one thing that is not the bottleneck here. No LOD distance, ring or level is under any controller. |
| **It cannot tell a capped display from a slow GPU** (read from the code, not measured). | An iPhone in Low Power Mode gets 30 animation frames a second. 33 ms > 26 ms, so about 15 s into every ride the governor would drop 1.25× to 1× and turn sun shadows off, for nothing. The aerial 30 fps pacing was already exempted by hand for the same reason. |
| **The LOD ladder has holes where the frame is spent.** | Street-level landmarks are always full: 253–260 k of their 336–398 k triangles are 300–600 m away; the lod1 that would replace them lost on frames (Bijenkorf, Hotel de l'Europe, Stopera, 11-27). A baked cell is one 1 km mesh: cells 600–1,200 m out, in haze, cost 374 k. Far prisms exist but only from the air. |
| **No trusted baseline, on the machine the lanes use.** | The table above: 5 → 36 ms for one frame. Docs say "trust the A/B deltas, not the absolutes (±20 %)", measured at load 10–137. So each round re-argues whether the game fits its frame, and David rides on the GPU the lanes are using. |

## 2. The design

**Frame budget.** Each tier has a ceiling and a floor in triangles (main + shadow pass) and draws. The engine
knows every mesh's triangle count before it draws, so the selector is arithmetic, not measurement.

| tier | ceiling | floor (lowest notch must fit) | draws | basis |
|---|---|---|---|---|
| desktop high | 2.4 M (provisional, slot A) | 1.2 M | 320 | today's worst settled belt pose is 2.48 M |
| desktop mid | 1.5 M | 0.8 M | 320 | |
| low and touch | 0.9 M | 0.5 M | 250 | iPad p50 0.70 M, p95 1.42 M on 11-01 |

**Notches.** A notch is a named set of switch distances, shared by all tiers and changed with the existing
600 ms dissolves. New pure module `engine/frameBudget.ts`, also used by the offline audit (§3). Sizes below are
from the one layer table on record (belt pose 36 s, 2.45 M), so they are estimates:

| step | what changes | triangles |
|---|---|---|
| always, if a blind test finds no loss | baked cells beyond 600 m drawn as far prisms; landmarks beyond 300 m at a new mid level | −330 k, −190 k |
| notch 1 | shadow casters within 150 m only; detail ring 300 → 220 m | about −250 k |
| notch 2 | detail ring 160 m; draw limit 2,000 → 1,200 m with the haze; trees thinned beyond 150 m | about −250 k |
| notch 3 | touch-level facades and ground | to the floor |
| last | pixel ratio in ×0.85 steps to the tier floor, then shadows off (today's ladder, kept) | fill only |

Two loops choose the notch:

- **Feed-forward, by counts.** If the predicted frame at the current notch is over the ceiling, go down one.
  Deterministic, so a pinned pose always gives the same frame. This is what lets content keep growing.
- **Feedback, by missed frames** (`engine/detailGovernor.ts`, replacing the trigger in `renderGovernor.ts`).
  It measures the display's own cadence, then counts drawn frames that took more than 1.5 periods. Over 5 % in
  a 2 s window, twice: one notch down. None for 20 s: one notch up; a bounce locks it for the ride. It never
  reads GPU timer ms: if the GPU slows its clock when it has slack, that number rises to fill the frame and a
  controller on it would walk to the floor.

**Arrival budget.** One per-frame allowance for every tier's installs: at most 1 MB of buffer and texture upload
and one landmark install a frame after warm-up (`arrivalPace.ts` already does this from the air), and an LRU
of evicted chunk buffers by bytes so a turn-around does not rebuild what it just dropped.

**Bake-time limits** (world compiler and landmark builder; fail the build): baked shell ≤ 40 k triangles per
250 m block (measured today: p99 12.9 k, max 38.8 k) and cells split into those blocks so they cull and switch
separately; landmark full ≤ 60 k (exists), mid ≤ 8 k, lod2 ≤ 1.5 k (exists); every landmark over 3,000 triangles
has all three levels.

**Delete:** the 16 report-only rows and the P4 block of `budgets.json` (archive under `docs/perf/`), the
"finding, exit 0" path of `perf-gate.mjs`, and the max + 1 re-pin habit; the view-centre landmark level rule
(`LOD_UPGRADE_RADIUS_PX`) and the `?landmarkFarLod` and `levelDwell` switches once the selector owns levels; the fill probe as the only tier classifier; `desktopMotionP99Ms` (quantised to 16.7 / 33.3)
and `draws: 851`. Also fix `TRIS_PER_GZ_BYTE`: 0.2 assumed, 0.148 measured today, so the baked plan over-counts
by a third. Keep: the 60 fps cap, render-on-change, the cell skip, residency by bytes, aerial pacing.

## 3. Gates

Hard gates are counts. A row is a fixed limit from the frame budget, never the last measurement plus one; raising
one is David's call through a `needs-david` issue.

| gate | number | where it runs |
|---|---|---|
| **View-budget audit** (new, Node, no browser): the selector run over the baked data at every 100 m of the ride-ring routes, 8 headings | every sample fits the floor at the lowest notch; the share of samples that fit the high ceiling at notch 0 is reported and fails under 90 % | `check:canal:rest` and CI, about a minute |
| **Frame counts** (new spec, `?tier=high&governor=0`, world settled, clock frozen, 5 forced frames) at the pinned poses in `scripts/world/abSpots.ts` (westerkerk, nassaukade, bloemgracht-80, s1-hoftuin, s3-slab-user, ijburg-edge, the belt 24 / 36 / 48 s poses, the four `aerial-*-user`), desktop and iPhone profiles | triangles ≤ ceiling at notch 0 and ≤ floor at the lowest notch; draws ≤ 320 / 250; programs ≤ 45 / 43 | its own CI job (software GL is fine for counts) and the integrator's pre-merge gate, normal browser slot |
| GPU bytes resident after the scripted 60 s ride | ≤ 560 MB desktop (today 496–541), ≤ 250 MB iPhone profile; aerial pan ≤ 700 / 400 | same spec |
| Uploads over 1 MB after warm-up | 0 (today 49); on when lane 4 lands | same spec |
| Bake limits (§2) | as listed | world compile, `check:landmark-lods` |
| iPhone profile after forced GC at ride start | main heap ≤ 260 MB, workers ≤ 100 MB | same spec |

Stability: a pose that is not settled reports "not measured" and fails; it never passes on a half-loaded world.
The layer harness already repeats to ±1 k triangles at settled poses.

Timing is not a merge gate. `scripts/perf/bench.mjs` (wraps `desktop-power.mjs`) records power source, Low Power
Mode, GPU busy before start, booted simulators and other browsers, and refuses to give timing unless load < 4
and the GPU is under 10 % busy beforehand. It reports uncapped frames a second (the one figure the GPU's clock
scaling cannot bend), missed frames at the cap, frames over 34 ms a minute and CPU cores, and appends to a
dated series. Two runs in a row 15 % worse opens an issue. The ride tracker's `perf` event gains the settled
notch and missed-frame share, so real players' machines report too.

## 4. Device matrix and "done"

| device and state | done means | today |
|---|---|---|
| David's Mac (M4 Pro, 3024×1964, dpr 2, Chrome, 120 Hz), mains, nothing else running | 60 fps cap; ≥ 99.5 % of frames on time; ≤ 1 frame over 34 ms a minute after the first 10 s, none over 100 ms; notch 0 for the whole ride; uncapped ≥ 120 fps (so under half the GPU at 60); CPU ≤ 1.3 cores; no fan in a 10-minute ride | 11-27 quiet: 60.0 fps, 1.29 cores, 5.0 ms GPU. Frames over 34 ms not recorded on a quiet run. |
| Same, battery | same frame targets; at most one notch lower | never measured with the power state recorded. Tonight (on battery 15 minutes later; other GPU users unknown): 53–55 fps, 100–130 frames over 34 ms a minute |
| Same, lanes using the GPU | ≥ 97 % of frames on time within 6 s by notches; pixel ratio untouched before notch 3; the perf line shows the notch | no response at all (0 steps) |
| Mid iPhone (13 / 14, 4 GB) | no Jetsam: WebContent peak ≤ 1.0 GB in 5 of 5 simulator starts and after a 10-minute ride, plus one real-device run; ≥ 95 % of frames within 20 ms or a steady 30 | simulator peak 979–1,275 MB against a ~1.4–1.5 GB limit; no real device |
| iPhone in Low Power Mode (30 Hz) | a steady 30: ≥ 97 % of frames within 36 ms; no step taken because of the cadence; one notice | by the code, loses pixel ratio and shadows ~15 s in |
| Weak laptop (integrated GPU, 150 % scaling) | low or mid tier, ≥ 30 fps, p95 ≤ 40 ms | software-GL proxy only |

Escape hatch, in Settings → Comfort beside "Full frame rate": **Detail: Auto / Full / Saver.** Auto is the
governor. Full pins notch 0 and lets only the pixel ratio step. Saver is one notch down and 40 fps on a 120 Hz
screen (every third frame, even) or 30 on 60 Hz. On an iPhone at 30 Hz: one line, once, "Low Power Mode is on,
riding at 30 frames a second."

## 5. Lanes

| # | lane | model | size | acceptance |
|---|---|---|---|---|
| 1 | **Instrument**: `bench.mjs`, the frame-counts spec, `tests/perf/frame-budget.json` (about 10 rows), `perf-gate` fails on over, CI job, the deletions in `budgets.json` | opus | 2–3 days | a fixture with +10 % triangles fails the gate; main passes twice at load > 20 with counts within 0.5 %; one clean bench on mains and one on battery |
| 2 | **Frame budget, notches, governor**, behind `?frameBudget=0` | fable for the design (a day), opus to build | 6–8 days | each notch gives its pinned counts at every pose; a `?gpuBurn=` test load brings ≥ 97 % of frames on time within 6 s and returns within 30 s of its end, ≤ 2 reversals a minute; a 30 Hz clock causes no step; notch 0 all ride on a quiet Mac |
| 3 | **Complete the LOD ladder**: 250 m blocks and street-level prisms in the world compiler; a landmark mid level that keeps window grids (baked-texture hull), rebuilt for all landmarks | fable for the mid level, opus for the compiler | 7–10 days | blind A/B at the switch distance on the three 11-27 losers plus five: mid wins or ties ≥ 80 %; belt pose 36 s ≤ 2.0 M at notch 0 with no visible change, ≤ 1.2 M at notch 3; draws ≤ 300; bake limits enforced |
| 4 | **Arrival budget** | opus | 4–5 days | uploads over 1 MB after warm-up 49 → 0; on the bench ≤ 3 frames over 34 ms a minute, longest ≤ 60 ms; a cell finishes arriving within 1.5× today's time; `popInSwapsNear` stays 0 |
| 5 | **iPhone floor**: street network as typed arrays (the menu alone is 0.7–1.0 GB), cadence-aware governor and notice, the Detail setting, iPhone count gates | opus | 4–6 days | simulator peak ≤ 1.0 GB in 5 of 5; iPhone frame counts green; a 30 Hz ride keeps its pixel ratio and shadows; one real iPhone run |

Order: lane 1 first. Then 2, 4 and 5 in parallel (engine, streaming and memory lanes do not overlap). Lane 3's
compiler half can start with lane 2; its runtime half needs lane 2's selector. The integrator owns `game.js`,
`budgets.json`, bundles and the world publish as usual. Lane 3 ends with a world recompile and a landmark LOD
rebuild, so it lands in a quiet content hour.

After lane 5 there is no perf lane type. A perf lane opens only on a red gate or a red bench series, and a
content lane that trips a count gate fixes its own content (a cheaper far level), not the limit.

Not operations a lane can do: the two simulators left booted for 34 hours should be shut down, and lane
browsers should not hold the Mac's GPU while David rides (software GL for count-only work, or a pause script).

## 6. Risks

- The mid landmark level may not pass the blind. Then notch 0 keeps landmarks full within 600 m and the
  ceiling does the work; the saving falls by about 190 k.
- If the clean bench shows the ride alone needs 16 ms, the high ceiling drops to about 1.2 M and David's Mac
  runs at notch 2 until lane 3 lands. That is a visible change and comes back to him.
- Count gates do not catch shader cost. The bench series does, a day later, not at the merge.
- Simulator memory is not a phone. "No Jetsam" stays unproven until a real 4 GB iPhone runs it.

## 7. Where the GPU-per-layer table plugs in

- **Slot A, the Mac's ceiling.** The triangle count at which the clean bench reads ≥ 120 fps uncapped. I
  expect about 2.4 M if the 5 ms picture holds and about 1.2 M if the 16 ms one does.
- **Slot B, the unit.** The cell skip cut 7.6 % of triangles for 3–4 % of GPU, so triangles are not all equal.
  If the table shows a layer costing far more per triangle or per draw (own ground: 102 draws; overview: 45),
  the budget becomes a weighted sum per layer. Still counts, still deterministic.
- **Slot C, the notch order.** Rank the steps in §2 by ms saved per visible loss, not by triangles.
- **Slot D, lane 3's order.** Landmarks first or baked blocks first, by which layer owns more ms.

## 8. Decisions for David

1. **May the engine lower distant detail by itself to hold the frame?** That includes drawing landmarks beyond
   about 300 m at a mid level once it passes a blind test, which reverses "at this zoom they should be full rez"
   (2026-10-13) for that distance only. Yes / no.
2. **Fixed ceilings that only you raise?** A merge that pushes a pinned pose over its triangle, draw or GPU-byte
   limit fails, and the lane fixes its content instead of re-pinning the number. Yes / no.
3. **On battery:** (a) the same as mains, or (b) Saver by itself when the browser reports discharging (one notch
   down, 40 fps on the 120 Hz screen).

Also needed from David, not decisions: two 20-minute windows on his Mac with lanes paused (one on mains, one
on battery) for the clean bench, and one real iPhone for a single run.

Sources: `docs/perf/desktop-power-20261127.md`, `cell-hidden-skip-20261127.md`, `iphone-start-memory-20261127.md`;
`src/canalRecall/renderGovernor.ts`, `engine/{frameHost,frameCap,tierProbe,bakedCoarse,cellSkip,drawLimit,frameGuards}.ts`,
`landmarks/landmarkLod.ts`; `tests/perf/budgets.json`, `scripts/perf-gate*.mjs`, `.github/workflows/ci.yml`. Shell
triangle counts: `/private/tmp/claude-501/-Users-blackmad--claude-spares-spare-tRGgNt/5647df44-99f2-46c2-bf1d-df7716d644c6/scratchpad/perfplan-tools/shell-tris.mts`
run over the published `world-v1/shells`.

## 9. Slots filled (2026-11-29, lane/desktop-gpu-20261128 at ab0593c704, docs/perf/desktop-gpu-20261128.md)

- **Baseline settled:** the 5 ms picture is true. On a quiet GPU the ride costs the game 5.5-6.6 ms of GPU a drawn frame (timer p50 5.7, p95 7.4-7.6), 59.9 fps, 0-1 frames over 34 ms per 40 s. Tonight's 16 ms / 1,381 ms/s / 72 hitches were another Metal process (David's bench_finder `hero_fade masks`, 12-90 % GPU 22:54-23:50) sharing the GPU; contended frames block inside `FrameHost._render` for 36-160 ms of CPU. The bench must record per-process GPU (desktop-power.mjs `gpu.byProcess`).
- **Slot A:** keep 2.4 M on desktop high. Uncapped 120 fps not yet measured (main thread 6-8 ms a frame may decide it).
- **Slot B:** weighted budget: weight 1 for near/screen-covering layers and shadow casters (1.5-3 ms per M triangles; ground 3-6), 0.2 for far layers (baked cells, overview, landmarks past 300 m: < 0.5 ms per M). Draws ~1 ms per 100.
- **Slot C, notch order:** 1 shadow casters within 150 m only (0.6-0.85 ms); 2 detail ring 300 -> 220 m; 3 trees thinned (<= 0.2 ms); 4 landmarks past 300 m at mid level and baked cells past 600 m as prisms (~0 ms GPU; counts and memory only).
- **Slot D:** landmarks first (0.68 ms, 36-90 draws), then baked blocks.
- **Hitches under contention** need a CPU profile for lane 4; ~12 MB/s uploads while riding; shadow map redraws on ~40 % of frames.

## 10. David's rulings, 2026-11-29 (#404)

1. **Do not cut every frame to 2.4 M raw triangles.** The target for lanes 2–3 is the **weighted** budget from slot B: near layers and shadow casters weight 1, far layers (baked cells, overview, landmarks past 300 m) weight 0.2. Today's fixed ceilings in `tests/perf/frame-budget.json` stay as the no-growth gate. Notches step down only through the governor: feed-forward on the weighted count, and feedback on missed frames. On a machine that holds its frames (David's Mac: ~6 ms GPU of 16.7), the top notch keeps full detail. The iPhone keeps its own memory gates (lane 5).
2. **Desktop aerial GPU limit raised from 700 MB to 800 MB** (measured 759 + ~5 %). The iPhone aerial limit stays at 400 MB.
