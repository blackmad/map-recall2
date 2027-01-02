# One model for all houses of one design

Amsterdam's builders put up the same house several times over. This folder finds those houses on the street photos and draws each
design once.

## Find them

1. `photos.ts <ids.json> <photo dir> [--shard=0/4]`: a straight photo of each front, 40 px a metre, the pavement at the foot.
   Four processes do 2 to 3 houses a second. Run it again to go on.
2. `features.py <photo dir> <feature dir>`: what a free picture model sees in every 0.4 m of wall (EfficientNetV2-S, 7 a second).
3. `search.py <facts.json> <feature dir> <pairs.json>`: the pairs that look alike, with a score, also mirrored. Neighbours within
   60 m are always compared.
4. `groups.py <facts.json> <pairs.json> <groups.json>`: the pairs joined into groups by the table below, with who is mirrored.

What a score is worth, looked at by eye on 27 December 2026:

| pair | one design |
|---|---|
| 0.36 or more | nearly always (60 pairs seen) |
| 0.24 to 0.34, within 60 m, height within 0.35 m and width within 0.2 m | 15 of 18 |
| the same score and size, but over 300 m apart | 1 of 18 at most |
| the same score within 60 m, but another height or width | 8 of 18 |
| same size and year within 60 m, photos do not match | 6 of 24 |

So size and place help to settle a doubtful match and never make one. Building years differ between true sisters. The ground
storey is left out of the comparison, because shops change; a gable or dormer may still differ.

## Draw them

- `designs/<street>.ts`: a design, in the metres of its own straightened photo, from the pieces in `house.ts`. The storeys above and
  the ground storey are apart, so sister houses share the first and pick from the second.
- `rows.ts`: which houses take it, with their ground storey, mirrored or not.
- `sheet.ts <out.jpg> <photo dir> <design>:<ground>:<pand>`: photo and model beside each other at one scale.
- `place.ts --publish`: writes the models and places them through the building types
  (`src/canalRecall/buildingTypes/runtime.ts`): one mesh in memory for all its houses, a plain box beyond 140 m
  (with its windows, if the design states them).
- `npm run types:bundle` after that: the game reads the types from packs, one per 700 m square (`src/canalRecall/buildingTypes/packs.ts`),
  not from the single files. `check:type-packs` in the gate says when it was forgotten.
- Before drawing, check that the house has no model yet: `public/canal-drive/models/covers.json` lists the pands of every landmark and street
  face. `place.ts` refuses such a house and `designs.test.ts` fails on it: both models would be drawn, one inside the other.
- `designs.test.ts`: every house placed once, no front that can be looked through.

- `frontFaults.test.ts` (in `test:building-types`, so in the gate) measures every front as a rider sees it, and the joints between the
  placed houses. It fails on the faults of the next list.

### What a rider stopped at (David, 1 January 2027), and what to do

Measured (`frontFaults.ts`, `gutters.ts`), on every design:

- A stripe or course that runs on across a door, porch or window. Draw the porch before `h.stripes` and `h.course`, which stop at every
  opening drawn before them; in a line house use `coursesPast`.
- A front door painted on the wall, or less than 10 cm deep. Use `porch` (its `archPorch` is a real hole), `doors`, or `inset` for coach
  doors, garages and round-headed shop doors. Nothing that is a hole in the photo may be a dark face on the wall.
- An open landing, loggia or porch with a pale back. In the photo such a hole is the darkest part of the front, whatever its walls are
  painted: give the back a dark colour.
- A dark board by itself over a shop front. Look at the newest photo what it is: a sign gets its name (`sign`), an iron beam its bolts and
  edge, and a sign that has gone since goes here too.
- End stones of an arch that stand out of the brick (David, 2 January 2027). A mason lays them level with it: use `FLUSH` (`flush.ts`).
  Only a carved middle stone stands out.
- A gutter that steps a few centimetres between joined houses. `place.ts` gives joined houses of one height one level. Houses of one row
  get one roof edge `e` in their designs: read the whole row off one photo.

To look at yourself, because no number says it:

- Railings and front doors in one standard colour (David, 2 January 2027, on the red balconies of Jacob van Lennepkade 4). Each house has its
  own: read both off the straight photo and give them in `rows.ts` (`iron`, `leaf`, or `#…` and `/…` in a list). `rails.mts` with `railsheet.py`
  and `doors.mts` with `doorsheet.py` (project files, `twins/tools`) print a crop of every railing and door beside the colour we give it, a
  hundred or more houses on one sheet: look at it before the pictures. Above all a saturated colour must not be missed.
- A house left out for its bad photo: look whether the back wall was photographed (`front: <metres>` names the street wall). Number 4 was missing
  for that.
- A ground storey that is all black, or boarded up: look at the older years too. No. 161511 was drawn with the builders' hoarding of 2024 as
  its front; the photos of 2016 to 2023 show a cream shop window. `altc.mts` prints every year side by side.
- Two bricks in one front: hold the game's frame beside a photo in shade and one in sun. The game makes red redder; the step between the
  two should be as soft as in the photo.
- White corner blocks, piers and bands that stop in the middle of a front: check on the photo where they end, also on the house next door.
  Stepped corner stones are `quoins`; a smooth or banded strip up the edge is `strips`. Eight houses on the Nassaukade had the first where
  the photo shows the second. A test counts the uses of `quoins` in the designs, so a new one is a decision, made with the photo open.
- Before a picture is published, look at it at full size, door by door, and along the roof edge from joint to joint. `picture:read` asks
  its reader the same four questions since that day.

Shops: a building type has no live shop, so a house with an open shop stays out of `rows.ts` until it can have one. `designs.test.ts` checks
every row against `shop-templates.json` (the Yoga Garage at 52.36141, 4.85800 was nearly lost this way).

## Houses as one line

`line.ts` turns one line of the row kits (`scripts/landmarks/amsterdam-1890-row.ts` and the kits around it) into a building type,
and adds the parts those kits lacked. A line is 500 to 900 characters; a design written out in full about 1,500.

- `designs/nassaukade.ts`, in the game: 43 designs on 64 houses. Each is a `read(...)`: the front in the metres of its own photo
  (windows, storeys, bands, balconies, stoop), so it can be written straight off a photo with a metre grid.
- `designs/frederik-hendrik.ts`, in the game: 57 houses on 8 designs (31 of 1887, 26 of 1898). Two builders repeated one house each, so two
  functions (`of1887`, `of1898`) with a few switches make nearly all of them.
- A corner house has a `side`: a second line for its wall in the side street.
- Take one of the pictures after riding in from 200 m away (give `npm run frame` a first `--at` down the street). A group of houses that loads from afar was once set down 0.7 to 1 m too deep, and every picture that began beside the houses looked right (`ownHeights.test.ts`).
- A corner house: `outline` in a `Design` holds its own ground plan and a drawing per street wall, each from its own left end. Look at the photo from the side street first: a front photo never shows that wall. `node --import tsx scripts/twins/corners.ts <area prefix>` lists the houses whose side wall nobody drew; run it before the pictures.
- `brown` takes the evening sun out of a wall colour read from a photo; `stoop` is the height of the front door.
- Beyond 140 m a line house keeps its windows, white ground storey and cornice as flat panes (`nominal.far`, about 100 triangles).
- `designs/trial.ts` holds the first five houses, each with the finished house it starts from, not placed. `trial-sheet.ts` draws
  photo, start, sizes only and result side by side.
