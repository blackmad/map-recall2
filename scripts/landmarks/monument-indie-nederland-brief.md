# Brief: monument-indie-nederland (BAG 0363100012186954)

Generated 2026-11-28 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012186954 --id=monument-indie-nederland`. Crops are under
`artifacts/landmark-briefs/monument-indie-nederland/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/monument-indie-nederland-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012186954 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1930 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 20.4 / 0.0 / 5.8 / 1.1 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 4.68 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 1 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

- **Monument Indië-Nederland**, https://nl.wikipedia.org/wiki/Monument_Indi%C3%AB-Nederland (CC BY-SA 4.0), found by search. Confirm it is about this building, not the street; lead plus sections on sculpture/facade/architecture:
  > Het Monument Indië-Nederland bevindt zich in een plantsoen aan het Olympiaplein bij de Apollolaan in Amsterdam-Zuid. Het monument was oorspronkelijk een ereteken voor generaal J.B. van Heutsz, commandant van het Nederlands-Indische leger en gouverneur-generaal van Nederlands-Indië. In 2004 werd het monument hernoemd in Monument Indië-Nederland.De door twee leeuwtjes geflankeerde vrouwenfiguur wordt in de volksmond "Mien met de hondjes" genoemd. 

- **Monument Indië-Nederland**, https://en.wikipedia.org/wiki/Monument_Indi%C3%AB-Nederland (CC BY-SA 4.0), found by search. Confirm it is about this building, not the street; lead plus sections on sculpture/facade/architecture:
  > The Monument Indië-Nederland is located near the Olympiaplein in the southern part of Amsterdam. The monument was originally a memorial for General J. B. van Heutsz, who was the commandant of the Royal Netherlands East Indies Army and is also known for conquering Aceh for the Kingdom of the Netherlands in 1903 following the Aceh War. Because of political pressure the name was changed in 2004 to Monument Indië-Nederland. 

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/monument-indie-nederland/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-247 | SW 247 | 3.8 m | TMX7316010203-002796_pano_0006_000248 | 2022-09-05 | 32 m | 40 deg | TMX7316010203-001161_pano_0000_001029 (2019) |
| w02-67 | NE 67 | 3.8 m | recording_2025-07-29_12-06-07_02803 | 2025-07-29 | 33 m | 41 deg | - |
| w03-67 | NE 67 | 3.3 m | TMX7316010203-001705_pano_0000_000824 | 2020-05-13 | 25 m | 47 deg | recording_2025-07-29_12-06-07_02804 (2025) |

### w01-247: faces SW (247 deg), 3.8 m

![w01-247 rectified](../../artifacts/landmark-briefs/monument-indie-nederland/w01-247.jpg)
![w01-247 2019](../../artifacts/landmark-briefs/monument-indie-nederland/w01-247.alt.jpg)
![w01-247 aimed](../../artifacts/landmark-briefs/monument-indie-nederland/w01-247.thumb.jpg)

Panorama TMX7316010203-002796_pano_0006_000248 (2022-09-05), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-002796_pano_0006_000248/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-247]`.

### w02-67: faces NE (67 deg), 3.8 m

![w02-67 rectified](../../artifacts/landmark-briefs/monument-indie-nederland/w02-67.jpg)
![w02-67 aimed](../../artifacts/landmark-briefs/monument-indie-nederland/w02-67.thumb.jpg)

Panorama recording_2025-07-29_12-06-07_02803 (2025-07-29), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-29_12-06-07_02803/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-67]`.

### w03-67: faces NE (67 deg), 3.3 m

![w03-67 rectified](../../artifacts/landmark-briefs/monument-indie-nederland/w03-67.jpg)
![w03-67 2025](../../artifacts/landmark-briefs/monument-indie-nederland/w03-67.alt.jpg)
![w03-67 aimed](../../artifacts/landmark-briefs/monument-indie-nederland/w03-67.thumb.jpg)

Panorama TMX7316010203-001705_pano_0000_000824 (2020-05-13), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-001705_pano_0000_000824/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-67]`.
