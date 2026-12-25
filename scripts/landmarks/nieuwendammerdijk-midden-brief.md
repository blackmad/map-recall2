# Brief: Nieuwendammerdijk: the corner shop and the low pair (BAG 0363100012154258)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012154258 --id=nieuwendammerdijk-midden`. Crops are under
`artifacts/landmark-briefs/nieuwendammerdijk-midden/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/nieuwendammerdijk-midden-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012154258 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1965 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 7.1 / 7.2 / 5.6 / 0.2 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 5.41 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/nieuwendammerdijk-midden/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-35 | NE 35 | 8.2 m | recording_2025-09-24_14-13-19_00621 | 2025-09-24 | 24 m | 2 deg | recording_2024-08-29_08-32-17_01594 (2024) |
| w02-214 | SW 214 | 4.6 m | **none: inferred** | - | - | - | - |
| w03-305 | NW 305 | 4.6 m | recording_2025-09-24_14-13-19_00627 | 2025-09-24 | 35 m | 44 deg | - |

### w01-35: faces NE (35 deg), 8.2 m

![w01-35 rectified](../../artifacts/landmark-briefs/nieuwendammerdijk-midden/w01-35.jpg)
![w01-35 2024](../../artifacts/landmark-briefs/nieuwendammerdijk-midden/w01-35.alt.jpg)
![w01-35 aimed](../../artifacts/landmark-briefs/nieuwendammerdijk-midden/w01-35.thumb.jpg)

Panorama recording_2025-09-24_14-13-19_00621 (2025-09-24), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-24_14-13-19_00621/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-35]`.

### w02-214: faces SW (214 deg), 4.6 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w03-305: faces NW (305 deg), 4.6 m

![w03-305 rectified](../../artifacts/landmark-briefs/nieuwendammerdijk-midden/w03-305.jpg)
![w03-305 aimed](../../artifacts/landmark-briefs/nieuwendammerdijk-midden/w03-305.thumb.jpg)

Panorama recording_2025-09-24_14-13-19_00627 (2025-09-24), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-24_14-13-19_00627/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-305]`.
