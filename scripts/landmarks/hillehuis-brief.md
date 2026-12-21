# Brief: hillehuis (BAG 0363100012109321)

Generated 2026-12-20 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012109321 --id=hillehuis`. Crops are under
`artifacts/landmark-briefs/hillehuis/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/hillehuis-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012109321 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1912 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 20.7 / 20.0 / 20.5 / 0.5 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 20 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 3738** (Rijksmonument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/87da10d3-1d5f-4a3f-aae7-28639ea2719a?_format=json:
  (no description text)

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/hillehuis/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-70 | E 70 | 14.9 m | recording_2025-07-30_09-59-09_00137 | 2025-07-30 | 22 m | 5 deg | b_20241211_0838_Track27_Sphere_00127 (2024) |
| w02-160 | S 160 | 6.2 m | recording_2025-07-30_09-59-09_00179 | 2025-07-30 | 11 m | 11 deg | b_20241211_0838_Track27_Sphere_00022 (2024) |

### w01-70: faces E (70 deg), 14.9 m

![w01-70 rectified](../../artifacts/landmark-briefs/hillehuis/w01-70.jpg)
![w01-70 2024](../../artifacts/landmark-briefs/hillehuis/w01-70.alt.jpg)
![w01-70 aimed](../../artifacts/landmark-briefs/hillehuis/w01-70.thumb.jpg)

Panorama recording_2025-07-30_09-59-09_00137 (2025-07-30), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-30_09-59-09_00137/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-70]`.

### w02-160: faces S (160 deg), 6.2 m

![w02-160 rectified](../../artifacts/landmark-briefs/hillehuis/w02-160.jpg)
![w02-160 2024](../../artifacts/landmark-briefs/hillehuis/w02-160.alt.jpg)
![w02-160 aimed](../../artifacts/landmark-briefs/hillehuis/w02-160.thumb.jpg)

Panorama recording_2025-07-30_09-59-09_00179 (2025-07-30), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-30_09-59-09_00179/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-160]`.
