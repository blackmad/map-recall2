# Brief: Sarphatistraat: brown brick front with white pilasters and two balconies (BAG 0363100012180669)

Generated 2026-12-23 by `node --import tsx scripts/landmarks/landmark-brief.ts --pand=0363100012180669 --id=sarphati-spinozahuis`. Crops are under
`artifacts/landmark-briefs/sarphati-spinozahuis/` (not committed; re-run the command, responses are cached). Panoramas: Gemeente Amsterdam, CC BY 4.0.

**Rules.** Describe the building only from the crops and the cited texts below; nothing from memory. Fill
`scripts/landmarks/sarphati-spinozahuis-inventory.json` wall by wall **before** writing geometry: every relief, sculpture, crest, gable stone,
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
| BAG pand | 0363100012180669 | BAG, api.data.amsterdam.nl (CC0) |
| construction year (BAG) | 1995 | BAG |
| BAG status / storeys | Pand in gebruik / - | BAG |
| roof max / ridge / 70th pct / ground (m NAP) | 16.6 / 16.5 / 16.2 / 1.5 | 3DBAG (CC BY 4.0) |
| 3DBAG roof type | slanted | 3DBAG |
| tile height | 14.78 m | building-tiles extract |
| roof shape (OSM/aerial) | - | buildings-colored.geojson |
| exposed walls | 2 (2 >= 4 m in this brief) | footprint vs neighbours |

## Register and encyclopedia text (verbatim, cited)

No municipal or national monument record links this pand (scripts/data/amsterdam-monument-register snapshot). That is not evidence of no ornament: look at the crops.

No Wikipedia article cited by the POI card; pass `--wiki=nl:<Title>` if one exists.

## Walls

Contact sheet: ![all walls](../../artifacts/landmark-briefs/sarphati-spinozahuis/contact.jpg)

| tag | facing | length | panorama | captured | camera | obliquity | second view |
|---|---|---|---|---|---|---|---|
| w01-326 | NW 326 | 7.5 m | recording_2025-06-19_09-55-15_00500 | 2025-06-19 | 16 m | 1 deg | b_20241211_0954_Track02_Sphere_00091 (2024) |
| w02-147 | SE 147 | 7.5 m | **none: inferred** | - | - | - | - |

### w01-326: faces NW (326 deg), 7.5 m

![w01-326 rectified](../../artifacts/landmark-briefs/sarphati-spinozahuis/w01-326.jpg)
![w01-326 2024](../../artifacts/landmark-briefs/sarphati-spinozahuis/w01-326.alt.jpg)
![w01-326 aimed](../../artifacts/landmark-briefs/sarphati-spinozahuis/w01-326.thumb.jpg)

Panorama recording_2025-06-19_09-55-15_00500 (2025-06-19), https://api.data.amsterdam.nl/panorama/panoramas/recording_2025-06-19_09-55-15_00500/

Look for (relief, sculpture, crest, gable-stone, lettering, sign, clock, canopy, balcony-ironwork, lamp, tower, dome, colonnade, window-shape, other). Inventory: `walls[tag=w01-326]`.

### w02-147: faces SE (147 deg), 7.5 m

No panorama within 35 m (courtyard, water or a private side). Label it **inferred** in the inventory, or find a photo (Beeldbank record with its rights, a user photo) before claiming anything about it.
