/**
 * Turns the readings of shop fronts (overnight.ts, places 0-100 on each picture) into one record a front, in metres along its wall.
 *
 *   node --import tsx scripts/sign-reading/metres.ts --answers=<answers.jsonl> --cuts=<cuts.json> --out=<fronts.json>
 *
 * A record: {front, pand, pano, date, a, b, width, openings, signs, blocked}. `x` is [from, to] in metres from `a`, the left end of the
 * building's outline as seen from the street; `b` is the right end (both RD). `z` is [bottom, top] in metres above the street, good to about
 * 0.3 m. A long front was read in pieces that overlap by 2 m: each opening is taken from the piece that holds its middle, and an opening cut
 * by a seam is joined again. `blocked` is set when the photo showed no opening at all (a van in front, say): that says nothing about the wall.
 */
import fs from 'node:fs';
import {RULER, type Cut} from './cutWall.ts';

type Span = [number, number];
/** Shops are read with a shorter list: no heights of the openings, no `sure`. */
interface Part {what: string; x: Span; y?: Span; sure?: number}
interface Sign {text: string; guess: string | null; x: Span; y: Span; [field: string]: unknown}
interface Answer {kind: string; photo: string; signs: Sign[]; parts: Part[]; model: string}
export interface Opening {what: string; x: Span; z?: Span; sure?: number}
const r2 = (v: number) => +v.toFixed(2), sorted = ([p, q]: Span): Span => p <= q ? [p, q] : [q, p];

/** A place on a picture as metres along the wall and above the street. The picture's height holds the ruler too. */
export function placeOf(cut: Pick<Cut, 's0' | 's1' | 'top' | 'px'>, x: Span, y: Span): {x: Span; z: Span} {
  const tall = cut.top + RULER / cut.px, along = (v: number) => r2(cut.s0 + v / 100 * (cut.s1 - cut.s0)), up = (v: number) => r2(Math.max(0, v / 100 * tall - RULER / cut.px));
  return {x: sorted([along(x[0]), along(x[1])]), z: sorted([up(y[0]), up(y[1])])};
}
/** The stretch of the wall a piece answers for: up to the middle of its overlap with the next, and past the ends of the building. */
const own = (c: Cut): Span => [c.s0 <= 0 ? -Infinity : c.s0 + 1, c.s1 >= c.front ? Infinity : c.s1 - 1];
/** Openings of the pieces of one front as one list, left to right. */
export function joined(pieces: {cut: Cut; openings: Opening[]}[]): Opening[] {
  const out: Opening[] = [];
  for (const {cut, openings} of [...pieces].sort((p, q) => p.cut.s0 - q.cut.s0)) {
    const [lo, hi] = own(cut);
    for (const o of openings) {
      const cutLeft = o.x[0] < cut.s0 + 0.3 && cut.s0 > 0, last = [...out].reverse().find(p => p.what === o.what && p.x[1] > o.x[0] + 0.2);
      if (last && cut.s0 > 0 && last.x[1] >= cut.s0) { last.x = [Math.min(last.x[0], cutLeft ? last.x[0] : o.x[0]), Math.max(last.x[1], o.x[1])]; continue; }
      const mid = (o.x[0] + o.x[1]) / 2, touchesSeam = o.x[1] > cut.s1 - 0.3 && cut.s1 < cut.front;
      if ((mid >= lo && mid < hi) || touchesSeam) out.push({...o});
    }
  }
  return out.sort((p, q) => p.x[0] - q.x[0]);
}

function main() {
  const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))!.slice(k.length + 3);
  const cuts = new Map((JSON.parse(fs.readFileSync(arg('cuts'), 'utf8')) as Cut[]).map(c => [c.key, c])), fronts = new Map<string, {cut: Cut; answer: Answer}[]>();
  for (const l of fs.readFileSync(arg('answers'), 'utf8').split('\n')) {
    if (!l.endsWith('}')) continue;
    const answer = JSON.parse(l) as Answer, cut = cuts.get(answer.photo);
    if (!['front', 'shop'].includes(answer.kind) || !cut) continue;
    const got = fronts.get(cut.of) ?? []; got.push({cut, answer}); fronts.set(cut.of, got);
  }
  const pieces = new Map<string, number>();
  for (const c of cuts.values()) pieces.set(c.of, (pieces.get(c.of) ?? 0) + 1);
  const whole = [...fronts].filter(([of, got]) => got.length === pieces.get(of));
  const records = whole.map(([front, got]) => {
    const c = got[0].cut, openings = joined(got.map(({cut, answer}) => ({cut, openings: answer.parts.map(({what, x, y, sure}) => { const p = placeOf(cut, x, y ?? [0, 0]); return y ? {what, ...p, sure} : {what, x: p.x}; })})));
    const signs = got.flatMap(({cut, answer}) => { const [lo, hi] = own(cut); return answer.signs.map(({x, y, ...s}) => ({...s, ...placeOf(cut, x, y)})).filter(s => { const m = (s.x[0] + s.x[1]) / 2; return m >= lo && m < hi; }); });
    return {front, pand: c.pand, pano: c.pano, date: c.date, a: c.a, b: c.b, width: c.front, openings, signs, ...(openings.length ? {} : {blocked: true})};
  });
  fs.writeFileSync(arg('out'), `[\n${records.map(r => JSON.stringify(r)).join(',\n')}\n]\n`);
  console.log(`${records.length} fronts, ${records.filter(r => r.blocked).length} without a visible opening, ${fronts.size - whole.length} left out: not every piece is read yet`);
}
if (import.meta.filename === process.argv[1]) main();
