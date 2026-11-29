# Retail categories on the high streets (lane retail-categories-20261128)

David, 2026-11-28: "I notice a lot of empty retail fronts. What other sorts of retail categories would we need to add to
get better coverage on high streets?"

## How a ground-floor shop is drawn today

- `shopfronts.json` (build-shopfronts.ts) gives a pand a coarse shop cell (`shopKind`: groundShop, shopCafe, shopWindow,
  shopBar, shopDeli, shopFlorist, shopBike) or `shopQuiet`. The BAG gate (shopGate.ts) allows a shop only where OSM has a
  business or BAG registers retail or horeca.
- `shop-templates.json` (scripts/retail-ground/build-templates.ts, `templateForTags` in retailTemplates.ts) gives a pand a
  template: a fascia with lettering or a logo, the measured pui, and window goods. Only a template front shows what is
  sold. A shop cell with no template draws as the plain measured pui: dark glass, a coloured stripe, no sign, no goods.
  That is the "empty front".
- Before this lane, the types for restaurants, cafés, takeaways, clothes, shoes, salons and supermarkets existed only as
  chain types (`CHAIN_TYPE_TEMPLATES`, drawn under a chain's own board). An independent business in those categories got
  no template.
- The three retail opt-ins deleted on 2026-11-27 (retailParts, shopGrammar, retailRealAll) are not part of this path.

## Step 1: census of the high streets

`scripts/retail-ground/high-street-census.ts` covers every ground pand whose street wall faces one of the brief's 15
streets. The street is the nearest named OSM highway within 20 m of the footprint. Overpass named ways are used, because
`streets-routing.json` drops most of the pedestrian Leidsestraat and Kalverstraat. Ride exposure is route metres per
street name from ride-visibility.ts's seeded routes (600 routes, seed 7). Businesses are OSM
`nwr[shop|amenity|office|craft|tourism|leisure|healthcare]` from 2026-11-29, ground level only. A business is on a pand
when it lies inside the footprint, or within 6 m of it and nearer to it than to any other footprint.

Each front is classified as:
- dressed: has a drawn template;
- bespoke: a block-face chunk or kit replaces the pand;
- generic: has a shop cell but no template;
- quiet-but-BAG-shop: BAG registers retail or horeca, but the game draws no shop.

A generic front is then given a reason:
- (a): an OSM business whose category has no template;
- (a'): its category has a real-only template that is not accepted;
- (c): its category has a template but the pand did not get it;
- (b): OSM has nothing there.

Census run 2026-11-29 on the published extract before this lane's rows (`artifacts/retail-categories/census-before.md`).

### Headline (the 15 brief streets)

| | fronts |
|---|---|
| dressed: a template front | 382 |
| bespoke: block-face chunk or kit | 110 |
| **generic: a shop cell with no template (the empty fronts)** | **947** |
| of those, (a): an OSM business in a category with no template | 669 |
| of those, (a'): a template exists but is held (real-only, not accepted) | 31 |
| of those, (c): a template category, but the join or placement failed | 25 |
| of those, (b): nothing in OSM | 222 |
| quiet: BAG registers a shop but no shop cell is drawn | 106 |

So **71 % of the empty fronts are a categorisation gap (a)**, not missing data: OSM knows the business, but no template
covers its category, because the restaurant, clothes, takeaway, salon and supermarket types existed only for chains.
23 % have nothing in OSM (b), and 3 % are join failures (c). Generic fronts by the shop cell they draw: shopWindow 511,
shopCafe 317, groundShop 52, shopDeli 49, other 18.

## Streets by ride exposure (streets with >= 15 BAG retail/horeca pands)

| # | street | route m | pands | BAG shop pands | in brief |
|---|---|---|---|---|---|
| 1 | Weteringschans | 28415 | 146 | 30 |  |
| 2 | Ferdinand Bolstraat | 26370 | 101 | 79 | yes |
| 3 | Prinsengracht | 24455 | 663 | 121 |  |
| 4 | Marnixstraat | 23880 | 212 | 33 |  |
| 5 | Herengracht | 22865 | 444 | 50 |  |
| 6 | Beethovenstraat | 22045 | 94 | 48 |  |
| 7 | Keizersgracht | 20825 | 586 | 59 |  |
| 8 | Vijzelstraat | 20415 | 33 | 24 |  |
| 9 | Stadhouderskade | 19410 | 100 | 17 |  |
| 10 | Amstelveenseweg | 18450 | 130 | 59 |  |
| 11 | Singel | 17490 | 307 | 89 |  |
| 12 | Raadhuisstraat | 16860 | 25 | 18 |  |
| 13 | Haarlemmerstraat | 16500 | 79 | 64 | yes |
| 14 | Amstel | 16220 | 133 | 25 |  |
| 15 | Kloveniersburgwal | 15805 | 86 | 27 |  |
| 16 | Haarlemmerdijk | 14725 | 118 | 100 | yes |
| 17 | Jan van Galenstraat | 14675 | 122 | 54 |  |
| 18 | Rozengracht | 13400 | 93 | 60 |  |
| 19 | Plantage Middenlaan | 13320 | 59 | 17 |  |
| 20 | Overtoom | 13240 | 314 | 137 | yes |
| 21 | Spaarndammerstraat | 12205 | 100 | 49 |  |
| 22 | Nieuwendijk | 12150 | 139 | 121 | yes |
| 23 | Leidsestraat | 12050 | 68 | 61 | yes |
| 24 | Admiraal De Ruijterweg | 10575 | 412 | 81 |  |
| 25 | Van Baerlestraat | 10225 | 97 | 64 |  |
| 26 | Rokin | 10140 | 81 | 61 |  |
| 27 | Willem de Zwijgerlaan | 9695 | 141 | 15 |  |
| 28 | Tweede Hugo de Grootstraat | 9055 | 33 | 27 |  |
| 29 | Eerste Constantijn Huygensstraat | 8935 | 62 | 31 |  |
| 30 | Damstraat | 8290 | 17 | 16 | yes |

## Per street: what the ground floor draws

| street | route m | dressed | bespoke | generic | (a) uncovered cat | (a') held tpl | (c) join | (b) nothing | of (b): horeca licence | quiet but BAG shop | quiet, no BAG shop |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Kinkerstraat | 4095 | 38 | 47 | 86 | 53 | 6 | 2 | 25 | 2 | 2 | 14 |
| Haarlemmerdijk | 14725 | 29 | 0 | 82 | 69 | 4 | 2 | 7 | 0 | 0 | 7 |
| Haarlemmerstraat | 16500 | 14 | 0 | 57 | 37 | 3 | 0 | 17 | 1 | 0 | 8 |
| Utrechtsestraat | 7755 | 25 | 8 | 73 | 65 | 0 | 2 | 6 | 0 | 0 | 2 |
| Ferdinand Bolstraat | 26370 | 26 | 3 | 54 | 42 | 3 | 0 | 9 | 2 | 2 | 16 |
| Van Woustraat | 3655 | 31 | 16 | 72 | 36 | 2 | 0 | 34 | 6 | 18 | 13 |
| Javastraat | 950 | 30 | 10 | 59 | 49 | 0 | 1 | 9 | 1 | 5 | 60 |
| De Clercqstraat | 5865 | 6 | 7 | 30 | 16 | 1 | 0 | 13 | 2 | 35 | 20 |
| Jan Pieter Heijestraat | 850 | 14 | 2 | 34 | 22 | 1 | 4 | 7 | 1 | 0 | 19 |
| Damstraat | 8290 | 2 | 0 | 15 | 12 | 1 | 0 | 2 | 0 | 0 | 0 |
| Nieuwendijk | 12150 | 46 | 0 | 86 | 59 | 5 | 5 | 17 | 4 | 0 | 7 |
| Kalverstraat | 4325 | 38 | 0 | 71 | 48 | 3 | 2 | 18 | 1 | 0 | 5 |
| Leidsestraat | 12050 | 24 | 0 | 42 | 30 | 1 | 3 | 8 | 0 | 0 | 2 |
| Overtoom | 13240 | 30 | 0 | 76 | 55 | 1 | 2 | 18 | 1 | 43 | 165 |
| Albert Cuypstraat | 8065 | 29 | 17 | 110 | 76 | 0 | 2 | 32 | 1 | 1 | 22 |
| **total** | | 382 | 110 | 947 | 669 | 31 | 25 | 222 | 22 | 106 |

### Ranked missing categories (a and a'), with examples

Panorama crops for the top categories (data.amsterdam.nl panoramas, CC BY 4.0; 13-14 fronts each):
[eatery](retail-categories-20261128/contact-eatery.jpg), [boutique](retail-categories-20261128/contact-boutique.jpg),
[takeaway](retail-categories-20261128/contact-takeaway.jpg), [beauty](retail-categories-20261128/contact-beauty.jpg),
[coffee](retail-categories-20261128/contact-coffee.jpg), [minimarket](retail-categories-20261128/contact-minimarket.jpg),
[jeweller](retail-categories-20261128/contact-jeweller.jpg). Each crop is labelled with its OSM name and street.

## Missing categories, ranked by generic fronts they would fill (a and a')

| category | generic | quiet-BAG-shop | examples (pand, name, OSM) |
|---|---|---|---|
| amenity=restaurant | 144 | 0 | 0363100012160962 Pastai (Jan Pieter Heijestraat, n2810044483); 0363100012155971 Infinity Kitchen (Kinkerstraat, n12006438199); 0363100012157710 Mountain Nepal (Kinkerstraat, n12006385053) |
| shop=clothes | 136 | 0 | 0363100012165777 Pior (Kinkerstraat, n4899464725); 0363100012159595 Following Lucy (Jan Pieter Heijestraat, n4899551821); 0363100012152535 ByLima (Kinkerstraat, n12006429284) |
| amenity=fast_food | 48 | 0 | 0363100012153818 't Saotohuisje (Kinkerstraat, n4893934121); 0363100012160018 Le Paname (Kinkerstraat, n4899464726); 0363100012158118 Bobos Chicken (Kinkerstraat, n12006441390) |
| shop=beauty | 29 | 0 | 0363100012160978 De ijdeltuit (Jan Pieter Heijestraat, n4691698348); 0363100012067825 Missy Curves (Kinkerstraat, n11041760905); 0363100012166628 All Skin Clinic (Kinkerstraat, n12006438607) |
| amenity=cafe | 24 | 0 | 0363100012113896 Trakteren (Jan Pieter Heijestraat, n1655998755); 0363100012163204 Effendy (Overtoom, n2809450566); 0363100012159193 Toasty! (Overtoom, n2810149993) |
| shop=jewelry | 17 | 0 | 0363100012253819 Gems by Shy (Haarlemmerdijk, n1222424069); 0363100012167819 De Schatkamer (Haarlemmerdijk, n10922165567); 0363100012180013 Less & More (Haarlemmerstraat, n2721581647) |
| shop=shoes | 16 | 0 | 0363100012176340 Paul Warmer (Leidsestraat, n2729938599); 0363100012176397 New Balance (Leidsestraat, n2729938426); 0363100012172142 Lumiere (Leidsestraat, n2729942526) |
| shop=convenience | 15 | 0 | 0363100012071135 Cantuccio Italian food store (Jan Pieter Heijestraat, n1686834468); 0363100012151677 Kellys Expat Shopping (Kinkerstraat, n2809772061); 0363100012167053 De Indian Mart (Kinkerstraat, n4876504721) |
| shop=massage | 15 | 0 | 0363100012164263 Himalaya (Kinkerstraat, n12006438200); 0363100012236565 Chada (Kinkerstraat, n12006439665); 0363100012236512 The Spa (Kinkerstraat, n12006380629) |
| shop=supermarket | 13 | 0 | 0363100012158666 Finalemente Brasil (Kinkerstraat, n12006442404); 0363100012156517 Aldisco (Jan Pieter Heijestraat, n4899547523); 0363100012235916 Hong Kong Superstore (Kinkerstraat, n4737294033) |
| shop=furniture | 10 | 0 | 0363100012130677 Massagestoelenkopen (Overtoom, n2809445552); 0363100012092917 Van Steen (Overtoom, n12828614489); 0363100012165833 Meubelmakerij De Lijn (Overtoom, n2810049943) |
| shop=seafood | 9 | 0 | 0363100012115555 Volendam Vishandel (Kinkerstraat, n2452226915); 0363100012176174 Vishandel 't Centrum (Haarlemmerdijk, n2721298939); 0363100012178247 Vishandel de Dijk (Nieuwendijk, n3458361034) |
| shop=bag | 8 | 0 | 0363100012236156 De Kinker (Kinkerstraat, n6208129286); 0363100012170992 Souvenirs (Nieuwendijk, n2721771387); 0363100012178240 Trésor (Nieuwendijk, n3458361080) |
| shop=laundry | 7 | 0 | 0363100012236064 Kinker (Kinkerstraat, n2809821715); 0363100012156267 Stomerij Supervorm (Jan Pieter Heijestraat, n4899547622); 0363100012157068 Wash-o-matic (De Clercqstraat, n6471821090) |
| amenity=fast_food -> fastFood | 7 | 0 | 0363100012139609 Salsa shop (Kinkerstraat, n4943034928); 0363100012176101 Subway (Haarlemmerdijk, n2721299759); 0363100012165052 Dunkin' (Nieuwendijk, n4806984897) |
| leisure=fitness_centre | 7 | 2 | 0363100012167030 Basic-Fit (Overtoom, n2809441348); 0363100012236598 Go Health (Overtoom, n2810049595); 0363100012159716 3SIXTY5 (Albert Cuypstraat, n2817612276) |
| shop=interior_decoration | 7 | 0 | 0363100012156155 Roerende Zaken (Overtoom, n12079950074); 0363100012107058 Contempera (Overtoom, n2411531964); 0363100012167801 De Amsterdamse Muis (Haarlemmerdijk, n10922165562) |
| shop=optician -> optician | 6 | 0 | 0363100012078442 Specsavers (Kinkerstraat, n4733575071); 0363100012130890 Pearle (Kinkerstraat, n4732828611); 0363100012171354 Eye Wish (Haarlemmerdijk, n2721294782) |
| shop=tailor | 5 | 0 | 0363100012106563 Supervorm (Overtoom, n2810050109); 0363100012176102 Maestro Kledingreparatie (Haarlemmerdijk, n2721294222); 0363100012236387 Hollywood Mode (Albert Cuypstraat, n2817513816) |
| shop=sports | 5 | 0 | 0363100012089160 Run2Day (Overtoom, n1704423656); 0363100012154204 Fight Fans (Jan Pieter Heijestraat, n4920775022); 0363100012176655 Klabu (Haarlemmerdijk, n1223057300) |
| shop=chemist | 5 | 0 | 0363100012164223 Drogisterij Body & Beauty (Jan Pieter Heijestraat, n1686834437); 0363100012178610 Oorbeek (Utrechtsestraat, n2737865199); 0363100012160393 Grimme Drogisterij (Albert Cuypstraat, n2817614083) |
| shop=dry_cleaning | 4 | 0 | 0363100012236258 Nicole (Kinkerstraat, n4294260145); 0363100012161284 Super Service (Kinkerstraat, n12006423109); 0363100012160855 Centraal Stomerij (Overtoom, n2809449381) |
| shop=telecommunication -> telecom | 4 | 0 | 0363100012067928 KPN (Kinkerstraat, n2809771392); 0363100012107234 Odido (Kinkerstraat, n2809771380); 0363100012175345 Odido (Kalverstraat, n2724000582) |
| shop=second_hand | 4 | 0 | 0363100012074050 JunJun (De Clercqstraat, n4854317984); 0363100012172845 Chique de Friemel (Haarlemmerdijk, n1222424021); 0363100012158056 ReLove Outlet (Albert Cuypstraat, n2817513330) |
| shop=wine | 4 | 0 | 0363100012085192 Under the Grapevine (Overtoom, n2810049244); 0363100012087915 Chabrol (Overtoom, n4732814818); 0363100012173469 Design & Wijn (Haarlemmerdijk, n11415060817) |
| shop=optician | 4 | 0 | 0363100012233602 Lilian optiek (Overtoom, n2810111147); 0363100012167786 Blincq (Haarlemmerdijk, n11415099119); 0363100012171141 De Brilllemaeker (Haarlemmerstraat, n2721579000) |
| shop=cosmetics | 4 | 0 | 0363100012253913 Pink Gellac (Nieuwendijk, n2721722782); 0363100012178783 Aesop (Utrechtsestraat, n2737865098); 0363100012163078 Beauty Source (Albert Cuypstraat, n2817514127) |
| tourism=hotel | 3 | 0 | 0363100012155129 Conscious Hotel The Tire Station (Overtoom, n6611447963); 0363100012178422 Hotel Jimmy (Nieuwendijk, n2721771397); 0363100012167912 Hotel Doria (Damstraat, n2724284858) |
| shop=copyshop | 3 | 0 | 0363100012113645 Drukkerij Overtoom (Overtoom, n5101769121); 0363100012155830 Copy Plaza (Overtoom, n1811018164); 0363100012165073 Typique (Haarlemmerdijk, n11415110606) |
| shop=e-cigarette | 3 | 0 | 0363100012155310 Vaperoutlet (Kinkerstraat, n2809207625); 0363100012180400 Vaping & More (Nieuwendijk, n2721771403); 0363100012178399 E-Smoking (Nieuwendijk, n3458361073) |
| shop=computer | 3 | 0 | 0363100012155953 Megamasters (Overtoom, n14412086101); 0363100012163885 PC Dokter (Overtoom, n2809964743); 0363100012067472 PC Professional (Javastraat, n2348134398) |
| shop=music | 3 | 0 | 0363100012166333 Speijers Platen (Jan Pieter Heijestraat, n8932661542); 0363100012167812 Discostars (Haarlemmerdijk, n1223057262); 0363100012236685 Record Mania (Ferdinand Bolstraat, n2506045988) |
| shop=deli | 3 | 0 | 0363100012114104 Olives & More (Overtoom, n2810111268); 0363100012180020 Bourgondisch Lifestyle (Haarlemmerstraat, n1223236820); 0363100012169247 Eichholtz Delicatessen (Leidsestraat, n4571940329) |
| tourism=gallery | 3 | 0 | 0363100012176652 The Route (Haarlemmerdijk, n11415096963); 0363100012179725 Gallery 100 (Haarlemmerstraat, n2721575004); 0363100012178974 Enari Gallery (Utrechtsestraat, n10940140722) |
| shop=games | 3 | 0 | 0363100012172948 Schaak- en Go-winkel Het Paard (Haarlemmerdijk, n1222424087); 0363100012168003 Collectable World (Kalverstraat, n2724038747); 0363100012153343 Warhammer (Van Woustraat, n2817535967) |

David's own suggestions, as the census counts them on these streets: bars and pubs are already templated (brownBar)
apart from 3 join failures. Restaurants (144) and discount or independent clothing (136 clothes + 16 shoes + 8 bags) are
the two biggest gaps. Art galleries (3), record stores (3) and bakeware or kitchen shops (fewer than 3; filed under
houseware or interior_decoration, 7) are real but small.

### (c) join failures

## (c) join failures: a template category on a generic front

| template | n | examples |
|---|---|---|
| shop=butcher -> butcher | 2 | 0363100012165487 Aziatische supermarket (slagerij)Arzu (Jan Pieter Heijestraat, n1686808194); 0363100012176699 Keurslagerij Pouw (Haarlemmerdijk, n10829630288) |
| amenity=pub -> brownBar | 2 | 0363100012148700 Parck (Overtoom, n1688841879); 0363100012237372 Plan B (Overtoom, n1436379684) |
| shop=gift -> souvenir | 2 | 0363100012179977 ? (Nieuwendijk, n3458361078); 0363100012153779 Kruithof Souvenirs (Albert Cuypstraat, n2817516177) |
| shop=bag -> clothes | 2 | 0363100012249135 Samsonite (Nieuwendijk, n3458361062); 0363100012178403 Samsonite (Nieuwendijk, n3458361063) |
| shop=confectionery -> nuts | 2 | 0363100012175302 Kingdom of Sweets (Kalverstraat, n2724001144); 0363100012179891 Captain Candy (Nieuwendijk, n9860641298) |
| shop=hairdresser -> hairdresser | 1 | 0363100012156754 Tony Hairstyling (Jan Pieter Heijestraat, n4796174821) |
| amenity=fast_food -> toko | 1 | 0363100012166256 Warung Celebes (Jan Pieter Heijestraat, n4796173322) |
| shop=beauty -> cosmetics | 1 | 0363100012215185 Rituals (Kinkerstraat, n2809774667) |
| amenity=restaurant -> toko | 1 | 0363100012164246 Cafe Amoi (Kinkerstraat, n7235507196) |
| shop=bicycle -> bike | 1 | 0363100012159905 Wiel tot wiel tweewielers (Jan Pieter Heijestraat, n915619302) |
| shop=florist -> florist | 1 | 0363100012177583 WD Buhrs (Haarlemmerdijk, n11486818341) |
| amenity=fast_food -> frites | 1 | 0363100012174487 Fabel Friet (Leidsestraat, n14378769216) |
| shop=health_food -> chemist | 1 | 0363100012169102 Holland & Barrett (Leidsestraat, n644928951) |
| shop=shoes -> shoes | 1 | 0363100012169105 Manfield (Leidsestraat, n2729940402) |
| shop=clothes -> clothes | 1 | 0363100012167509 Sissy-Boy (Kalverstraat, n2724038622) |
| amenity=ice_cream -> gelato | 1 | 0363100012175414 Ice Bakery (Nieuwendijk, w266639539) |
| amenity=bar -> brownBar | 1 | 0363100012169159 Bar Bitterbal (Utrechtsestraat, n5060048556) |
| shop=tattoo -> tattoo | 1 | 0363100012178960 The Preacher's son tatoo shop (Utrechtsestraat, n2737805364) |
| tourism=yes -> waffle | 1 | 0363100012165202 Stroopwafel Workshop (Albert Cuypstraat, n2817557499) |
| shop=mobile_phone -> phone | 1 | 0363100012159398 HAQ's International (Javastraat, n2827539555) |


### Sources for fronts where OSM has nothing (b)

- **BAG (denominator)**: of the 222 (b) fronts, 191 are registered winkelfunctie, 30 bijeenkomstfunctie and 1 has no
  non-housing unit. So the (b) fronts are registered shops and horeca, not misdrawn houses. 14 carry an OSM
  `shop=vacant` or `disused:*`. Of all 947 generic fronts, 707 are winkel, 165 bijeenkomst and 43 have no non-housing
  unit.
- **Amsterdam horeca licences** (DSO API `horeca/exploitatievergunning`, CC BY 4.0, 4,292 licences, fetched 2026-11-28,
  `data/retail-ground/horeca-licences-20261128.json`). The catalogue's "2022-02" date is stale: 2,186 licences began in
  2025 or 2026 and the expiry dates run to 2031. The licences fill 22 of the 222 (b) fronts: 15 restaurants, 5
  alcohol-free (cafés, juice, kebab), 1 sociëteit, 1 unknown. That is 10 %, because OSM already maps horeca well; the (b)
  fronts are mostly shops. I checked 12 against the panoramas (contact sheet `artifacts/retail-categories/contact/horeca.jpg`):
  - 3 show the licensed business by name (Salsa Shop, The Kebab Show, Mona Lisa);
  - 3 show a different horeca business, because the panorama is older than the licence (Joe & the Juice at a Starbucks,
    Stacks Diner);
  - 1 shows "coming soon";
  - 5 cannot be read (shutter, construction, people).

  No licence was contradicted. The licences are newer than most panoramas, so they are fresher than both OSM and the
  photos for horeca.
- **Foursquare OS Places**: wired on 2026-11-29, after David accepted the Hugging Face terms. See
  [retail-fsq-20261129.md](retail-fsq-20261129.md). On today's 205 (b) fronts, 55 % have a valid FSQ join that maps to
  a template and 32 % have one refreshed since 2024. After OSM and horeca precedence, FSQ fills 40 (35 drawn), behind
  `?retailFsq=0`.
- **KvK Handelsregister open dataset**: dropped. It carries only the first two postcode digits (and only BV/NV), so it
  cannot be joined to a front. The establishment-level KvK APIs and Locatus would add the business type for every unit
  (Locatus is the definitive retail register), but both are paid.

Precedence, if wired in: OSM > horeca licence > FSQ.

## Step 2: the independents' fronts

`src/canalRecall/retailIndependents.ts` adds six templates for the top uncovered categories: eatery (restaurant),
takeaway (fast_food), boutique (clothes, shoes, bag, boutique, fashion), beautySalon (beauty, nails, massage),
minimarket (convenience, supermarket) and coffeeBar (cafés that are not brown cafés).

- The templates are appended after every earlier one, so indices are unchanged, and they are real-only.
- `templateForTags` tries them last, so every chain and type rule keeps its pands.
- The looks were read from the contact sheets above. The windows reuse existing goods cells, so no texture page is
  added.
- Off-switch: `?retailIndie=0` (`RETAIL_INDIE=0`). The tests cover byte-identity: a staged indie row with the flag off
  draws exactly as an unstaged pand. `build-templates` keeps `neutral` and `prior` unchanged for these rows.

### Blind A/B (photo | today | with)

The A/B ran on 23 fronts, 4 per category, on Javastraat, Van Woustraat, Utrechtsestraat, Albert Cuypstraat, Ferdinand
Bolstraat and Jan Pieter Heijestraat. Crops come from house:frames at `?world=live` and are shuffled by seed. A fresh
opus judge saw no key (`retail-categories-20261128/ab-key.json`).

| template | with : today : same or n/a | verdict |
|---|---|---|
| coffeeBar | 3 : 0 : 1 | **accepted** |
| takeaway | 2 : 0 : 2 | **accepted** |
| boutique | 2 : 1 : 1 | **accepted** |
| minimarket | 2 : 1 : 1 | **accepted** |
| eatery | 1 : 2 : 1 | lost, stays off |
| beautySalon | 1 : 2 : 1 | lost, stays off |

The losers' rows stay staged and undrawn (`INDIE_ACCEPTED`). The judge's reasoning: where the photo shows a named
business, the lettered front wins outright (Burgermeester, Veranda, Bozz, Rodja, Koffie Salon). Many real restaurants
and salons, though, are dark glass with no fascia board, and a board plus a lit room that the photo lacks reads worse
than the plain pui. A no-board variant of eatery and beautySalon could re-run the same sheets
(`scripts/retail-ground/category-ab.ts`).

Sample sheets: [04 eatery win](retail-categories-20261128/ab-front-04.jpg), [01 eatery loss](retail-categories-20261128/ab-front-01.jpg),
[10 takeaway](retail-categories-20261128/ab-front-10.jpg), [12 takeaway](retail-categories-20261128/ab-front-12.jpg), [14 salon](retail-categories-20261128/ab-front-14.jpg),
[17](retail-categories-20261128/ab-front-17.jpg), [18](retail-categories-20261128/ab-front-18.jpg), [19 coffee](retail-categories-20261128/ab-front-19.jpg), [21 minimarket loss](retail-categories-20261128/ab-front-21.jpg).

The judge also flagged a defect on the *today* side of 5 sheets: generic fronts hang their hashed blade sign
(`signature`) across the first-floor window (02, 04, 12, 17, 18). An accepted template deletes it. It is still there on
every front that stays generic.

### Census after (22 streets: the brief's 15 plus Weteringschans, Beethovenstraat, Vijzelstraat, Amstelveenseweg, Raadhuisstraat, Rozengracht, Spaarndammerstraat)

| | today (`RETAIL_INDIE=0`) | with |
|---|---|---|
| dressed | 461 | **768** |
| generic | 1126 | 819 |
| (a) uncovered category | 783 | 253 |
| (a') template held (incl. eatery and salon rows) | 37 | 264 |

On the brief's 15 streets, dressed goes from 382 to 654. What is still uncovered, by generic fronts:

| Category | Generic fronts |
|---|---|
| restaurant (eatery held) | 178 |
| beauty and massage (salon held) | 51 |
| jewelry | 20 |
| furniture | 11 |
| seafood | 10 |
| interior_decoration | 9 |
| sports | 8 |
| optician (independent) | 7 |
| laundry and dry cleaning | 11 |

Full table: `artifacts/retail-categories/census-on.md`.

### Street frames, before | after (blind: after wins 8 of 8)

The before frames use `?world=live&retailIndie=0&retailNotes=0` and the after frames use `?world=live`, at the same
house:frames pose. A fresh opus judge saw shuffled sheets (`retail-categories-20261128/street-blind-key.json`). The after side won all 8:
4 at confidence 2 and 4 at confidence 1.

- Kinkerstraat: [Pior row](retail-categories-20261128/street-kinkerstraat-pior.jpg), [Le Paname row](retail-categories-20261128/street-kinkerstraat-lepaname.jpg),
  [104 Indianaweg](retail-categories-20261128/street-kinkerstraat-104.jpg)
- Ferdinand Bolstraat: [Drippy's row](retail-categories-20261128/street-ferdinandbol-drippys.jpg), [Concept404 row](retail-categories-20261128/street-ferdinandbol-concept404.jpg)

Defects the judge saw on both sides (pre-existing, not from this lane):
- truncated or garbled names (`JOE & THE JU CE`, `KARA F R N`, `WAYLLUYY`);
- floating OSM name labels in windows;
- one fascia stretched over two units (APOTHEEK);
- dark brand fascias drawn white (Holland & Barrett: the chain table says #ffffff, but the photo's board is dark).

## Player notes (David, build eb7e2b0)

| note | where | cause | fix | frames |
|---|---|---|---|---|
| e285e8bf "is this corner part of H&B as well?" | Holland & Barrett, Ferdinand Bolstraat 85, pand 0363100012236698 | The template front draws on one wall. The pand's other shop cells kept the hashed sign colour (purple band, purple door), so the corner read as a second shop. | `retailNotes.ts frontBoardHex`: the other cells take the front's board colour (chain fascia, else unlogoed paint, else template board). `?retailNotes=0`. Regression `retailNotes.test.ts` on that pand. Blind: after wins 2 of 2. | [side](retail-categories-20261128/note-e285e8bf-hb-side.jpg), [front](retail-categories-20261128/note-e285e8bf-hb-front.jpg) |
| b4d67d55 "drawn more like a house than a shop" | Kiosk Rembrandt Van Gogh, Paulus Potterstraat, pand 0363100012151388 | At current main it draws as the installed landmark `kiosk-museumplein` (flat poster panels, no door). The template row (coffeeBar "KIOSK") does not apply under a landmark. | No retail fix. Landmark lane: the poster panels read flat; the photo has lit posters in dark frames. | [frame](retail-categories-20261128/note-n1-kiosk-rembrandt.jpg) |
| db44c078 "definitely should not be drawn like a house" | Museumplein pavilion by the Zigeunermonument. The closest match is Cobra Café, pand 0363100012077925 (4.99 m, shopBar, brownBar COBRA, `nearest`). | The front goes on one wall. The other walls of this one-storey pavilion draw the c19 house cells: sash windows and a fanlit door. The real pavilion is glass under a winged roof. | Not fixed. A one-storey shop pavilion needs a pavilion or glazed treatment on every wall, which is facade or kit work outside this lane. The pinned pand is above. | [frame](retail-categories-20261128/note-n2-cobra.jpg) |
| 78e22104 "why is the name obscured?" | Souvenir kiosk, Paulus Potterstraat, pand 0363100012149861 (3.12 m, souvenir template) | Reproduced: a pale band inside the red board covers the top half of SOUVENIRS. Node mesh geometry is clean: board 2.48–3.08 m, letters 2.50–3.06 m, no lip (`flatRoof.lip` false), nothing pale in front. The museum shop's identical front (5.18 m) draws cleanly. So it is render-side (a shell, LOD or texture layer), not the front builder. | Not fixed. A roof-lip cap was tried and reverted because the lip is absent. Needs an engine look at the world=live shell or texture for a sub-3.2 m pand. | [frame](retail-categories-20261128/note-n3-souvenir-kiosk.jpg) |
| 4b4080d5 "why is there a shutter in the door?" | Nieuwe Herengracht row, the 4 m one-storey 1866 building (card). Probably pand 0363100012171687 (4.57 m, logies 10 m², no shop cell). | No shop cell or template, so this is not the retail path. The house door cell draws a dark leaf with bars. | Not fixed (house or door lane). The pose list needs a quay-side pose: the frame taken was from the bridge. | n/a |
| 91f17bb1 "texture fighting in barber shop window" | Ferdinand Bolstraat, Waylluyy barber, pand 0363100012153210 | Not reproduced at street level: the window draws clean in the first-person frame. The note is an aerial shot. Likely depth fighting between coplanar window layers (goods, room back, reflection) at aerial distance. | Not fixed (engine depth or LOD). | [frame](retail-categories-20261128/note-n7-waylluyy.jpg) |
| 586ae05c "mirrors acting weird?" | Same corner (H&B / Wakuli, aerial) | The pink panes with dots are H&B's chemist goods cell (pink product shelves) seen from the air, together with the same layer fighting as 91f17bb1. | Not fixed. Same as above. | — |
| 2b3e9933 "is this really a bare wall?" | Stadhouderskade by the Museumbrug. Candidates: OSM-only souvenir kiosk w431070791, or BAG 0363100012187967 (industriefunctie 13 m²). | Not reproduced: needs a canal-side pose. | Not fixed. | — |

## What is left

- eatery and beautySalon: a no-board variant (dark glass, name on the glass) and a re-run of the A/B. That covers 178 +
  51 fronts.
- Next categories by count: jewellery (20), furniture or interior (20), seafood (10), sports (8), laundry and dry
  cleaning (11), optician (7). David's art galleries, record stores and bakeware shops are 3 or fewer each on these
  streets.
- The generic front's blade sign over the first-floor window. Chain fascia colours that are wrong (H&B is dark in the
  photo).
- FSQ: needs David's decision on the Hugging Face terms.
- Notes db44c078, 78e22104, 4b4080d5, 91f17bb1, 586ae05c and 2b3e9933, as in the table.
- The integrator must recompile the world (`world:compile --no-policy --shell`), because `shop-templates.json` is a
  world-compiler input. The baked cells still draw the old fronts until then.

