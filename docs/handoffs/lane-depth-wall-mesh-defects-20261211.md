# Lane F (depth round, 2026-12-11): wall mesh defects on ordinary buildings

Brief from the integrator of `integrate/depth-20261211`, saved verbatim in substance.

Four visible faults in the generated wall mesh and its texture mapping, each to be found city-wide by a
census, fixed at the cause, and pinned as a regression.

## Where the lane works

- Worktree `map-recall2-worktrees/wall-mesh-defects-20261211`, branch `lane/wall-mesh-defects-20261211`,
  based on `integrate/depth-20261211` at 1c55cde907. Dev port 4354. `node_modules` linked; never `npm install`.
- `/usr/bin/git` for every git command. Commit with the pre-commit hook on (tsc, ~10 min). Never
  `--no-verify`. No push, no merge.
- Not the lane's: `game.js`, `index.html`, `package.json`, lockfiles, `TODO.md`, `HISTORY.md`, generated
  bundles, published data.
- `threeBuildingMesh.ts`: stay out of the shop/ground-floor path and do not reflow the single long
  `wallExtraContexts.push({…})` line. `bayTextures.ts`, `modernFacades.ts`, `look/wallFamilies.ts` belong to
  Lane E (wall surface); a change to a painted cell goes to the integrator first. Do not reorder the
  `Openings` type in `threeBuildingFeatures.ts`.

## The four faults

1. **787e77e4 "slant", pand 0363100012157681.** Glazing bars of a painted window bend on the quad diagonal
   while the 3D frame stays straight. Hypothesis: a non-rectangular wall quad with rectangle uv, so the two
   triangles carry different affine maps. Fix: uv a single affine function of position on the wall plane.
   Check `layer`, tint and per-vertex storey data too.
2. **374b9ece "gap in wall", pand 0363100012237230.** Vertical dotted crack through upper wall and shopfront at
   a footprint vertex. Test: T-junction between split and unsplit segments; one-sided miter/inset; shop and
   wall ending on different x. Fix so adjoining segments share edge vertices exactly.
3. **4bc14dee "horizontal line", pand 0363100012237254.** Pale course line ~0.8 m up a yellow-brick wall.
   Find what draws it; compare with the city panorama; keep it if real, else report the rule and how many
   buildings, and propose the rule change (painted cell is Lane E's).
4. **Top-storey window heads hidden by the eaves band** (storefront carriers on Kinkerstraat, above Mr Gyoza
   and Abyssinia). Decide whether the band depth or the window placement is wrong and fix that one. No
   opening count may change.

## Method

- Reproduce each in Node first (`meshBuildingFor`, census tools in `scripts/look/`), show it in numbers.
- City-wide census per cause (all building-facts tiles or ≥20 spread tiles). Accept on census → zero or an
  explained remainder.
- Fix in typed code; a unit test per fault (fails before, passes after); pin each note's pand id by name.
- Bug fixes, no flag. Report row hash (`npm run house:row-hash`), buildings that change triangles/uv,
  triangle counts before/after on three tiles, and that extras chunks, opening counts and wall colour do not
  move.
- Checks: `test:three-buildings`, `test:look`, `test:facade-extras`, `test:coplanar-surfaces`, `check:rows`,
  `test:fit-golden`, `test:canal-game-structure`.
- Browser frames last: four bundles, `tests/e2e/street-depth.spec.ts` via `/tmp/canal-pw.sh` on PW_PORT 4354
  with `DEPTH_POSES`, `DEPTH_OUT`, `DEPTH_FLAGS=world=live`. Add the three note poses to
  `scripts/perf/framePoses.ts` `DEPTH_POSE_DEFS` and `scripts/look/crispSpots.ts` `DEPTH_CRISP_SPOTS`.
  Frames to `_pruned-sheets/depth-20261211/wall-mesh/<before|after>/<pose>/frame.png` with crops. Restore
  committed bundles afterwards; stop the dev server by PID.

## Machine and data rules

Open data only; city panoramas; repo URL as User-Agent contact. Attach the panorama cache with
`_integrator-tools/pano-cache-attach.sh` before any fetching run. Under 15 GB free start nothing. At most
four workers, one heavy job.

## Reporting

First the cause of each fault with Node evidence and census counts (before fixing anything needing a
ruling), then SHAs, fixes, census before/after, what moves, tests, frame folders, and brief errors.
