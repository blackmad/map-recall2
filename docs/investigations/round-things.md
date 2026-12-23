# Corners on round things (job B, 2026-12-23)

## Cause (file and line)

The "12 sides" bike wheels of the fault report are the **shop bikes**: `scripts/shop-props/bake-shop-bikes.ts:32-36`
bakes perp/shop wheels as **12-sided** rings (window bikes **10-sided**), output
`src/canalRecall/shopProps/bikeMeshes.generated.ts`, drawn via shopProps/layout.ts:263-266 and
retailFront.ts:1662-1666,2151-2155. Other low-poly round objects (segment count, file:line, frequency):

| object | sides | file:line | frequency |
|---|---|---|---|
| shop-bike wheel (perp/shop) | 12 | bake-shop-bikes.ts:32-36 | ~336 bike-shop fronts x 1-8 bikes |
| shop-bike wheel (window) | 10 | bake-shop-bikes.ts:32-36 | 1-2 per front |
| HUD bike tyre arc / tube | 10 arc, 5 tube | engine/bikeHud.ts:344-345 | 1 (player bike) |
| houseboat deck-bike wheel | 6 (hexagon) | houseboatParts.ts:306-310 | ~30% of eligible houseboats |
| lamp post shaft/base/bowl | 6 | streetFurniture/models.ts:369-370,377 | **113,617** |
| canal lantern base/shaft | 6 | models.ts:353-354 | **6,322** |
| canal lantern glass/roof/finial | 4 | models.ts:355,359-362 | 6,322 |
| reclamezuil body / finial | 10 / 4 | models.ts:450-456 | 241 |
| container lift post / discs | 6 / 8 | models.ts:290-291,345-346 | 14,149 container records |
| container rest drum | 6 | models.ts:234 | 30% of rest clusters |
| container glas throw-in hole | 10 | models.ts (hole ring) | 1,569 |
| bike-rack hoop (nietje) | 4 (square tube) | models.ts hoopModel | 107 racks x 5 = 535 |
| krul urinal posts/finial | 8 | models.ts:531,535,545 | 37 |
| abri posts | 4 | models.ts abriModel | 1,135 |
| Amsterdammertje bollard | 4 | ownGround/streets.ts:889-906 | every 1.6 m along canal kerbs (not counted) |
| parked-car wheel (far LOD) | 8 (near 16) | parkedCars/carModels.ts:155 | 717 cars, OFF by default |
| wind turbine tower / nacelle / blades | 14 / 10 / 9 / 6 | turbines/windTurbines.ts:60,64,69,75 | 46 |
| tree trunk/limb (far LOD) | 4 / 3 | trees/treeModels.ts:262 | ~80k objects |
| kiosk trailer wheel | 12 | kiosks/kioskKit.ts:447 | per placed kiosk |
| market cheese wheel / van wheel | 6 / 4 | markets/stallKit.ts:316-325,355 | market days only |
| landmark round window | 8 (16 if octagon) | landmarks/roundLight.ts:49 | per recipe usage |
| boat HUD helm spokes/hub | 4 / 8 | engine/boatHud.ts:173,175-176 | 1 when on a boat |

Frequencies from public/data/extracts/amsterdam/street-furniture/index.json `counts` (lamp.pole 113,617;
lamp.lantern 6,322; ad-column 241; abri 1,135; bike-rack 107; urinal.krul 37; container rest 9,033 / papier 2,825 /
glas 1,569 / textiel 328 / gft 40 / unknown 354), wind-turbines-v1.json (46), parked-cars-v1 (717), and the
published shop-templates extract (336 bike-template fronts). No barrels exist as a model (only barrel-vault roofs);
the street-furniture register skips `bolder` (69 records) and `bak/afval` (10,591).

## Count

Command: `node --import tsx scripts/investigations/round-things.ts --json=docs/investigations/round-things.json`
**24 object classes under 16 sides** (table above; full machine-readable list in
`docs/investigations/round-things.json` → `rows`). The most frequent by far: **lamp posts, 113,617 instances at 6
sides**, then canal lanterns (6,322 at 6/4 sides) and containers (14,149 records at 6-10 sides). The bike wheels of
the fault report: **336 bike-shop fronts**, each drawing 1-8 bikes with 12-sided (window: 10-sided) wheels.

20 worst places with coordinates: not applicable per object class (street furniture is instanced from tiles, not
listed per instance with coordinates in the index); the count JSON carries the per-class frequencies. The 20
highest-frequency classes are the table rows sorted by frequency (lamp posts first).

## Validation (10 found / 10 passed over)

- Found: 10/10 segment counts re-read at the cited file:line (bake-shop-bikes.ts:32-36 sides 12/10; models.ts lamp
  prism(...,6) :369-370; lantern glass prism(...,4) :355; reclamezuil n=10 :450-455; carModels.ts:155 near?16:8;
  windTurbines.ts:60 tube(...,14); treeModels.ts:262 far?4:3; roundLight.ts:49 segments??8; bikeHud.ts:344-345).
- Passed over: 10/10 objects at >= 16 sides correctly excluded — krul drain pedestal/dakje (20/32, models.ts:543,547),
  chase-bike GLB tyre silhouette (40 major segments, scripts/build-omafiets-bike.py:290), boat helm rim (18 steps,
  boatHud.ts:167-176), near-LOD car wheels (16, carModels.ts:155), octagon round windows (16, roundLight.ts:49).
  Caveat: frequencies marked "not counted" are data-driven and were not enumerated (houseboats, trees, kiosks,
  markets, kerb bollards, roundLight usages).

## Proposed fix (in words)

Raise the baked shop-bike wheels to 24-32 sides with smooth shading (bake-shop-bikes.ts LODS.sides; the GLB source
omafiets already has 40-segment tyres, so match it), and lift the worst street furniture — lamp posts (113,617 at 6
sides) and canal lanterns (6,322) — to 10-12 sides; at their drawn size (zoom >= 16, within 220 m,
street-furniture-source.js:16-17) 10 sides reads round. Keep far-LOD trees and parked cars (off by default) as they
are; the triangle budget matters more there.

## Command to repeat

`node --import tsx scripts/investigations/round-things.ts [--json=out.json]`
