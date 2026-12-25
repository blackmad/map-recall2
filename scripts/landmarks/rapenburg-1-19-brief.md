# Brief: rapenburg-1-19 (BAG 0363100012182736)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012182736 --id=rapenburg-1-19`. Crops are under
`artifacts/landmark-briefs/rapenburg-1-19/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/rapenburg-1-19-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012182736 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1896 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 18.7 / 0.0 / 18.5 / 1.3 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 17.22 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 3 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 4780** (Rijksmonument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/a48732d7-8f15-490f-a407-17fd900cbe4c?_format=json:
  (no description text)

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/rapenburg-1-19/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-222 | SW 222 | 7.4 m | TMX7316010203-002541_pano_0001_000478 | 2022-04-25 | 6 m | 18 deg | TMX7316010203-002031_pano_0001_000493 (2021) |
| w02-130 | SE 130 | 5.8 m | recording_2025-06-19_03-28-47_04074 | 2025-06-19 | 35 m | 35 deg | b_20250108_1041_Track13_Sphere_00035 (2024) |

### w01-222: faces SW (222 deg), 7.4 m

![w01-222 rectified](../../artifacts/landmark-briefs/rapenburg-1-19/w01-222.jpg)
![w01-222 2021](../../artifacts/landmark-briefs/rapenburg-1-19/w01-222.alt.jpg)
![w01-222 aimed](../../artifacts/landmark-briefs/rapenburg-1-19/w01-222.thumb.jpg)

Panorama TMX7316010203-002541_pano_0001_000478 (2022-04-25), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-002541_pano_0001_000478/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-222]`.

### w02-130: faces SE (130 deg), 5.8 m

![w02-130 rectified](../../artifacts/landmark-briefs/rapenburg-1-19/w02-130.jpg)
![w02-130 2024](../../artifacts/landmark-briefs/rapenburg-1-19/w02-130.alt.jpg)
![w02-130 aimed](../../artifacts/landmark-briefs/rapenburg-1-19/w02-130.thumb.jpg)

Panorama recording_2025-06-19_03-28-47_04074 (2025-06-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-19_03-28-47_04074/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-130]`.
