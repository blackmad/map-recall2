# Brief: Zeeburgerpad workshops and flats (BAG 0363100012180830)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012180830 --id=zeeburgerpad-rij`. Crops are under
`artifacts/landmark-briefs/zeeburgerpad-rij/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/zeeburgerpad-rij-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012180830 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1949 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 5.0 / 5.7 / 4.8 / 0.7 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 4.09 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/zeeburgerpad-rij/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-359 | N 359 | 20.6 m | TMX7316010203-001983_pano_0001_000174 | 2021-01-26 | 16 m | 13 deg | TMX7316010203-000353_pano_0003_000126 (2017) |
| w02-179 | S 179 | 20.6 m | recording_2025-06-19_09-55-15_00315 | 2025-06-19 | 7 m | 15 deg | b_20241211_0954_Track01_Sphere_00047 (2024) |

### w01-359: faces N (359 deg), 20.6 m

![w01-359 rectified](../../artifacts/landmark-briefs/zeeburgerpad-rij/w01-359.jpg)
![w01-359 2017](../../artifacts/landmark-briefs/zeeburgerpad-rij/w01-359.alt.jpg)
![w01-359 aimed](../../artifacts/landmark-briefs/zeeburgerpad-rij/w01-359.thumb.jpg)

Panorama TMX7316010203-001983_pano_0001_000174 (2021-01-26), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-001983_pano_0001_000174/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-359]`.

### w02-179: faces S (179 deg), 20.6 m

![w02-179 rectified](../../artifacts/landmark-briefs/zeeburgerpad-rij/w02-179.jpg)
![w02-179 2024](../../artifacts/landmark-briefs/zeeburgerpad-rij/w02-179.alt.jpg)
![w02-179 aimed](../../artifacts/landmark-briefs/zeeburgerpad-rij/w02-179.thumb.jpg)

Panorama recording_2025-06-19_09-55-15_00315 (2025-06-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-19_09-55-15_00315/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-179]`.
