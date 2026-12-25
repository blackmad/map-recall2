# Brief: Zuid: red brick offices with grey courses under a wide low roof (BAG 0363100012093534)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012093534 --id=modern-vermeerstraat`. Crops are under
`artifacts/landmark-briefs/modern-vermeerstraat/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/modern-vermeerstraat-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012093534 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1965 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 19.9 / 19.9 / 18.4 / 0.5 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 17.93 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 6 (5 >= 4 m in this brief, 1 shorter/extra not shown) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/modern-vermeerstraat/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-193 | S 193 | 25.5 m | b_20241211_0838_Track20_Sphere_00007 | 2024-12-11 | 34 m | 39 deg | TMX7316010203-001892_pano_0000_000511 (2020) |
| w02-13 | N 13 | 25.5 m | TMX7316010203-001892_pano_0000_000525 | 2020-08-27 | 35 m | 40 deg | TMX7316010203-000784_pano_0000_001070 (2018) |
| w03-103 | E 103 | 16.5 m | **none: inferred** | - | - | - | - |
| w04-282 | W 282 | 6.8 m | recording_2025-07-30_09-27-21_00644 | 2025-07-30 | 24 m | 2 deg | b_20241211_0838_Track29_Sphere_00066 (2024) |
| w05-284 | W 284 | 6.7 m | recording_2025-07-30_09-27-21_00642 | 2025-07-30 | 24 m | 3 deg | b_20241211_0838_Track29_Sphere_00068 (2024) |

### w01-193: faces S (193 deg), 25.5 m

![w01-193 rectified](../../artifacts/landmark-briefs/modern-vermeerstraat/w01-193.jpg)
![w01-193 2020](../../artifacts/landmark-briefs/modern-vermeerstraat/w01-193.alt.jpg)
![w01-193 aimed](../../artifacts/landmark-briefs/modern-vermeerstraat/w01-193.thumb.jpg)

Panorama b_20241211_0838_Track20_Sphere_00007 (2024-12-11), https://api.data.amsterdam.nl/panorama/panoramas/b_20241211_0838_Track20_Sphere_00007/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-193]`.

### w02-13: faces N (13 deg), 25.5 m

![w02-13 rectified](../../artifacts/landmark-briefs/modern-vermeerstraat/w02-13.jpg)
![w02-13 2018](../../artifacts/landmark-briefs/modern-vermeerstraat/w02-13.alt.jpg)
![w02-13 aimed](../../artifacts/landmark-briefs/modern-vermeerstraat/w02-13.thumb.jpg)

Panorama TMX7316010203-001892_pano_0000_000525 (2020-08-27), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-001892_pano_0000_000525/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-13]`.

### w03-103: faces E (103 deg), 16.5 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w04-282: faces W (282 deg), 6.8 m

![w04-282 rectified](../../artifacts/landmark-briefs/modern-vermeerstraat/w04-282.jpg)
![w04-282 2024](../../artifacts/landmark-briefs/modern-vermeerstraat/w04-282.alt.jpg)
![w04-282 aimed](../../artifacts/landmark-briefs/modern-vermeerstraat/w04-282.thumb.jpg)

Panorama recording_2025-07-30_09-27-21_00644 (2025-07-30), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-30_09-27-21_00644/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w04-282]`.

### w05-284: faces W (284 deg), 6.7 m

![w05-284 rectified](../../artifacts/landmark-briefs/modern-vermeerstraat/w05-284.jpg)
![w05-284 2024](../../artifacts/landmark-briefs/modern-vermeerstraat/w05-284.alt.jpg)
![w05-284 aimed](../../artifacts/landmark-briefs/modern-vermeerstraat/w05-284.thumb.jpg)

Panorama recording_2025-07-30_09-27-21_00642 (2025-07-30), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-30_09-27-21_00642/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w05-284]`.
