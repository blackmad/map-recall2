# Brief: Spaarndammerbuurt: five equal houses with a tower over a passage (BAG 0363100012101532)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012101532 --id=spaarndammerbuurt-1980`. Crops are under
`artifacts/landmark-briefs/spaarndammerbuurt-1980/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/spaarndammerbuurt-1980-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012101532 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1980 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 15.1 / 0.0 / 12.5 / 0.6 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 11.89 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/spaarndammerbuurt-1980/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-64 | NE 64 | 16.8 m | **none: inferred** | - | - | - | - |
| w02-244 | SW 244 | 16.8 m | 2025_09_29_05_45_16_00685 | 2025-09-29 | 8 m | 38 deg | recording_2024-10-22_07-40-29_00609 (2024) |

### w01-64: faces NE (64 deg), 16.8 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w02-244: faces SW (244 deg), 16.8 m

![w02-244 rectified](../../artifacts/landmark-briefs/spaarndammerbuurt-1980/w02-244.jpg)
![w02-244 2024](../../artifacts/landmark-briefs/spaarndammerbuurt-1980/w02-244.alt.jpg)
![w02-244 aimed](../../artifacts/landmark-briefs/spaarndammerbuurt-1980/w02-244.thumb.jpg)

Panorama 2025_09_29_05_45_16_00685 (2025-09-29), https://api.data.amsterdam.nl/panorama/panoramas/2025_09_29_05_45_16_00685/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-244]`.
