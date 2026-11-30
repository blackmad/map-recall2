# Hitch ranking, David's fourth recorded ride (2026-11-30, about 12:56)

## What the dumps are

- **Ten H presses**, notes efb2da9c through 75660f55, all on **2676902702**. That build has every fix from today: the per-tile publish, inline label occlusion, aerial tree cells and aerial ground slices.
- **One page load**, at 12:55:27Z. The presses fall 52–153 s after it.
- **All street level** (0 % aerial), so this is the first street ride on the new build.

David asked why we wanted presses 3 minutes after a load: "I want this to be responsive quickly". The first minutes after a load are the bar. We stop asking for later presses and rank what he records.

## Against ride 2 (street, 42c010b)

These figures come from the same decoder for both rides. Long-frame time counts frames over 25 ms.

| | Ride 2 | Ride 4 |
|---|---|---|
| frames ≥ 25 ms a minute | 222 | 344 |
| frames ≥ 34 ms a minute | 122 | 158 |
| frames ≥ 50 ms a minute | 52 | 56 |
| frames ≥ 100 ms a minute | 4.7 | 6.8 |
| long-frame s a minute | 8.7 | 12.4 |
| main-thread ms a frame, median | 6.7 | 8.5 |

**He felt no improvement at street level, and the 25–34 ms band is worse.** The fixed causes did fall per call:

- features-set p50: 10.6 → 3.8 ms;
- tree rebuilds: no whole rebuilds, only 0.8 ms cell slices;
- publish share of long-frame time: 12.9 % → 7.6 %, now with everything marked.

**Every frame phase is uniformly 20–30 % slower than on ride 2.** That includes `submit`, which is GPU-driver work:

| Phase (median ms) | Ride 2 | Ride 4 |
|---|---|---|
| game frame | 2.7 | 2.9 |
| beforeRender | 0.8 | 1.1 |
| submit | 1.6 | 2.0 |
| shadow | 0.3 | 0.4 |
| labels | 0.3 | 0.4 |
| whole frame | 6.7 | 8.5 |

A uniform rise across unrelated phases points at the machine, not at one of our changes.

**The Mac was shared.** At 14:00 the load average was 29, with other sessions' Playwright browsers and gates on the same Mac David rides on. At 12:56 the shops integrator was reinstalling faces and gating, and modelling pilot round 6 was running. The dump cannot show this: no machine-load field exists. A lane now adds one (`lane/hitch-pressure-20261130`: the Compute Pressure API plus a main-thread-steal probe).

## Ranked causes in this ride

Shares of the 14.6 s spent in frames of 25 ms or more:

- **Engine frame work: 32 %.** Long-animation-frame entries put 1,664 ms in 47 frames of 50 ms or more on the engine frame callback.
- **Arrivals: 31 %, spread across many kinds:**
  - building publish (features-set + tiles-publish + detail-regroup): 7.6 %;
  - bases-baked: 5.7 % (1,116 calls a minute at 2.2 ms, now the largest steady arrival);
  - chunk-stage: 4.6 %;
  - landmark-add: 3.7%, including one 98 ms `amstel-hotel` add;
  - ground-slice: 3.7 %;
  - baked-install: one 136 ms frame.
- **Unnamed main-thread work before the frame: 22 %.**
- **Idle: 10 %.**
- **Submit: 9 %**, including one 230 ms GPU submit.
- **Label placement:** one 105 ms spike (`frame labels`, a 125 ms frame) and one of 20 ms. Otherwise it costs the same as before: p50 0.9 ms. This is the unexplained label maximum lane B saw in its fixed runs. It is one event, so we watch it rather than revert the change.

**No single cause is above 8 %.** The lever now is the steady per-frame cost on a busy machine (median 8.5 ms), plus one-off spikes: a landmark add, a baked install, GPU submit and GC.

## Next

1. **Machine-load field** in the recorder (lane running).
2. **One ride with the Mac quiet:** pause the lanes and gates first (memory: own engine jerky under load), so we can see what the build does alone.
3. **Then, by the quiet ride's ranking:**
   - the bases-baked steady cadence;
   - landmark-add and baked-install single-frame spikes: split the 98 ms and 136 ms adds;
   - the label-place spike, if it repeats.
