# Brief: Oostenburgergracht: old houses, west part (BAG 0363100012170321)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012170321 --id=oostenburgergracht-west`. Crops are under
`artifacts/landmark-briefs/oostenburgergracht-west/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/oostenburgergracht-west-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012170321 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1990 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 16.6 / 14.0 / 14.1 / 0.5 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 13.53 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/oostenburgergracht-west/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-315 | NW 315 | 15.4 m | TMX7315120208-000054_pano_0001_000030 | 2016-05-19 | 34 m | 38 deg | - |
| w02-210 | SW 210 | 11.7 m | recording_2025-10-01_08-38-59_00090 | 2025-10-01 | 16 m | 4 deg | b_20241210_1246_Track01_Sphere_00269 (2024) |
| w03-32 | NE 32 | 10 m | TMX7316010203-001982_pano_0000_000810 | 2021-01-26 | 24 m | 9 deg | TMX7316010203-000353_pano_0002_000428 (2017) |

### w01-315: faces NW (315 deg), 15.4 m

![w01-315 rectified](../../artifacts/landmark-briefs/oostenburgergracht-west/w01-315.jpg)
![w01-315 aimed](../../artifacts/landmark-briefs/oostenburgergracht-west/w01-315.thumb.jpg)

Panorama TMX7315120208-000054_pano_0001_000030 (2016-05-19), https://api.data.amsterdam.nl/panorama/panoramas/TMX7315120208-000054_pano_0001_000030/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-315]`.

### w02-210: faces SW (210 deg), 11.7 m

![w02-210 rectified](../../artifacts/landmark-briefs/oostenburgergracht-west/w02-210.jpg)
![w02-210 2024](../../artifacts/landmark-briefs/oostenburgergracht-west/w02-210.alt.jpg)
![w02-210 aimed](../../artifacts/landmark-briefs/oostenburgergracht-west/w02-210.thumb.jpg)

Panorama recording_2025-10-01_08-38-59_00090 (2025-10-01), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-10-01_08-38-59_00090/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-210]`.

### w03-32: faces NE (32 deg), 10 m

![w03-32 rectified](../../artifacts/landmark-briefs/oostenburgergracht-west/w03-32.jpg)
![w03-32 2017](../../artifacts/landmark-briefs/oostenburgergracht-west/w03-32.alt.jpg)
![w03-32 aimed](../../artifacts/landmark-briefs/oostenburgergracht-west/w03-32.thumb.jpg)

Panorama TMX7316010203-001982_pano_0000_000810 (2021-01-26), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-001982_pano_0000_000810/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-32]`.
