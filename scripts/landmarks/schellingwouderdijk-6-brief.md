# Brief: Schellingwouderdijk: low houses under red tiles (BAG 0363100012158111)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012158111 --id=schellingwouderdijk-6`. Crops are under
`artifacts/landmark-briefs/schellingwouderdijk-6/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/schellingwouderdijk-6-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012158111 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1937 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 8.7 / 8.4 / 8.4 / -0.2 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 8.56 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/schellingwouderdijk-6/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-297 | NW 297 | 5.9 m | recording_2025-10-01_13-17-59_00159 | 2025-10-01 | 22 m | 21 deg | recording_2024-08-29_08-32-17_04802 (2024) |
| w02-27 | NE 27 | 5.7 m | **none: inferred** | - | - | - | - |
| w03-206 | SW 206 | 5.6 m | recording_2025-10-01_13-17-59_00154 | 2025-10-01 | 5 m | 14 deg | recording_2024-08-29_08-32-17_04807 (2024) |

### w01-297: faces NW (297 deg), 5.9 m

![w01-297 rectified](../../artifacts/landmark-briefs/schellingwouderdijk-6/w01-297.jpg)
![w01-297 2024](../../artifacts/landmark-briefs/schellingwouderdijk-6/w01-297.alt.jpg)
![w01-297 aimed](../../artifacts/landmark-briefs/schellingwouderdijk-6/w01-297.thumb.jpg)

Panorama recording_2025-10-01_13-17-59_00159 (2025-10-01), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-10-01_13-17-59_00159/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-297]`.

### w02-27: faces NE (27 deg), 5.7 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w03-206: faces SW (206 deg), 5.6 m

![w03-206 rectified](../../artifacts/landmark-briefs/schellingwouderdijk-6/w03-206.jpg)
![w03-206 2024](../../artifacts/landmark-briefs/schellingwouderdijk-6/w03-206.alt.jpg)
![w03-206 aimed](../../artifacts/landmark-briefs/schellingwouderdijk-6/w03-206.thumb.jpg)

Panorama recording_2025-10-01_13-17-59_00154 (2025-10-01), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-10-01_13-17-59_00154/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-206]`.
