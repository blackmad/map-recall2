/**
 * check:shop-signs: names on hand-made buildings that a rider cannot read (David 2026-12-25: Coolblue, Carl Denig, the Albert Heijn
 * corner). Per model: names another part of the building hides, names cut by the live shop's window bars, lettering too small to
 * read, names drawn by the model and by the live shop, live name boards behind a canopy. The known list may only shrink.
 *
 *   node --import tsx scripts/shop-signs/check.ts [--id=a,b] [--update] [--part=0/4]
 */
import fs from 'node:fs';
import {loadGlb} from '../../src/canalRecall/glbRaster/load';
import {ratchet} from '../lib/ratchet';
import {nameOnAwning} from '../../src/canalRecall/retailBays/nameOnAwning';
import {modelAwnings} from '../awnings/models';
import {nativeToLngLat} from '../landmarks/retail-bay-sidecar';
import {barsThrough, boardHidden, hiddenAnywhere, signsOf, twiceNamed, type BayRect, type SignFault, type Tri, type V3} from './lettering';

const KNOWN = 'scripts/shop-signs/known.json', LETTERS = /^(decal-|sign-label)/;
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const only = arg('id')?.split(','), [part, parts] = (arg('part') ?? '0/1').split('/').map(Number);
type Entry = {id: string; modelUrl: string; surveyed?: {anchor: [number, number]}; materialOverrides?: Record<string, string>};
const json = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const raw = json('src/canalRecall/landmarks/manualCatalogue.json') as Entry[] | Record<string, Entry[]>;
const catalogue = Array.isArray(raw) ? raw : Object.values(raw).find(Array.isArray)!;
const known = json(KNOWN) as {why: Record<string, string>; faults: Record<string, number>};
const now: Record<string, number> = {}; let models = 0, names = 0, boards = 0;
const fault = (id: string, kind: SignFault, line: string) => { now[`${id} ${kind}`] = (now[`${id} ${kind}`] ?? 0) + 1; if (only || !(`${id} ${kind}` in known.faults)) console.log(`${id}: ${line}`); };

/** The model's shop bays in its own frame, from the sidecar beside its builder. */
function baysOf(e: Entry): BayRect[] {
  const f = `scripts/landmarks/${e.id}-retail-bays.json`; if (!e.surveyed?.anchor || !fs.existsSync(f)) return [];
  const o = nativeToLngLat(e as never, [0, 0]), x = nativeToLngLat(e as never, [100, 0]), z = nativeToLngLat(e as never, [0, 100]), m = [x[0] - o[0], z[0] - o[0], x[1] - o[1], z[1] - o[1]].map(v => v / 100), det = m[0] * m[3] - m[1] * m[2];
  const back = (p: number[]): [number, number] => { const u = p[0] - o[0], v = p[1] - o[1]; return [(u * m[3] - v * m[1]) / det, (v * m[0] - u * m[2]) / det]; };
  return (json(f).bays as {a: number[]; b: number[]; y0: number; y1: number; signs?: object; glass?: BayRect['glass']}[]).map(q => ({a: back(q.a), b: back(q.b), y0: q.y0, y1: q.y1, lettersItself: !q.signs, ...(q.glass ? {glass: q.glass} : {})}));
}

for (const [i, e] of catalogue.entries()) {
  if (only ? !only.includes(e.id) : i % parts !== part) continue;
  const file = `public/canal-drive/${e.modelUrl.replace(/^\.\//, '').replace(/\?.*/, '')}`; if (!fs.existsSync(file)) continue;
  const bytes = fs.readFileSync(file), head = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString()) as {materials?: {name: string}[]}, bays = baysOf(e), own = bays.filter(q => q.lettersItself);
  const lettered = (head.materials ?? []).some(m => LETTERS.test(m.name)); if (!lettered && !own.length) continue;
  const glb = await loadGlb(bytes), letters: Tri[] = [], solid: Tri[] = [];
  for (const p of glb.primitives) {
    const to = LETTERS.test(typeof p.material === 'number' ? glb.materials[p.material].name : (p.material as {name: string}).name) ? letters : solid, at = (k: number): V3 => { const j = p.indices[k] * 3; return [p.positions[j], p.positions[j + 1], p.positions[j + 2]]; };
    for (let k = 0; k + 2 < p.indices.length; k += 3) to.push([at(k), at(k + 1), at(k + 2)]);
  }
  models++;
  // a raised letter has a face on both sides: judge the one the street sees
  const best: {s: ReturnType<typeof signsOf>[number]; hidden: number}[] = [];
  for (const s of signsOf(letters)) for (const n of [s.n, s.n.map(v => -v) as V3]) {
    if (s.wide < 0.25 || s.high < 0.03) continue;
    const hidden = hiddenAnywhere({...s, n}, solid), old = best.find(q => Math.abs(q.s.wide - s.wide) < 0.06 && Math.hypot(...q.s.centre.map((v, k) => v - s.centre[k])) < 0.3);
    if (!old) best.push({s: {...s, n}, hidden}); else if (hidden < old.hidden) Object.assign(old, {s: {...s, n}, hidden});
  }
  for (const {s, hidden} of best) {
    names++; const where = `${s.wide.toFixed(1)} x ${s.high.toFixed(2)} m at ${s.centre.map(v => v.toFixed(1)).join(', ')}`;
    if (hidden > 0.12) fault(e.id, 'hidden', `${where}: ${Math.round(hidden * 100)} % behind another part of the building`);
    const cuts = barsThrough(s, bays); if (cuts) fault(e.id, 'bars', `${where}: cut by ${cuts} window bar(s)`);
    if (s.high < 0.105 && s.centre[1] > 2 && s.wide > 0.5) fault(e.id, 'tiny', `${where}: too small to read`);
    if (twiceNamed(s, bays)) fault(e.id, 'double', `${where}: the live shop letters its name here too`);
  }
  let cloth: Awaited<ReturnType<typeof modelAwnings>> | undefined;
  for (const q of own) {
    boards++; const share = boardHidden(q, solid); if (share <= 0.3) continue;
    // scripts/retail-bays/build.ts hangs this name on the awning's own front edge
    if (nameOnAwning(q, cloth ??= await modelAwnings(file, true), m => e.materialOverrides?.[m])) continue;
    fault(e.id, 'canopy', `live name board at ${q.a.map(v => v.toFixed(1)).join(', ')}, top ${q.y1.toFixed(2)} m: ${Math.round(share * 100)} % behind a canopy`);
  }
}
const kinds = Object.entries(now).reduce<Record<string, number>>((q, [k, v]) => { const f = k.split(' ')[1]; q[f] = (q[f] ?? 0) + v; return q; }, {});
console.log(`${models} models, ${names} names, ${boards} live boards; faults ${JSON.stringify(kinds)}`);
if (process.argv.includes('--update')) { fs.writeFileSync(KNOWN, JSON.stringify({why: known.why, faults: Object.fromEntries(Object.entries(now).sort())}, null, 1) + '\n'); console.log('known list written'); }
else {
  const mine = (k: string) => { const id = k.split(' ')[0]; return only ? only.includes(id) : catalogue.findIndex(e => e.id === id) % parts === part; };
  const {fails} = ratchet(Object.fromEntries(Object.entries(known.faults).filter(([k]) => mine(k))), now);
  for (const f of fails) console.log(`FAIL ${f.key}: ${f.why}`); if (fails.length) process.exitCode = 1;
}
