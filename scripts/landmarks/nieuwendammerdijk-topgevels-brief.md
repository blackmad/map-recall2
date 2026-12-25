# Brief: Nieuwendammerdijk: steep gables, 1888 to 2007 (BAG 0363100012163347)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012163347 --id=nieuwendammerdijk-topgevels`. Crops are under
`artifacts/landmark-briefs/nieuwendammerdijk-topgevels/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/nieuwendammerdijk-topgevels-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012163347 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 2007 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 9.5 / 9.6 / 8.1 / -0.6 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 8.69 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/nieuwendammerdijk-topgevels/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-137 | SE 137 | 14.4 m | recording_2025-09-24_14-13-19_00606 | 2025-09-24 | 24 m | 30 deg | recording_2024-08-29_08-32-17_01580 (2024) |
| w02-226 | SW 226 | 5 m | TMX7316010203-001025_pano_0002_000065 | 2018-12-19 | 6 m | 39 deg | TMX7316060226-000015_pano_0000_001671 (2016) |
| w03-48 | NE 48 | 4.5 m | **none: inferred** | - | - | - | - |

### w01-137: faces SE (137 deg), 14.4 m

![w01-137 rectified](../../artifacts/landmark-briefs/nieuwendammerdijk-topgevels/w01-137.jpg)
![w01-137 2024](../../artifacts/landmark-briefs/nieuwendammerdijk-topgevels/w01-137.alt.jpg)
![w01-137 aimed](../../artifacts/landmark-briefs/nieuwendammerdijk-topgevels/w01-137.thumb.jpg)

Panorama recording_2025-09-24_14-13-19_00606 (2025-09-24), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-24_14-13-19_00606/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-137]`.

### w02-226: faces SW (226 deg), 5 m

![w02-226 rectified](../../artifacts/landmark-briefs/nieuwendammerdijk-topgevels/w02-226.jpg)
![w02-226 2016](../../artifacts/landmark-briefs/nieuwendammerdijk-topgevels/w02-226.alt.jpg)
![w02-226 aimed](../../artifacts/landmark-briefs/nieuwendammerdijk-topgevels/w02-226.thumb.jpg)

Panorama TMX7316010203-001025_pano_0002_000065 (2018-12-19), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-001025_pano_0002_000065/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-226]`.

### w03-48: faces NE (48 deg), 4.5 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.
