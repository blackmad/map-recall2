# Brief: Theater Amsterdam (BAG 0363100012242100)

Generated 2026-12-25 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012242100 --id=theater-amsterdam`. Crops are under
`artifacts/landmark-briefs/theater-amsterdam/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/theater-amsterdam-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012242100 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 2014 | BAG |
| BAG status / storeys | Pand in gebruik / 4 | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 19.9 / 16.9 / 17.6 / 1.0 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 20 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 5 (5 >= 6 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/theater-amsterdam/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-254 | W 254 | 70.4 m | **none: inferred** | - | - | - | - |
| w02-344 | N 344 | 60.6 m | **none: inferred** | - | - | - | - |
| w03-164 | S 164 | 45.9 m | 2025_10_02_11_11_01_00095 | 2025-10-02 | 34 m | 52 deg | - |
| w04-74 | E 74 | 25.1 m | **none: inferred** | - | - | - | - |
| w05-162 | S 162 | 14.7 m | **none: inferred** | - | - | - | - |

### w01-254: faces W (254 deg), 70.4 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w02-344: faces N (344 deg), 60.6 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w03-164: faces S (164 deg), 45.9 m

![w03-164 rectified](../../artifacts/landmark-briefs/theater-amsterdam/w03-164.jpg)
![w03-164 aimed](../../artifacts/landmark-briefs/theater-amsterdam/w03-164.thumb.jpg)

Panorama 2025_10_02_11_11_01_00095 (2025-10-02), https://api.data.amsterdam.nl/panorama/panoramas/2025_10_02_11_11_01_00095/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-164]`.

### w04-74: faces E (74 deg), 25.1 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w05-162: faces S (162 deg), 14.7 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.
