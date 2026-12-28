# Brief: prinsengracht-355-357 (BAG 0363100012168601)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012168601 --id=prinsengracht-355-357`. Crops are under
`artifacts/landmark-briefs/prinsengracht-355-357/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/prinsengracht-355-357-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012168601 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1905 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 15.9 / 15.9 / 14.3 / 0.5 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 16.48 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 4 (3 >= 4 m in this brief, 1 shorter/extra not shown) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 4323** (Rijksmonument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/82017870-789c-40d0-9a4a-3f8c006e7a87?_format=json:
  (no description text)

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/prinsengracht-355-357/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-184 | S 184 | 19.5 m | recording_2025-06-16_04-42-37_02848 | 2025-06-16 | 25 m | 36 deg | b_20241121_1354_Track03_Sphere_00433 (2024) |
| w02-273 | W 273 | 10.4 m | b_20241121_1354_Track03_Sphere_00437 | 2024-11-21 | 5 m | 37 deg | TMX7316010203-002971_pano_0005_000091 (2022) |
| w03-95 | E 95 | 5.5 m | **none: inferred** | - | - | - | - |

### w01-184: faces S (184 deg), 19.5 m

![w01-184 rectified](../../artifacts/landmark-briefs/prinsengracht-355-357/w01-184.jpg)
![w01-184 2024](../../artifacts/landmark-briefs/prinsengracht-355-357/w01-184.alt.jpg)
![w01-184 aimed](../../artifacts/landmark-briefs/prinsengracht-355-357/w01-184.thumb.jpg)

Panorama recording_2025-06-16_04-42-37_02848 (2025-06-16), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-16_04-42-37_02848/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-184]`.

### w02-273: faces W (273 deg), 10.4 m

![w02-273 rectified](../../artifacts/landmark-briefs/prinsengracht-355-357/w02-273.jpg)
![w02-273 2022](../../artifacts/landmark-briefs/prinsengracht-355-357/w02-273.alt.jpg)
![w02-273 aimed](../../artifacts/landmark-briefs/prinsengracht-355-357/w02-273.thumb.jpg)

Panorama b_20241121_1354_Track03_Sphere_00437 (2024-11-21), https://api.data.amsterdam.nl/panorama/panoramas/b_20241121_1354_Track03_Sphere_00437/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-273]`.

### w03-95: faces E (95 deg), 5.5 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.
