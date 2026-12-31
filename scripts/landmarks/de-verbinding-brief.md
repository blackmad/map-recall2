# Brief: de-verbinding (BAG 0363100012078085)

Generated 2026-12-25 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012078085 --id=de-verbinding`. Crops are under
`artifacts/landmark-briefs/de-verbinding/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/de-verbinding-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012078085 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1964 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | - / - / - / - | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | - | 3DBAG |
| tile height | 16.05 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/de-verbinding/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-105 | E 105 | 33.6 m | recording_2025-06-18_12-13-00_00392 | 2025-06-18 | 35 m | 24 deg | b_20240925_0919_Track36_Sphere_00007 (2024) |
| w02-284 | W 284 | 33.6 m | TMX7316010203-001635_pano_0001_000069 | 2020-02-11 | 7 m | 15 deg | - |
| w03-15 | N 15 | 19.2 m | recording_2025-06-18_12-13-00_00383 | 2025-06-18 | 10 m | 6 deg | b_20240920_0946_Track63_Sphere_00270 (2024) |

### w01-105: faces E (105 deg), 33.6 m

![w01-105 rectified](../../artifacts/landmark-briefs/de-verbinding/w01-105.jpg)
![w01-105 2024](../../artifacts/landmark-briefs/de-verbinding/w01-105.alt.jpg)
![w01-105 aimed](../../artifacts/landmark-briefs/de-verbinding/w01-105.thumb.jpg)

Panorama recording_2025-06-18_12-13-00_00392 (2025-06-18), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-18_12-13-00_00392/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-105]`.

### w02-284: faces W (284 deg), 33.6 m

![w02-284 rectified](../../artifacts/landmark-briefs/de-verbinding/w02-284.jpg)
![w02-284 aimed](../../artifacts/landmark-briefs/de-verbinding/w02-284.thumb.jpg)

Panorama TMX7316010203-001635_pano_0001_000069 (2020-02-11), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-001635_pano_0001_000069/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-284]`.

### w03-15: faces N (15 deg), 19.2 m

![w03-15 rectified](../../artifacts/landmark-briefs/de-verbinding/w03-15.jpg)
![w03-15 2024](../../artifacts/landmark-briefs/de-verbinding/w03-15.alt.jpg)
![w03-15 aimed](../../artifacts/landmark-briefs/de-verbinding/w03-15.thumb.jpg)

Panorama recording_2025-06-18_12-13-00_00383 (2025-06-18), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-18_12-13-00_00383/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-15]`.
