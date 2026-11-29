# Fable checkpoint 3: answer (ranked causes from David's first recorder dumps), 2026-11-29

Source: `artifacts/perf/david-ride-20261129/01–12.json`, build 5335bac300, `/ride?ride=free`, Chrome, dpr 2, 120 Hz, cap 60.
Method: each note through `decodeDump` + `evidenceOf`; rAF rows unioned by stamp, marks by (stamp, kind, ms), LoAF by
start; `classifyHitches` once per merged window. "Per minute" always means per minute of **unique recorded time**.

## What the dumps are (read this first)

- **Two page loads, not one ride.** Wall time minus the last stamp gives two time origins: dumps 01–04 are a load at about
  21:32:33Z, dumps 05–12 a reload at about 21:39:40Z. Their stamps overlap, so the union must be keyed on the page load.
- **89.4 s unique** (117.6 s summed). Load 1: 7.0–35.5 s after its page load. Load 2: six windows between 3.5 and 84.4 s.
  **Every recorded second is within 85 s of a page load**: no steady-state minute, and 24 of the 89 s are stationary or
  under the loading cover. The windows are the 10 s before a key press: rates for bad moments, not ride averages.

## 1. The de-duplicated table

**≥ 25 ms 416/min · ≥ 34 ms 259/min · ≥ 50 ms 153/min · ≥ 100 ms 26.8/min** (counts 620 / 386 / 228 / 40), longest 341.7 ms;
19.5 s of every minute is inside a long frame. Cadence breaks 524/min. 82 % of drawn frames overrun their 8.3 ms slot
(callback median 8.2 ms on load 2, 12.2 ms on load 1). Load 1: 323/min ≥ 34, 51/min ≥ 100. Load 2: 229 and 16. The
overlapped sums in the question were about 35 % high (39 s against 29 s).

| class | ms/min | long frames/min | ≥ 34/min | ≥ 100/min |
|---|---|---|---|---|
| arrival | 8,571 | 163.1 | 123.5 | 11.4 |
| unknown | 2,533 | 69.8 | 22.1 | 2.7 |
| frame | 2,318 | 68.5 | 32.9 | 0.7 |
| busy | 1,907 | 51.7 | 29.5 | 0.7 |
| script | 1,810 | 22.1 | 22.1 | 4.7 |
| stacked | 1,636 | 28.9 | 20.1 | 4.7 |
| gc (proxy) | 341 | 6.0 | 4.7 | 0.7 |
| step + compile | 205 | 4.0 | 2.6 | 0.7 |
| gpu submit + present | 151 | 2.0 | 1.3 | 0.7 |

Arrival kinds. "Won" = long frames classed `arrival <kind>`. "Inside" = the kind's ms within any long frame; "in" = long
frames holding at least 1 ms of it (a frame counts under every kind in it).

| kind | won ms/min | won frames/min | inside ms/min | in frames/min | in ≥ 34/min | in ≥ 100/min | marks: n/min, median, max ms |
|---|---|---|---|---|---|---|---|
| tree-rebuild | 6,720 | 110.7 | 4,417 | 137.6 | 122.8 | 20.1 | 154, 29.6, 122 |
| features-set | 777 | 16.1 | 1,222 | 98.7 | 87.2 | 16.8 | 84, 13.6, 61 |
| bases-baked | 73 | 1.3 | 618 | 210.1 | 120.8 | 14.8 | 578, 2.3, 67 |
| chunk-stage | 268 | 10.1 | 493 | 94.6 | 56.4 | 6.7 | 193, 4.1, 38 |
| ground-slice | 321 | 11.4 | 290 | 32.2 | 16.1 | 0.7 | 509, 3.4, 64 |
| detail-regroup | 237 | 6.7 | 214 | 19.5 | 14.1 | 2.7 | 37, 8.6, 21 |
| landmark add + parse | 157 | 6.1 | 297 | 48–58 | 26–27 | 5–6 | 818, 0.6–0.9, 26 |

- Parts of all long-frame ms, per minute: arrival 8.1 s, our frame CPU outside arrivals and submit 5.2 s, unnamed entry
  lag 5.0 s, submit 1.5 s, idle wait 1.4 s (lag and off-frame arrivals overlap a little).
- Arrival work on the main thread over everything (`arrMs`): 13.8 s a minute, 23 % of wall time: tree-rebuild 4.8 s,
  ground-slice 2.3, bases-baked 1.5, features-set 1.25, landmark add + parse 1.0. Label placement (frame work, not an
  arrival) is another 2.4 s/min inside the frame: 29 calls a minute over 8 ms, max 57 ms.
- A tree rebuild is in at least one of the three worst frames before all 12 key presses.

## 2. What script, busy, unknown, gc and gpu are

- **script (1.8 s/min):** 54 % of its ms name the anonymous timer in the inventory-trees bundle: the tree rebuild, whose
  mark was under 30 % of a long interval. 17 % name `o` in the building-tiles bundle: the streamer's flush, holding
  `deliverFeatures` (features-set plus the unmarked `setFootprints` and `extras.setBuildingFeatures`). The longest
  building-tiles frame (187.5 ms, load 1 at 34.5 s) held a 37 ms tree rebuild, an 11 ms features-set, 35 ms of submit
  and 39 ms of other frame work, 1.3 s after a notch step.
- **The rest of `script` carries landmark names and cannot be trusted.** A LoAF label is always "function file.js", yet
  26–35 % of LoAF script ms here have a label with no file (`this-is-holland`, `player-transit-3d` as a frame callback).
  `labelOf` (hitchRecorder.ts:322) recycles 256 slots as a ring while older LoAF rows still point at them. Read those as
  "tree timer, features flush or our own frame callback". Correctly labelled GLTF promise work is 27 ms/min.
- **busy (1.9 s/min):** entry lag with nobody named (1.46 s/min unnamed): off-frame tasks outside a mark (worker-message
  deserialising has none), possibly GC. Not separable here. **gc:** the canary fires once a second throughout, so the
  proxy is only "unnamed lag ≥ 40 %"; no evidence either way.
- **unknown (2.5 s/min):** 71 of its 104 frames are one-slot slips (25 ms holds) where nothing reaches 30–40 %: a callback
  of about 8 ms, a 2–3 ms slice and a little lag. That is the cp1 §3 slot-overrun model, now observed. The rest is idle
  wait: the two longest frames of load 2 (341.7 and 158.3 ms, each just before a key press) had 7–12 ms of script and a
  free main thread, and each follows 18–53 MiB of declared chunk and baked uploads in the previous 500 ms (single chunk
  installs of 18–25 MiB). The one long `gpu submit` frame (166.6 ms in one render call) follows 44.6 MiB.
- **gpu:** submit median 1.7–2.4 ms at every pixel ratio, gpu classes 0.8 % of long-frame ms: no GPU-bound frames seen
  apart from the upload stalls. The dump cannot see the GPU process or other programs.

## 3. Fix lanes, ranked by expected felt benefit on this ride

1. **Trees** (lane B's tree part; the trigger is not the ground install). 154 full rebuilds a minute, median 30 ms, p90 54,
   max 122: 4.4 s/min inside long frames, in 47 % of frames ≥ 34 ms and 75 % of frames ≥ 100 ms.
2. **Features delivery, base slices in the drawn frame, one byte cap** (a narrow slice of lane A). features-set is in
   87/min of the ≥ 34 frames, base slices in 121/min; the three longest frames of load 2 are upload stalls.
3. **The governor excuse.** Removes no hitch; keeps the image sharp and detail on (§4). Cheapest, so first to ship.
4. **Pacing and in-frame cost** (lane C plus labels): 157 one-slot slips and 524 cadence breaks a minute. Measurable only
   after 1 and 2. First item: label placement under a deadline.
5. **The rest of lane A** (parse in a worker, the full scheduler): landmark parse + add is 0.3 s/min inside long frames.
   The plan expected it near the top; this ride does not support starting there.
6. **One-offs (E):** about 1 %. 7. **GC (D):** unranked, at most 2 % by a weak proxy.

**Top 1, trees. The rebuilds follow camera motion:** 0.1 a second while stationary (ground cells were installing then,
3–4 a second, with no rebuild), 2.6 a second riding straight, 3.8 a second turning. Gaps between rebuilds have a median of
152–204 ms (the coalescer's 120 ms floor plus a frame); on load 2 only 28 % follow a ground mark within 700 ms.
`update()` runs on every `moveend` (every riding frame) and asks for a rebuild when `camera.bounds()` plus 24 m leaves
the box last built (`ViewResidency(.25, 60)`) or a tile leaves the 12 nearest of that box. At the chase pitch the box
reaches the horizon, so a small heading change moves it far. **Inferred from the correlation; the mark records no trigger.**
- **Why `?treesIncremental=all` is not the street default** (treeInstances.ts:258–269, 2026-11-08): one legacy street
  rebuild measured 14 ms against 157 ms for a first compile of twelve tiles. That compared one rebuild with one compile
  and never counted rebuilds. Here a legacy rebuild is 26–44 ms median, 154 times a minute; a compile is once per tile.
- **Change, in order:** (a) `RebuildCoalescer.request(reason)`, the reason (`view`, `tile`, `tile-drop`, `ground`, `thin`)
  as the mark's id: half an hour, and one localhost ride confirms or refutes the paragraph above. (b) At street level
  build for a box around the rider snapped to a coarse grid (about 128 m, one cell of hysteresis) and pick the wanted
  tiles from it, not from `camera.bounds()`: one rebuild per grid crossing, none for a turn. The layer already draws
  through a per-frame cull (`this.culls`); the air keeps today's box. (c) `TREES_INCREMENTAL_DESKTOP_DEFAULT = 'all'`,
  each tile compiled when it arrives (one per idle slice), not inside a rebuild; the street-level assemble time has
  never been measured, so measure before flipping. (d) Later, a lift-only update in place for ground revisions.
- **Files:** `public/canal-drive/js/inventory-trees-source.js` (`update`, `rebuild`; bundle with the integrator),
  `src/canalRecall/viewResidency.ts`, `rendererShared/rebuildCoalescer.ts`, `rendererShared/treeInstances.ts`.

**Top 2, features and the drawn frame.** Files: `engine/ownWorldView.ts`, `threeBuildingsBrowser.ts`,
`buildingTilesBrowser.ts`, `engine/arrivalPace.ts`, `engine/frameHost.ts`.
- `deliverFeatures` (`ownWorldView.ts:780`) runs on every streamer flush: 84 a minute, in bursts of 4–12 a second; on
  load 2, 73 of 96 land within 50 ms of a tree rebuild. Deliver the latest set at most every 500 ms at street level,
  never in a frame that ran a tree rebuild (`?arrivalPace=features` does the first half from the air). Mark it whole.
- `setFeaturesNow` (`threeBuildingsBrowser.ts:1016`) walks every resident feature (about 36,000) per call: 13.6 ms median,
  61 max. Regroup only the tiles that changed (`changedBoxes` is already computed).
- `refreshShellBases` (`ownWorldView.ts:983`): 578 slices a minute at 2.3 ms inside drawn frames whose callback already
  fills the slot. Take its deadline from the slot's remainder and run it in the cap-skipped rAF (cp1 §3, step 1).
- Single chunk installs declare 18–25 MiB in one frame. Which chunk is not established (`__kit` is 40 % of chunk-stage
  ms). Find it, then cap bytes per frame for one job (cp1 §3) or split it.

## 4. The governor on this ride

- Load 2: notch 0 to at least 24.4 s, notch 1 at about 25.4, notch 2 at 26.7, notch 4 by 39.0 (in the unrecorded
  35.3–39.0 s), pixel ratio 1.5 at 40.8, 1.13 at 44.9, 1.0 at 48.9. Load 1: notch 1 at 30.8, notch 2 at 32.9, 1.5 at 35.0.
- **The descent bought nothing.** Callback median 8.2 ms at notch 0 / ratio 2 and 7.9 ms at notch 4 / ratio 1; submit
  median 1.7 and 2.4 ms. Frames ≥ 34 ms per window of about 10 s: 32 and 26 before (14–35 s), 80 and 53 after (39–61 s).
- **Simulation** (2 s windows of render-to-render intervals, missed over 25 ms, slow over 5 %): of 31 full windows 26 are
  slow as shipped, 14 after excusing arrival marks, 10 with entry lag too, 9 with phase excess. Misses 443 → 206 → 107 → 82.
  Load 2 at 14.4–22.4 s: missed 10, 4, 6, 5 of about 112 become 3, 0, 1, 0. Before notch 3–4 (25.4–33.4 s): 7, 7, 13, 0
  become 0, 0, 0, 0. Before ratio 1.5 (39–41 s): 10 becomes 0. Ratio 1.5 to 1.0 (41–49 s): 16, 18, 17, 17 become
  7, 10, 13, 15, and 3, 4, 8, 8 with lag: the last two stay slow (they hold the 52.6 MiB upload stall; cp1's quiet
  period after ≥ 4 MiB would cover part, not simulated). Load 1 (19–35 s): 5 of 8 windows stay slow after every excuse;
  its main thread was overloaded on its own account (callback median 12–18 ms, lag median 5–11 ms).
- **Answer: yes for every step observed down to ratio 1.5 on load 2; only partly for the last two ratio steps and for
  load 1. Ship the excuse first:** about half a day, one file (`engine/detailGovernor.ts`, `drawnFrame(interval,
  excusedMs)` fed from the recorder's `arrMs` and lag), behind `?governorExcuse=0`, the whole cp1 §4 rule including the
  no-verdict window and the upload quiet period. It is a sharpness fix: David will still feel every hitch, so do not
  report it as smoothness. The simulation is approximate (my windows are not the governor's; its settle is unknown).

## 5. Before and after for a one-day lane (trees)

No headed gate exists yet (TODO, P-A: "Then: the headed gate"), so use `npm run perf:free-ride-hitches`.
- `--route pijp-kinker --speed max --dpr 2 --hz 120 --calls --raw` in the exclusive timing slot, the scratch build through
  `BUNDLES_DIR`, three pairs alternating before and after, load average saved with each run. The route turns at top
  speed, which is what triggers the rebuilds, so its settled start is acceptable for this lane. It would not be for a
  lane about the first 60 s after a load, which is all David's dumps cover.
- **Primary (mechanical, robust to load):** tree-rebuild marks per minute and their ms per minute (154 and 4.8 s on
  David's ride). Accept at a 90 % drop in both against the harness's own baseline.
- **Felt:** long frames ≥ 34 and ≥ 100 ms a minute holding ≥ 1 ms of tree-rebuild (123 and 20 on his ride) to near 0;
  total ≥ 34 and ≥ 100 not higher in any pair. I expect total ≥ 34 to fall 30–45 %; that is a guess, not a gate.
- **Guards:** the `treesIncremental=all` parity checks; tree count and frames at three turn poses (no bare edge after a
  turn); `beforeRender · trees` per frame (0.3 ms today) and instance count, since the built box grows.
- **Then David rides again**, pressing H the same way; decode with a `--union` mode added to `decode-hitch-dump.ts`.

## Where the evidence is thin

- 89 s, two loads, all within 85 s of a page load, chosen by key press. Route, machine load and other programs unknown.
- The tree trigger is inferred from motion, not recorded. Speed and eye-travel units were not checked.
- Upload sizes are the bytes the marks declare. LoAF labels are partly stale. The canary cannot tell a GC. No
  worker-message marks; GLTFLoader's parse is outside landmark-parse; marks under 0.5 ms are not stored as events.
- For the next dump: page-load wall time in the header, the trigger in the tree mark, the delivery marked whole, and a
  separate non-recycled label table for LoAF and participant names.
