# Hitch-key notes of 2026-11-30 (performance log)

On 2026-12-17 David ruled that the 24 automatic hitch-key notes sent on 2026-11-30 are performance telemetry, not bugs: performance is good now. They were closed in the feedback queue (`canalFeedback`, status resolved) and are kept here as the performance record. Each line is the note id, when it was sent, its build and host, and the first line of its hitch summary.

| Note | Sent (UTC) | Build | Host | Summary |
|---|---|---|---|---|
| e1418638 | 2026-11-30T07:09:05 | 42c010b | rideamsterdam.nl | Hitch key: last 10 s had 9 frames ≥ 34 ms (26 ≥ 25), longest 58 ms (unknown); most ms: unknown 342 ms; 34 cadence breaks; notch 0, dpr 2. |
| dfe644cf | 2026-11-30T07:09:30 | 42c010b | rideamsterdam.nl | Hitch key: last 10 s had 13 frames ≥ 34 ms (21 ≥ 25), longest 67 ms (unknown); most ms: unknown 474 ms; 24 cadence breaks; notch 0, dpr 2. |
| f05d18ba | 2026-11-30T07:09:47 | 42c010b | rideamsterdam.nl | Hitch key: last 10 s had 16 frames ≥ 34 ms (25 ≥ 25), longest 175 ms (unknown); most ms: unknown 542 ms; 28 cadence breaks; notch 0, dpr 2. |
| afbf392f | 2026-11-30T07:10:09 | 42c010b | rideamsterdam.nl | Hitch key: last 10 s had 46 frames ≥ 34 ms (84 ≥ 25), longest 100 ms (frame world sync); most ms: unknown 1315 ms; 102 cadence breaks; notch 0, dpr 2. |
| 7c26cccd | 2026-11-30T07:10:21 | 42c010b | rideamsterdam.nl | Hitch key: last 10 s had 20 frames ≥ 34 ms (33 ≥ 25), longest 267 ms (gc canary + unnamed main-thread); most ms: unknown 442 ms; 45 cadence breaks; notch 0, dpr 2. |
| 54a4349d | 2026-11-30T11:05:19 | 50c7a04 | rideamsterdam.nl | Hitch key: last 10 s had 45 frames ≥ 34 ms (61 ≥ 25), longest 133 ms (arrival tree-rebuild tile+view); most ms: arrival 1217 ms; 73 cadence breaks; notch 0, dpr 2. |
| a57cb362 | 2026-11-30T11:05:24 | 50c7a04 | rideamsterdam.nl | Hitch key: last 10 s had 53 frames ≥ 34 ms (103 ≥ 25), longest 117 ms (busy lag 83 ms, blocking 0 ms); most ms: arrival 1984 ms; 128 cadence breaks; notch 0, dpr 2. |
| 90ed0bf2 | 2026-11-30T11:05:29 | 50c7a04 | rideamsterdam.nl | Hitch key: last 10 s had 10 frames ≥ 34 ms (43 ≥ 25), longest 50 ms (arrival tree-rebuild tile); most ms: arrival 1041 ms; 58 cadence breaks; notch 0, dpr 2. |
| e9e16828 | 2026-11-30T11:05:44 | 50c7a04 | rideamsterdam.nl | Hitch key: last 10 s had 12 frames ≥ 34 ms (18 ≥ 25), longest 67 ms (arrival tree-rebuild tile); most ms: arrival 391 ms; 32 cadence breaks; notch 0, dpr 2. |
| 3b69ec2e | 2026-11-30T11:05:57 | 50c7a04 | rideamsterdam.nl | Hitch key: last 10 s had 6 frames ≥ 34 ms (9 ≥ 25), longest 101 ms (unknown); most ms: arrival 209 ms; 17 cadence breaks; notch 0, dpr 2. |
| 071b7d91 | 2026-11-30T11:06:01 | 50c7a04 | rideamsterdam.nl | Hitch key: last 10 s had 5 frames ≥ 34 ms (9 ≥ 25), longest 101 ms (unknown); most ms: arrival 168 ms; 17 cadence breaks; notch 0, dpr 2. |
| 0ea65696 | 2026-11-30T11:06:37 | 50c7a04 | rideamsterdam.nl | Hitch key: last 10 s had 9 frames ≥ 34 ms (11 ≥ 25), longest 125 ms (arrival ground-slice); most ms: arrival 451 ms; 21 cadence breaks; notch 0, dpr 2. |
| 0012f27d | 2026-11-30T11:06:59 | 50c7a04 | rideamsterdam.nl | Hitch key: last 10 s had 3 frames ≥ 34 ms (4 ≥ 25), longest 58 ms (arrival tree-rebuild tile); most ms: arrival 142 ms; 8 cadence breaks; notch 0, dpr 2. |
| 7e09de38 | 2026-11-30T11:07:07 | 50c7a04 | rideamsterdam.nl | Hitch key: last 10 s had 4 frames ≥ 34 ms (5 ≥ 25), longest 58 ms (arrival tree-rebuild tile); most ms: arrival 192 ms; 10 cadence breaks; notch 0, dpr 2. |
| efb2da9c | 2026-11-30T12:56:30 | 2676902 | rideamsterdam.nl | Hitch key: last 10 s had 15 frames ≥ 34 ms (34 ≥ 25), longest 92 ms (unknown); most ms: unknown 375 ms; 44 cadence breaks; notch 0, dpr 2. |
| 6e39bff9 | 2026-11-30T12:56:36 | 2676902 | rideamsterdam.nl | Hitch key: last 10 s had 19 frames ≥ 34 ms (51 ≥ 25), longest 141 ms (frame world sync); most ms: unknown 533 ms; 65 cadence breaks; notch 0, dpr 2. |
| 8f4b5a0b | 2026-11-30T12:57:02 | 2676902 | rideamsterdam.nl | Hitch key: last 10 s had 2 frames ≥ 34 ms (16 ≥ 25), longest 250 ms (gpu submit submit 230.5 ms, median 1.8); most ms: gpu submit 250 ms; 23 cadence breaks; notch 0, dpr 2. |
| fba997f7 | 2026-11-30T12:57:26 | 2676902 | rideamsterdam.nl | Hitch key: last 10 s had 29 frames ≥ 34 ms (72 ≥ 25), longest 92 ms (unknown); most ms: unknown 758 ms; 88 cadence breaks; notch 0, dpr 2. |
| 6dfbd893 | 2026-11-30T12:57:32 | 2676902 | rideamsterdam.nl | Hitch key: last 10 s had 23 frames ≥ 34 ms (44 ≥ 25), longest 125 ms (frame labels); most ms: frame 491 ms; 55 cadence breaks; notch 0, dpr 2. |
| 15ae6396 | 2026-11-30T12:57:37 | 2676902 | rideamsterdam.nl | Hitch key: last 10 s had 35 frames ≥ 34 ms (72 ≥ 25), longest 125 ms (frame labels); most ms: arrival 632 ms; 88 cadence breaks; notch 0, dpr 2. |
| bf49f915 | 2026-11-30T12:57:37 | 2676902 | rideamsterdam.nl | Hitch key: last 10 s had 45 frames ≥ 34 ms (84 ≥ 25), longest 125 ms (frame labels); most ms: busy 815 ms; 100 cadence breaks; notch 0, dpr 2. |
| 625de016 | 2026-11-30T12:57:43 | 2676902 | rideamsterdam.nl | Hitch key: last 10 s had 65 frames ≥ 34 ms (99 ≥ 25), longest 109 ms (script (anon) three-buildings-h2bb569c01b.bundle.js); most ms: busy 956 ms; 118 cadence breaks; notch 0, dpr 2. |
| b04d0357 | 2026-11-30T12:57:53 | 2676902 | rideamsterdam.nl | Hitch key: last 10 s had 24 frames ≥ 34 ms (65 ≥ 25), longest 175 ms (unknown); most ms: unknown 616 ms; 84 cadence breaks; notch 0, dpr 2. |
| 75660f55 | 2026-11-30T12:58:01 | 2676902 | rideamsterdam.nl | Hitch key: last 10 s had 26 frames ≥ 34 ms (55 ≥ 25), longest 175 ms (unknown); most ms: unknown 875 ms; 73 cadence breaks; notch 0, dpr 2. |
