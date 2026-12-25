# Brief: haarlemmerdijk-144-150 (BAG 0363100012171351)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012171351 --id=haarlemmerdijk-144-150`. Crops are under
`artifacts/landmark-briefs/haarlemmerdijk-144-150/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/haarlemmerdijk-144-150-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012171351 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1997 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 17.5 / 7.9 / 17.3 / 2.2 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 15.13 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 3 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/haarlemmerdijk-144-150/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-43 | NE 43 | 7.7 m | TMX7316010203-001900_pano_0000_000757 | 2020-08-31 | 23 m | 2 deg | - |
| w02-223 | SW 223 | 7.6 m | b_20241211_1256_Track12_Sphere_00596 | 2024-12-11 | 6 m | 6 deg | TMX7316010203-002859_pano_0000_000023 (2022) |

### w01-43: faces NE (43 deg), 7.7 m

![w01-43 rectified](../../artifacts/landmark-briefs/haarlemmerdijk-144-150/w01-43.jpg)
![w01-43 aimed](../../artifacts/landmark-briefs/haarlemmerdijk-144-150/w01-43.thumb.jpg)

Panorama TMX7316010203-001900_pano_0000_000757 (2020-08-31), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-001900_pano_0000_000757/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-43]`.

### w02-223: faces SW (223 deg), 7.6 m

![w02-223 rectified](../../artifacts/landmark-briefs/haarlemmerdijk-144-150/w02-223.jpg)
![w02-223 2022](../../artifacts/landmark-briefs/haarlemmerdijk-144-150/w02-223.alt.jpg)
![w02-223 aimed](../../artifacts/landmark-briefs/haarlemmerdijk-144-150/w02-223.thumb.jpg)

Panorama b_20241211_1256_Track12_Sphere_00596 (2024-12-11), https://api.data.amsterdam.nl/panorama/panoramas/b_20241211_1256_Track12_Sphere_00596/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-223]`.
