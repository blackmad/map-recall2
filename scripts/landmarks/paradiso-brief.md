# Brief: Paradiso (BAG 0363100012169473)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012169473 --id=paradiso`. Crops are under
`artifacts/landmark-briefs/paradiso/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/paradiso-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012169473 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1880 | BAG |
| BAG status / storeys | Pand in gebruik / 6 | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 21.7 / 21.4 / 19.0 / 0.5 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 18.56 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 4 (4 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 6400** (Rijksmonument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/bb485471-439f-4f9a-bf1f-52be48ef3c6c?_format=json:
  (no description text)

- **Rijksmonument 6400** (rijksmonument), https://monumentenregister.cultureelerfgoed.nl/monumenten/6400:
  > Het gebouw "Paradiso" is naar ontwerp van G.B. Salm in 1879-1880 gebouwd als gebouw van samenkomsten van de Vereniging de Vrije Gemeente. Het is een gebouw op een rechthoekige plattegrond en rechthoekig van opbouw met twee hoofdaccenten: de als een Romaanse westbouw behandelde hoofdingangspartij aan Weteringschanszijde en de halfronde basispartij aan de Singelgrachtkant. Alle gevels zijn zeer regelmatig van indeling en evenwichtig van opbouw. Inwendig bevindt zich de voormalige kerkzaal die zich voordoet als een driebeukige basiliek: in de uitwendige als eenbeukig herkenbare zaal zijn daartoe zuilen aangebracht, waarboven omlopende gaanderijen. De "Middenbeuk" van de kerkzaal wordt door een houten tongewelf met beschilderingen gedekt. De gietijzeren zuilen die het middengewelf dragen zijn door middel van a jour bewerkte verbindingsbogen met de buitenmuren verbonden. Smalle gekoppelde rondboogvensters op de begane grond (die herhaald worden in het westwerk) en bredere en hogere, ongedeelte, rondboogvensters op de verdieping. Het gehele gebouw is op zich en in zijn detaillering een combinatie van Romaanse en vroeg-Christelijke architectuuropvattingen en sluit als zodanig aan op de historiserende architectuurstromingen uit de jaren 1850-1860. Door de situering in een bocht van de Weteringschans is het pand bovendien een bepalend element in het stadsbeeld ter plekke.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/paradiso/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-308 | NW 308 | 34 m | recording_2025-07-14_05-25-22_02164 | 2025-07-14 | 31 m | 1 deg | b_20250129_0912_Track03_Sphere_00007 (2024) |
| w02-128 | SE 128 | 26.2 m | TMX7316010203-002363_pano_0005_000554 | 2021-12-29 | 9 m | 6 deg | TMX7316010203-000355_pano_0000_001466 (2017) |
| w03-38 | NE 38 | 20.6 m | recording_2025-07-14_05-25-22_02120 | 2025-07-14 | 11 m | 12 deg | b_20241211_0954_Track09_Sphere_00054 (2024) |
| w04-128 | SE 128 | 8 m | recording_2025-07-14_05-25-22_02128 | 2025-07-14 | 34 m | 21 deg | b_20241211_0954_Track09_Sphere_00242 (2024) |

### w01-308: faces NW (308 deg), 34 m

![w01-308 rectified](../../artifacts/landmark-briefs/paradiso/w01-308.jpg)
![w01-308 2024](../../artifacts/landmark-briefs/paradiso/w01-308.alt.jpg)
![w01-308 aimed](../../artifacts/landmark-briefs/paradiso/w01-308.thumb.jpg)

Panorama recording_2025-07-14_05-25-22_02164 (2025-07-14), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-14_05-25-22_02164/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-308]`.

### w02-128: faces SE (128 deg), 26.2 m

![w02-128 rectified](../../artifacts/landmark-briefs/paradiso/w02-128.jpg)
![w02-128 2017](../../artifacts/landmark-briefs/paradiso/w02-128.alt.jpg)
![w02-128 aimed](../../artifacts/landmark-briefs/paradiso/w02-128.thumb.jpg)

Panorama TMX7316010203-002363_pano_0005_000554 (2021-12-29), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-002363_pano_0005_000554/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-128]`.

### w03-38: faces NE (38 deg), 20.6 m

![w03-38 rectified](../../artifacts/landmark-briefs/paradiso/w03-38.jpg)
![w03-38 2024](../../artifacts/landmark-briefs/paradiso/w03-38.alt.jpg)
![w03-38 aimed](../../artifacts/landmark-briefs/paradiso/w03-38.thumb.jpg)

Panorama recording_2025-07-14_05-25-22_02120 (2025-07-14), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-14_05-25-22_02120/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-38]`.

### w04-128: faces SE (128 deg), 8 m

![w04-128 rectified](../../artifacts/landmark-briefs/paradiso/w04-128.jpg)
![w04-128 2024](../../artifacts/landmark-briefs/paradiso/w04-128.alt.jpg)
![w04-128 aimed](../../artifacts/landmark-briefs/paradiso/w04-128.thumb.jpg)

Panorama recording_2025-07-14_05-25-22_02128 (2025-07-14), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-14_05-25-22_02128/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w04-128]`.
