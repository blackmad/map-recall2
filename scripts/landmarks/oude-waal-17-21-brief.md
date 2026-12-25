# Brief: oude-waal-17-21 (BAG 0363100012182107)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012182107 --id=oude-waal-17-21`. Crops are under
`artifacts/landmark-briefs/oude-waal-17-21/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/oude-waal-17-21-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012182107 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1712 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 15.1 / 15.1 / 14.1 / 1.6 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 12.46 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 3 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 200243** (Gemeentelijk monument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/8308dc7d-7bf1-478a-9721-d314ec033156?_format=json:
  > De voorgevel van het hoekhuis Oude Waal 21, opgetrokken uit baksteen, dateert vermoedelijk uit de 2e helft van de 19e eeuw. In 1906 vindt een verbouwing plaats, waarbij het dak van schilddak in zadeldak verandert en er tevens een dakkapel wordt aangebracht. Ook de onderpui is in die tijd gewijzigd. Boven de begane grond bevinden zich twee verdiepingen plus een kapverdieping. Met uitzondering van de gekoppelde ramen in de kapverdieping, hebben de overige verdiepingen drie raamtraveeën. Opdracht en resultaat, alsook de verhoudingen in de gevel zijn goed te noemen. De situatie van het object in zijn omgeving, staande op de hoek van de Oude Waal en de Montelbaanstraat, is eveneens goed. Op grond van kwaliteit en schoonheid achten wij plaatsing op de Gemeentelijke Monumentenlijst van het pand Oude Waal 21 gerechtvaardigd.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/oude-waal-17-21/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-133 | SE 133 | 13.2 m | recording_2025-06-30_05-16-46_02033 | 2025-06-30 | 21 m | 34 deg | b_20250108_1349_Track13_Sphere_00016 (2024) |
| w02-42 | NE 42 | 5.2 m | recording_2025-06-30_05-16-46_02005 | 2025-06-30 | 5 m | 6 deg | b_20250108_1349_Track12_Sphere_00038 (2024) |

### w01-133: faces SE (133 deg), 13.2 m

![w01-133 rectified](../../artifacts/landmark-briefs/oude-waal-17-21/w01-133.jpg)
![w01-133 2024](../../artifacts/landmark-briefs/oude-waal-17-21/w01-133.alt.jpg)
![w01-133 aimed](../../artifacts/landmark-briefs/oude-waal-17-21/w01-133.thumb.jpg)

Panorama recording_2025-06-30_05-16-46_02033 (2025-06-30), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-30_05-16-46_02033/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-133]`.

### w02-42: faces NE (42 deg), 5.2 m

![w02-42 rectified](../../artifacts/landmark-briefs/oude-waal-17-21/w02-42.jpg)
![w02-42 2024](../../artifacts/landmark-briefs/oude-waal-17-21/w02-42.alt.jpg)
![w02-42 aimed](../../artifacts/landmark-briefs/oude-waal-17-21/w02-42.thumb.jpg)

Panorama recording_2025-06-30_05-16-46_02005 (2025-06-30), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-30_05-16-46_02005/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-42]`.
