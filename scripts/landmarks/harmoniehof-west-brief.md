# Brief: hw2 (BAG 0363100012147406)

Generated 2026-12-06 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012147406 --id=hw2`. Crops are under
`artifacts/landmark-briefs/hw2/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/hw2-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012147406 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1923 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 16.2 / 0.0 / 16.1 / 0.5 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | horizontal | 3DBAG |
| tile height | 15.57 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 527817** (Rijksmonument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/766fef79-a699-4dcc-bf9f-2e79520b70fd?_format=json:
  (no description text)

- **Rijksmonument 527817** (rijksmonument), https://monumentenregister.cultureelerfgoed.nl/monumenten/527817:
  > Omschrijving Gesloten bouwblok op onregelmatig grondplan met open binnenruimte. Gelegen aan de zuidwestzijde van de Harmoniehof. Het woonblok is tot stand gekomen in 1922-1923 naar een ontwerp van J.C. van Epen in samenwerking met M.J.E. Lippits. Het bouwblok wordt omgeven door de Reijnier Vinkeleskade, de Joh. M. Coenenstraat, Harmoniehof en de Daniël de Langestraat. De gevelwand aan de zijde van Harmoniehof loopt aan de westzijde naar het noorden toe weg. Aan de oostzijde verspringt het gevelvlak. Het blok bestaat uit 112 eengezinswoningen op 18 percelen. De woningen hebben paarsgewijs gespiegelde plattegronden. Het onderkelderde blok met woningen heeft vijf bouwlagen en wordt met een plat dak afgesloten. De bovenste bouwlaag is als zolder met berg- en droogruimten ontworpen. Op het platte dak bevinden zich gemetselde gedrongen schoorstenen met verschillende rookkanalen. Eenvoudige en licht uitkragende daklijst boven van strekken gemetselde en eveneens licht uitkragende rollaag. Onder de daklijst bevinden zich in totaal 25 hijsbalken. Met bruine baksteen in staand verband gemetselde en sterk horizontaal en vertikaal gelede gevels met in totaal 66 vensterassen. Laag trasraam in donkere baksteen. Vensters met gemetselde koppenlaag en afgeschuinde benedendorpel met tegels. De brede vensters worden geleed met smalle gemetselde penanten. De vensters van de bovenste bouwlaag zijn klein en rechthoekig of vierkant en worden afgewisseld met of gepaard aan zeszijdige vensters. De toe

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/hw2/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-326 | NW 326 | 10.5 m | recording_2025-09-29_08-09-56_00252 | 2025-09-29 | 20 m | 6 deg | b_20241106_1111_Track24_Sphere_00170 (2024) |
| w02-145 | SE 145 | 4.1 m | recording_2025-07-30_09-09-11_00308 | 2025-07-30 | 34 m | 43 deg | - |

### w01-326: faces NW (326 deg), 10.5 m

![w01-326 rectified](../../artifacts/landmark-briefs/hw2/w01-326.jpg)
![w01-326 2024](../../artifacts/landmark-briefs/hw2/w01-326.alt.jpg)
![w01-326 aimed](../../artifacts/landmark-briefs/hw2/w01-326.thumb.jpg)

Panorama recording_2025-09-29_08-09-56_00252 (2025-09-29), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-09-29_08-09-56_00252/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-326]`.

### w02-145: faces SE (145 deg), 4.1 m

![w02-145 rectified](../../artifacts/landmark-briefs/hw2/w02-145.jpg)
![w02-145 aimed](../../artifacts/landmark-briefs/hw2/w02-145.thumb.jpg)

Panorama recording_2025-07-30_09-09-11_00308 (2025-07-30), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-07-30_09-09-11_00308/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-145]`.
