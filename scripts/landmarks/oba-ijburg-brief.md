# Brief: oba-ijburg (BAG 0363100012070481)

Generated 2026-12-13 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012070481 --id=oba-ijburg`. Crops are under
`artifacts/landmark-briefs/oba-ijburg/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/oba-ijburg-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012070481 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 2008 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 20.3 / 21.0 / 20.0 / 1.9 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 18.09 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 4 (4 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/oba-ijburg/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-311 | NW 311 | 80 m | **none: inferred** | - | - | - | - |
| w02-131 | SE 131 | 80 m | recording_2025-09-25_11-53-27_01078 | 2025-09-25 | 14 m | 4 deg | recording_2024-10-16_08-04-05_03562 (2024) |
| w03-221 | SW 221 | 56.7 m | recording_2025-09-25_11-53-27_01418 | 2025-09-25 | 11 m | 13 deg | recording_2024-10-16_08-04-05_03505 (2024) |
| w04-41 | NE 41 | 56.7 m | recording_2025-09-25_11-53-27_01061 | 2025-09-25 | 10 m | 11 deg | recording_2024-10-16_08-04-05_02775 (2024) |

### w01-311: faces NW (311 deg), 80 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w02-131: faces SE (131 deg), 80 m

![w02-131 rectified](../../artifacts/landmark-briefs/oba-ijburg/w02-131.jpg)
![w02-131 2024](../../artifacts/landmark-briefs/oba-ijburg/w02-131.alt.jpg)
![w02-131 aimed](../../artifacts/landmark-briefs/oba-ijburg/w02-131.thumb.jpg)

Panorama recording_2025-09-25_11-53-27_01078 (2025-09-25), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-25_11-53-27_01078/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-131]`.

### w03-221: faces SW (221 deg), 56.7 m

![w03-221 rectified](../../artifacts/landmark-briefs/oba-ijburg/w03-221.jpg)
![w03-221 2024](../../artifacts/landmark-briefs/oba-ijburg/w03-221.alt.jpg)
![w03-221 aimed](../../artifacts/landmark-briefs/oba-ijburg/w03-221.thumb.jpg)

Panorama recording_2025-09-25_11-53-27_01418 (2025-09-25), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-25_11-53-27_01418/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-221]`.

### w04-41: faces NE (41 deg), 56.7 m

![w04-41 rectified](../../artifacts/landmark-briefs/oba-ijburg/w04-41.jpg)
![w04-41 2024](../../artifacts/landmark-briefs/oba-ijburg/w04-41.alt.jpg)
![w04-41 aimed](../../artifacts/landmark-briefs/oba-ijburg/w04-41.thumb.jpg)

Panorama recording_2025-09-25_11-53-27_01061 (2025-09-25), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-25_11-53-27_01061/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w04-41]`.
