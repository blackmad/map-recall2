# Brief: Beethovenstraat: a white grid of balconies towards the garden (BAG 0363100012109401)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012109401 --id=beethovenstraat-1956-raster`. Crops are under
`artifacts/landmark-briefs/beethovenstraat-1956-raster/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/beethovenstraat-1956-raster-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012109401 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1956 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 18.0 / 0.0 / 15.3 / 0.4 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 14.82 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 222303** (Gemeentelijk monument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/984144b3-2611-4b79-87e6-6ab632ba7f80?_format=json:
  (no description text)

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/beethovenstraat-1956-raster/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-177 | S 177 | 22.3 m | recording_2025-09-29_14-53-32_01127 | 2025-09-29 | 21 m | 2 deg | recording_2024-09-03_05-50-47_00319 (2024) |
| w02-357 | N 357 | 22.3 m | recording_2025-09-29_14-53-32_01149 | 2025-09-29 | 8 m | 5 deg | recording_2024-09-03_05-50-47_00292 (2024) |
| w03-267 | W 267 | 11.7 m | recording_2025-07-29_10-56-07_00979 | 2025-07-29 | 24 m | 3 deg | recording_2024-09-03_05-50-47_00541 (2024) |

### w01-177: faces S (177 deg), 22.3 m

![w01-177 rectified](../../artifacts/landmark-briefs/beethovenstraat-1956-raster/w01-177.jpg)
![w01-177 2024](../../artifacts/landmark-briefs/beethovenstraat-1956-raster/w01-177.alt.jpg)
![w01-177 aimed](../../artifacts/landmark-briefs/beethovenstraat-1956-raster/w01-177.thumb.jpg)

Panorama recording_2025-09-29_14-53-32_01127 (2025-09-29), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-29_14-53-32_01127/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-177]`.

### w02-357: faces N (357 deg), 22.3 m

![w02-357 rectified](../../artifacts/landmark-briefs/beethovenstraat-1956-raster/w02-357.jpg)
![w02-357 2024](../../artifacts/landmark-briefs/beethovenstraat-1956-raster/w02-357.alt.jpg)
![w02-357 aimed](../../artifacts/landmark-briefs/beethovenstraat-1956-raster/w02-357.thumb.jpg)

Panorama recording_2025-09-29_14-53-32_01149 (2025-09-29), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-29_14-53-32_01149/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-357]`.

### w03-267: faces W (267 deg), 11.7 m

![w03-267 rectified](../../artifacts/landmark-briefs/beethovenstraat-1956-raster/w03-267.jpg)
![w03-267 2024](../../artifacts/landmark-briefs/beethovenstraat-1956-raster/w03-267.alt.jpg)
![w03-267 aimed](../../artifacts/landmark-briefs/beethovenstraat-1956-raster/w03-267.thumb.jpg)

Panorama recording_2025-07-29_10-56-07_00979 (2025-07-29), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-29_10-56-07_00979/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-267]`.
