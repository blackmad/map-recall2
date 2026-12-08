# Brief: utrechtsestraat-20-30 (BAG 0363100012178967)

Generated 2026-12-08 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012178967 --id=utrechtsestraat-20-30`. Crops are under
`artifacts/landmark-briefs/utrechtsestraat-20-30/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/utrechtsestraat-20-30-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012178967 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1894 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 18.1 / 0.0 / 17.9 / 1.0 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 16.91 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 4 (4 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 518371** (Rijksmonument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/26a3b648-9afc-4c8b-b889-d3d7ffdb896a?_format=json:
  (no description text)

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/utrechtsestraat-20-30/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-345 | N 345 | 20.2 m | recording_2025-06-19_03-28-47_02346 | 2025-06-19 | 35 m | 32 deg | b_20241203_0939_Track01_Sphere_01021 (2024) |
| w02-77 | E 77 | 18 m | recording_2025-06-19_03-28-47_02338 | 2025-06-19 | 7 m | 10 deg | b_20241203_0939_Track01_Sphere_01027 (2024) |
| w03-344 | N 344 | 4.8 m | b_20241203_0939_Track01_Sphere_01022 | 2024-12-03 | 35 m | 53 deg | - |
| w04-248 | W 248 | 4.2 m | **none: inferred** | - | - | - | - |

### w01-345: faces N (345 deg), 20.2 m

![w01-345 rectified](../../artifacts/landmark-briefs/utrechtsestraat-20-30/w01-345.jpg)
![w01-345 2024](../../artifacts/landmark-briefs/utrechtsestraat-20-30/w01-345.alt.jpg)
![w01-345 aimed](../../artifacts/landmark-briefs/utrechtsestraat-20-30/w01-345.thumb.jpg)

Panorama recording_2025-06-19_03-28-47_02346 (2025-06-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-19_03-28-47_02346/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-345]`.

### w02-77: faces E (77 deg), 18 m

![w02-77 rectified](../../artifacts/landmark-briefs/utrechtsestraat-20-30/w02-77.jpg)
![w02-77 2024](../../artifacts/landmark-briefs/utrechtsestraat-20-30/w02-77.alt.jpg)
![w02-77 aimed](../../artifacts/landmark-briefs/utrechtsestraat-20-30/w02-77.thumb.jpg)

Panorama recording_2025-06-19_03-28-47_02338 (2025-06-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-19_03-28-47_02338/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-77]`.

### w03-344: faces N (344 deg), 4.8 m

![w03-344 rectified](../../artifacts/landmark-briefs/utrechtsestraat-20-30/w03-344.jpg)
![w03-344 aimed](../../artifacts/landmark-briefs/utrechtsestraat-20-30/w03-344.thumb.jpg)

Panorama b_20241203_0939_Track01_Sphere_01022 (2024-12-03), https://api.data.amsterdam.nl/panorama/panoramas/b_20241203_0939_Track01_Sphere_01022/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-344]`.

### w04-248: faces W (248 deg), 4.2 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.
