# Brief: nieuwe-hoogstraat-15-23 (BAG 0363100012182332)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012182332 --id=nieuwe-hoogstraat-15-23`. Crops are under
`artifacts/landmark-briefs/nieuwe-hoogstraat-15-23/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/nieuwe-hoogstraat-15-23-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012182332 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1778 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 16.7 / 17.0 / 16.0 / 1.1 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 14.95 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/nieuwe-hoogstraat-15-23/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-21 | N 21 | 5 m | **none: inferred** | - | - | - | - |
| w02-204 | SW 204 | 4.7 m | TMX7316010203-002932_pano_0007_000131 | 2023-01-13 | 6 m | 37 deg | TMX7316010203-002031_pano_0000_001324 (2021) |

### w01-21: faces N (21 deg), 5 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w02-204: faces SW (204 deg), 4.7 m

![w02-204 rectified](../../artifacts/landmark-briefs/nieuwe-hoogstraat-15-23/w02-204.jpg)
![w02-204 2021](../../artifacts/landmark-briefs/nieuwe-hoogstraat-15-23/w02-204.alt.jpg)
![w02-204 aimed](../../artifacts/landmark-briefs/nieuwe-hoogstraat-15-23/w02-204.thumb.jpg)

Panorama TMX7316010203-002932_pano_0007_000131 (2023-01-13), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-002932_pano_0007_000131/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-204]`.
