# Brief: dam-15 (BAG 0363100012179138)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012179138 --id=dam-15`. Crops are under
`artifacts/landmark-briefs/dam-15/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/dam-15-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012179138 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1855 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 19.3 / 0.0 / 19.2 / 2.0 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 17.16 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 2 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/dam-15/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-213 | SW 213 | 7 m | recording_2025-06-30_05-16-46_01111 | 2025-06-30 | 25 m | 12 deg | b_20250108_1349_Track25_Sphere_00036 (2024) |
| w02-296 | NW 296 | 3.1 m | recording_2025-07-03_03-29-47_02609 | 2025-07-03 | 9 m | 6 deg | b_20250108_1349_Track27_Sphere_00019 (2024) |

### w01-213: faces SW (213 deg), 7 m

![w01-213 rectified](../../artifacts/landmark-briefs/dam-15/w01-213.jpg)
![w01-213 2024](../../artifacts/landmark-briefs/dam-15/w01-213.alt.jpg)
![w01-213 aimed](../../artifacts/landmark-briefs/dam-15/w01-213.thumb.jpg)

Panorama recording_2025-06-30_05-16-46_01111 (2025-06-30), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-30_05-16-46_01111/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-213]`.

### w02-296: faces NW (296 deg), 3.1 m

![w02-296 rectified](../../artifacts/landmark-briefs/dam-15/w02-296.jpg)
![w02-296 2024](../../artifacts/landmark-briefs/dam-15/w02-296.alt.jpg)
![w02-296 aimed](../../artifacts/landmark-briefs/dam-15/w02-296.thumb.jpg)

Panorama recording_2025-07-03_03-29-47_02609 (2025-07-03), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-03_03-29-47_02609/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-296]`.
