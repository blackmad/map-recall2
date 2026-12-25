# Brief: herengracht-527 (BAG 0363100012179345)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012179345 --id=herengracht-527`. Crops are under
`artifacts/landmark-briefs/herengracht-527/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/herengracht-527-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012179345 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1667 | BAG |
| BAG status / storeys | Pand in gebruik / 6 | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 20.6 / 20.7 / 19.1 / -0.1 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 19.21 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 1668** (Rijksmonument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/8237e013-3e16-4185-9b35-d9271cbe146f?_format=json:
  (no description text)

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/herengracht-527/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-193 | S 193 | 15.1 m | TMX7316010203-003004_pano_0004_000035 | 2023-03-20 | 5 m | 8 deg | TMX7316010203-001975_pano_0000_000590 (2021) |
| w02-13 | N 13 | 12.8 m | **none: inferred** | - | - | - | - |
| w03-103 | E 103 | 8 m | recording_2025-06-19_03-28-47_01795 | 2025-06-19 | 33 m | 53 deg | - |

### w01-193: faces S (193 deg), 15.1 m

![w01-193 rectified](../../artifacts/landmark-briefs/herengracht-527/w01-193.jpg)
![w01-193 2021](../../artifacts/landmark-briefs/herengracht-527/w01-193.alt.jpg)
![w01-193 aimed](../../artifacts/landmark-briefs/herengracht-527/w01-193.thumb.jpg)

Panorama TMX7316010203-003004_pano_0004_000035 (2023-03-20), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-003004_pano_0004_000035/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-193]`.

### w02-13: faces N (13 deg), 12.8 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w03-103: faces E (103 deg), 8 m

![w03-103 rectified](../../artifacts/landmark-briefs/herengracht-527/w03-103.jpg)
![w03-103 aimed](../../artifacts/landmark-briefs/herengracht-527/w03-103.thumb.jpg)

Panorama recording_2025-06-19_03-28-47_01795 (2025-06-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-19_03-28-47_01795/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-103]`.
