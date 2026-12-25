// Lane shopdata-20261217: the shops of the 2026-12-17 feedback triage (lane 2) as named regressions on the staged
// shop-templates extract (shopExtractStage.ts). `expect` is what the staged row must say; shopExtractStage.test.ts checks
// each, and scripts/retail-ground/stage-shop-fixes.ts prints them before and after.

export type NotePin = {
  note: string; place: string; pand: string;
  expect: {
    /** The drawn template (refine, trade or the row's own). */ template?: string;
    /** The lettered word (names map, else the row's). */ word?: string;
    /** The successor the default staleness tier draws ([template, word]). */ successor?: [string, string];
    /** No row on the pand. */ noRow?: true;
    /** One of the pand's unit words. */ unitWord?: string;
  };
};

const P = (id: string) => `NL.IMBAG.Pand.${id}`;
export const NOTE_PINS: readonly NotePin[] = [
  { note: '2d5109da', place: 'Flowers & Powers, De Clercqstraat 24-H', pand: P('0363100012156758'), expect: { successor: ['deli', 'STACKS DELI'] } },
  { note: '9d0e94b4', place: 'IJscuypje (pink logo), De Clercqstraat 30-H', pand: P('0363100012156077'), expect: { successor: ['coffeeshop', 'CHEECH CHONGS'] } },
  { note: 'ed8e0628', place: 'Bilder & de Clercq -> Fest, De Clercqstraat 44', pand: P('0363100012237236'), expect: { successor: ['furnishing', 'FEST WEST'] } },
  { note: '4c8f913e', place: 'Jan Pieter IJsje, Jan Pieter Heijestraat 117', pand: P('0363100012161535'), expect: { successor: ['gelato', 'JAN PIETER IJSJE'] } },
  { note: 'fc1fd29c', place: 'Ekoplaza (Marqt), Haarlemmerstraat 165', pand: P('0363100012169278'), expect: { word: '@ekoplaza' } }, // 2026-12-22: written as the Ekoplaza chain (shopNoteFixes.ts 186e6054)
  { note: 'd1ee9058', place: 'Cafe Binnenvisser, Bilderdijkstraat 36', pand: P('0363100012150852'), expect: { word: 'BINNENVISSER' } },
  // Not a duplicate in the sources: Foursquare lists STACH food at 52 and Stach Café at 56, both refreshed 2026-10/11.
  { note: '6a3bae59', place: 'Stach Café, Nieuwe Spiegelstraat 56 (beside STACH food at 52)', pand: P('0363100012177102'), expect: { template: 'stach' } },
  // markDuplicates skips chains: a second Wagamama row on Kleine-Gartmanplantsoen 26-28 beside the Max Euweplein 10 branch.
  { note: '6a3bae59', place: 'Wagamama duplicate, Kleine-Gartmanplantsoen (chain duplicate class)', pand: P('0363100012174384'), expect: { noRow: true } },
  { note: '91bd835d', place: 'Meneer van Galen (Jantje van Galen until 2026), Jan van Galenstraat 169', pand: P('0363100012143309'), expect: { word: 'MENEER VAN GALEN' } }, // licence of 2026-08-26 (shopNoteFixes.ts)
  { note: '62dfcbce', place: 'Balanz~S, Prinseneiland', pand: P('0363100012177384'), expect: { template: 'yoga', word: 'BALANZS' } },
  { note: '78ec4674', place: 'Nortvi, Runstraat 26-A', pand: P('0363100012173548'), expect: { template: 'bags' } },
  { note: '6bc0a2d5', place: 'Freitag, Runstraat 24-A', pand: P('0363100012174854'), expect: { template: 'bags' } },
  { note: 'ab430234', place: 'Simit Paleis, Postjesweg 103', pand: P('0363100012130557'), expect: { template: 'turkishBakery' } },
  // The pand's largest BAG unit (450 m2) is Blokker's: the row goes to it; Ram's Roti stays a unit, its word joined.
  { note: 'fd4b1574', place: "Ram's Roti West, Jan van Galenstraat 107", pand: P('0363100012064954'), expect: { word: 'BLOKKER', unitWord: "RAM'S ROTI" } },
];

/** The staleness rank's pins (shopStaleRank.ts): `top` true must rank within the review list's first 200, false must not
 *  (Foursquare refreshed WorkCycles at Lijnbaansgracht 32-B on 2026-09-05: note 596f6b58's doubt is answered "open"). */
export const STALE_NOTE_PINS: ReadonlyArray<{ note: string; place: string; pand: string; top: boolean }> = [
  { note: '2d5109da', place: 'Flowers & Powers, De Clercqstraat 24-H', pand: P('0363100012156758'), top: true },
  { note: '9d0e94b4', place: 'IJscuypje, De Clercqstraat 30-H', pand: P('0363100012156077'), top: true },
  { note: 'ed8e0628', place: 'Bilder & de Clercq, De Clercqstraat 44', pand: P('0363100012237236'), top: true },
  { note: '596f6b58', place: 'WorkCycles, Lijnbaansgracht 32-B', pand: P('0363100012168623'), top: false },
];
