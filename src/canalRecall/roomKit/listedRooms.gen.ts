/** Written by scripts/retail-ground/settle-trades.ts: the room each listed shop takes, by front template, then kind. */
import type { Kind } from './plans.js';

export const LISTED_ROOMS: Readonly<Record<string, Partial<Record<Kind, string>>>> = {
  beautySalon: {
    massage: 'accupunctuur-massage-sheng amsterdamcityspa andr-broos-massagepraktijk andre-broos arigato asian-beauty-salon away-spa beijing-massage chada china-health-massage china-massage china-massage-city chinese-beauty chinese-massage city-street claudia-geduld club21 corpus-rub cowshed-spa discover-shiatsu doctor doctor-feelgood energy-revival-health firm-sport firm-sport-massage-gallery fit-well floatspa glow-well glowwell healthy healthy-massage-fang het-massagehuys himalaya house-of-rituals kim-ng-n-nails kim-ngan-nails koan-float lelie-massage les-visages linnaeusstraat linnaeusstraat-massage mahara mahara-holistic-lifestyle manman manman-beautycare massage massage-centrum massage-marin massage-salon massage-salon-oranje massage-ying massage-ying-ying massagehuys massagepraktij massagepraktijk-rust meng-si more nara-wellness nature-skins o-an-chi oasis-beauty oasis-beauty-club praktijk-rene praktijk-rene-wormhoudt rainbow raks-thai rebalance-massage rein-cityspa relax-lounge rituals royal-thai royal-thai-massage sai-thong sala-thai sala-thai-wellness salomao-junior salomao-junior-massage samila-spa sara-thai-spa saranya-wellness-beauty scent-of-bali seloca-massage shanghai shiatsu shiatsu-natuurlijk silk-touch siya-lymfe slikthai solstice spa springlet studio-martine studio-martine-lunshof studio-vera studio-vera-visser sunny-days sunny-days-chineese-massage tara-massage thai-spa thai-spa-nirvana thai-thara thailand the-city-street-spa the-spa tibet-massage tibetan tibetan-massage-therapy tibetan-wellness-massages tilly-s-nailstudio tokai tokai-spiritual-life-care ton-pho-thai ton-pho-thai-massage vanessa-nail-co-spa veranda veranda-wellness-spa weleda-city weleda-city-spa westerstraat westerstraat-massage wirawellness yi-zhen yi-zhen-massagesalon yin-tui-na yindee yindee-wellness-massage zen-massage',
    tanning: 'clubtan sun-city sunday-s sundays sunfit sunfit-beauty sunfit-beauty-care the-sunflower tropics zonnestudio zonnestudio-spring',
  },
  boutique: {
    yarnShop: 'yarnhugs',
  },
  brownBar: {
    coffeeBar: 'bica blend-coffee-and-wine caf-bica caf-koffiebar-osdorp cafe-bloemenmarkt koffie koffie-academie koffiebar',
  },
  coffeeBar: {
    coffeeBar: '4850 30ml akhi-n-friends al-ponte and-cakes at-parq back-to-black bakhuys bakkie-noord baskets bendito berry bertus biba bites black-gold bluey-s-coffee-kitchen blushing boes-beis brandmeesters brasserie-b-ton break broody-s bru bruno-s-and-tea bruno-s-coffee-and-tea buno buno-coffee buongiorno buongiorno-espressobar caf-bask-ts cafe-caribe cafe-ristretto caffe-il caffe-il-momento cakes canal-coffee-co cartel catcha ceo-bubble-tea chateau cheeky clapham clapham-speciality-coffee cleen-coffee-cakes cloud coffe-tales coffeblends coffee-and-cakes-singel coffee-and-kids coffee-bites coffee-break coffee-bru coffee-cakes coffee-company coffee-corner coffee-juices coffee-room coffee-star coffee-tales coffeecompany coffeeconcepts coffeemania coffeemania-artemis concerto concerto-koffie corner cotti-coffee crew-de-la-crema cups-chapters cups-chapters-cafe daily-grind dak-showroom de-boshalte de-hoek de-jonge-admiraal de-koffie-broeder de-koffie-salon de-koffiesalon de-markt de-wasserette district doppio-espresso dubble duivenhuis eskina-brasil eurosoft ferment-wine ferment-wine-coffee ferment-wine-coffee-bar filt first first-coffee five-ways five-ways-coffee footnote footnote-coffee fred-s-koffie fuku geitenboerderi geitenboerderij-ridammerhoeve gentle-place-coffee get-down get-down-to-it good-beans good-day-coffee goodnews gratitude gratitude-espresso greek-embassy guji guji-coffee happiness harmani harvey hoek hummingbird illy ipo-s-coffee-gallery ipo-s-gallery jardin jonge-admiraal juices kafenion karl-lagerfeld karl-lagerfeld-cafe kiem-lokaal koffie koffie-bar-prut koffie-broeder koffie-katoen koffie-salon koffie-zo koffiehuis koffiehuis-lamers koffiehuis-t koffiehuis-t-keldertje koffiesalon koffiespot latei li-s-house liever-hier lilo-s locals locals-coffee louffee lucy-s luma luuk-s luuk-s-coffee maracuy markt marvin max-eten melly-s melly-s-cookie-bar mina miro mlt-bakery mlt-bakery-coffee modestraat mokafe moods-coffee-corner moods-corner motion motion-coffee mundi naked-espresso nana nini-s nini-s-coffeebar noi nomos nook noon-coffee-culture noon-culture nu-koffie nu-koffie-delicatessen ooo-out-of-office ooo-out-of-office-coffee pancakehouse pancakehouse-upstairs panke pantopia patisserie-by-barbara podieum priesthood-coffee quartier quartier-putain ramon-s-coffee-kiosk ramon-s-kiosk recover reload reload-coffee rhumaa-cacao rhumaa-cacao-bar room sam-s-coffee sam-s-koffie scandinavian scandinavian-embassy school-of-life screaming shell skina social stadspaleis star starbucks-zuid stean-s-beans stones stones-cafe stroopist taal tazzina the-coffee-bridge the-coffee-district the-daily-grind the-greek-embassy the-school-of-life the-stroopist theetuin-t theetuin-t-einde toastable toki trakteren tula-cantina un-common vascobelo virus wandu westerperk westerperk-coffee-shop white-label-coffee ynk yusu zamalia zizou zizou-coffee zuivere-koffie',
    roastery: 'bocca-coffee-roasters bocca-roasters bunca coffeeroastery coffeeroastery-dacosta darras-coffee-roasters elevate-coffee-lab elevate-lab elk-roasters espressofabrie espressofabriek lot61-coffee-roasters lot61-roasters sango stooker stooker-roasting-company',
    warung: 'eethuis-warung eethuis-warung-switie',
  },
  deli: {
    grocery: 'bario-market',
    coffeeBar: 'buongiorno buongiorno-espresso-bar de-huismeesters hagen-espresso-bar huismeesters ikinari ikinari-coffee kaffa khaybar kota ky-klub kyo-klub oslo rum-baba sweet-art',
    drugstore: 'holland soulsisters the-soulsisters',
    teaShop: 'peperbol',
    cheeseShop: 'sjoerds-loekie',
  },
  eatery: {
    warung: '50-limapuluh benteng chinese chinese-indonesian-restaurant de-indo-van-jan-eef eethuis-frimangron eethuis-sie eethuis-sie-joe indo-van-jan queen-d sital-sranang waroeng waroeng-soerabaja warung-celebes warung-padi warung-redjo warung-redjo-kim-jane warung-swietie',
  },
  electronics: {
    phone: 'aria-mobile b-kes-phonefix bekes-phonefix casa-repair easytell gsm-020 gsm-king hodo-mobile king-mobile phone-repair rns-telecom',
    telecom: 'odido vodafone-ziggo vodafoneziggo',
  },
  famServices: {
    warung: 'moksi roti-roti toko-bersama',
  },
  minimarket: {
    greengrocer: 'alif pieperboetiek stadsmarkt stadsmarkt-de-pijp',
    bakery: 'flour-ish flour-ish-de-glutenvrije',
    tobacco: 'h h-shop java-markt last-station tabakshop-rex vape-tabacco',
    butcher: 'het-lange-mes lange-mes rief sara-supermarket-slagerij slagerij-rief slagerij-zagora zagora',
    cheeseShop: 'willicroft willicroft-vegan-kaaswinkel',
  },
  musicStore: {
    pianos: 'bart-boogaard bart-boogaard-piano-services',
    violins: 'simone simone-waterman-strijkstokken',
  },
  nuts: {
    candy: 'alsham-delights candy-corner candy-lab candy-pirates captain-candy het-oud-hollandsch junior-s kingdom-of-candy kingdom-of-sweets l-amor leonidas life-is-so life-is-so-sweet magic-mushroom oud-hollandsch papabubble-ii snoop sugar-shack sum-sum sweet-tree sweets-city the-candy-corner the-candy-lab the-junior-s',
    bakery: 'andere-koek bakkerij-andere-koek koekemannetje',
    pastryShop: 'arti-choc cup-a-la-cake martinez martinez-chocolade mr-nata polaberry puccini puccini-bomboni sea-salt sea-salt-chocolate sweet-atelier',
    iceCream: 'delicious dolce-gelato ice-4-you',
  },
  recordShop: {
    guitars: 'axe-palace casa-guitarra de-plug dijkman fern-s-guitars la-guitarra la-guitarra-buena plug sacksioni sacksioni-guitarshop sound-plaza string the-string',
    violins: 'bas-maas bas-maas-vioolbouw het-strijkkwartet r-sonance resonance strijkkwartet',
    pianos: 'bockting-piano bol-sanders clavis van-kerkwijk van-kerkwijk-piano-s',
    books: 'broekmans-van-poppel',
    instruments: 'hampe',
    drums: 'lidah-drums terpstra terpstra-muziek-drumland',
    synths: 'midi-amsterdam',
    brass: 'saxomania',
  },
  souvenir: {
    candy: 'kruithof-souvenirs',
  },
  stationery: {
    yarnShop: 'afstap breihoek de-afstap de-breihoek stephen stephen-penelope',
    souvenir: 'christmas christmas-palace',
    housewares: 'e-kramer',
    jeweller: 'het-stenen-tijdperk stenen',
    toys: 'louis louis-wittenburg witbaard witbaard-feestartikelen',
    discount: 'miniso sea-shepherd',
    boutique: 'popcult',
    variety: 'poppo',
    artSupplies: 'posthumus rip-van-winkel rip-van-winkel-s ru van-beek-art van-beek-art-supplies van-der-linde vlieger',
  },
  takeaway: {
    warung: 'chicken chicken-rotisserie-restaurant t-saotohuisje warung-baru warung-swietie warung-swietie-lelydorp',
  },
  toko: {
    warung: 'aarti2 afhaalcentrum afhaalcentrum-terang-boelan albina amoi aneka-rasa aries-noodles ayo-makan bali-brunch-82 bayu-jordaan blauw blue-pepper bojo bromo-indah cafe-amoi cafe-kadijk d-sa desa eethuis-parie exotique fook-long hap-li iboenda india-roti india-roti-room indonesia indonesia-indah indonesisch indonesisch-restaurant-betawi indrapura itu-indonesian-snacks jun kaf-kontrast kafe-kontrast kamasutra kartika koeah lalla-rookh long-pura made-s-warung makachi mama-makan manu-asian mari-rasa my-surinaamse-broodjes new-china-town new-draver old-soul omahe papa-aswa paranam proper proper-indofood puri-mas-indonesisch puspita ram-s-roti ricardo-s ron-gastrobar ron-gastrobar-indonesia roopram-roti roti rotishop-gieta sama-sebo sampurna sarinah-java sarinah-java-kitchen selera-anda senayan seth-takeout shanta-s-roti simran-s simran-s-afhaalhuis smeltkroes-2-0 smeltkroes-20 soenda-kelapa soenes-roti soenes-roti-bar-grill spang-makandra srikandi stick-up surikitchen surinaams surinaams-buffet tashi-deleg tastoeamsterda tastoeamsterdam the-old-soul tjon-express toko-bali toko-bayu toko-bersama toko-jai-mata toko-radja toko-restu toko-sinar-mas toko-sumatra toko-sumatra-deli tujuh-maret wan-pipel waroeng-adji warung-celebes warung-kamal warung-kamal-afhaalcentrum warung-marlon warung-mini warung-mini-van-wou warung-spang warungrahayu wenbo willie-wong yemaya-s-vegan yemaya-s-vegan-corner yogya yu-fung',
  },
};
