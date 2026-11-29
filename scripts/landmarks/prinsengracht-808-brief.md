# Brief: prinsengracht-808 (BAG 0363100012182664)

Generated 2026-11-29 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012182664 --id=prinsengracht-808`. Crops are under
`artifacts/landmark-briefs/prinsengracht-808/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/prinsengracht-808-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012182664 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1906 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 20.7 / 20.8 / 19.3 / 1.2 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 18.11 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 518367** (Rijksmonument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/16509194-220b-4515-9e55-a315055d15a9?_format=json:
  (no description text)

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/prinsengracht-808/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-345 | N 345 | 18.3 m | TMX7316010203-000355_pano_0000_000597 | 2017-07-07 | 22 m | 3 deg | TMX7316010203-001974_pano_0000_001397 (2021) |
| w02-257 | W 257 | 5.5 m | TMX7316010203-002040_pano_0001_002731 | 2021-03-15 | 8 m | 1 deg | recording_2025-07-14_06-43-08_01406 (2025) |

### w01-345: faces N (345 deg), 18.3 m

![w01-345 rectified](../../artifacts/landmark-briefs/prinsengracht-808/w01-345.jpg)
![w01-345 2021](../../artifacts/landmark-briefs/prinsengracht-808/w01-345.alt.jpg)
![w01-345 aimed](../../artifacts/landmark-briefs/prinsengracht-808/w01-345.thumb.jpg)

Panorama TMX7316010203-000355_pano_0000_000597 (2017-07-07), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-000355_pano_0000_000597/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-345]`.

### w02-257: faces W (257 deg), 5.5 m

![w02-257 rectified](../../artifacts/landmark-briefs/prinsengracht-808/w02-257.jpg)
![w02-257 2025](../../artifacts/landmark-briefs/prinsengracht-808/w02-257.alt.jpg)
![w02-257 aimed](../../artifacts/landmark-briefs/prinsengracht-808/w02-257.thumb.jpg)

Panorama TMX7316010203-002040_pano_0001_002731 (2021-03-15), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-002040_pano_0001_002731/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-257]`.
