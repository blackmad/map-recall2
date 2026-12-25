You are modelling one real building for a cycling game, as TypeScript that emits geometry. Work only in this repository checkout.

Write the file scripts/landmarks/dongestraat-8-dintelstraat-7-builder.ts (it holds a stub now). Change no other file. Do not run git or any command.

Read first, completely:
1. trial/agy/dongestraat-8-dintelstraat-7/FACTS.md : plan, heights, how the photos are laid out
2. EVERY image in trial/agy/dongestraat-8-dintelstraat-7/rect/ and trial/agy/dongestraat-8-dintelstraat-7/photos/, and aerial-north-up.jpg. Open them as images and look closely.
3. scripts/landmarks/masonry-front-kit.ts and scripts/landmarks/shell-front-kit.ts : the pieces you build with
4. scripts/landmarks/wognumerplantsoen-2-builder.ts : a finished model you made earlier, after our corrections. Copy its way of making walls, windows and roofs: glazing bars only 3 cm deep that touch the glass, wall openings cut 6 mm deeper than the glass (REVEAL_BEHIND_GLASS), window frames shallower than they are wide.
5. docs/MODELING-GUIDE-antigravity.md sections 3 and 7

The goal: somebody who cycles past every day recognises it at once. Likeness to the photos is the only bar.
- First get the masses right: every block, tower, chimney, step back and overhang at its own height and place.
- Then read each window, door, band, sign and pipe off the flat photos in metres: position, width, sill, head, number of panes across and up. Do not guess and do not space evenly when the photo is not even.
- Every opening is a Hole cut into its wall, with glass set back, frame, real glazing bars, and the sill or lintel the photo shows.
- At the top of the builder write a comment, per wall, saying what you read and from which photo. A wall no photo shows stays simple: write "no photo" beside it.
- Every block is closed: walls on all visible sides, a roof, a coping. No gap may show sky between a wall and its roof, and no wall may lie in the same plane as another surface.
- Do not model plants, bikes, fences on the street, trees, lamps or neighbours.

Rules the checks enforce:
- Colours are names: only the ones listed at the end of FACTS.md.
- Flat parts must stand at least 5 cm in front of what is behind them, or they flicker. Use Front.box, slab, band and run for trim, never a sheet in the wall plane.
- Nothing hangs in the air, no part pokes through a roof. An opening must not lie behind another body.
- A front that hangs in front of a wall or a thin wall must not have an opaque back face right behind its glass: leave the wall behind the glass open or set it at least 0.3 m back, with `dark` there.
- A roof slab ends 5 cm inside the outer face of its walls, never in the same plane. No wall goes lower than y = -0.48.
- Window glass is always the colour `glass`; `dark` is only for door leaves and deep openings.
- `slabWall` is 0.35 m thick towards the inside.
- Under 25,000 triangles.
Export exactly: export function buildDongestraat8Dintelstraat7(b: BuildingTools). Clean TypeScript, small named functions, comments in plain English. When the file is written, stop.
