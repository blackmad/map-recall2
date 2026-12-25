# Brief: Schellingwouderdijk: two red-tiled pairs and a black barn (BAG 0363100012103862)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012103862 --id=schellingwouderdijk-12`. Crops are under
`artifacts/landmark-briefs/schellingwouderdijk-12/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/schellingwouderdijk-12-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012103862 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1953 | BAG |
| BAG status / storeys | Pand in gebruik / 3 | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 11.2 / 11.1 / 10.7 / 0.2 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 10.48 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/schellingwouderdijk-12/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-304 | NW 304 | 7.6 m | recording_2025-10-01_13-17-59_00059 | 2025-10-01 | 22 m | 33 deg | recording_2024-08-29_08-32-17_04929 (2024) |
| w02-214 | SW 214 | 6.2 m | recording_2025-10-01_13-17-59_00063 | 2025-10-01 | 8 m | 10 deg | recording_2024-08-29_08-32-17_04934 (2024) |
| w03-34 | NE 34 | 6.2 m | **none: inferred** | - | - | - | - |

### w01-304: faces NW (304 deg), 7.6 m

![w01-304 rectified](../../artifacts/landmark-briefs/schellingwouderdijk-12/w01-304.jpg)
![w01-304 2024](../../artifacts/landmark-briefs/schellingwouderdijk-12/w01-304.alt.jpg)
![w01-304 aimed](../../artifacts/landmark-briefs/schellingwouderdijk-12/w01-304.thumb.jpg)

Panorama recording_2025-10-01_13-17-59_00059 (2025-10-01), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-10-01_13-17-59_00059/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-304]`.

### w02-214: faces SW (214 deg), 6.2 m

![w02-214 rectified](../../artifacts/landmark-briefs/schellingwouderdijk-12/w02-214.jpg)
![w02-214 2024](../../artifacts/landmark-briefs/schellingwouderdijk-12/w02-214.alt.jpg)
![w02-214 aimed](../../artifacts/landmark-briefs/schellingwouderdijk-12/w02-214.thumb.jpg)

Panorama recording_2025-10-01_13-17-59_00063 (2025-10-01), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-10-01_13-17-59_00063/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-214]`.

### w03-34: faces NE (34 deg), 6.2 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.
