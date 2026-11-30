# Hitch ranking, David's second recorded ride (2026-11-30 morning)

David, in his words: "does feel smoother but still tons of hitches, recorded a bunch, please continue".

## What the dumps are

- Five H presses, feedback notes e1418638, dfe644cf, f05d18ba, afbf392f and 7c26cccd. Pulled with
  `queue.mjs pull --status open --limit 400` (atLimit false, 32 open notes).
- Build: all five are on **42c010b** (deployed on rideamsterdam.nl, built 2026-11-30 01:35Z). It contains both fixes:
  trees by cell (197a2d69bb) and the governor excuse (ca42052c15), checked with `merge-base --is-ancestor`.
- One page load, at 07:08:40Z. The windows are 14–24, 39–49, 56–66, 79–89 and 90–100 s after the load. That gives
  51 s of evidence, 2,091 judged frames, at a 120 Hz display period with the cap at 60.
- **This ride does not cover steady riding either.** Every press came within 100 s of a page load, the same limit as
  the first ride (85 s).
- **Machine load: unknown.** Production dumps have no machine-load field; only dev-server dumps carry `machine`. The
  only proxy is main-thread idle time inside long frames, which is 13 % this time against 7 % on the first ride.
- Desktop Chrome 158, viewport 1352 × 761, dpr 2.

## What he felt: the first ride against the second

| | Ride 1 (11-29, build 5335bac, 14 dumps) | Ride 2 (11-30, build 42c010b, 5 dumps) |
|---|---|---|
| frames ≥ 34 ms per minute | 250 | 122 |
| long-frame ms per minute of riding | 18.3 s | 8.7 s |
| tree rebuilds' share of long-frame ms | 21 % (8.9 s) | 0.6 % (48 ms) |
| governor | notch 2–4, pixel ratio fell to 1 | notch 0, dpr 2 in every dump |

- Long-frame time roughly halved. That matches "does feel smoother".
- **Tree rebuilds dropped out.** The trees lane's idle slices now run as 0.8 ms marks, 766 a minute, and almost none
  of them land in a long frame.
- **The governor held full detail.** It stayed at notch 0 and dpr 2 for the whole ride.

## Ranked causes, by share of long-frame time

The base is frame intervals of 33 ms or more, de-duplicated across overlapping dumps: 5,181 ms. Within each long
frame, the classifier's parts split the time as follows:

- arrivals: 27 %
- engine frame work: 29 %
- unnamed main-thread work before the frame: 25 %
- idle: 13 %
- submit: 6 %

1. **The building-tile publish: 16.5 % marked, about 30 % with its unmarked half.**
   - What it is: `features-set` plus `detail-regroup`. Both run `ThreeBuildings.setFeaturesNow` over the whole
     resident set.
   - How often: about 95 a minute, median 10.6 ms, p90 14.9 ms, maximum 28 ms.
   - Almost every call lands in a long frame: 751 of 840 ms.
   - The unmarked half: the building-tile streamer's own animation-frame callback (`buildingTilesBrowser.ts`
     `scheduleFlush`, which does the style slice, `flush()` and `deferFeatures`) is the "unnamed" time ahead of the
     engine frame.
     - Long-animation-frame entries give it 727 ms in 28 of the 37 frames of 50 ms or more.
     - Only 322 ms of that is the marked `features-set`.
     - One 168 ms frame is 155 ms of that callback.
2. **Label placement: 7.8 %.** `label-place` runs every frame: median 1.1 ms, p90 3.6 ms, maximum 13.8 ms. Its spikes
   fall in long frames, at 197 ms in the frames of 50 ms or more.
3. **Shell-base slices: 5.3 %.** `bases-baked` (`baked.refreshShellBases`) runs in almost every frame: 790 a minute,
   median 2.2 ms, maximum 27 ms.
   - Tied with it: **one 267 ms GC pause** (5 %, canary plus unnamed main thread), at 84.7 s after the load.

The remaining causes:

- idle main thread inside long frames (GPU, compositor or other processes; the dump cannot see the GPU process): 13 %;
- chunk-stage, ground-slice and landmark deliveries: under 2 % each.

Long-frame time grows through the ride: 0.8–1.1 s per 10 s at 0–60 s, then 1.4–1.7 s per 10 s at 60–90 s. It does
not settle, but the evidence stops at 100 s.

## What runs next (one cause class per lane, at most two)

- **Lane A: building-tile publish.**
  - Scope: make `setFeaturesNow`, `flush()` and the style scan proportional to what changed, or time-slice them under a
    budget.
  - Instrumentation: mark the streamer's own callback (`tiles-flush`, `tiles-style`) so it stops reading as "unnamed".
  - Proof: on `perf:free-ride-hitches` (cold-area route), with A/B on an off switch, `features-set` p90 goes under
    4 ms, and the building-tiles long-animation-frame ms falls.
- **Lane B: label placement.**
  - Scope: bound `label-place` to a per-frame budget. Carry unfinished placement to the next frame; never drop a name.
  - Proof: on the same harness, the `label-place` p90 and maximum fall, with label output unchanged at a still pose.
- **Later, only if they lead after A and B:** the cadence of `bases-baked`, then GC.
- For the next ride, so it covers steady riding: one press at least 3 minutes after a page load, and a few more after
  that. The production dump has no machine-load field. A cheap proxy is a `navigator.hardwareConcurrency` snapshot plus
  the compute-pressure API where Chrome has it. That is a candidate for the recorder header.
