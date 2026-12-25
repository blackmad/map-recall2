/**
 * The size an inventory tree is drawn at: what the laser survey measured (crownMeasure.ts), kept to what the city's list
 * says. The survey was flown around 2020 to 2022 without leaves, and sees the highest branch over a stem, whoever's it is.
 *
 * Over the city its tops lie under the middle of the city's own classes, 1.7 m for small trees to 3.3 m for tall ones: twigs give
 * no return, and trees grew. `grown` takes that out, and a tree stays within SLACK_M of its class. A crown keeps its proportions.
 *
 *  - The list has a height class: a measured top within OUT_M of it is taken. A higher one is a neighbour's crown
 *    reaching over, a lower one a tree pruned or replaced since: both get the class.
 *  - No class, planted since the survey: a young tree, by its age.
 *  - No class, older: the measured top; nothing seen there means a small tree.
 */
import { heightClassRange } from './treeShape.ts';

export interface SizedTree { height: number | null; heightClass?: string | null; planted?: number | null; type?: string | null }
/** `w` is the crown width in leaf, metres; absent where it was not measured. `from` says where the height comes from. */
export interface TreeSize { h: number; w?: number; from: 'measured' | 'class' | 'age' | 'recorded' | 'unseen' }

export const OUT_M = 3;
/** The laser's top to today's height: fits the median of every class (b 5.8 → 7.5 … f 17.7 → 20.2, g 23.9 → 26.7). */
export const grown = (top: number): number => 1.06 * top + 1.4;
export const SLACK_M = 1.5;
export const SURVEYED = 2020;
/** A planted street tree is 3 to 4 m tall and gains about 45 cm a year at first (known heights by planting year agree: 4.5 m median after 4 years, 7.5 m after 8). */
export const youngHeight = (age: number): number => 3.4 + 0.45 * Math.max(0, age);
const UNSEEN = 4.5, r1 = (v: number) => Math.round(v * 10) / 10;

/** `crown`: measured [top, width] or null where nothing tall stood. `inLeaf`: how much wider the species is in leaf than the survey saw it. */
export function treeSize(t: SizedTree, crown: readonly [number, number | null] | null | undefined, inLeaf: number, year: number): TreeSize {
  const range = heightClassRange(t.heightClass), young = (t.planted ?? 0) >= SURVEYED;
  const measured = (h: number, [top, w]: readonly [number, number | null]): TreeSize => (w === null ? { h: r1(h), from: 'measured' } : { h: r1(h), w: r1((w / top) * inLeaf * h), from: 'measured' });
  if (range) {
    if (!young && crown && crown[0] >= range[0] - OUT_M && crown[0] <= range[1] + OUT_M) return measured(Math.min(range[1] + SLACK_M, Math.max(range[0] - SLACK_M, grown(crown[0]))), crown);
    const mid = range[0] === 2 ? 4.5 : Math.min(27, (range[0] + range[1]) / 2);
    return { h: r1(crown && crown[0] < range[0] ? range[0] : mid), from: 'class' };
  }
  if (t.height) return { h: r1(t.height), from: 'recorded' };
  if (young) return { h: r1(youngHeight(year - t.planted!)), from: 'age' };
  return crown ? measured(grown(crown[0]), crown) : { h: UNSEEN, from: 'unseen' };
}
