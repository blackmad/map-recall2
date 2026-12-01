# Real-pose hitch ranking, 2026-11-30 / 12-01

Lane `lane/real-pose-ranking-20261130`. This is measurement only: no game default changed.

## Headline

- **Where it reproduces.** The harness, now at David's pose by default, reproduces his **steady-ride** ranking for the arrival kinds that matter. Within ±30 % on ms a minute: tree-rebuild, ground-slice, chunk-stage, features-set, tiles-publish, chunk-install, detail-regroup, and the "class unknown" bucket.
- **Where it falls short.** It under-counts his long frames: 75 against 140 frames ≥34 ms a minute. It misses three things:
  - the `busy` class;
  - `beforeRender · trees` spikes;
  - his much heavier label-place and shadow-redraw traffic.
- **The load stretch is under-reproduced.** The harness shows 118 frames ≥34 ms a minute against his 205. His load is dominated by `ground-slice` (waydecks-chains, up to 53 ms), `tree-rebuild cells` (up to 74 ms) and `bases-baked`: together 11.4 s a minute of main thread, 3.9 s a minute of it inside long frames. The harness shows 5.0 s a minute.
- **Far reach is a real but second-order lever.**
  - Cutting `landmarkReach` from 2000 to 1000 m takes frames ≥34 ms from 75 to 57 a minute and long-frame ms from 8.9 to 7.0 s a minute.
  - It cuts landmark add+parse from 598 to 228 ms a minute, GLB traffic from 33 to 12 MB a minute and GPU memory by 57 MB.
  - Going on down to 600 m buys only 5 more frames ≥34 a minute.
- **Steal is not our worker threads.** Per-second steal correlates with worker busy time at r = −0.07 to 0.28, and with main-thread busy time at r = 0.26 to 0.58. Cutting the building-pool workers from 7 to 3 did not change frames ≥34 in the load window. Confidence: medium.
- **The ~22 MB `__kit` install is small.** It sits in 1–4 of ~25 long load frames per harness run and in 5 of David's 84, adding about 10–25 ms to the frame it lands in. **Features-set plus tiles-publish in one frame is large.** That publish wave is in 31 of David's 84 long frames in the load window (37 %, 1.9 s of frame time) and in 3–14 per harness run.
- **What should run next.** For the load stretch, the next lane should be load-stretch work: waydecks and tree-cell time-slicing, then splitting the publish wave. Landmark reach (landmark-add) comes after, as the riding lever.

## What changed in the harness

These are in the commits on this branch. Unit tests are in `scripts/perf/freeRideHitches.test.ts`, 23 pass.

- **Pose.** `perf:free-ride-hitches` now starts at David's pose by default. `--legacy-pose` keeps the old pose; passing `--legacy-pose` together with `--real` is an error.
  - No gate uses this harness. `frame-counts` pins its own poses, so no CI-pinned ceiling moved and no gate was switched.
- **Dumps.** In-game hitch dumps are saved every poll to `<out>.dumps/`, so the decoder can union them.
- **Far-reach attribution.** Each arrival mark is placed by distance from the eye:
  - landmarks are placed by their catalogue anchor;
  - baked and far installs by cell key;
  - chunks by tile, coarse, near, extras or boats key.
- **Per-second samples.** The harness records resident models, GPU MB and triangles every second (`?glCounters=1`).
- **Thread timeline.** `--threads` records a CDP thread timeline: worker busy against main busy against steal, and the worker count.
- **Decoder.** Four new options:
  - `--causes`: a per-cause table with calls, ms, p50, p90, max and long-frame share;
  - `--range a-b`: a load-stretch or riding window, in seconds since page load;
  - `--frames`: every frame ≥34 ms with the marks and bytes that landed in it;
  - `--period P`: overrides the learned display period.
    - The harness's timer-paced pump sometimes teaches the recorder 10 ms. That invents a "pacing" class.
    - Every table below is decoded with `--period 8.3333`, which is David's 120 Hz.

## Runs and measurement hygiene

- **Rules for every run.**
  - Exclusive queue (`/tmp/canal-pw.sh`).
  - Each run waited for no `/tmp/canal-ride-hold`, no `check:canal` gate and a 1-minute load under 6.
  - Each ride is 2.6 min, at David's pose.
- **Acceptance.** A run was accepted when its steady steal p90 was 6 ms or less, with one retry above that. The quietest attempt was kept and flagged when both attempts failed.
- **Steal floor.** In this harness, steal p90 sits at about 4–5 ms even on a quiet machine. David's quiet ride-7 presses read 1.0–1.5 ms. Harness steal readings are therefore not comparable one-for-one with his.

| run | reach / switch | load at start (1/5/15 min) | steady steal median / p90 / max ms | pressure (steady) | status |
|---|---|---|---|---|---|
| r2000-a (attempt 1) | 2000 m | 4.71 21.1 21.3 | – / 4.0 / – | nominal | kept; decoded as `r2000-a.discard1` (it was the quietest of three attempts at 4.0 / 5.0 / 5.3, taken under the earlier 3 ms rule) |
| r2000-b | 2000 m | 4.49 5.57 8.92 | 0.1 / 4.1 / 73.5 | nominal 100 % | kept |
| r2000-c | 2000 m | 4.23 4.88 6.11 | 0.2 / 3.4 / 128.1 | unknown 26 %, nominal 67 %, fair 5 %, serious 1 %, critical 1 % | kept |
| r1000-a (attempt 2) | 1000 m | 3.53 7.19 11.06 | 0.1 / 2.2 / 141.8 | nominal 99 %, fair 1 % | kept; attempt 1 crashed at about 76 s (steal p90 9) |
| r1000-b | 1000 m | 4.52 4.99 6.82 | 0.1 / 4.5 / 54.7 | nominal 97 %, fair 2 %, serious 1 % | kept |
| r600-a | 600 m | 3.49 5.95 9.82 | 0.1 / 2.4 / 70.3 | nominal 100 % | kept |
| r600-b | 600 m | 3.92 4.87 6.44 | 0.1 / 3.0 / 59.8 | nominal 100 % | kept |
| w-def-a (attempt 2) | 7 workers, `--threads` | 5.83 5.62 8.02 | 0.2 / 5.5 / 48.2 | nominal 98 %, fair 2 % | kept; attempt 1 discarded (6.7) |
| w-def-b (attempt 1) | 7 workers, `--threads` | 3.47 5.28 6.10 | 0.3 / 7.1 / 51.9 | unknown 82 %, nominal 16 %, critical 2 % | **flagged noisy**; attempt 2 was 8.1 |
| w-one-a (attempt 1) | `?poolWorkers=1&groundWorkers=1` (3 workers), `--threads` | 3.33 4.98 7.39 | 0.3 / 6.2 / 31.4 | nominal 100 % | **flagged noisy**; attempt 2 was 7.4 |
| w-one-b (attempt 2) | 3 workers, `--threads` | 4.92 5.91 6.16 | 0.2 / 6.3 / 30.3 | nominal 100 % | **flagged noisy**; attempt 1 was 8.2 |
| g2000 / g1000 / g600 | reach with `?glCounters=1` | 5.85–4.57 | 0.2 / 3.9; 0.1 / 2.5; 0.1 / 2.5 | nominal | kept; used for GPU MB and triangles only (the counters add main-thread work) |

**Discards and other lost runs.**

- r2000-a attempts 2–3.
- r1000-a attempt 1, which crashed.
- w-def-a attempt 1.
- The second attempts of w-def-b and w-one-a, and the first attempt of w-one-b.
- One earlier queued r2000 run, killed during David's ride hold. Its numbers were thrown away.
- A first series that deadlocked on a self-matching `pgrep`. It produced no data.

**David's side** comes from his own dumps:

- ride 5 (`hitch-ranking-ride5-20261130.md`);
- ride 7 (load press 1 at 5–15 s, plus steady presses).

They are unioned with `--union --period 8.3333`.

## Ranking at his pose, harness against David (rides 5 + 7)

How to read the tables:

- Verdicts compare ms a minute: **reproduced** means within ±30 %. Otherwise the verdict is over, under (with the ratio) or MISSED.
- "long ms/min (share)" is mark time inside frames ≥25 ms, and its share of all long-frame time.
- Frame classes are long frames with no single dominant mark.
- In the load table both sides are timed in seconds after page load, 10–20 s. His dumps start at 10.8 and 12.2 s.

### Load stretch (10–20 s after page load: both sides riding; his dumps start at 10.8 and 12.2 s)

| | harness (0.5 min) | David (rides 5 + 7) (0.2 min) |
|---|---|---|
| frames ≥25 / ≥34 / ≥50 ms a minute | 635 / 118 / 16 | 505 / 205 / 68 |
| learned period | 8.33, 8.33, 8.33 ms | 8.33, 8.33 ms |
| long-frame ms a minute (pacing class excluded) | 15954 | 16981 |
| steal p90 (per run / load) | 9.4, 9.7, 12 ms | 46.1, 14.7 ms |
| pressure | unknown 30% nominal 50% serious 20%; nominal 100%; – | nominal 25% fair 21% serious 36% critical 18%; fair 1% critical 99% |

| cause | harness calls/min | ms/min | p50 / p90 / max | long ms/min (share) | David (rides 5 + 7) calls/min | ms/min | p50 / p90 / max | long ms/min (share) | verdict (ms/min) |
|---|---|---|---|---|---|---|---|---|---|
| ground-slice | 427 | 1603 | 2.9 / 6.8 / 14.7 | 515 (2.8 %) | 3005 | 7097 | 1.4 / 5.6 / 52.6 | 1875 (13.2 %) | under x0.23 |
| label-place | 1167 | 992 | 0.7 / 1.2 / 8.3 | 0 (0.0 %) | 1414 | 2648 | 1.2 / 3.3 / 17.6 | 0 (0.0 %) | under x0.37 |
| bases-baked | 596 | 1431 | 1.7 / 2 / 22.3 | 490 (2.6 %) | 718 | 2205 | 1.7 / 2.1 / 90.7 | 913 (4.5 %) | under x0.65 |
| tree-rebuild | 1737 | 1973 | 0.8 / 1.3 / 7 | 457 (2.5 %) | 1359 | 2106 | 0.8 / 1.7 / 73.5 | 1065 (8.2 %) | reproduced |
| chunk-stage | 161 | 581 | 3.9 / 5.9 / 7.1 | 312 (1.9 %) | 332 | 1364 | 4.1 / 6.1 / 11.6 | 611 (3.2 %) | under x0.43 |
| landmark-add | 1227 | 1202 | 0.6 / 1.8 / 12.3 | 600 (3.5 %) | 595 | 664 | 0.6 / 1 / 23.2 | 225 (1.2 %) | over x1.8 |
| landmark-parse | 990 | 875 | 0.8 / 1.4 / 4.2 | 380 (2.3 %) | 455 | 540 | 1 / 2.4 / 4.6 | 171 (1.0 %) | over x1.6 |
| shadow-redraw | 753 | 443 | 0.5 / 0.7 / 6.8 | 151 (0.9 %) | 1264 | 766 | 0.5 / 0.7 / 3.6 | 188 (1.0 %) | under x0.58 |
| baked-install | 75 | 279 | 3 / 6 / 21.3 | 185 (1.2 %) | 145 | 486 | 2.7 / 6.9 / 9.7 | 257 (1.3 %) | under x0.58 |
| features-set | 47 | 197 | 4.1 / 8.8 / 9.8 | 188 (1.2 %) | 105 | 431 | 6.3 / 8.6 / 10.9 | 338 (1.7 %) | under x0.46 |
| chunk-install | 100 | 128 | 0.9 / 3.1 / 5.3 | 45 (0.3 %) | 186 | 350 | 1.6 / 4.4 / 5.9 | 120 (0.6 %) | under x0.37 |
| tiles-publish | 71 | 165 | 1.6 / 5.9 / 7 | 156 (1.0 %) | 150 | 318 | 1.4 / 4.8 / 7.6 | 272 (1.4 %) | under x0.52 |
| landmark-level | 329 | 271 | 0.6 / 0.9 / 24.5 | 151 (1.0 %) | 0 | 0 | 0 / 0 / 0 | 0 (0.0 %) | harness only |
| ground-install | 120 | 91 | 0.5 / 2.1 / 4 | 14 (0.1 %) | 50 | 109 | 2.1 / 3.8 / 4.3 | 0 (0.0 %) | reproduced |
| detail-regroup | 20 | 65 | 3.6 / 5.2 / 5.9 | 37 (0.2 %) | 23 | 73 | 0.9 / 4.5 / 7.6 | 22 (0.1 %) | reproduced |
| far-install | 161 | 52 | 0.1 / 0.2 / 4.5 | 31 (0.3 %) | 0 | 0 | 0 / 0 / 0 | 0 (0.0 %) | harness only |
| bases-buildings | 0 | 0 | 0 / 0 / 0 | 0 (0.0 %) | 9 | 23 | 1.5 / 1.5 / 2.6 | 11 (0.1 %) | MISSED |
| bases-extras | 6 | 16 | 1.8 / 1.8 / 3.1 | 5 (0.0 %) | 9 | 5 | 0.4 / 0.4 / 0.6 | 0 (0.0 %) | over x2.9 |

| frame class (no single mark) | harness frames/min | ms/min | max | share | David (rides 5 + 7) frames/min | ms/min | max | share | verdict (ms/min) |
|---|---|---|---|---|---|---|---|---|---|
| class unknown | 302 | 7283 | 47 | 42.2 % | 109.1 | 3230 | 50 | 17.0 % | over x2.3 |
| late start (idle > half) | 180.4 | 4372 | 50 | 28.4 % | 4.5 | 265 | 58 | 2.2 % | over x16.5 |
| frame: game frame | 21.6 | 637 | 56 | 4.8 % | 95.5 | 2834 | 75 | 15.4 % | under x0.22 |
| class stacked | 43.1 | 1276 | 44 | 7.7 % | 50 | 1701 | 58 | 8.4 % | reproduced |
| class busy | 0 | 0 | 0 | 0.0 % | 45.5 | 1563 | 58 | 9.5 % | MISSED |
| frame: labels | 2 | 47 | 24 | 0.4 % | 22.7 | 720 | 50 | 3.9 % | under x0.07 |
| class gpu submit | 15.7 | 551 | 47 | 3.4 % | 0 | 0 | 0 | 0.0 % | harness only |
| frame: world sync | 5.9 | 136 | 26 | 0.8 % | 13.7 | 416 | 42 | 2.0 % | under x0.33 |
| class compile | 11.8 | 329 | 34 | 2.3 % | 4.6 | 152 | 33 | 0.7 % | over x2.2 |
| frame: beforeRender · trees | 0 | 0 | 0 | 0.0 % | 9.1 | 304 | 42 | 2.5 % | MISSED |
| class script | 2 | 107 | 55 | 0.9 % | 4.6 | 269 | 59 | 1.3 % | under x0.40 |
| frame: beforeRender · landmarks | 0 | 0 | 0 | 0.0 % | 4.6 | 114 | 25 | 0.6 % | MISSED |

### Riding (20 s after load onward)

| | harness (8.1 min) | David (rides 5 + 7) (2.5 min) |
|---|---|---|
| frames ≥25 / ≥34 / ≥50 ms a minute | 317 / 75 / 23 | 372 / 140 / 42 |
| learned period | 8.33, 8.33, 8.33 ms | 8.33, 8.33, 8.33 ms |
| long-frame ms a minute (pacing class excluded) | 8946 | 12393 |
| steal p90 (per run / load) | 4, 4.1, 3.4 ms | 10.6, 9.2, 3.6 ms |
| pressure | nominal 85% fair 10% serious 5%; nominal 100%; unknown 26% nominal 67% fair 5% serious 1% critical 1% | nominal 34% fair 34% serious 10% critical 22%; nominal 36% serious 14% critical 50%; nominal 65% fair 1% critical 34% |

| cause | harness calls/min | ms/min | p50 / p90 / max | long ms/min (share) | David (rides 5 + 7) calls/min | ms/min | p50 / p90 / max | long ms/min (share) | verdict (ms/min) |
|---|---|---|---|---|---|---|---|---|---|
| tree-rebuild | 1968 | 1820 | 0.8 / 1.1 / 167.9 | 272 (3.0 %) | 1484 | 1443 | 0.8 / 1.2 / 41.6 | 230 (1.9 %) | reproduced |
| label-place | 698 | 764 | 0.7 / 2.2 / 112.6 | 0 (0.0 %) | 1438 | 1743 | 0.9 / 1.9 / 58.6 | 0 (0.0 %) | under x0.44 |
| bases-baked | 241 | 528 | 2.2 / 2.7 / 7.3 | 194 (2.1 %) | 593 | 1433 | 2.3 / 3.1 / 11.1 | 516 (4.0 %) | under x0.37 |
| chunk-stage | 207 | 753 | 3.9 / 6 / 268.8 | 258 (2.8 %) | 235 | 960 | 4.1 / 6.6 / 13.2 | 498 (3.9 %) | reproduced |
| landmark-add | 304 | 420 | 0.8 / 3.1 / 15.3 | 233 (2.5 %) | 496 | 925 | 0.9 / 4.2 / 23.7 | 387 (2.9 %) | under x0.45 |
| ground-slice | 335 | 672 | 1.2 / 5 / 15 | 340 (3.7 %) | 351 | 870 | 1.5 / 6.1 / 17.6 | 534 (4.9 %) | reproduced |
| shadow-redraw | 154 | 95 | 0.5 / 0.7 / 32 | 33 (0.4 %) | 1209 | 851 | 0.6 / 1 / 3.7 | 210 (1.6 %) | under x0.11 |
| landmark-parse | 181 | 178 | 0.9 / 1.6 / 3.3 | 85 (0.9 %) | 359 | 391 | 0.9 / 1.9 / 4.3 | 151 (1.1 %) | under x0.46 |
| features-set | 83 | 372 | 3 / 9.1 / 72.2 | 335 (3.6 %) | 65 | 319 | 2.8 / 11.4 / 41.6 | 284 (2.3 %) | reproduced |
| tiles-publish | 146 | 314 | 1.3 / 4 / 42.2 | 261 (2.8 %) | 117 | 282 | 1.6 / 5.9 / 25.6 | 248 (2.0 %) | reproduced |
| chunk-install | 137 | 198 | 1.3 / 2.7 / 7 | 69 (0.8 %) | 102 | 238 | 1.9 / 4.4 / 10.2 | 114 (0.9 %) | reproduced |
| detail-regroup | 38 | 114 | 1.3 / 7.1 / 11.6 | 42 (0.5 %) | 35 | 123 | 1.6 / 9.5 / 12.5 | 53 (0.4 %) | reproduced |
| baked-install | 44 | 66 | 1.1 / 3.4 / 10.4 | 30 (0.3 %) | 44 | 108 | 1.9 / 4.8 / 15.9 | 61 (0.5 %) | under x0.61 |
| ground-install | 29 | 49 | 1.2 / 3.6 / 5.8 | 12 (0.1 %) | 21 | 41 | 1.6 / 4 / 5.3 | 11 (0.1 %) | reproduced |
| bases-extras | 8 | 29 | 4.1 / 4.2 / 4.3 | 6 (0.1 %) | 7 | 24 | 4.1 / 4.2 / 4.2 | 9 (0.1 %) | reproduced |
| bases-buildings | 6 | 12 | 1.6 / 4.4 / 7 | 1 (0.0 %) | 4 | 10 | 2.2 / 3.9 / 4.2 | 7 (0.1 %) | reproduced |
| landmark-level | 0 | 0 | 0.2 / 0.2 / 0.7 | 0 (0.0 %) | 0 | 0 | 0 / 0 / 0 | 0 (0.0 %) | both ~0 |

| frame class (no single mark) | harness frames/min | ms/min | max | share | David (rides 5 + 7) frames/min | ms/min | max | share | verdict (ms/min) |
|---|---|---|---|---|---|---|---|---|---|
| class unknown | 116.7 | 3040 | 78 | 32.9 % | 131.8 | 4078 | 146 | 32.3 % | reproduced |
| late start (idle > half) | 83.1 | 2591 | 528 | 28.1 % | 4.8 | 430 | 201 | 3.9 % | over x6.0 |
| frame: game frame | 29.6 | 898 | 330 | 9.7 % | 52 | 1755 | 308 | 13.9 % | under x0.51 |
| class stacked | 15.7 | 483 | 93 | 5.3 % | 35.1 | 1191 | 75 | 9.8 % | under x0.41 |
| class busy | 0.5 | 19 | 44 | 0.2 % | 37.9 | 1153 | 96 | 9.0 % | MISSED |
| frame: world sync | 17.6 | 561 | 169 | 6.0 % | 29 | 942 | 50 | 7.6 % | under x0.60 |
| frame: beforeRender · trees | 0.1 | 3 | 23 | 0.0 % | 3.6 | 252 | 258 | 2.3 % | MISSED |
| class gpu submit | 1 | 33 | 73 | 0.4 % | 2.5 | 168 | 159 | 1.6 % | under x0.20 |
| frame: labels | 0.8 | 39 | 149 | 0.4 % | 3.2 | 138 | 108 | 0.9 % | under x0.28 |
| class script | 1.5 | 97 | 91 | 1.0 % | 2 | 131 | 75 | 0.6 % | reproduced |
| class gc | 0 | 0 | 0 | 0.0 % | 1.6 | 53 | 41 | 0.3 % | MISSED |
| class step | 0.5 | 15 | 43 | 0.2 % | 0 | 0 | 0 | 0.0 % | harness only |
| class compile | 0.1 | 7 | 60 | 0.1 % | 0.4 | 13 | 33 | 0.1 % | under x0.55 |

### Whole ride

| | harness (9.1 min) | David (rides 5 + 7) (2.7 min) |
|---|---|---|
| frames ≥25 / ≥34 / ≥50 ms a minute | 323 / 75 / 21 | 383 / 146 / 44 |
| learned period | 8.33, 8.33, 8.33 ms | 8.33, 8.33, 8.33 ms |
| long-frame ms a minute (pacing class excluded) | 8994 | 12767 |
| steal p90 (per run / load) | 5.6, 5.6, 4.1 ms | 13.3, 9.2, 3.6 ms |
| pressure | unknown 7% nominal 79% fair 9% serious 5%; unknown 4% nominal 96% fair 1%; unknown 34% nominal 60% fair 5% serious 1% critical 1% | nominal 34% fair 34% serious 12% critical 22%; nominal 28% fair 0% serious 11% critical 61%; nominal 65% fair 1% critical 34% |

| cause | harness calls/min | ms/min | p50 / p90 / max | long ms/min (share) | David (rides 5 + 7) calls/min | ms/min | p50 / p90 / max | long ms/min (share) | verdict (ms/min) |
|---|---|---|---|---|---|---|---|---|---|
| label-place | 692 | 742 | 0.7 / 2.2 / 112.6 | 0 (0.0 %) | 1436 | 1817 | 0.9 / 2.1 / 58.6 | 0 (0.0 %) | under x0.41 |
| tree-rebuild | 1863 | 1752 | 0.8 / 1.1 / 167.9 | 269 (2.9 %) | 1502 | 1523 | 0.8 / 1.3 / 73.5 | 298 (2.5 %) | reproduced |
| bases-baked | 251 | 554 | 2.2 / 2.8 / 22.3 | 201 (2.2 %) | 603 | 1496 | 2.3 / 3 / 90.7 | 548 (4.1 %) | under x0.37 |
| ground-slice | 505 | 1141 | 1.3 / 6 / 58 | 333 (3.6 %) | 567 | 1377 | 1.5 / 6 / 52.6 | 643 (5.6 %) | reproduced |
| chunk-stage | 195 | 707 | 3.8 / 6 / 268.8 | 249 (2.7 %) | 243 | 993 | 4.1 / 6.5 / 13.2 | 508 (3.9 %) | reproduced |
| landmark-add | 346 | 447 | 0.7 / 2.8 / 15.3 | 243 (2.6 %) | 504 | 904 | 0.8 / 4.1 / 23.7 | 373 (2.8 %) | under x0.49 |
| shadow-redraw | 182 | 119 | 0.5 / 0.7 / 32 | 38 (0.4 %) | 1213 | 844 | 0.6 / 1 / 3.7 | 208 (1.6 %) | under x0.14 |
| landmark-parse | 224 | 220 | 0.9 / 1.6 / 8.1 | 100 (1.1 %) | 367 | 403 | 0.9 / 1.9 / 4.6 | 153 (1.1 %) | under x0.55 |
| features-set | 78 | 348 | 3 / 9.1 / 72.2 | 309 (3.3 %) | 69 | 328 | 3 / 11.3 / 41.6 | 289 (2.3 %) | reproduced |
| tiles-publish | 135 | 291 | 1.3 / 4 / 42.2 | 242 (2.6 %) | 120 | 285 | 1.5 / 5.9 / 25.6 | 250 (2.0 %) | reproduced |
| chunk-install | 133 | 187 | 1.2 / 2.7 / 7 | 65 (0.7 %) | 109 | 247 | 1.9 / 4.1 / 10.2 | 114 (0.9 %) | reproduced |
| baked-install | 46 | 83 | 1.2 / 4.1 / 21.3 | 37 (0.4 %) | 52 | 139 | 2.1 / 5.3 / 15.9 | 77 (0.6 %) | under x0.60 |
| detail-regroup | 35 | 106 | 1.3 / 7 / 11.6 | 40 (0.4 %) | 34 | 119 | 1.7 / 9.6 / 12.5 | 50 (0.4 %) | reproduced |
| ground-install | 36 | 53 | 1.2 / 3.4 / 5.8 | 12 (0.1 %) | 23 | 46 | 1.6 / 4.1 / 5.3 | 11 (0.1 %) | reproduced |
| bases-extras | 7 | 27 | 4.1 / 4.2 / 4.3 | 6 (0.1 %) | 7 | 23 | 3.6 / 4.2 / 4.2 | 8 (0.1 %) | reproduced |
| landmark-level | 23 | 19 | 0.6 / 1.1 / 24.5 | 9 (0.1 %) | 0 | 0 | 0 / 0 / 0 | 0 (0.0 %) | harness only |
| bases-buildings | 5 | 10 | 1.6 / 4.4 / 7 | 1 (0.0 %) | 4 | 11 | 2 / 3.9 / 4.2 | 7 (0.1 %) | reproduced |
| far-install | 9 | 3 | 0.1 / 0.2 / 4.5 | 2 (0.0 %) | 14 | 9 | 0.3 / 0.7 / 2.3 | 0 (0.0 %) | under x0.31 |
| ribbon-rebuild | 0 | 0 | 0.6 / 0.6 / 1 | 0 (0.0 %) | 0 | 0 | 0 / 0 / 0 | 0 (0.0 %) | both ~0 |

| frame class (no single mark) | harness frames/min | ms/min | max | share | David (rides 5 + 7) frames/min | ms/min | max | share | verdict (ms/min) |
|---|---|---|---|---|---|---|---|---|---|
| class unknown | 121.6 | 3135 | 78 | 33.8 % | 130 | 4009 | 146 | 31.1 % | reproduced |
| late start (idle > half) | 87.6 | 2648 | 528 | 28.5 % | 4.8 | 416 | 201 | 3.8 % | over x6.4 |
| frame: game frame | 27.9 | 848 | 330 | 9.1 % | 55.6 | 1842 | 308 | 14.0 % | under x0.46 |
| class stacked | 16.4 | 503 | 93 | 5.4 % | 36.3 | 1233 | 75 | 9.7 % | under x0.41 |
| class busy | 0.4 | 17 | 44 | 0.2 % | 38.5 | 1187 | 96 | 9.0 % | MISSED |
| frame: world sync | 16 | 509 | 169 | 5.4 % | 27.8 | 899 | 50 | 7.1 % | under x0.57 |
| frame: beforeRender · trees | 0.1 | 2 | 23 | 0.0 % | 4.1 | 257 | 258 | 2.3 % | MISSED |
| frame: labels | 0.9 | 40 | 149 | 0.4 % | 4.8 | 185 | 108 | 1.1 % | under x0.22 |
| class gpu submit | 1.8 | 61 | 73 | 0.7 % | 2.3 | 154 | 159 | 1.5 % | under x0.39 |
| class script | 1.4 | 93 | 91 | 1.0 % | 2.2 | 142 | 75 | 0.7 % | under x0.65 |
| class gc | 0 | 0 | 0 | 0.0 % | 1.5 | 49 | 41 | 0.3 % | MISSED |
| class compile | 1 | 31 | 60 | 0.3 % | 0.7 | 25 | 33 | 0.2 % | reproduced |
| class step | 0.4 | 13 | 43 | 0.1 % | 0 | 0 | 0 | 0.0 % | harness only |
| frame: beforeRender · landmarks | 0 | 0 | 0 | 0.0 % | 0.4 | 9 | 25 | 0.0 % | MISSED |


### Why each miss happens (likely)

- **`class busy` is MISSED** (David ≈1.2 s a minute riding, harness ≈0).
  - These are frames where a non-rAF main-thread task blocked the frame: input handlers, timers, extension or devtools work, and the OS on a pressured machine.
  - David was at fair, serious or critical pressure for half of ride 7. The harness sat at nominal on a mostly quiet 14-core machine, with no real input.
  - Likely reason: machine pressure plus real input, not game logic. The harness cannot produce it without throttling.
- **`frame: beforeRender · trees` is MISSED** (David 250 ms a minute, single frames up to 258 ms).
  - His tree beforeRender spikes come with sharp turns and speed changes that cross tree-cell borders on the camera side.
  - The harness route steers smoothly and its tree rebuilds happen as marked `tree-rebuild` arrivals instead. That one reproduces, at 1.8 against 1.4 s a minute.
  - Likely reason: route shape and turn rate, not the code path.
- **`class gc` is MISSED** (David 50 ms a minute). The harness profile is fresh each run; his tab had been open for several rides with a bigger heap.
- **shadow-redraw is under ×0.14 and label-place under ×0.41.**
  - Both scale with camera heading changes and with label churn.
  - David looks around and turns far more than the scripted ride. His label-place shows 1436 calls a minute against 692.
  - Likely reason: input realism. Neither cost lands in long frames for label-place, so it matters less than the ratio suggests.
- **bases-baked is under ×0.37 and baked-install under ×0.6.**
  - He covered new ground faster in places, with more baked cells a minute.
  - Likely reason: route length and speed. The harness rides one fixed path at a steady speed.
- **The load stretch is under-reproduced (ground-slice ×0.23, chunk-stage ×0.43, features-set ×0.46).**
  - In the harness, much of the ground slicing for the start area happens before 10 s, while the page settles before the ride starts. In his rides, the waydecks for his start pose run at 13–15 s, while he is already moving.
  - Likely reason: the harness's pre-ride settle shifts the load wave. The harness's main publish wave lands at 25–28 s, not 10–20 s.
- **`late start (idle > half)` is over ×6–16, and `class gpu submit` is harness only in load.**
  - Both are harness artefacts. The timer-paced 120 Hz pump starts frames late in the slot, and headless GPU present timing differs.
  - They should be read as harness noise, not causes.
- **landmark-add and landmark-parse are over ×1.6–1.8 in load but under ×0.5 riding.**
  - The harness at 2000 m loads the whole far landmark set in its first 30 s.
  - David's rides spread the far landmarks over the ride, because his first minute is slower.
  - Whole ride, the harness reads 447 against his 904 ms a minute for landmark-add.

## Load stretch against steady riding

| | harness load (10–20 s) | David load | harness riding (20 s on) | David riding |
|---|---|---|---|---|
| frames ≥25 / ≥34 / ≥50 a minute | 635 / 118 / 16 | 505 / 205 / 68 | 317 / 75 / 23 | 372 / 140 / 42 |
| long-frame ms a minute | 15954 | 16981 | 8946 | 12393 |
| steal p90 | 9.4–12 ms | 14.7–46.1 ms | 3.4–4.1 ms | 3.6–10.6 ms |
| pressure | mostly nominal, 20 % serious in one run | fair, serious and critical; ride 7 99 % critical | nominal 85–100 % | 22–50 % critical |
| top causes, long ms a minute | landmark-add 600, ground-slice 515, bases-baked 490, tree-rebuild 457, landmark-parse 380 | ground-slice 1875, tree-rebuild 1065, bases-baked 913, chunk-stage 611, features-set 338 | ground-slice 340, features-set 335, tree-rebuild 272, tiles-publish 261, chunk-stage 258 | ground-slice 534, bases-baked 516, chunk-stage 498, landmark-add 387, features-set 284 |
| unmarked frame classes, ms a minute | unknown 7283, late start 4372, stacked 1276 | unknown 3230, game frame 2834, stacked 1701, busy 1563 | unknown 3040, late start 2591, game frame 898 | unknown 4078, game frame 1755, stacked 1191, busy 1153 |

In David's load stretch, frames ≥34 run at 1.5× his riding rate (205 against 140). The extra comes almost entirely from three marked kinds:

| kind | his load, ms a minute | riding, ms a minute |
|---|---|---|
| ground-slice | 7097 | 870 |
| tree-rebuild | 2106 | 1443 |
| bases-baked | 2205 | 1433 |

On top of that, his load has unmarked "game frame" time, and critical pressure.

## Load-window steal: how much is our worker threads?

Thread timelines come from CDP top-level tasks per thread, in 1 s bins, matched against the recorder's per-second steal max:

| run | workers made | window | worker busy ms/s p50 / p90 | main busy ms/s p50 | r(worker busy, steal) | r(main busy, steal) | steal p90 (decoder, ms) | frames ≥34 a minute |
|---|---|---|---|---|---|---|---|---|
| w-def-a | 7 | load 0–20 s | 287 / 601 | 767 | 0.14 | 0.58 | 23.5 | 147 |
| w-def-b (noisy) | 7 | load | 745 / 1595 | 733 | 0.12 | 0.58 | 17.3 | 88 |
| w-one-a (noisy) | 3 | load | 142 / 286 | 576 | 0.12 | 0.54 | 6.2 | 124 |
| w-one-b (noisy) | 3 | load | 151 / 521 | 742 | −0.07 | 0.46 | 7.9 | 106 |
| w-def-a | 7 | riding | 364 / 1008 | 588 | 0.04 | 0.27 | 5.5 | 74 |
| w-def-b | 7 | riding | 352 / 1112 | 546 | 0.28 | 0.41 | 7.1 | 77 |
| w-one-a | 3 | riding | 291 / 1041 | 635 | 0.09 | 0.26 | 6.2 | 71 |
| w-one-b | 3 | riding | 273 / 958 | 575 | −0.01 | 0.29 | 6.3 | 64 |

What the table shows:

- **The workers never saturate the machine.** On 14 cores, worker busy time reached 1.5 cores in only 2 seconds of all four load windows. In the seconds where the workers were below half a core, the steal p90 was still 23–54 ms.
- **Steal follows the main thread.** It tracks main-thread busy time (r 0.46–0.58 in load), not worker busy time (r ≤ 0.14).
  - The recorder's "steal" counts any non-rAF main-thread task.
  - So most load "steal" is our own main-thread work outside the frame callback: worker `onmessage` handlers, fetch and parse callbacks, and the publish wave. It is not CPU contention from worker threads.
- **The 7 → 3 workers A/B is inconclusive.**
  - Decoder steal p90 in the load window fell from 17–24 ms to 6–8 ms.
  - But per-second max steal did not fall (p90 35–123 against 53–55), and frames ≥34 in load did not move (88–147 against 106–124).
- **Estimate.** Worker threads, as CPU contention, account for at most about a third of load-window steal, and probably less. The rest is main-thread tasks we schedule outside rAF.
- **Confidence: medium-low.** There are two runs a side, three of the four are flagged noisy, and the windows are 10 s each.
- **Next measurement.** Mark worker-message handlers on main so steal can be named instead of inferred.

## What the big installs cost in load frames

These are frames ≥34 ms in the 0–30 s window, with what landed in them (`decode-hitch-dump --union --frames --range 0-30 --period 8.3333`).

| | David (rides 5 + 7) | r2000-a | r2000-b | r2000-c |
|---|---|---|---|---|
| frames ≥34 in window | 84 (4.7 s) | 26 | 16 | 35 |
| with `__kit` (~22–25 MB chunk) | 5 (202 ms of frame time) | 1 | 0 | 4 |
| with features-set **and** tiles-publish in the same frame | **31 (1.9 s)** | 11 | 3 | 14 |
| with baked-install | 6 | 3 | 2 | 7 |
| with ground-slice | 13 | 0 | 3 | 2 |

- **The `__kit` install** costs 4–6 ms of `chunk-stage` plus 4–5 ms of `chunk-install` (25 MB) per landing.
  - In the harness, two of these landed in frames of 35 and 41.6 ms.
  - In David's ride 7 at 15.3 s, two stages (11.6 + 6.4 ms), an install (4.3 ms, 11 MB) and a tiles-publish (3.1 ms) landed together in a 40.8 ms frame.
  - It turns one or two frames a load into ≥34 ms frames. That is worth fixing (stage it over idle frames), but it is small.
- **The publish wave** is features-set at 10–26 ms plus tiles-publish at 3–9 ms in one frame.
  - Harness examples: 69.8 ms (26 + 9), 59.9 ms (21.5 + 5.8), 87 ms (16.4 + 4.9).
  - David's examples: 66.6 ms (11.7 + 9.4) and 58.9 ms (10.7 + 6.8).
  - It is the largest single named load-frame cost after ground-slice: 37 % of his long load frames contain it.
  - Over the whole ride it is 613 ms a minute in David's rides and 639 in the harness, 539 and 551 of that inside long frames.
- **baked-install** landed as 9.7 ms (9.5 MB) in a 58.2 ms frame and 7 ms (21 MB) in a 34.3 ms frame for David, and as 21.3 ms (15.6 MB) in a 70.5 ms frame in the harness.
- **landmark-level** for the stadhuis landed as 24.5 ms in a 59.1 ms frame. That was harness only.

## Far-reach cost of buildings at his pose

Riding from 20 s on, every value is per minute. `?landmarkReach` covers both landmarks and street chunks; baked cells are not affected.

| reach | runs | frames ≥25 / ≥34 / ≥50 / ≥100 | long-frame ms | steal p90 | landmark add + parse ms | arrival ms placed beyond 500 m | GLB MB | landmark requests | resident models p50 / max | GPU MB p50 / max | triangles a frame p50 | landmark draws a frame |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2000 m (default) | 3 | 316 / 75.1 / 22.6 / 3.2 | 8946 | 3.4–4.1 | 598 (318 inside long frames) | 790 | 32.7 | 514 | 387–391 / 503–591 | 942 / 1057 | 2.89 M | 53.5 (492 k triangles) |
| 1000 m | 2 | 248 / 56.6 / 19.6 / 3.2 | 6989 | 2.2–4.5 | 228 (81) | 342 | 12.3 | 205 | 397 / 405 | 885 / 986 | 2.71 M | 24.7 (240 k) |
| 600 m | 2 | 222 / 51.7 / 17.2 / 3.3 | 6243 | 2.4–3.0 | 134 (45) | 219 | 6.7 | 114 | 290 / 338 | 819 / 950 | 2.55 M | below the top six owners |

At 2000 m, arrivals split by distance from the eye like this (calls a minute / ms a minute / GLB kB a minute):

| band | landmark-add | landmark-parse | chunk-stage | baked-install | all placed ms | GLB kB |
|---|---|---|---|---|---|---|
| 0–500 m | 4.6 / 3.6 | 3.0 / 3.3 | 112.5 / 285 | 0 / 0 | 405 | 258 |
| 500–1000 m | 29 / 20 | 25 / 26 | 0 / 0 | 0.6 / 1.4 | 49 | 3992 |
| 1000–1500 m | 81 / 65 | 56 / 53 | 0 / 0 | 9.5 / 22 | 150 | 8374 |
| ≥1500 m | **248 / 380** | **149 / 144** | 0.2 / 0.4 | 36 / 56 | **591** | **20046** |
| unplaced (`__kit`, coarse) | – | – | 91 / 458 | – | 540 | – |

What the reach runs show:

- **Beyond 1 km**, buildings cost about 740 ms a minute of main thread and 28 MB a minute of GLB at the default reach. Beyond 1.5 km alone it is about 590 ms and 20 MB a minute.
- **Cutting to 1000 m**
  - removes 18 frames ≥34 a minute (−25 %) and 2.0 s of long-frame ms a minute;
  - saves 57 MB of GPU memory and 170 k triangles a frame;
  - cuts peak resident models from about 590 to 405.
- **Going on to 600 m** buys only 5 more frames ≥34 a minute. GPU memory falls another 66 MB, mostly in landmarks.
- **Baked installs beyond 1 km stay** (about 70 ms a minute) at every reach. `landmarkReach` does not govern them.
- **Unchanged:** no default was changed. The visual cost of a 1000 m skyline still needs David's eye.

## Next harness gaps

1. **No machine-pressure mode.** David rides at fair to critical pressure for 30–60 % of a ride, and the `busy` and `gc` classes come from that. The harness needs a CPU-throttle or pressure-injection mode before those can be ranked.
2. **Steal floor of 4–5 ms against his 1.0–1.5 ms on quiet presses.** The headless pump and the CDP session add non-rAF main-thread tasks. Harness steal readings are not directly comparable with his.
3. **Timer-paced pump.**
   - It teaches the recorder a 10 ms period in some runs.
   - It inflates `late start` by ×6–16 and makes `class gpu submit` look like a load cause.
   - It needs `--period 8.3333` every time. Better: drive frames from a real 120 Hz display, or record the intended period in the dump.
4. **Route realism.** Need a route with turns, look-arounds and speed changes. That is what drives shadow-redraw (×0.14), label-place (×0.41) and the `beforeRender · trees` spikes it misses.
5. **Load timing.** The harness's pre-ride settle shifts the load wave from 10–20 s to 25–28 s. Need a "ride starts at first paint" mode so the load stretch overlaps riding as it does for David.
6. **Unmarked frame time.** `class unknown` (31–34 %) and `frame: game frame` (9–14 %) are the largest buckets on both sides. They need sub-step marks inside the game frame and on worker-message handlers on main.
7. **Robustness.** r1000-a attempt 1 crashed the page at about 76 s. Not reproduced since. The harness should save the last dump and exit cleanly when the page crashes.
8. **Thread A/B.** `--threads` is exclusive with `--trace`, and the workers A/B needs 4 or more quiet runs a side to settle the worker-steal question.

## Next fix lanes, ranked (ms a minute at his pose)

1. **Load-stretch main-thread work.**
   - What it covers: time-slice `ground-slice` waydecks (chains up to 53 ms, survey 22 ms), `tree-rebuild cells` (up to 74 ms) and `bases-baked` (up to 91 ms).
   - Size in David's load stretch: 11.4 s a minute, 3.9 s a minute inside long frames.
   - Size over his whole ride: 4.4 s a minute, 1.5 s a minute inside long frames.
   - Gate: his load frames ≥34 should go from 205 a minute toward his riding rate of 140.
   - This lane comes before landmark-add.
2. **Far landmark reach.** Make landmarks beyond about 1 km cheap or deferred: a 1000 m desktop reach, far impostors, or adds spread across frames.
   - Main-thread saving at the default: about 370 ms a minute, 237 ms of it inside long frames.
   - Measured effect of 1000 m: −18 frames ≥34 a minute, −2.0 s of long ms a minute, −21 MB a minute of GLB, −57 MB of GPU memory.
   - Needs a visual sign-off on the skyline.
3. **Split the publish wave.**
   - features-set plus tiles-publish together: 613–639 ms a minute, about 545 inside long frames.
   - Present in 37 % of his long load frames.
   - Time-slice features-set, or publish the tiles on the frame after.
   - Smaller follow-ons:
     - stage the `__kit` chunk on idle frames: chunk-stage unplaced is 458 ms a minute, and it caused 1–5 long frames a load;
     - add sub-step marks to the game frame (instrumentation, which unblocks the 31–34 % unknown bucket).
