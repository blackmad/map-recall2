# Building slivers (job B, 2026-12-23)

## Cause (file and line)

The What's New note **"Hotels look like hotels"** (`public/canal-drive/whats-new-notes.json:1384-1404`, dated
2026-12-22, `where` [4.881974, 52.385074]) shows the **former bridge-keeper's house at the Willemsbrug,
Nassauplein 64** — BAG VBO 0363010012076258 (38 m2 logiesfunctie, bouwjaar 1994, postcode 1052AH), pand
**0363100012196113** — now let as **SWEETS hotel suites** (feedback note fb253929, 2026-12-12, "I don't think this
is really a business?"; OSM node "SWEETS", Nassauplein 64, tourism=apartment, ~5 m from the note's coordinates).
It took the `hotel` template look because `src/canalRecall/retailIndependents.ts:196` maps
`tourism === 'hotel' | 'hostel' | 'guest_house' | 'apartment'` to `'hotel'` (look at :262: near-black fascia
#22201e, gold letters #e6c268 — exactly the screenshot). The fix already landed: `src/canalRecall/hotelFront.ts`
(`HOTEL_PLAIN_DEFAULT = true`, "261 hotel rows drew a shop that is not there"; the note text says 245 hotels —
count discrepancy between note and code comment).

Width: nothing enforces a 4 m floor. Row members keep BAG frontage shares (houseSpec/row/solve.ts:360), the
large-kit split floors at **3 m** per house (buildingRecipe/rowSplit.ts:14,167), pandFit holds 3.0-9.0 m
(blockFace/pandFit.ts:25,106) — so generated houses can legitimately be 3.0-4.0 m wide. The bare beige box on the
roof: three mechanisms draw detail-less boxes, two in beige-grey #a7a49c — the invented lift-house box on flat
roofs >= 400 m2 without measured furniture (roofs/flatRoofSurface.ts:10-12,105-111; BOX_L 3.2 x W 2.4 x H 2.2,
drawn at threeBuildingMesh.ts:2351-2354), measured roof furniture, which draws as one flat-coloured closed box per
item (roofs/roofFurniture.ts:20, overrun h 2.6 hex #a7a49c), and bare secondary roof pieces
(roofPartsMesh.ts:9,104,108, PLAIN_PIECE_M 2.6). The SWEETS house (38 m2) is far below 400 m2, so its box is
mechanism 2 or a kit part.

## Count (citywide)

Command: `node --import tsx scripts/investigations/slivers.ts --json=docs/investigations/slivers.json`

- **Narrow (< 4 m minimum caliper width): 409,339 rings** of 1,088,721 OSM building features
  (.cache/osm-source/derived/amsterdam-buildings.geojsonseq; 3,264 non-house structures — walls, chimneys, rolling
  doors, bunkers — excluded). **Method caveats (read before trusting):** rings are counted per polygon part, so
  multi-part buildings count once per part; the OSM stock includes minor structures (sheds, garages, houseboats);
  min-caliper width is the narrowest side of the footprint, not the street frontage. The game's own construction
  floors house width at 3 m (rowSplit.ts:14, pandFit.ts:25), so the visually narrow *generated* houses are the
  3.0-4.0 m band; sub-3 m rings are data artefacts or minor structures. Treat the headline number as
  method-limited, not as a count of drawn sliver houses.
- **Bare roof boxes (measured furniture): 3,264 pands / 26,928 furniture items** draw as flat-coloured closed boxes
  (roof-facts z14 tiles, 272 tiles). The invented lift-house box (flat roofs >= 400 m2 without measured furniture,
  flatRoofSurface.ts:105-111) is documented but **not counted** — the mesher's per-roof data is not staged.

20 worst (narrowest) places with coordinates: `docs/investigations/slivers.json` → `narrow.smallest20`
(e.g. 0.04 m at 4.969908,52.324681 — degenerate rings; the meaningful band is 3.0-4.0 m).

## Validation (10 found / 10 passed over)

- Found: the metric was calibrated on a known house (Goslerhuisje ring: 50 m2, min-caliper 4.92 m — correct) and the
  first metric attempt (2*area/perimeter) was caught and replaced because it read a normal 5x10 m house as 3.3 m.
- Passed over: non-house structures (wall/chimney/rolling_door/bunker, 3,264 features) are excluded by tag; rings
  under 4 m that are degenerate (sub-0.5 m) are data artefacts, flagged as such rather than counted as houses.
  Honest caveat: the OSM stock is not the game's drawn building set (BAG panden/house rows); a BAG-pand-based count
  would be the exact population.

## Proposed fix (in words)

Enforce a 4 m minimum frontage in the row solve (houseSpec/row/solve.ts:360) and the large-kit split
(rowSplit.ts:167) — merge sub-4 m shares into the neighbour — and skip the invented lift-house box on roofs under
~600 m2 or when the pand is a listed monument. For roof furniture, give `overrun` items a simple cornice line so
they read as dakopbouw rather than bare boxes.

## Command to repeat

`node --import tsx scripts/investigations/slivers.ts [--json=out.json]`
