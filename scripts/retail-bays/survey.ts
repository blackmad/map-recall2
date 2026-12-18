// Which ground-floor opening of a hand-built block lies on which pand, beside the live shops of those pands: the map a
// retail-bay conversion (2D sweep, "dead glass") starts from.
//
//   node --import tsx scripts/retail-bays/survey.ts <model-id> [<model-id> ...]
//
// Rebuilds each model with RETAIL_BAY_SURVEY=1 (hand-block-kit logs every ground opening it cuts: front tag, s, width, y,
// native ends). build-manual-landmarks writes its outputs in place, so the survey puts back the bytes those files had before
// (the model's GLBs, model-dates, signature-landmarks, the asset/hash/LOD tables) unless --keep is given. Prints, per live-shop pand, its tenant and
// the openings attributed to it (retail-bay-sidecar pandOfBay), and the openings on pands with no live shop.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {nativeToEastNorth, pandOfBay, type Footprints, type SurveyedSpec} from '../landmarks/retail-bay-sidecar';
import type {P2} from '../landmarks/hand-block-kit';

const ROOT = path.resolve(import.meta.dirname, '../..');
type Opening = {front: string | null; s: number; w: number; y: [number, number]; a: P2; b: P2; n: P2; bay: boolean; glass: string | null; cols: number | null};

const SHARED = ['public/canal-drive/models/model-dates.json', 'public/canal-drive/models/signature-landmarks.json',
  'src/canalRecall/landmarks/modelAssetVersions.json', 'src/canalRecall/landmarks/modelSourceHashes.json', 'src/canalRecall/landmarks/modelLods.json'];
const outputsOf = (id: string) => [...SHARED, ...['', '.lod1', '.lod2'].map(l => `public/canal-drive/models/${id}${l}.glb`)];
function snapshot(files: string[]): () => void {
  const was = files.map(f => [f, fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f)) : null] as const);
  return () => { for (const [f, b] of was) { const p = path.join(ROOT, f); if (b) fs.writeFileSync(p, b); else if (fs.existsSync(p)) fs.rmSync(p); } };
}

function survey(id: string, keep: boolean) {
  const restore = snapshot(outputsOf(id));
  const out = execFileSync('node', ['--import', 'tsx', 'scripts/landmarks/build-manual-landmarks.ts', `--only=${id}`], {
    cwd: ROOT, env: {...process.env, RETAIL_BAY_SURVEY: '1'}, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (!keep) restore();
  const all = out.split('\n').filter(l => l.startsWith('RETAIL_BAY_SURVEY ')).map(l => JSON.parse(l.slice(18)) as Opening & {mfk?: boolean});
  // a hand-block opening is also logged by the modern-front-kit `opening` it calls: keep the hand-block line
  const same = (p: Opening, q: Opening) => Math.hypot(p.a[0] - q.a[0], p.a[1] - q.a[1]) < 0.02 && Math.hypot(p.b[0] - q.b[0], p.b[1] - q.b[1]) < 0.02;
  const hb = all.filter(o => !o.mfk), ops = [...hb, ...all.filter(o => o.mfk && !hb.some(h => same(h, o)))];
  const fpFile = path.join(ROOT, `scripts/landmarks/${id}-footprints.json`);
  if (!fs.existsSync(fpFile)) { console.log(`${id}: no footprints file; ${ops.length} openings`); return; }
  const fp = JSON.parse(fs.readFileSync(fpFile, 'utf8')) as Footprints;
  const tpl = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/extracts/amsterdam/shop-templates.json'), 'utf8')) as
    {templates: string[]; buildings: Record<string, [number, number, number, string, number]>};
  const cat = (JSON.parse(fs.readFileSync(path.join(ROOT, 'src/canalRecall/landmarks/manualCatalogue.json'), 'utf8')) as SurveyedSpec[]).find(e => e.id === id);
  // the shop's point (shop-templates lng, lat) in the native frame: the inverse of the surveyed placement (linear)
  const toNative = (lng: number, lat: number): P2 | null => {
    if (!cat?.surveyed) return null;
    const [lng0, lat0] = cat.surveyed.anchor, e = (lng - lng0) * 111_320 * Math.cos(lat0 * Math.PI / 180), n = (lat - lat0) * 110_540;
    const O = nativeToEastNorth(cat, [0, 0]), X = nativeToEastNorth(cat, [1, 0]), Z = nativeToEastNorth(cat, [0, 1]);
    const a = X[0] - O[0], c = X[1] - O[1], bb = Z[0] - O[0], d = Z[1] - O[1], det = a * d - bb * c;
    return [((e - O[0]) * d - bb * (n - O[1])) / det, (a * (n - O[1]) - c * (e - O[0])) / det];
  };
  const shopAt = new Map<string, P2 | null>();
  const shop = (p: string) => {
    const b = tpl.buildings[`NL.IMBAG.Pand.${p}`];
    if (!b) return null;
    const q = toNative(b[1], b[2]); shopAt.set(p, q);
    return `${b[3] || '-'} / ${tpl.templates[b[0]] ?? b[0]}${q ? ` at native (${q[0].toFixed(1)}, ${q[1].toFixed(1)})` : ''}`;
  };
  const by = new Map<string, string[]>();
  for (const o of ops) {
    let pid: string, near: number | undefined;
    try { ({pandId: pid, near} = pandOfBay(fp, o)); } catch (e) { pid = `? (${(e as Error).message})`; }
    shop(pid);
    const q = shopAt.get(pid), mid: P2 = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2];
    const dist = q ? ` shop ${Math.hypot(q[0] - mid[0], q[1] - mid[1]).toFixed(1)} m` : '';
    const line = `  ${o.bay ? 'BAY ' : '    '}${o.front ?? ((o as {mfk?: boolean}).mfk ? 'face' : 'zone')} s ${(o.s - o.w / 2).toFixed(2)}..${(o.s + o.w / 2).toFixed(2)} w ${o.w} y ${o.y[0].toFixed(2)}-${o.y[1].toFixed(2)}${o.cols ? ` cols ${o.cols}` : ''}${near !== undefined ? ` near ${near}` : ''}${dist}`;
    by.set(pid, [...(by.get(pid) ?? []), line]);
  }
  console.log(`== ${id}: ${ops.length} ground openings`);
  const pands = [...new Set([...(fp.pands ?? [fp.bagId!, ...(fp.extraBagIds ?? [])]), ...by.keys()])];
  for (const p of pands) {
    const s = shop(p);
    if (!s && !by.has(p)) continue;
    console.log(`${p}${s ? `  SHOP ${s}` : ''}`);
    for (const l of by.get(p) ?? []) console.log(l);
  }
}

const args = process.argv.slice(2), keep = args.includes('--keep');
for (const id of args.filter(a => !a.startsWith('--'))) survey(id, keep);
