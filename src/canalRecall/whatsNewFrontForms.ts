/**
 * Reading a What's New picture before it is published: a reader fills in one form per house front (what the game shows,
 * what the street photo shows there), and the rules here turn the forms into named faults a person can check.
 *
 * It never says whether a picture is good. A reviewer asked for a verdict raised false alarms on 6 of 14 good pictures
 * (22 Dec 2026), and a reader asked for "any faults" missed four of David's five on 26 Dec; the same reader filling in
 * forms found four of the five, and three in four of the 48 things it named were right. So the reader only measures and names, and this file decides.
 */
export type Seen = 'yes' | 'no' | 'unseen';

export interface FrontForm {
  id: string;
  /** False for stalls, sheds, bridges and other things that are no house. */
  building: boolean;
  /** Edges of the front, percent of the picture's width. */
  x0: number; x1: number;
  /** Left edge of the leftmost and right edge of the rightmost window of one upper row; null when not to be seen squarely. */
  upperX: [number, number] | null;
  /** Any window or door in this wall, in the game. */
  windows: boolean;
  /** Window columns of an upper floor, null when it can't be counted. */
  columnsGame: number | null; columnsPhoto: number | null;
  signGame: string; signPhoto: string;
  goodsGame: string; usePhoto: string;
  /** Is the business or home in the game the same kind as in the photo? */
  sameUse: Seen;
  photoMatch: 'sure' | 'maybe' | 'none';
  /** Are this front's windows centred on it in the photo? */
  photoCentred: Seen;
  /** Strips or panels that look like filler, and broken or missing big parts; `inPhoto`: does the photo have the same? */
  strips: { what: string; inPhoto: Seen }[];
  odd: { what: string; inPhoto: Seen }[];
  /** What the game shows at four places looked at one by one: bars over a door, dark boards, flat doors, the roof edge at the joint. Reads before 1 January 2027 lack it. */
  details?: { what: string; inPhoto: Seen }[];
}
export interface PictureForm { pic: string; fronts: FrontForm[]; objects: string[] }

export type FaultKind = 'blank wall' | 'off centre' | 'window count' | 'wrong use' | 'wrong name' | 'strip' | 'broken or missing' | 'detail' | 'object';
export interface PictureFault { kind: FaultKind; where: string; what: string }

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const SEEN = ['yes', 'no', 'unseen'], MATCH = ['sure', 'maybe', 'none'];

/** What is wrong with a reader's file, in words the reader can act on; empty when it can be judged. */
export function formProblems(json: unknown): string[] {
  if (!Array.isArray(json)) return ['the file must be a list of pictures'];
  const out: string[] = [];
  json.forEach((p, i) => {
    if (!isObject(p) || typeof p.pic !== 'string' || !Array.isArray(p.fronts) || !Array.isArray(p.objects)) { out.push(`picture ${i + 1}: needs pic, fronts and objects`); return; }
    p.fronts.forEach((f, k) => {
      const at = `${p.pic as string}, front ${k + 1}`;
      if (!isObject(f)) { out.push(`${at}: not a form`); return; }
      const bad = (field: string, want: string): void => { out.push(`${at}: ${field} must be ${want}`); };
      for (const s of ['id', 'signGame', 'signPhoto', 'goodsGame', 'usePhoto']) if (typeof f[s] !== 'string') bad(s, 'text');
      for (const b of ['building', 'windows']) if (typeof f[b] !== 'boolean') bad(b, 'true or false');
      for (const n of ['x0', 'x1']) if (typeof f[n] !== 'number' || (f[n] as number) < 0 || (f[n] as number) > 100) bad(n, 'a percent, 0 to 100');
      if (typeof f.x0 === 'number' && typeof f.x1 === 'number' && f.x1 <= f.x0) bad('x1', 'right of x0');
      if (f.upperX !== null && !(Array.isArray(f.upperX) && f.upperX.length === 2 && f.upperX.every(v => typeof v === 'number'))) bad('upperX', '[left, right] or null');
      for (const c of ['columnsGame', 'columnsPhoto']) if (f[c] !== null && typeof f[c] !== 'number') bad(c, 'a number or null');
      for (const s of ['sameUse', 'photoCentred']) if (!SEEN.includes(f[s] as string)) bad(s, SEEN.join(', '));
      if (!MATCH.includes(f.photoMatch as string)) bad('photoMatch', MATCH.join(', '));
      for (const l of ['strips', 'odd', ...(f.details === undefined ? [] : ['details'])]) if (!Array.isArray(f[l]) || !(f[l] as unknown[]).every(x => isObject(x) && typeof x.what === 'string' && SEEN.includes(x.inPhoto as string))) bad(l, 'a list of {what, inPhoto}');
    });
  });
  return out;
}

/** A front narrower than this (percent of the picture) can't be judged on its windows. */
export const MIN_BLANK_WIDTH = 3, MIN_BLANK_CUT = 10;
/** Off centre: one margin twice the other, and the difference at least a tenth of the front. */
export const OFF_CENTRE = { ratio: 2, share: 0.1 };

export function offCentre(f: Pick<FrontForm, 'x0' | 'x1' | 'upperX'>): { left: number; right: number } | null {
  // A front cut by the picture's edge has no margin to measure there.
  if (!f.upperX || f.x0 <= 1 || f.x1 >= 99) return null;
  const width = f.x1 - f.x0, left = (f.upperX[0] - f.x0) / width, right = (f.x1 - f.upperX[1]) / width;
  // Windows outside their own front: the reader measured two different heights.
  if (left < -0.02 || right < -0.02) return null;
  const small = Math.max(0.01, Math.min(left, right)), large = Math.max(left, right);
  return large - small >= OFF_CENTRE.share && large >= OFF_CENTRE.ratio * small ? { left, right } : null;
}

const letters = (s: string): string => s.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
const readable = (s: string): boolean => letters(s).length >= 3 && !/unread|part(ly|ial)|illegible|none/i.test(s);
/** Two readings of one sign: a longer reading (with a slogan or the trade) counts as the same name. */
export function sameName(a: string, b: string): boolean {
  const x = letters(a), y = letters(b);
  return x.includes(y) || y.includes(x) || a.toLowerCase().split(/[^\p{L}\p{N}]+/u).some(w => w.length >= 4 && y.includes(letters(w)));
}

export function findFaults(form: PictureForm): PictureFault[] {
  const out: PictureFault[] = [];
  const pc = (v: number): string => `${Math.round(v * 100)} %`;
  for (const f of form.fronts) {
    const where = `${f.id} (${Math.round(f.x0)}-${Math.round(f.x1)} % from the left)`;
    const add = (kind: FaultKind, what: string): void => { out.push({ kind, where, what }); };
    const matched = f.photoMatch !== 'none';
    // A sliver at the picture's edge may have its windows outside the picture.
    const cut = f.x0 <= 1 || f.x1 >= 99;
    if (f.building && !f.windows && f.x1 - f.x0 >= (cut ? MIN_BLANK_CUT : MIN_BLANK_WIDTH)) add('blank wall', matched ? `no window or door; photo: ${f.usePhoto}` : 'no window or door; the photo does not show it, so look at another photo');
    const off = f.building && f.photoCentred !== 'no' ? offCentre(f) : null;
    if (off) add('off centre', `${pc(off.left)} of the front is wall left of the windows, ${pc(off.right)} right${f.photoCentred === 'yes' ? '; the photo has them centred' : ''}`);
    if (f.photoMatch === 'sure' && f.columnsGame != null && f.columnsPhoto != null && f.columnsGame !== f.columnsPhoto) add('window count', `${f.columnsGame} windows side by side, the photo has ${f.columnsPhoto}`);
    if (matched && f.sameUse === 'no') add('wrong use', `game: ${f.goodsGame}${f.signGame ? ` ("${f.signGame}")` : ''}; photo: ${f.usePhoto}${f.signPhoto ? ` ("${f.signPhoto}")` : ''}`);
    else if (f.photoMatch === 'sure' && readable(f.signGame) && readable(f.signPhoto) && !sameName(f.signGame, f.signPhoto)) add('wrong name', `game "${f.signGame}", photo "${f.signPhoto}"`);
    for (const s of f.strips) if (s.inPhoto !== 'yes') add('strip', `${s.what}${s.inPhoto === 'unseen' ? ' (photo does not show it)' : ''}`);
    for (const s of f.odd) if (s.inPhoto !== 'yes') add('broken or missing', `${s.what}${s.inPhoto === 'unseen' ? ' (photo does not show it)' : ''}`);
    for (const s of f.details ?? []) if (s.inPhoto !== 'yes') add('detail', `${s.what}${s.inPhoto === 'unseen' ? ' (photo does not show it)' : ''}`);
  }
  for (const what of form.objects) out.push({ kind: 'object', where: 'picture', what });
  return out;
}
