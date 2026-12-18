# Ground v2: the baked surface (as built by G2a)

The spec is `docs/handoffs/ground-v2-design-20261110.md`, and the plan is `ground-v2-plan-20261110.md`. This page covers what G2a landed: how to run the bake, what the files are, how the runtime reads them, and what was measured. Phase 1 bakes the **surface only**: one clipped, draped partition per cell. Overlays (paint, tram, bollards, water, quays, decks, rails) stay worker-built.

## Commands

| What | Command |
|---|---|
| Bake the ride-priority set (G0 places, seam pin, canal belt and inner ring: 47 cells) | `npx tsx scripts/own-ground/bake-ground.ts --set=priority [--shard=i/n]`, then `--index` |
| Bake LOD 1 | `… --set=priority --lod=1` |
| Rebake only changed cells | `… --changed` (compares input and code hashes in `meta/`) |
| Byte projection for the whole city (do not bake all: judgement ruling 3) | `… --set=all --sample=30 --no-write` |
| Audit: slivers, overlap, z-fight, poke-through, cracks, float, every neighbour seam | `npx tsx scripts/own-ground/audit-ground-v2.ts [--dir] [--lod] [--seams-only] [--places] [--no-caps]` |
| Typed check: seam pin plus regression pairs, frame header, cracks | `npx tsx scripts/own-ground/check-ground-v2.ts [--bake] [--determinism]` |
| Decode and pose-index cost | `npx tsx scripts/own-ground/bench-ground-v2.ts` |
| G2b worker cost and look parity (today / G2a swap / G2b skip, per baked cell) | `npx tsx scripts/own-ground/bench-ground-v2-g2b.ts [--lod=0] [--cells=a,b] [--json=out]` |
| Top-down cover at the 12 places, main against g2a / g2b / the runtime (holes, tops moved, layer changes) | `npx tsx scripts/own-ground/ground-v2-cover.ts [--places=a,b] [--variants=main,g2a,g2b,v2] [--ppm=dir]` |
| Before/after frames at the 12 places (`GROUND_V2_STRIPS=<audit json>` adds the thin strips' on-screen width) | `GROUND_V2_FRAMES=1 [GROUND_V2_BEFORE=1] BUNDLES_DIR=… PW_PORT=… bash /tmp/canal-pw.sh npx playwright test tests/e2e/ground-v2-frames.spec.ts --project=desktop --workers=1`, then `npx tsx scripts/own-ground/ground-v2-strip.ts` |

Every script prints its options with `--help` (a `HELP` constant). The bake writes to `artifacts/ground-v2/staging/`. The integrator publishes reviewed files to `public/data/extracts/amsterdam/ground-v2/`; the bake never writes the extract tree.

## Files

- `src/canalRecall/ownGround/groundConstraints.ts`: the design's constraint types and G2c's providers (`crossingConstraints`, `cutConstraints`).
- `groundV2Sources.ts`: feeds the bake. It turns roads-v1 (with the worker's RoadIndex overrides), the kerb band, parks, courtyards, open ground, OSM areas and water into ranked groups and features over the cell's 5×5 neighbourhood.
- `groundPartition.ts`: the bake itself.
  1. Arrange by precedence (polygon-clipping, integer mm, canonical seam stops).
  2. Quantise to the u16 grid, node, add the seam grid, densify.
  3. Add Steiner points from the relief quadtree, with per-class tolerance.
  4. Triangulate with constrainautor and refine.
  5. Classify triangles; triangles on a seam edge take `seamClassifier`'s class.
  6. Duplicate vertices per level and add step strips.
  7. Set heights and analytic normals.
- `groundV2Format.ts`: GRD2. Its header records the frame origin, transform, scale and format version, and the cell rect. `frameMismatch` is the loader's refusal test. The pinned RD round trip lives in `groundV2Format.test.ts`.
- `groundV2Height.ts`: G2c's heights for the bake (`v2Heights`): the worker's surface with the floor caps, an open cut's floor, a cut's lifted land, and the raw relief beside a cut.
- `groundV2Keep.ts`: the worker's own zone (decks, ramps, cuts, rail viaducts, floor caps), where the baked surface is dropped and the worker's stays (see "The worker's own zone").
- `groundV2Loader.ts`: the phase-1 runtime. It swaps the worker's surface triangles for the baked ones where the baked surface covers them within 0.6 m (so deck tops stay), and refuses any file baked in another frame, rect or version.
- `groundV2Pose.ts`: the compact pose index, 16 m buckets (G2b wires it into `riderPose`).
- `groundV2Caps.ts`: floor caps from G3's crossing register (`crossings.ts floorCaps`): under a reviewed deck the relief is min(street level, relief).
- `groundV2Audit.ts`, `groundV2Places.ts`: the audit measures, the 10 named places (G0's nine and the A10 deck over the Piet Kranenbergpad), the seam pin and the seam regressions.
- `scripts/own-ground/groundV2BakeCell.ts`: one cell from the store to GRD2 bytes. The bake and the check share it.

## Runtime (`?groundV2=1`, default off)

`gameGround.ts` passes the flag to the ground worker (only when on: the init message is unchanged when off). The worker reads `ground-v2/index.json`. For each cell listed at LOD 0 and built at full detail (G2b, 2026-12-17):

1. It fetches `ground-v2/<key>.lod0.bin.gz` first. If the fetch fails or the file is refused, the cell is built as today.
2. It works out the cell's own zone (`groundV2Keep.ts`) and the baked triangles it drops, then builds the cell with `CellInput.bakedSurface` set to the `keep` raster (source-traced). `buildCell` then skips the surface-only passes: the land grid, the OSM area fills, courtyards, open ground and the land pockets. Roads and parks still run, because their kerb faces, paint, hedges and furniture are overlays. Every non-surface layer is byte-identical to the full build (`groundV2Runtime.test.ts`, cell `-1_1`).
3. `applyGroundV2` drops the covered surface triangles the bake owns, except in `keep`, and appends the baked layers less the dropped ones. A refused file (another frame, rect or version) rebuilds the cell in full; ground is never offset.
4. It builds the pose index (`groundV2Pose.ts`) from the decoded file and transfers it with the cell. `gameGround.riderPose` stands the rider on it off every deck, tunnel cut and pier. Elsewhere it uses the surface's own height, and so does any point no index covers.

`cellStats(key)` reports `groundV2: 'v2:<baked triangles>/<dropped>/<kept>[/own:<baked dropped>/<worker kept in the zone>]'` or `'fallback:<why>'`, plus `v2Pose`. LOD 1 cells keep the worker build; see "Re-landed 2026-12-17" for why. Without the flag, `bakedSurface` is never set and the build is byte-identical to main.

## Seams

Both neighbours must hold bitwise-identical seam vertices: the same position, height and normal. Five things guarantee it:

- **5×5 inputs.** A polygon owned by a cell two away can still cross the seam.
- **Canonical crossings.** `splitAtLines` gives ring/side crossings as integers, and the stops are inserted in both cells.
- **The global 2 m seam grid.**
- **Interior clamping.** Off-side points are clamped one quantum inside: `uOf`/`vOf`, and the crossing splits.
- **`seamClassifier`.** A triangle on a seam edge takes the class the sources give at the edge's midpoint, and the edge's vertices sit at that class's level.

Without `seamClassifier`, a feature ending a few mm or cm past the seam leaves a one-quantum sliver in the neighbour. Its triangles took the class beside them, so the seam's levels differed by 110 mm, or a vertex existed in one cell only. In the first bake, 34 of 76 pairs were affected. Both cases are pinned in `GROUND_V2_SEAM_REGRESSIONS`.

Two more inputs made the seams depend on the neighbourhood, and both are fixed:

- **Kerb runs.** Two road cells can store one kerb run with the same ends and point count but different interior points. The dedupe now keys on the whole line.
- **Park paths.** Park paths were ranked level with the BGT footways. They now have their own rank, `parkFoot`, under the footways, as the worker's lifts order them.

The audit compares the vertices on seam *edges*. A vertex that touches a side only at a triangle corner, where both cells are water along the side, carries no shared edge.

## Measured (2026-11-12, 49 ride-priority cells, load 40–80 on 14 cores)

| | LOD 0 | LOD 1 |
|---|---|---|
| Total (meshopt + vertex-cache reorder, gzip) | 64.6 MB | 23.9 MB |
| Per cell p50 / p95 / max | 1.37 / 1.68 / 1.99 MB | 0.51 / 0.62 / 0.78 MB |
| Same cells, raw u16 + gzip | 171.0 MB | 56.7 MB |
| Same cells, meshopt without the reorder | 153.6 MB | 49.8 MB |
| Design budget per cell | p50 ≤ 1.1, p95 ≤ 1.5 MB | ≤ 0.3 MB |
| Bake per cell, p50 / p95 | 167 / 302 s | 21 / 74 s |

Mitigation trials on `-4_-3`, LOD 0:

| Variant | Bytes | Triangles | Slivers in the cell |
|---|---|---|---|
| 7.5 cm flat, no sliver repair | 0.61 MB | 141 k | 14,887 |
| 5 cm, 6 sliver rounds with the Ruppert split (the default) | 1.19 MB | 321 k | about 300 |
| 7.5 cm flat, 6 sliver rounds | 1.14 MB | 305 k | about 300 |

The 7.5 cm flat tolerance saves 4 %, but it leaves 228–485 m² per place window over the 5 cm float gate, so the default is 5 cm. Sliver repair doubles the bytes, and that is what pushes LOD 0 over its budget.

Runtime cost per cell (`bench-ground-v2.ts`), p50 / p95:

| Measure | p50 | p95 |
|---|---|---|
| Decode (gunzip + meshopt + dequantise) | about 21 ms | about 39 ms |
| Pose-index build | 38.5 ms | 71.9 ms |
| Pose query | 0.18 µs | |
| Pose index CPU memory | 10.4 MB | 12.1 MB |
| GPU memory | 8.2 MB | 10.1 MB |

The design estimates were 1.5 MB of CPU and 3–4 MB of GPU per cell, against 9.4–9.8 MB for today's partition layers.

Seams: all 79 baked neighbour pairs are identical (51,188 seam vertices). The pinned pairs pass in `check-ground-v2`.

At G0's nine places (150 m windows): poke-through, z-fight and crack are 0 at all nine. Each window still has 17–45 slivers (2–39 m²), down from 800–1,850. Each also has 16–322 m² over 5 cm of float (max 63–156 mm), which this audit does not yet separate from the step lines.

Bake-all projection (`--set=all --sample=30 --no-write`; 10 of the 294 cells sampled): 6.14 MB of LOD0, p50 0.59 MB and p95 1.57 MB per cell. That projects to about 181 MB of LOD0 for the whole city, against about 474 MB as raw u16 + gzip. The ruling stands: bake by ride priority, not the whole city.

## Round 2 (2026-11-12): bytes, memory, caps, float, slivers

The ruling: no publish yet. Bring bytes and memory to budget, use G3's register for the A10 deck over the Piet Kranenbergpad (the judgement session's "Radarweg south abutment"), find why the Radarweg places never settled, take float off the step lines, and get slivers to zero or show they are invisible.

### Levers, measured on `-4_-3` (LOD 0 unless noted)

| Lever | Bytes | Triangles | What it bought |
|---|---|---|---|
| Round 1 default (5 cm, 6 sliver rounds) | 1.19 MB | 321 k | baseline |
| No sliver rounds | 0.65 MB | 153 k | −45 % bytes; float off the steps rose (centroid-only refinement) |
| + 0.5 m relief lattice, 8 rounds, own-edge split | 0.68 MB | | float off the steps over 5 cm 2–25 m² per place window |
| + remnants under 0.25 m absorbed | 0.67 MB | | thin strip slivers per place from 30–104 to 2–40 |
| + 4 cm tolerance (the default) | 0.74 MB | 187 k | float over 5 cm: 0 at 5 places, 0.25–1.5 m² at 4 |
| + own-edge split on the grid point nearest the edge | 0.74 MB | 186 k | the last float samples gone (52 → 42 mm max at the Kranenbergpad) |
| 3.5 cm tolerance (not taken) | 0.79 MB | 202 k | no float change; +7 % bytes |
| 12 refinement rounds (not taken) | 0.74 MB | 186 k | identical to 8: the refinement has converged |
| LOD 1: 25 cm, no sliver rounds | 444 → 250 kB | | −44 % |
| Pose index: quantised, bucket-major u16 offsets, exact SAT overlap | 10.4 → 2.50 MB (8 m), 1.91 MB (16 m) | | the floor is about 6 bytes per vertex + 6 per triangle |
| GPU: one u16-indexed mesh per 3×3 tile | 5.09 → 2.43 MB | | flat Float32 + Uint32 was 7.3 MB |

### Floor caps (`groundV2Caps.ts`)

G3's register (`data/crossings/*.json`, `crossings.ts floorCaps`) gives each reviewed deck polygon with the street level under it. AHN has no ground under a deck and interpolates across it from the embankment tops: under the A10 deck over the Piet Kranenbergpad the relief stood at 1.44 scene m against the record's street level of −0.75 (0.62 NAP), a 2.2 m saddle rising into the soffit. The bake now reads min(street level, relief) inside each cap ring:

- The ring is a constraint edge, so no triangle straddles it.
- With steps, capped triangles take their own levels (level + 2). Where the relief outside is higher (the abutment), a `quay` step strip joins the two copies of each ring vertex and faces into the cap. Where the cap is not below the relief, no wall is drawn.
- A cap only lowers. Under the Orlyplein deck at Sloterdijk the record's street level (0.80 NAP, the track bed) lies above the relief's median, and lifting the ground there would bury the rails and building bases, which read the worker's relief.
- Without caps the bake is byte-identical (`groundPartition.test.ts`). Bake with `--no-caps` and audit with `--no-caps` to compare.

The worker surface does not cap (G1 owns that; `crossings.ts` says so). Under a cap, the pose index and the drawn ground follow the cap, while the worker's rails and buildings still follow the relief.

### Why the Radarweg places never settled

Cell `-5_2` took 61 s to build in Node. The 2.3 km A10 way-deck (OSM 130106320, 4,660 points at 0.5 m) was registered in every 25 m bucket of its 2,165 × 443 m bbox, so every height query in that box ran a linear nearest-segment scan: `GroundSurface.locate` took 41.6 s of self time. Two fixes, both exact:

- Decks are registered only in the buckets within their reach of the centreline: the widest half-width + `DECK_BLEND_M` + 0.5 m. `height` and `deckWeight` give a deck no weight past that.
- Profiles of 64 points or more answer the nearest segment from a 16 m segment grid.

`-5_2` now builds in 11.4 s, and both the Radarweg and the A10 places settle in the frames run.

### Naming

G0's `radarweg-south-abutment` pin (4.83455, 52.38484, cell `-5_1`) is the Sloterdijk bridge over the Haarlemmertrekvaart. G3's register names the A10 deck over the Piet Kranenbergpad (`-4_-4`) as the judgement session's "Radarweg south abutment". No register record lies within 400 m of G0's pin. Both places are kept: the tenth, `kranenbergpad-a10-abutment`, is the register's deck.

### Measured (round 2, 49 ride-priority cells, load 60–140 on 14 cores)

| | Round 1 | Round 2 | Budget |
|---|---|---|---|
| LOD 0 total | 64.6 MB | 43.9 MB | |
| LOD 0 per cell p50 / p95 / max | 1.37 / 1.68 / 1.99 MB | 0.91 / 1.12 / 1.33 MB | p50 ≤ 1.1, p95 ≤ 1.5 |
| LOD 1 total | 23.9 MB | 13.6 MB | |
| LOD 1 per cell p50 / p95 / max | 0.51 / 0.62 / 0.78 MB | 0.29 / 0.36 / 0.43 MB | ≤ 0.3 |
| Pose index, LOD 0, p50 / p95 | 10.4 / 12.1 MB | 2.70 / 3.29 MB | ≤ 1.5 |
| GPU, LOD 0, p50 / p95 (tiled, u16) | 8.2 / 10.1 MB | 3.52 / 4.35 MB | 3–4 |
| Decode, pose build, pose query (LOD 0 p50) | 21 ms, 38.5 ms, 0.18 µs | 25.6 ms, 49 ms, 1.4 µs (desktop Node under load 100+) | |
| Bake per cell p50 / p95 | 167 / 302 s | 86 / 126 s | |

Still over budget:

- **LOD 1 p95** is 0.36 MB. Its bytes are the partition, not the relief. On the three largest cells, 40 cm tolerance saved 7 %, 8 m squares with 1 m simplification 5 %, and 2 m simplification 9 %. Reaching 0.3 MB needs fewer classes at LOD 1, such as merging kerb, garden and paving into their neighbours.
- **The pose index** is at its floor for this layout: about 6 bytes per vertex and 6 per triangle, with 226 k triangles at p50. Sharing the decoded vertex arrays the GPU upload already holds would save about 0.6 MB. Below that it needs a coarser surface, which the rider would then not stand on.

At the ten places (150 m windows), against the capped relief:

- Float over 5 cm off the step lines: **0 m² at all ten** (max 40–46 mm).
- Poke-through, z-fight and crack: 0.
- Seams: all 79 neighbour pairs are bit-identical at LOD 0 (51,210 vertices) and LOD 1 (18,183).
- Slivers remain (920–2,160 per window). They are classified below.

### Slivers

| Class (per window) | Count | What it is |
|---|---|---|
| internal: the same layer across all three edges | 250–1,180 | a long thin triangle inside one material; nothing to see |
| edge: the same layer across a long edge | 630–1,110 | thin along a boundary; it draws as its neighbour does |
| strip: a different layer across both long edges | 3–43 | a band of its own material |
| thin strip: under 0.5 m high | 3–43 | the "torn" kind |

Splitting a sliver (round 1's six sliver rounds) only cuts it into more triangles of the same material on the same plane. It doubled the bytes and changed no colour on screen, which is why round 2 dropped it. Only a strip can show, as a band of its own material. Remnant absorption removes the strips that come from gaps between BGT polygons, down to 0.25 m. Each remaining thin strip's on-screen width in the ride frame is measured by the frames spec (`GROUND_V2_STRIPS`: the strip's height laid east and north, projected).

- 116 thin strips in the ten windows; 93 are in frame.
- 81 are under 1 px wide; they cannot be seen.
- 12 are 1–3.1 px wide. These are bands of real BGT material 0.12–0.5 m wide (a pond edge, garden and klinker strips), not gaps. The widest is the pond edge at the Piet Kranenbergpad: 0.50 m, 3.1 px.

The `ok` flag in `--places` still counts every sliver, so all ten places print FAIL on slivers alone.

## Re-landed 2026-12-17 (lane ground-v2-reland-20261217)

David approved the round-2 budgets as they stand on 2026-12-17 (LOD 1 p95 0.36 MB, pose index about 2.7 MB per cell): ship it, with no class-merging round. The branch `lane/ground-g2a-bake-20261110` was never merged. Its new files were brought onto a fresh branch from main `97a7731475`, and its hooks were re-applied by hand:

- **Not re-landed:** the branch's `surface.ts` deck index (`nearestSegment`, `indexDeck`). Main's `LOCATE_BLOCK` index (`732d2b8331`) already answers the slow `GroundSurface.locate`, and leaving `surface.ts` alone keeps the default build byte-identical.
- `groundV2Caps.floorCapsNear` now takes main's `CrossingRuntime` records.

**Byte-identical with the flag off.** Ten priority cells were built with `buildCell`, and the full cell (stats excluded) was SHA-256 hashed both raw and through `compactCell`. The ten cells were `-1_-1`, `-1_1`, `-2_-2`, `-3_0`, `-4_-3`, `-4_-4`, `-5_1`, `0_-3`, `1_0` and `2_-1`, each at LOD 0 full, LOD 1 full and LOD 0 touch. The hashes were taken from `origin/main`'s tree and from this branch, both after the G2a hooks and after G2b. All 30 pairs were equal.

### Re-measured (49 ride-priority cells, LOD 0 and 1, caps on, shared machine at load 20–30 on 14 cores)

The bake uses the same 49 cells and the same options as round 2. It ran as 6 shards at LOD 0 and 4 at LOD 1.

| | Round 2 (2026-11-12) | Re-landed (2026-12-17) | Budget |
|---|---|---|---|
| LOD 0 total | 43.9 MB | 43.8 MB | |
| LOD 0 per cell p50 / p95 / max | 0.91 / 1.12 / 1.33 MB | 0.90 / 1.12 / 1.32 MB | p50 ≤ 1.1, p95 ≤ 1.5 |
| LOD 1 total | 13.6 MB | 13.5 MB | |
| LOD 1 per cell p50 / p95 / max | 0.29 / 0.36 / 0.43 MB | 0.29 / 0.36 / 0.43 MB | approved as is |
| Pose index, LOD 0, p50 / p95 | 2.70 / 3.29 MB | 2.69 / 3.28 MB | approved as is |
| GPU, LOD 0, p50 / p95 (tiled, u16) | 3.52 / 4.35 MB | 3.51 / 4.34 MB | 3–4 |
| Decode (gunzip + meshopt + tiles), pose build, pose query, LOD 0 p50 | 25.6 ms, 49 ms, 1.4 µs | 30.6 ms, 61 ms, 1.6 µs (load 20–30) | |
| Bake per cell p50 / p95, LOD 0 | 86 / 126 s | 100 / 154 s | |
| Bake per cell p50 / p95, LOD 1 | | 8 / 36 s | |

- **Seams:** all 79 neighbour pairs are bit-identical. That is 51,102 seam vertices at LOD 0 and 18,073 at LOD 1. `check-ground-v2 --dir=artifacts/ground-v2/staging` passes: the pin pair, both regression pairs and their five cells, with crack 0, overlap 0 and float p99.9 of 35–36 mm.
- **At the ten places** (`audit-ground-v2 --places`, 150 m windows, capped relief):
  - Float over 5 cm off the step lines is 0 m² at all ten (max 40–46 mm).
  - Poke-through, z-fight and crack are 0.
  - There are 116 thin strips, 3–43 per window, the same as round 2.
  - All ten print FAIL on the raw sliver count alone, as in round 2.
- **Whole cells, LOD 0:**
  - Poke-through and z-fight are 0. Crack is 0.75 m² in one cell (`1_0`), and 946 m² of shoreline sits within 5 cm of the water.
  - Float over 5 cm covers 17 m² over all 49 cells (max 70 mm).
  - Slivers: 323 k internal, 528 k edge, 9.7 k strip, of which 9.6 k are thin.
- **Whole cells, LOD 1:**
  - Poke-through and z-fight are 0.
  - Every cell has 25–80 m² of crack (2,182 m² in all).
  - Float over 5 cm covers about a fifth of each cell, with a p99.9 of 0.25–4.9 m. LOD 1 is baked at a 0.25 m tolerance with no step strips and no lattice refinement. Round 2 measured its bytes, not its float.
  - This is why the G2b runtime uses LOD 0 files only (below).

### G2b (2026-12-17): the worker skips its own surface

Measured in desktop Node (`bench-ground-v2-g2b.ts`, all 49 cells, load 20–30). Worker time per cell is the store input plus the build, the apply and the pose index; the time-to-first-ride-cell is the worker time of the start cell plus its fetches. Bytes sent are the BuiltCell arrays posted to the main thread, uncompacted (desktop).

| LOD 0, per cell | today | G2a (full build + swap) | G2b (skip + swap + pose) |
|---|---|---|---|
| Worker time p50 / p95 / max | 4.9 / 7.8 / 8.6 s | 5.1 / 8.1 / 10.0 s | **2.7 / 4.8 / 6.4 s** |
| `buildCell` alone p50 / p95 | 3.96 / 6.97 s | | **1.87 / 2.88 s** |
| Bytes posted p50 / p95 | 49.3 / 98.7 MB | | **29.8 / 41.4 MB** |
| Apply + pose index p50 | | about 0.1 s | about 0.1 + 0.05 s |

G2b adds one download per baked cell: the file, at 0.90 MB p50 gzipped. Every extract the cell's input reads is still fetched. The store input is unchanged; the roads, parks, water and decks it reads are still needed for the overlays.

**Look parity, G2b against G2a.** G2a is the look judged in the round 1–2 frames. G2b draws no triangle that G2a does not. The plan area G2a draws and G2b does not was sampled on a 0.5 m lattice:

- **Open water:** 41 k m² per cell at p50. It is mostly the land grid and fills running into the canals past the shore, where the shader's water mask cuts them anyway, so none of it can be seen.
- **Dry holes:** 9.5 m² per cell at p50, 23 m² at p95 and 530 m² over all 49 cells. Each one is a 0.5 m sample at a shore that the bake's water edge and the worker's water test place differently.
- **Raised fills:** 177 m² per cell at p50, 2.9 k m² at p95 and 40 k m² over all 49 cells. These are fills G2a drew more than 0.6 m above the baked surface. G2b draws the baked ground there instead.
  - The largest are OSM `square` fills in `0_0`, 4.6 k m² near local (665–770, 95–215), 1–3 m above the bake. That is around the Oosterdok and Prins Hendrikkade, 4.910 E 52.371 N.
  - There are also park and garden fills in `-1_-4`, `-5_1`, `-4_2` and `-5_-3`.
  - Deck tops are their own layer and are kept. Whether these spots read differently from the ride needs frames.

**Not done in this lane:**

- The Playwright frames run (`ground-v2-frames.spec.ts`). It needs the baked files served at `data/extracts/amsterdam/ground-v2/` and rebuilt worker bundles, and lanes neither write the extract tree nor commit bundles. The integrator copies `artifacts/ground-v2/staging/*.lod0.bin.gz` and `index.json` there, rebuilds the bundles, and runs `GROUND_V2_FRAMES=1` with and without `GROUND_V2_BEFORE=1` at the ten places plus the raised-fill spots above.
- The browser time-to-first-ride-cell, measured from `cellStats(key).groundV2` and the arrival timing in the frames run.

## The worker's own zone (2026-12-17b, lane ground-v2-reland-20261217)

The first frames run of G2b (`artifacts/ground-v2/frames-20261217/`) found seven regressions, all at bridge and viaduct abutments, deck edges, ramps and one tunnel trench. They were measured in Node with `ground-v2-cover.ts` before anything was fixed: each place's cells rasterised from above at 0.25 m, 120 m windows, every variant against the default build.

**Cause.** The bake knows the relief (with the register's floor caps) but not the decks, their ends and bank climbs, the cuts or the rail viaducts; that is G2c. The worker's surface stands on `surface.height`, `streetHeight` and `ground`, which lift it onto the decks and sink it into the cuts. Where they leave the relief, the loader's rule (drop a worker triangle within 0.6 m of the baked surface under it) fails:

- On a ramp or a deck end the road band lies 0–0.6 m over the relief. The loader dropped it and the baked ground showed, so the road stepped from the bake to the kept band along the 1 m coverage texels. That gave the grey sawtooth across the road (Amstelveenseweg, Radarweg), the spikes along the Haarlemmer Houttuinen wall foot, and the pale band where its ramp ends. That band is the worker's own deck top, which had lain under the dropped road band (`asphalt > deckTop` 109 m², `cycle > deckTop` 74 m²).
- Over the Oosterdok trench the baked surface lies at the relief over the cut, 1–3 m over the floor: 369 m² of tops moved up.
- Holes (white or sky through the ground) were baked triangles the swap counted as cover where the baked surface does not reach the worker's edge: 20 m² at the Amstelveenseweg deck's north edge.

G2a (the swap) causes nearly all of it. G2b (skipping the surface passes) adds a few holes: the land grid used to fill in under what the swap missed.

| Place (120 m window) | G2a hole / up / down m² | G2b hole / up / down m² | Fixed hole / up / down m² |
|---|---|---|---|
| amstelveenseweg-viaduct | 20.3 / 0 / 1.0 | 22.8 / 0 / 1.0 | 0.3 / 0 / 0 |
| overschiestraat | 0 / 30.1 / 85.8 | 0 / 30.1 / 170.2 | 0 / 0.1 / 0 |
| anthony-fokkerweg | 0 / 10.8 / 47.6 | 0 / 10.8 / 90.8 | 0 / 10.6 / 0 |
| radarweg-south-abutment | 1.8 / 0 / 5.4 | 2.6 / 0 / 5.6 | 1.7 / 0 / 3.1 |
| kranenbergpad-a10-abutment | 0 / 42.4 / 49.8 | 0 / 42.4 / 69.0 | 0 / 18.4 / 0 |
| oosterdok-raised-fill | 2.2 / 369.3 / 197.1 | 2.2 / 369.3 / 423.7 | 0 / 0 / 0 |
| haarlemmer-houttuinen-viaduct | 7.6 / 23.6 / 17.3 | 11.9 / 23.6 / 17.3 | 1.1 / 0 / 0.6 |
| piet-kranenbergpad | 0.3 / 0 / 11.9 | 0.6 / 0 / 12.1 | 0.3 / 0 / 0 |

The other four places move by under 1 m² in every column. "Up" left after the fix is the bake's surface standing over the worker's coarse land grid on embankment sides, where the bake follows the relief more closely (Kranenbergpad: relief 4.95, grid 4.54, bake 4.98). Layer changes elsewhere are the bake's BGT classes against the worker's OSM ones, such as `klinker > parking` at Sportparklaan, and are unchanged by the fix.

**The fix (`groundV2Keep.ts`).** Per cell:

- `v2OwnZone` builds a 1 m raster. It marks every texel where the worker's `height`, `streetHeight` or `ground` differs from the relief the bake used by more than 2 cm, or where a cut's floor holds. The test runs only near deck stations, in cut and cap boxes, and in each rail viaduct's block, which is always the worker's. It is sampled every 2 m and grown 2 m.
- `groundV2Keep` drops every baked triangle that touches the zone. `keep` is the zone plus what those dropped triangles covered, grown 1 m.
- The loader keeps every worker triangle that touches `keep`. `buildCell` builds its skipped passes only there: the land grid near `keep`, and the OSM, courtyard and open-ground fills that reach it, clipped to its box. The neighbours' fills count too, because the land grid is culled under them and a baked neighbour draws them only in its own zone.
- The pose index is built from the baked file without the dropped triangles, so the rider stands on the worker's surface in the zone.
- **The cell edge.** The full build draws each cell's fills whole, past its edge, and the neighbour relies on that overhang. That holds for a neighbour the worker builds (touch detail on the phone, LOD 1, a cell without a file), and for a baked one too: its file was baked from its own build, so it has no surface where a neighbour's fill reaches in. With the fills skipped, the gaps show. The Piet Kranenbergpad park south of the rail drew as water, with 3065 m² of holes in a 500 m window; the old G2b runtime had the same holes. The phone's touch-detail Overschiestraat cell showed white teeth along its edge: 36.7 m² of holes, the phone half of regression 2 (`--touch=-5_-3,-5_-2` in `ground-v2-cover.ts`). So a baked cell builds its own OSM fills, courtyards and open ground past its edge, plus one grid step inside it. The loader drops the inside strip under the bake. It keeps the part past the edge, and the outer part of a dropped triangle across the edge (`outsideRect`), lowered 5 cm (`V2_OVERHANG_SINK_M`) so that a baked neighbour's own surface wins where it has one. Holes after: 7.3 m² at Piet Kranenbergpad (500 m window), 0 at Overschiestraat and Lelylaan against touch neighbours. The land grid's overhang is not needed (measured: holes and tops the same without it). One trace of the bake's classification stays: in the bank north of the rail, the bake has BGT water where OSM has park, and the overhang's grass covers it only in part. A first try drew the neighbours' fills from the worker-built side instead. It closed the phone's teeth but left the park hole between two baked cells.

**Floor caps in the worker's relief.** Main's registered-decks lane (`872d87f416`) also turned on the register's floor caps in the worker's relief whenever `?groundV2=1` was set. Without the register's decks (`?dryWayDecks=registered` off), that sank the roads and rails drawn on the relief into each cap ring. For example, the A10 carriageway over the Overschiestraat dropped from 3.3 to −0.9 m, and the Piet Kranenbergpad A10 deck's track bed dropped 2.5 m. `?groundV2=1` no longer sets `floorCaps`; only `dryWayDecks: 'registered'` does. The bake's caps reach the worker as part of its own zone instead: `v2OwnZone` takes the cell's caps, `floorCapsNear` as the bake read them, and compares against the capped relief.

**Byte-identical with the flag off.** Twelve cells (`-1_-1`, `-1_1`, `-2_-2`, `-3_0`, `-4_-3`, `-4_-4`, `-5_1`, `0_-3`, `1_0`, `2_-1`, `0_0`, `-3_-4`) were each built at LOD 0 full, LOD 1 full and LOD 0 touch, and hashed both raw and compacted. The 36 hashes from `origin/main` `99c3f24b7e` and from this branch are equal.

**Frames 2026-12-17b** (`artifacts/ground-v2/frames-20261217b/`: `pairs/<project>-<place>.jpg` before and after, ride and air; `sheet-desktop-before-after.jpg`, `sheet-iphone-before-after.jpg`; `crops/` for the close reads; `node/` for the measurements). "Before" is `?groundV2` off. "After" is the fix with `?groundV2=1`. The two extra places are framed at 300° and 60°, as in the first run.

| Place | Desktop | Phone |
|---|---|---|
| piet-kranenbergpad | Same. The park south of the rail is grass again; the old runtime drew it as water. In the bank north of the rail, a wedge of the bake's BGT water stays. | Same |
| amstelveenseweg-viaduct | Same; no sawtooth and no gaps (regression 1) | Same |
| schinkel-jachthavenweg | Same | Same |
| overschiestraat | Same; no cracks at the A10 deck and no white line (regression 2) | Same; the old runtime's cracks, teeth and sunk caps are gone |
| sportparklaan | Same | Same (the ride frame is framed differently: a flake of the ride view) |
| anthony-fokkerweg | Same surface, with no holes (regression 3). The bake draws the parking rows' end islands as paving with kerb lines; that is G2a classification and unchanged from the old runtime | Same |
| vlaardingenlaan-naaldwijkstraat | Same | Same |
| lelylaan-delflandlaan | Same | Same |
| radarweg-south-abutment | Same; no jagged seam at the abutments (regression 4) | Same |
| kranenbergpad-a10-abutment | Same; no holes or specks of the old runtime (regression 5). The light-blue speck at the abutment top is main's own, also in the "before" frame | Same surface. Main's abutment speck shows in this "after" frame and not in "before" |
| oosterdok-raised-fill | Same; the trench floor is dark (regression 6) | Same |
| haarlemmer-houttuinen-viaduct | Same; no sawtooth at the wall foot and no pale band at the ramp end (regression 7) | Same |

The ride frame at Piet Kranenbergpad is unreliable. In 4 of 10 runs the camera settled on another pose, the Jan Wilsbrug looking north along the Stadiongracht, in "before" and "after" runs alike. Its air frame is the one to judge. A "before" frame once caught the Oosterdok trench half-loaded, with pale slabs; a fresh run with this branch, or with `origin/main`, draws it dark (`before-main/`, `before-branch/`: 13 pixels differ).

**Timing** (boot samples on a quiet machine: two runs each, the Sportparklaan place, `timing/`). "Old" is `origin/main`'s G2b runtime.

| | `?groundV2` off | old G2b | fixed |
|---|---|---|---|
| Desktop: boot to ready | 12.1–14.6 s | 11.3–12.5 s | 12.5–12.6 s |
| Desktop: first install | 10.1–13.7 s | 8.7–10.7 s | 9.2–10.9 s |
| Desktop: the place cell's build (`-5_-3`) | 2.5–2.8 s | 1.0–1.1 s | 1.3–1.5 s |
| Phone: boot to ready | 11.7–12.1 s | 11.7–12.2 s | 11.7–11.9 s |
| Phone: first install | 8.2–9.7 s | 7.7–9.6 s | 8.0–9.0 s |
| Phone: the place cell's build | 2.4–2.6 s | 0.9–1.0 s | 1.2–1.4 s |

The per-cell build in Node covers the 49 baked cells (`artifacts/ground-v2/scratch/time.mts`, a loaded machine). The full build takes p50 4.3 s. The old G2b takes p50 2.3 s. The fix takes p50 2.8 s and p95 4.2 s. Of that, the zone takes p50 0.2 s and p95 0.5 s, and the keep raster 0.03 s.

## G2c (2026-12-18, lane ground-v2-g2c-20261218): the bake on the worker's surface

**What the bake now constrains.** Before G2c the bake draped the relief (with the register's floor caps) and knew nothing of decks or cuts; the worker's own zone (`groundV2Keep.ts`) covered the difference. G2c bakes the worker's surface itself. A file baked this way carries `FLAG_WORKER_SURFACE` (8) in its GRD2 header.

- **Heights** (`groundV2Height.ts v2Heights`): the bake stands on `surface.height`, which already holds the continuous deck lifts (ramps, deck ends, bank climbs). Over that, the register's floor caps still apply (min(cap, height)).
- **Crossing records** (`groundConstraints.ts crossingConstraints`): every reviewed record's streetsUnder levels and deck rings, as `{ kind: 'cap' }` level regions. These give exactly the rings and levels `floorCapsNear` gives the bake (`groundConstraints.test.ts` pins it over the whole register), so the caps' constraint edges and abutment walls are unchanged.
- **Tunnel cuts** (`groundConstraints.ts cutConstraints`, OSM cuts and the register's slots and covered passages alike):
  - Each strip open to the sky is a `stations` level region on the cut's floor. Its ring (`cutOpenRings`) is a constraint edge, and its triangles have their own vertex copies (level + 4). The mesh therefore breaks exactly at the cut walls and the portal ends, and draws no strip there: the worker draws the walls and headwalls.
  - Where the cut lifts the land beside it, the region is a `relief` level region (level + 6): DIP_M behind each wall, a lid's length past each closed mouth, and a merged median (`tunnels.ts cutReliefRings`). Its outer edge gets a step strip where it meets the raw relief 1 cm or more apart.
  - A covered passage's roof is a `covered` region with its two ends as portals. It adds no break, because the ground runs over the roof at the lid. The passage floor under it stays the worker's (the own zone keeps every `coverFloor` texel).
- **Side heights.** Inside a floor region the bake uses the worker's own `cutFloor`; up to `CUT_PAD_M` (0.5 m) past it, the nearest open strip's floor. Inside a relief region it uses the worker's `ground` where `cutRelief` answers, and the padded answer within 0.5 m of that. Outside every region it uses `height`, except within 0.5 m of a cut, where it uses the raw relief. That padding is needed because the rings are offset at each station's mean normal, so they part from `locateCut`'s analytic strip by a few cm at a bend. The first 0_0 bake without the padding put a 3.7 m error along the IJtunnel ramp's bend.
- **The partition** (`groundPartition.ts`): `SurfaceBakeInput.regions` share the caps' index space (caps first, then regions). The level offset is 2 for a cap, 4 for a floor region and 6 for a relief region. Absent or empty, the bake is byte-identical to the one without (`groundPartition.test.ts`).
- **What the bake does not take.** Deck rings need no constraint: the lift in `height` is continuous. A deck's hole ranges (`streetHeight` under a deck) and covered passages stay in the worker's zone.

**Measured** (49 ride-priority cells, LOD 0, base `7a84233134` and G2c both baked on this machine at load 15–75 on 14 cores; files in `artifacts/ground-v2/base/` and `artifacts/ground-v2/staging/`, never in `public/`):

| LOD 0 | Base (relief + caps) | G2c (worker surface) |
|---|---|---|
| Total / p50 / p95 / max per cell | 43.9 / 0.905 / 1.119 / 1.329 MB | 44.7 / 0.922 / 1.135 / 1.347 MB |
| Bake per cell p50 / p95 | 72 / 118 s | 165 / 338 s (relief refinement reads `height` and the cut lookups) |
| Crack (whole cells) | 0.75 m² in one cell (`1_0`) | 0.75 m² in one cell (`1_0`) |
| Poke-through / z-fight | 0 / 0 | 0 / 0 |
| Float p99 (median / max of cells) | 29 / 31 mm | 29 / 31 mm |
| Float p99.9 (median / max) | 36 / 38 mm | 36 / 38 mm |
| Float over 5 cm / 10 cm, off step lines | 1,264 / 752 m² | 1,289 / 764 m² |
| Float max | 1.60 m | 1.97 m (inside a relief region where two lids meet: the worker's own `ground` jumps 0.6 m with no edge) |
| Seams | 2 of 79 pairs differ at 8 of 51,143 vertices | 2 of 79 pairs differ at 8 of 51,193 vertices |
| At the ten places: crack / poke / z-fight / float over 5 cm / thin strips | 0 / 0 / 0 / 36 m² / 119 | 0 / 0 / 0 / 38 m² / 119 |

G2c files are audited against the worker's surface (`groundV2BakeCell.ts bakedGround`), base files against the capped relief. A cut's floor-region rings count as step lines (`AuditInput.wallRings`): the worker draws a wall there. The 2 unequal seam pairs are older than G2c and are the same in the base (`-2_1 | -1_1` and `-5_-3 | -4_-3`). Two floor caps of a taper meet on the seam, and a 1-unit seam segment takes one cap on one side and the next on the other: 1 cm apart.

**The own zone: measured, not shrunk.** `v2OwnZone(input, caps, workerSurface = true)` is the G2c rule. A texel is the worker's own where `height` or `streetHeight` leaves the bake's surface by more than 2 cm, or where a covered passage's floor lies under it. Over the 49 cells (`ground-v2-zone.ts`):

| | G2a rule | G2c rule |
|---|---|---|
| Zone | 579,292 m² | 188,592 m² (−67 %) |
| Keep (zone plus the dropped triangles' cover) | 837,696 m² | 253,125 m² (−70 %) |
| Baked triangles dropped | 808,566 | 317,436 |

The top-down cover (`ground-v2-cover.ts`, 120 m windows, each variant against the worker build) shows the shrink is not safe yet. Entries are hole / up / down / lowest-surface-lifted, in m².

| Place | Base files, G2a zone | G2c files, G2a zone | G2c files, G2c zone |
|---|---|---|---|
| piet-kranenbergpad | 0.3 / 0 / 0 / 0 | 0.3 / 0 / 0 / 0 | 0.6 / 0.1 / 5.2 / 18 |
| amstelveenseweg-viaduct | 0.3 / 0 / 0 / 0 | 0.3 / 0 / 0 / 0 | 22.8 / 0.1 / 0.8 / 0 |
| schinkel-jachthavenweg | 1.1 / 0.1 / 5.7 / 0 | same | same |
| overschiestraat | 0 / 0.1 / 0 / 0 | 0 / 0.1 / 0 / 0 | 0 / 0.8 / 3.1 / 0 |
| sportparklaan | 0.7 / 0 / 0 / 0 | same | same |
| anthony-fokkerweg | 0 / 10.6 / 0 / 0 | same | same |
| vlaardingenlaan-naaldwijkstraat | 0.7 / 0 / 0 / 0 | same | same |
| lelylaan-delflandlaan | 0 / 8.4 / 0 / 1.1 | same | same |
| radarweg-south-abutment | 1.7 / 0 / 3.1 / 0 | 1.7 / 0 / 3.1 / 0 | 2.9 / 0.2 / 3.1 / 9 |
| kranenbergpad-a10-abutment | 0 / 18.4 / 0 / 0 | same | same |
| oosterdok-raised-fill | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 | 2.1 / 11.8 / 67.2 / 10 |
| haarlemmer-houttuinen-viaduct | 1.1 / 0 / 0.6 / 0.1 | 1.1 / 0 / 0.6 / 0.1 | 1.1 / 6.6 / 0.6 / 9.9 |
| overschiestraat-passage (G2c's) | 0 / 0.2 / 0 / 0 | 0 / 0.2 / 0 / 0 | 0 / 0.5 / 3.4 / 0 |
| kruislaan-under-gooiseweg (G2c's) | 0.2 / 0 / 0 / 0 | same | same |
| jan-van-galenstraat-deck (G2c's) | 0 / 34.1 / 10.4 / 0.4 | 0 / 34.1 / 10.4 / 0.4 | 0 / 36.2 / 11.2 / 0.4 |

G2c files under the G2a zone match the base at every place. The G2c zone regresses at 8 of 15 places. The bake matches `height`, but the worker draws more than one surface there:

- The land grid stays on `ground` under a deck, which the "lowest surface lifted" column shows.
- Street bands of a second road sit at `ground` over the Oosterdok ramp's floor. At (686, 104) in `0_0` the worker has asphalt at −0.93 m over the floor at −1.31 m. With the zone gone, the loader's covered rule drops it.
- The Amstelveenseweg deck's north edge has the holes the G2a zone was made for: large worker triangles dropped where the baked surface does not reach their far corner.

So the runtime keeps the G2a zone. The G2c zone is opt-in with `?groundV2=1&groundV2Zone=g2c` (`gameGround groundV2ZoneFlag`), and `--g2c-zone` in `ground-v2-cover.ts` and `bench-ground-v2-g2b.ts`. Shrinking it needs, per surface the worker draws (land grid, area fills, street bands), the same function the bake stood on. That rule is "own where `ground` leaves the bake under a deck or over a strip". Measured that way, it gives back most of the G2a zone.

**clipMeshAtCuts and the lids stay.** The worker still builds every overlay at a cut (bands, paint, rails, kerbs) and every cell without a baked file (LOD 1, touch detail, cells outside the baked set, `?groundV2` off), and all of those draw through `clipMeshAtCuts` and the lids. Retiring them would change the default build.

**Byte-identical with the flag off.** 36 priority cells (`-1_-1` … `0_-2`) were built with `buildCell` and hashed raw and through `compactCell`. The 72 hashes from base `7a84233134` (`artifacts/base-code/`) and from this branch are equal. `tunnels.ts cutRelief`'s new `pad` defaults to 0, and `?groundV2Zone` only reaches the worker with `?groundV2=1`.

**Commands.** `ground-v2-zone.ts` (the zone per cell, G2a against G2c), `audit-ground-v2.ts --cross` (LOD 0 beside LOD 1, below), and `GROUND_V2_DIR=<staging>` for the dev server (`server.ts`). That last one serves a staged bake as the extract's `ground-v2/`, so frames need no copy in `public/`. The frames spec takes `GROUND_V2_G2C=1` (adds the three G2c places) and `GROUND_V2_ONLY=a,b`.

Pose index, LOD 0, p50 / p95 (`bench-ground-v2.ts`, 49 cells): 2.70 / 3.29 MB on the base, 2.75 / 3.35 MB on G2c. GPU (tiled) 3.54 / 4.35 against 3.66 / 4.43 MB.

## LOD 1 (2026-12-18, the same lane): cracks closed, float not within budget

**Cracks.** LOD 1's arc simplification (Douglas–Peucker, 0.5 m) moved the water's outline, and the land beside it opened over the water's edge. Over the 49 cells that was 2,182 m², in every cell. Open water's outline (a piece of a hole group) now stays exact: its vertices are fixed in the simplification (`groundPartition.ts`). A second LOD 1 bug went with G2c: with caps and no step strips, every vertex took the bare relief while the refinement measured against the capped one. That bug was the 4.9 m float p99.9.

| LOD 1, 49 cells | Base | Now |
|---|---|---|
| Total / p50 / p95 / max per cell | 13.5 / 0.287 / 0.364 / 0.432 MB | 13.7 / 0.290 / 0.366 / 0.438 MB |
| Crack | 2,182 m², every cell | 1.25 m² in 2 cells (`1_-1`, `1_0`, on their west seam) |
| Shore within 5 cm of the water | 1,774 m² | 880 m² |
| Float p99 (median / max of cells) | 167 / 369 mm | 164 / 186 mm |
| Float p99.9 (median / max) | 255 / 4,876 mm | 246 / 484 mm |
| Float over 5 cm | 7.04 km² | 6.94 km² |
| Seams | 0 of 79 pairs differ | 2 of 79 pairs differ at 6 of 18,176 vertices (the caps' 1-unit seam segments, as at LOD 0: LOD 1 now has its cap walls) |
| At the ten places: crack / float over 5 cm | 7.25 m² / 0.136 km² | 0 / 0.125 km² |
| Pose index p50 / p95 | 0.99 / 1.23 MB | 0.99 / 1.23 MB |

**Float.** A float p99 under 5 cm takes a relief tolerance of about 5 cm, and the bytes go past the approved 0.36 MB p95. The curve on `0_0` and the largest cell `1_-2` (variants in `artifacts/ground-v2/variants/l1*`, refinement rounds 4):

| Tolerance | `0_0` bytes, float p99 | `1_-2` bytes, float p99 |
|---|---|---|
| 0.25 m (today) | 0.244 MB, 179 mm | 0.366 MB, 154 mm |
| 0.12 m | 0.308 MB, 98 mm | 0.426 MB, 93 mm |
| 0.08 m | 0.366 MB, 71 mm | 0.484 MB, 67 mm |
| 0.05 m | 0.468 MB, 48 mm | 0.590 MB, 46 mm |
| 0.05 m, 1 m simplification | 0.475 MB | 0.594 MB |

The relief's own detail is the cost. At 0.05 m, `0_0` takes 23 k Steiner points and 21 k refinement points against 8 k and 0.8 k at 0.25 m; the partition's own vertices hardly change. Simplifying the arcs harder does not help. LOD 1 options are unchanged, and the worker still uses LOD 0 files only. Wiring LOD 1 waits on David: either raise the LOD 1 budget to about 0.6 MB p95, or accept a float p99 of about 15 cm at 1 km.

**LOD 0 beside LOD 1** (`audit-ground-v2.ts --cross`: each of the 79 pairs both ways, sampled every 16 u16 units along the side). The two sides share no vertices: LOD 1's seam grid is 8 m, it has no kerb band stops or step levels, and its tolerance is 0.25 m. 31 % of the samples differ by over 2 cm in both the base and G2c (169,608 of 545,928 now), with a maximum of 1.88 m (6.10 m in the base). No sample has surface on one side only. This matters only once LOD 1 files are drawn.

**Covered passages inside the ring** (`ground-v2-cover.ts --covered`; scope cut to the A10 ring 2026-12-18). Entries are hole / up / down m², in each place's 120 m window.

| Passage | Base files | G2c files (G2a zone) | G2c zone |
|---|---|---|---|
| overschiestraat-underpass | 0 / 0.2 / 0 | 0 / 0.2 / 0 | 0 / 0.6 / 3.6 |
| parnassusweg-cycle-underpass | 0 / 7.1 / 0 | 0 / 7.1 / 0 | 0 / 10.1 / 0.1 |
| kruislaan-under-gooiseweg | 0.2 / 0 / 0 | 0.2 / 0 / 0 | 0.2 / 0 / 0 |
| ringdijk-cycle-underpass-under-rail | 1.3 / 49.4 / 1.8 | 1.3 / 49.4 / 1.8 | 7.1 / 50.2 / 3.4 |

The bake does not retire the lids or `clipMeshAtCuts` yet. It runs the ground over a covered roof as one sheet: the worker's `ground`, lifted to the roof's top, which is what the lid plateau is. The mouths are constraint openings, because the open strip's floor region ends at the portal station. The passage under the roof is still the worker's: its floor, walls and soffit, the cycle band draped on `coverFloor`, and the street over the roof drawn on the lid. The remaining steps:

1. A second sheet in the bake for the passage floor under each `covered` region, with the portal edges as the openings.
2. A loader rule that picks the nearest sheet below a worker triangle, not the one surface.
3. A relief over the roof that follows the embankment (the street's plateau across, tapering to the raw relief), not a flat lid.
4. Then, behind `?groundV2=1`, skipping the worker's lids, its cover drape and `clipMeshAtCuts` in baked cells.

Frames: `artifacts/ground-v2/frames-20261218/` (`base-*` against `after-*`, desktop and iphone, ride and air at the 12 places plus `overschiestraat-passage`, `kruislaan-under-gooiseweg`, `parnassusweg-passage` and `jan-van-galenstraat-deck`). The surfaces are the same. The largest differences are load flakes: the Kruislaan "before" air frame caught the roads unloaded, and the Sportparklaan ride frame is framed differently.
