# Brief: herengracht-480 (BAG 0363100012167958)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012167958 --id=herengracht-480`. Crops are under
`artifacts/landmark-briefs/herengracht-480/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/herengracht-480-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012167958 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1670 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 18.7 / 18.9 / 17.5 / 0.8 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 16.69 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 8 (3 >= 4 m in this brief, 5 shorter/extra not shown) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 1868** (Rijksmonument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/95307a33-8ce7-45f7-a7f4-77c6f5028b38?_format=json:
  (no description text)

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/herengracht-480/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-12 | N 12 | 14.9 m | recording_2025-06-16_06-42-40_00441 | 2025-06-16 | 6 m | 35 deg | b_20241203_0939_Track01_Sphere_00934 (2024) |
| w02-103 | E 103 | 9.8 m | b_20241203_0939_Track01_Sphere_00937 | 2024-12-03 | 34 m | 55 deg | - |
| w03-283 | W 283 | 6.4 m | **none: inferred** | - | - | - | - |

### w01-12: faces N (12 deg), 14.9 m

![w01-12 rectified](../../artifacts/landmark-briefs/herengracht-480/w01-12.jpg)
![w01-12 2024](../../artifacts/landmark-briefs/herengracht-480/w01-12.alt.jpg)
![w01-12 aimed](../../artifacts/landmark-briefs/herengracht-480/w01-12.thumb.jpg)

Panorama recording_2025-06-16_06-42-40_00441 (2025-06-16), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-16_06-42-40_00441/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-12]`.

### w02-103: faces E (103 deg), 9.8 m

![w02-103 rectified](../../artifacts/landmark-briefs/herengracht-480/w02-103.jpg)
![w02-103 aimed](../../artifacts/landmark-briefs/herengracht-480/w02-103.thumb.jpg)

Panorama b_20241203_0939_Track01_Sphere_00937 (2024-12-03), https://api.data.amsterdam.nl/panorama/panoramas/b_20241203_0939_Track01_Sphere_00937/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-103]`.

### w03-283: faces W (283 deg), 6.4 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.
