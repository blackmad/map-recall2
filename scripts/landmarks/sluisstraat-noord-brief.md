# Brief: Mary van der Sluisstraat: flats of 2015, north (BAG 0363100012243732)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012243732 --id=sluisstraat-noord`. Crops are under
`artifacts/landmark-briefs/sluisstraat-noord/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/sluisstraat-noord-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012243732 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 2015 | BAG |
| BAG status / storeys | Pand in gebruik / 7 | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 24.5 / 21.7 / 23.7 / 1.3 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 22.41 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/sluisstraat-noord/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-302 | NW 302 | 43 m | recording_2025-09-25_09-56-37_00219 | 2025-09-25 | 9 m | 31 deg | recording_2024-09-19_07-10-09_01713 (2024) |
| w02-122 | SE 122 | 39.5 m | recording_2024-09-19_07-10-09_02095 | 2024-09-19 | 35 m | 38 deg | - |
| w03-42 | NE 42 | 21.3 m | recording_2025-09-25_09-56-37_00230 | 2025-09-25 | 34 m | 38 deg | recording_2024-09-19_07-10-09_02087 (2024) |

### w01-302: faces NW (302 deg), 43 m

![w01-302 rectified](../../artifacts/landmark-briefs/sluisstraat-noord/w01-302.jpg)
![w01-302 2024](../../artifacts/landmark-briefs/sluisstraat-noord/w01-302.alt.jpg)
![w01-302 aimed](../../artifacts/landmark-briefs/sluisstraat-noord/w01-302.thumb.jpg)

Panorama recording_2025-09-25_09-56-37_00219 (2025-09-25), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-25_09-56-37_00219/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-302]`.

### w02-122: faces SE (122 deg), 39.5 m

![w02-122 rectified](../../artifacts/landmark-briefs/sluisstraat-noord/w02-122.jpg)
![w02-122 aimed](../../artifacts/landmark-briefs/sluisstraat-noord/w02-122.thumb.jpg)

Panorama recording_2024-09-19_07-10-09_02095 (2024-09-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2024-09-19_07-10-09_02095/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-122]`.

### w03-42: faces NE (42 deg), 21.3 m

![w03-42 rectified](../../artifacts/landmark-briefs/sluisstraat-noord/w03-42.jpg)
![w03-42 2024](../../artifacts/landmark-briefs/sluisstraat-noord/w03-42.alt.jpg)
![w03-42 aimed](../../artifacts/landmark-briefs/sluisstraat-noord/w03-42.thumb.jpg)

Panorama recording_2025-09-25_09-56-37_00230 (2025-09-25), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-25_09-56-37_00230/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-42]`.
