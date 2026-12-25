# Brief: Zeeburgerdijk: flats of 2000 (BAG 0363100012103210)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012103210 --id=zeeburgerdijk-2000`. Crops are under
`artifacts/landmark-briefs/zeeburgerdijk-2000/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/zeeburgerdijk-2000-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012103210 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 2000 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 24.8 / 0.0 / 23.9 / 1.9 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 22.06 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/zeeburgerdijk-2000/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-0 | N 0 | 13.1 m | recording_2025-06-16_08-26-12_00982 | 2025-06-16 | 21 m | 4 deg | recording_2024-09-16_07-18-19_01978 (2024) |
| w02-103 | E 103 | 9.7 m | recording_2025-09-26_07-29-39_00895 | 2025-09-26 | 11 m | 12 deg | recording_2024-09-16_07-18-19_01464 (2024) |

### w01-0: faces N (0 deg), 13.1 m

![w01-0 rectified](../../artifacts/landmark-briefs/zeeburgerdijk-2000/w01-0.jpg)
![w01-0 2024](../../artifacts/landmark-briefs/zeeburgerdijk-2000/w01-0.alt.jpg)
![w01-0 aimed](../../artifacts/landmark-briefs/zeeburgerdijk-2000/w01-0.thumb.jpg)

Panorama recording_2025-06-16_08-26-12_00982 (2025-06-16), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-16_08-26-12_00982/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-0]`.

### w02-103: faces E (103 deg), 9.7 m

![w02-103 rectified](../../artifacts/landmark-briefs/zeeburgerdijk-2000/w02-103.jpg)
![w02-103 2024](../../artifacts/landmark-briefs/zeeburgerdijk-2000/w02-103.alt.jpg)
![w02-103 aimed](../../artifacts/landmark-briefs/zeeburgerdijk-2000/w02-103.thumb.jpg)

Panorama recording_2025-09-26_07-29-39_00895 (2025-09-26), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-26_07-29-39_00895/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-103]`.
