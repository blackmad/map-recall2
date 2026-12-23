# Brief: oude-waal-24-33 (BAG 0363100012182143)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012182143 --id=oude-waal-24-33`. Crops are under
`artifacts/landmark-briefs/oude-waal-24-33/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/oude-waal-24-33-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012182143 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1757 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 12.8 / 13.0 / 11.9 / 1.4 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 10.47 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 3 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 6230** (Rijksmonument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/d8a42e7a-86f4-49a5-a793-23b0fec5be90?_format=json:
  (no description text)

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/oude-waal-24-33/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-42 | NE 42 | 4.7 m | TMX7316010203-002964_pano_0001_000055 | 2023-02-13 | 9 m | 8 deg | TMX7316010203-002356_pano_0001_000064 (2021) |
| w02-222 | SW 222 | 4 m | **none: inferred** | - | - | - | - |

### w01-42: faces NE (42 deg), 4.7 m

![w01-42 rectified](../../artifacts/landmark-briefs/oude-waal-24-33/w01-42.jpg)
![w01-42 2021](../../artifacts/landmark-briefs/oude-waal-24-33/w01-42.alt.jpg)
![w01-42 aimed](../../artifacts/landmark-briefs/oude-waal-24-33/w01-42.thumb.jpg)

Panorama TMX7316010203-002964_pano_0001_000055 (2023-02-13), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-002964_pano_0001_000055/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-42]`.

### w02-222: faces SW (222 deg), 4 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.
