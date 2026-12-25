# Brief: Zeeburgerpad business row, east end (BAG 0363100012093735)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012093735 --id=zeeburgerpad-bedrijven`. Crops are under
`artifacts/landmark-briefs/zeeburgerpad-bedrijven/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/zeeburgerpad-bedrijven-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012093735 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1960 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 8.5 / 0.0 / 7.0 / 0.5 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 6.48 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (2 >= 4 m in this brief, 1 shorter/extra not shown) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/zeeburgerpad-bedrijven/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-359 | N 359 | 99.8 m | TMX7316010203-001983_pano_0001_000267 | 2021-01-26 | 14 m | 19 deg | TMX7316010203-000353_pano_0003_000218 (2017) |
| w02-180 | S 180 | 96.7 m | recording_2025-06-16_12-22-09_00981 | 2025-06-16 | 8 m | 34 deg | recording_2024-10-16_12-04-41_00389 (2024) |

### w01-359: faces N (359 deg), 99.8 m

![w01-359 rectified](../../artifacts/landmark-briefs/zeeburgerpad-bedrijven/w01-359.jpg)
![w01-359 2017](../../artifacts/landmark-briefs/zeeburgerpad-bedrijven/w01-359.alt.jpg)
![w01-359 aimed](../../artifacts/landmark-briefs/zeeburgerpad-bedrijven/w01-359.thumb.jpg)

Panorama TMX7316010203-001983_pano_0001_000267 (2021-01-26), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-001983_pano_0001_000267/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-359]`.

### w02-180: faces S (180 deg), 96.7 m

![w02-180 rectified](../../artifacts/landmark-briefs/zeeburgerpad-bedrijven/w02-180.jpg)
![w02-180 2024](../../artifacts/landmark-briefs/zeeburgerpad-bedrijven/w02-180.alt.jpg)
![w02-180 aimed](../../artifacts/landmark-briefs/zeeburgerpad-bedrijven/w02-180.thumb.jpg)

Panorama recording_2025-06-16_12-22-09_00981 (2025-06-16), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-16_12-22-09_00981/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-180]`.
