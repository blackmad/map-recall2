# Brief: Centre: broad brick and stone office front with a deep cornice and a glass dome behind (BAG 0363100012179346)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012179346 --id=modern-herengracht-537`. Crops are under
`artifacts/landmark-briefs/modern-herengracht-537/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/modern-herengracht-537-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012179346 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 2000 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 24.2 / 24.1 / 21.1 / 0.6 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 20.57 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 200425** (Gemeentelijk monument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/9e8baa66-4f6e-4040-b895-5f99bfa7a17b?_format=json:
  > Inleiding Een in 1902-1903 ter plekke van Herengracht 535-537 gerealiseerd BANKGEBOUW, naar een ontwerp in neo-classicistische stijl van de uit Hilversum afkomstige architect en villabouwer ir. J.P.H. de Man in opdracht van de in 1891 opgerichte N.V. Incassobank. In 1906 werd het gebouw uitgebreid met nr. 533 door Herman Ambrosius Jan Baanders in eenzelfde (neo-classicistische) stijl. In 1915-1916 was H.A.J. Baanders wederom verantwoordelijk voor de uitbreiding met nr. 531, waarbij dezelfde stijl werd aangehouden. Vervolgens werd het gehele complex in 1919 uitgebreid naar de Reguliersdwarsstraat 90-92 (niet bij de bescherming inbegrepen) door zoon Jan Baanders. In datzelfde jaar werd bovendien het Mercuriusbeeld in de gevel van nr. 533 geplaatst. Omschrijving Op een nagenoeg rechthoekige plattegrond in afwisselend baksteen en natuursteen opgetrokken bankgebouw bestaande uit een souterrain, bel-etage, eerste, tweede en een kleine kapverdieping onder een eerste schuinoplopend en daarna plat dak, bedekt met zwarte pannen. Door de uitbreiding met de nrs. 533 en 531 is de symmetrie van het gebouw volledig verstoord. Naar boven toe een afnemende verdiepingshoogte. De nrs. 537 en 535 worden ingenomen door de meest rechts gelegen 5 raamtraveeën. De natuurstenen ingangstravee heeft een reusachtig naar voren welvend portaal, eveneens van natuursteen. De monumentale eikehouten toegangsdeur bestaat uit afzonderlijke cassetten met een radierend bovenlicht boven het kalf. Het bovenliggend 

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/modern-herengracht-537/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-193 | S 193 | 37.1 m | TMX7316010203-002537_pano_0001_000158 | 2022-04-22 | 5 m | 17 deg | TMX7316010203-001975_pano_0000_000593 (2021) |
| w02-13 | N 13 | 20.9 m | **none: inferred** | - | - | - | - |
| w03-13 | N 13 | 14.2 m | TMX7316010203-001641_pano_0003_000035 | 2020-02-14 | 31 m | 16 deg | - |

### w01-193: faces S (193 deg), 37.1 m

![w01-193 rectified](../../artifacts/landmark-briefs/modern-herengracht-537/w01-193.jpg)
![w01-193 2021](../../artifacts/landmark-briefs/modern-herengracht-537/w01-193.alt.jpg)
![w01-193 aimed](../../artifacts/landmark-briefs/modern-herengracht-537/w01-193.thumb.jpg)

Panorama TMX7316010203-002537_pano_0001_000158 (2022-04-22), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-002537_pano_0001_000158/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-193]`.

### w02-13: faces N (13 deg), 20.9 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.

### w03-13: faces N (13 deg), 14.2 m

![w03-13 rectified](../../artifacts/landmark-briefs/modern-herengracht-537/w03-13.jpg)
![w03-13 aimed](../../artifacts/landmark-briefs/modern-herengracht-537/w03-13.thumb.jpg)

Panorama TMX7316010203-001641_pano_0003_000035 (2020-02-14), https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-001641_pano_0003_000035/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w03-13]`.
