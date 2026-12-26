// Shop fronts in hand-made blocks that had no shop in the extract at all, so the game drew a nameless one with goods by
// chance (Prins Hendrikkade 99 and 100, Haarlemmerdijk 35: picture check 2026-12-26). 144 fronts were like that; these are
// the ones whose shop a sign on a street photo or a fresh listing at that very house number names. Each photo was looked
// at. An empty word: the name stands on the same shop's other house, or the chain names itself. `npm run
// check:nameless-bays` counts the rest and lets the number only fall.
import type { NoteFix } from './shopNoteFixes.js';

const P = (id: string) => `NL.IMBAG.Pand.0363100${id}`;
const FOUND: ReadonlyArray<{ place: string; pand: string; template: string; word: string; at: [number, number]; why: string }> = [
  { place: 'Bilderdijkstraat 124', pand: P('012155418'), template: 'wineShop', word: 'DIRCK III', at: [4.871209, 52.368281], why: 'sign, photo July 2025; Foursquare June 2026' },
  { place: 'Bilderdijkstraat 153', pand: P('012167243'), template: 'wineShop', word: 'PETIT CELLER', at: [4.871756, 52.368178], why: 'sign, photo July 2025; Foursquare February 2026' },
  { place: 'Bilderdijkstraat 201', pand: P('012161613'), template: 'hairdresser', word: 'FRESH', at: [4.872963, 52.366439], why: 'sign "Fresh Hair Cut", photo July 2025' },
  { place: 'Bilderdijkstraat 144', pand: P('012236881'), template: 'boutique', word: 'CORTAZU', at: [4.871474, 52.367897], why: 'sign, photo July 2025; the shop runs on into the next house' },
  { place: 'Jan Evertsenstraat 43', pand: P('012091079'), template: 'bike', word: '', at: [4.856104, 52.370906], why: 'Foursquare "Lechkar Rijwielen", July 2025; its name stands on the next house' },
  { place: 'Jan Evertsenstraat 84', pand: P('012126326'), template: 'bike', word: 'BIKE STATION', at: [4.854218, 52.370858], why: 'sign, photo September 2025' },
  { place: 'Jan Evertsenstraat 140', pand: P('012140699'), template: 'takeaway', word: 'CIGKOFTEM', at: [4.85145, 52.370381], why: 'sign, photo September 2025; Foursquare July 2026' },
  { place: 'Jan Pieter Heijestraat 104', pand: P('012237175'), template: 'florist', word: 'MIDI FLOWER', at: [4.863396, 52.363426], why: 'sign "Bloemen & Planten", photo June 2025; Foursquare September 2026' },
  { place: 'Jan Pieter Heijestraat 106', pand: P('012237320'), template: 'florist', word: '', at: [4.863412, 52.363401], why: 'sign "Boeketten, Bloem-, Bruids- & Rouwwerk", photo June 2025; the same florist as 104' },
  { place: 'Javastraat 99', pand: P('012138717'), template: 'eatery', word: 'LA FUCINA', at: [4.936072, 52.36386], why: 'sign, photo 2025; Foursquare November 2026' },
  { place: 'Overtoom 83', pand: P('012157398'), template: 'apotheek', word: 'WITTOP KONING', at: [4.875751, 52.362711], why: 'sign, photo July 2025; Foursquare July 2026' },
  { place: 'Admiraal de Ruijterweg 139', pand: P('012159145'), template: 'apotheek', word: 'DE RUYTER APOTHEEK', at: [4.858717, 52.37362], why: 'sign, photo July 2025' },
  { place: 'Beethovenstraat 110', pand: P('012140839'), template: 'hema', word: '', at: [4.876615, 52.346615], why: 'sign, photo July 2025' },
  { place: 'De Clercqstraat 29', pand: P('012166685'), template: 'hairdresser', word: 'YENTL', at: [4.871619, 52.37106], why: 'sign "Yentl Hair Store", photo July 2025' },
  { place: 'De Clercqstraat 23', pand: P('012571959'), template: 'sportsShop', word: 'SNOWBOARD & SKI', at: [4.872782, 52.371375], why: 'sign, photo July 2025' },
  { place: 'De Clercqstraat 41', pand: P('012236836'), template: 'ah', word: '', at: [4.871099, 52.370993], why: 'sign and doors, photo July 2025' },
  { place: 'De Clercqstraat 39', pand: P('012237291'), template: 'ah', word: '', at: [4.871193, 52.371014], why: 'sign, photo July 2025: the same Albert Heijn as 41' },
  { place: 'De Clercqstraat 37', pand: P('012236194'), template: 'ah', word: '', at: [4.871268, 52.371031], why: 'sign, photo July 2025: the same Albert Heijn as 41' },
  { place: 'De Clercqstraat 52', pand: P('012237383'), template: 'hotel', word: 'ALP HOTEL', at: [4.869895, 52.370958], why: 'sign, photo June 2025' },
  { place: 'De Clercqstraat 61', pand: P('012236121'), template: 'beautySalon', word: 'STYLISH BEAUTY', at: [4.869528, 52.370638], why: 'sign, photo June 2025' },
  { place: 'De Clercqstraat 69', pand: P('012236266'), template: 'tattoo', word: 'TATTOO CLUB', at: [4.869191, 52.370563], why: 'sign "Amsterdam Tattoo Club", photo June 2025; Foursquare' },
  { place: 'De Clercqstraat 98', pand: P('012085453'), template: 'dentalClinic', word: 'TANDARTSPRAKTIJK', at: [4.866951, 52.370301], why: 'sign, photo June 2025' },
  { place: 'Haarlemmerdijk 27', pand: P('012177503'), template: 'boutique', word: 'HOENSON', at: [4.888366, 52.381935], why: 'sign, photo July 2025; the shop runs on into number 29' },
  { place: 'Haarlemmerdijk 23', pand: P('012177501'), template: 'chocolatier', word: 'JORDINO', at: [4.888461, 52.381883], why: 'sign, photo July 2025; Foursquare September 2026' },
  { place: 'Haarlemmerdijk 35', pand: P('012167805'), template: 'coffeeBar', word: 'THE SUN OF LISBON', at: [4.888182, 52.382042], why: 'sign, photo July 2025, beside its neighbour Mr Nata' },
  { place: 'Haarlemmerstraat 57', pand: P('012179578'), template: 'boutique', word: 'ELLA BRAUN', at: [4.892928, 52.379893], why: 'sign, photo June 2025' },
  { place: 'Haarlemmerstraat 60', pand: P('012175206'), template: 'eatery', word: 'FRATELLINI', at: [4.892285, 52.380236], why: 'sign "Fratellini Amsterdam, focaccia\'s", photo June 2025' },
  { place: 'Kinkerstraat 208', pand: P('012160871'), template: 'etos', word: '', at: [4.866537, 52.365824], why: 'sign, photo 2025; Foursquare November 2026' },
  { place: 'Kinkerstraat 49', pand: P('012157926'), template: 'tailor', word: 'EXCELLENT', at: [4.873992, 52.367674], why: 'sign "Excellent Tailor & Dry Cleaning", photo July 2025' },
  { place: 'Maasstraat 7', pand: P('012148524'), template: 'petShop', word: 'DOGSTYLE', at: [4.895403, 52.347631], why: 'sign, photo July 2025; Foursquare June 2025' },
  { place: 'Maasstraat 17', pand: P('012065792'), template: 'dentalClinic', word: 'TANDARTSPRAKTIJK', at: [4.895364, 52.347362], why: 'sign "Tandartspraktijk Maasstraat", photo July 2025; Foursquare August 2026' },
  { place: 'Marathonweg 9', pand: P('012070983'), template: 'hairdresser', word: 'RUDY\'S', at: [4.861149, 52.348463], why: 'sign "Rudy\'s Hairfashion", photo July 2025' },
  { place: 'Nieuwe Hoogstraat 4', pand: P('012182325'), template: 'homeShop', word: 'CASITA CASITO', at: [4.899296, 52.370811], why: 'sign, photo July 2025; Foursquare May 2026' },
  { place: 'Oude Doelenstraat 12', pand: P('012178827'), template: 'minimarket', word: 'SUPERMARKET', at: [4.896499, 52.371579], why: 'sign, photo January 2025' },
  { place: 'Overtoom 266', pand: P('012094328'), template: 'gallery', word: 'EXCELLIJST', at: [4.86922, 52.361296], why: 'sign "Excellijst Lijstenmakerij" (picture framer), photo July 2025; Foursquare June 2026' },
  { place: 'Overtoom 272', pand: P('012159328'), template: 'daycare', word: 'COWBOYS & INDIANA', at: [4.869031, 52.361249], why: 'sign "kinderdagverblijf", photo July 2025' },
  { place: 'Overtoom 520', pand: P('012087367'), template: 'veterinary', word: 'DIERENKLINIEK', at: [4.858774, 52.35877], why: 'Foursquare "Dierenkliniek Overtoom", 518-520, November 2026' },
  { place: 'Overtoom 476', pand: P('012162631'), template: 'minimarket', word: '', at: [4.860928, 52.359333], why: 'Foursquare "Avondwinkel Overtoom", 476-478, August 2026; its name stands on 478' },
  { place: 'Ceintuurbaan 111', pand: P('012166861'), template: 'takeaway', word: 'GREENDAY', at: [4.89236, 52.353095], why: 'sign, photo July 2025; the shop runs on into the next house' },
  { place: 'Vijzelgracht 19', pand: P('012168502'), template: 'apotheek', word: 'ALPHEGA APOTHEEK', at: [4.891712, 52.361571], why: 'sign, photo July 2025; Foursquare July 2026' },
  { place: 'Prins Hendrikkade 100', pand: P('012171922'), template: 'minimarket', word: 'MINI SHOP', at: [4.902987, 52.375724], why: 'sign "Mini Shop & Liquor Store Bella Bella", photo January 2025' },
  { place: 'Prins Hendrikkade 99', pand: P('012182600'), template: 'souvenir', word: 'LUXOR BAZAR', at: [4.903037, 52.375869], why: 'sign "Luxor Bazar, Souvenirs, Wine", photo January 2025; Foursquare May 2026' },
];
export const NO_ROW_FIXES: readonly NoteFix[] = FOUND.map(f => ({ note: 'no-row-20261226', place: f.place, pand: f.pand, why: f.why, row: { template: f.template, word: f.word, at: f.at } }));
