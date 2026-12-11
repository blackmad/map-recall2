# Lane B2: baked contact shade on generic houses

- Worktree `/Users/blackmad/Code/map-recall2-worktrees/contact-shade-20261211`, branch
  `lane/contact-shade-20261211`, port 4735. Model: Opus.
- Base: `integrate/depth-20261211` (poses spec, row colour behind its flag) with `integrate/20261206`
  merged in (the other integrator's unpushed round, which changed `facadeExtras.ts`,
  `facadeOrnaments.ts`, `facadeLayout.ts` and three expressions in `threeBuildingMesh.ts`).
- Rules: `lane-depth-common-20261211.md` in this folder. Plan: `depth-and-row-colour-plan-20261211.md`, B2.
- Your files: new `src/canalRecall/wallShadeGrid.ts` with its test; `threeBuildingMesh.ts` (the wall
  quad writer only); `facadeExtraCore.ts`; `facadeExtras.ts` and `facadeOrnaments.ts` (registering
  shade and adding soffits only, no change to which parts a wall gets or where they sit);
  `engine/workerPool.ts` (flag list); tests.

## Why

Generic houses are flat quads with a few proud boxes (cornice, sills, lintels, balcony slabs, bay
windows). Nothing darkens where one surface meets another. The sun shadow map cannot do it: its
`normalBias` is 0.25 m and a texel is 10–16 cm, and the baseline measured that the house rows change on
0.05–1.6 % of their pixels with shadows off (`_pruned-sheets/depth-20261211/poses/`). In the city
panorama at the same pose every cornice, balcony and doorway carries a dark crease. That crease is most
of what makes a front read as solid.

Screen-space ambient occlusion was considered and left out (frame cost, shimmer). This lane bakes the
shade into the near chunk's vertices, so it costs nothing per frame and looks the same on every tier
and in the Node sheets.

## Step 1: measure and prototype in Node

1. Confirm, with a test or a probe, that the lit facade path multiplies the cell by `tint.rgb` and
   ignores `tint.a` (so shade must go into `tint.rgb`), and find the one place wall quads are written
   in `threeBuildingMesh.ts` (upper, ground, door, parapet pieces).
2. Count on the near chunk at `brederode-25-wsw`: walls, wall quads, extras triangles, and how many
   extras boxes project 0.3 m or more (crown parts, balcony slabs, bay windows, canopies, galleries).
3. Draw one house in Node (`src/canalRecall/nodeFrame` or the house sheet renderer; first passes are
   Node, `docs/house-line.md` §8) with a hand-set crown band and base band, to see the gradient before
   building the general thing. If a tint gradient across a split wall quad shows a seam or a texture
   shift, stop and report: the approach depends on it being seamless.

## Design (integrator's; change it only with a measured reason)

**A. The wall shade grid** (`wallShadeGrid.ts`, pure, unit-tested). Input: a wall piece's extent
(along-wall length, bottom and top height) and a list of shade terms. Output: a rectilinear grid of
vertices (along, height, shade) and triangles covering the piece exactly, with breakpoints at every
term's edges. The mesher maps each vertex to position and uv by the same linear rule the single quad
uses, keeps `layer`, and multiplies `tint.rgb` by the vertex's shade. With no terms the output is the
single quad, in today's vertex order, so off is byte-identical. A rectilinear grid has no T-junctions,
so no cracks. Terms:

| Term | Where | Shade |
|---|---|---|
| Crown, wall facing away from or side-on to the sun | top of the top storey, under any crown part or eaves | 0.66 at the top edge, rising to 1 over 0.45 m |
| Crown, sun-facing wall | same | 0.62 down to the cast line `h = out × tan(40°) ÷ max(cos Δ, 0.25)`, capped at 1.2 m, where `out` is the crown's projection and Δ the angle between the wall's normal and the sun's azimuth; then to 1 over 8 cm |
| Base | bottom of the ground piece | 0.86 at the pavement, 1 at 0.5 m |
| Under a projection (balcony slab, gallery, bay window or erker, door canopy, entrance slab) | the wall below it, its width plus 5 cm soft sides | 0.66 at its underside, 1 at `min(0.9 m, 1.2 × out)` below; sun-facing walls use the cast line as for the crown |

Take the sun from `rendererShared/lightRig.ts` (`SUN_DIRECTION`, azimuth 215°, elevation 40°); nothing
else may hold a sun direction. Terms combine by the minimum. Put every number above in one exported
constants object.

**B. Registering the terms.** `ExtraSink` gains a way for a component to register a shade rectangle on
its wall when it draws a part that projects 0.3 m or more. The wall writer needs the terms before it
writes that wall's quads; choose the order that changes least (plan the extras first, or register in a
first pass), and say which you chose. Components that draw no projecting part register nothing.

**C. Undersides.** `ExtraSink.box` draws front, two sides and top. From the street a rider looks up at
balconies, canopies and bay windows and sees no underside. Under the flag, a box whose bottom is above
2.2 m and that projects 0.3 m or more gets a bottom face, coloured at 0.68 of its own colour. `FlatTri`
gains an optional `ao` factor folded into the colour (the lit path has no other channel for it); the
faces of a box that meet the wall at a re-entrant corner take 0.85. Count the added triangles against
`EXTRA_BUDGET` and report; do not let the added faces push another part out of the budget (they are
accounted outside it, with their own cap, or the result changes which parts a wall gets).

**D. Strength knob.** `?contactShade=1` turns it on (default off in this lane). `?contactShadeK=<0..1.5>`
scales every term's darkening (1 = the table), so one page can show three strengths. Forward both to
the building worker.

Near chunk only. The baked shells and the far tier are untouched; say what the hand-over at the detail
ring looks like (a 0.45 m band at 220 m should be about a pixel).

## Checks

`npm run test:facade-extras`, `npm run test:three-buildings`, `npm run test:coplanar-surfaces`,
`npm run check:rows`, `npm run house:row-hash` with a row file (it does nothing without `--rows`; the
row-colour lane used `_pruned-sheets/depth-20261211/wall-runs/brederode-row.json` and compared the
branch with the flag off against the base code: 0 pands may differ), `npm run lint` on your files.

## Hand back

- Step 1's counts, and the Node prototype image.
- Frames through `tests/e2e/street-depth.spec.ts` at `brederode-25-wsw` and `brederode-67-wsw`:
  off, `contactShade=1`, and `contactShade=1&contactShadeK=0.6` and `1.4`. Add one pose on a street
  whose generic fronts carry balcony slabs or bay windows (find one with the extras usage hook; say
  where), because Brederodestraat's generic fronts have few projecting parts.
- Near-chunk triangles and vertices at each pose, off and on.
- Mean facade luma off and on (the frame must not get darker overall by more than 3 %).
- What a rider sees that is new, in three lines, and what still has no shade.
