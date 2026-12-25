You are modelling one real building for a cycling game, as TypeScript that emits geometry. Work only in this repository checkout.

Write the file scripts/landmarks/purmerweg-116-builder.ts (it holds a stub now). Change no other file. Do not run git.

Read first, completely:
1. trial/agy/purmerweg-116/FACTS.md : plan, heights, how the photos are laid out
2. EVERY image in trial/agy/purmerweg-116/rect/ and trial/agy/purmerweg-116/photos/, and aerial-north-up.jpg. Open them as images and look closely.
3. scripts/landmarks/masonry-front-kit.ts and scripts/landmarks/shell-front-kit.ts : the pieces you build with
4. scripts/landmarks/huis-marseille-builder.ts : an example of style and of a sash window with small panes
5. docs/MODELING-GUIDE-antigravity.md sections 3 and 7

The goal: somebody who cycles past every day recognises it at once. Likeness to the photos is the only bar.
- Read each window, door, band, sign and pipe off the flat photos in metres: position, width, sill, head, number of panes across and up. Do not guess and do not space evenly when the photo is not even.
- Every opening is a Hole cut into its wall, with glass set back, white frame, real glazing bars, and the sill or dark lintel slab the photo shows.
- Before you write code, write down as a comment at the top of the builder, per wall, what you read and from which photo. A wall no photo shows (the back, the south gable) stays simple: write "no photo" beside it, give it a few plain windows, and never claim it was read.
- Roofs: closed, with the white rakes on the gables, eaves gutters, ridge tiles, the four chimneys, the skylights, valleys that meet. No gap may show sky between a wall and its roof.
- Do not model plants, hedges, bikes, trees, street lamps or neighbours.

Rules the checks enforce:
- Colours are names: brick, slate (the red roof tiles), white (window frames), dark, glass, green (the brown wooden doors), stone (sills, step), copper (zinc pipes), pink (white-painted boards on roof edges and the cornice over the strip). No others.
- Flat parts must stand at least 5 cm in front of what is behind them, or they flicker. Use Front.box, slab, band and run for trim, never a sheet in the wall plane.
- Nothing hangs in the air, no part pokes through a roof. Walls run down to y = -1.0.
- `slabWall` is 0.35 m thick towards the inside.
- Under 25,000 triangles.
Export exactly: export function buildPurmerweg116(b: BuildingTools). Clean TypeScript, small named functions, comments in plain English.
