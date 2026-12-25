# Brief: Nieuwendammerdijk: plastered terrace at the water (BAG 0363100012154157)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012154157 --id=nieuwendammerdijk-zuid`. Crops are under
`artifacts/landmark-briefs/nieuwendammerdijk-zuid/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/nieuwendammerdijk-zuid-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012154157 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1955 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 10.7 / 10.8 / 10.2 / -0.3 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 10.46 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/nieuwendammerdijk-zuid/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-40 | NE 40 | 10.3 m | recording_2025-09-24_14-13-19_00602 | 2025-09-24 | 16 m | 1 deg | recording_2024-08-29_08-32-17_01575 (2024) |
| w02-219 | SW 219 | 10.3 m | **none: inferred** | - | - | - | - |

### w01-40: faces NE (40 deg), 10.3 m

![w01-40 rectified](../../artifacts/landmark-briefs/nieuwendammerdijk-zuid/w01-40.jpg)
![w01-40 2024](../../artifacts/landmark-briefs/nieuwendammerdijk-zuid/w01-40.alt.jpg)
![w01-40 aimed](../../artifacts/landmark-briefs/nieuwendammerdijk-zuid/w01-40.thumb.jpg)

Panorama recording_2025-09-24_14-13-19_00602 (2025-09-24), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-24_14-13-19_00602/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-40]`.

### w02-219: faces SW (219 deg), 10.3 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.
