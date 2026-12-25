# Brief: Nieuwendammerdijk: low white houses with wide dormers (BAG 0363100012080673)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012080673 --id=nieuwendammerdijk-dorp-4`. Crops are under
`artifacts/landmark-briefs/nieuwendammerdijk-dorp-4/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/nieuwendammerdijk-dorp-4-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012080673 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1988 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 8.9 / 9.0 / 7.7 / -0.3 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 7.99 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 4 (4 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/nieuwendammerdijk-dorp-4/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-231 | SW 231 | 10 m | recording_2025-09-24_14-02-41_00337 | 2025-09-24 | 6 m | 50 deg | - |
| w02-52 | NE 52 | 10 m | **none: inferred** | - | - | - | - |
| w03-322 | NW 322 | 7.5 m | recording_2025-09-24_14-02-41_00343 | 2025-09-24 | 22 m | 21 deg | recording_2024-08-29_08-32-17_04096 (2024) |
| w04-142 | SE 142 | 7.5 m | recording_2025-09-24_14-02-41_00332 | 2025-09-24 | 25 m | 15 deg | recording_2024-08-29_08-32-17_04086 (2024) |

### w01-231: faces SW (231 deg), 10 m

![w01-231 rectified](../../artifacts/landmark-briefs/nieuwendammerdijk-dorp-4/w01-231.jpg)
![w01-231 aimed](../../artifacts/landmark-briefs/nieuwendammerdijk-dorp-4/w01-231.thumb.jpg)

Panorama recording_2025-09-24_14-02-41_00337 (2025-09-24), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-24_14-02-41_00337/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-231]`.

### w02-52: faces NE (52 deg), 10 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w03-322: faces NW (322 deg), 7.5 m

![w03-322 rectified](../../artifacts/landmark-briefs/nieuwendammerdijk-dorp-4/w03-322.jpg)
![w03-322 2024](../../artifacts/landmark-briefs/nieuwendammerdijk-dorp-4/w03-322.alt.jpg)
![w03-322 aimed](../../artifacts/landmark-briefs/nieuwendammerdijk-dorp-4/w03-322.thumb.jpg)

Panorama recording_2025-09-24_14-02-41_00343 (2025-09-24), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-24_14-02-41_00343/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-322]`.

### w04-142: faces SE (142 deg), 7.5 m

![w04-142 rectified](../../artifacts/landmark-briefs/nieuwendammerdijk-dorp-4/w04-142.jpg)
![w04-142 2024](../../artifacts/landmark-briefs/nieuwendammerdijk-dorp-4/w04-142.alt.jpg)
![w04-142 aimed](../../artifacts/landmark-briefs/nieuwendammerdijk-dorp-4/w04-142.thumb.jpg)

Panorama recording_2025-09-24_14-02-41_00332 (2025-09-24), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-24_14-02-41_00332/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w04-142]`.
