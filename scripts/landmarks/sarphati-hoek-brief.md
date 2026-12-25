# Brief: Sarphatistraat: a dark brick corner with tall slots and a top floor standing out over the street (BAG 0363100012170472)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012170472 --id=sarphati-hoek`. Crops are under
`artifacts/landmark-briefs/sarphati-hoek/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/sarphati-hoek-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012170472 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 2002 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 27.0 / 0.0 / 26.6 / 0.6 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 26.03 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/sarphati-hoek/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-253 | W 253 | 40.1 m | recording_2025-06-19_04-38-42_02737 | 2025-06-19 | 19 m | 7 deg | b_20241210_1246_Track30_Sphere_00084 (2024) |
| w02-162 | S 162 | 17.6 m | recording_2025-06-19_04-38-42_03199 | 2025-06-19 | 22 m | 1 deg | b_20241204_1003_Track15_Sphere_00059 (2024) |

### w01-253: faces W (253 deg), 40.1 m

![w01-253 rectified](../../artifacts/landmark-briefs/sarphati-hoek/w01-253.jpg)
![w01-253 2024](../../artifacts/landmark-briefs/sarphati-hoek/w01-253.alt.jpg)
![w01-253 aimed](../../artifacts/landmark-briefs/sarphati-hoek/w01-253.thumb.jpg)

Panorama recording_2025-06-19_04-38-42_02737 (2025-06-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-19_04-38-42_02737/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-253]`.

### w02-162: faces S (162 deg), 17.6 m

![w02-162 rectified](../../artifacts/landmark-briefs/sarphati-hoek/w02-162.jpg)
![w02-162 2024](../../artifacts/landmark-briefs/sarphati-hoek/w02-162.alt.jpg)
![w02-162 aimed](../../artifacts/landmark-briefs/sarphati-hoek/w02-162.thumb.jpg)

Panorama recording_2025-06-19_04-38-42_03199 (2025-06-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-19_04-38-42_03199/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-162]`.
