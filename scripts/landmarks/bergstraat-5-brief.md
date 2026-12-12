# Brief: bergstraat-5 (BAG 0363100012176012)

Generated 2026-12-12 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012176012 --id=bergstraat-5`. Crops are under
`artifacts/landmark-briefs/bergstraat-5/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/bergstraat-5-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012176012 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1780 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 14.4 / 14.8 / 4.7 / 0.7 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 4.05 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 396** (Rijksmonument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/ec7373ac-0c54-4909-b4c5-dab61b038b57?_format=json:
  (no description text)

- **Rijksmonument 396** (rijksmonument), https://monumentenregister.cultureelerfgoed.nl/monumenten/396:
  > Pand met halsgevel (eerste kwart achttiende eeuw) van het "type-met-doorboorde-bloem", met cartouche in de afdekking en oeil-de-boeuf om de hijsbalk.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/bergstraat-5/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-215 | SW 215 | 13.3 m | b_20241203_0939_Track01_Sphere_00403 | 2024-12-03 | 34 m | 55 deg | - |
| w02-33 | NE 33 | 4.5 m | **none: inferred** | - | - | - | - |

### w01-215: faces SW (215 deg), 13.3 m

![w01-215 rectified](../../artifacts/landmark-briefs/bergstraat-5/w01-215.jpg)
![w01-215 aimed](../../artifacts/landmark-briefs/bergstraat-5/w01-215.thumb.jpg)

Panorama b_20241203_0939_Track01_Sphere_00403 (2024-12-03), https://api.data.amsterdam.nl/panorama/panoramas/b_20241203_0939_Track01_Sphere_00403/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-215]`.

### w02-33: faces NE (33 deg), 4.5 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.
