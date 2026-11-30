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

### One-off spikes (corrected the same evening)

The first version of this note said the 308 ms and 258 ms frames were "not explained by our marks". That was wrong. My script read the phases of the row *after* each gap, not the row of the frame that ran long. Read correctly, every one of these frames is our own main-thread work. `cpu` is the frame's main-thread ms; `lag` is how late the frame started.

| Press | s after load | Frame | Where the time went |
|---|---|---|---|
| 8 | 107.8 | **308 ms** | **game frame phase 295 ms** (cpu 309, lag 3); landmarks top hook only 3 ms. The game frame's sub-steps carry no marks, so the culprit inside it is not yet named. The rider was at cruise; ground slices `openings-*` and `waydecks-*` ran just before, in idle time. |
| 2 | 32.0 | **258 ms** | **beforeRender, trees hook 229 ms**, with 11.7 MB uploaded that frame while baked cells installed (12 MB, 8.7 MB). |
| 6 | 71.0 | **184 ms** | **beforeRender, trees hook 153 ms** |
| 1 | 15.5–15.6 | 108 + 91 ms | **beforeRender, trees hook 76 + 65 ms**, two frames running, plus 13 and 8 ms of labels |
| 3 | 40.0 | 92 ms | **game frame 74 ms** |
| 7 | 82.3 | 108 ms | **labels 58.6 ms**, the second label spike in two rides |

The frames that really are outside our code are a different set: 92–201 ms frames with low `cpu` (4–17 ms) and high `lag` (88–184 ms). The frame started late and the main thread was waiting. They are at 10.9–11.8 s (during first uploads), 53.8, 169.9, 200.8, 207.1 and 272.0 s. Those are the browser, GPU process or machine.

**This changes the next lane.** The tree cost is not only the 31-a-second `tree-rebuild` slices. The trees layer's per-frame `beforeRender` hook produced the three biggest spikes of the ride: 229, 153 and 76 ms, outside any `tree-rebuild` mark. A separate unmarked game-frame step produced the 295 ms and 74 ms frames.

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
2. **Next lane: trees at street level.** Two parts:
   - the per-frame `beforeRender` trees hook, which made the ride's biggest spikes (229, 153 and 76 ms);
   - the 31-a-second `tree-rebuild` slices.
   Start with `?treesAerialCells=0` against the default, since slices doubled after c00e6fc0a4.
3. **Then:**
   - label placement's maximum (58 ms and 108 ms frames);
   - the facade base memo invalidating on the global `cutVersion` (bases lane follow-up);
   - the `featureById` rebuild on every features publish.
4. **The game-frame spikes (295 and 74 ms):** add sub-step marks inside the game frame, then rank them on the next ride.
5. **The late-start frames (high `lag`, low `cpu`):** judge them on a ride with the hold set before David starts.
