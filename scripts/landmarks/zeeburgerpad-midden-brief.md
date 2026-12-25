# Brief: Zeeburgerpad office tower and timber yard (BAG 0363100012137509)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012137509 --id=zeeburgerpad-midden`. Crops are under
`artifacts/landmark-briefs/zeeburgerpad-midden/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/zeeburgerpad-midden-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012137509 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 2007 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 21.1 / 17.3 / 20.8 / 0.9 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 19.93 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/zeeburgerpad-midden/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-0 | N 0 | 36.5 m | TMX7316010203-001983_pano_0001_000194 | 2021-01-26 | 18 m | 16 deg | TMX7316010203-000353_pano_0003_000146 (2017) |
| w02-180 | S 180 | 34.7 m | recording_2025-06-19_09-55-15_00274 | 2025-06-19 | 5 m | 2 deg | b_20241211_0954_Track01_Sphere_00006 (2024) |
| w03-95 | E 95 | 21 m | recording_2025-06-16_08-26-12_00734 | 2025-06-16 | 12 m | 11 deg | recording_2024-09-17_13-06-25_00733 (2024) |

### w01-0: faces N (0 deg), 36.5 m

![w01-0 rectified](../../artifacts/landmark-briefs/zeeburgerpad-midden/w01-0.jpg)
![w01-0 2017](../../artifacts/landmark-briefs/zeeburgerpad-midden/w01-0.alt.jpg)
![w01-0 aimed](../../artifacts/landmark-briefs/zeeburgerpad-midden/w01-0.thumb.jpg)

Panorama TMX7316010203-001983_pano_0001_000194 (2021-01-26), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-001983_pano_0001_000194/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-0]`.

### w02-180: faces S (180 deg), 34.7 m

![w02-180 rectified](../../artifacts/landmark-briefs/zeeburgerpad-midden/w02-180.jpg)
![w02-180 2024](../../artifacts/landmark-briefs/zeeburgerpad-midden/w02-180.alt.jpg)
![w02-180 aimed](../../artifacts/landmark-briefs/zeeburgerpad-midden/w02-180.thumb.jpg)

Panorama recording_2025-06-19_09-55-15_00274 (2025-06-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-19_09-55-15_00274/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-180]`.

### w03-95: faces E (95 deg), 21 m

![w03-95 rectified](../../artifacts/landmark-briefs/zeeburgerpad-midden/w03-95.jpg)
![w03-95 2024](../../artifacts/landmark-briefs/zeeburgerpad-midden/w03-95.alt.jpg)
![w03-95 aimed](../../artifacts/landmark-briefs/zeeburgerpad-midden/w03-95.thumb.jpg)

Panorama recording_2025-06-16_08-26-12_00734 (2025-06-16), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-16_08-26-12_00734/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-95]`.
