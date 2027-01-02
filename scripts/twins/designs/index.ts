import {blasiusstraat} from './blasiusstraat.ts';
import {huidekoperstraat} from './huidekoperstraat.ts';
import {west1920s} from './west-1920s.ts';
import {rows1885} from './rows-1885-1928.ts';
import {nassaukade} from './nassaukade.ts';
import {nassaukade2} from './nassaukade-2.ts';
import {frederikHendrik} from './frederik-hendrik.ts';
import {weteringschans} from './weteringschans.ts';
import {vondelstraat} from './vondelstraat.ts';
import {rows1920to1939} from './rows-1920-1939.ts';
import {rows1875to1934} from './rows-1875-1934.ts';
import {admiraalMarnix} from './admiraal-marnix.ts';
import {dike} from './dike.ts';
import {cornelisAnthonisz} from './cornelis-anthonisz.ts';
import {cornelisAnthonisz2, cornelisPair} from './cornelis-anthonisz-2.ts';
import {cornelisCorners} from './cornelis-corners.ts';
import {churchillLaan} from './churchill-laan.ts';
import {nicolaasMaes} from './nicolaas-maes.ts';
import {sarphatipark} from './sarphatipark.ts';
import {valeriusstraat} from './valeriusstraat.ts';
import {plantageMuidergracht} from './plantage-muidergracht.ts';
import {plantage} from './plantage.ts';
import {ruysdaelkade} from './ruysdaelkade.ts';
import {lennepstraat} from './lennepstraat.ts';
import {plantageMuidergracht2} from './plantage-muidergracht-2.ts';
import {vrijheidslaan} from './vrijheidslaan.ts';
import {dacosta} from './dacosta.ts';
import {dacostaEnds} from './dacosta-ends.ts';
import {dacostaNeighbours} from './dacosta-neighbours.ts';
import {bilderdijk} from './bilderdijk.ts';
import {lennepkade} from './lennepkade.ts';
import {lennepkade2} from './lennepkade-2.ts';
import {lennepkade3} from './lennepkade-3.ts';
import {lennepkade4} from './lennepkade-4.ts';
import {tweedeConstantijn} from './tweede-constantijn.ts';
import {tweedeConstantijn2} from './tweede-constantijn-2.ts';
import {tweedeConstantijn3} from './tweede-constantijn-3.ts';
import {hobbemakade} from './hobbemakade.ts';
import {hobbemakade2} from './hobbemakade-2.ts';
import {hobbemakade3} from './hobbemakade-3.ts';
import {vondelRow} from './vondel-row.ts';
import {vondelRow2} from './vondel-row-2.ts';
import {vondelRow3} from './vondel-row-3.ts';
import {lennepkade5} from './lennepkade-5.ts';
import {vermeer} from './vermeer.ts';
import {vermeer2} from './vermeer-2.ts';
import {vermeer3} from './vermeer-3.ts';
import {vermeer4} from './vermeer-4.ts';
import {visscher4} from './visscher-4.ts';
import {visscher5} from './visscher-5.ts';
import {visscher6} from './visscher-6.ts';
import {visscher7} from './visscher-7.ts';
import {dacostaRow} from './dacosta-row.ts';
import {unitOf, type Design, type Paint} from '../house.ts';
import {pairOfLines, unitOfLine, type LineHouse} from '../line.ts';

/** Every design, by the street of its first house. */
export const designs: Design[] = [...blasiusstraat, ...huidekoperstraat, ...west1920s, ...rows1885, ...rows1920to1939, ...rows1875to1934, ...admiraalMarnix, ...dike, ...churchillLaan, ...vrijheidslaan, ...nicolaasMaes, ...sarphatipark, ...valeriusstraat, ...plantageMuidergracht, ...plantageMuidergracht2, ...plantage, ...ruysdaelkade, ...lennepstraat, ...dacosta, ...dacostaEnds, ...dacostaNeighbours, ...bilderdijk, ...dacostaRow, ...lennepkade, ...lennepkade2, ...lennepkade3, ...lennepkade4, ...lennepkade5, ...vermeer, ...vermeer2, ...vermeer3, ...vermeer4, ...visscher4, ...visscher5, ...visscher6, ...visscher7, ...tweedeConstantijn, ...tweedeConstantijn2, ...tweedeConstantijn3, ...hobbemakade, ...hobbemakade2, ...hobbemakade3, ...vondelRow, ...vondelRow2, ...vondelRow3];
/** Houses written as one line of the row kits. */
export const lines: LineHouse[] = [...nassaukade, ...nassaukade2, ...frederikHendrik, ...weteringschans, ...vondelstraat, ...cornelisAnthonisz, ...cornelisAnthonisz2, ...cornelisCorners];

/** Metres of street wall: the front, and the walls round its corner. */
const wallOf = (d: Design): number => d.W + Object.keys(d.outline?.draw ?? {}).reduce((m, k) => { const r = d.outline!.ring, a = r[+k], b = r[(+k + 1) % r.length]; return m + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0);

/** What place.ts and the tests need of a design, however it is written. */
export interface Made {id: string; W: number; deep: number; grounds: string[]; /** how many street walls it has, or house fronts side by side; long walls count for one every nine metres */ fronts: number; /** its roof edge over the pavement */ high: () => number; unit: (ground: string, mirror?: boolean, paint?: Paint) => ReturnType<typeof unitOf>}
export const made: Made[] = [
  ...designs.map((d): Made => ({id: d.id, W: d.W, deep: d.deep ?? 11, grounds: Object.keys(d.grounds), fronts: d.fronts ?? Math.max(1, Math.round(wallOf(d) / 9)), high: () => +(d.e - (d.base ?? 0)).toFixed(2), unit: (g, m, paint) => unitOf(d, g, m, paint)})),
  ...lines.map((d): Made => ({id: d.id, W: d.W, deep: d.deep ?? 11.5, grounds: ['home'], fronts: d.side ? Math.max(2, Math.round((d.W + (d.deep ?? 11.5)) / 9)) : 1, high: () => d.line.e, unit: (_g, m, paint) => unitOfLine(d, m, paint)})),
  {id: 'cornelis-pair', W: cornelisPair[0].W + cornelisPair[1].W, deep: 11.5, grounds: ['home'], fronts: 2, high: () => Math.max(...cornelisPair.map(q => q.line.e)), unit: (_g, m, paint) => pairOfLines(...cornelisPair, m, paint)},
];
