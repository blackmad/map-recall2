# Lane: pinned poses and the baseline (Step 0)

- Worktree `/Users/blackmad/Code/map-recall2-worktrees/depth-poses-20261211`, branch
  `lane/depth-poses-20261211`, port 4731. Model: Sonnet.
- Rules: `lane-depth-common-20261211.md` in this folder. Plan: `depth-and-row-colour-plan-20261211.md`.
- Your files: `scripts/perf/framePoses.ts`, `scripts/look/crispSpots.ts` (add two poses only),
  new `tests/e2e/street-depth.spec.ts`, new `scripts/look/streetDepthMetrics.ts` with its test,
  new `scripts/look/street-depth-page.ts`.

## Why

David's first-person frame on Brederodestraat looks flat beside the real street. Every later lane is
judged at these two poses, so they must be pinned, repeatable and measured before anything changes.

## The poses

| Name | Lat, lng | Heading | Eye |
|---|---|---|---|
| `brederode-25-wsw` | 52.36180, 4.86645 | 254° | first person, the rider's eye height |
| `brederode-67-wsw` | 52.36133, 4.86456 | 249° | same |

David rides in first person looking along the street; his shot shows both rows, the road, and the sky
between them. Match that framing (pitch and field of view as the game's first-person camera gives them);
do not use the chase camera.

## Steps

1. **Find the existing machinery; do not rebuild it.** `tests/e2e/baked-fabric.spec.ts` and
   `bridge-houses-frames.spec.ts` hold a pose with `openRoute`, `teleportRider` and `settleWorld`.
   `npm run house:frames` (`scripts/house-frames/frames.ts`, `docs/house-line.md` §7) already draws the
   game's first-person frame beside the city panorama cut to the same pose. Reuse its panorama lookup
   and cut for the reference image.
2. **Register the two poses** in `scripts/perf/framePoses.ts` and `scripts/look/crispSpots.ts`.
3. **`tests/e2e/street-depth.spec.ts`.** For each pose: load the ride at the pose, settle the world, hide
   the HUD if a helper exists, save a PNG at device scale factor 2, and save a JSON of what the engine
   was doing: quality tier, governor notch, pixel ratio, zoom and pitch, whether the shared frame's
   shadows are on, the shadow caster count (`_sharedFrame.stats.shadowCasters`). Two env inputs:
   `DEPTH_FLAGS` (a query string appended to the URL, so later lanes pass `wallRuns=1` and so on) and
   `DEPTH_OUT` (output folder under `artifacts/depth/`). A second capture per pose with the buildings
   hidden gives the facade mask (the pixels that change), as `tests/e2e/mood-shots.spec.ts` does.
4. **`scripts/look/streetDepthMetrics.ts`** (pure, Node, unit-tested): from a frame and its facade mask,
   over facade pixels only: darkest-5 % luma, local luma spread (standard deviation inside 32 px tiles,
   median over tiles), mean luma; plus the whole frame's mean luma. Run the same function on the
   panorama cut with the same mask and say in the report that the mask is approximate there.
5. **Baseline on main, no flags.** Run the spec, then once more with `shadows=0`. Report per pose:
   - tier, notch, pixel ratio, shadows on or off, caster count;
   - the pixel difference between the shadows-on and `shadows=0` frames (share of pixels that move by
     more than 6 luma, and where: road, left row, right row). David's own frame shows no visible cast
     shadow; this tells us whether they were drawn at all.
   - the three metrics for the game frame and for the panorama.
6. **`scripts/look/street-depth-page.ts`** writes `artifacts/depth/<name>/index.html`: for each pose the
   panorama cut and the game frame side by side at full size (click to open large in a lightbox, not a
   new window), the numbers below. Later lanes call it with a before and an after folder; build it to
   take two or three frame folders.

## Not yours

Colour-family counts per street (the row-colour lane measures those from data). Any change to how
anything is drawn.

## Hand back

The SHA first, as soon as steps 1–3 work, so the other lanes can merge your spec; then the baseline
table and the page. Copy the baseline folder to `_pruned-sheets/depth-20261211/poses/`.
