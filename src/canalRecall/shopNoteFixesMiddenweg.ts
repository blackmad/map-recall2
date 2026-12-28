// Shops on the Middenweg between the Ringdijk and the tram stop (2026-12-28) whose tenant was missing or had moved, each checked against
// the street photo of June 2025 and newer listings. An empty word: the name stands on the same shop's other front, or none can be read.
import type { NoteFix } from './shopNoteFixes.js';

const P = (id: string) => `NL.IMBAG.Pand.0363100${id}`;
const FOUND: ReadonlyArray<{ no: string; pand: string; template: string; word: string; at: [number, number]; why: string }> = [
  { no: '5', pand: P('012153661'), template: 'bike', word: '', at: [4.928796, 52.355018], why: 'Blokker has gone; no name on the grey front, a bicycle in the window, next to Fiets + Meer (photo June 2025)' },
  { no: '9', pand: P('012070411'), template: 'variety', word: '@pipoos', at: [4.92887, 52.354974], why: 'Pipoos, which has both canopied fronts (Foursquare "Pipoos", Middenweg 9H, October 2026); its red letters stand over the door of no. 9 on the photo of June 2025' },
  { no: '13-17', pand: 'w278611017', template: 'homeShop', word: '@dille-and-kamille', at: [4.92902, 52.354905], why: 'Dille & Kamille opened its fourth Amsterdam shop at Middenweg 15-17 in 2026 (retailtrends.nl; Foursquare September 2026); the front was boarded up on the photo of June 2025' },
  { no: '14-16', pand: P('012161043'), template: 'variety', word: '50|50 STORE', at: [4.928751, 52.354756], why: 'sign "50|50 budgetstore" of the Salvation Army, photo June 2025; the bicycle shop is at no. 3' },
  { no: '20', pand: P('012236330'), template: 'vacant', word: '', at: [4.92887, 52.354671], why: 'MS Mode has gone; new building, "te huur" on the glass, photo June 2025' },
  { no: '24', pand: P('012235955'), template: 'beautySalon', word: '', at: [4.92903, 52.354536], why: "the second front of Sunday's, whose sign runs over both houses, photo June 2025" },
  { no: '27', pand: P('012152998'), template: 'fitness', word: 'PLTS', at: [4.929343, 52.354713], why: 'sign of the pilates studio on both of its fronts, photo June 2025; Foursquare October 2026' },
  { no: '39', pand: P('012160031'), template: 'boutique', word: 'DE KLAPROOS', at: [4.92965, 52.354535], why: 'the red awning of De Klaproos runs over nos. 39 and 41, both lettered, photo June 2025' },
  { no: '40-42', pand: P('012076072'), template: 'toyShop', word: 'DAM FEESTARTIKELEN', at: [4.929689, 52.354157], why: 'party goods; it was filed as a brown bar by the word "feest" (sign, photo June 2025; Foursquare March 2026)' },
  { no: '45', pand: P('012162613'), template: 'deli', word: 'GASTROVINO', at: [4.929801, 52.354385], why: 'sign, photo June 2025; catering licence from November 2025; Gewoon Kaas has gone' },
  { no: '53', pand: P('012165304'), template: 'lighting', word: 'LICHT EN WONEN', at: [4.930069, 52.354215], why: 'sign "Licht en Wonen Amsterdam", photo June 2025; Scheltinga has the third house' },
  { no: '53A', pand: P('012062610'), template: 'lighting', word: '', at: [4.930129, 52.354187], why: 'the second window of Licht en Wonen, under a lampshade for a canopy, photo June 2025' },
  { no: '55', pand: P('012154368'), template: 'sla', word: 'SLA', at: [4.930341, 52.354078], why: 'Foursquare "SLA", Middenweg 55, October 2026; the listing had a chain without a name' },
];
export const MIDDENWEG_FIXES: readonly NoteFix[] = FOUND.map(f => ({ note: 'middenweg-20261228', place: `Middenweg ${f.no}`, pand: f.pand, why: f.why, row: { template: f.template, word: f.word, at: f.at }, refine: f.template }));
