# Brief: singel-421 (BAG 0363100012175032)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012175032 --id=singel-421`. Crops are under
`artifacts/landmark-briefs/singel-421/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/singel-421-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012175032 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1606 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 19.5 / 19.9 / 17.3 / 0.7 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 16.58 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 5246** (Rijksmonument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/12a84d77-e408-4218-85a7-a31cbadb0dad?_format=json:
  (no description text)

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/singel-421/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-61 | NE 61 | 32.6 m | **none: inferred** | - | - | - | - |
| w02-232 | SW 232 | 18.7 m | recording_2025-06-16_06-42-40_00617 | 2025-06-16 | 14 m | 3 deg | b_20250109_1300_Track05_Sphere_00258 (2024) |
| w03-330 | NW 330 | 7.5 m | b_20250109_1300_Track05_Sphere_00354 | 2025-01-09 | 33 m | 47 deg | - |

### w01-61: faces NE (61 deg), 32.6 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w02-232: faces SW (232 deg), 18.7 m

![w02-232 rectified](../../artifacts/landmark-briefs/singel-421/w02-232.jpg)
![w02-232 2024](../../artifacts/landmark-briefs/singel-421/w02-232.alt.jpg)
![w02-232 aimed](../../artifacts/landmark-briefs/singel-421/w02-232.thumb.jpg)

Panorama recording_2025-06-16_06-42-40_00617 (2025-06-16), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-16_06-42-40_00617/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-232]`.

### w03-330: faces NW (330 deg), 7.5 m

![w03-330 rectified](../../artifacts/landmark-briefs/singel-421/w03-330.jpg)
![w03-330 aimed](../../artifacts/landmark-briefs/singel-421/w03-330.thumb.jpg)

Panorama b_20250109_1300_Track05_Sphere_00354 (2025-01-09), https://api.data.amsterdam.nl/panorama/panoramas/b_20250109_1300_Track05_Sphere_00354/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-330]`.
