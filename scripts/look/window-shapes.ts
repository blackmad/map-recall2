// Real window shapes per building period, from the hand-made fronts in the block-face intents (look/eraWindows.ts).
//   node --import tsx scripts/look/window-shapes.ts
// Each house's upper storeys: axis pitch = front width on the measured strip / bays, window = pitch x windowShare, height = storey x windowHeights.
// Medians are taken over type-and-face groups, so a long row of one design counts once.
import fs from 'node:fs';
import path from 'node:path';
import { resolveFaceTypes, type BlockFaceIntent } from '../../src/canalRecall/blockFace/intent.ts';
import { resolvePlacement } from '../../src/canalRecall/blockFace/houseType.ts';
import { loadCity, reportPeriod } from './cityIndex.ts';

type Shape = { period: string; group: string; pitch: number; share: number; height: number; ratio: number };
const median = (v: number[]) => { const s = v.filter(Number.isFinite).sort((a, b) => a - b); return s[s.length >> 1] ?? NaN; };
const mean = (v: readonly number[]) => v.reduce((a, b) => a + b, 0) / v.length;

const years = new Map(loadCity().map(b => [b.id.slice(-16), b.year]));
const FACES = 'scripts/block-face/faces', shapes: Shape[] = [];
let skipped = 0;
for (const id of fs.readdirSync(FACES)) {
  const file = path.join(FACES, id, 'intent.json');
  if (!fs.existsSync(file)) continue;
  const face = JSON.parse(fs.readFileSync(file, 'utf8')) as BlockFaceIntent;
  let types; try { types = new Map(resolveFaceTypes(face).map(t => [t.id, t])); } catch { skipped++; continue; }
  const strip = path.join(FACES, id, 'strip.json');
  const spans = new Map<string, number>(fs.existsSync(strip) ? (JSON.parse(fs.readFileSync(strip, 'utf8')).spans ?? []).map((s: { pandId: string; x0M: number; x1M: number }) => [s.pandId, s.x1M - s.x0M]) : []);
  for (const h of face.houses as unknown as Array<Record<string, any>>) {
    let front: Record<string, any> | undefined, group = `${id}:${h.pandId}`, width = spans.get(h.pandId);
    try {
      if (h.type) { const t = types.get(h.type.type)!; front = resolvePlacement(t, h.type, face.street).design.fronts[0]; group = `${id}:${t.id}`; }
      else front = h.design?.fronts?.[0];
    } catch { skipped++; continue; }
    const year = years.get(h.pandId), bays = front?.bays, share = front?.windowShare;
    if (!front || !year || !(typeof bays === 'number') || !(typeof share === 'number') || !width) continue;
    const upper = (v: unknown) => (Array.isArray(v) ? (v.length > 1 ? v.slice(1) : v).filter((n): n is number => typeof n === 'number') : []);
    const st = upper(front.storeyHeights), wh = upper(front.windowHeights);
    const pitch = width / bays, w = pitch * share, height = wh.length ? mean(wh) : NaN;
    shapes.push({ period: reportPeriod(year), group, pitch, share, height, ratio: st.length ? (height * mean(st)) / w : NaN });
  }
}
console.log(`${shapes.length} houses read (${skipped} could not be resolved)\nperiod    houses  designs  pitch m  window/axis  window/storey  height:width`);
for (const period of ['canal', 'c19', 'school', 'postwar', 'modern']) {
  const groups = new Map<string, Shape[]>();
  for (const s of shapes) if (s.period === period) groups.set(s.group, [...(groups.get(s.group) ?? []), s]);
  const col = (k: 'pitch' | 'share' | 'height' | 'ratio') => median([...groups.values()].map(g => median(g.map(s => s[k])))).toFixed(2);
  console.log(`${period.padEnd(9)} ${String([...groups.values()].flat().length).padStart(6)} ${String(groups.size).padStart(8)} ${col('pitch').padStart(8)} ${col('share').padStart(12)} ${col('height').padStart(14)} ${col('ratio').padStart(13)}`);
}
