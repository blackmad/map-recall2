# Brief: keizersgracht-248 (BAG 0363100012169387)

Generated 2026-12-26 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012169387 --id=keizersgracht-248`. Crops are under
`artifacts/landmark-briefs/keizersgracht-248/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/keizersgracht-248-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012169387 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1710 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | - / - / - / - | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | - | 3DBAG |
| tile height | 16.21 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 5 (3 >= 4 m in this brief, 2 shorter/extra not shown) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/keizersgracht-248/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-183 | S 183 | 12.5 m | **none: inferred** | - | - | - | - |
| w02-93 | E 93 | 5.8 m | recording_2025-06-16_04-42-37_00716 | 2025-06-16 | 6 m | 39 deg | TMX7316010203-002971_pano_0006_000046 (2022) |
| w03-94 | E 94 | 4.2 m | b_20241121_1354_Track03_Sphere_00844 | 2024-11-21 | 35 m | 4 deg | TMX7316010203-003046_pano_0008_000301 (2022) |

### w01-183: faces S (183 deg), 12.5 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w02-93: faces E (93 deg), 5.8 m

![w02-93 rectified](../../artifacts/landmark-briefs/keizersgracht-248/w02-93.jpg)
![w02-93 2022](../../artifacts/landmark-briefs/keizersgracht-248/w02-93.alt.jpg)
![w02-93 aimed](../../artifacts/landmark-briefs/keizersgracht-248/w02-93.thumb.jpg)

Panorama recording_2025-06-16_04-42-37_00716 (2025-06-16), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-16_04-42-37_00716/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-93]`.

### w03-94: faces E (94 deg), 4.2 m

![w03-94 rectified](../../artifacts/landmark-briefs/keizersgracht-248/w03-94.jpg)
![w03-94 aimed](../../artifacts/landmark-briefs/keizersgracht-248/w03-94.thumb.jpg)

Panorama b_20241121_1354_Track03_Sphere_00844 (2024-11-21), https://api.data.amsterdam.nl/panorama/panoramas/b_20241121_1354_Track03_Sphere_00844/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-94]`.
