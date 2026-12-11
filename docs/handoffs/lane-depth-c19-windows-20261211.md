# Lane C: window proportion, trim weight and brick tone on generic 19th-century fronts

- Worktree `/Users/blackmad/Code/map-recall2-worktrees/c19-windows-20261211`, branch
  `lane/c19-windows-20261211`, port 4736. Model: Opus.
- Base: `integrate/depth-20261211` (poses spec, row colour behind `?wallRuns=1`).
- Rules: `lane-depth-common-20261211.md` in this folder. Plan: `depth-and-row-colour-plan-20261211.md`.
  This lane was added on 2026-12-11 after round 1's baseline; David agreed to it the same day.
- Your files: `src/canalRecall/bayLook.ts` (the `c19` variant list and its selection only),
  `src/canalRecall/bayTextures.ts` (window, surround and sill painting), a new typed module under
  `src/canalRecall/look/` for anything reusable, `engine/workerPool.ts` (flag names only), scripts
  under `scripts/look/`, tests.
- Not yours, other lanes are in them now: `look/windowSdf.ts`, `look/cityLook.ts`,
  `look/glassReflect.ts`, `look/cityGlass.ts` (glass lane); `threeBuildingMesh.ts`,
  `facadeExtraCore.ts`, `facadeExtras.ts`, `facadeOrnaments.ts` (contact-shade lane);
  `look/wallFamilies.ts`, `look/wallRows.ts` (row colour). If the right fix needs one of them, say what
  and where; do not edit it.

## Why

At the two pinned Brederodestraat poses the game was read beside the city panorama, by the integrator
and by a blind judge. With row colour and glass in other lanes, three differences remain and they are
the largest ones:

| In the panorama | In the game |
|---|---|
| Tall windows, large panes: two leaves under a transom light, or a plain sash. Thin white frames. | Small windows, many small panes, a thick pale frame. |
| The opening sits in plain brick: a flat or slightly arched brick or stone head, a thin stone sill. | Heavy pale surrounds: blocks stepping down both jambs, thick lintel and sill slabs. |
| Brick is a dull brown to purple-brown. | Brick is a saturated orange-red. The judge said so unprompted at both poses. |

The board already holds the measurement for size (`public/canal-drive/TODO.md`, the block-face follow
ups): photos give windows 0.63–0.68 of the bay wide and 0.67–0.74 of the storey high; the generic
front draws 0.52–0.58 of the storey. The `c19` variant list in `bayLook.ts` mixes newer entries
(`openingOccupancy .55`, `openingHeight .70`, `trimDensity 'restrained'`) with older ones that state no
occupancy and fall back to 112 px of a 520 px bay per window (43 % of the bay for two windows), and
several carry `paleAccents` (the stepped blocks).

David's own note of the same day, from the live site (Jacob van Lennepstraat, seen across a square at
60–80 m): "these windows look really bad and flat, citywide issue". Screenshot:
`/Users/blackmad/Code/map-recall2/.cache/canal-feedback/be48c8da-4840-4899-ba28-24eee11a9afd.jpg`.

## Step 1: measure before changing anything

1. Which `c19` variants are drawn, and how often: over Brederodestraat (117 pands) and over a
   city-wide sample of dated 1860–1914 generic pands, the share of each variant index. In Node.
2. For each variant: window share of bay width and of storey height, pane count, frame width in cm,
   surround area as a share of the bay. Read from the painter's own geometry (`bayWindowGeometry`), not
   by eye.
3. The same four figures from photos. Use what exists first: `blockFace/lean/windowSize.ts` and its
   measurements, block-face intents and type libraries for 1870–1914 fronts, the D1 answers. Then read
   the two panoramas archived under `_pruned-sheets/depth-20261211/poses/baseline/<pose>/pano.png` and
   at least four more city panoramas on other 1870–1914 streets (data.amsterdam.nl panoramas only; use
   the helper the poses lane wrote, `scripts/look/street-depth-pano.ts`). Twenty windows or more,
   listed with their source.
4. Brick tone. At the two poses, on sun-facing and shaded generic brick: the game's drawn colour (from
   the frame, in Lab) against the panorama's brick (same wall where you can match it). The panoramas
   are overcast and the game's look is sunny, so compare hue and chroma, and report lightness
   separately. Then the same comparison for the swatch before lighting (`look/wall-families.json`
   `swatches`, measured over 869 fronts) against the frame: is the saturation in the swatch, or added
   by the lit look (`look/sunny.ts`, the tone curve, the brick texture's own colour)? Name the stage.

Report step 1 as a table before building. If the figures say the windows are already right and the
difference is all trim and panes, do that and say so.

## Build (all behind flags, default off, byte-identical off)

**`?c19Windows=1`: the variant set and its trim.**
- Window size from the measurement (expect about 0.63–0.68 of the bay and 0.67–0.74 of the storey for
  two-window bays). Every `c19` variant states its occupancy and height; no silent 112 px fallback.
- Panes from the photos' shares: mostly two leaves under a transom light, or a plain sash; small-pane
  sashes only at the share the photos show (possibly none after 1870).
- Frame: thin and pale, the width the photos give (likely 5–8 cm), with a dark gap between frame and
  brick where the photos show the reveal.
- Surround: plain brick jambs. The head is a flat or shallow-arched band in brick or stone at the
  photos' share; the sill a thin stone line. Stepped jamb blocks only at the share the photos show.
- Keep the atlas budget: the number of distinct `c19` cells may not grow (report the count before and
  after, and atlas pages). If the kit cannot say something the photos show (a keystone, a fanlight
  pattern, an iron balcony front), list it as `{component, what}`; do not fit the nearest option.
- This flag must not change any described row, design unit, block face or kit house. Show it with a
  hash over a sample of those.

**`?brickTone=<0..1>`: a proposal only.** If step 1 shows the drawn brick is more saturated or redder
than the photos, add one correction at the stage step 1 names, scaled by the flag's value (0 = today),
as a pure function with a test. It applies to the brick families only (red, brown, dark, buff), never
to paint, render or stone, and never to landmarks or described houses. The brightness of the city is
David's own earlier ruling (2026-10-16, a brighter palette); this flag may lower chroma and shift hue,
and must leave mean facade lightness within 2 %. David picks the strength from a strip; nothing here
changes a default.

## Checks

`npm run test:look`, `npm run test:three-buildings`, `npm run check:rows`, the row hash with both flags
off against the base code (0 may differ; `npm run house:row-hash -- --rows
/Users/blackmad/Code/map-recall2-worktrees/_pruned-sheets/depth-20261211/wall-runs/brederode-row.json
--sample 60`), `npm run lint` on your files.

## Hand back

- Step 1's tables, with the window list and its sources.
- Node sheet first: the old and new `c19` cells side by side, flat, before any browser run.
- Frames through `tests/e2e/street-depth.spec.ts` with `world=live`: off, `c19Windows=1`, and
  `c19Windows=1&brickTone=0.5` and `brickTone=1`, at `brederode-25-wsw`, `brederode-67-wsw`, the view
  of David's note (map centre 4.868284, 52.364957; the glass lane is adding it as
  `lennep-flat-windows`, add your own entry under another name if you need it sooner), and one more
  1870–1914 street of your choice. Say whether the far block in David's note is drawn by this path at
  all.
- Drawn against photographed: window share of bay and storey, frame width, before and after.
- What is still wrong beside the panorama, in three lines.
