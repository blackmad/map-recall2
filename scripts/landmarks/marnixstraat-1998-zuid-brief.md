# Brief: Marnixstraat: three blocks with blue doors and a striped attic (BAG 0363100012168354)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012168354 --id=marnixstraat-1998-zuid`. Crops are under
`artifacts/landmark-briefs/marnixstraat-1998-zuid/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/marnixstraat-1998-zuid-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012168354 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1998 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 16.6 / 0.0 / 16.5 / 0.1 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 16.44 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/marnixstraat-1998-zuid/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-112 | E 112 | 15 m | recording_2025-07-03_07-31-54_00246 | 2025-07-03 | 21 m | 1 deg | b_20241216_0911_Track01_Sphere_00156 (2024) |
| w02-291 | W 291 | 15 m | recording_2025-06-16_03-46-32_00151 | 2025-06-16 | 9 m | 2 deg | b_20241216_0911_Track57_Sphere_00074 (2024) |

### w01-112: faces E (112 deg), 15 m

![w01-112 rectified](../../artifacts/landmark-briefs/marnixstraat-1998-zuid/w01-112.jpg)
![w01-112 2024](../../artifacts/landmark-briefs/marnixstraat-1998-zuid/w01-112.alt.jpg)
![w01-112 aimed](../../artifacts/landmark-briefs/marnixstraat-1998-zuid/w01-112.thumb.jpg)

Panorama recording_2025-07-03_07-31-54_00246 (2025-07-03), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-03_07-31-54_00246/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-112]`.

### w02-291: faces W (291 deg), 15 m

![w02-291 rectified](../../artifacts/landmark-briefs/marnixstraat-1998-zuid/w02-291.jpg)
![w02-291 2024](../../artifacts/landmark-briefs/marnixstraat-1998-zuid/w02-291.alt.jpg)
![w02-291 aimed](../../artifacts/landmark-briefs/marnixstraat-1998-zuid/w02-291.thumb.jpg)

Panorama recording_2025-06-16_03-46-32_00151 (2025-06-16), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-16_03-46-32_00151/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-291]`.
