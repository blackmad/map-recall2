# Hitch ranking, David's third recorded ride (2026-11-30, late morning)

David, in his words: "recorded some hitches".

## What the dumps are

- **Nine H presses.** Feedback notes:
  - 54a4349d, a57cb362, 90ed0bf2;
  - e9e16828, 3b69ec2e, 071b7d91;
  - 0ea65696, 0012f27d, 7e09de38.
- **Pulled with** `pull --status open --limit 400`; atLimit is false.
- **Build:** all nine are on **50c7a04329**. That build has the per-tile building publish and the inline label occlusion.
- **One page load**, at 11:04:57Z. The press windows run 16–31, 36–46, 50–63, 89–99 and 112–130 s after it.
  - **No press is past 3 minutes**, so steady riding is still not covered.
- **Machine load: unknown.** Production dumps have no machine-load field.
- **This ride was almost all from the air.** 0.96 of the 1.01 judged minutes carry the aerial flag (flag 64); only about 3 s are street level. So it does not test the street-level fixes from ride 2, and it is not like-for-like with ride 2.

## Against ride 2

| | Ride 2 (street, 42c010b) | Ride 3 (aerial, 50c7a04329) |
|---|---|---|
| frames ≥ 33 ms per minute | 158 | 95 |
| long-frame s per minute | 8.0 | 4.8 |
| building publish share (features-set + detail-regroup + tiles-publish) | 16.5 % | 1.0 % |
| label-place share / its maximum | 7.8 % / 13.8 ms | 1.4 % / 55 ms (one frame) |

Ride 3 is calmer, but it is a different mode. From the air, the building publish and label placement are small: labels run about 48 times a minute from the air, against about 790 times at street level. Their small shares here are **not** evidence for the street-level fixes. That needs a street ride.

## Ranked causes from the air (shares of long-frame time)

1. **Trees: 16.3 % marked, about 28 % with unmarked work.**
   - Marked: `tree-rebuild`. Rebuilds with reason `tile`, `tile+view` and `ground+tile` take 48–88 ms each (p50 3.0 ms, p90 5.7 ms).
   - Unmarked: `inventory-trees.bundle.js` timer/idle callbacks take 746 ms across 15 of the frames over 50 ms.
   - The trees-by-cell change covers street level only. From the air, trees still rebuild whole and the idle work overruns its slice.
2. **Ground slices: 13.6 %.**
   - `ground-slice` runs about 790 times a minute: p50 2.3 ms, p90 7.0 ms, and one 118 ms slice (a 125 ms frame).
3. **Smaller causes:**
   - an anonymous user callback: 328 ms in frames over 50 ms;
   - two GC pauses (125 ms and 25 ms);
   - one shader compile (100 ms);
   - landmark-add: 1.6 %;
   - main-thread idle inside long frames, from the GPU or another process: about 12 %.

## Lanes (one cause each)

Each lane must prove its change on `perf:free-ride-hitches` with an aerial ride and an off switch, or revert it.

- **`lane/hitch-aerial-trees-20261130`** (port 4484): bound aerial tree work per frame, and mark the idle callback.
- **`lane/hitch-aerial-ground-20261130`** (port 4485): enforce the ground-slice deadline from the air.

## For the next ride

Ride at street level as well as from the air, and press H at least 3 minutes after a page load. The street presses are the ones that will show whether the ride-2 publish and label fixes landed on his machine.

## David's three reports from this ride (2026-11-30, via the planner)

He also wrote "the bike feels slower", "all the trees sometimes disappear at once" and "roads take a while to pop in and I see water first". No feedback notes are newer than these dumps, so the reports are about this ride.

### 1. Bike slower: not in the simulation, measured from his own dumps

Measured on his machine, from each dump's rider position and speed fields:

- **Top speed:** `v` is 88.2 on all three rides.
- **Ground covered per wall-clock second while moving, by dump:**
  - ride 1 (5335bac): 32–88;
  - ride 2 (42c010b): 58–84;
  - ride 3 (50c7a04329): 66–101, and 79–91 at cruise.
- **Time lost to the 50 ms dt clamp:** ride 1 up to 24 %; ride 2 up to 7 %; ride 3 up to 7.5 %, and ≤ 3 % at cruise.

The bike now covers ground at least as fast as before.

What differs is the eye:

- **The camera was high.** Ride 3 is 64–100 % aerial (the eye ≥ 60 m and the reach ≥ 1.5 km; `aerialView.ts`). Rides 1 and 2 were 0 % aerial. The same speed reads slower from a high eye.
- **First person since 11-29 (8018577cb2).** The first-person field of view is 65° instead of 72°. A narrower lens also reads slower. The off switch is `?fpsFov=72`, which David can compare.
- **Trees.** Fewer roadside trees (the instance count fell about 55 % at street level) is a third, unmeasured motion cue.

No speed constant, physics or walk-state change is implicated. The walk cap only applies on foot-only bridges, and the walk state would show in `v`, which it does not.

### 2. Trees vanish at once: sent to lane hitch-aerial-trees, ahead of its hitch work

- **Hypothesis:** at street level, trees are drawn by `treeCells.ts` (since 11-30). From the air they use the `'air'` incremental assembly. Crossing the aerial threshold swaps the whole set between the two paths.
- **Evidence:** one window of the ride sits on the threshold (64 % aerial).
- **What the lane does:** reproduce it, name the trigger, and either fix it or turn the `treesTiles` default off.

### 3. Roads late, water first: sent to lane hitch-aerial-ground, ahead of its hitch work

- **What the lane measures:** the time from a ground cell entering view to its roads being drawn, on 50c7a04329 against 0bf3db16fa, the build before last night.
- **Idle-budget competition:** the lane checks whether trees or the building publish now compete with ground installs for the idle budget.
- **Why this fits:** from the air, ground slices are 14 % of long-frame time.
