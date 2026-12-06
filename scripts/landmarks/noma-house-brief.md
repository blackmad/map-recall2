# Brief: noma-house (BAG 0363100012247112)

Generated 2026-12-06 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012247112 --id=noma-house`. Crops are under
`artifacts/landmark-briefs/noma-house/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/noma-house-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012247112 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 2018 | BAG |
| BAG status / storeys | Pand in gebruik / 13 | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 49.2 / 47.1 / 47.0 / -0.5 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 47.45 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 4 (4 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/noma-house/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-180 | S 180 | 60 m | recording_2025-07-29_10-13-06_01551 | 2025-07-29 | 15 m | 2 deg | recording_2024-09-04_05-35-54_00253 (2024) |
| w02-0 | N 0 | 59.9 m | **none: inferred** | - | - | - | - |
| w03-270 | W 270 | 45.1 m | recording_2025-07-29_10-13-06_01102 | 2025-07-29 | 9 m | 27 deg | recording_2024-09-04_05-35-54_00218 (2024) |
| w04-90 | E 90 | 45 m | recording_2025-09-29_14-53-32_02417 | 2025-09-29 | 16 m | 5 deg | recording_2024-09-03_05-15-44_00110 (2024) |

### w01-180: faces S (180 deg), 60 m

![w01-180 rectified](../../artifacts/landmark-briefs/noma-house/w01-180.jpg)
![w01-180 2024](../../artifacts/landmark-briefs/noma-house/w01-180.alt.jpg)
![w01-180 aimed](../../artifacts/landmark-briefs/noma-house/w01-180.thumb.jpg)

Panorama recording_2025-07-29_10-13-06_01551 (2025-07-29), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-29_10-13-06_01551/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-180]`.

### w02-0: faces N (0 deg), 59.9 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w03-270: faces W (270 deg), 45.1 m

![w03-270 rectified](../../artifacts/landmark-briefs/noma-house/w03-270.jpg)
![w03-270 2024](../../artifacts/landmark-briefs/noma-house/w03-270.alt.jpg)
![w03-270 aimed](../../artifacts/landmark-briefs/noma-house/w03-270.thumb.jpg)

Panorama recording_2025-07-29_10-13-06_01102 (2025-07-29), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-29_10-13-06_01102/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-270]`.

### w04-90: faces E (90 deg), 45 m

![w04-90 rectified](../../artifacts/landmark-briefs/noma-house/w04-90.jpg)
![w04-90 2024](../../artifacts/landmark-briefs/noma-house/w04-90.alt.jpg)
![w04-90 aimed](../../artifacts/landmark-briefs/noma-house/w04-90.thumb.jpg)

Panorama recording_2025-09-29_14-53-32_02417 (2025-09-29), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-29_14-53-32_02417/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w04-90]`.
