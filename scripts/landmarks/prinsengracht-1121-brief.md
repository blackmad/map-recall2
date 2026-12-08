# Brief: prinsengracht-1121 (BAG 0363100012182618)

Generated 2026-12-08 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012182618 --id=prinsengracht-1121`. Crops are under
`artifacts/landmark-briefs/prinsengracht-1121/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/prinsengracht-1121-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012182618 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1905 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 13.5 / 13.9 / 12.4 / 0.2 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 12.16 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 4 (4 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/prinsengracht-1121/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-73 | E 73 | 12 m | **none: inferred** | - | - | - | - |
| w02-253 | W 253 | 11.8 m | **none: inferred** | - | - | - | - |
| w03-342 | N 342 | 7 m | recording_2025-07-14_06-43-08_01299 | 2025-07-14 | 27 m | 5 deg | b_20241203_1333_Track09_Sphere_00013 (2024) |
| w04-164 | S 164 | 7 m | TMX7316010203-002952_pano_0003_000944 | 2023-01-30 | 34 m | 0 deg | TMX7316010203-002040_pano_0001_001768 (2021) |

### w01-73: faces E (73 deg), 12 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w02-253: faces W (253 deg), 11.8 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w03-342: faces N (342 deg), 7 m

![w03-342 rectified](../../artifacts/landmark-briefs/prinsengracht-1121/w03-342.jpg)
![w03-342 2024](../../artifacts/landmark-briefs/prinsengracht-1121/w03-342.alt.jpg)
![w03-342 aimed](../../artifacts/landmark-briefs/prinsengracht-1121/w03-342.thumb.jpg)

Panorama recording_2025-07-14_06-43-08_01299 (2025-07-14), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-14_06-43-08_01299/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-342]`.

### w04-164: faces S (164 deg), 7 m

![w04-164 rectified](../../artifacts/landmark-briefs/prinsengracht-1121/w04-164.jpg)
![w04-164 2021](../../artifacts/landmark-briefs/prinsengracht-1121/w04-164.alt.jpg)
![w04-164 aimed](../../artifacts/landmark-briefs/prinsengracht-1121/w04-164.thumb.jpg)

Panorama TMX7316010203-002952_pano_0003_000944 (2023-01-30), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-002952_pano_0003_000944/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w04-164]`.
