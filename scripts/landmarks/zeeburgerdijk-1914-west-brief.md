# Brief: Zeeburgerdijk: row of 1914, west part (BAG 0363100012074546)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012074546 --id=zeeburgerdijk-1914-west`. Crops are under
`artifacts/landmark-briefs/zeeburgerdijk-1914-west/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/zeeburgerdijk-1914-west-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012074546 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1914 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 18.3 / 18.7 / 15.7 / 0.7 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 15.02 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/zeeburgerdijk-1914-west/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-267 | W 267 | 9.5 m | recording_2025-09-26_12-26-58_00124 | 2025-09-26 | 22 m | 37 deg | recording_2024-10-16_12-04-41_00604 (2024) |
| w02-357 | N 357 | 8.5 m | TMX7316010203-000354_pano_0004_000027 | 2017-07-06 | 31 m | 2 deg | - |
| w03-177 | S 177 | 8.5 m | recording_2025-09-26_12-26-58_01117 | 2025-09-26 | 18 m | 6 deg | recording_2024-09-16_07-18-19_01250 (2024) |

### w01-267: faces W (267 deg), 9.5 m

![w01-267 rectified](../../artifacts/landmark-briefs/zeeburgerdijk-1914-west/w01-267.jpg)
![w01-267 2024](../../artifacts/landmark-briefs/zeeburgerdijk-1914-west/w01-267.alt.jpg)
![w01-267 aimed](../../artifacts/landmark-briefs/zeeburgerdijk-1914-west/w01-267.thumb.jpg)

Panorama recording_2025-09-26_12-26-58_00124 (2025-09-26), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-26_12-26-58_00124/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-267]`.

### w02-357: faces N (357 deg), 8.5 m

![w02-357 rectified](../../artifacts/landmark-briefs/zeeburgerdijk-1914-west/w02-357.jpg)
![w02-357 aimed](../../artifacts/landmark-briefs/zeeburgerdijk-1914-west/w02-357.thumb.jpg)

Panorama TMX7316010203-000354_pano_0004_000027 (2017-07-06), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-000354_pano_0004_000027/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-357]`.

### w03-177: faces S (177 deg), 8.5 m

![w03-177 rectified](../../artifacts/landmark-briefs/zeeburgerdijk-1914-west/w03-177.jpg)
![w03-177 2024](../../artifacts/landmark-briefs/zeeburgerdijk-1914-west/w03-177.alt.jpg)
![w03-177 aimed](../../artifacts/landmark-briefs/zeeburgerdijk-1914-west/w03-177.thumb.jpg)

Panorama recording_2025-09-26_12-26-58_01117 (2025-09-26), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-26_12-26-58_01117/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-177]`.
