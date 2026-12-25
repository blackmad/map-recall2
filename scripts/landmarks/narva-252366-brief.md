# Brief: narva-252366 (BAG 0363100012252366)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012252366 --id=narva-252366`. Crops are under
`artifacts/landmark-briefs/narva-252366/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/narva-252366-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012252366 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 2021 | BAG |
| BAG status / storeys | Pand in gebruik / 7 | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 18.5 / 15.3 / 17.7 / -0.3 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 20 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 4 (4 >= 6 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/narva-252366/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-140 | SE 140 | 107.4 m | **none: inferred** | - | - | - | - |
| w02-320 | NW 320 | 107.3 m | 2025_09_29_07_20_07_01005 | 2025-09-29 | 28 m | 2 deg | recording_2024-10-16_06-25-31_02849 (2024) |
| w03-50 | NE 50 | 45 m | **none: inferred** | - | - | - | - |
| w04-230 | SW 230 | 45 m | 2025_09_29_07_54_42_00021 | 2025-09-29 | 8 m | 9 deg | recording_2024-10-16_06-25-31_02621 (2024) |

### w01-140: faces SE (140 deg), 107.4 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w02-320: faces NW (320 deg), 107.3 m

![w02-320 rectified](../../artifacts/landmark-briefs/narva-252366/w02-320.jpg)
![w02-320 2024](../../artifacts/landmark-briefs/narva-252366/w02-320.alt.jpg)
![w02-320 aimed](../../artifacts/landmark-briefs/narva-252366/w02-320.thumb.jpg)

Panorama 2025_09_29_07_20_07_01005 (2025-09-29), https://api.data.amsterdam.nl/panorama/panoramas/2025_09_29_07_20_07_01005/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-320]`.

### w03-50: faces NE (50 deg), 45 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w04-230: faces SW (230 deg), 45 m

![w04-230 rectified](../../artifacts/landmark-briefs/narva-252366/w04-230.jpg)
![w04-230 2024](../../artifacts/landmark-briefs/narva-252366/w04-230.alt.jpg)
![w04-230 aimed](../../artifacts/landmark-briefs/narva-252366/w04-230.thumb.jpg)

Panorama 2025_09_29_07_54_42_00021 (2025-09-29), https://api.data.amsterdam.nl/panorama/panoramas/2025_09_29_07_54_42_00021/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w04-230]`.
