# Brief: Zeeburgerdijk: Terrace of 1927, west half (BAG 0363100012107029)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012107029 --id=zeeburgerdijk-terras-west`. Crops are under
`artifacts/landmark-briefs/zeeburgerdijk-terras-west/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/zeeburgerdijk-terras-west-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012107029 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1927 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 13.4 / 10.9 / 13.3 / 2.2 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 11.05 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/zeeburgerdijk-terras-west/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-180 | S 180 | 15 m | recording_2025-09-26_13-53-26_00331 | 2025-09-26 | 22 m | 3 deg | recording_2024-09-16_07-18-19_01406 (2024) |
| w02-0 | N 0 | 5.1 m | TMX7316010203-001984_pano_0000_000081 | 2021-01-26 | 33 m | 8 deg | TMX7316010203-000354_pano_0005_000061 (2017) |

### w01-180: faces S (180 deg), 15 m

![w01-180 rectified](../../artifacts/landmark-briefs/zeeburgerdijk-terras-west/w01-180.jpg)
![w01-180 2024](../../artifacts/landmark-briefs/zeeburgerdijk-terras-west/w01-180.alt.jpg)
![w01-180 aimed](../../artifacts/landmark-briefs/zeeburgerdijk-terras-west/w01-180.thumb.jpg)

Panorama recording_2025-09-26_13-53-26_00331 (2025-09-26), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-26_13-53-26_00331/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-180]`.

### w02-0: faces N (0 deg), 5.1 m

![w02-0 rectified](../../artifacts/landmark-briefs/zeeburgerdijk-terras-west/w02-0.jpg)
![w02-0 2017](../../artifacts/landmark-briefs/zeeburgerdijk-terras-west/w02-0.alt.jpg)
![w02-0 aimed](../../artifacts/landmark-briefs/zeeburgerdijk-terras-west/w02-0.thumb.jpg)

Panorama TMX7316010203-001984_pano_0000_000081 (2021-01-26), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-001984_pano_0000_000081/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-0]`.
