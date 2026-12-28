# Brief: herengracht-219-221 (BAG 0363100012167628)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012167628 --id=herengracht-219-221`. Crops are under
`artifacts/landmark-briefs/herengracht-219-221/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/herengracht-219-221-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012167628 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1619 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 15.8 / 15.8 / 14.6 / 0.7 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 13.92 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 1574** (Rijksmonument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/01c82ad8-6487-4801-a8ee-5558b9b7663b?_format=json:
  (no description text)

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/herengracht-219-221/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-190 | S 190 | 19.9 m | recording_2025-06-16_04-42-37_01133 | 2025-06-16 | 23 m | 34 deg | b_20241203_0939_Track01_Sphere_00346 (2024) |
| w02-275 | W 275 | 10.7 m | b_20241203_0939_Track01_Sphere_00351 | 2024-12-03 | 6 m | 23 deg | TMX7316010203-002950_pano_0000_000664 (2022) |
| w03-100 | E 100 | 5.2 m | **none: inferred** | - | - | - | - |

### w01-190: faces S (190 deg), 19.9 m

![w01-190 rectified](../../artifacts/landmark-briefs/herengracht-219-221/w01-190.jpg)
![w01-190 2024](../../artifacts/landmark-briefs/herengracht-219-221/w01-190.alt.jpg)
![w01-190 aimed](../../artifacts/landmark-briefs/herengracht-219-221/w01-190.thumb.jpg)

Panorama recording_2025-06-16_04-42-37_01133 (2025-06-16), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-16_04-42-37_01133/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-190]`.

### w02-275: faces W (275 deg), 10.7 m

![w02-275 rectified](../../artifacts/landmark-briefs/herengracht-219-221/w02-275.jpg)
![w02-275 2022](../../artifacts/landmark-briefs/herengracht-219-221/w02-275.alt.jpg)
![w02-275 aimed](../../artifacts/landmark-briefs/herengracht-219-221/w02-275.thumb.jpg)

Panorama b_20241203_0939_Track01_Sphere_00351 (2024-12-03), https://api.data.amsterdam.nl/panorama/panoramas/b_20241203_0939_Track01_Sphere_00351/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-275]`.

### w03-100: faces E (100 deg), 5.2 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.
