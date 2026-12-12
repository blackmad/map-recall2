# Brief: kromme-waal-9-38 (BAG 0363100012182252)

Generated 2026-12-12 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012182252 --id=kromme-waal-9-38`. Crops are under
`artifacts/landmark-briefs/kromme-waal-9-38/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/kromme-waal-9-38-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012182252 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1765 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 16.4 / 14.4 / 16.3 / 1.5 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 18.18 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 3 (3 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 200200** (Gemeentelijk monument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/62418795-86cb-4fab-ab06-2ac5f258cbaf?_format=json:
  > Het pand Kromme Waal 21 is drie ramen breed en bestaat uit een sousterrain, een bel-etage, een eerste, een tweede en een zolderverdieping. Het pand wordt afgedekt door een mansardekap. De gevel is in 1901 uit baksteen opgetrokken op een natuurstenen plint. De bouwkundige was H.H. Baanders. Met de bouw van de gevel (het inwendige van het pand is toen goeddeels blijven bestaan) werd de 18e eeuwse halsgevel veranderd in een lijstgevel. Herinneringen aan de 18e eeuwse gevel zijn toch nog wel de hardstenen buitenstoep en de toegang tot het sousterrain. De gevel is verder opgetrokken in de toen (1901) heersende trant. Dit komt naar voren in de schuiframen met bovenlichten met roedeverdeling en de uitkragende hoeken onder de rechte strek boven de ramen. De sluitstenen in de strekken en de natuurstenen banden in de gevel (z.g. speklagen) sluiten weer aan op de Hollandse Neo-Renaissance. De brede lijst met verdiepte panelen sluit weer fraai aan bij de overige vroegere gevels in deze huizenrij. De bouwers van dit pand zijn o.i. tot een goed resultaat gekomen. De verhoudingen van de bouwmassa zijn goed, de situatie van het pand aan de Kromme Waal is zeer goed te noemen. Wat de gevel betreft zijn de verhoudingen goed. Ook de ritmewerking van de ramen en de detaillering is goed te noemen. Wij achten het pand Kromme Waal 21 vanwege zijn schoonheid van dusdanige betekenis dat plaatsing op de Gemeentelijke Monumentenlijst gerechtvaardigd is.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/kromme-waal-9-38/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-104 | E 104 | 25.7 m | recording_2025-06-30_05-16-46_01934 | 2025-06-30 | 6 m | 38 deg | TMX7316010203-002964_pano_0000_000020 (2022) |
| w02-27 | NE 27 | 22.6 m | recording_2025-06-30_05-16-46_01928 | 2025-06-30 | 24 m | 27 deg | TMX7316010203-003044_pano_0007_000021 (2022) |
| w03-205 | SW 205 | 21.6 m | **none: inferred** | - | - | - | - |

### w01-104: faces E (104 deg), 25.7 m

![w01-104 rectified](../../artifacts/landmark-briefs/kromme-waal-9-38/w01-104.jpg)
![w01-104 2022](../../artifacts/landmark-briefs/kromme-waal-9-38/w01-104.alt.jpg)
![w01-104 aimed](../../artifacts/landmark-briefs/kromme-waal-9-38/w01-104.thumb.jpg)

Panorama recording_2025-06-30_05-16-46_01934 (2025-06-30), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-30_05-16-46_01934/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-104]`.

### w02-27: faces NE (27 deg), 22.6 m

![w02-27 rectified](../../artifacts/landmark-briefs/kromme-waal-9-38/w02-27.jpg)
![w02-27 aimed](../../artifacts/landmark-briefs/kromme-waal-9-38/w02-27.thumb.jpg)

Panorama recording_2025-06-30_05-16-46_01928 (2025-06-30), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-30_05-16-46_01928/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-27]`.

### w03-205: faces SW (205 deg), 21.6 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.
