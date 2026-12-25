# Brief: binnenkant-43-50 (BAG 0363100012181921)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012181921 --id=binnenkant-43-50`. Crops are under
`artifacts/landmark-briefs/binnenkant-43-50/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/binnenkant-43-50-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012181921 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1774 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 19.1 / 19.1 / 17.2 / 1.2 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 15.95 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 3 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 472** (Rijksmonument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/445fb6e1-b809-4563-9656-2e779894c63d?_format=json:
  (no description text)

- **Rijksmonument 472** (rijksmonument), https://monumentenregister.cultureelerfgoed.nl/monumenten/472:
  > Huis (tweede kwart zeventiende eeuw) met gevel (achttiende eeuw) onder rechte lijst met dakkapel (eerste helft negentiende eeuw).

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/binnenkant-43-50/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-42 | NE 42 | 4.5 m | **none: inferred** | - | - | - | - |
| w02-311 | NW 311 | 3.4 m | recording_2025-06-17_08-04-10_03974 | 2025-06-17 | 35 m | 35 deg | b_20250108_1349_Track09_Sphere_00072 (2024) |
| w03-223 | SW 223 | 3.1 m | recording_2025-06-17_08-04-10_03968 | 2025-06-17 | 7 m | 19 deg | b_20250108_1349_Track09_Sphere_00066 (2024) |

### w01-42: faces NE (42 deg), 4.5 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w02-311: faces NW (311 deg), 3.4 m

![w02-311 rectified](../../artifacts/landmark-briefs/binnenkant-43-50/w02-311.jpg)
![w02-311 2024](../../artifacts/landmark-briefs/binnenkant-43-50/w02-311.alt.jpg)
![w02-311 aimed](../../artifacts/landmark-briefs/binnenkant-43-50/w02-311.thumb.jpg)

Panorama recording_2025-06-17_08-04-10_03974 (2025-06-17), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-17_08-04-10_03974/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-311]`.

### w03-223: faces SW (223 deg), 3.1 m

![w03-223 rectified](../../artifacts/landmark-briefs/binnenkant-43-50/w03-223.jpg)
![w03-223 2024](../../artifacts/landmark-briefs/binnenkant-43-50/w03-223.alt.jpg)
![w03-223 aimed](../../artifacts/landmark-briefs/binnenkant-43-50/w03-223.thumb.jpg)

Panorama recording_2025-06-17_08-04-10_03968 (2025-06-17), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-17_08-04-10_03968/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-223]`.
