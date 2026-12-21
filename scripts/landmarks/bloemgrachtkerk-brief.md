# Brief: bloemgrachtkerk (BAG 0363100012168159)

Generated 2026-12-20 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012168159 --id=bloemgrachtkerk`. Crops are under
`artifacts/landmark-briefs/bloemgrachtkerk/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/bloemgrachtkerk-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012168159 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1860 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 16.2 / 16.4 / 14.5 / 0.5 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 14.07 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 518325** (Rijksmonument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/c25fd41c-062b-4fa1-96ee-67a63b59a8d2?_format=json:
  (no description text)

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/bloemgrachtkerk/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-341 | N 341 | 11.4 m | recording_2025-07-03_08-35-58_00088 | 2025-07-03 | 22 m | 4 deg | b_20241216_0911_Track06_Sphere_00041 (2024) |
| w02-160 | S 160 | 11.4 m | recording_2025-07-03_08-35-58_00675 | 2025-07-03 | 24 m | 4 deg | b_20241216_0911_Track09_Sphere_00057 (2024) |

### w01-341: faces N (341 deg), 11.4 m

![w01-341 rectified](../../artifacts/landmark-briefs/bloemgrachtkerk/w01-341.jpg)
![w01-341 2024](../../artifacts/landmark-briefs/bloemgrachtkerk/w01-341.alt.jpg)
![w01-341 aimed](../../artifacts/landmark-briefs/bloemgrachtkerk/w01-341.thumb.jpg)

Panorama recording_2025-07-03_08-35-58_00088 (2025-07-03), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-03_08-35-58_00088/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-341]`.

### w02-160: faces S (160 deg), 11.4 m

![w02-160 rectified](../../artifacts/landmark-briefs/bloemgrachtkerk/w02-160.jpg)
![w02-160 2024](../../artifacts/landmark-briefs/bloemgrachtkerk/w02-160.alt.jpg)
![w02-160 aimed](../../artifacts/landmark-briefs/bloemgrachtkerk/w02-160.thumb.jpg)

Panorama recording_2025-07-03_08-35-58_00675 (2025-07-03), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-03_08-35-58_00675/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-160]`.
