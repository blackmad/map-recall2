# Brief: Weesperstraat: office of 1991 on heavy piers over the pavement (BAG 0363100012170850)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012170850 --id=plein-weesper`. Crops are under
`artifacts/landmark-briefs/plein-weesper/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/plein-weesper-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012170850 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1991 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 34.7 / 0.0 / 20.2 / 1.7 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 18.56 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 6 (4 >= 4 m in this brief, 2 shorter/extra not shown) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/plein-weesper/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-71 | E 71 | 72.9 m | recording_2025-06-19_03-28-47_03564 | 2025-06-19 | 18 m | 0 deg | b_20241218_1119_Track06_Sphere_00061 (2024) |
| w02-250 | W 250 | 31.6 m | **none: inferred** | - | - | - | - |
| w03-341 | N 341 | 13 m | recording_2025-06-19_03-28-47_03130 | 2025-06-19 | 25 m | 28 deg | b_20250109_1300_Track12_Sphere_00168 (2024) |
| w04-70 | E 70 | 7 m | recording_2025-06-19_03-28-47_03572 | 2025-06-19 | 23 m | 0 deg | b_20241203_1333_Track01_Sphere_00069 (2024) |

### w01-71: faces E (71 deg), 72.9 m

![w01-71 rectified](../../artifacts/landmark-briefs/plein-weesper/w01-71.jpg)
![w01-71 2024](../../artifacts/landmark-briefs/plein-weesper/w01-71.alt.jpg)
![w01-71 aimed](../../artifacts/landmark-briefs/plein-weesper/w01-71.thumb.jpg)

Panorama recording_2025-06-19_03-28-47_03564 (2025-06-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-19_03-28-47_03564/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-71]`.

### w02-250: faces W (250 deg), 31.6 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w03-341: faces N (341 deg), 13 m

![w03-341 rectified](../../artifacts/landmark-briefs/plein-weesper/w03-341.jpg)
![w03-341 2024](../../artifacts/landmark-briefs/plein-weesper/w03-341.alt.jpg)
![w03-341 aimed](../../artifacts/landmark-briefs/plein-weesper/w03-341.thumb.jpg)

Panorama recording_2025-06-19_03-28-47_03130 (2025-06-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-19_03-28-47_03130/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-341]`.

### w04-70: faces E (70 deg), 7 m

![w04-70 rectified](../../artifacts/landmark-briefs/plein-weesper/w04-70.jpg)
![w04-70 2024](../../artifacts/landmark-briefs/plein-weesper/w04-70.alt.jpg)
![w04-70 aimed](../../artifacts/landmark-briefs/plein-weesper/w04-70.thumb.jpg)

Panorama recording_2025-06-19_03-28-47_03572 (2025-06-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-19_03-28-47_03572/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w04-70]`.
