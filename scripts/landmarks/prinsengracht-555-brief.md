# Brief: prinsengracht-555 (BAG 0363100012174849)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012174849 --id=prinsengracht-555`. Crops are under
`artifacts/landmark-briefs/prinsengracht-555/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/prinsengracht-555-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012174849 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1979 | BAG |
| BAG status / storeys | Pand in gebruik / 5 | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 14.7 / 0.0 / 14.6 / 0.2 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 14.36 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/prinsengracht-555/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-184 | S 184 | 17.9 m | recording_2025-06-16_04-42-37_02248 | 2025-06-16 | 24 m | 31 deg | b_20241121_1354_Track03_Sphere_00353 (2024) |
| w02-275 | W 275 | 4.7 m | TMX7316010203-003047_pano_0009_000017 | 2023-04-17 | 5 m | 17 deg | TMX7316010203-001974_pano_0000_000911 (2021) |

### w01-184: faces S (184 deg), 17.9 m

![w01-184 rectified](../../artifacts/landmark-briefs/prinsengracht-555/w01-184.jpg)
![w01-184 2024](../../artifacts/landmark-briefs/prinsengracht-555/w01-184.alt.jpg)
![w01-184 aimed](../../artifacts/landmark-briefs/prinsengracht-555/w01-184.thumb.jpg)

Panorama recording_2025-06-16_04-42-37_02248 (2025-06-16), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-16_04-42-37_02248/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-184]`.

### w02-275: faces W (275 deg), 4.7 m

![w02-275 2021](../../artifacts/landmark-briefs/prinsengracht-555/w02-275.alt.jpg)

Panorama TMX7316010203-003047_pano_0009_000017 (2023-04-17), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-003047_pano_0009_000017/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-275]`.
