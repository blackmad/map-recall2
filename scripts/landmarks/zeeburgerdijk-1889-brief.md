# Brief: Zeeburgerdijk: row of 1889 (BAG 0363100012159385)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012159385 --id=zeeburgerdijk-1889`. Crops are under
`artifacts/landmark-briefs/zeeburgerdijk-1889/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/zeeburgerdijk-1889-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012159385 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1889 | BAG |
| BAG status / storeys | Pand in gebruik / 6 | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 17.6 / 17.4 / 17.1 / 0.7 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 16.47 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/zeeburgerdijk-1889/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-267 | W 267 | 13 m | recording_2025-06-19_10-17-35_00743 | 2025-06-19 | 25 m | 23 deg | b_20250130_0915_Track25_Sphere_00003 (2024) |
| w02-176 | S 176 | 6.6 m | recording_2025-09-26_12-26-58_00976 | 2025-09-26 | 20 m | 4 deg | recording_2024-09-16_07-18-19_01217 (2024) |
| w03-356 | N 356 | 6.5 m | TMX7316010203-001984_pano_0000_000176 | 2021-01-26 | 31 m | 1 deg | TMX7316010203-000354_pano_0004_000010 (2017) |

### w01-267: faces W (267 deg), 13 m

![w01-267 rectified](../../artifacts/landmark-briefs/zeeburgerdijk-1889/w01-267.jpg)
![w01-267 2024](../../artifacts/landmark-briefs/zeeburgerdijk-1889/w01-267.alt.jpg)
![w01-267 aimed](../../artifacts/landmark-briefs/zeeburgerdijk-1889/w01-267.thumb.jpg)

Panorama recording_2025-06-19_10-17-35_00743 (2025-06-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-19_10-17-35_00743/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-267]`.

### w02-176: faces S (176 deg), 6.6 m

![w02-176 rectified](../../artifacts/landmark-briefs/zeeburgerdijk-1889/w02-176.jpg)
![w02-176 2024](../../artifacts/landmark-briefs/zeeburgerdijk-1889/w02-176.alt.jpg)
![w02-176 aimed](../../artifacts/landmark-briefs/zeeburgerdijk-1889/w02-176.thumb.jpg)

Panorama recording_2025-09-26_12-26-58_00976 (2025-09-26), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-26_12-26-58_00976/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-176]`.

### w03-356: faces N (356 deg), 6.5 m

![w03-356 rectified](../../artifacts/landmark-briefs/zeeburgerdijk-1889/w03-356.jpg)
![w03-356 2017](../../artifacts/landmark-briefs/zeeburgerdijk-1889/w03-356.alt.jpg)
![w03-356 aimed](../../artifacts/landmark-briefs/zeeburgerdijk-1889/w03-356.thumb.jpg)

Panorama TMX7316010203-001984_pano_0000_000176 (2021-01-26), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-001984_pano_0000_000176/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-356]`.
