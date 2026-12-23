# Brief: The Movies (BAG 0363100012172951)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012172951 --id=the-movies`. Crops are under
`artifacts/landmark-briefs/the-movies/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/the-movies-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012172951 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1005 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 13.2 / 13.2 / 11.7 / 2.1 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 9.6 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 3 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 1326** (Rijksmonument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/ca86963b-862a-4bec-8889-38e29fbcaab4?_format=json:
  (no description text)

- **Rijksmonument 1326** (rijksmonument), https://monumentenregister.cultureelerfgoed.nl/monumenten/1326:
  > Pand met gevel van het "type met grote blokken" (eerste helft zeventiende eeuw) waarvan de trappentop in de negentiende eeuw is gewijzigd in een ingezwenkte hals. Goede late roedenverdeling.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/the-movies/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-43 | NE 43 | 4 m | recording_2025-07-03_06-23-16_00289 | 2025-07-03 | 9 m | 31 deg | b_20241211_1256_Track12_Sphere_00585 (2024) |
| w02-222 | SW 222 | 3.9 m | recording_2025-07-03_06-23-16_00424 | 2025-07-03 | 25 m | 3 deg | b_20241216_0911_Track48_Sphere_00041 (2024) |

### w01-43: faces NE (43 deg), 4 m

![w01-43 rectified](../../artifacts/landmark-briefs/the-movies/w01-43.jpg)
![w01-43 2024](../../artifacts/landmark-briefs/the-movies/w01-43.alt.jpg)
![w01-43 aimed](../../artifacts/landmark-briefs/the-movies/w01-43.thumb.jpg)

Panorama recording_2025-07-03_06-23-16_00289 (2025-07-03), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-03_06-23-16_00289/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-43]`.

### w02-222: faces SW (222 deg), 3.9 m

![w02-222 rectified](../../artifacts/landmark-briefs/the-movies/w02-222.jpg)
![w02-222 2024](../../artifacts/landmark-briefs/the-movies/w02-222.alt.jpg)
![w02-222 aimed](../../artifacts/landmark-briefs/the-movies/w02-222.thumb.jpg)

Panorama recording_2025-07-03_06-23-16_00424 (2025-07-03), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-03_06-23-16_00424/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-222]`.
