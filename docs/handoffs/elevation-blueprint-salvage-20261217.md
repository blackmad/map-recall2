# Elevation blueprint salvage (archive, 2026-12-17)

This branch (`lane-archive/elevation-blueprint-salvage-20261217`) is an **archive of salvaged code**. It is based on
origin/main 97a7731475 and adds only `src/canalRecall/elevationBlueprint/` plus this note. Nothing here is wired into
the game, the build, the bundles or the test scripts, and nothing imports it. It is not meant to merge as it stands.

## Where it came from

- Source branch: `lane/elevation-blueprint-20261203` (local only, on David's Mac), tip `6c8fc6b508b2c48f94c40f3043ddba1c434e8081`.
- 90 commits, 2026-12-03 to 2026-12-07 (+ one "WIP preserved" commit on 12-10), 89 of them without a Claude trailer
  (Antigravity work). Forked from main at 3de99da9fe (2026-12-02); 1,305 commits behind origin/main on 2026-12-17.
- Copied with `git checkout lane/elevation-blueprint-20261203 -- src/canalRecall/elevationBlueprint`, unchanged.

## What each salvaged file is for

| file | lines | purpose |
|---|---|---|
| `types.ts` | 567 | `ElevationBlueprint` / `FacadeBlueprint` schema: a block face described by direct coordinates (plots, storeys, bays, openings, gables, retail hosts) instead of ratio flags |
| `lint.ts` | 1,301 | `lintBlueprint()` + `autoRepairBlueprint()`: pure-math invariant checks (blank ground floor, no door, overlapping openings, pier/spandrel clearance, cramped 4th floor, retail rhythm/margins/datum alignment, …) and deterministic repairs |
| `lint.test.ts` | 1,257 | node:test suite for the linter and the grammar rules |
| `windowPlan.ts` | 868 | storey-stack + bay-lattice window planner, the Amsterdam window vocabulary (roeden, top-transom, bel-etage, …) |
| `geometry.ts` | 2,881 | low-poly 2.5D builder for a blueprint: walls cut on an opening grid, gables (neck/bell/spout), cornices, dormers, erkers, stoops/portieken, jack-blocks, brick arches ("Amsterdam grammar") |
| `retailGeometry.ts` | 520 | recessed shopfront builder (winkelpui, fascia, shop doors) |
| `compile.ts` | 783 | blueprint + 3DBAG facts → `chunk.glb` + ground-floor draws, on the street-chunk output contract |
| `blueprint.test.ts` | 174 | compile/GLB-quality tests |
| `cvExtract.ts` | 519 | pure-CV strip reader (sharp). Kept only because `index.ts` exports it; it belongs to the superseded extraction pipeline |
| `index.ts` | 4 | re-exports |

## Left out, and why

- The photo-to-blueprint pipeline under `scripts/elevation-blueprint/` (SegFormer / YOLOE / GroundingDINO extraction,
  fine-tuning, benchmarks, Opus polish, Fable critic and "monotonic grind" loops): superseded by main's approach
  (rectified panoramas per front, register text per house, `houseShells` roofs), needs Python ML deps and paid LLM runs.
- `yoloe-11l-seg.pt` (71 MB model weights) at the repo root.
- Generated per-house JSON for 9 demo faces (`scripts/block-face/faces/*`) and `scripts/elevation-blueprint/blueprints/*`.
- The House-by-House Review studio (`scripts/elevation-blueprint/demo/review.*`); it is still on the local source branch.
- The branch's change to `src/canalRecall/kitRetail/cornerShop.ts` (would conflict with main).

## Tests

On 2026-12-17, against origin/main 97a7731475:
`node --import tsx --test src/canalRecall/elevationBlueprint/*.test.ts` → **27 tests, 27 pass, 0 fail** (~1.3 s).
The imports it needs from main (`buildingRecipe`, `streetChunks`, `groundFloor`, `landmarks`, `scripts/canalhouse-recipes`,
`scripts/audit-glb-quality.ts`, `scripts/landmarks/material-soup.ts`) still resolve.

## AGENTS.md rules the branch added (not applied to AGENTS.md)

- **Holistic pipeline fixes.** When a specific building bug is reported
  (wrong floor count, window style, ground-floor layout, trim, or scale),
  treat it as a systemic pipeline defect: diagnose the root cause in
  extraction, prompt/schema, window-plan/lint, or geometry, fix it at the
  pipeline level with a guard/test, and re-run the pipeline across all
  affected streets. Verify the flagged building passes from pipeline output
  itself rather than hand-patching individual `blueprint.json` files.
- **Window vocabulary & 3D verification.** Match each facade's real window
  glazing-bar style (slim ~3 cm cream timber *roeden* for 6/9-pane canal
  houses, clean `top-transom` for 1880s Oud-West, etc.) rather than falling
  back to heavy T-sashes or sub-pixel hairlines. Verify fine recessed details
  (vertical glazing bars, architraves, true aspect ratio) in a single-camera
  3D render, not only in multi-angle `medianFuse` 2D strips.
