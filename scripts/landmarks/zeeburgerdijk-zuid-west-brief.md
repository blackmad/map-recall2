# Brief: Zeeburgerdijk, south side: seven houses and a school of 1912 (BAG 0363100012236762)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012236762 --id=zeeburgerdijk-zuid-west`. Crops are under
`artifacts/landmark-briefs/zeeburgerdijk-zuid-west/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/zeeburgerdijk-zuid-west-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012236762 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1912 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 16.2 / 0.0 / 14.9 / 0.6 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 14.24 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 4 (4 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/zeeburgerdijk-zuid-west/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-359 | N 359 | 26.8 m | recording_2025-06-16_08-26-12_00755 | 2025-06-16 | 18 m | 1 deg | recording_2024-09-16_07-18-19_01312 (2024) |
| w02-180 | S 180 | 15 m | **none: inferred** | - | - | - | - |
| w03-179 | S 179 | 11.9 m | recording_2025-09-26_08-46-58_00143 | 2025-09-26 | 34 m | 7 deg | recording_2024-09-16_08-19-42_00810 (2024) |
| w04-90 | E 90 | 5.8 m | recording_2024-09-16_07-18-19_02142 | 2024-09-16 | 35 m | 40 deg | - |

### w01-359: faces N (359 deg), 26.8 m

![w01-359 rectified](../../artifacts/landmark-briefs/zeeburgerdijk-zuid-west/w01-359.jpg)
![w01-359 2024](../../artifacts/landmark-briefs/zeeburgerdijk-zuid-west/w01-359.alt.jpg)
![w01-359 aimed](../../artifacts/landmark-briefs/zeeburgerdijk-zuid-west/w01-359.thumb.jpg)

Panorama recording_2025-06-16_08-26-12_00755 (2025-06-16), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-16_08-26-12_00755/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-359]`.

### w02-180: faces S (180 deg), 15 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w03-179: faces S (179 deg), 11.9 m

![w03-179 rectified](../../artifacts/landmark-briefs/zeeburgerdijk-zuid-west/w03-179.jpg)
![w03-179 2024](../../artifacts/landmark-briefs/zeeburgerdijk-zuid-west/w03-179.alt.jpg)
![w03-179 aimed](../../artifacts/landmark-briefs/zeeburgerdijk-zuid-west/w03-179.thumb.jpg)

Panorama recording_2025-09-26_08-46-58_00143 (2025-09-26), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-26_08-46-58_00143/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-179]`.

### w04-90: faces E (90 deg), 5.8 m

![w04-90 rectified](../../artifacts/landmark-briefs/zeeburgerdijk-zuid-west/w04-90.jpg)
![w04-90 aimed](../../artifacts/landmark-briefs/zeeburgerdijk-zuid-west/w04-90.thumb.jpg)

Panorama recording_2024-09-16_07-18-19_02142 (2024-09-16), https://api.data.amsterdam.nl/panorama/panoramas/recording_2024-09-16_07-18-19_02142/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w04-90]`.
