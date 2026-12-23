# Brief: oude-waal-13-16 (BAG 0363100012171766)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012171766 --id=oude-waal-13-16`. Crops are under
`artifacts/landmark-briefs/oude-waal-13-16/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/oude-waal-13-16-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012171766 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1723 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 13.4 / 13.4 / 12.5 / 1.3 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 11.15 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 3 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 6234** (Rijksmonument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/94a5106c-b7ad-4029-96d2-bfde6d4e441d?_format=json:
  (no description text)

- **Rijksmonument 6234** (rijksmonument), https://monumentenregister.cultureelerfgoed.nl/monumenten/6234:
  > Pand met halsgevel met een gevelsteen met spreuk (1723); houten pui met twee gesneden deuren en een snijraam, (plm 1800).

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/oude-waal-13-16/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-132 | SE 132 | 12.9 m | recording_2025-06-30_05-16-46_02004 | 2025-06-30 | 24 m | 27 deg | b_20250108_1349_Track12_Sphere_00038 (2024) |
| w02-223 | SW 223 | 4.8 m | TMX7316010203-000224_pano_0000_000134 | 2017-03-27 | 6 m | 26 deg | - |
| w03-43 | NE 43 | 4.8 m | recording_2025-06-30_05-16-46_02000 | 2025-06-30 | 6 m | 39 deg | TMX7316010203-002964_pano_0001_000030 (2022) |

### w01-132: faces SE (132 deg), 12.9 m

![w01-132 rectified](../../artifacts/landmark-briefs/oude-waal-13-16/w01-132.jpg)
![w01-132 2024](../../artifacts/landmark-briefs/oude-waal-13-16/w01-132.alt.jpg)
![w01-132 aimed](../../artifacts/landmark-briefs/oude-waal-13-16/w01-132.thumb.jpg)

Panorama recording_2025-06-30_05-16-46_02004 (2025-06-30), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-30_05-16-46_02004/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-132]`.

### w02-223: faces SW (223 deg), 4.8 m

![w02-223 rectified](../../artifacts/landmark-briefs/oude-waal-13-16/w02-223.jpg)
![w02-223 aimed](../../artifacts/landmark-briefs/oude-waal-13-16/w02-223.thumb.jpg)

Panorama TMX7316010203-000224_pano_0000_000134 (2017-03-27), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-000224_pano_0000_000134/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-223]`.

### w03-43: faces NE (43 deg), 4.8 m

![w03-43 rectified](../../artifacts/landmark-briefs/oude-waal-13-16/w03-43.jpg)
![w03-43 2022](../../artifacts/landmark-briefs/oude-waal-13-16/w03-43.alt.jpg)
![w03-43 aimed](../../artifacts/landmark-briefs/oude-waal-13-16/w03-43.thumb.jpg)

Panorama recording_2025-06-30_05-16-46_02000 (2025-06-30), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-30_05-16-46_02000/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-43]`.
