# Brief: stettineiland-zuidoost-west (BAG 0363100012247656)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012247656 --id=stettineiland-zuidoost-west`. Crops are under
`artifacts/landmark-briefs/stettineiland-zuidoost-west/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/stettineiland-zuidoost-west-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012247656 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 2018 | BAG |
| BAG status / storeys | Pand in gebruik / 5 | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 13.9 / 13.0 / 12.4 / -1.7 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 11.15 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/stettineiland-zuidoost-west/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-230 | SW 230 | 9.8 m | 2025_09_29_07_54_42_00113 | 2025-09-29 | 5 m | 21 deg | TMX7316010203-002497_pano_0006_000842 (2022) |
| w02-140 | SE 140 | 4.3 m | 2025_09_29_07_54_42_00108 | 2025-09-29 | 23 m | 17 deg | recording_2024-10-16_06-25-31_02682 (2024) |

### w01-230: faces SW (230 deg), 9.8 m

![w01-230 rectified](../../artifacts/landmark-briefs/stettineiland-zuidoost-west/w01-230.jpg)
![w01-230 2022](../../artifacts/landmark-briefs/stettineiland-zuidoost-west/w01-230.alt.jpg)
![w01-230 aimed](../../artifacts/landmark-briefs/stettineiland-zuidoost-west/w01-230.thumb.jpg)

Panorama 2025_09_29_07_54_42_00113 (2025-09-29), https://api.data.amsterdam.nl/panorama/panoramas/2025_09_29_07_54_42_00113/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-230]`.

### w02-140: faces SE (140 deg), 4.3 m

![w02-140 rectified](../../artifacts/landmark-briefs/stettineiland-zuidoost-west/w02-140.jpg)
![w02-140 2024](../../artifacts/landmark-briefs/stettineiland-zuidoost-west/w02-140.alt.jpg)
![w02-140 aimed](../../artifacts/landmark-briefs/stettineiland-zuidoost-west/w02-140.thumb.jpg)

Panorama 2025_09_29_07_54_42_00108 (2025-09-29), https://api.data.amsterdam.nl/panorama/panoramas/2025_09_29_07_54_42_00108/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-140]`.
