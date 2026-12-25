# Brief: stettineiland-north (BAG 0363100012252867)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012252867 --id=stettineiland-north`. Crops are under
`artifacts/landmark-briefs/stettineiland-north/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/stettineiland-north-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012252867 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 2021 | BAG |
| BAG status / storeys | Pand in gebruik / 4 | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 14.2 / 0.0 / 14.1 / -1.5 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 15.56 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 4 (3 >= 6 m in this brief, 1 shorter/extra not shown) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/stettineiland-north/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-230 | SW 230 | 8.8 m | TMX7316010203-001129_pano_0002_000372 | 2019-04-16 | 35 m | 15 deg | TMX7316010203-000529_pano_0000_000497 (2017) |
| w02-320 | NW 320 | 8.1 m | 2025_09_29_07_54_42_00124 | 2025-09-29 | 35 m | 46 deg | - |
| w03-140 | SE 140 | 6.6 m | TMX7316010203-000277_pano_0001_001288 | 2017-04-24 | 32 m | 0 deg | TMX7315120208-000074_pano_0000_000963 (2016) |

### w01-230: faces SW (230 deg), 8.8 m

![w01-230 rectified](../../artifacts/landmark-briefs/stettineiland-north/w01-230.jpg)
![w01-230 2017](../../artifacts/landmark-briefs/stettineiland-north/w01-230.alt.jpg)
![w01-230 aimed](../../artifacts/landmark-briefs/stettineiland-north/w01-230.thumb.jpg)

Panorama TMX7316010203-001129_pano_0002_000372 (2019-04-16), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-001129_pano_0002_000372/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-230]`.

### w02-320: faces NW (320 deg), 8.1 m

![w02-320 rectified](../../artifacts/landmark-briefs/stettineiland-north/w02-320.jpg)
![w02-320 aimed](../../artifacts/landmark-briefs/stettineiland-north/w02-320.thumb.jpg)

Panorama 2025_09_29_07_54_42_00124 (2025-09-29), https://api.data.amsterdam.nl/panorama/panoramas/2025_09_29_07_54_42_00124/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-320]`.

### w03-140: faces SE (140 deg), 6.6 m

![w03-140 rectified](../../artifacts/landmark-briefs/stettineiland-north/w03-140.jpg)
![w03-140 2016](../../artifacts/landmark-briefs/stettineiland-north/w03-140.alt.jpg)
![w03-140 aimed](../../artifacts/landmark-briefs/stettineiland-north/w03-140.thumb.jpg)

Panorama TMX7316010203-000277_pano_0001_001288 (2017-04-24), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-000277_pano_0001_001288/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-140]`.
