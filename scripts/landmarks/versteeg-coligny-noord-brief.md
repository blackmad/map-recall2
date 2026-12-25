# Brief: versteeg-coligny-noord (BAG 0363100012112601)

Generated 2026-12-08 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012112601 --id=versteeg-coligny-noord`. Crops are under
`artifacts/landmark-briefs/versteeg-coligny-noord/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/versteeg-coligny-noord-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012112601 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1937 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 14.6 / 5.7 / 14.4 / 0.4 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 14.16 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 200002** (Gemeentelijk monument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/aef46aca-843e-44a5-b772-6a6d6490bb21?_format=json:
  (no description text)

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/versteeg-coligny-noord/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-134 | SE 134 | 79.7 m | **none: inferred** | - | - | - | - |
| w02-314 | NW 314 | 78.4 m | 2025_09_26_07_41_39_00168 | 2025-09-26 | 7 m | 15 deg | terdam_21112024_Track41_Sphere_00065 (2024) |

### w01-134: faces SE (134 deg), 79.7 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w02-314: faces NW (314 deg), 78.4 m

![w02-314 rectified](../../artifacts/landmark-briefs/versteeg-coligny-noord/w02-314.jpg)
![w02-314 2024](../../artifacts/landmark-briefs/versteeg-coligny-noord/w02-314.alt.jpg)
![w02-314 aimed](../../artifacts/landmark-briefs/versteeg-coligny-noord/w02-314.thumb.jpg)

Panorama 2025_09_26_07_41_39_00168 (2025-09-26), https://api.data.amsterdam.nl/panorama/panoramas/2025_09_26_07_41_39_00168/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-314]`.
