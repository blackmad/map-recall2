# Shop staleness rank, top 200 (2026-12-17)

How to detect a closed shop in advance (David, note 2d5109da): every drawn shop row gets one rank from signals the
repo already has, so the likeliest out-of-date fronts are reviewed first. Rule: `src/canalRecall/shopStaleRank.ts`
(row score from `retailStaleness.ts` scoreStaleness, plus the BAG-unit fusion of `unitTenants.ts`, a successor, the
default tier and the OSM record's age). Script: `node --import tsx scripts/retail-ground/stale-rank.ts`.

Sources: staleness.json of 2026-12-12 (OSM Overpass 2026-11-14, FSQ OS Places 2026-11-17, Overture 2026-10-21, horeca register
2026-11-28, panorama sign reads), unit-tenants.json of 2026-12-11. Ranked rows: 725 (rows not listed by staleness.ts scored ok).

## Reported notes

| note | pand | name | rank position | rank | signals |
|---|---|---|---|---|---|
| 2d5109da | 12156758 | Flowers & Powers | 162 | 6 | superseded+3 2026-10-12, successor+1, sureTier+1, recentRival+1 |
| 9d0e94b4 | 12156077 | IJscuypje | 10 | 12 | readOther+3 2025-07-03, superseded+3 2025-10-29, moved+2 2026-07-13, unitOther+2, successor+1, sureTier+1 |
| ed8e0628 | 12237236 | Bilder & de Clercq | 7 | 13 | fsqClosed+3 2015-11-02, superseded+3 2026-07-07, noSource+1, osmOld+1 2018-02-27, successor+1, sureTier+1, age+2.0, recentRival+1 |
| 596f6b58 | 12168623 |  | not listed (ok) | - |  |

## Top 200

| # | rank | name | template | address | verdict | successor | signals |
|---|---|---|---|---|---|---|---|
| 1 | 13.86 | Sloppy Joe | coffeeBar | Stadionplein 13 | stale | Scarpetta BV/Butta la Pasta (horeca 2025-11-01) | fsqClosed+3 2025-07-05, overtureClosed+2, superseded+3 2025-11-01, noSource+1, osmOld+1 2019-03-28, successor+1, sureTier+1, age+1.9 |
| 2 | 13.79 | Cowboys to Catwalk | boutique | Oude Spiegelstraat 8-H | stale | Acne Studios (fsq 2026-07-15) | superseded+3 2026-07-15, noSource+1, osmOld+1 2019-05-21, duplicate+2, unitOther+2, successor+1, sureTier+1, age+1.8, recentRival+1 |
| 3 | 13.79 | Libertine Comptoir de Cuisine | eatery | Berenstraat 20-H | stale | Maijard Smashburgers (horeca 2024-03-01) | fsqClosed+3 2025-08-02, superseded+3 2024-03-01, noSource+1, osmOld+1 2019-05-22, unitOther+2, successor+1, sureTier+1, age+1.8 |
| 4 | 13.53 | Wind | boutique | Rosmarijnsteeg 10 | stale | Nunc (fsq 2026-10-04) | fsqClosed+3 2025-10-17, superseded+3 2026-10-04, noSource+1, osmOld+1 2019-11-23, unitOther+2, successor+1, age+1.5, recentRival+1 |
| 5 | 13 | Funny People | brownBar | Nieuwebrugsteeg 24 | stale | Omelegg Centrum (horeca 2026-06-01) | fsqClosed+3 2020-11-01, superseded+3 2026-11-13, noSource+1, osmOld+1 2016-05-05, successor+1, sureTier+1, age+2.0, recentRival+1 |
| 6 | 13 | Toastable | takeaway | Korte Kolksteeg 5-H | stale | Mayada Yassin Burgerhouse (horeca 2024-01-01) | fsqClosed+3 2016-05-25, superseded+3 2026-09-24, noSource+1, osmOld+1 2015-08-03, successor+1, sureTier+1, age+2.0, recentRival+1 |
| 7 | 13 | Bilder & de Clercq (ed8e0628) | minimarket | De Clercqstraat 44 | stale | Fest Amsterdam West (fsq 2026-07-07) | fsqClosed+3 2015-11-02, superseded+3 2026-07-07, noSource+1, osmOld+1 2018-02-27, successor+1, sureTier+1, age+2.0, recentRival+1 |
| 8 | 12.9 | Dam Good Coffee | coffeeBar | Dam 10 | stale | NAKED Espresso Dam (horeca 2024-10-01) | fsqClosed+3 2019-03-24, superseded+3 2026-11-09, superseded+1, noSource+1, osmOld+1 2021-02-24, successor+1, sureTier+1, age+0.9, recentRival+1 |
| 9 | 12.25 | La Favola | eatery | Amstelveenseweg 143 | stale | Maru Japanse Kitchen & Bar (horeca 2024-06-01) | fsqClosed+3 2018-07-11, superseded+3 2026-10-17, noSource+1, osmOld+1 2020-06-15, successor+1, sureTier+1, age+1.3, recentRival+1 |
| 10 | 12 | IJscuypje (9d0e94b4) | gelato | De Clercqstraat 30-H | stale | Coffeeshop Cheech & Chong's (read 2025-07-03) | readOther+3 2025-07-03, superseded+3 2025-10-29, moved+2 2026-07-13, unitOther+2, successor+1, sureTier+1 |
| 11 | 12 | Geheim van de Smidt | brownBar | Zeedijk 21 | stale |  | fsqClosed+3 2025-07-25, overtureClosed+2, superseded+3 2025-10-01, noSource+1, osmOld+1 2018-04-05, age+2.0 |
| 12 | 11.98 | Terpentijn | eatery | Rokin 103 | stale | Café CHA CHA (fsq 2026-09-27) | fsqClosed+3 2025-07-23, superseded+3 2026-09-27, noSource+1, osmOld+1 2020-12-31, successor+1, sureTier+1, age+1.0, recentRival+1 |
| 13 | 11.5 | CrepeBar | takeaway | Martelaarsgracht 11-H | stale | Caffè Vergnano 1882 (fsq 2026-11-12) | fsqClosed+3 2025-07-23, superseded+3 2026-11-12, osmOld+1 2019-12-19, successor+1, sureTier+1, age+1.5, recentRival+1 |
| 14 | 11.24 | Buffet van Odette | coffeeBar | Herengracht 309 | stale | ABC Clubsandwich (horeca 2026-01-01) | superseded+3 2026-10-26, noSource+1, osmOld+1 2020-06-22, unitOther+2, successor+1, sureTier+1, age+1.2, recentRival+1 |
| 15 | 11 | Pure Maroc | drugstore | Nieuwe Nieuwstraat 26 | stale | CBD Madness (fsq 2026-09-09) | superseded+3 2026-09-09, noSource+1, osmOld+1 2018-07-10, unitOther+2, successor+1, age+2.0, recentRival+1 |
| 16 | 11 | Cafe Bloemenmarkt | brownBar | Geelvinckssteeg 4-H | stale | Ramen Bar Amsterdam (horeca 2026-07-01) | fsqClosed+3 2025-10-04, superseded+3 2026-07-01, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 17 | 11 | The Red Wine District | eatery | Sint Jacobsstraat 8 | stale | Gio Cucina Italiana (horeca 2026-02-01) | superseded+3 2026-02-01, noSource+1, osmOld+1 2018-07-10, unitOther+2, successor+1, sureTier+1, age+2.0 |
| 18 | 11 | Anna | eatery | Warmoesstraat 111-H | stale | Lolo (horeca 2024-03-01) | fsqClosed+3 2018-11-05, superseded+3 2024-03-01, osmOld+1 2018-01-04, successor+1, sureTier+1, age+2.0 |
| 19 | 10.79 | Los Pilones | eatery | Geldersekade 111-H | stale |  | fsqClosed+3 2023-04-22, superseded+3 2024-02-01, osmOld+1 2019-05-16, duplicate+2, age+1.8 |
| 20 | 10.54 | De Blauwe Reiger | brownBar | Amstelveenseweg 159 | stale | Café Lomans (overture) | fsqClosed+3 2025-08-10, superseded+3 2022-02-01, noSource+1, osmOld+1 2021-11-21, successor+1, sureTier+1, age+0.5 |
| 21 | 10 | Vinnies | coffeeBar | Haarlemmerstraat 46 HS | stale | Mr Mokum (fsq 2026-11-08) | fsqClosed+3 2023-04-22, superseded+3 2026-11-08, noSource+1, successor+1, sureTier+1, recentRival+1 |
| 22 | 10 | Jasmine | eatery | Zeedijk 119 | stale | Hoi Tin Café (horeca 2025-04-01) | fsqClosed+3 2020-11-02, superseded+3 2026-10-30, noSource+1, successor+1, sureTier+1, recentRival+1 |
| 23 | 10 | Cereal & Chill | coffeeBar | Dusartstraat 22-H | stale | Liev Coffee & Pastry (fsq 2026-10-15) | fsqClosed+3 2021-03-03, superseded+3 2026-10-15, noSource+1, successor+1, sureTier+1, recentRival+1 |
| 24 | 10 | Da Giorgio | eatery | Warmoesstraat 38 | stale | MamaPancake (overture) | overtureClosed+2, superseded+3 2026-10-03, noSource+1, unitOther+2, successor+1, recentRival+1 |
| 25 | 10 | Assaggio | coffeeBar | Langebrugsteeg 11 | stale | Sandwichshop Amsterdam (fsq 2026-09-17) | fsqClosed+3 2025-07-23, superseded+3 2026-09-17, noSource+1, successor+1, sureTier+1, recentRival+1 |
| 26 | 10 | The Totalitarian Art Gallery | homeShop | Singel 87 | stale | L'Atelier de T&S (fsq 2025-09-20) | fsqClosed+3 2025-10-09, superseded+3 2025-09-20, osmOld+1 2015-08-13, successor+1, age+2.0 |
| 27 | 9.79 | Fjall Raven | boutique | Oude Spiegelstraat 10 | stale | PS Atelier (fsq 2025-02-21) | superseded+3 2025-02-21, noSource+1, osmOld+1 2019-05-21, unitOther+2, successor+1, age+1.8 |
| 28 | 9.53 | Zuza's Deli | deli | Buitenveldertselaan 158G | stale | YALA EAT (horeca 2025-10-01) | superseded+3 2025-10-01, noSource+1, osmOld+1 2021-11-28, unitOther+2, successor+1, sureTier+1, age+0.5 |
| 29 | 9.25 | Vida | brownBar | Valeriusstraat 128b | stale |  | fsqClosed+3 2025-07-27, superseded+3 2025-03-26, noSource+1, osmOld+1 2020-06-15, age+1.3 |
| 30 | 9 | The Irish Pub | brownBar | Nieuwendijk 29-H | stale | Blarney Stone (fsq 2026-11-14) | superseded+3 2026-11-14, noSource+1, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 31 | 9 | JD Sports | clothes | Nieuwendijk 196 | stale | Zara (read) | readOther+3, superseded+3 2026-11-09, successor+1, sureTier+1, recentRival+1 |
| 32 | 9 | Fiets en Meer | bike | Middenweg 9-H | stale | Pipoos (fsq 2026-10-31) | superseded+3 2026-10-31, duplicate+2, unitOther+2, successor+1, recentRival+1 |
| 33 | 9 | Rancho Argentina | eatery | Reguliersbreestraat 37 | stale | L'antica Da Michele (horeca 2024-09-01) | fsqClosed+3 2025-01-23, superseded+3 2026-10-26, successor+1, sureTier+1, recentRival+1 |
| 34 | 9 | Tribal Art | gallery | Weteringstraat 45-H | stale | Edited Beauty (fsq 2026-10-07) | superseded+3 2026-10-07, noSource+1, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 35 | 9 | Regalo Gallery | furnishing | Reestraat 26-H | stale | Suspicious Antwerp (fsq 2026-10-05) | overtureClosed+2, superseded+3 2026-10-05, noSource+1, successor+1, sureTier+1, recentRival+1 |
| 36 | 9 | Espresso Corner | coffeeBar | Nieuwezijds Voorburgwal 353 | stale | Brasserie 3-5-3 (horeca 2026-10-01) | superseded+3 2026-10-01, noSource+1, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 37 | 9 | Hop 020 | eatery | Amstelpark 12 | stale | Catering de Orchidee (horeca 2026-10-01) | superseded+3 2026-10-01, noSource+1, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 38 | 9 | Dam | bakery | Nieuwezijds Voorburgwal 157 | stale | Warme Bakker Nico Brakenhoff (fsq 2026-09-23) | superseded+3 2026-09-23, noSource+1, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 39 | 9 | Bar François | brownBar | Douwes Dekkerstraat 22-H | stale | Parakeet (fsq 2026-09-09) | superseded+3 2026-09-09, noSource+1, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 40 | 9 | Jojo Sweet | takeaway | Haarlemmerstraat 20 | stale | Crêperie Le Berger (fsq 2026-09-09) | superseded+3 2026-09-09, noSource+1, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 41 | 9 | The English Hatter | boutique | Nieuwe Hoogstraat 15A | stale | De Hoed van Tijn (fsq 2026-09-09) | superseded+3 2026-09-09, noSource+1, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 42 | 9 | Design Gietvloer | furnishing | Rijnstraat 200 | stale | barbershop lixus (fsq 2026-08-04) | superseded+3 2026-08-04, noSource+1, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 43 | 9 | Super market Afoulki | greengrocer | Jan Pieter Heijestraat 80 | stale | Aziz market (fsq 2026-07-09) | superseded+3 2026-07-09, noSource+1, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 44 | 9 | De Nieuwe Pilserij | brownBar |  | stale |  | fsqClosed+3 2025-10-16, overtureClosed+2, noSource+1, osmOld+1 2018-07-10, age+2.0 |
| 45 | 9 | Klein Breda | eatery | Utrechtsestraat 6 | stale |  | fsqClosed+3 2025-10-08, superseded+3 2025-06-01, noSource+1, unitOther+2 |
| 46 | 9 | INDOGO | takeaway |  | stale | INDOGO (read) | readOther+3, fsqClosed+3 2025-08-13, noSource+1, successor+1, sureTier+1 |
| 47 | 9 | 't Heertje | eatery | Herengracht 22 | stale | Café Restaurant Amice (horeca 2024-11-25) | overtureClosed+2, superseded+3 2024-11-25, superseded+1, noSource+1, successor+1, sureTier+1 |
| 48 | 9 | Palante | eatery | Fred. Roeskestraat 97A | stale | Fred (horeca 2022-08-01) | superseded+3 2022-08-01, noSource+1, osmOld+1 2018-06-01, successor+1, sureTier+1, age+2.0 |
| 49 | 8.85 | Delight Yoga | fitness |  | stale |  | fsqClosed+3 2024-02-23, overtureClosed+2, noSource+1, osmOld+1 2019-04-03, age+1.9 |
| 50 | 8.79 | Los Pilones | eatery | Geldersekade 111-H | stale |  | fsqClosed+3 2023-04-22, superseded+3 2024-02-01, osmOld+1 2019-05-16, age+1.8 |
| 51 | 8.26 | Bread and Salt | takeaway | Plantage Kerklaan 49A | stale | Snackbar Sabrine (horeca 2023-08-01) | superseded+3 2025-08-23, noSource+1, osmOld+1 2020-06-13, successor+1, sureTier+1, age+1.3 |
| 52 | 8 | Bar Bitterbal | brownBar | Utrechtsestraat 18 | stale | Pita Queen (horeca 2024-02-01) | overtureClosed+2, superseded+3 2026-11-13, successor+1, sureTier+1, recentRival+1 |
| 53 | 8 | We Are Labels | boutique | Utrechtsestraat 36 | stale | Hans Tweedehands, preloved high(er) fashion (fsq 2026-11-13) | overtureClosed+2, superseded+3 2026-11-13, successor+1, sureTier+1, recentRival+1 |
| 54 | 8 | MaozFalafel | takeaway | Albert Cuypstraat 67-H | stale | Maoz Vegetarian (fsq 2026-11-10) | superseded+3 2026-11-10, noSource+1, unitOther+2, successor+1, recentRival+1 |
| 55 | 8 | Riders Hub | deli | Beethovenstraat 54-H | stale | Rituals (fsq 2026-11-04) | superseded+3 2026-11-04, noSource+1, unitOther+2, successor+1, recentRival+1 |
| 56 | 8 | Het Bestekje | eatery | Scheldestraat 87 | stale | Hany's grill (horeca 2026-11-01) | overtureClosed+2, superseded+3 2026-11-01, successor+1, sureTier+1, recentRival+1 |
| 57 | 8 | Van Nie | famGoods | Keizersgracht 600 | stale | Carmen (fsq 2026-10-24) | superseded+3 2026-10-24, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 58 | 8 | Amigo | eatery | Rozengracht 5 | stale | Uno Mas - Argentinian Grill (fsq 2026-10-24) | superseded+3 2026-10-24, duplicate+2, successor+1, sureTier+1, recentRival+1 |
| 59 | 8 | The Amazon | boutique | Kalverstraat 182 | stale | Vintage Fabrik (fsq 2026-10-22) | superseded+3 2026-10-22, noSource+1, unitOther+2, successor+1, recentRival+1 |
| 60 | 8 | Es | jeweller | Utrechtsestraat 31-H | stale | Sushi Oodo (fsq 2026-10-20) | superseded+3 2026-10-20, noSource+1, unitOther+2, successor+1, recentRival+1 |
| 61 | 8 | Brug34 | brownBar | Utrechtsestraat 19 | stale | Nate (fsq 2026-10-17) | superseded+3 2026-10-17, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 62 | 8 | Firma Stroop Stroopwafels | waffle | Leidsestraat 102 | stale | Hans Egstorf (fsq 2026-10-17) | superseded+3 2026-10-17, noSource+1, unitOther+2, successor+1, recentRival+1 |
| 63 | 8 | The Mexican | eatery | Damstraat 10 | stale | new york deli (horeca 2026-02-01) | superseded+3 2026-10-17, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 64 | 8 | Rains | boutique | Nieuwe Hoogstraat 16 | stale | Titus Books & Images (fsq 2026-10-15) | superseded+3 2026-10-15, noSource+1, unitOther+2, successor+1, recentRival+1 |
| 65 | 8 | Artem Bodywear | boutique | Reguliersdwarsstraat 39-H | stale | House Of Riegillio (fsq 2026-10-10) | overtureClosed+2, superseded+3 2026-10-10, successor+1, sureTier+1, recentRival+1 |
| 66 | 8 | Babycakes | hairdresser | Utrechtsestraat 98A | stale | Maroon’s Desserts (fsq 2026-10-10) | superseded+3 2026-10-10, noSource+1, unitOther+2, successor+1, recentRival+1 |
| 67 | 8 | Cheesy Cakes | coffeeBar | Tweede Egelantiersdwarsstraat 18A | stale | Van Gogo’s (fsq 2026-09-09) | superseded+3 2026-09-09, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 68 | 8 | Avalon Plants | florist | Haarlemmerdijk 26 | stale | VkusVill (fsq 2026-09-05) | superseded+3 2026-09-05, noSource+1, unitOther+2, successor+1, recentRival+1 |
| 69 | 8 | Eyelove Brillen | drugstore | Scheldestraat 28 | stale | Drogisterij Margriet (fsq 2026-09-03) | superseded+3 2026-09-03, noSource+1, unitOther+2, successor+1, recentRival+1 |
| 70 | 8 | Café de Paris | eatery | Rokin 83 | stale | The Siren (horeca 2026-09-01) | superseded+3 2026-09-01, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 71 | 8 | Kunstkerk | gallery |  | stale |  | fsqClosed+3 2026-08-20, noSource+1, osmOld+1 2010-03-14, age+2.0, recentRival+1 |
| 72 | 8 | Steakhouse | eatery | Westermarkt 23 | stale | Mendoza (fsq 2026-07-31) | superseded+3 2026-07-31, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 73 | 8 | Witbaard Feestartikelen | famGoods | Rozengracht 63 | stale | PTA Multistore (fsq 2026-07-22) | superseded+3 2026-07-22, unitOther+2, successor+1, sureTier+1, recentRival+1 |
| 74 | 8 | KiloStore | boutique | Jodenbreestraat 158 | stale | Kilo Shop (fsq 2026-06-29) | superseded+3 2026-06-29, noSource+1, duplicate+2, successor+1, recentRival+1 |
| 75 | 8 | Wine & Liquor | wineShop | Westermarkt 1-H | stale | Happy Hours (fsq 2026-06-26) | superseded+3 2026-06-26, noSource+1, unitOther+2, successor+1, recentRival+1 |
| 76 | 8 | La Ruelle | eatery | Slijkstraat 53 | stale | Barista Cafe Weesp (horeca 2026-06-10) | overtureClosed+2, superseded+3 2026-06-10, noSource+1, successor+1, sureTier+1 |
| 77 | 8 | Studenten Pizzeria | takeaway | Karperweg 3-hs | stale | La Gondelina (fsq 2026-05-11) | superseded+3 2026-05-11, noSource+1, unitOther+2, successor+1, sureTier+1 |
| 78 | 8 | Picchino | eatery | Korte Leidsedwarsstraat 123-H | stale | Illusion Fusion (fsq 2026-05-11) | superseded+3 2026-05-11, noSource+1, unitOther+2, successor+1, sureTier+1 |
| 79 | 8 | Wapen van Londen | brownBar | Amstel 14 | stale | Portugalia Café (horeca 2025-08-01) | fsqClosed+3 2026-05-10, superseded+3 2025-08-01, successor+1, sureTier+1 |
| 80 | 8 | The Boots | boutique | Nieuwendijk 172 | stale | Sneaker Lounge (overture) | superseded+3 2026-03-04, osmOld+1 2015-01-22, successor+1, sureTier+1, age+2.0 |
| 81 | 8 | Levent Börek | coffeeBar | Buikslotermeerplein 255 | stale | Harrisons Cafe & Patisserie (fsq 2025-12-20) | superseded+3 2025-12-20, noSource+1, unitOther+2, successor+1, sureTier+1 |
| 82 | 8 | Sebonsa Bodega | eatery | Hoofdweg 141-H | stale | Bella Italia (fsq 2025-12-18) | superseded+3 2025-12-18, noSource+1, unitOther+2, successor+1, sureTier+1 |
| 83 | 8 | Eetcafé de Hut | eatery | Olympiaplein 132 | stale | Bar Hendrik (fsq 2025-05-21) | fsqClosed+3 2021-08-10, superseded+3 2025-05-21, noSource+1, successor+1 |
| 84 | 8 | Sushi Kings | eatery | Cornelis Krusemanstraat 55 | stale | Esthétique cafe (horeca 2025-01-24) | licenceValid-2 2022-11-01, fsqClosed+3 2025-01-23, overtureClosed+2, superseded+3 2025-01-24, successor+1, sureTier+1 |
| 85 | 8 | Silk Road Kebab House | doner | IJburglaan 500 | stale | Silkroad Uyghur Restaurant (horeca 2024-01-01) | superseded+3 2024-01-01, noSource+1, unitOther+2, successor+1, sureTier+1 |
| 86 | 8 | Chicanos / Tex Mex | eatery |  | stale |  | fsqClosed+3 2020-01-05, osmOld+1 2014-05-14, duplicate+2, age+2.0 |
| 87 | 8 | Tattoo & Art | tattoo | Gravenstraat 7 | stale | Adam.A’dam Tattoo(Bulgarian Ink) (overture) | superseded+1, noSource+1, osmOld+1 2018-07-10, unitOther+2, successor+1, age+2.0 |
| 88 | 7.86 | Juridisch Centrum | famServices | Nieuwezijds Voorburgwal 152 | stale | Hairlounge Amsterdam (fsq 2026-03-13) | superseded+3 2026-03-13, noSource+1, osmOld+1 2019-03-28, successor+1, age+1.9 |
| 89 | 7.8 | Belfort | hotel | Surinameplein 53 | stale | Man Tang Hong BV Grandcafé Tromer (horeca 2023-02-01) | superseded+3 2023-02-01, osmOld+1 2019-05-15, successor+1, sureTier+1, age+1.8 |
| 90 | 7.79 | Love Stories | boutique | Herengracht 298-H | stale |  | superseded+3 2025-02-24, osmOld+1 2019-05-21, duplicate+2, age+1.8 |
| 91 | 7.53 | Tasteful | eatery | Oude Hoogstraat 9 | stale | Ristorante Italiano (overture) | superseded+3 2026-09-29, osmOld+1 2019-11-26, successor+1, age+1.5, recentRival+1 |
| 92 | 7.26 | Woodstone&Fire | eatery | Prins Hendrikkade 83 | stale | Pizzeria Steakhouse Bellino (fsq 2026-04-03) | superseded+3 2026-04-03, noSource+1, osmOld+1 2020-06-09, successor+1, age+1.3 |
| 93 | 7 | Chipsy King | doner | Oude Hoogstraat 21-H | stale | Fabel Friet (fsq 2026-11-15) | superseded+3 2026-11-15, noSource+1, successor+1, sureTier+1, recentRival+1 |
| 94 | 7 | Damstraat Rentabike | bike | Damstraat 20 | stale | René's Croissanterie (fsq 2026-11-13) | superseded+3 2026-11-13, noSource+1, successor+1, sureTier+1, recentRival+1 |
| 95 | 7 | IN TEGENDEEL | coffeeBar | Prinsengracht 42-H | stale | Eventjes (fsq 2026-11-10) | superseded+3 2026-11-10, unitOther+2, successor+1, recentRival+1 |
| 96 | 7 | Wild Sage | eatery | Ceintuurbaan 228-H | stale | Side Quest (fsq 2026-11-08) | overtureClosed+2, superseded+3 2026-11-08, successor+1, recentRival+1 |
| 97 | 7 | Lunch & Dinner | eatery | Nieuwezijds Voorburgwal 119 | stale | Corner House Amsterdam (overture) | superseded+3 2026-11-06, noSource+1, successor+1, sureTier+1, recentRival+1 |
| 98 | 7 | De Pindakaaswinkel | famGoods | Kalverstraat 210 | stale | Sissy-Boy (fsq 2026-10-30) | superseded+3 2026-10-30, unitOther+2, successor+1, recentRival+1 |
| 99 | 7 | Just Waldo | boutique | Gerard Doustraat 87 | stale | The Girl Can't Help It (fsq 2026-10-03) | superseded+3 2026-10-03, unitOther+2, successor+1, recentRival+1 |
| 100 | 7 | Jamin | nuts | Leidsestraat 53 | stale | L'art Du Fruit Patisserie (fsq 2026-09-06) | superseded+3 2026-09-06, unitOther+2, successor+1, recentRival+1 |
| 101 | 7 | 323 Trading | famServices | Nieuwezijds Voorburgwal 120 | stale | Big shots (overture) | superseded+3 2026-08-18, noSource+1, successor+1, sureTier+1, recentRival+1 |
| 102 | 7 | ClubNL | cocktailBar |  | stale |  | fsqClosed+3 2026-08-08, osmOld+1 2018-07-10, age+2.0, recentRival+1 |
| 103 | 7 | Axum | eatery | Blasiusstraat 62 | stale | Taytu (fsq 2026-07-12) | superseded+3 2026-07-12, noSource+1, successor+1, sureTier+1, recentRival+1 |
| 104 | 7 | Ron Gastrobar Paris | coffeeBar | Kleine-Gartmanplantsoen 11-H | stale | Leidse Restaurant & Bar (fsq 2026-07-12) | superseded+3 2026-07-12, noSource+1, successor+1, sureTier+1, recentRival+1 |
| 105 | 7 | Passata | eatery | Nieuwstad 22 | stale | Mevrou & Co (overture) | superseded+3 2026-06-01, osmOld+1 2017-09-21, successor+1, age+2.0 |
| 106 | 7 | Saul's | takeaway | Warmoesstraat 70 | stale |  | fsqClosed+3 2026-05-10, noSource+1, osmOld+1 2017-05-20, age+2.0 |
| 107 | 7 | Daily Sushi | takeaway | Zeedijk 69A | stale |  | fsqClosed+3 2026-05-10, noSource+1, osmOld+1 2018-04-05, age+2.0 |
| 108 | 7 | Dik & Cunningham | eatery | Kerkstraat 377 | stale | Restaurant DenC (fsq 2026-04-23) | superseded+3 2026-04-23, unitOther+2, successor+1, sureTier+1 |
| 109 | 7 | Chasin' | boutique | Nieuwendijk 179 | stale |  | fsqClosed+3 2026-03-17, noSource+1, osmOld+1 2017-05-05, age+2.0 |
| 110 | 7 | CoffeeRoastery DaCosta | coffeeBar | De Clercqstraat 27-H | stale | Dorus Amsterdam (overture) | superseded+3 2025-11-24, duplicate+2, successor+1, sureTier+1 |
| 111 | 7 | Grey Tree Bakery | bakery |  | stale |  | fsqClosed+3 2025-10-16, noSource+1, osmOld+1 2018-04-05, age+2.0 |
| 112 | 7 | Hangover Information Centre | famGoods | Sint Annendwarsstraat 3A | stale |  | fsqClosed+3 2025-10-14, noSource+1, osmOld+1 2017-05-20, age+2.0 |
| 113 | 7 | Mono | boutique | Haarlemmerstraat 16 | stale |  | fsqClosed+3 2025-09-24, noSource+1, osmOld+1 2014-03-16, age+2.0 |
| 114 | 7 | Isken | bakery | Latherusstraat 76 | stale |  | fsqClosed+3 2025-08-13, noSource+1, osmOld+1 2014-01-04, age+2.0 |
| 115 | 7 | Dal Migliore | eatery | Gravenstraat 11 | stale |  | fsqClosed+3 2025-08-11, noSource+1, osmOld+1 2018-07-10, age+2.0 |
| 116 | 7 | Mr. Crumbs | coffeeBar |  | stale |  | fsqClosed+3 2025-08-07, noSource+1, osmOld+1 2017-05-20, age+2.0 |
| 117 | 7 | La Casa | eatery |  | stale |  | fsqClosed+3 2025-07-31, noSource+1, osmOld+1 2018-07-10, age+2.0 |
| 118 | 7 | Steiger 4 | eatery | Christoffel Plantijngracht 4 | stale | Boothuis (overture) | superseded+3 2025-07-15, noSource+1, unitOther+2, successor+1 |
| 119 | 7 | Sugar & Spice | coffeeBar |  | stale |  | fsqClosed+3 2023-04-22, noSource+1, osmOld+1 2018-04-05, age+2.0 |
| 120 | 7 | Ton Ton Club | electronics | Sint Annendwarsstraat 6 | stale |  | fsqClosed+3 2021-11-07, noSource+1, osmOld+1 2017-05-20, age+2.0 |
| 121 | 7 | Via | takeaway |  | stale |  | fsqClosed+3 2019-05-25, noSource+1, osmOld+1 2017-05-20, age+2.0 |
| 122 | 7 | Dum Dum Palace | eatery | Zeedijk 37 | stale |  | fsqClosed+3 2018-07-28, noSource+1, osmOld+1 2018-04-05, age+2.0 |
| 123 | 7 | Dignita | famGoods |  | stale |  | fsqClosed+3 2018-04-27, noSource+1, osmOld+1 2017-05-20, age+2.0 |
| 124 | 7 | Rue de sevres | eatery |  | stale |  | fsqClosed+3 2017-05-28, noSource+1, osmOld+1 2016-07-10, age+2.0 |
| 125 | 7 | Ziggo | famGoods | Kabelweg 51 | stale |  | fsqClosed+3 2016-09-12, noSource+1, osmOld+1 2016-05-22, age+2.0 |
| 126 | 7 | Azur Bleu | eatery |  | stale |  | fsqClosed+3 2015-07-27, noSource+1, osmOld+1 2013-05-10, age+2.0 |
| 127 | 7 | Moshi Moshi | eatery |  | stale |  | fsqClosed+3 2009-06-03, noSource+1, osmOld+1 2011-10-30, age+2.0 |
| 128 | 7 | Amstel Hair | hairdresser | Prof. Tulpplein 2 | stale |  | moved+2 2026-10-11, osmOld+1 2018-04-18, duplicate+2, age+2.0 |
| 129 | 6.86 | Estheréa | hotel | Singel 303 | stale | Maria’s Bar (fsq 2026-04-03) | superseded+3 2026-04-03, osmOld+1 2019-03-28, successor+1, age+1.9 |
| 130 | 6.79 | Anna+Nina | furnishing |  | stale |  | fsqClosed+3 2026-08-08, osmOld+1 2019-05-16, age+1.8, recentRival+1 |
| 131 | 6.79 | The Mexican | eatery | Damstraat 36 | stale | The Orient Cocktail Bar (fsq 2026-01-01) | superseded+3 2026-01-01, osmOld+1 2019-05-16, successor+1, age+1.8 |
| 132 | 6.53 | Provelo | bike |  | stale |  | fsqClosed+3 2019-09-20, noSource+1, osmOld+1 2019-11-23, age+1.5 |
| 133 | 6.53 | Omaira Eiland | fishmonger | Osdorper Ban 88 | stale |  | overtureClosed+2, noSource+1, osmOld+1 2021-11-24, duplicate+2, age+0.5 |
| 134 | 6.27 | Avondwinkel Menora | minimarket | Nieuwe Maanstraat 2 | stale |  | moved+2, osmOld+1 2020-06-05, duplicate+2, age+1.3 |
| 135 | 6.25 | Mucho Bello | doner | Nieuwendijk 45 | stale |  | fsqClosed+3 2025-08-04, noSource+1, osmOld+1 2020-06-15, age+1.3 |
| 136 | 6 | Joya | eatery | Spuistraat 3G | stale | Ashoka Amsterdam (fsq 2026-11-16) | superseded+3 2026-11-16, successor+1, sureTier+1, recentRival+1 |
| 137 | 6 | Scotch R'belle | boutique | Wolvenstraat 14-H | stale | GoodNews (fsq 2026-11-16) | superseded+3 2026-11-16, noSource+1, successor+1, recentRival+1 |
| 138 | 6 | De Bakkerswinkel | coffeeBar | Warmoesstraat 133 | stale | Coffee and Cakes (fsq 2026-11-15) | superseded+3 2026-11-15, successor+1, sureTier+1, recentRival+1 |
| 139 | 6 | Floris van Bommel | boutique | Singel 441 | stale | Toastable (fsq 2026-11-14) | superseded+3 2026-11-14, successor+1, sureTier+1, recentRival+1 |
| 140 | 6 | Cafe Nobo | brownBar | Haarlemmerstraat 73 | stale | Café Blazer (overture) | superseded+3 2026-11-14, successor+1, sureTier+1, recentRival+1 |
| 141 | 6 | Cotti Coffee | coffeeBar | Nieuwe Kerkstraat 84 | stale | NŌBO / Bubble tea / noodles / café (fsq 2026-11-13) | superseded+3 2026-11-13, successor+1, sureTier+1, recentRival+1 |
| 142 | 6 | The Avocado Show | eatery | Keizersgracht 449 | stale | Little Bonfire (fsq 2026-11-13) | superseded+3 2026-11-13, successor+1, sureTier+1, recentRival+1 |
| 143 | 6 | BRONS | eatery | Postjesweg 1 | stale | Daalder Atelier (fsq 2026-11-12) | superseded+3 2026-11-12, noSource+1, successor+1, recentRival+1 |
| 144 | 6 | Sumo | eatery | Korte Leidsedwarsstraat 51 | stale | Umaimon (fsq 2026-11-11) | superseded+3 2026-11-11, successor+1, sureTier+1, recentRival+1 |
| 145 | 6 | IJscuypje | gelato | Eerste Van der Helststraat 27 | stale | Moca Choco (fsq 2026-11-13) | superseded+3 2026-11-10, successor+1, sureTier+1, recentRival+1 |
| 146 | 6 | Charlie Charlie Lima | hairdresser | Biesboschstraat 8 | stale | Ron Hair Studio (fsq 2026-11-10) | superseded+3 2026-11-10, successor+1, sureTier+1, recentRival+1 |
| 147 | 6 | Xiang Hunan Kitchen | eatery | Oude Doelenstraat 1 | stale | Golden Chopsticks (fsq 2026-11-10) | superseded+3 2026-11-10, noSource+1, successor+1, recentRival+1 |
| 148 | 6 | Carhartt WIP Store | boutique | Haarlemmerstraat 104-H | stale | Very Special (fsq 2026-11-06) | superseded+3 2026-11-06, successor+1, sureTier+1, recentRival+1 |
| 149 | 6 | Gandhi | eatery | Lange Leidsedwarsstraat 56 | stale | Noori Fusion (All You Can Eat Amsterdam) (fsq 2026-11-05) | superseded+3 2026-11-05, successor+1, sureTier+1, recentRival+1 |
| 150 | 6 | Coffeeshop Smokey | coffeeshop | Rembrandtplein 24 | stale | Café Schiller (overture) | licenceValid-2 2026-05-01, superseded+3 2026-11-04, duplicate+2, successor+1, sureTier+1, recentRival+1 |
| 151 | 6 | Lucy's | coffeeBar | Rokin 8-H | stale | Sophies Amsterdam (overture) | superseded+3 2026-11-03, successor+1, sureTier+1, recentRival+1 |
| 152 | 6 | Getto | eatery | Warmoesstraat 51 | stale | Steakhouse La Maria (overture) | licenceValid-2 2022-08-01, fsqClosed+3 2025-07-23, superseded+3 2026-11-03, successor+1, recentRival+1 |
| 153 | 6 | IJscuypje | gelato | Prinsengracht 292-H | stale | Barts Store (fsq 2026-11-02) | superseded+3 2026-11-02, successor+1, sureTier+1, recentRival+1 |
| 154 | 6 | SOAP | beautySalon | Spuistraat 281 | stale | De Koffie Salon (fsq 2026-10-31) | superseded+3 2026-10-31, successor+1, sureTier+1, recentRival+1 |
| 155 | 6 | Taigu | bakery | Andreas Bonnstraat 36 | stale | Sushi Fanatics (fsq 2026-10-26) | superseded+3 2026-10-26, successor+1, sureTier+1, recentRival+1 |
| 156 | 6 | OCCO | brownBar | Keizersgracht 384 | stale | The Dylan (fsq 2026-10-25) | superseded+3 2026-10-25, successor+1, sureTier+1, recentRival+1 |
| 157 | 6 | Madam Fifi | eatery | Kinkerstraat 41 | stale | Gnoccheria (overture) | superseded+3 2026-10-23, noSource+1, successor+1, recentRival+1 |
| 158 | 6 | Cookies | coffeeshop | Haarlemmerstraat 64 | stale | Green House Coffeeshop (fsq 2026-10-23) | superseded+3 2026-10-23, successor+1, sureTier+1, recentRival+1 |
| 159 | 6 | Café de Oude Werf | brownBar | Oostenburgergracht 3 | stale | Plan No. 3 (fsq 2026-10-17) | superseded+3 2026-10-17, successor+1, sureTier+1, recentRival+1 |
| 160 | 6 | St. Christopher's at The Winston | hotel | Warmoesstraat 129 | stale | Belushi's (fsq 2026-10-17) | overtureOpen-1, superseded+3 2026-10-17, duplicate+2, successor+1, recentRival+1 |
| 161 | 6 | Winston | brownBar | Warmoesstraat 129 | stale | Belushi's (fsq 2026-10-17) | overtureOpen-1, superseded+3 2026-10-17, duplicate+2, successor+1, recentRival+1 |
| 162 | 6 | Flowers & Powers (2d5109da) | florist | De Clercqstraat 24-H | stale | Stacks Deli (overture) | superseded+3 2026-10-12, successor+1, sureTier+1, recentRival+1 |
| 163 | 6 | Social Coffee | coffeeBar | Utrechtsestraat 40-H | stale | Concerto Audio (fsq 2026-10-04) | superseded+3 2026-10-04, successor+1, sureTier+1, recentRival+1 |
| 164 | 6 | La Biss - Kosher Street Food | takeaway | Albert Cuypstraat 278 | stale | Cafe Sillage (horeca 2026-10-01) | superseded+3 2026-10-01, successor+1, sureTier+1, recentRival+1 |
| 165 | 6 | Go Health | fitness | Overtoom 472-H | stale | LannaLou (fsq 2026-09-25) | superseded+3 2026-09-25, successor+1, sureTier+1, recentRival+1 |
| 166 | 6 | Kesar Indian restaurant | eatery | Prinsengracht 126-H | stale | Roem (fsq 2026-09-14) | superseded+3 2026-09-14, successor+1, sureTier+1, recentRival+1 |
| 167 | 6 | De Vrije Academie | gallery | Herengracht 368 | stale | Bar Vasari (overture) | superseded+3 2026-09-13, successor+1, sureTier+1, recentRival+1 |
| 168 | 6 | Brompton Junction | famGoods | Reestraat 22-H | stale | The Beauty House By Pulitzer Amsterdam (fsq 2026-09-09) | superseded+3 2026-09-09, successor+1, sureTier+1, recentRival+1 |
| 169 | 6 | Yoga Den | coffeeBar | Zeilstraat 32 | stale | Yalla Yalla (horeca 2026-07-06) | superseded+3 2026-09-09, successor+1, sureTier+1, recentRival+1 |
| 170 | 6 | Los Toros | eatery | Damrak 9 | stale | L.A. Burger (horeca 2026-07-01) | superseded+3 2026-09-08, successor+1, sureTier+1, recentRival+1 |
| 171 | 6 | AN | eatery | Weteringschans 76 | stale | Japans Restaurant An (fsq 2026-09-03) | superseded+3 2026-09-03, successor+1, sureTier+1, recentRival+1 |
| 172 | 6 | Het Oosten | takeaway | Zeedijk 147 | stale | Chinees Afhaalcentrum (fsq 2026-08-29) | superseded+3 2026-08-29, successor+1, sureTier+1, recentRival+1 |
| 173 | 6 | The Parfum Member | drugstore | Reguliersbreestraat 35 | stale | The Scents Of Amsterdam (overture) | superseded+3 2026-08-12, noSource+1, successor+1, recentRival+1 |
| 174 | 6 | TARA | brownBar |  | stale |  | fsqClosed+3 2026-08-08, duplicate+2, recentRival+1 |
| 175 | 6 | Cafe in the City | brownBar | Kleine-Gartmanplantsoen 5-H | stale | Raffle's Grandcafé & Steakhouse (fsq 2026-07-14) | licenceValid-2 2024-11-01, fsqClosed+3 2026-08-08, superseded+3 2026-07-14, successor+1, recentRival+1 |
| 176 | 6 | Bar Pekky | eatery | Van der Pekstraat 93 | stale | Bar Struinvogel (horeca 2026-08-01) | superseded+3 2026-08-02, successor+1, sureTier+1, recentRival+1 |
| 177 | 6 | La Bettola | eatery | Nieuwezijds Voorburgwal 82 | stale | Oh My Bun (horeca 2026-08-02) | superseded+3 2026-08-02, successor+1, sureTier+1, recentRival+1 |
| 178 | 6 | Black Bikes | bike | Nieuwezijds Voorburgwal 146 | stale | Het Zwarte Fietsenplan (fsq 2026-07-20) | superseded+3 2026-07-20, successor+1, sureTier+1, recentRival+1 |
| 179 | 6 | Property Of... | boutique | Utrechtsestraat 18A | stale | Boekhandel Veenstra (fsq 2026-07-15) | superseded+3 2026-07-15, successor+1, sureTier+1, recentRival+1 |
| 180 | 6 | Kultivate | boutique | Berenstraat 9-H | stale | Stout (fsq 2026-07-14) | superseded+3 2026-07-14, successor+1, sureTier+1, recentRival+1 |
| 181 | 6 | ClinkNoord | hotel | Badhuiskade 3 | stale | ZincBar (overture) | superseded+3 2026-07-14, successor+1, sureTier+1, recentRival+1 |
| 182 | 6 | Brand Pioneers | famServices | Eerste Jan Steenstraat 109-H | stale | Ninour (fsq 2026-07-11) | superseded+3 2026-07-11, successor+1, sureTier+1, recentRival+1 |
| 183 | 6 | Shirt Factory | boutique | Nieuwendijk 83 | stale | DYS Amsterdam (overture) | superseded+3 2026-07-03, successor+1, sureTier+1, recentRival+1 |
| 184 | 6 | WOW Family Centre | boutique | Eerste Sweelinckstraat 21-H | stale | Rauw Store (fsq 2026-07-02) | superseded+3 2026-07-02, noSource+1, successor+1, recentRival+1 |
| 185 | 6 | Poppy's de Pijp | coffeeBar | Lutmastraat 99 | stale | Restaurant VON (horeca 2026-06-25) | superseded+3 2026-06-25, successor+1, sureTier+1, recentRival+1 |
| 186 | 6 | Lancaster Hotel Amsterdam | hotel | Plantage Middenlaan 48 | stale | Neni (fsq 2026-06-17) | superseded+3 2026-06-17, successor+1, sureTier+1, recentRival+1 |
| 187 | 6 | Yanyan | eatery | Rijnstraat 229 | stale | Guru's Roti (fsq 2026-06-15) | superseded+3 2026-06-15, unitOther+2, successor+1 |
| 188 | 6 | Nossa Senhora | eatery | Zeedijk 28 | stale |  | fsqClosed+3 2026-05-10, osmOld+1 2018-04-05, age+2.0 |
| 189 | 6 | Hemp Story | boutique |  | stale |  | fsqClosed+3 2025-09-24, osmOld+1 2017-05-20, age+2.0 |
| 190 | 6 | Time Out | coffeeBar | Rijnstraat 163 | stale |  | fsqClosed+3 2025-08-15, osmOld+1 2016-06-12, age+2.0 |
| 191 | 6 | Nieuw Peking | eatery | Van Baerlestraat 166-H | stale |  | fsqClosed+3 2025-07-07, overtureClosed+2, noSource+1 |
| 192 | 6 | Amori | eatery |  | stale | Amori (read 2025-07-03) | readOther+3 2025-07-03, noSource+1, successor+1, sureTier+1 |
| 193 | 6 | Food & Drinks Tabak | minimarket |  | stale | Food & Drinks Tabak (read 2025-07-03) | readOther+3 2025-07-03, noSource+1, successor+1, sureTier+1 |
| 194 | 6 | Jammou | eatery |  | stale | Jammou (read 2025-06-17) | readOther+3 2025-06-17, noSource+1, successor+1, sureTier+1 |
| 195 | 6 | PBR Tattoos | tattoo |  | stale | PBR Tattoos (read 2025-06-16) | readOther+3 2025-06-16, noSource+1, successor+1, sureTier+1 |
| 196 | 6 | Noodlebar | eatery |  | stale | Noodlebar (read 2025-06) | readOther+3 2025-06, noSource+1, successor+1, sureTier+1 |
| 197 | 6 | Karen Millen | boutique |  | stale |  | fsqClosed+3 2025-01-26, osmOld+1 2017-02-26, age+2.0 |
| 198 | 6 | Seedbank | coffeeshop |  | stale | Seedbank (read 2025-01-20) | readOther+3 2025-01-20, noSource+1, successor+1, sureTier+1 |
| 199 | 6 | Brezel | coffeeBar |  | stale |  | fsqClosed+3 2020-07-29, osmOld+1 2017-07-10, age+2.0 |
| 200 | 6 | Chow | eatery |  | stale |  | fsqClosed+3 2016-11-17, osmOld+1 2014-01-28, age+2.0 |
