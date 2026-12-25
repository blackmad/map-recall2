# Brief: prinsengracht-571-573 (BAG 0363100012174847)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012174847 --id=prinsengracht-571-573`. Crops are under
`artifacts/landmark-briefs/prinsengracht-571-573/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/prinsengracht-571-573-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012174847 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1937 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 18.1 / 18.2 / 16.5 / 0.2 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 16.31 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/prinsengracht-571-573/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-5 | N 5 | 13.4 m | recording_2025-06-16_04-42-37_02256 | 2025-06-16 | 23 m | 29 deg | b_20241121_1354_Track03_Sphere_00361 (2024) |
| w02-273 | W 273 | 11.5 m | TMX7316010203-003047_pano_0009_000015 | 2023-04-17 | 5 m | 21 deg | TMX7316010203-001974_pano_0000_000918 (2021) |
| w03-94 | E 94 | 5.6 m | **none: inferred** | - | - | - | - |

### w01-5: faces N (5 deg), 13.4 m

![w01-5 rectified](../../artifacts/landmark-briefs/prinsengracht-571-573/w01-5.jpg)
![w01-5 2024](../../artifacts/landmark-briefs/prinsengracht-571-573/w01-5.alt.jpg)
![w01-5 aimed](../../artifacts/landmark-briefs/prinsengracht-571-573/w01-5.thumb.jpg)

Panorama recording_2025-06-16_04-42-37_02256 (2025-06-16), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-16_04-42-37_02256/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-5]`.

### w02-273: faces W (273 deg), 11.5 m

![w02-273 2021](../../artifacts/landmark-briefs/prinsengracht-571-573/w02-273.alt.jpg)

Panorama TMX7316010203-003047_pano_0009_000015 (2023-04-17), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-003047_pano_0009_000015/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-273]`.

### w03-94: faces E (94 deg), 5.6 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.
