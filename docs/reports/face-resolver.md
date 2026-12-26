# No two faces on one plane: the face resolver for building models

25 December 2026. Steps 2 and 3 of the plan against gaps and flickering surfaces (rule 6 "no two faces on one plane", rule 9 "depth holds at 200 m").

## What flickers, and how much

Two faces of different materials that look the same way and lie on one plane, or a centimetre or two apart, cannot be put in order by the graphics
card, so the picture flips between them as you ride past. `auditZFight` in `src/canalRecall/landmarks/geometryAudit.ts` measures the visible part.

The count of 15,511 m2 in 253 models in `geometry-audit-baseline.json` is out of date: the models that led that list measure zero today. Measured
again on 1,907 models (1,496 landmarks, 411 ordinary buildings): 20,462 m2 in 961 models, 476 of them over the 0.5 m2 limit. The worst 100 hold 80 %.

After landing group 13 the list was measured again, before the check was on main: 468 of 1,973 models over the limit, 19,042 m2.

Two faults in the measure itself were fixed on the way:

- a patch could mix pairs of one material (which cannot show) with pairs of two; they are now counted apart;
- the distance was the mean over a triangle's three corners, so a 60 m rail over a short wall panel was measured metres away from where the two
  overlap. It is now taken at the overlap.

## How far apart is enough

`scripts/landmarks/depth-probe.ts` draws two sheets a set distance apart with the game's own near and far planes and finds the smallest distance that
holds, looked at straight on, at 45 and at 75 degrees (24-bit depth, 1440 x 900):

| near plane | 50 m | 100 m | 200 m | 400 m |
|---|---|---|---|---|
| 0.172 m (first person) | 0.75 cm | 1.5 cm | 3 cm | 15 cm |
| 0.3 m | | | 2.5 cm | 10 cm |
| 0.5 m | | | 2.5 cm | 5 cm |
| 1.0 m | | | 2.5 cm | 5 cm |

So 3 cm holds at 200 m with today's camera, and no change to the camera is needed. A stored file rounds its corners by up to 4 mm, so the resolver
works to 3.4 cm there. Not measured: phones, which may have a coarser depth buffer.

## What the resolver does

It runs last on an export, on the corners as they are stored (`scripts/landmarks/resolve-file.ts`):

1. **Small parts move out** (`sheetSpread.ts`). The front of a pane, frame, band or sign moves out just far enough to stand 3 cm clear. A sheet moves as
   a whole, a block grows deeper, and what is mounted on it moves along. At most 10 cm, and never into something in front of it.
2. **What is left is cut** (`faceResolver.ts`). The face that ends up behind is cut away where the other covers it. Faces are cut one at a time against
   what is left of their rivals, so a spot can only lose a face while another still covers it. The edge runs a few millimetres under the face that
   stays, and an open slot is closed with a strip.
3. **It is proven.** A result counts only when the audit reads at most 0.5 m2 of flicker, a depth picture from 13 sides finds no hole, a look
   straight at each of the eight largest walls finds nothing painted over (a material that stood behind another and now shows), and no opening count of `check-glb-openings.ts`
   is higher than before. An installed landmark also has to stay within its size budget (`model-budget.ts`) and its share of sticker
   windows (`check-window-stickers.ts`). If the first attempt fails, others are tried. A result that fails is not kept.

When moving a front makes a window read worse, that front stays where it is and the wall is cut behind it instead; a place that still reads wrongly holds more of what is around it,
for up to four rounds. The hole test looks again at a suspect spot with 2 cm pixels, passes over surfaces that only moved, and finds thin bars that vanished.
With this 339 of 370 remaining models pass.

Which of two faces on one plane stays is decided over the whole surface, not triangle by triangle. Painted letters stand 3 to 5 mm in front of their
board, and rounding tilts and shifts their small triangles by as much; the sign of the Kesbeke shop lost parts of its letters that way, in a result
without flicker or holes. The check on painted-over surfaces was added because of it, and also caught the Tobacco Theater.

When two faces lie on exactly one plane, the smaller stays, with one exception: on an upright plane a material that mostly covers slopes (a roof) gives way to one that
mostly stands upright (a wall). Before that rule the end of a roof slab showed as a wedge of slate across a brick wall of the Amsterdam Dungeon. The proof cannot see
this, because neither face stood behind the other. Compare pictures of every model in a group, cropped to where they differ most.

A front that was moved out is not cut as well. A stored file rounds it back by a millimetre or two, and the first version then cut the wall behind it
too: Symphony gained 10,700 triangles for 232 m2 of flicker, now 100. Moving costs nothing; only what cannot move is cut.

## Where it runs

- `build-manual-landmarks.ts`, and the installers of the large and the recipe houses, on every model they write.
- `npm run check:model-flicker` holds every shipped model to the limit. The models that still flicker are listed in
  `scripts/landmarks/model-flicker.known.json`; that list only shrinks, and a model outside it has no allowance.
- `node --import tsx scripts/landmarks/resolve-models.ts --id=<id> --write` runs it on a shipped file.

## Not covered

- Walls wound inside out on two-sided materials. "In front" is read from the winding, so their windows move into the wall. Valley is the only large case found among 170 models
  (2,008 m2 of window on the measure; the next is 7 m2 in the group of 69); `check:blank-walls` catches it.
- Street fronts (`models/ordinary-buildings/chunks/`) and the buildings generated from the tiles have their own path (`coplanarSurfaces.ts`).
- The simplified far models (`.lod1`, `.lod2`) are made from the resolved file but not resolved themselves.
- Overlaps between two neighbouring models.
