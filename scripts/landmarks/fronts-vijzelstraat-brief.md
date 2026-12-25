# Brief: Oost and Centre: five fronts over one floor of shops, rebuilt in 2006 as one building (BAG 0363100012180257)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012180257 --id=fronts-vijzelstraat`. Crops are under
`artifacts/landmark-briefs/fronts-vijzelstraat/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/fronts-vijzelstraat-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012180257 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 2006 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 18.5 / 18.1 / 18.0 / 0.8 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 17.17 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/fronts-vijzelstraat/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-103 | E 103 | 28.1 m | **none: inferred** | - | - | - | - |
| w02-283 | W 283 | 24.8 m | recording_2025-06-16_06-21-55_00307 | 2025-06-16 | 9 m | 3 deg | b_20241203_1333_Track15_Sphere_00178 (2024) |

### w01-103: faces E (103 deg), 28.1 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w02-283: faces W (283 deg), 24.8 m

![w02-283 rectified](../../artifacts/landmark-briefs/fronts-vijzelstraat/w02-283.jpg)
![w02-283 2024](../../artifacts/landmark-briefs/fronts-vijzelstraat/w02-283.alt.jpg)
![w02-283 aimed](../../artifacts/landmark-briefs/fronts-vijzelstraat/w02-283.thumb.jpg)

Panorama recording_2025-06-16_06-21-55_00307 (2025-06-16), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-16_06-21-55_00307/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-283]`.
