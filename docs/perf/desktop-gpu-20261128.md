# Desktop GPU: what the ride costs alone, and by layer (2026-11-28)

Lane desktop-gpu, measurement only (the perf end-game plan moved the cuts to lanes 2–4). Ride: Geldersekade ↔
Nieuwmarkt rails, 1512×900 at dpr 2 (canvas 3024×1800, MSAA 4×), tier high, 60 fps cap, headless Chrome on ANGLE Metal
(M4 Pro), dev server on this worktree, `CANAL_PW_TIMING=1` exclusive slot for every millisecond below.

## New in the harness

- `desktop-power.mjs` reads each process's `accumulatedGPUTime` from ioreg (`gpu.byProcess`: the game's own GPU % of
  wall time, every other GPU user by pid and name). ioreg sorts a client's properties, so its AppUsage comes before its
  `IOUserClientCreator`: the parser charges a node's time when the node ends (charging it to the last creator seen gives
  every process its neighbour's time).
- `--arms` runs the layer arms of `scripts/perf/gpu-layers-probe.js` from the harness, a base window between every arm,
  each window reading the browser's own GPU time (robust to other GPU users), the timer queries, drawn fps, draws and
  triangles. Partial windows are written as the run goes (`*.arms-partial.json`).
- `gpu-layers-probe.js`: `gpuProbe=layers` (hide a participant in both passes, hide named or distant children, shadow
  map off, shadow casters beyond N m out of the shadow pass only, shadow redraws skipped) and `gpuProbe=hitch` (each drawn
  frame's render CPU, GPU, upload bytes and program links; each drawn gap over 34 ms classed main thread / GPU / other
  from Chrome's long-animation-frame entries; upload owners by stack).

## The ride alone: 5–6.5 ms of GPU a frame

| run (local time) | power | other GPU users (ioreg) | game GPU % of wall | game ms / drawn frame | timer p50 / p95 | timer ms/s | drawn/s | over 34 ms in 40 s | load |
|---|---|---|---|---|---|---|---|---|---|
| plain 1 (00:21) | battery → AC mid-run | WindowServer 5.8 %, Claude 2.2 % | 38.8 % | 6.5 | 5.70 / 7.6 | 344 | 59.9 | 1 | 17–23 |
| plain 2 (00:43) | AC | WindowServer 2.4 % | 39.4 % | 6.6 | 5.72 / 7.4 | 341 | 59.9 | 1 | 35–32 |
| arms base windows (00:01–00:10) | battery | 23–24 % (David's Chrome 16 %, WindowServer 7 %) | 32.8 % | 5.5 | 5.64 (mean/frame) | — | 60 | — | 9–70 |
| hitch (23:15) | battery | python `bench_finder.hero_fade masks` 12–90 % | — (parser bug then) | — | 6.0 / 56 | — | 57.4 | 40 | 7–19 |

- **The 5 ms picture is true.** The ride alone uses ~33–39 % of the GPU at 60 fps (5.5–6.6 ms a frame), and with the
  GPU otherwise quiet the timer queries agree with that (5.6–5.7 ms p50, ~340 ms/s).
- **The 16 ms / 1,381 ms/s readings were contention.** Between 22:54 and ~23:50 a Python job (`bench_finder.hero_fade
  masks`, David's other project, Metal) held 12–90 % of the GPU; z100/z150 (22:56–22:58) ran inside it. Earlier,
  SiriNCService was read at 75–96 % by the old parser; that attribution was the neighbour-charging bug, so the real owner
  then was most likely the same Python job. On a shared GPU TIME_ELAPSED measures how long a frame spent in a busy
  pipeline, not its cost: the timer p95 rose to 56–65 ms while the frames' work did not change.
- **The long frames were contention too.** On the quiet runs: 0–1 drawn frames over 34 ms in 40 s (z100: 72). In the
  contended hitch run 32 of 39 gaps were main thread: `FrameHost._render` itself took 36–160 ms of CPU with no shader link
  and ≤ 2 MB uploaded that frame, which is GL calls blocking on a full command queue, plus timer-driven callbacks
  (inventory trees' setTimeout 88 ms once). Arrival stalls are still there under load; not attributable further here.
- Upload: ~12 MB/s on the quiet rides (bufferSubData + bufferData; 159 MB of a 40 s ride through the shared frame's
  render, i.e. three's lazy geometry uploads of arriving chunks/landmarks). The shadow map redraws on ~40 % of frames.

## GPU per layer (arms, n = 3 a layer, 4 s windows, a base window either side)

Saved = (base neighbours) − (arm), game's own GPU ms per drawn frame from ioreg; base 5.0–5.8 ms. Window-to-window noise
is about ±1 ms (the rails move the view), so the medians resolve ~0.3–0.5 ms. Triangles and draws are the layer's share
from the census (`drawStats`, main pass, one moment) and the landmark-residency layer table; the per-window triangle
deltas drift with the route and are not used.

| layer hidden | saved ms / frame (median; three reps) | triangles (main) | draws | ms per M triangles | ms per 100 draws |
|---|---|---|---|---|---|
| own ground + water | **0.99** (1.08, 0.99, 0.96) | 0.15–0.31 M (census 1.18 M uncut) | 60–102 | ~3–6 | ~1.2 |
| facade chunks (near / detail) | **0.81** (0.81, −0.06, 1.04) | 0.36–0.56 M | 9–31 | ~1.5–2 | — |
| shadow casters beyond 150 m, shadow pass only | **0.82** (0.82, 0.58, 0.85) | shadow pass | — | — | — |
| landmarks (all, both passes) | **0.68** (0.37, 0.85, 0.68) | 0.20–0.49 M + stand-ins | 36–90 | ~1.5–3 | ~0.9 |
| sun shadow map off | 0.59 (0.76, 0.20, 0.59) | 0.12–0.23 M facades + 0.06–0.11 M landmarks | 15 | — | — |
| small layers (cycle lanes, hoods, transit, furniture, roofs, Artis, marker) | 0.97 (0.06, 0.97, 1.18) | ~0.13 M | ~45 | (noisy) | — |
| overlay (player vehicles) | 0.43 (1.72, −0.59, 0.43) | 0.05 M | 37–48 | (noisy) | — |
| shadow map redraws (last map kept) | 0.25 (0.25, −0.09, 0.56) | — | — | — | — |
| trees | 0.20 (0.20, −0.01, 0.72) | 0.08–0.17 M | 4–8 | ~1–2 | — |
| baked cells beyond 600 m | 0.14 (0.14, 1.18, −1.65) | 0.37 M | 2 | ~0 | — |
| landmarks beyond 300 m | −0.15 (1.24, −0.15, −0.24) | 0.25 M | ~25 | ~0 (unresolved) | — |
| baked coarse cells (all) | −0.24 (0.57, −0.24, −1.50) | 0.47–0.94 M | 4–7 | **< 0.5** | — |
| far city (engine overview) | −0.27 (−0.27, −0.52, 0.85) | 0.08–0.97 M | 45 | **< 0.5** | — |

Read: the near layers that cover the screen (ground, facade chunks, landmarks near the rider) and the shadow pass own
the GPU; the far geometry (baked cells, the overview, landmarks past 300 m) costs about nothing per triangle at this
resolution. Triangles are not one unit.

## Proposed slots (plan §7)

- **A, the Mac's ceiling: keep 2.4 M.** The GPU is not the limit: 5.5–6.6 ms a frame at 2.2–2.3 M leaves room under the
  8.3 ms of 120 Hz, and most of what would be added is cheap far geometry. Uncapped 120 fps was not measured here; the
  11-27 doc puts the main thread at ~6–8 ms a frame, so CPU, not GPU, decides 120 fps.
- **B, the unit: weight by layer.** Near, screen-covering layers (ground, facade chunks, near landmarks, shadow casters)
  ~1.5–3 ms per M triangles (ground ~3–6); far layers (baked cells, overview, landmarks past 300 m) < 0.5. A weight of
  1 for near/shadow layers and 0.2 for far layers matches the table; draws ~1 ms per 100.
- **C, the notch order by ms saved:** (1) shadow casters within 150 m only (0.6–0.85 ms, the largest single step);
  (2) detail ring 300 → 220 m (part of the chunks' 0.8 ms); (3) trees thinned (≤ 0.2 ms); (4) landmarks beyond 300 m at
  a mid level and baked cells beyond 600 m as prisms (≈ 0 ms of GPU; worth it for counts and memory only).
- **D, lane 3's order: landmarks first** (0.68 ms, 36–90 draws) before baked blocks (no measurable GPU).

## Commands

```
PORT=4529 CANAL_PW_TIMING=1 /tmp/canal-pw.sh node scripts/perf/desktop-power.mjs out.json --watchdog 1500 --warm 20 --ride 10 \
  --arms --arm-s 4 --arm-reps 3 --qs 'engine=own&gpuProbe=layers&gpuDrive=node&gpuArms=far city,own ground,baked coarse,chunks (near,=landmarks,=trees,small layers,overlay,sun shadow,shadow map redraws,beyond 150,landmarks beyond 300,baked cells beyond 600' \
  --probe scripts/perf/gpu-layers-probe.js
PORT=4529 CANAL_PW_TIMING=1 /tmp/canal-pw.sh node scripts/perf/desktop-power.mjs out.json --warm 20 --ride 40 --qs 'engine=own&gpuProbe=hitch' --probe scripts/perf/gpu-layers-probe.js
```
