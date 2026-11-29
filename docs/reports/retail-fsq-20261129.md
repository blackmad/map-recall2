# Foursquare OS Places for blank shopfronts (lane r25-a-fsq-20261129)

This lane adds Foursquare OS Places (FSQ) as a third source for high-street fronts where OSM has no business. It follows the
"(b)" section of [retail-categories-20261128.md](retail-categories-20261128.md#sources-for-fronts-where-osm-has-nothing-b).
The precedence is OSM > Amsterdam horeca licence > FSQ.

- Switch: `?retailFsq=0` (`RETAIL_FSQ=0` in Node), in `src/canalRecall/retailFsq.ts`. Tests pin byte-identity with the flag
  off (`src/canalRecall/retailFsq.test.ts`).
- Data: `data/retail-ground/fsq-places-amsterdam-20261117.json` (32,601 open places, 3.6 MB).
- Licence: Apache 2.0, Foursquare Labs, Inc. The extract carries the dataset's NOTICE text. Credits line under
  "Attribution" below.

## Headline

| | |
|---|---|
| (b) fronts on the brief's 15 streets today | 205 |
| with any FSQ place on the pand | 154 (75 %) |
| ... whose category maps to a template, joined by a valid rule | 112 (55 %) |
| ... and refreshed since 2024-01-01 | 65 (32 %) |
| **filled after OSM and horeca precedence** | **40 (20 %)**, 35 drawn (5 have held templates) |
| also filled: brief-street pands BAG registers as shop that drew no shop (quietShop) | 18, 13 drawn |
| FSQ rows in the inner city (all streets) | 375 pands |

The census moves from 877 to 925 dressed fronts and from 457 to 427 generic ones on the 15 streets.

The earlier report counted 222 (b) fronts. Today's main counts 205, because rounds 2 and 3 dressed some of them.

## 1. Fetch

The Foursquare terms were accepted on Hugging Face on 2026-11-29. The script is `scripts/retail-ground/fsq-places.py`
(`uv run --with duckdb python -I ...`):

- DuckDB `httpfs` with a `huggingface` secret using `PROVIDER credential_chain`, which reads `~/.cache/huggingface/token`.
  The token is never in a URL, a log or the repo.
- Footer scan: the row-group statistics on latitude and longitude of all 100 files of release `dt=2026-11-17` took
  **112 s**. Only 5 row groups in files 84, 85 and 94 touch the Amsterdam box. Those files are spatially sorted.
- Read: the bbox and `date_closed` filter over those three files took **5 s** and returned about 108k rows for the whole
  city. No file was downloaded whole.
- Staged: the census's box (4.84–4.96, 52.335–52.40) holds 70,658 places, of which 7,907 are closed. After keeping only
  shopfront-relevant categories (dining, retail, personal services, health; no offices or factories), **32,601 open
  places** remain.
  - Each row carries fsq_place_id, name, lat/lng, address, fsq_category_labels (as indices into `labels`),
    date_refreshed and date_closed.
  - The file records the dataset, release, licence, NOTICE, fetch date and filter.
  - `--files=84,85,94` skips the footer scan.

## 2. The join, measured on the (b) fronts

`scripts/retail-ground/fsq-join.ts` reads the census JSON (`high-street-census.ts --json`) and joins FSQ to each of the
205 (b) pands in three ways:

- **inside**: the FSQ point lies in the footprint;
- **near**: the point is within 6 m and nearer this footprint than any other (the census's `HOST_M`);
- **address**: FSQ's own address is a BAG verblijfsobject inside the pand (PDOK BAG, cached per pand), with the point
  up to 40 m away.

| measure | value |
|---|---|
| hits | 340 (inside 238, near 23, address 79) |
| hits with a parseable address | 258; the address is a VBO in this pand for 134 |
| inside hits whose address agrees | 53 of 167 (32 %) |
| near hits whose address agrees | 2 of 12 (17 %) |
| address hits: point-to-pand distance | median 5.9 m; 90 % within 25 m; max 36 m |

FSQ's points are coarse. Two in three of the points that fall inside a (b) pand carry an address that names another unit.
So **the address outranks the point**: a hit counts when its address is a unit in the pand, or when it has no parseable
address and its point lies inside the pand. A place whose address names another unit is dropped. This rule is the
"valid" row of the headline.

### Category mix

FSQ categories map to OSM-style tags (`retailFsq.ts FSQ_TAGS`, the most specific path wins). The same
`templateForTags` as OSM then picks the template, so an FSQ place takes exactly the template an OSM node of its kind
would, including the r1–r3 independents.

- Some categories map to `null` on purpose: cocktail, wine, lounge and hotel bars (not brown cafés), food trucks, and
  FSQ's catch-all "Retail > Boutique". The last one caught a tea shop, Paper And Tea on Leidsestraat.
- A "Pharmacy" whose name says drogist is a chemist, not an apotheek. This came from the blind A/B below.

Chosen fill per (b) pand, valid join, any freshness (112):

| template | n | | template | n |
|---|---|---|---|---|
| boutique | 31 | | takeaway | 3 |
| eatery | 18 | | hairdresser | 3 |
| beautySalon (held) | 12 | | furnishing | 3 |
| bakery | 6 | | doner, phone, minimarket, apotheek, gelato, coffeeBar, tobacco, bike | 2 each |
| laundry | 5 | | florist, brownBar, souvenir, books, greengrocer, tattoo | 1 each |
| nuts | 5 | | | |
| jeweller | 4 | | | |

What is filled after precedence (40 (b) fronts):

| template | n |
|---|---|
| boutique | 12 |
| eatery | 6 |
| beautySalon (held: not drawn) | 4 |
| jeweller | 3 |
| laundry | 3 |
| phone | 2 |
| supermarket, greengrocer, bakery, coffeeBar, nuts, takeaway, doner, souvenir, brownBar, variety | 1 each |

The (b) pands with an FSQ place but no template are mostly cosmetics, sporting goods, textiles, electronics, a dentist
and a physio. They have no template yet.

### Freshness

`date_refreshed` of all 340 hits on the (b) pands:

| year | ≤2015 | 2016–19 | 2020–21 | 2022–23 | 2024 | 2025 | 2026 |
|---|---|---|---|---|---|---|---|
| hits | 61 | 48 | 25 | 33 | 28 | 44 | 101 |

FSQ keeps unverified places open for years: 49 % of the hits were last refreshed before 2024. Of the 384 FSQ adds
finally staged city-wide, 48 are from 2024, 95 from 2025 and 240 from 2026.

### BAG function

Of the 205 (b) pands, 188 are winkel and 17 bijeenkomst.

- 31 of the 112 chosen fills (28 %) disagree with the pand's BAG function. Almost all are food places (bakery, sandwich,
  döner, deli, ice cream) on winkel-only pands; 2 are shops on bijeenkomst pands.
- A bakery or deli is legally retail, and BAG lags conversions. So the disagreement is not used as a veto. It is listed
  in the join output (`artifacts/retail-fsq/join.txt`) for review.

## 3. Panorama check and the staleness rule

38 joins were cut from their facing panorama with `front-photos.ts`. There were two batches: 26 picked at random, then
24 more weighted to old refreshes. Twelve had no usable view.

- Sheets: [a](retail-fsq-20261129/check-a.jpg), [b](retail-fsq-20261129/check-b.jpg),
  [c](retail-fsq-20261129/check-c.jpg), [d](retail-fsq-20261129/check-d.jpg).
- Verdicts with reasons: [check-verdicts.json](retail-fsq-20261129/check-verdicts.json).

| FSQ refreshed | readable match | different business | unreadable | match share of readable |
|---|---|---|---|---|
| 2024-01-01 or later | 6 | 3 | 8 | **67 %** |
| before 2024 | 4 | 11 | 6 | **27 %** |

- **Matches**: Gallizia, Juwelier Nusselein, Undo, Staring Apotheek, Clarks, Boetiek Fame, Dr. Hookah, Stravers, and
  XPLCT under FSQ's generic "Sneakers". Red Carpet Queen also matches, but FSQ files it as cosmetics where the photo shows
  shoes.
- **Different**, in the fresh group: another bakery (De Munt for Bakker Bart), an empty whitewashed unit and
  Holland & Barrett. Most fresh panoramas are 2016–2022, older than the FSQ refresh, so some of these may be the newer
  business. That is the same pattern the horeca licences showed.
- **Different**, in the old group: Demirel, Annavilaas, Picture It, Change Laserclinic, BOAS, Tokoman, a vintage store,
  a to-let unit and residential doors. Several of these are FSQ places that moved or closed years ago.

**Rule:** drop FSQ places not refreshed since **2024-01-01** (`FSQ_FRESH_FROM`), and closed ones (`date_closed`).
Readable matches go from 27 % to 67 %.

## 4. Wiring (lowest precedence)

- `second-sources.ts --source=fsq` takes fresh, template-mapped FSQ places in the census box and name-matches them to
  OSM shop and amenity nodes within 60 m (`retailSources.ts compareSources`):
  - **A same-name OSM node** (a confirm or a move) always wins. FSQ never moves an OSM business.
  - **An add** (no same-name node) is re-hosted on its address's BAG unit, else on the pand its point lies in when it
    has no address. It is applied only when all of these hold:
    - the pand has BAG shop or horeca space;
    - no OSM node of any shop or amenity kind is hosted there;
    - no OSM business at all from the broad cache (shop, amenity, office, craft, healthcare, tourism, leisure) stands on
      it, by the census's test;
    - no horeca or ATP add holds it;
    - it is the only FSQ place on that pand. When several qualify, the most recently refreshed one wins.
  - The adds go into `source-hosts.json` with their pand and the unit's point.
  - Result: about 8,860 records, 2,131 confirm, 1,614 move (never applied), about 2,280 new adds, **383 applied**.
- `build-templates.ts`:
  - FSQ adds get their own id range and are placed after every other node. They are hosted only on their pand.
  - They never displace a row and stay out of the spill test's `occupied` set.
  - The extract lists them in `fsq` (375 pands).
  - Their pands keep the street prior paint they had as plain shops.
- `shopfronts.ts decorateShopTemplate`: with `?retailFsq=0`, a row in `fsq` is treated as absent. `workerPool.ts`
  forwards the flag.

**Byte-identity, measured two ways:**

- Extract: the build with `RETAIL_FSQ=0` equals main's staged extract key for key. The build with FSQ differs only in
  the `fsq` list, the 375 FSQ rows, and those pands' `bikes` entries. `prior`, `paint`, `boards` and `awnings` are
  unchanged.
- Runtime: `retailFsq.test.ts` checks that a pand only FSQ filled, decorated and meshed with the flag off, equals the
  same pand in an extract without the row. It checks this for an accepted, a round-2 and a held template. With the flag
  on, the template front draws with FSQ's name and the old prior paint. A row OSM staged still draws with the flag off.

No texture or atlas cell was added. Every FSQ row uses an existing template.

## 5. Street frames

Frames come from house:frames at `?world=live`, with this branch's bundles (`build-3d-bundles.mjs --outdir`, served
by `BUNDLES_DIR`). Today is `?retailFsq=0`; with is the default. Ten filled fronts were shot.

- Two showed no change. Gallizia has a hand-modelled storefront spec (`storefrontSpecs.ts`), which outranks any
  template. Mio Sieraden's pose was too oblique.
- Kalverstraat's poses were blocked or showed the neighbour.
- Six went to the blind sheets (`category-ab.ts`: photo | A | B, sides shuffled, seed 29).
  Key: [ab-key.json](retail-fsq-20261129/ab-key.json).
- A fresh opus judge saw only the sheets.

| sheet | front | judge's pick | confidence | judge's reason (short) |
|---|---|---|---|---|
| [01](retail-fsq-20261129/ab-front-01.jpg) | Juwelier Nusselein, Kinkerstraat (jeweller) | **with** | low | the photo shows a closing-down-sale banner; the lettered shop does not contradict it |
| [02](retail-fsq-20261129/ab-front-02.jpg) | Taffi Fashion, Albert Cuypstraat (boutique) | **with** | low | market awnings hide the front; nothing contradicts it |
| [03](retail-fsq-20261129/ab-front-03.jpg) | Elan Wash-o-Matic, Van Woustraat (laundry) | **with** | high | the photo is that launderette; blue sign and machines |
| [04](retail-fsq-20261129/ab-front-04.jpg) | Fresh Burger 7, Van Woustraat (takeaway) | **with** | medium | the photo is a burger place under another name |
| [05](retail-fsq-20261129/ab-front-05.jpg) | Natuurdrogist Van Gelder, Van Woustraat (apotheek) | **today** | low | a drugstore, not a pharmacy; "APOTHEEK" names the wrong kind |
| [06](retail-fsq-20261129/ab-front-06.jpg) | Number Nine, Haarlemmerstraat (boutique) | **with** | high | the photo shows the NUMBER NINE sign and a clothing window |

**Result: with 5, today 1, same 0.**

- The loss is fixed. A pharmacy whose name says drogist now maps to a chemist, which has no template, so Van Gelder's
  front is plain again. A test pins it.
- The 2025 panorama for 01 shows Nusselein's closing-down sale ("31 juli laatste dag"). FSQ (refreshed 2024-02) still
  lists it, a case the freshness rule cannot catch.

What's New pairs, same pose:

- Elan Wash-o-Matic: [before](retail-fsq-20261129/street-elan-before.jpg) | [after](retail-fsq-20261129/street-elan-after.jpg)
- Nusselein: [before](retail-fsq-20261129/street-nusselein-before.jpg) | [after](retail-fsq-20261129/street-nusselein-after.jpg)

In players' default world (the baked world-v1 cells), FSQ fronts appear only after a world recompile, as for every
retail change. `?retailFsq=0` then removes them only in `?world=live`.

## Attribution

Apache 2.0 section 4(d) asks a redistribution to carry the NOTICE. The game ships FSQ-derived names in
`shop-templates.json`, and the repo ships the staged extract. Suggested credits line:

> Some shop names and categories: Foursquare OS Places (© 2024 Foursquare Labs, Inc.), licensed under the Apache License,
> Version 2.0 (https://www.apache.org/licenses/LICENSE-2.0).

## Commands

```
uv run --with duckdb python -I scripts/retail-ground/fsq-places.py --files=84,85,94
node --max-old-space-size=8192 --import tsx scripts/retail-ground/high-street-census.ts --json=artifacts/retail-fsq/census-before.json
node --max-old-space-size=8192 --import tsx scripts/retail-ground/fsq-join.ts --census=artifacts/retail-fsq/census-before.json
node --max-old-space-size=8192 --import tsx scripts/retail-ground/second-sources.ts --source=fsq --apply
node --max-old-space-size=8192 --import tsx scripts/retail-ground/build-templates.ts --cache=.cache/retail-ground/overpass.json --publish
```

## What is left

- 19 fresh, valid FSQ fills lose to a same-name OSM node within 60 m on another pand (OSM keeps it). An address check on
  those moves, as the ATP gate does, could settle which pand is right.
- 5 fresh fills sit 1–6 m outside their pand with no address. They are not wired, because a point-only host was wrong
  2 times in 3 where an address could check it.
- 4 of the 40 fills (and 46 of the 375 city-wide) are beauty salons, whose template is still held. They draw when a salon
  look wins.
- Categories FSQ fills that no template draws: cosmetics, sporting goods, textiles, electronics.
- The baked world cells carry the shop templates they were compiled with, so the default ride shows FSQ fronts only after
  a world recompile. `?world=live` shows them now.
