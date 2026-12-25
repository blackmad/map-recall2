# Brief: Marnixstraat: three old houses and three blocks with a striped attic (BAG 0363100012173177)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012173177 --id=marnixstraat-1998-noord`. Crops are under
`artifacts/landmark-briefs/marnixstraat-1998-noord/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/marnixstraat-1998-noord-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
lettering, sign, clock, canopy, ironwork, lamp, tower, dome, colonnade or unusual window shape a rider would notice at 1.7 m or on a
gallery card, with its size, the panorama it was seen in, and its plan (`modelled`, `simplified` + how, or `skipped` + a coded reason).
"No component" and "the facade systems cannot express it" are not reasons: the bespoke builder exists for exactly those parts.
Then answer the signature question and budget the hand triangles against the inventory.

## Signature question

Name the features that make this building recognisable, most recognisable first (item ids in the
inventory's `signature`). Each must end up `modelled` or `simplified`; a signature item can never be skipped.

## Facts

| fact | value | source |
|---|---|---|
| BAG pand | 0363100012173177 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1905 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 17.0 / 17.1 / 16.2 / 0.0 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 16.23 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/marnixstraat-1998-noord/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-112 | E 112 | 6.8 m | recording_2025-07-03_06-23-16_01278 | 2025-07-03 | 22 m | 4 deg | b_20241216_0911_Track01_Sphere_00171 (2024) |
| w02-292 | W 292 | 6.6 m | recording_2025-06-16_03-46-32_00166 | 2025-06-16 | 9 m | 3 deg | b_20241216_0911_Track46_Sphere_00062 (2024) |

### w01-112: faces E (112 deg), 6.8 m

![w01-112 rectified](../../artifacts/landmark-briefs/marnixstraat-1998-noord/w01-112.jpg)
![w01-112 2024](../../artifacts/landmark-briefs/marnixstraat-1998-noord/w01-112.alt.jpg)
![w01-112 aimed](../../artifacts/landmark-briefs/marnixstraat-1998-noord/w01-112.thumb.jpg)

Panorama recording_2025-07-03_06-23-16_01278 (2025-07-03), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-03_06-23-16_01278/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-112]`.

### w02-292: faces W (292 deg), 6.6 m

![w02-292 rectified](../../artifacts/landmark-briefs/marnixstraat-1998-noord/w02-292.jpg)
![w02-292 2024](../../artifacts/landmark-briefs/marnixstraat-1998-noord/w02-292.alt.jpg)
![w02-292 aimed](../../artifacts/landmark-briefs/marnixstraat-1998-noord/w02-292.thumb.jpg)

Panorama recording_2025-06-16_03-46-32_00166 (2025-06-16), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-16_03-46-32_00166/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-292]`.
