# Shop extract stage, 2026-12-17 (lane shopdata)

Script: `node --import tsx scripts/retail-ground/stage-shop-fixes.ts`; rules in `src/canalRecall/shopExtractStage.ts`. Staged to `public/data/extracts/amsterdam/staging/shop-templates.json` (gitignored); not published.
Inputs: public/data/extracts/amsterdam/shop-templates.json, data/retail-ground/staleness.json, fsq-places-amsterdam-20261117.json, bag-units.json, unit-tenants.json.

## Counts

Rows: 11469 published -> 11743 staged.

| step | n |
|---|---|
| staleRestored | 344 |
| staleSure | 146 |
| gapSure | 13 |
| staleNoRow | 0 |
| chainDuplicates | 2 |
| primaryByArea | 23 |
| seatMissing | 276 |
| refineFromFsq | 48 |
| joinWords | 413 |

## Drawn template per row, before -> after (changed only)

| template | published | staged |
|---|---|---|
| action | 11 | 12 |
| ah | 131 | 140 |
| apotheek | 92 | 93 |
| appliance | 5 | 6 |
| asian | 129 | 128 |
| bags | 0 | 9 |
| bakery | 227 | 231 |
| bike | 256 | 257 |
| books | 70 | 72 |
| boutique | 690 | 682 |
| brownBar | 659 | 675 |
| carpet | 0 | 1 |
| cheese | 41 | 42 |
| chocolatier | 11 | 12 |
| cocktailBar | 36 | 38 |
| coffeeBar | 500 | 522 |
| coffeeshop | 149 | 154 |
| daycare | 0 | 1 |
| dentalClinic | 145 | 149 |
| dirk | 18 | 19 |
| doner | 133 | 136 |
| eatery | 1327 | 1434 |
| electronics | 57 | 58 |
| etos | 35 | 36 |
| famGoods | 940 | 936 |
| famHealth | 17 | 19 |
| famServices | 154 | 155 |
| fishmonger | 35 | 36 |
| fitness | 111 | 90 |
| florist | 88 | 90 |
| frites | 33 | 31 |
| furnishing | 129 | 135 |
| gelato | 52 | 55 |
| hairdresser | 424 | 423 |
| hardware | 51 | 53 |
| homeShop | 80 | 83 |
| japanese | 96 | 99 |
| jeweller | 103 | 104 |
| jumbo | 26 | 25 |
| kidsClothes | 0 | 13 |
| kruidvat | 39 | 40 |
| mcdonalds | 21 | 22 |
| minimarket | 172 | 184 |
| musicStore | 0 | 1 |
| nuts | 44 | 45 |
| opticien | 49 | 51 |
| pizzeria | 171 | 175 |
| recordShop | 40 | 41 |
| restaurant | 31 | 30 |
| secondHand | 41 | 40 |
| smartshop | 21 | 22 |
| snackbar | 65 | 71 |
| souvenir | 184 | 186 |
| sportsShop | 41 | 40 |
| stationery | 19 | 21 |
| steakhouse | 71 | 72 |
| takeaway | 214 | 231 |
| tobacco | 82 | 84 |
| toko | 114 | 115 |
| turkishBakery | 11 | 14 |
| wineShop | 65 | 66 |
| yoga | 0 | 25 |

## Reported notes (named regressions, src/canalRecall/shopExtractPins.ts)

| note | place | pand | published | staged |
|---|---|---|---|---|
| 2d5109da | Flowers & Powers, De Clercqstraat 24-H | 12156758 | florist FLOWERS POWERS | florist FLOWERS POWERS -> stale: deli STACKS DELI (default tier) |
| 9d0e94b4 | IJscuypje (pink logo), De Clercqstraat 30-H | 12156077 | gelato @ijscuypje | gelato @ijscuypje -> stale: coffeeshop CHEECH CHONGS (default tier) |
| ed8e0628 | Bilder & de Clercq -> Fest, De Clercqstraat 44 | 12237236 | minimarket BILDER CLERCQ | minimarket BILDER CLERCQ -> stale: furnishing FEST WEST (default tier) |
| 4c8f913e | Jan Pieter IJsje, Jan Pieter Heijestraat 117 | 12161535 | famGoods (no word) | famGoods (no word) -> stale: gelato JAN PIETER IJSJE (default tier) |
| fc1fd29c | Ekoplaza (Marqt), Haarlemmerstraat 165 | 12169278 | frites SNACKCORNER | minimarket EKOPLAZA |
| d1ee9058 | Cafe Binnenvisser, Bilderdijkstraat 36 | 12150852 | bakery LOUF OUD WEST | eatery BINNENVISSER |
| 6a3bae59 | Stach Café, Nieuwe Spiegelstraat 56 (beside STACH food at 52) | 12177102 | stach (no word) | stach (no word) |
| 6a3bae59 | Wagamama duplicate, Kleine-Gartmanplantsoen (chain duplicate class) | 12174384 | restaurant @wagamama | (no row) |
| 91bd835d | Jantje / Meneer van Galen, Jan van Galenstraat 169 | 12143309 | (no row) | brownBar JANTJE VAN GALEN |
| 62dfcbce | Balanz~S, Prinseneiland | 12177384 | fitness BALANZ S | yoga BALANZS |
| 78ec4674 | Nortvi, Runstraat 26-A | 12173548 | boutique NORTVI | bags NORTVI |
| 6bc0a2d5 | Freitag, Runstraat 24-A | 12174854 | boutique FREITAG STORE | bags FREITAG STORE |
| ab430234 | Simit Paleis, Postjesweg 103 | 12130557 | doner SIMIT PALEIS | turkishBakery SIMIT PALEIS |
| fd4b1574 | Ram's Roti West, Jan van Galenstraat 107 | 12064954 | toko RAM S ROTI WEST | furnishing BLOKKER |

## Every change

| step | pand | was | now | why |
|---|---|---|---|---|
| chainDuplicates | 100012174384 | restaurant @wagamama | - | wagamama is at 12168688 by its address |
| chainDuplicates | 100012174865 | jumbo | - | jumbo is at 12173580 by its address |
| primaryByArea | 100012064954 | toko RAM S ROTI WEST (105 m2) | furnishing BLOKKER (450 m2) | largest BAG unit |
| primaryByArea | 100012080490 | bike RIDE OUT (543 m2) | eatery WILS (2800 m2) | largest BAG unit |
| primaryByArea | 100012103663 | beautySalon SUNDAY S (185 m2) | beautySalon TILLY S (287 m2) | largest BAG unit |
| primaryByArea | 100012106082 | hairdresser HAIR DOCTOR (87 m2) | eatery WIJNBAR CLOS (219 m2) | largest BAG unit |
| primaryByArea | 100012111255 | bike VAN ZAANE TWEEWIELERS (78 m2) | boutique LA PERI (145 m2) | largest BAG unit |
| primaryByArea | 100012112927 | brownBar LA ROSA (86 m2) | eatery TJON EXPRESS (225 m2) | largest BAG unit |
| primaryByArea | 100012116545 | bike BREMAN RIJWIELEN (82 m2) | coffeeBar BENDITO (180 m2) | largest BAG unit |
| primaryByArea | 100012121409 | eatery MAXWELL (110 m2) | minimarket EKODIS (407 m2) | largest BAG unit |
| primaryByArea | 100012145558 | brownBar KAAIMAN (66 m2) | takeaway 3HOEK (152 m2) | largest BAG unit |
| primaryByArea | 100012150852 | bakery LOUF OUD WEST (103 m2) | eatery BINNENVISSER (156 m2) | largest BAG unit |
| primaryByArea | 100012151677 | boutique WE ARE VINTAGE (142 m2) | hardware MYCOM (223 m2) | largest BAG unit |
| primaryByArea | 100012165616 | eatery OLIJFJE (150 m2) | homeShop BADEN BADEN (376 m2) | largest BAG unit |
| primaryByArea | 100012167821 | frites OMA S FRIET (65 m2) | eatery BALRAJ (140 m2) | largest BAG unit |
| primaryByArea | 100012167886 | eatery BRASSERIE BLAZER (77 m2) | homeShop ANTIEKCENTRUM (1700 m2) | largest BAG unit |
| primaryByArea | 100012167926 | brownBar POOLBAR (269 m2) | eatery SEAFOOD BAR (510 m2) | largest BAG unit |
| primaryByArea | 100012168546 | doner SHOARMA MESUT 2 (88 m2) | bakery BBROOD (220 m2) | largest BAG unit |
| primaryByArea | 100012169173 | boutique FRED PERRY (66 m2) | boutique COS (429 m2) | largest BAG unit |
| primaryByArea | 100012169278 | frites SNACKCORNER (71 m2) | minimarket EKOPLAZA (866 m2) | largest BAG unit |
| primaryByArea | 100012178811 | eatery NEW SEASON (48 m2) | eatery ARGENTALIA (154 m2) | largest BAG unit |
| primaryByArea | 100012180190 | coffeeBar VILLAGE BAGELS (63 m2) | coffeeBar FLES (169 m2) | largest BAG unit |
| primaryByArea | 100012236289 | hairdresser BURCIN HAIR AND BEAUTY (66 m2) | eatery SWEET ASIA (189 m2) | largest BAG unit |
| primaryByArea | 100012236829 | boutique FOXY BROWN (96 m2) | furnishing HENNIE DOST (184 m2) | largest BAG unit |
| primaryByArea | 100012237218 | brownBar GROENE VLINDER (90 m2) | boutique WE ARE LABELS (298 m2) | largest BAG unit |
| seatMissing | 100012078558 | - | toko WARUNG MIN | Aalsmeerweg 21: fsq+overture Dining and Drinking > Restaurant > Asian Restaurant > Indonesian Restaurant |
| seatMissing | 100100091386 | - | takeaway ISTANBUL TO GO | Admiraal De Ruijterweg 549: fsq+overture Dining and Drinking > Restaurant > Fast Food Restaurant |
| seatMissing | 100012097069 | - | eatery/japanese TOKYO SUSHI TAKE AWAY | Akbarstraat 36: fsq+overture Dining and Drinking > Restaurant > Asian Restaurant > Japanese Restaurant > Sushi Restaurant |
| seatMissing | 100012158581 | - | tobacco TABAKSHOP BELL O BELL | Albert Cuypstraat 26: osm+fsq shop=tobacco |
| seatMissing | 100012236640 | - | takeaway BAKKEN MET PASSIE B V | Albert Cuypstraat 53: osm+fsq+overture+licence Broodjeszaak |
| seatMissing | 100012235939 | - | bakery SIMON MEIJSSEN | Albert Cuypstraat 78: osm+fsq+overture shop=bakery |
| seatMissing | 100012160884 | - | eatery BUTCHER | Albert Cuypstraat 129: osm+fsq+overture amenity=restaurant |
| seatMissing | 100012186092 | - | eatery  | Amstel 1: osm+fsq amenity=restaurant |
| seatMissing | 100012570810 | - | brownBar AAN AMSTEL | Amstel 54: osm+fsq+overture amenity=bar |
| seatMissing | 100012164827 | - | eatery IMPERO ROMANO | Amsteldijk 25: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012242127 | - | eatery VENTUNO SKY LOUNGE | Amstelvlietstraat 4: osm+overture+licence Restaurant |
| seatMissing | 100012242874 | - | coffeeBar BAGELS BEANS VIVALDI | Antonio Vivaldistraat 1: osm+fsq+overture+licence Lunchroom |
| seatMissing | 100012253697 | - | eatery VELVET SQUARE | Asterweg 15K: overture+licence Eetcafé |
| seatMissing | 100012133517 | - | eatery BAKEN | Avenhornstraat 18: fsq+overture Dining and Drinking > Restaurant > Dutch Restaurant |
| seatMissing | 100012089340 | - | eatery ZUID | Azartplein 2A: osm+fsq+licence Eetcafé |
| seatMissing | 100012123283 | - | bike KLAVER TWEEWIELERS | Baarsjesweg 263: fsq+overture Retail > Sporting Goods Retail > Bicycle Store |
| seatMissing | 100012239474 | - | eatery/steakhouse  | Banne Buikslootlaan 330: osm+overture+licence Restaurant |
| seatMissing | 100012245546 | - | ah ALBERT HEIJN BERCYLAAN | Bercylaan 5: osm+fsq+overture shop=supermarket |
| seatMissing | 100012250610 | - | ah ALBERT HEIJN | Bercylaan 807B: osm+fsq shop=supermarket |
| seatMissing | 100012171966 | - | brownBar BISTRO BERLAGE | Beursplein 1: osm+fsq+overture+licence Café |
| seatMissing | 100012239467 | - | eatery ERVA B V | Bezaanjachtplein 241: osm+overture+licence Restaurant |
| seatMissing | 100012185843 | - | eatery TASCA BELLOTA II | Bickerswerf 2: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012249515 | - | eatery TRAVELLER ZUIDOOST | Bijlmerdreef 108: osm+overture+licence Restaurant |
| seatMissing | 100012079410 | - | eatery BOSTON CATERING | Bijlmerdreef 165: overture+licence Eethuis |
| seatMissing | 100012151280 | - | snackbar CAFETARIA GANZENPOORT | Bijlmerdreef 1286B: osm+overture+licence Cafetaria |
| seatMissing | 100012085293 | - | eatery AFRICAN KITCHEN | Bijlmerdreef 1288A: overture+licence Restaurant |
| seatMissing | 100012077725 | - | eatery PIZZABAKKERS ARENA | Bijlmerplein 205: osm+licence Restaurant |
| seatMissing | 100012130375 | - | eatery  | Bijlmerplein 992: osm+overture+licence Restaurant |
| seatMissing | 100012104076 | - | takeaway SALSA BIJLMERPLEIN B V | Bijlmerplein 1006: overture+licence Afhaalrestaurant |
| seatMissing | 100012076349 | - | takeaway EASY FRESH POORT B V | Bijlmerplein 1010: osm+overture+licence Fastfood |
| seatMissing | 100012236605 | - | ah ALBERT HEIJN | Bilderdijkstraat 37: osm+fsq shop=supermarket |
| seatMissing | 100012150852 | - | bakery LOUF OUD WEST | Bilderdijkstraat 38: osm+fsq+overture shop=bakery |
| seatMissing | 100012065764 | - | dentalClinic TTH OLDENBARNEVELDT | Bilderdijkstraat 44: fsq+overture Health and Medicine > Dentist |
| seatMissing | 100012236894 | - | minimarket EKOPLAZA FOODMARQT | Bilderdijkstraat 108: osm+fsq+overture shop=supermarket |
| seatMissing | 100012572072 | - | dirk DIRK VAN DEN BROEK | Bilderdijkstraat 126: osm+fsq+overture shop=supermarket |
| seatMissing | 100012087688 | - | eatery JASMIN SHAM B V | Borneosteiger 1: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012069984 | - | bakery LEKKERNIJ BETONDORP | Brinkstraat 157: osm+fsq+overture shop=bakery |
| seatMissing | 100012106686 | - | takeaway FRIET PLAZA | Buikslotermeerplein 350: fsq+overture Dining and Drinking > Snack Place |
| seatMissing | 100012148653 | - | coffeeshop ATLAS | Buikslotermeerplein 389: osm+licence Coffeeshop |
| seatMissing | 100012570812 | - | coffeeBar ADEN S VIENNOISERIE | Burgemeester De Vlugtlaan 198: overture+licence Lunchroom |
| seatMissing | 100012085597 | - | daycare/daycare  | Carolina MacGillavrylaan 780: osm+fsq amenity=childcare |
| seatMissing | 100012236609 | - | homeShop DILLE KAMILLE | Ceintuurbaan 81: osm+fsq+overture shop=houseware |
| seatMissing | 100012160148 | - | brownBar SARPHAAT | Ceintuurbaan 157: fsq+overture Dining and Drinking > Cafe, Coffee, and Tea House > Café |
| seatMissing | 100012160938 | - | brownBar T CEINTUURTJE | Ceintuurbaan 224: fsq+overture Dining and Drinking > Cafe, Coffee, and Tea House > Café |
| seatMissing | 100012162850 | - | toyShop INTERTOYS | Ceintuurbaan 300: osm+fsq+overture shop=toys |
| seatMissing | 100012153618 | - | eatery COUSCOUS CLUB | Ceintuurbaan 346: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012162439 | - | musicStore/musicStore BOL PIANO S VLEUGELS | Ceintuurbaan 434: osm+fsq+overture Retail > Music Store |
| seatMissing | 100012106486 | - | bakery BBROOD WATERGRAAFSMEER | Christiaan Huygensplein 35: osm+fsq+overture shop=bakery |
| seatMissing | 100012112073 | - | coffeeBar URBAN SALAD B V | Claude Debussylaan 5: fsq+overture+licence Lunchroom |
| seatMissing | 100012104198 | - | eatery MARKET 33 | Claude Debussylaan 33: fsq+overture+licence Restaurant |
| seatMissing | 100012118868 | - | eatery  | Claude Debussylaan 273: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012112871 | - | takeaway STEAKHOUSE SLOTERVAART | Comeniusstraat 501: overture+licence Fastfood restaurant |
| seatMissing | 100012243818 | - | minimarket VOMAR | Cornelis Vermuydenstraat 2: osm+fsq+overture shop=supermarket |
| seatMissing | 100012184743 | - | famHealth LEEFSTIJLFYSIO | Cruquiuskade 127: fsq+overture Health and Medicine > Physical Therapy Clinic |
| seatMissing | 100012252470 | - | coffeeBar BOEFZAK | Cruquiusweg 108: osm+fsq+overture+licence Lunchroom |
| seatMissing | 100012166975 | - | coffeeBar COFFEEROASTERY DACOSTA | Da Costakade 51: fsq+overture Dining and Drinking > Cafe, Coffee, and Tea House > Coffee Shop |
| seatMissing | 100012179893 | - | takeaway  | Damrak 49B: overture+licence Broodjeszaak |
| seatMissing | 100012179192 | - | famGoods TK MAXX | Damrak 79: osm+fsq+overture shop=department_store |
| seatMissing | 100012179185 | - | eatery  | Damrak 83F: fsq+overture Dining and Drinking > Restaurant > Sandwich Spot |
| seatMissing | 100012065409 | - | eatery VILLA BORGHESE | David Ricardostraat 566: osm+overture+licence Restaurant |
| seatMissing | 100012242112 | - | boutique/bags SERVICE POINT CS | De Ruijterkade 26B: osm+fsq shop=bag |
| seatMissing | 100012170698 | - | eatery ALOHA BOWLING | De Ruijterkade 151: overture+licence Eetcafé |
| seatMissing | 100012113842 | - | eatery NASSAU | De Wittenkade 105A: osm+fsq+overture+licence Eetcafé |
| seatMissing | 100012163081 | - | brownBar BOSCO | Eerste Constantijn Huygensstraat 7: overture+licence Café |
| seatMissing | 100012158027 | - | eatery ANMOL | Eerste Constantijn Huygensstraat 115: fsq+overture Dining and Drinking > Restaurant > Indian Restaurant |
| seatMissing | 100012088692 | - | ah  | Eerste Van Swindenstraat 91: osm+fsq+overture shop=supermarket |
| seatMissing | 100012237218 | - | boutique WE ARE LABELS | Eerste Van der Helststraat 58: osm+fsq+overture shop=clothes |
| seatMissing | 100012169014 | - | eatery T NIEUWE KAFE | Eggertstraat 8: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012164981 | - | eatery BLOEM ETEN EN DRINKEN | Entrepotdok 36B: osm+fsq+overture amenity=restaurant |
| seatMissing | 100012237533 | - | eatery CLIMBING CENTER | Erasmusgracht 297: osm+overture+licence Restaurant |
| seatMissing | 100012238350 | - | eatery ALL OUT B V | Europaboulevard 1B: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012247941 | - | eatery HOTEL NHOW RAI | Europaboulevard 2B: overture+licence Restaurant |
| seatMissing | 100012242447 | - | eatery TRAVELLER ZUID | Europaplein 2: osm+overture+licence Restaurant |
| seatMissing | 100012247684 | - | eatery  | Europaplein 22: osm+fsq+overture+licence Eetcafé |
| seatMissing | 100012093034 | - | eatery RAI B V | Europaplein 24: osm+overture+licence Restaurant |
| seatMissing | 100012074209 | - | takeaway POPEYE | Fazantenweg 1: overture+licence Fastfood restaurant |
| seatMissing | 100012165931 | - | brownBar O DONNELLS IRISH PUB | Ferdinand Bolstraat 5: osm+fsq+overture+licence Café |
| seatMissing | 100012236033 | - | eatery MOAK PANCAKES PIJP | Ferdinand Bolstraat 11: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012164120 | - | nuts JUNIOR S FOOD MARKET | Ferdinand Bolstraat 31: osm+fsq shop=confectionery |
| seatMissing | 100012236608 | - | eatery MARIS PIPER BRASSERIE | Frans Halsstraat 76: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012242993 | - | eatery FRED | Fred. Roeskestraat 97A: overture+licence Restaurant |
| seatMissing | 100012159587 | - | eatery CHICKADEE S B V TE | Frederik Hendrikstraat 71: overture+licence Restaurant |
| seatMissing | 100012171479 | - | eatery  | Geldersekade 117: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012128931 | - | eatery SYMPHONY S EN | George Gershwinlaan 22: overture+licence Restaurant |
| seatMissing | 100012242117 | - | eatery ROSSO PIZZA BAR | George Gershwinlaan 534: osm+licence Restaurant |
| seatMissing | 100012166771 | - | eatery MONT BLANC | Govert Flinckstraat 308: overture+licence Restaurant |
| seatMissing | 100012254551 | - | eatery  | Grasweg 185: fsq+licence Eetcafé |
| seatMissing | 100012175206 | - | eatery FRATELLINI | Haarlemmerstraat 60: fsq+overture Dining and Drinking > Restaurant > Sandwich Spot |
| seatMissing | 100012179726 | - | cocktailBar 98 COCKTAIL CLUB | Haarlemmerstraat 98A: fsq+overture+licence Café |
| seatMissing | 100012235229 | - | jeweller GATHERSHOP | Hannie Dankbaarpassage 19: fsq+overture Retail > Fashion Retail > Jewelry Store |
| seatMissing | 100012063990 | - | coffeeBar  | Heemstedestraat 12: fsq+overture Dining and Drinking > Juice Bar |
| seatMissing | 100012117341 | - | coffeeBar  | Heemstedestraat 38: fsq+overture Dining and Drinking > Breakfast Spot |
| seatMissing | 100012120462 | - | fishmonger SNOEK VOLENDAMMER | Helmholtzstraat 56: fsq+overture Retail > Food and Beverage Retail > Fish Market |
| seatMissing | 100012109347 | - | minimarket SPAR CITY HOBBEMAKADE | Hobbemakade 57: osm+fsq+overture shop=convenience |
| seatMissing | 100012162750 | - | takeaway BURGER BUSINESS ZUID | Hobbemakade 72: overture+licence Fastfood restaurant |
| seatMissing | 100012073393 | - | eatery HOEKENRODE B V | Hoekenrode 2: osm+overture+licence Restaurant |
| seatMissing | 100012096430 | - | coffeeBar COFFEEBRAND | Hoofddorpplein 16: overture+licence Lunchroom |
| seatMissing | 100012131399 | - | doner KEBAB 2 BROTHERS | Hoofddorpplein 20: fsq+overture Dining and Drinking > Restaurant > Kebab Restaurant |
| seatMissing | 100012080559 | - | toko ROTI KING | Hoofddorpplein 27: fsq+overture Dining and Drinking > Restaurant > Indian Chinese Restaurant |
| seatMissing | 100012114366 | - | furnishing  | Hoofdweg 409: fsq+overture Retail > Furniture and Home Store |
| seatMissing | 100012145331 | - | eatery MERZA | IJburglaan 1491: osm+overture+licence Restaurant |
| seatMissing | 100012241985 | - | eatery  | IJdok 35: osm+overture+licence Eethuis |
| seatMissing | 100012239300 | - | eatery MOS | IJdok 185: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012142005 | - | brownBar COOK | James Cookstraat 2: fsq+overture Dining and Drinking > Bar > Pub |
| seatMissing | 100012062355 | - | snackbar MARJA | Jan Evertsenstraat 20: fsq+overture+licence Snackbar |
| seatMissing | 100012091079 | - | bike  | Jan Evertsenstraat 43: fsq+overture Retail > Sporting Goods Retail > Bicycle Store |
| seatMissing | 100012160253 | - | eatery VERMUT VOORHEEN NONNA | Jan Pieter Heijestraat 110: osm+fsq+licence Restaurant |
| seatMissing | 100012217018 | - | stationery PIPOOS | Jan Pieter Heijestraat 182: osm+fsq+overture shop=craft |
| seatMissing | 100012148775 | - | bike RIDERS HUB | Jan van Galenstraat 60: osm+fsq+overture shop=bicycle |
| seatMissing | 100012121679 | - | eatery OFICINA | Jan van Galenstraat 147: fsq+overture+licence Restaurant |
| seatMissing | 100012143309 | - | brownBar JANTJE VAN GALEN | Jan van Galenstraat 169: fsq+licence Café |
| seatMissing | 100012088968 | - | famHealth FYSIO MAN HEALTH SPORT | Jan van Galenstraat 301: fsq+overture Health and Medicine > Physical Therapy Clinic |
| seatMissing | 100012133222 | - | eatery WILDE ZWIJNEN B V | Javaplein 23A: fsq+overture+licence Restaurant |
| seatMissing | 100012138717 | - | eatery LA FUCINA | Javastraat 99A: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012083668 | - | famServices CASA REPAIR | Javastraat 123: osm+fsq+overture shop=repair |
| seatMissing | 100012063329 | - | eatery ASIAN KITCHEN ARENA | Johan Cruijff Boulevard 81: osm+overture+licence Restaurant |
| seatMissing | 100012126277 | - | gelato IJSKOUD BESTE | Johan Huizingalaan 627: osm+overture+licence IJssalon |
| seatMissing | 100012083177 | - | hardware GUNTERS EN MEUSER | Johan van Hasseltweg 59: osm+fsq+overture shop=doityourself |
| seatMissing | 100012110901 | - | minimarket SPAR EXPRESS NOORD | Johan van Hasseltweg 73: osm+fsq+overture shop=convenience |
| seatMissing | 100012117972 | - | eatery LOETJE | Johannes Vermeerstraat 52: osm+fsq+overture amenity=restaurant |
| seatMissing | 100012145715 | - | takeaway  | Julianapassage 3: osm+fsq+overture+licence Broodjeszaak |
| seatMissing | 100012253619 | - | mcdonalds  | Julianaplein 41: osm+licence Fastfood |
| seatMissing | 100012165110 | - | books NEW ENGLISH BOOKSTORE | Kalverstraat 223: osm+fsq+overture shop=books |
| seatMissing | 100012083415 | - | eatery MEAT ME KOSHER | Kastelenstraat 65: osm+overture+licence Restaurant |
| seatMissing | 100012141040 | - | eatery HOLI INDIAN | Kastelenstraat 105: osm+overture+licence Restaurant |
| seatMissing | 100012078584 | - | eatery SALENTO LATINO | Kastelenstraat 172: osm+overture+licence Restaurant |
| seatMissing | 100012099648 | - | eatery LEPITA | Kastelenstraat 265: osm+overture+licence Restaurant |
| seatMissing | 100012165098 | - | eatery KOEPELCAFE | Kattengat 1: osm+fsq+overture amenity=restaurant |
| seatMissing | 100012168556 | - | eatery  | Keizersgracht 324: fsq+overture+licence Restaurant |
| seatMissing | 100012160871 | - | etos ETOS | Kinkerstraat 208: osm+fsq+overture shop=chemist |
| seatMissing | 100012167305 | - | coffeeBar HOOKAH LOUNGE | Kinkerstraat 346: fsq+overture+licence Lunchroom |
| seatMissing | 100012071767 | - | brownBar LOYALTY | Kinkerstraat 390: fsq+overture Dining and Drinking > Bar |
| seatMissing | 100012122207 | - | furnishing SWISS SENSE | Klaprozenweg 21B: fsq+overture Retail > Furniture and Home Store |
| seatMissing | 100012096019 | - | furnishing/carpet CARPETRIGHT | Klaprozenweg 40: fsq+overture Retail > Furniture and Home Store > Carpet Store |
| seatMissing | 100012153060 | - | furnishing  | Klimopweg 27: fsq+overture Retail > Furniture and Home Store |
| seatMissing | 100012165619 | - | coffeeBar  | Koningsstraat 19: osm+fsq+overture amenity=cafe |
| seatMissing | 100100092298 | - | eatery CORNERSTONE | Kraaiennest 78: osm+overture+licence Restaurant |
| seatMissing | 100012246766 | - | eatery FRED S KITCHEN | Kraanspoor 5: overture+licence Restaurant |
| seatMissing | 100012570368 | - | coffeeBar NOON CULTURE | Kruislaan 259A: osm+fsq+overture+licence Lunchroom |
| seatMissing | 100012168462 | - | stationery P W AKKERMAN | Langebrugsteeg 13: osm+fsq+overture shop=stationery |
| seatMissing | 100012172374 | - | eatery L ALBERO | Leidsekruisstraat 30: fsq+overture Dining and Drinking > Restaurant |
| seatMissing | 100012172375 | - | eatery/pizzeria ITALIANO PEPPINO | Leidsekruisstraat 32: fsq+overture+licence Restaurant |
| seatMissing | 100100093805 | - | eatery/japanese YAKITORI HANABI | Leidseplein 10: fsq+overture+licence Restaurant |
| seatMissing | 100012169105 | - | boutique MANFIELD | Leidsestraat 50: osm+fsq+overture shop=shoes |
| seatMissing | 100012114715 | - | eatery KANIS MEILAND | Levantkade 127: osm+fsq+overture+licence Eetcafé |
| seatMissing | 100012110795 | - | hairdresser GENTLEMAN KAPSALON | Levantplein 68: osm+fsq+overture shop=hairdresser |
| seatMissing | 100012086962 | - | eatery MICHIU B V | Maasstraat 102: fsq+overture+licence Restaurant |
| seatMissing | 100012123521 | - | apotheek  | Maasstraat 135: osm+fsq+overture amenity=pharmacy |
| seatMissing | 100012065259 | - | florist  | Maasstraat 142: fsq+overture Retail > Flower Store |
| seatMissing | 100012251316 | - | eatery MISS SCARLETT B V | Markelerbergpad 1917: osm+overture+licence Restaurant |
| seatMissing | 100012252503 | - | eatery KAAP WEST B V | Meer en Vaart 159: overture+licence Restaurant |
| seatMissing | 100012088230 | - | eatery VOLENDAMMER VISKRAAM | Meeuwenlaan 74: fsq+overture Dining and Drinking > Restaurant > Seafood Restaurant |
| seatMissing | 100012134998 | - | brownBar ZURICH | Mercatorplein 2B: fsq+overture Dining and Drinking > Bar |
| seatMissing | 100012186191 | - | coffeeBar HEY CHA TEA COMPANY | Metrostation Weesperplein 5: osm+licence Tearoom |
| seatMissing | 100012071128 | - | minimarket VOMAR VOORDEELMARKT | Middenweg 69: osm+fsq+overture shop=supermarket |
| seatMissing | 100012233630 | - | gelato IJSCUYPJE | Middenweg 79A: osm+fsq+overture amenity=ice_cream |
| seatMissing | 100012142986 | - | eatery MAX | Mosplein 14: fsq+licence Eetcafé |
| seatMissing | 100012176225 | - | souvenir  | Mozes en Aäronstraat 8: osm+fsq shop=gift |
| seatMissing | 100012122201 | - | souvenir  | Museumplein 4: fsq+overture Retail > Gift Store |
| seatMissing | 100012250193 | - | eatery NEXT B V | NDSM-kade 2: overture+licence Restaurant |
| seatMissing | 100012079735 | - | eatery STRAAT | NDSM-plein 1: overture+licence Restaurant |
| seatMissing | 100012571266 | - | eatery NOORDERLICHT | NDSM-plein 102: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012140750 | - | minimarket COOP | Niersstraat 16: fsq+overture Retail > Food and Beverage Retail > Supermarket |
| seatMissing | 100012571528 | - | dentalClinic STUDENTIST | Nieuwe Doelenstraat 1A: osm+fsq+overture amenity=dentist |
| seatMissing | 100012179237 | - | coffeeshop TERPS ARMY | Nieuwe Nieuwstraat 32C: overture+licence Coffeeshop |
| seatMissing | 100012170891 | - | chocolatier  | Nieuwe Spiegelstraat 72: fsq+overture Retail > Food and Beverage Retail > Chocolate Store |
| seatMissing | 100012165087 | - | turkishBakery/turkishBakery SIMIT SARAYI | Nieuwendijk 123: fsq+overture Dining and Drinking > Bagel Shop |
| seatMissing | 100012165747 | - | kruidvat KRUIDVAT | Nieuwendijk 160: osm+fsq+overture shop=chemist |
| seatMissing | 100012252912 | - | boutique FOOT LOCKER | Nieuwendijk 186: osm+fsq shop=shoes |
| seatMissing | 100012168049 | - | takeaway MACDONALD S | Nieuwendijk 212: osm+fsq+overture amenity=fast_food |
| seatMissing | 100100093072 | - | brownBar  | Nieuwezijds Voorburgwal 89: osm+fsq+licence Café |
| seatMissing | 100100093075 | - | eatery ST GEORGE | Nieuwezijds Voorburgwal 93: osm+overture+licence Eetcafé |
| seatMissing | 100012169082 | - | cocktailBar CORNER HOUSE HOTEL | Nieuwezijds Voorburgwal 121: osm+fsq+licence Café |
| seatMissing | 100012165118 | - | ah ALBERT HEIJN | Nieuwezijds Voorburgwal 226: osm+fsq+overture shop=supermarket |
| seatMissing | 100012175688 | - | eatery  | Nieuwezijds Voorburgwal 282: overture+licence Eetcafé |
| seatMissing | 100012171850 | - | brownBar IN WAAG | Nieuwmarkt 4: osm+fsq+overture+licence Café |
| seatMissing | 100012096435 | - | ah  | Oostelijke Handelskade 1065: osm+fsq+overture shop=supermarket |
| seatMissing | 100012237408 | - | electronics/appliance MEDIAMARKT CENTRUM | Oosterdokskade 67: osm+fsq+overture shop=electronics |
| seatMissing | 100012164964 | - | eatery BABEL | Oosterdokskade 143: osm+fsq+overture amenity=restaurant |
| seatMissing | 100012250152 | - | eatery  | Oosterdokskade 227: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012120833 | - | takeaway SMULLERS SLOTERDIJK | Orlyplein 103: osm+overture+licence Snackbar |
| seatMissing | 100012251284 | - | eatery SALLORA24 B V | Osdorpplein 1010: osm+overture+licence Restaurant |
| seatMissing | 100012178839 | - | boutique  | Oude Hoogstraat 1: osm+fsq+overture shop=clothes |
| seatMissing | 100012172036 | - | recordShop RED LIGHT RECORDS | Oudekerksplein 26A: fsq+overture Retail > Record Store |
| seatMissing | 100012178999 | - | eatery/pizzeria LA BELLEZZA DELLA VITA | Oudezijds Achterburgwal 99A: fsq+overture+licence Restaurant |
| seatMissing | 100012180138 | - | brownBar RICK S | Oudezijds Voorburgwal 252: fsq+overture+licence Café |
| seatMissing | 100012071204 | - | eatery BUTCHER SOCIAL CLUB | Overhoeksplein 1: osm+fsq+overture amenity=restaurant |
| seatMissing | 100012116218 | - | dentalClinic  | Overtoom 174: osm+fsq+overture amenity=doctors |
| seatMissing | 100012251314 | - | eatery ETNEAMSTERDAM | Paasbergpad 1: osm+overture+licence Restaurant |
| seatMissing | 100012175839 | - | brownBar PALEIS | Paleisstraat 16: fsq+overture+licence Café |
| seatMissing | 100012103936 | - | coffeeBar T MUSEUMPLEINTJE | Paulus Potterstraat 3E: fsq+overture+licence Lunchroom |
| seatMissing | 100012118833 | - | eatery BIMHUIS | Piet Heinkade 3: fsq+overture+licence Eetcafé |
| seatMissing | 100012252742 | - | eatery IJCATCHER B V | Piet Heinkade 59A: fsq+overture+licence Restaurant |
| seatMissing | 100012095020 | - | takeaway TATUNI LOVI ASKI | Pieter Calandlaan 144: osm+overture+licence Broodjeszaak |
| seatMissing | 100012075926 | - | coffeeBar CHEF CHAOUAN | Pieter Calandlaan 820: osm+overture+licence Lunchroom |
| seatMissing | 100012087951 | - | coffeeBar AL PONTE | Pontplein 1: osm+overture+licence Koffiehuis |
| seatMissing | 100012061941 | - | coffeeBar AKROS VOORSCHOOL TULP | Postjeskade 200: fsq+overture Dining and Drinking > Cafe, Coffee, and Tea House > Café |
| seatMissing | 100012068336 | - | gelato MASSIMO GELATO OOST | Pretoriusstraat 89: osm+fsq+overture amenity=ice_cream |
| seatMissing | 100012179614 | - | eatery BURGERS N CHEESE | Prins Hendrikkade 6: overture+licence Restaurant |
| seatMissing | 100012170453 | - | brownBar POLLUX | Prins Hendrikkade 121: fsq+overture Dining and Drinking > Bar > Dive Bar |
| seatMissing | 100012254548 | - | eatery BIERTUIN PRINSENGRACHT | Prinsengracht 494: osm+fsq+overture+licence Restaurant |
| seatMissing | 100100092750 | - | cheese  | Reguliersbreestraat 24: osm+fsq+overture shop=cheese |
| seatMissing | 100012185779 | - | eatery SEOUL SISTA | Reguliersdwarsstraat 20: osm+licence Restaurant |
| seatMissing | 100012175805 | - | eatery/japanese TENSAI RAMEN | Reguliersdwarsstraat 49: osm+licence Restaurant |
| seatMissing | 100012571478 | - | coffeeBar SMOKE N MELT | Rhôneweg 54A: overture+licence Lunchroom |
| seatMissing | 100012245809 | - | dentalClinic DENT XPERTS | Ridderspoorweg 105: fsq+overture Health and Medicine > Dentist |
| seatMissing | 100012244841 | - | doner DONER PIZZA IMPERIUM | Rie Mastenbroekstraat 1A: osm+overture+licence Fastfood |
| seatMissing | 100012133795 | - | eatery BORISOV | Rigakade 10: fsq+overture+licence Restaurant |
| seatMissing | 100012081068 | - | ah  | Rijnstraat 33A: osm+fsq+overture shop=supermarket |
| seatMissing | 100012089173 | - | snackbar BIG SNACK HEUFT | Rijnstraat 62: fsq+overture Dining and Drinking > Snack Place |
| seatMissing | 100012138763 | - | coffeeBar NAKED ESPRESSO | Rijnstraat 71: fsq+overture Dining and Drinking > Cafe, Coffee, and Tea House > Coffee Shop |
| seatMissing | 100012072934 | - | electronics HI FI KLUBBEN | Rijnstraat 160: osm+fsq+overture shop=hifi |
| seatMissing | 100012158479 | - | boutique PAKKEND READY TO WEAR | Roelof Hartstraat 5: fsq+overture Retail > Fashion Retail > Men's Store |
| seatMissing | 100012181099 | - | brownBar  | Roetersstraat 170: fsq+overture+licence Café |
| seatMissing | 100012175304 | - | opticien EYE WISH OPTICIENS | Rokin 52: osm+fsq+overture shop=optician |
| seatMissing | 100012571539 | - | coffeeBar STARBUCKS ROKIN 74 | Rokin 74: osm+fsq+licence Koffiehuis |
| seatMissing | 100012085932 | - | eatery  | Rooseveltlaan 67: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012173982 | - | coffeeshop AFRICAN BLACKSTAR | Rozengracht 1A: fsq+overture Retail > Marijuana Dispensary |
| seatMissing | 100012174090 | - | snackbar BIENVENUE | Rozengracht 90: fsq+overture+licence Snackbar |
| seatMissing | 100012168433 | - | furnishing STUDIO HENK | Rozengracht 204: fsq+overture Retail > Furniture and Home Store |
| seatMissing | 100012174563 | - | eatery EETHUIS SEVIL ALI BABA | Rozengracht 214: fsq+overture+licence Restaurant |
| seatMissing | 100012571039 | - | brownBar BAR BAGGERBEEST | Rudi van Dantzigstraat 1: osm+licence Café |
| seatMissing | 100012163502 | - | eatery  | Ruysdaelkade 149: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012164046 | - | tobacco  | Sarphatipark 20: fsq+overture Retail > Smoke Shop |
| seatMissing | 100012105789 | - | eatery KNIJN BOWLING | Scheldeplein 3: fsq+overture+licence Restaurant |
| seatMissing | 100012179423 | - | coffeeshop  | Singel 8A: osm+fsq+overture+licence Café |
| seatMissing | 100012170940 | - | brownBar BEREBORREL IN BEARS | Sint Jacobsstraat 6: osm+fsq+overture amenity=bar |
| seatMissing | 100012138368 | - | snackbar JELLE SNACKS IJSSALON | Spaarndammerstraat 87A: fsq+overture Dining and Drinking > Snack Place |
| seatMissing | 100012159153 | - | doner DONER CENTER KAPADOKYA | Spaarndammerstraat 129: fsq+overture Dining and Drinking > Restaurant > Falafel Restaurant |
| seatMissing | 100012233556 | - | boutique TOMMY HILFIGER | Stadhouderskade 6: osm+fsq+overture shop=clothes |
| seatMissing | 100012233595 | - | boutique ASICS FLAGSHIP STORE | Stadhouderskade 23A: osm+fsq+overture shop=shoes |
| seatMissing | 100012243127 | - | eatery  | Stadionplein 100: fsq+overture+licence Restaurant |
| seatMissing | 100012185598 | - | ah ALBERT HEIJN TO GO | Stationsplein 7: osm+fsq shop=convenience |
| seatMissing | 100012182895 | - | eatery LOETJE CENTRAAL | Stationsplein 10: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012110457 | - | brownBar BAR CENTRAAL | Ten Katestraat 16: osm+fsq+overture+licence Café |
| seatMissing | 100012095669 | - | takeaway BUDGET BROODJES WEST | Tijnmuiden 55: overture+licence Broodjeszaak |
| seatMissing | 100012237325 | - | brownBar STUDIO K | Timorplein 62: fsq+overture+licence Café |
| seatMissing | 100012241863 | - | eatery PICCOLO | Tollensstraat 53A: fsq+overture Dining and Drinking > Restaurant > Italian Restaurant |
| seatMissing | 100100091397 | - | coffeeBar 081 B V | Tonia Stieltjesplein 6A: osm+fsq+licence Koffiehuis |
| seatMissing | 100012133641 | - | eatery MAHARAJ INDIAN | Tweede Keucheniusstraat 12: fsq+overture Dining and Drinking > Restaurant > Indian Restaurant |
| seatMissing | 100012174708 | - | coffeeshop MR K CO | Tweede Laurierdwarsstraat 44: fsq+overture Coffeeshop |
| seatMissing | 100012123129 | - | takeaway EATALIA GASTRONOMIA | Uiterwaardenstraat 114: fsq+overture+licence Afhaalrestaurant |
| seatMissing | 100012082824 | - | ah ALBERT HEIJN | Van Baerlestraat 33A: osm+fsq+overture shop=supermarket |
| seatMissing | 100012164431 | - | bike  | Van Baerlestraat 118: fsq+overture Retail > Sporting Goods Retail > Bicycle Store |
| seatMissing | 100012108582 | - | books MARTYRIUM | Van Baerlestraat 170: fsq+overture Retail > Bookstore |
| seatMissing | 100012158309 | - | eatery/pizzeria PAZZI WESTERPARK | Van Limburg Stirumplein 20: fsq+overture Dining and Drinking > Restaurant > Pizzeria |
| seatMissing | 100012137406 | - | eatery/pizzeria NEW YORK PIZZA | Van Limburg Stirumstraat 67: fsq+overture Dining and Drinking > Restaurant > Pizzeria |
| seatMissing | 100012077195 | - | minimarket SHELL SELECT | Van Slingelandtstraat 45: osm+fsq+overture shop=convenience |
| seatMissing | 100012166527 | - | eatery ANNAVILAAS | Van Woustraat 117: osm+fsq+overture amenity=restaurant |
| seatMissing | 100012079221 | - | minimarket GENCO VERSMARKT | Van Woustraat 164: fsq+overture Retail > Food and Beverage Retail > Grocery Store |
| seatMissing | 100012067820 | - | eatery  | Van Woustraat 201: fsq+overture Dining and Drinking > Restaurant > Deli |
| seatMissing | 100012144018 | - | eatery TULSI INDIAN | Van Woustraat 212: fsq+overture+licence Restaurant |
| seatMissing | 100012137236 | - | snackbar CROISSANTERIE FLORIDA | Van Woustraat 214: fsq+overture+licence Snackbar |
| seatMissing | 100012073920 | - | eatery CASWIC B V LIBERO | Vrijheidslaan 77H: fsq+licence Restaurant |
| seatMissing | 100012152482 | - | doner  | Wagenaarstraat 16: overture+licence Grillroom |
| seatMissing | 100012252020 | - | brownBar BELUSHI S | Warmoesstraat 129: osm+fsq+overture amenity=bar |
| seatMissing | 100012118737 | - | takeaway LE NICHE | Warmondstraat 132: fsq+licence Cafetaria |
| seatMissing | 100012126034 | - | eatery LA CUCINA DEL SOLE | Warmondstraat 180: fsq+overture Dining and Drinking > Restaurant > Italian Restaurant |
| seatMissing | 100012239980 | - | doner EMOS GRILL EN DONER | Waterlandplein 16: osm+overture+licence Broodjeszaak |
| seatMissing | 100012242876 | - | minimarket ALDI NORD | Waterlandplein 26: osm+fsq+overture shop=supermarket |
| seatMissing | 100012239988 | - | action ACTION | Waterlandplein 221: osm+fsq+overture shop=variety_store |
| seatMissing | 100012242875 | - | coffeeBar BENNY S WATERLANDPLEIN | Waterlandplein 258: osm+overture+licence Lunchroom |
| seatMissing | 100012239982 | - | opticien  | Waterlandplein 316: osm+fsq shop=optician |
| seatMissing | 100012185595 | - | coffeeBar PETIT LOU BRASSERIE | Weesperstraat 101A: osm+fsq+overture+licence Lunchroom |
| seatMissing | 100012175215 | - | eatery VOOGES AAN T IJ | Westerdoksdijk 40A: osm+fsq+overture+licence Eetcafé |
| seatMissing | 100012169482 | - | florist FLOKS BLOEMENDESIGN | Westerstraat 141: fsq+overture Retail > Flower Store |
| seatMissing | 100012241500 | - | minimarket SPAR UNIVERSITY HVA | Wibautstraat 3C: osm+fsq+overture shop=supermarket |
| seatMissing | 100012110278 | - | eatery  | Wibautstraat 125: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012149232 | - | eatery CANVAS OP 7E | Wibautstraat 150: osm+fsq+overture+licence Restaurant |
| seatMissing | 100012171650 | - | wineShop MCCARTHY S LIQUOR | Zeedijk 27A: osm+fsq+overture shop=alcohol |
| seatMissing | 100012179221 | - | eatery SHIKI JAPANS | Zoutsteeg 5: overture+licence Restaurant |
| seatMissing | 100012179219 | - | smartshop ALIEN VISITORS | Zoutsteeg 13: osm+fsq+overture shop=smartshop |
| seatMissing | 100012244585 | - | eatery HAPPY ITALY | Zuidelijke Wandelweg 78: osm+licence Restaurant |
| seatMissing | 100012065344 | - | eatery WAGAMAMA | Zuidplein 12: osm+fsq+overture amenity=restaurant |
| seatMissing | 100012143248 | - | eatery THEEHUIS AKERMOLEN | Zwarte Pad 30: osm+overture+licence Restaurant |
| seatMissing | 100012247850 | - | coffeeBar BAGELS BEANS | mt. Lincolnweg 16: overture+licence Lunchroom |
| refineFromFsq | 100012074050 | secondHand JUNJUN | kidsClothes | fsq:4ff99d16e4b0fecb26cb9a15 JunJun (Retail > Fashion Retail > Children's Clothing Store) |
| refineFromFsq | 100012077861 | boutique QUINNIE S | kidsClothes | fsq:6378b3544affbc298863869b Quinnie’s (Retail > Baby Store) |
| refineFromFsq | 100012081118 | fitness PLTS | yoga | fsq:590837905ba0463163d7d866 Plts (Sports and Recreation > Gym and Studio > Pilates Studio) |
| refineFromFsq | 100012084463 | fitness THRIVE YOGA CELEBES | yoga | fsq:57167573498e1efed189d86d Thrive Yoga (Sports and Recreation > Gym and Studio > Yoga Studio) |
| refineFromFsq | 100012107666 | famGoods OTIS EN WOLF | kidsClothes | fsq:5d272198348eba0023857b15 Otis En De Wolf (Retail > Baby Store) |
| refineFromFsq | 100012114273 | famGoods ONDERSTEBOVEN PUCK | kidsClothes | fsq:5290968c11d2556bc736ff1c Onderste Boven (Retail > Fashion Retail > Children's Clothing Store) |
| refineFromFsq | 100012123446 | boutique T STAMPERTJE | kidsClothes | fsq:4a2700a1f964a520e8831fe3 't Stampertje (Retail > Fashion Retail > Children's Clothing Store) |
| refineFromFsq | 100012124008 | fitness STUDIO 191 | yoga | fsq:66d0a89568d6b508832e73f3 Studio 191 Oost (Sports and Recreation > Gym and Studio > Pilates Studio) |
| refineFromFsq | 100012130557 | doner SIMIT PALEIS | turkishBakery | name |
| refineFromFsq | 100012136589 | fitness K C MOVE | yoga | fsq:65d5c75069f3a32bccfd256e K/C Move (Sports and Recreation > Gym and Studio > Pilates Studio) |
| refineFromFsq | 100012136858 | famGoods DI NAPOLI LEDERWAREN | bags | fsq:6565c60f3262253e68fd4bcb Di Napoli Lederwaren (Retail > Luggage Store) |
| refineFromFsq | 100012140922 | coffeeBar LEVENT BOREK | turkishBakery | name |
| refineFromFsq | 100012141682 | fitness YAGOY | yoga | fsq:56348f0a498e87c16d4094c0 Yagoy (Sports and Recreation > Gym and Studio > Yoga Studio) |
| refineFromFsq | 100012141749 | toyShop LITTLE COCONUTS | kidsClothes | fsq:5ae47e04ad910e003966f0db Little Coconuts (Retail > Fashion Retail > Children's Clothing Store) |
| refineFromFsq | 100012153320 | famGoods ANANDA | yoga | fsq:6a49075ae2ffe96ca6cf4c79 Ananda (Sports and Recreation > Gym and Studio > Yoga Studio) |
| refineFromFsq | 100012153405 | boutique GEKAAPT | kidsClothes | fsq:54426dd8498ef5d7f4ae4e20 Gekaapt (Retail > Pop-Up Store) |
| refineFromFsq | 100012155952 | fitness PILAT3S | yoga | fsq:673747be8ca41b15a38b06ec Pilat3S (Sports and Recreation > Gym and Studio > Pilates Studio) |
| refineFromFsq | 100012156055 | boutique LONGCHAMP | bags | fsq:5207597811d2d5245eeeceb4 Longchamp (Retail > Fashion Retail > Fashion Accessories Store) |
| refineFromFsq | 100012157039 | boutique AZZURRO KIDS | kidsClothes | fsq:4c8ba99c106d76b037f3f70b Azzuro Kids (Retail > Fashion Retail > Children's Clothing Store) |
| refineFromFsq | 100012158202 | boutique PETIT BATEAU | kidsClothes | fsq:4b9cce07f964a5206b7c36e3 Petit Bateau (Retail > Fashion Retail > Children's Clothing Store) |
| refineFromFsq | 100012159689 | fitness PLTS | yoga | fsq:6735e44922a71823366a09df PLTS Reformer Pilates Middenweg (Sports and Recreation > Gym and Studio > Pilates Studio) |
| refineFromFsq | 100012160762 | fitness PLTS | yoga | fsq:63b5956873138b7ab537509c PLTS De Pijp (Sports and Recreation > Gym and Studio > Pilates Studio) |
| refineFromFsq | 100012160812 | fitness EQUAL | yoga | fsq:57947c16498ecc726f9b87ad Equal Hot Yoga (Community and Government > Spiritual Center) |
| refineFromFsq | 100012161622 | boutique RIMOWA | bags | fsq:56c71902498e18ceacb897cb RIMOWA Store Amsterdam (Retail > Luggage Store) |
| refineFromFsq | 100012164424 | boutique O MY BAG | bags | fsq:5a33a046bed4831f48be030c O My Bag (Retail > Boutique) |
| refineFromFsq | 100012164863 | fitness PLTS | yoga | fsq:63b5956873138b7ab537509c PLTS De Pijp (Sports and Recreation > Gym and Studio > Pilates Studio) |
| refineFromFsq | 100012165217 | fitness BIKRAM YOGA | yoga | fsq:4a31769ff964a520da991fe3 Bikram Yoga Amsterdam (Sports and Recreation > Gym and Studio > Yoga Studio) |
| refineFromFsq | 100012166095 | fitness SUKHA YOGA | yoga | fsq:4e762eb252b1c8e519c78fe0 Sukha Yoga (Sports and Recreation > Gym and Studio > Yoga Studio) |
| refineFromFsq | 100012166321 | fitness STUDIO 9 PILATES | yoga | fsq:5e1067cf5b5d2e0008b73bb1 Pilates 9 (Sports and Recreation > Gym and Studio > Pilates Studio) |
| refineFromFsq | 100012166683 | sportsShop YOGISHA YOGAWINKEL | yoga | fsq:59cbd66848b04e676a13b052 Yogisha (Sports and Recreation > Gym and Studio > Yoga Studio) |
| refineFromFsq | 100012169475 | fitness DELIGHT YOGA | yoga | fsq:4cb4c5dff6616dcb20c9d208 Delight Yoga (Sports and Recreation > Gym and Studio > Yoga Studio) |
| refineFromFsq | 100012170125 | famGoods REPOSE AMS | kidsClothes | fsq:67717b1f84c2ac6a3168442d Repose (Retail > Fashion Retail > Children's Clothing Store) |
| refineFromFsq | 100012171010 | fitness MOVEMENTS YOGA | yoga | fsq:621f32a1bb8e8f18825617a1 Movements Yoga (Sports and Recreation > Gym and Studio > Yoga Studio) |
| refineFromFsq | 100012172499 | fitness SVAHA YOGA | yoga | fsq:4d3b1349fa736ea82f721c8a Svaha Yoga (Sports and Recreation > Gym and Studio > Yoga Studio) |
| refineFromFsq | 100012173548 | boutique NORTVI | bags | fsq:6610103fca5aed3726639baf Nortvi (Retail > Luggage Store) |
| refineFromFsq | 100012174854 | boutique FREITAG STORE | bags | fsq:5f5a75f1fe774e63aa34698b Freitag (Retail > Fashion Retail > Fashion Accessories Store) |
| refineFromFsq | 100012175786 | boutique PROPERTY OF | bags | fsq:5808d8fa38faa58781b5195e Property Of (Retail > Luggage Store) |
| refineFromFsq | 100012177384 | fitness BALANZ S | yoga | fsq:688243a7b98bd7138fb6d22a Balanzs (Sports and Recreation > Gym and Studio > Pilates Studio) |
| refineFromFsq | 100012177555 | fitness PLTS | yoga | fsq:66ea93d59032f20152d643d3 PLTS Reformer Pilates Jordaan (Sports and Recreation > Gym and Studio > Pilates Studio) |
| refineFromFsq | 100012180237 | boutique HOLLAND BAGS | bags | fsq:6a00e49337f4fb7355d2ce3b Holland Bags (Retail > Luggage Store) |
| refineFromFsq | 100012180423 | boutique SINGING TOES | kidsClothes | fsq:66c5db019dbe1b0c331cadbc The Singing Toes (Retail > Fashion Retail > Children's Clothing Store) |
| refineFromFsq | 100012185592 | boutique STADESIGN BABY | kidsClothes | fsq:544908a9498e9fde650fcc14 STAdesign Baby -en Kinderkleding (Retail > Fashion Retail > Children's Clothing Store) |
| refineFromFsq | 100012236541 | fitness YOGA GARAGE | yoga | fsq:4cd2d0ab158c5481c71ab1e4 Yoga-Garage (Sports and Recreation > Gym and Studio > Yoga Studio) |
| refineFromFsq | 100012236800 | fitness FORM | yoga | fsq:5f67987709e4c51498d151f7 FORM Barre & Yoga (Sports and Recreation > Gym and Studio > Yoga Studio) |
| refineFromFsq | 100012237046 | coffeeBar YOGA DEN | yoga | fsq:61dd4a085d9eff066e89a2a8 Yoga Den Amsterdam (Sports and Recreation > Gym and Studio > Yoga Studio) |
| refineFromFsq | 100012253624 | brownBar STRETCH AND | yoga | fsq:6652fc179be9465176d693d0 stretch & fold (Sports and Recreation > Gym and Studio > Yoga Studio) |
| refineFromFsq | 100012253734 | boutique TESSELSCHADE | kidsClothes | fsq:513b71dfe4b04d69018616a0 Tesselsschade Arbeid Adelt (Retail > Fashion Retail > Children's Clothing Store) |
| refineFromFsq | w276908802:0 | fitness YOGA SPOT | yoga | fsq:54df35f4498ea9b638980ddb Yogaspot (Sports and Recreation > Gym and Studio > Yoga Studio) |
| joinWords | 100000162514 | CAREL S CAFETARIA | CARELS CAFETARIA | lone letter |
| joinWords | 100001054271 | JACQUELINE S | JACQUELINES | lone letter |
| joinWords | 100001054405 | D REIZEN | REIZEN | lone letter |
| joinWords | 100001056721 | CIGO MARK S | CIGO MARKS | lone letter |
| joinWords | 100001067011 | AUTO S | AUTOS | lone letter |
| joinWords | 100001068529 | TONY S MORE | TONYS MORE | lone letter |
| joinWords | 100001070732 | JAY S BBQ | JAYS BBQ | lone letter |
| joinWords | 100001072304 | VAN KERKWIJK PIANO S | VAN KERKWIJK PIANOS | lone letter |
| joinWords | 100001073421 | SYLVIA S HAARMODE | SYLVIAS HAARMODE | lone letter |
| joinWords | 100001077157 | HALLY S HAIR | HALLYS HAIR | lone letter |
| joinWords | 100001077158 | SARAH S | SARAHS | lone letter |
| joinWords | 100012062150 | JIMMY S | JIMMYS | lone letter |
| joinWords | 100012066270 | REMKO S BROOD TAARTJES | REMKOS BROOD TAARTJES | lone letter |
| joinWords | 100012067218 | AYA S BEAUTY | AYAS BEAUTY | lone letter |
| joinWords | 100012069394 | POPPY S ZUID | POPPYS ZUID | lone letter |
| joinWords | 100012070081 | ALADDIN S NOTENHOEK | ALADDINS NOTENHOEK | lone letter |
| joinWords | 100012071010 | RENATO S PIZZERIA | RENATOS PIZZERIA | lone letter |
| joinWords | 100012073528 | PRAKTIJK S H JIAWAN | PRAKTIJKS H JIAWAN | lone letter |
| joinWords | 100012074746 | SANNY S PLACE | SANNYS PLACE | lone letter |
| joinWords | 100012077861 | QUINNIE S | QUINNIES | lone letter |
| joinWords | 100012078849 | XANDRA S HAIRSTYLING | XANDRAS HAIRSTYLING | lone letter |
| joinWords | 100012080436 | IBO S | IBOS | lone letter |
| joinWords | 100012081104 | ANNETTE S BED | ANNETTES BED | lone letter |
| joinWords | 100012081229 | SUNNY S BEAUTY SPOT | SUNNYS BEAUTY SPOT | lone letter |
| joinWords | 100012081782 | HUNTER S | HUNTERS | lone letter |
| joinWords | 100012083212 | L INCONTRO | INCONTRO | lone letter |
| joinWords | 100012083379 | HUGO S | HUGOS | lone letter |
| joinWords | 100012084581 | DORITA S HAIR PRODUCTS | DORITAS HAIR PRODUCTS | lone letter |
| joinWords | 100012084876 | PINK S BAKERY | PINKS BAKERY | lone letter |
| joinWords | 100012085532 | T S TEA BAR | TS TEA BAR | lone letter |
| joinWords | 100012086177 | CARLA S LOOK | CARLAS LOOK | lone letter |
| joinWords | 100012086813 | SUNDAY S | SUNDAYS | lone letter |
| joinWords | 100012086816 | CHUTIMA S THAI | CHUTIMAS THAI | lone letter |
| joinWords | 100012089954 | YUAN S HOT POT | YUANS HOT POT | lone letter |
| joinWords | 100012091684 | LUDWIG S DELI | LUDWIGS DELI | lone letter |
| joinWords | 100012092098 | NOURI S LUNCHROOM | NOURIS LUNCHROOM | lone letter |
| joinWords | 100012092722 | SABINA S HAIRSHOP | SABINAS HAIRSHOP | lone letter |
| joinWords | 100012094050 | NO MAN S ART GALLERY | NO MANS ART GALLERY | lone letter |
| joinWords | 100012094430 | RICHEY S HAIRSTUDIO | RICHEYS HAIRSTUDIO | lone letter |
| joinWords | 100012094524 | SAM S KOFFIE | SAMS KOFFIE | lone letter |
| joinWords | 100012095139 | POPPY S PIJP | POPPYS PIJP | lone letter |
| joinWords | 100012095426 | FERRILI S | FERRILIS | lone letter |
| joinWords | 100012099128 | JESSICA S HOOFDZAAK | JESSICAS HOOFDZAAK | lone letter |
| joinWords | 100012099365 | SHANTA S ROTI | SHANTAS ROTI | lone letter |
| joinWords | 100012099560 | JEFFA S SCOOTERS | JEFFAS SCOOTERS | lone letter |
| joinWords | 100012100916 | JAHAGIR S KITCHEN | JAHAGIRS KITCHEN | lone letter |
| joinWords | 100012103663 | TILLY S | TILLYS | lone letter |
| joinWords | 100012103802 | FRANK LYDIA S IJSSALON | FRANK LYDIAS IJSSALON | lone letter |
| joinWords | 100012109184 | OLIVER S | OLIVERS | lone letter |
| joinWords | 100012110462 | SELMA S | SELMAS | lone letter |
| joinWords | 100012110500 | MARCO S | MARCOS | lone letter |
| joinWords | 100012111389 | YOYO S ICE CORNER | YOYOS ICE CORNER | lone letter |
| joinWords | 100012113034 | SARAH JANE S | SARAH JANES | lone letter |
| joinWords | 100012113386 | HUNTER S | HUNTERS | lone letter |
| joinWords | 100012114221 | A S K | AS K | lone letter |
| joinWords | 100012115968 | TREVI S | TREVIS | lone letter |
| joinWords | 100012116513 | LI S BEAUTY LOUNGE | LIS BEAUTY LOUNGE | lone letter |
| joinWords | 100012118011 | CLINIC LARA S | CLINIC LARAS | lone letter |
| joinWords | 100012118115 | ANNIE S PLACE | ANNIES PLACE | lone letter |
| joinWords | 100012118480 | KIM S SO | KIMS SO | lone letter |
| joinWords | 100012119480 | WENDY S KINDERKAPSALON | WENDYS KINDERKAPSALON | lone letter |
| joinWords | 100012119702 | S S E TELECOM | SS E TELECOM | lone letter |
| joinWords | 100012121118 | BOKA S | BOKAS | lone letter |
| joinWords | 100012122165 | WONNY S EETHUIS | WONNYS EETHUIS | lone letter |
| joinWords | 100012124476 | ROBBA S HAIR DESIGN | ROBBAS HAIR DESIGN | lone letter |
| joinWords | 100012124494 | DOPEY S ELIXER | DOPEYS ELIXER | lone letter |
| joinWords | 100012125363 | L EQUIPAGE | EQUIPAGE | lone letter |
| joinWords | 100012125505 | GILL S | GILLS | lone letter |
| joinWords | 100012126789 | MADE S WARUNG | MADES WARUNG | lone letter |
| joinWords | 100012127137 | XAVIERA S HAPPY HOUSE | XAVIERAS HAPPY HOUSE | lone letter |
| joinWords | 100012129666 | D OVERKANT | OVERKANT | lone letter |
| joinWords | 100012132493 | BARBERSHOP ALI S | BARBERSHOP ALIS | lone letter |
| joinWords | 100012132656 | YEMAYA S VEGAN CORNER | YEMAYAS VEGAN CORNER | lone letter |
| joinWords | 100012132891 | GLORIA S | GLORIAS | lone letter |
| joinWords | 100012132916 | RENATO S OSTERIA | RENATOS OSTERIA | lone letter |
| joinWords | 100012133087 | KENZA S BEAUTYROOM | KENZAS BEAUTYROOM | lone letter |
| joinWords | 100012133295 | KIM S SO W B V | KIMS SO W B V | lone letter |
| joinWords | 100012133377 | SIL S NATUURVLEES | SILS NATUURVLEES | lone letter |
| joinWords | 100012133613 | BOY S | BOYS | lone letter |
| joinWords | 100012133621 | KING S TAILOR | KINGS TAILOR | lone letter |
| joinWords | 100012133642 | BO S | BOS | lone letter |
| joinWords | 100012134132 | DANNY S BIKE | DANNYS BIKE | lone letter |
| joinWords | 100012134678 | KARIN S | KARINS | lone letter |
| joinWords | 100012135010 | HELIN S DONER | HELINS DONER | lone letter |
| joinWords | 100012135740 | MIKE S | MIKES | lone letter |
| joinWords | 100012135866 | RON S | RONS | lone letter |
| joinWords | 100012136070 | SAB S DELI | SABS DELI | lone letter |
| joinWords | 100012138110 | CHARLOTTE S HAARMODE | CHARLOTTES HAARMODE | lone letter |
| joinWords | 100012139630 | JOHNNY S PIZZA | JOHNNYS PIZZA | lone letter |
| joinWords | 100012144008 | NINI S COFFEEBAR | NINIS COFFEEBAR | lone letter |
| joinWords | 100012145523 | ANTONIO S BARBERSHOP | ANTONIOS BARBERSHOP | lone letter |
| joinWords | 100012147193 | MARIO S PASTA | MARIOS PASTA | lone letter |
| joinWords | 100012147571 | ENVER S | ENVERS | lone letter |
| joinWords | 100012147836 | LIGNE S | LIGNES | lone letter |
| joinWords | 100012149847 | BILL S BURGER JOINT | BILLS BURGER JOINT | lone letter |
| joinWords | 100012151822 | L ARENA | ARENA | lone letter |
| joinWords | 100012152325 | NEIGHBOUR S MAGNOLIA | NEIGHBOURS MAGNOLIA | lone letter |
| joinWords | 100012153157 | STUDIO S | STUDIOS | lone letter |
| joinWords | 100012153354 | FLO S APPETIZING | FLOS APPETIZING | lone letter |
| joinWords | 100012153492 | K S THINGS YOU | KS THINGS YOU | lone letter |
| joinWords | 100012154207 | SAEED S CURRY HOUSE | SAEEDS CURRY HOUSE | lone letter |
| joinWords | 100012155417 | ONLY DIVA S | ONLY DIVAS | lone letter |
| joinWords | 100012155454 | RENZO S | RENZOS | lone letter |
| joinWords | 100012155538 | FRODA S | FRODAS | lone letter |
| joinWords | 100012155579 | IDO S CUTTING CREW | IDOS CUTTING CREW | lone letter |
| joinWords | 100012155648 | DOE ZELF DIVA S | DOE ZELF DIVAS | lone letter |
| joinWords | 100012155825 | MONTI S WORLD | MONTIS WORLD | lone letter |
| joinWords | 100012155857 | BETTY S BOOPS | BETTYS BOOPS | lone letter |
| joinWords | 100012155901 | ZAZA S | ZAZAS | lone letter |
| joinWords | 100012155914 | PERRY S EETHUIS | PERRYS EETHUIS | lone letter |
| joinWords | 100012155934 | LARRY S | LARRYS | lone letter |
| joinWords | 100012157585 | DRIPPY S | DRIPPYS | lone letter |
| joinWords | 100012158112 | ERIK S DELICATESSEN | ERIKS DELICATESSEN | lone letter |
| joinWords | 100012158174 | TJIN S | TJINS | lone letter |
| joinWords | 100012158181 | YONA S KIDS CUTS | YONAS KIDS CUTS | lone letter |
| joinWords | 100012158730 | K S THINGS YOU | KS THINGS YOU | lone letter |
| joinWords | 100012158922 | LION S HEAD BREWERY | LIONS HEAD BREWERY | lone letter |
| joinWords | 100012159231 | YUAN S HOT POT | YUANS HOT POT | lone letter |
| joinWords | 100012159284 | SASKIA S HUISKAMER | SASKIAS HUISKAMER | lone letter |
| joinWords | 100012159331 | LEONARDO S RAVIOLI BAR | LEONARDOS RAVIOLI BAR | lone letter |
| joinWords | 100012159398 | HAQ S INTERNATIONAL | HAQS INTERNATIONAL | lone letter |
| joinWords | 100012159529 | L ENTRECOTE ET | ENTRECOTE ET | lone letter |
| joinWords | 100012159533 | ESTHER S COOKERY | ESTHERS COOKERY | lone letter |
| joinWords | 100012160055 | CAN S BUNS | CANS BUNS | lone letter |
| joinWords | 100012160374 | SAMUEL S | SAMUELS | lone letter |
| joinWords | 100012160710 | MARIJKE S GUESTROOM | MARIJKES GUESTROOM | lone letter |
| joinWords | 100012160800 | MACEY S | MACEYS | lone letter |
| joinWords | 100012161388 | L AFFICHE | AFFICHE | lone letter |
| joinWords | 100012162257 | FLOOR S | FLOORS | lone letter |
| joinWords | 100012162270 | NICO S TRATTORIA | NICOS TRATTORIA | lone letter |
| joinWords | 100012162627 | ORESTI S TAVERNA | ORESTIS TAVERNA | lone letter |
| joinWords | 100012163107 | RICARDO S | RICARDOS | lone letter |
| joinWords | 100012163286 | L ABEILLE | ABEILLE | lone letter |
| joinWords | 100012163378 | NURA S BEAUTY | NURAS BEAUTY | lone letter |
| joinWords | 100012163440 | RENZO S | RENZOS | lone letter |
| joinWords | 100012164269 | L OSTERIA | OSTERIA | lone letter |
| joinWords | 100012164493 | MARGO S BELLAMY | MARGOS BELLAMY | lone letter |
| joinWords | 100012165095 | THIS HO S TEL | THIS HOS TEL | lone letter |
| joinWords | 100012165567 | BRITTON S | BRITTONS | lone letter |
| joinWords | 100012165798 | L ENTRECOTE ET | ENTRECOTE ET | lone letter |
| joinWords | 100012165931 | O DONNELL S | O DONNELLS | lone letter |
| joinWords | 100012166101 | SUNDAY S | SUNDAYS | lone letter |
| joinWords | 100012166482 | ANNA S OPTIEK | ANNAS OPTIEK | lone letter |
| joinWords | 100012166652 | ZIJLSTRA S IJZERWAREN | ZIJLSTRAS IJZERWAREN | lone letter |
| joinWords | 100012167234 | STONE S | STONES | lone letter |
| joinWords | 100012167250 | YUAN S HOT POT | YUANS HOT POT | lone letter |
| joinWords | 100012167299 | D HYERES | HYERES | lone letter |
| joinWords | 100012167515 | O REILLY S | O REILLYS | lone letter |
| joinWords | 100012167608 | FERN S GUITARS | FERNS GUITARS | lone letter |
| joinWords | 100012167804 | L ORIGINE | ORIGINE | lone letter |
| joinWords | 100012167812 | K S SUPERMARKET | KS SUPERMARKET | lone letter |
| joinWords | 100012167914 | RENE S CROISSANTS | RENES CROISSANTS | lone letter |
| joinWords | 100012167963 | MELLY S STROOPWAFELS | MELLYS STROOPWAFELS | lone letter |
| joinWords | 100012168132 | SEBASTIAN S | SEBASTIANS | lone letter |
| joinWords | 100012168170 | FREDDY S BAR | FREDDYS BAR | lone letter |
| joinWords | 100012168408 | L ATELIER | ATELIER | lone letter |
| joinWords | 100012168503 | TRATTORIA THAT S AMORE | TRATTORIA THATS AMORE | lone letter |
| joinWords | 100012168557 | LUK S SCHOENMAKERIJ | LUKS SCHOENMAKERIJ | lone letter |
| joinWords | 100012169019 | P S | PS | lone letter |
| joinWords | 100012169022 | PULITZER S BAR | PULITZERS BAR | lone letter |
| joinWords | 100012169158 | ST JAMES S GATE | ST JAMESS GATE | lone letter |
| joinWords | 100012169267 | L ARTISAN D | ARTISAN D | lone letter |
| joinWords | 100012169400 | GREEN FARMER S | GREEN FARMERS | lone letter |
| joinWords | 100012169780 | WARIE S THAI FOOD | WARIES THAI FOOD | lone letter |
| joinWords | 100012169966 | DAVIE S | DAVIES | lone letter |
| joinWords | 100012170276 | FRANK S SMOKE HOUSE | FRANKS SMOKE HOUSE | lone letter |
| joinWords | 100012171087 | FRANK VORK S EN | FRANK VORKS EN | lone letter |
| joinWords | 100012171115 | IT S A PRESENT | ITS A PRESENT | lone letter |
| joinWords | 100012171121 | HUNTER S BAR | HUNTERS BAR | lone letter |
| joinWords | 100012171122 | HUNTER S | HUNTERS | lone letter |
| joinWords | 100012171128 | HECK S | HECKS | lone letter |
| joinWords | 100012171705 | ROSALIA S MENAGERIE | ROSALIAS MENAGERIE | lone letter |
| joinWords | 100012171776 | FLO S APPETIZING | FLOS APPETIZING | lone letter |
| joinWords | 100012171873 | DURTY NELLY S | DURTY NELLYS | lone letter |
| joinWords | 100012171876 | ZIGGY S BAR | ZIGGYS BAR | lone letter |
| joinWords | 100012171961 | DIRTY DICK S | DIRTY DICKS | lone letter |
| joinWords | 100012172029 | SAUL S | SAULS | lone letter |
| joinWords | 100012172052 | D VIJFF VLIEGHEN | VIJFF VLIEGHEN | lone letter |
| joinWords | 100012172195 | CEPPI S | CEPPIS | lone letter |
| joinWords | 100012172372 | ANTONIO S RESTAURANTE | ANTONIOS RESTAURANTE | lone letter |
| joinWords | 100012172379 | CHICANO S | CHICANOS | lone letter |
| joinWords | 100012172473 | BRUNO S AND TEA | BRUNOS AND TEA | lone letter |
| joinWords | 100012172478 | MAMA S KOELKAST | MAMAS KOELKAST | lone letter |
| joinWords | 100012172588 | TOM S BREAD MORE | TOMS BREAD MORE | lone letter |
| joinWords | 100012173059 | L ATELIER DEBBY D | ATELIER DEBBY D | lone letter |
| joinWords | 100012173676 | L ETOILE SAINT HONORE | ETOILE SAINT HONORE | lone letter |
| joinWords | 100012173681 | WHO S THAT GIRL | WHOS THAT GIRL | lone letter |
| joinWords | 100012173820 | BILLY S THAI | BILLYS THAI | lone letter |
| joinWords | 100012174161 | FLO S DELI | FLOS DELI | lone letter |
| joinWords | 100012174219 | WIL GRAANSTRA S FRITES | WIL GRAANSTRAS FRITES | lone letter |
| joinWords | 100012174319 | MONTY S | MONTYS | lone letter |
| joinWords | 100012174346 | BALTHAZAR S KEUKEN | BALTHAZARS KEUKEN | lone letter |
| joinWords | 100012174601 | MARGO S | MARGOS | lone letter |
| joinWords | 100012174784 | BETSY S | BETSYS | lone letter |
| joinWords | 100012174812 | BOBBI S | BOBBIS | lone letter |
| joinWords | 100012174852 | GERDA S BLOEMEN | GERDAS BLOEMEN | lone letter |
| joinWords | 100012175185 | L AMOUR | AMOUR | lone letter |
| joinWords | 100012175303 | SUNDAY S | SUNDAYS | lone letter |
| joinWords | 100012175384 | LUCY S | LUCYS | lone letter |
| joinWords | 100012175483 | LUUK S | LUUKS | lone letter |
| joinWords | 100012175577 | MELLY S COOKIEBAR | MELLYS COOKIEBAR | lone letter |
| joinWords | 100012175630 | FAT PHILL S | FAT PHILLS | lone letter |
| joinWords | 100012175714 | LUCIEN S | LUCIENS | lone letter |
| joinWords | 100012176059 | L OCCITANE | OCCITANE | lone letter |
| joinWords | 100012176132 | L ETOILE SAINT HONORE | ETOILE SAINT HONORE | lone letter |
| joinWords | 100012176151 | L ETOILE | ETOILE | lone letter |
| joinWords | 100012176257 | LUNA S | LUNAS | lone letter |
| joinWords | 100012176935 | PAT S POFFERTJES | PATS POFFERTJES | lone letter |
| joinWords | 100012177163 | MAZINHO S HAIR | MAZINHOS HAIR | lone letter |
| joinWords | 100012177176 | LOTTI S DINNER | LOTTIS DINNER | lone letter |
| joinWords | 100012177354 | IT S A PRESENT | ITS A PRESENT | lone letter |
| joinWords | 100012177384 | BALANZ S | BALANZS | lone letter |
| joinWords | 100012177389 | L ENCADREUR | ENCADREUR | lone letter |
| joinWords | 100012177543 | PANCAKE S | PANCAKES | lone letter |
| joinWords | 100012177585 | L ART EN KUNST | ART EN KUNST | lone letter |
| joinWords | 100012177888 | BUSTER S | BUSTERS | lone letter |
| joinWords | 100012177927 | KIM S SO | KIMS SO | lone letter |
| joinWords | 100012177934 | D TRENDY | TRENDY | lone letter |
| joinWords | 100012178026 | HARRY S ALL | HARRYS ALL | lone letter |
| joinWords | 100012178069 | CHARLIE S KITCHEN | CHARLIES KITCHEN | lone letter |
| joinWords | 100012178283 | L AMOR | AMOR | lone letter |
| joinWords | 100012178318 | LOU LOU S | LOU LOUS | lone letter |
| joinWords | 100012178981 | GUNEY S DELIGHTS | GUNEYS DELIGHTS | lone letter |
| joinWords | 100012179063 | L AMOUR | AMOUR | lone letter |
| joinWords | 100012179065 | PAT S POFFERTJES | PATS POFFERTJES | lone letter |
| joinWords | 100012179108 | WOODY S | WOODYS | lone letter |
| joinWords | 100012179128 | L ATELIER DU | ATELIER DU | lone letter |
| joinWords | 100012179193 | V D BERG S BROODJESBAR | V D BERGS BROODJESBAR | lone letter |
| joinWords | 100012179321 | HUMPHREY S | HUMPHREYS | lone letter |
| joinWords | 100012179329 | DAY S FOODBAR | DAYS FOODBAR | lone letter |
| joinWords | 100012179484 | STUBBE S HARING | STUBBES HARING | lone letter |
| joinWords | 100012179623 | COCO S OUTBACK | COCOS OUTBACK | lone letter |
| joinWords | 100012179709 | DRAKE S CRUISING | DRAKES CRUISING | lone letter |
| joinWords | 100012179724 | BARNEY S | BARNEYS | lone letter |
| joinWords | 100012179962 | CUCKOO S NEST | CUCKOOS NEST | lone letter |
| joinWords | 100012180023 | BARNEY S UPTOWN | BARNEYS UPTOWN | lone letter |
| joinWords | 100012180030 | SUSIE S SALOON | SUSIES SALOON | lone letter |
| joinWords | 100012180121 | SARA S BEAUTY SALON | SARAS BEAUTY SALON | lone letter |
| joinWords | 100012180144 | RICK S | RICKS | lone letter |
| joinWords | 100012180147 | BREDERO S | BREDEROS | lone letter |
| joinWords | 100012180161 | COCO S CORNER | COCOS CORNER | lone letter |
| joinWords | 100012180260 | GIFTSHOP A S | GIFTSHOP AS | lone letter |
| joinWords | 100012180538 | TANJA S HAARMODE | TANJAS HAARMODE | lone letter |
| joinWords | 100012181194 | JEN S BING | JENS BING | lone letter |
| joinWords | 100012181871 | NOARA S | NOARAS | lone letter |
| joinWords | 100012181951 | HENDRICK S | HENDRICKS | lone letter |
| joinWords | 100012182327 | NILI S T SHIRT | NILIS T SHIRT | lone letter |
| joinWords | 100012182506 | NILI S T SHIRT | NILIS T SHIRT | lone letter |
| joinWords | 100012182546 | QUEEN S HEAD | QUEENS HEAD | lone letter |
| joinWords | 100012182716 | MOLLY MALONE S | MOLLY MALONES | lone letter |
| joinWords | 100012182857 | JELLIEN S NAILSTUDIO | JELLIENS NAILSTUDIO | lone letter |
| joinWords | 100012185773 | LUUK S | LUUKS | lone letter |
| joinWords | 100012233480 | E S M PHONE HOUSE | ES M PHONE HOUSE | lone letter |
| joinWords | 100012233579 | CEINTUUR S | CEINTUURS | lone letter |
| joinWords | 100012236097 | CHURCH S | CHURCHS | lone letter |
| joinWords | 100012236102 | L ANTICA DA MICHELE | ANTICA DA MICHELE | lone letter |
| joinWords | 100012236190 | LIVING IN BY ROMY S | LIVING IN BY ROMYS | lone letter |
| joinWords | 100012236203 | GRAHAM S KITCHEN | GRAHAMS KITCHEN | lone letter |
| joinWords | 100012236247 | ROMIO S TAVERNA | ROMIOS TAVERNA | lone letter |
| joinWords | 100012236402 | TON S FIETSMAKERIJ | TONS FIETSMAKERIJ | lone letter |
| joinWords | 100012236489 | RIP VAN WINKEL S | RIP VAN WINKELS | lone letter |
| joinWords | 100012236502 | SUNDAY S | SUNDAYS | lone letter |
| joinWords | 100012236557 | LION S HEAD BREWERY | LIONS HEAD BREWERY | lone letter |
| joinWords | 100012236809 | RUDI S | RUDIS | lone letter |
| joinWords | 100012236812 | VICTORY S FOTO EXPRES | VICTORYS FOTO EXPRES | lone letter |
| joinWords | 100012236826 | ELSA S | ELSAS | lone letter |
| joinWords | 100012237269 | FLAMINGO S | FLAMINGOS | lone letter |
| joinWords | 100012238347 | BENJI S | BENJIS | lone letter |
| joinWords | 100012239468 | ELMO S | ELMOS | lone letter |
| joinWords | 100012242750 | LAURA S POELIER | LAURAS POELIER | lone letter |
| joinWords | 100012242751 | WIEBE S HARINGKAR | WIEBES HARINGKAR | lone letter |
| joinWords | 100012242752 | ZUZA S DELI | ZUZAS DELI | lone letter |
| joinWords | 100012243118 | DAVID S NASJVILLE | DAVIDS NASJVILLE | lone letter |
| joinWords | 100012246428 | RAMON S KIOSK | RAMONS KIOSK | lone letter |
| joinWords | 100012247028 | BENJI S | BENJIS | lone letter |
| joinWords | 100012248626 | FAT PHILL S | FAT PHILLS | lone letter |
| joinWords | 100012249472 | BALVERT S FRUITBAR | BALVERTS FRUITBAR | lone letter |
| joinWords | 100012570794 | ROSYL S | ROSYLS | lone letter |
| joinWords | 100000003753 | SOPHIA S ITALIAN | SOPHIAS ITALIAN | lone letter |
| joinWords | 100001010151 | BROODY S | BROODYS | lone letter |
| joinWords | 100000023870 | D REIZEN | REIZEN | lone letter |
| joinWords | 100000054843 | UYSAL S | UYSALS | lone letter |
| joinWords | 100000054852 | JOLANDA S LEDERWAREN | JOLANDAS LEDERWAREN | lone letter |
| joinWords | 100000057094 | SIMRAN S AFHAALHUIS | SIMRANS AFHAALHUIS | lone letter |
| joinWords | 100000058783 | LILLY S THAI TAKE AWAY | LILLYS THAI TAKE AWAY | lone letter |
| joinWords | 100000059734 | TONY S MORE | TONYS MORE | lone letter |
| joinWords | 0000011980:1 | TONY S STREET FOOD | TONYS STREET FOOD | lone letter |
| joinWords | w282331251:0 | CHARITHA S KAPSALON | CHARITHAS KAPSALON | lone letter |
| joinWords | w1233868392 | THEJO S BLOEMEN | THEJOS BLOEMEN | lone letter |
| joinWords | w1486076096 | LAURA S | LAURAS | lone letter |
| joinWords | w266944849 | MCCARTHY S | MCCARTHYS | lone letter |
| joinWords | w268453153 | CINDERELLA S | CINDERELLAS | lone letter |
| joinWords | w274884061 | MARIO S PASTA OSDORP | MARIOS PASTA OSDORP | lone letter |
| joinWords | w277219386 | BOEF S BEESTENBAZAAR | BOEFS BEESTENBAZAAR | lone letter |
| joinWords | w277219534 | JUNIOR S | JUNIORS | lone letter |
| joinWords | w666641695 | LUCIA S | LUCIAS | lone letter |
| joinWords | w754594747 | SYMPHONY S | SYMPHONYS | lone letter |
| joinWords | w755464130 | IPO S GALLERY | IPOS GALLERY | lone letter |
| joinWords | 100012570812 | ADEN S VIENNOISERIE | ADENS VIENNOISERIE | lone letter |
| joinWords | 100012162439 | BOL PIANO S VLEUGELS | BOL PIANOS VLEUGELS | lone letter |
| joinWords | 100012164120 | JUNIOR S FOOD MARKET | JUNIORS FOOD MARKET | lone letter |
| joinWords | 100012159587 | CHICKADEE S B V TE | CHICKADEES B V TE | lone letter |
| joinWords | 100012128931 | SYMPHONY S EN | SYMPHONYS EN | lone letter |
| joinWords | 100012246766 | FRED S KITCHEN | FREDS KITCHEN | lone letter |
| joinWords | 100012172374 | L ALBERO | ALBERO | lone letter |
| joinWords | 100012168049 | MACDONALD S | MACDONALDS | lone letter |
| joinWords | 100012180138 | RICK S | RICKS | lone letter |
| joinWords | 100012252020 | BELUSHI S | BELUSHIS | lone letter |
| joinWords | 100012242875 | BENNY S WATERLANDPLEIN | BENNYS WATERLANDPLEIN | lone letter |
| joinWords | 100012171650 | MCCARTHY S LIQUOR | MCCARTHYS LIQUOR | lone letter |
| joinWords | 100012061883 | unit DANIEL S | DANIELS | lone letter |
| joinWords | 100012064933 | unit DOMINO S | DOMINOS | lone letter |
| joinWords | 100012064933 | unit HUNTER S | HUNTERS | lone letter |
| joinWords | 100012064954 | unit RAM S ROTI | RAMS ROTI | lone letter |
| joinWords | 100012078849 | unit XANDRA S | XANDRAS | lone letter |
| joinWords | 100012079375 | unit LILI S KITCHEN | LILIS KITCHEN | lone letter |
| joinWords | 100012081031 | unit STEAN S BEANS | STEANS BEANS | lone letter |
| joinWords | 100012081229 | unit SUNNY S BEAUTY | SUNNYS BEAUTY | lone letter |
| joinWords | 100012089681 | unit LUZA S | LUZAS | lone letter |
| joinWords | 100012091684 | unit LUDWIG S DELI | LUDWIGS DELI | lone letter |
| joinWords | 100012092403 | unit LI S HOUSE | LIS HOUSE | lone letter |
| joinWords | 100012092969 | unit THULL S DELI | THULLS DELI | lone letter |
| joinWords | 100012094524 | unit SAM S KOFFIE | SAMS KOFFIE | lone letter |
| joinWords | 100012097347 | unit D REIZEN | REIZEN | lone letter |
| joinWords | 100012099128 | unit JESSICA S | JESSICAS | lone letter |
| joinWords | 100012100311 | unit DOMINO S | DOMINOS | lone letter |
| joinWords | 100012101665 | unit HARTOG S | HARTOGS | lone letter |
| joinWords | 100012103663 | unit SUNDAY S | SUNDAYS | lone letter |
| joinWords | 100012103663 | unit TILLY S | TILLYS | lone letter |
| joinWords | 100012105340 | unit JACOB S JUICE | JACOBS JUICE | lone letter |
| joinWords | 100012109184 | unit OLIVER S | OLIVERS | lone letter |
| joinWords | 100012109726 | unit TOM S REPAIR | TOMS REPAIR | lone letter |
| joinWords | 100012113386 | unit HUNTER S | HUNTERS | lone letter |
| joinWords | 100012116361 | unit PAUL S | PAULS | lone letter |
| joinWords | 100012118358 | unit RICARDO S | RICARDOS | lone letter |
| joinWords | 100012118480 | unit KIM S SO | KIMS SO | lone letter |
| joinWords | 100012118480 | unit KIM SO S | KIM SOS | lone letter |
| joinWords | 100012119910 | unit PAPA JOHN S | PAPA JOHNS | lone letter |
| joinWords | 100012121431 | unit RAVIOLI S | RAVIOLIS | lone letter |
| joinWords | 100012121431 | unit FRIETZZA S | FRIETZZAS | lone letter |
| joinWords | 100012121431 | unit LILLY S | LILLYS | lone letter |
| joinWords | 100012126283 | unit VALENTINO S | VALENTINOS | lone letter |
| joinWords | 100012126807 | unit DRBEYK S | DRBEYKS | lone letter |
| joinWords | 100012127643 | unit PIMMIE S PLACE | PIMMIES PLACE | lone letter |
| joinWords | 100012133642 | unit BO S | BOS | lone letter |
| joinWords | 100012134132 | unit DANNY S BIKE | DANNYS BIKE | lone letter |
| joinWords | 100012134208 | unit RENATO S | RENATOS | lone letter |
| joinWords | 100012135676 | unit JAMSTUDIO S | JAMSTUDIOS | lone letter |
| joinWords | 100012137621 | unit ATHLETE S FOOT | ATHLETES FOOT | lone letter |
| joinWords | 100012141955 | unit SUNDAY S | SUNDAYS | lone letter |
| joinWords | 100012145175 | unit NICO S | NICOS | lone letter |
| joinWords | 100012145175 | unit OME TOM S | OME TOMS | lone letter |
| joinWords | 100012148210 | unit DOMINO S | DOMINOS | lone letter |
| joinWords | 100012149847 | unit BILL S BURGER | BILLS BURGER | lone letter |
| joinWords | 100012150233 | unit DOMINO S | DOMINOS | lone letter |
| joinWords | 100012155648 | unit NICK S | NICKS | lone letter |
| joinWords | 100012159927 | unit SUNDAY S | SUNDAYS | lone letter |
| joinWords | 100012161608 | unit RENATO S | RENATOS | lone letter |
| joinWords | 100012161722 | unit TJIN S | TJINS | lone letter |
| joinWords | 100012164118 | unit KOOY S | KOOYS | lone letter |
| joinWords | 100012165129 | unit LUCY S | LUCYS | lone letter |
| joinWords | 100012167624 | unit CECCONI S | CECCONIS | lone letter |
| joinWords | 100012167812 | unit K S | KS | lone letter |
| joinWords | 100012168170 | unit FREDDY S BAR | FREDDYS BAR | lone letter |
| joinWords | 100012168198 | unit LUCIE S | LUCIES | lone letter |
| joinWords | 100012168546 | unit DOMINO S | DOMINOS | lone letter |
| joinWords | 100012169022 | unit PULITZER S BAR | PULITZERS BAR | lone letter |
| joinWords | 100012169158 | unit ST JAMES S | ST JAMESS | lone letter |
| joinWords | 100012170961 | unit VIC S BAR | VICS BAR | lone letter |
| joinWords | 100012171128 | unit HECK S | HECKS | lone letter |
| joinWords | 100012171133 | unit MARTIN S | MARTINS | lone letter |
| joinWords | 100012171155 | unit ASRU S BEAUTY | ASRUS BEAUTY | lone letter |
| joinWords | 100012171802 | unit BELUSHI S | BELUSHIS | lone letter |
| joinWords | 100012171961 | unit DIRTY DICK S | DIRTY DICKS | lone letter |
| joinWords | 100012172029 | unit SAUL S | SAULS | lone letter |
| joinWords | 100012172052 | unit D VIJFF | VIJFF | lone letter |
| joinWords | 100012172372 | unit ANTONIO S | ANTONIOS | lone letter |
| joinWords | 100012172379 | unit CHICANO S | CHICANOS | lone letter |
| joinWords | 100012174784 | unit BETSY S | BETSYS | lone letter |
| joinWords | 100012175412 | unit HICK S | HICKS | lone letter |
| joinWords | 100012175424 | unit ST PAUL S | ST PAULS | lone letter |
| joinWords | 100012176151 | unit L ETOILE | ETOILE | lone letter |
| joinWords | 100012177176 | unit LOTTI S DINNER | LOTTIS DINNER | lone letter |
| joinWords | 100012177283 | unit SELMA S | SELMAS | lone letter |
| joinWords | 100012178526 | unit MEN S ROOM | MENS ROOM | lone letter |
| joinWords | 100012179623 | unit COCO S OUTBACK | COCOS OUTBACK | lone letter |
| joinWords | 100012180161 | unit COCO S CORNER | COCOS CORNER | lone letter |
| joinWords | 100012181563 | unit NOAH S ARQ | NOAHS ARQ | lone letter |
| joinWords | 100012182857 | unit JELLIEN S | JELLIENS | lone letter |
| joinWords | 100012233461 | unit FRED S KOFFIE | FREDS KOFFIE | lone letter |
| joinWords | 100012236247 | unit ROMIO S | ROMIOS | lone letter |
| joinWords | 100012236402 | unit TON S | TONS | lone letter |
| joinWords | 100012236713 | unit PAPA JOHN S | PAPA JOHNS | lone letter |
| joinWords | 100012236809 | unit RUDI S | RUDIS | lone letter |
| joinWords | 100012237049 | unit HILLIE S | HILLIES | lone letter |
| joinWords | 100012237171 | unit EVERT S | EVERTS | lone letter |
| joinWords | 100012239620 | unit SAM S | SAMS | lone letter |
| joinWords | 100012239949 | unit BOON S PITSTOP | BOONS PITSTOP | lone letter |
| joinWords | 100012241501 | unit BENJI S | BENJIS | lone letter |
| joinWords | 100012241555 | unit YUAN S HOT POT | YUANS HOT POT | lone letter |
| joinWords | 100012242951 | unit BARBER S | BARBERS | lone letter |
| joinWords | 100012244547 | unit KILO S KITCHEN | KILOS KITCHEN | lone letter |
| joinWords | 100012247342 | unit BLUEY S | BLUEYS | lone letter |
| joinWords | 100012250045 | unit YUAN S HOT POT | YUANS HOT POT | lone letter |
| joinWords | 100012250045 | unit YUAN S HOT POT | YUANS HOT POT | lone letter |
| joinWords | 100012250045 | unit FERILLI S | FERILLIS | lone letter |
| joinWords | 100012250049 | unit NAD S | NADS | lone letter |
| joinWords | 100012251279 | unit BUMPY S | BUMPYS | lone letter |
| joinWords | 100012252873 | unit BELLO GIO S BY | BELLO GIOS BY | lone letter |
| joinWords | 100012252989 | unit LILO S | LILOS | lone letter |
| joinWords | 100012253832 | unit WOLF S URBAN | WOLFS URBAN | lone letter |
| joinWords | 100012255075 | unit RAFFLE S | RAFFLES | lone letter |
| joinWords | 100000057094 | unit SIMRAN S | SIMRANS | lone letter |
