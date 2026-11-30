# Hitch ranking: David's fifth recorded ride (2026-11-30, 17:05–17:10 local)

## What the dumps are

- **Presses:** twelve H presses, feedback notes 0cfa1e9e through b19b73c7.
- **Build:** all on **0fa834e462**. It has every fix through the strip sight test, but not the bases fix (that is on the lane branch and ships with this note).
- **When:** one page load at 16:05:09Z. The presses come 11–273 s after it, so this is the responsive-quickly window David cares about.
- **Where:** all street level (0 % aerial), mostly at cruise (speed 88).
- **Machine reading:** this is the first ride with dump v3, which records machine load.

## Was the Mac quiet? No, not for the first two minutes

- **The pause came too late.** The ride hold was meant to keep the Mac quiet, but the bases lane's Playwright perf rides were still running. Their files are dated 17:01, 17:03, 17:04, 17:05 and 17:07. Its unit-test suite then ran from 17:08 to about 17:12.
- **Why it came late:** the hold file is dated 17:10, and the lane received the hold message only after its runs had finished.
- **What the dumps show:**

| Presses | Lane activity during them | Compute Pressure ('cpu') | Main-thread steal p90 / max |
|---|---|---|---|
| 1–8 (17:05:27–17:06:59) | Playwright perf rides | 30 % nominal, 42 % fair, 13 % serious, 16 % critical | 14.2 / 59.6 ms |
| 9–12 (17:08:01–17:09:43) | one Node test run | 40 % nominal, 19 % fair, 10 % serious, 32 % critical | 5.6 / 21.2 ms |

- **Per press:** press 12 was 100 % nominal, with steal p90 6.3 ms. Press 1 was 36 % serious and 18 % critical, with steal median 16 ms.
- **Pressure and steal disagree in presses 9–12.** Pressure stays high ('critical' is system-wide and includes thermal state), while steal drops. Steal is the direct measure of our main thread losing time, and it fell about threefold once the lane's browser stopped.

## Against rides 2 and 4 (all street level)

Long-frame time is the time spent in frames of 25 ms or more.

| | Ride 2 (42c010b) | Ride 4 (2676902702) | Ride 5, all | Ride 5, presses 1–8 (lane browser) | Ride 5, presses 9–12 (quieter) |
|---|---|---|---|---|---|
| frames ≥ 34 ms a minute | 122 | 158 | 120 | 139 | **86** |
| frames ≥ 25 ms a minute | 222 | 344 | 350 | 422 | 224 |
| long-frame s a minute | 8.7 | 12.4 | 11.6 | 13.9 | **7.7** |
| median main-thread ms a frame | 6.7 | 8.5 | 9.5 | | |

- **The quieter stretch is the best street-level reading so far.** Presses 9–12 come to 86 frames ≥ 34 ms a minute and 7.7 s a minute. It is only 35 s of judged frames, so it is indicative, not a result.
- **The busy stretch is as bad as ride 4.** The extra load in presses 1–8 matches the extra main-thread steal.

## Ranked causes

### Repeat work: marked ms per minute, over everything

| Rank | Cause | ms a minute | Calls | Notes |
|---|---|---|---|---|
| 1 | **tree-rebuild** | about 1,940 | about 1,870 a minute (31 a second) | p50 0.8 ms, max 73.5 ms. These are the street cell slices, now the largest repeat cost. |
| 2 | **label-place** | about 1,620 | 1,460 a minute | p50 0.7 ms, max 58.6 ms |
| 3 | **bases-baked** | about 1,520 | 656 a minute | p50 2.2 ms. The bases lane cuts its calls about 80 % (below). |
| 4 | **ground-slice** | about 1,400 | | p50 1.5 ms, p90 5.9 ms, max 52.6 ms |

- **Next in line:** chunk-stage (770 ms a minute, p50 4.0 ms), shadow-redraw (730) and landmark-add (610, max 15.5 ms).
- **In the quieter presses 9–12**, the arrivals inside long frames rank: tree-rebuild 198 ms, features-set 196, ground-slice 170, tiles-publish 164, chunk-stage 149, bases-baked 110.

### One-off spikes

- **Large frames our marks don't explain:** 308 ms (press 8, about 108 s after load) and 258 ms (press 2, 32 s).
  - Long-animation-frame entries put them in the engine frame callback, but the measured phases add up to only about 20 ms.
  - Both fall in the lane-browser stretch.
  - So they are most likely the GPU process or the machine stalling a synchronous call. Watch for them on a quiet machine before opening a lane.
- **Frames that are mostly main-thread idle:** 200, 183, 159 and 125 ms. The main thread waited on something outside it.
- **One real beforeRender spike:** 65 ms at 15.6 s after load (press 1), plus 8 ms of labels.
- **One 108 ms label frame** (press 7). That makes two in two rides, so label placement's maximum is a real repeat.
- **Other spikes:**
  - one 73.5 ms tree-rebuild at 4.9 s;
  - one 52.6 ms ground slice;
  - stacked arrivals up to 51 ms (landmark-add, chunk-stage, landmark-parse, chunk-install);
  - one 33 ms shader compile;
  - one 25 ms garbage collection.

## The bases lane result (merged with this note)

- **Branch:** `lane/hitch-bases-baked-20261130` (5fc9db8857).
- **The cause:** every own-ground surface revision (about 22 a minute) re-queued all of the roughly 25,000 lifted buildings. That kept the 2.2 ms slice busy on every frame.
- **The fix:** per-cell ground stamps, plus a scan on restart. Only buildings whose ground changed are queued again.
- **Off switch:** `?basesIdleSkip=0`.
- **Measured on `perf:free-ride-hitches --route centre`,** off and on runs interleaved:
  - bases-baked slices fell from 1,001–1,077 a minute to 177–230;
  - marked ms fell from 2,225–2,389 a minute to 381–550;
  - its share of long-frame ms fell from 4.7–5.4 % to 1.6–1.9 %.
- **No floating or sunk buildings:** a new `--stale` check found 0 stale bases out of about 26,000, both on and off.

## Next

1. **Bases fix ships** with this note.
2. **Next lane: tree-rebuild at street level.** It is the largest repeat cost, at 31 slices a second. Find out why the cells re-slice at cruise when nothing new is arriving, as the bases lane did.
3. **Then:**
   - label placement's maximum (58 ms and 108 ms frames);
   - the facade base memo invalidating on the global `cutVersion` (bases lane follow-up);
   - the `featureById` rebuild on every features publish.
4. **The 200–300 ms unexplained frames:** wait for one more ride on a truly idle Mac. Hold the lanes before he starts, not after.
