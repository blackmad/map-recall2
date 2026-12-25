# Brief: Zeeburgerpad halls, east (BAG 0363100012163722)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012163722 --id=zeeburgerpad-hallen`. Crops are under
`artifacts/landmark-briefs/zeeburgerpad-hallen/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/zeeburgerpad-hallen-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012163722 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1900 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 11.1 / 11.1 / 9.3 / 0.6 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 8.67 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/zeeburgerpad-hallen/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-0 | N 0 | 51.1 m | TMX7316010203-001983_pano_0001_000247 | 2021-01-26 | 15 m | 14 deg | TMX7316010203-000353_pano_0003_000198 (2017) |
| w02-180 | S 180 | 51.1 m | recording_2025-06-16_12-22-09_00940 | 2025-06-16 | 7 m | 15 deg | recording_2024-10-16_12-04-41_00429 (2024) |

### w01-0: faces N (0 deg), 51.1 m

![w01-0 rectified](../../artifacts/landmark-briefs/zeeburgerpad-hallen/w01-0.jpg)
![w01-0 2017](../../artifacts/landmark-briefs/zeeburgerpad-hallen/w01-0.alt.jpg)
![w01-0 aimed](../../artifacts/landmark-briefs/zeeburgerpad-hallen/w01-0.thumb.jpg)

Panorama TMX7316010203-001983_pano_0001_000247 (2021-01-26), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-001983_pano_0001_000247/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-0]`.

### w02-180: faces S (180 deg), 51.1 m

![w02-180 rectified](../../artifacts/landmark-briefs/zeeburgerpad-hallen/w02-180.jpg)
![w02-180 2024](../../artifacts/landmark-briefs/zeeburgerpad-hallen/w02-180.alt.jpg)
![w02-180 aimed](../../artifacts/landmark-briefs/zeeburgerpad-hallen/w02-180.thumb.jpg)

Panorama recording_2025-06-16_12-22-09_00940 (2025-06-16), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-16_12-22-09_00940/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-180]`.
