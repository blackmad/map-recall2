// Shops on five hand-made streets (Javastraat, Eerste Constantijn Huygensstraat, Van Baerlestraat, Ceintuurbaan,
// Willemsparkweg; 2026-12-26)
// that the extract did not know, so the game would have drawn a nameless front with chance goods. Each street photo was
// looked at. More shops on these streets are in shopNoteFixesNoRow.ts. An empty word: the name stands on the same shop's other house, or none can be read.
import type { NoteFix } from './shopNoteFixes.js';

const P = (id: string) => `NL.IMBAG.Pand.0363100${id}`;
const FOUND: ReadonlyArray<{ place: string; pand: string; template: string; word: string; at: [number, number]; why: string }> = [
  { place: 'Ceintuurbaan 141', pand: P('012153089'), template: 'beautySalon', word: 'HIMA ICE BATH', at: [4.893393, 52.353232], why: 'sign "Hima..." on the glass, photo July 2025; Foursquare "Hima Ice Bath", October 2026' },
  { place: 'Ceintuurbaan 254', pand: P('012166107'), template: 'gallery', word: 'GALERIE MODERN', at: [4.889968, 52.352497], why: 'sign, photo July 2025; Foursquare "Galerie Modern", 254 H' },
  { place: 'Eerste Constantijn Huygensstraat 13A', pand: P('012157207'), template: 'eatery', word: 'LINGUINI', at: [4.874324, 52.365173], why: 'name in script on the glass and awning, photo July 2025; Foursquare "Linguini West", November 2026' },
  { place: 'Van Baerlestraat 130', pand: P('012160498'), template: 'musicStore', word: 'BUFFET CRAMPON', at: [4.880615, 52.354918], why: 'sign of the clarinet maker, photo July 2025' },
  { place: 'Van Baerlestraat 63', pand: P('012156833'), template: 'office', word: 'PRO_JOB', at: [4.881026, 52.355017], why: 'sign, photo July 2025' },
  { place: 'Van Baerlestraat 65', pand: P('012163472'), template: 'office', word: 'HOUSE OF CAREERS', at: [4.881062, 52.354966], why: 'sign, photo July 2025' },
  { place: 'Willemsparkweg 117', pand: P('012237307'), template: 'secondHand', word: 'BECKER ANTIQUES', at: [4.872959, 52.356528], why: 'sign, photo July 2025; Foursquare June 2026' },
  { place: 'Willemsparkweg 134', pand: P('012165267'), template: 'boutique', word: 'THALIANS', at: [4.871841, 52.356423], why: 'sign, photo July 2025' },
  { place: 'Willemsparkweg 159', pand: P('012159568'), template: 'famGoods', word: 'WYNIA', at: [4.87103, 52.355965], why: 'sign "Wynia Amsterdam", photo July 2025; what it sells cannot be read' },
  { place: 'Willemsparkweg 168', pand: P('012235930'), template: 'beautySalon', word: 'SOAP BEAUTY', at: [4.870337, 52.356051], why: 'sign "Soap. beauty: treatments, injectables, skin therapy", photo July 2025' },
  { place: 'Willemsparkweg 166', pand: P('012236904'), template: 'beautySalon', word: 'LAKWERK', at: [4.87036, 52.356108], why: 'Foursquare "Lakwerk Oud Zuid" (nails), December 2025; no name on the glass, photo July 2025' },
  { place: 'Willemsparkweg 179', pand: P('012161826'), template: 'boutique', word: '', at: [4.870403, 52.355835], why: 'two windows with dresses, "new collection", no readable name, photo July 2025' },
  { place: 'Willemsparkweg 218', pand: P('012152519'), template: 'estateAgent', word: 'VOOGD', at: [4.868175, 52.355427], why: 'awning "Voogd Makelaardij", photo July 2025' },
  { place: 'Willemsparkweg 213', pand: P('012233412'), template: 'hairdresser', word: 'BIASA', at: [4.868782, 52.355396], why: 'sign "Biasa Coiffures", photo July 2025' },
  { place: 'Willemsparkweg 39', pand: P('012166025'), template: 'boutique', word: '', at: [4.876516, 52.357498], why: 'Suitsupply runs on from no. 37, which carries the name, photo July 2025; Foursquare September 2026' },
  { place: 'Willemsparkweg 37-41', pand: P('012152836'), template: 'boutique', word: 'SUITSUPPLY', at: [4.876428, 52.357474], why: 'sign, photo July 2025; Foursquare September 2026' },
  { place: 'Willemsparkweg 38', pand: P('012162839'), template: 'boutique', word: 'SUITSUPPLY', at: [4.876384, 52.357658], why: 'sign, photo July 2025; Foursquare "Suitsupply Maatwerk", May 2026' },
  { place: 'Willemsparkweg 7', pand: P('012166553'), template: 'furnishing', word: '', at: [4.878128, 52.357936], why: 'sofa and lamps in the window, photo July 2025; Foursquare "Edha Interieur" at no. 9, July 2026' },
  { place: 'Willemsparkweg 30', pand: P('012164761'), template: 'hairdresser', word: '', at: [4.876733, 52.357753], why: 'listed as Salon B; the name in the porch cannot be read on the street photo' },
  { place: 'Willemsparkweg 68', pand: P('012165368'), template: 'hairdresser', word: 'MENSPIRE', at: [4.874981, 52.357274], why: 'sign, photo July 2025; Foursquare November 2026' },
  { place: 'Willemsparkweg 73', pand: P('012157377'), template: 'brownBar', word: 'CAFE GRUTER', at: [4.874951, 52.35698], why: 'sign "Café Gruter", photo July 2025; Foursquare November 2026 and osm list it as a pub' },
  { place: 'Willemsparkweg 77', pand: P('012233599'), template: 'furnishing', word: 'ARGWONEN', at: [4.874636, 52.356837], why: 'sign "Argwonen, home decoration", photo July 2025' },
];
export const FIVE_STREETS_FIXES: readonly NoteFix[] = FOUND.map(f => ({ note: 'five-streets-20261226', place: f.place, pand: f.pand, why: f.why, row: { template: f.template, word: f.word, at: f.at } }));
