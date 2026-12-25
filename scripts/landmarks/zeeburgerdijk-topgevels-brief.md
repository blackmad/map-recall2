# Brief: Zeeburgerdijk: corner blocks of 1913 (BAG 0363100012114269)

Generated 2026-12-22 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012114269 --id=zeeburgerdijk-topgevels`. Crops are under
`artifacts/landmark-briefs/zeeburgerdijk-topgevels/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/zeeburgerdijk-topgevels-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012114269 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1913 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 12.6 / 12.6 / 11.4 / 1.6 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 9.83 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 4 (3 >= 4 m in this brief, 1 shorter/extra not shown) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 200875** (Gemeentelijk monument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/3e6e1785-879d-474e-acb8-02a83b0efda5?_format=json:
  > Inleiding Westelijk WOONBLOK (B), onderdeel van het laagbouw WONINGBOUWCOMPLEX voor Eigen Haard, ontworpen door door J.H.W. Leliman in 1912-1914, van het gesloten hof-type. Het is uitgevoerd in de bouwstijl van het Rationalisme. N.B. Het woonblok is op onderdelen gewijzigd. Omschrijving Het westelijk gesitueerde WOONBLOK (B) met boven- en benedenwoningen (en in oorsprong winkels bij de hoeken) is in baksteen (kruisverband) opgetrokken onder samengestelde daken met rode verbeterde holle pan gedekt. De samengestelde daken zijn schilddaken met hoekkepers en (gepaarde) steekkappen onder zadeldaken. Aan de uiteinden van de langsgevels (ter breedte van 20 vensterassen) komen twee gepaarde topgevels (met windveren) voor die elk door een dakschild worden gescheiden. In het midden van de straatgevel is het lange zadeldak uitgerust met forse dakkapellen. In het bouwdeel met gepaarde topgevels zijn de vensteropeningen van de twee bouwlagen, verspringend boven elkaar geplaatst. Begane gronds is, in het midden geplaatst, een deur met bovenlicht en ter weerszijden twee schuiframen en gekoppeld, twee deuren. Het linker paar is geplaatst onder elk een 3x2-ruits bovenlicht, terwijl de twee rechtse deuren 3x1-ruits bovenlichten bezitten. Op de verdieping komen in het midden twee schuiframen voor en ter weerszijden gekoppelde schuiframen. De twee topgevels zijn bezet met een raam; de dakkapel tussen beide is voorzien van een gedeeld raam. In de gevelpartij met de twee forse dakkapellen, waarin 

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/zeeburgerdijk-topgevels/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-359 | N 359 | 15.5 m | recording_2025-06-16_08-26-12_01085 | 2025-06-16 | 18 m | 1 deg | recording_2024-09-16_07-18-19_02081 (2024) |
| w02-179 | S 179 | 12.7 m | recording_2025-09-26_07-29-39_00015 | 2025-09-26 | 34 m | 29 deg | recording_2024-09-16_08-19-42_00723 (2024) |
| w03-90 | E 90 | 9.9 m | recording_2025-09-26_07-29-39_00005 | 2025-09-26 | 6 m | 14 deg | recording_2024-09-16_07-18-19_02185 (2024) |

### w01-359: faces N (359 deg), 15.5 m

![w01-359 rectified](../../artifacts/landmark-briefs/zeeburgerdijk-topgevels/w01-359.jpg)
![w01-359 2024](../../artifacts/landmark-briefs/zeeburgerdijk-topgevels/w01-359.alt.jpg)
![w01-359 aimed](../../artifacts/landmark-briefs/zeeburgerdijk-topgevels/w01-359.thumb.jpg)

Panorama recording_2025-06-16_08-26-12_01085 (2025-06-16), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-16_08-26-12_01085/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-359]`.

### w02-179: faces S (179 deg), 12.7 m

![w02-179 rectified](../../artifacts/landmark-briefs/zeeburgerdijk-topgevels/w02-179.jpg)
![w02-179 2024](../../artifacts/landmark-briefs/zeeburgerdijk-topgevels/w02-179.alt.jpg)
![w02-179 aimed](../../artifacts/landmark-briefs/zeeburgerdijk-topgevels/w02-179.thumb.jpg)

Panorama recording_2025-09-26_07-29-39_00015 (2025-09-26), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-26_07-29-39_00015/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-179]`.

### w03-90: faces E (90 deg), 9.9 m

![w03-90 rectified](../../artifacts/landmark-briefs/zeeburgerdijk-topgevels/w03-90.jpg)
![w03-90 2024](../../artifacts/landmark-briefs/zeeburgerdijk-topgevels/w03-90.alt.jpg)
![w03-90 aimed](../../artifacts/landmark-briefs/zeeburgerdijk-topgevels/w03-90.thumb.jpg)

Panorama recording_2025-09-26_07-29-39_00005 (2025-09-26), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-26_07-29-39_00005/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-90]`.
