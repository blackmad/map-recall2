# Brief: Centre: brown brick shops and flats of 2002 on a grey foot with tall dormers (BAG 0363100012182518)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012182518 --id=modern-jodenbreestraat`. Crops are under
`artifacts/landmark-briefs/modern-jodenbreestraat/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/modern-jodenbreestraat-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012182518 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 2002 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 23.9 / 0.0 / 22.6 / 2.1 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 20.47 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/modern-jodenbreestraat/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-215 | SW 215 | 14.2 m | **none: inferred** | - | - | - | - |
| w02-35 | NE 35 | 14.2 m | recording_2025-06-17_08-04-10_03548 | 2025-06-17 | 19 m | 1 deg | b_20250108_1041_Track16_Sphere_00036 (2024) |

### w01-215: faces SW (215 deg), 14.2 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w02-35: faces NE (35 deg), 14.2 m

![w02-35 rectified](../../artifacts/landmark-briefs/modern-jodenbreestraat/w02-35.jpg)
![w02-35 2024](../../artifacts/landmark-briefs/modern-jodenbreestraat/w02-35.alt.jpg)
![w02-35 aimed](../../artifacts/landmark-briefs/modern-jodenbreestraat/w02-35.thumb.jpg)

Panorama recording_2025-06-17_08-04-10_03548 (2025-06-17), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-17_08-04-10_03548/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-35]`.
