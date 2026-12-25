# Brief: Schellingwouderdijk: the terrace with white bands (BAG 0363100012160207)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012160207 --id=schellingwouderdijk-4`. Crops are under
`artifacts/landmark-briefs/schellingwouderdijk-4/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/schellingwouderdijk-4-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012160207 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1933 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 8.2 / 8.6 / 7.7 / -0.6 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 8.24 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/schellingwouderdijk-4/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-280 | W 280 | 12.2 m | recording_2025-10-01_13-17-59_00183 | 2025-10-01 | 22 m | 30 deg | recording_2024-08-29_08-32-17_04778 (2024) |
| w02-189 | S 189 | 5.7 m | recording_2025-10-01_13-17-59_00178 | 2025-10-01 | 5 m | 35 deg | TMX7316010203-001261_pano_0000_001648 (2019) |
| w03-11 | N 11 | 5.6 m | **none: inferred** | - | - | - | - |

### w01-280: faces W (280 deg), 12.2 m

![w01-280 rectified](../../artifacts/landmark-briefs/schellingwouderdijk-4/w01-280.jpg)
![w01-280 2024](../../artifacts/landmark-briefs/schellingwouderdijk-4/w01-280.alt.jpg)
![w01-280 aimed](../../artifacts/landmark-briefs/schellingwouderdijk-4/w01-280.thumb.jpg)

Panorama recording_2025-10-01_13-17-59_00183 (2025-10-01), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-10-01_13-17-59_00183/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-280]`.

### w02-189: faces S (189 deg), 5.7 m

![w02-189 rectified](../../artifacts/landmark-briefs/schellingwouderdijk-4/w02-189.jpg)
![w02-189 2019](../../artifacts/landmark-briefs/schellingwouderdijk-4/w02-189.alt.jpg)
![w02-189 aimed](../../artifacts/landmark-briefs/schellingwouderdijk-4/w02-189.thumb.jpg)

Panorama recording_2025-10-01_13-17-59_00178 (2025-10-01), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-10-01_13-17-59_00178/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-189]`.

### w03-11: faces N (11 deg), 5.6 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.
