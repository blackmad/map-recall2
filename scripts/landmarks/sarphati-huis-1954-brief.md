# Brief: Sarphatistraat: red brick house of 1954 with a railed top floor (BAG 0363100012181020)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012181020 --id=sarphati-huis-1954`. Crops are under
`artifacts/landmark-briefs/sarphati-huis-1954/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/sarphati-huis-1954-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012181020 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1954 | BAG |
| BAG status / storeys | Pand in gebruik / 5 | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 17.2 / 0.0 / 16.6 / 0.3 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 16.33 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/sarphati-huis-1954/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-162 | S 162 | 7 m | recording_2025-06-19_04-38-42_03119 | 2025-06-19 | 20 m | 6 deg | b_20241204_1003_Track15_Sphere_00035 (2024) |
| w02-342 | N 342 | 7 m | recording_2025-06-19_04-38-42_02669 | 2025-06-19 | 21 m | 1 deg | b_20250120_1330_Track01_Sphere_00038 (2024) |

### w01-162: faces S (162 deg), 7 m

![w01-162 rectified](../../artifacts/landmark-briefs/sarphati-huis-1954/w01-162.jpg)
![w01-162 2024](../../artifacts/landmark-briefs/sarphati-huis-1954/w01-162.alt.jpg)
![w01-162 aimed](../../artifacts/landmark-briefs/sarphati-huis-1954/w01-162.thumb.jpg)

Panorama recording_2025-06-19_04-38-42_03119 (2025-06-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-19_04-38-42_03119/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-162]`.

### w02-342: faces N (342 deg), 7 m

![w02-342 rectified](../../artifacts/landmark-briefs/sarphati-huis-1954/w02-342.jpg)
![w02-342 2024](../../artifacts/landmark-briefs/sarphati-huis-1954/w02-342.alt.jpg)
![w02-342 aimed](../../artifacts/landmark-briefs/sarphati-huis-1954/w02-342.thumb.jpg)

Panorama recording_2025-06-19_04-38-42_02669 (2025-06-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-19_04-38-42_02669/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-342]`.
