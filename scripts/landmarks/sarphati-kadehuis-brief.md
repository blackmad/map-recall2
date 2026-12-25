# Brief: Sarphatistraat: brown brick front with stone lines and arched windows (BAG 0363100012170228)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012170228 --id=sarphati-kadehuis`. Crops are under
`artifacts/landmark-briefs/sarphati-kadehuis/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/sarphati-kadehuis-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012170228 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1994 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 20.5 / 20.5 / 20.1 / 0.1 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 20.01 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

- **Municipal register 205060** (Gemeentelijk monument), https://api.data.amsterdam.nl/v1/monumenten/monumenten/0b154f79-c99c-4f74-9a93-b1f744788793?_format=json:
  > Stedenbouwkundige context De Plantage is het deel van de vierde uitleg van 1660 en later dat pas laat in de negentiende eeuw bebouwd is geraakt. Vanaf 1682 was het gebied bestemd voor tuinen en houtwallen. Dit groene karakter is deels behouden gebleven in de Hortus, het Wertheimpark, Artis en het tegenoverliggende plantsoen. De Plantage is een door water omgrensd, regelmatig ontworpen gebied, waarbij de bouwblokken in een orthogonaal gridpatroon van vijftien perken zijn verkaveld. Het grid is gerelateerd aan de parallelle Muidergracht en Entrepotdok. Artis neemt van de vijftien perken zes voor haar rekening. Binnen het patroon is de Plantage Middenlaan de hoofdas - tevens stadsradiaal - en de Plantage Kerklaan de belangrijkste dwarsverbinding. Ook de gedempte gracht, in het verlengde van de Nieuwe Prinsengracht, vormde een dwarsverbinding. De invulling van de bouwblokken wordt gekenmerkt door strakke rooilijnen en een tamelijk uniforme goothoogte, de korrelmaat in de Plantage Middenlaan meer onregelmatig dan in de zijstraten. De bebouwing bestaat uit woonhuizen, voornamelijk in de gesloten gevelwand, maar ook vrijstaand en relatief veel bouwwerken met andere functies. De smalle strook langs de Muidergracht wordt in zijn geheel ingenomen door grootschaliger bebouwing, laboratoria en onderwijsinstellingen. De rij woonhuizen Plantage Middenlaan 82-88 is in de rooilijn gebouwd, maar is in feite een uitbreiding van het oude perk P, dat oorspronkelijk in zijn geheel was teruggerooi

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/sarphati-kadehuis/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-210 | SW 210 | 6.6 m | recording_2025-06-19_04-38-42_01421 | 2025-06-19 | 23 m | 30 deg | b_20241210_1246_Track26_Sphere_00040 (2024) |
| w02-30 | NE 30 | 6.5 m | recording_2025-06-19_04-38-42_01321 | 2025-06-19 | 9 m | 3 deg | b_20241210_1246_Track19_Sphere_00193 (2024) |

### w01-210: faces SW (210 deg), 6.6 m

![w01-210 rectified](../../artifacts/landmark-briefs/sarphati-kadehuis/w01-210.jpg)
![w01-210 2024](../../artifacts/landmark-briefs/sarphati-kadehuis/w01-210.alt.jpg)
![w01-210 aimed](../../artifacts/landmark-briefs/sarphati-kadehuis/w01-210.thumb.jpg)

Panorama recording_2025-06-19_04-38-42_01421 (2025-06-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-19_04-38-42_01421/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-210]`.

### w02-30: faces NE (30 deg), 6.5 m

![w02-30 rectified](../../artifacts/landmark-briefs/sarphati-kadehuis/w02-30.jpg)
![w02-30 2024](../../artifacts/landmark-briefs/sarphati-kadehuis/w02-30.alt.jpg)
![w02-30 aimed](../../artifacts/landmark-briefs/sarphati-kadehuis/w02-30.thumb.jpg)

Panorama recording_2025-06-19_04-38-42_01321 (2025-06-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-19_04-38-42_01321/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w02-30]`.
