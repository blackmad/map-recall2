/**
 * Lane retail-r3-20261129: each independent template pand's own board colour, from the open-data Amsterdam panoramas
 * (data.amsterdam.nl, CC BY 4.0). measure-pui.ts's pick (the exposed wall nearest the shop's node, the best facing
 * panoramas) and rectification; the read itself is src/canalRecall/retailShopBoard.ts (rows of the board zone, the
 * tallest uniform band, its letters, the wall above as a veto; two panoramas must agree).
 *
 * Stages data/retail-ground/shop-boards.json (reads with receipts, and skips with their reason); build-templates.ts
 * folds the confident ones into the template extract's `boards`. Never publishes. Chain rows ('@key' words) are skipped:
 * their board is the chain's (retailChainBoards.ts).
 *   node --import tsx scripts/retail-ground/measure-board.ts --only=<id,id|@file> [--refresh] [--debug=<dir>] [--max-mb=1500]
 *   --chains [--per-chain=4]: chain fronts instead (data/retail-ground/chain-board-reads.json; chain-boards.ts reads it)
 */
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import sharp from 'sharp';
import { CACHE_DIR, findPands, http, lngLatToRd, panoTracker, purgeFiles, neighbourhood, normId, nearestOnSeg, type Footprint } from '../pand-reference/core.ts';
import { exposedWalls, listPanos, rankPanos, type PanoPick, type Wall } from '../pand-reference/select.ts';
import { isLeaf } from '../../src/canalRecall/buildingRecipe/measureFacade.ts';
import { aimPose, frameFor, gridConvergenceDeg, type WallQuad } from '../house-frames/pose.ts';
import { cutPerspective, loadEquirect, rectifyFromFrame } from '../house-frames/photo.ts';
import { labHex, oklab, type Lab } from '../../src/canalRecall/retailPuiPaint.ts';
import { BOARD_GATE, BOARD_ZONE, agreeBoards, boardLetters, drawnBoard, readBoard } from '../../src/canalRecall/retailShopBoard.ts';
import { CHAIN_TEMPLATES, TEMPLATE_LOOKS, type RetailTemplate } from '../../src/canalRecall/retailTemplates.ts';

http.userAgent = 'MapRecall/1.0 (+https://github.com/blackmad/map-recall2)';
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
if (process.argv.includes('--offline')) http.offline = true;
const OUT = arg('out') ?? (process.argv.includes('--chains') ? 'data/retail-ground/chain-board-reads.json' : 'data/retail-ground/shop-boards.json'), DEBUG = arg('debug'), REFRESH = process.argv.includes('--refresh');
const MAX_MB = Number(arg('max-mb') ?? 1500);
if (DEBUG) fs.mkdirSync(DEBUG, { recursive: true });

type Read = { board: Lab; ink: Lab | null; z0: number; z1: number; share: number; inkShare: number; pano: string; date: string; distM: number; obliquityDeg: number };
async function readPano(pick: PanoPick, wall: Wall, heightM: number, tag: string): Promise<Read | { skip: string }> {
  const img = await loadEquirect(pick.record, 'small');
  if (!img) return { skip: `pano ${pick.panoId} did not load` };
  const ll: [number, number] = [pick.record.geometry.coordinates[0], pick.record.geometry.coordinates[1]];
  const published = Number(pick.record.geometry.coordinates[2]);
  const quad: WallQuad = { a: wall.a, b: wall.b, heightM: Math.max(7, Math.min(heightM || 10, 25)) };
  const pose = aimPose({ lngLat: ll, cameraNap: published > 0 ? published - 43.5 : null }, quad, { width: 900, height: 560 }), frame = frameFor(pose);
  const cut = cutPerspective(img, frame, gridConvergenceDeg(ll));
  const topM = BOARD_ZONE.wall[1] + 0.1, rect = rectifyFromFrame(cut, frame, pose, quad, BOARD_ZONE.ppm, topM);
  const i0 = Math.floor(rect.width * BOARD_ZONE.inset), i1 = Math.ceil(rect.width * (1 - BOARD_ZONE.inset));
  const rows: Lab[][] = [], rowZ: number[] = [], wallPx: Lab[] = [];
  let n = 0, valid = 0, leaf = 0;
  for (let j = 0; j < rect.height; j++) {
    const z = topM - (j + 0.5) / rect.ppm;
    const inZone = z >= BOARD_ZONE.z0 && z <= BOARD_ZONE.z1, inWall = z >= BOARD_ZONE.wall[0] && z <= BOARD_ZONE.wall[1];
    if (!inZone && !inWall) continue;
    const row: Lab[] = [];
    for (let i = i0; i < i1; i++) {
      const k = j * rect.width + i;
      if (inZone) n++;
      if (!rect.valid[k]) continue;
      const r = rect.rgb[k * 3], g = rect.rgb[k * 3 + 1], b = rect.rgb[k * 3 + 2];
      if (inZone) valid++;
      if (isLeaf(r, g, b)) { if (inZone) leaf++; continue; }
      (inZone ? row : wallPx).push(oklab(r, g, b));
    }
    if (inZone) { rows.push(row); rowZ.push(z); }
  }
  if (DEBUG) await sharp(Buffer.from(rect.rgb), { raw: { width: rect.width, height: rect.height, channels: 3 } }).resize(rect.width * 3, rect.height * 3, { kernel: 'nearest' }).png().toFile(`${DEBUG}/${tag}-${pick.panoId}.png`);
  if (!n || valid / n < BOARD_GATE.valid) return { skip: `zone ${(100 * valid / Math.max(1, n)).toFixed(0)} % in the cut (${pick.panoId})` };
  if (leaf / valid > BOARD_GATE.leaf) return { skip: `foliage ${(100 * leaf / valid).toFixed(0)} % (${pick.panoId})` };
  const r = readBoard(rows, rowZ, wallPx);
  if ('none' in r) return { skip: `${r.none} (${pick.panoId})` };
  return { ...r, pano: pick.panoId, date: String(pick.timestamp).slice(0, 10), distM: +pick.distM.toFixed(1), obliquityDeg: +pick.obliquityDeg.toFixed(1) };
}

const freeGb = () => { try { return Number(execSync("df -k / | tail -1 | awk '{print $4}'").toString().trim()) / 1048576; } catch { return 99; } };
const staged = JSON.parse(fs.readFileSync('data/retail-ground/shop-templates.json', 'utf8')) as { templates: string[]; buildings: Record<string, [number, number, number, string?, 1?]> };
const onlyArg = arg('only') ?? '';
const only = (onlyArg.startsWith('@') ? fs.readFileSync(onlyArg.slice(1), 'utf8') : onlyArg).split(/[,\s]+/).filter(Boolean).map(normId);
// Lane shop-host-fit (--chains): the chains' own fronts, up to CHAIN_FRONTS per chain with two or more rows, so
// chain-boards.ts can set a chain's measured board against its logo cell's (Lush: a black board, white LUSH).
const CHAINS = process.argv.includes('--chains'), CHAIN_FRONTS = Number(arg('per-chain') ?? 4);
const chainPands = () => { const by = new Map<string, string[]>(); for (const [id, r] of Object.entries(staged.buildings).sort((a, b) => (a[0] < b[0] ? -1 : 1))) { const w = String(r[3] ?? ''); if (w.startsWith('@')) { const l = by.get(w) ?? []; l.push(id); by.set(w, l); } } return [...by.values()].filter(l => l.length >= 2).flatMap(l => l.slice(0, CHAIN_FRONTS)); };
let ids = CHAINS ? (only.length ? only.filter(id => String(staged.buildings[id]?.[3] ?? '').startsWith('@')) : chainPands())
  : (only.length ? only : Object.keys(staged.buildings)).filter(id => staged.buildings[id] && !String(staged.buildings[id][3] ?? '').startsWith('@') && !(CHAIN_TEMPLATES as readonly string[]).includes(staged.templates[staged.buildings[id][0]]));
const limit = Number(arg('limit') ?? 0); if (limit) ids = ids.slice(0, limit);
const prior: { buildings: Record<string, unknown>; skipped: Record<string, string> } = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { buildings: {}, skipped: {} };
const out = { version: 1, source: 'Amsterdam panoramas (data.amsterdam.nl, CC BY 4.0) via scripts/retail-ground/measure-board.ts', zone: BOARD_ZONE, gate: BOARD_GATE, buildings: { ...prior.buildings } as Record<string, unknown>, skipped: { ...prior.skipped } as Record<string, string> };
const fps = await findPands(ids);
const cachedBefore = new Set(fs.existsSync(CACHE_DIR) ? fs.readdirSync(CACHE_DIR).filter(f => f.endsWith('.jpg')) : []);
panoTracker.touched = new Set();
const purgeNew = async () => { const mine = [...panoTracker.touched!].filter(f => !cachedBefore.has(f.slice(CACHE_DIR.length + 1))); panoTracker.touched!.clear(); await purgeFiles(mine); };
let done = 0; const t0 = Date.now();
for (const id of ids) {
  await purgeNew();
  if (++done % 25 === 0) { fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log(`${done}/${ids.length} ${((Date.now() - t0) / 1000).toFixed(0)} s, ${Object.keys(out.buildings).length} boards, ${(http.bytes / 1048576).toFixed(0)} MB`); }
  if (freeGb() < 15) { console.log('under 15 GB free: stopping'); break; }
  if (http.bytes > MAX_MB * 1024 ** 2) { console.log(`${MAX_MB} MB downloaded: stopping`); break; }
  if (!REFRESH && (out.buildings[id] || out.skipped[id])) continue;
  delete out.buildings[id]; delete out.skipped[id];
  const fp = fps.get(id); if (!fp) { out.skipped[id] = 'no footprint'; continue; }
  const row = staged.buildings[id], template = staged.templates[row[0]] as RetailTemplate;
  const centre = fp.ring.reduce((s, p) => ({ x: s.x + p.x / fp.ring.length, y: s.y + p.y / fp.ring.length }), { x: 0, y: 0 });
  const node = lngLatToRd([row[1], row[2]]);
  const others: Footprint[] = await neighbourhood(centre);
  const wall = exposedWalls(fp, others).map(w => ({ w, d: nearestOnSeg(node, { a: w.a, b: w.b }).d })).sort((p, q) => p.d - q.d).find(x => x.d <= 6)?.w;
  if (!wall) { out.skipped[id] = 'no exposed wall within 6 m of the node'; continue; }
  let picks: PanoPick[];
  try { picks = rankPanos(wall, await listPanos(wall.mid, 35)).slice(0, 4); } catch (e) { out.skipped[id] = `pano list: ${(e as Error).message}`; continue; }
  const reads: Read[] = [], why: string[] = [];
  for (const p of picks) {
    try { const r = await readPano(p, wall, fp.height, id.slice(-6)); if ('skip' in r) why.push(r.skip); else reads.push(r); } catch (e) { why.push(`${p.panoId}: ${(e as Error).message}`); }
    if (reads.length >= 2 && agreeBoards(reads)) break;
  }
  const agreed = agreeBoards(reads);
  if (!agreed) { out.skipped[id] = reads.length ? `${reads.length} read(s) disagree or stand alone: ${reads.map(r => `${labHex(r.board)} ${r.pano}`).join(', ')}${why.length ? '; ' + why.join('; ') : ''}` : why.join('; ') || 'no panorama faces the wall'; continue; }
  const fascia = drawnBoard(agreed.board), ink = agreed.ink ? drawnBoard(agreed.ink) : null;
  const letters = boardLetters(fascia, ink, TEMPLATE_LOOKS[template]?.letters ?? '#f4f1ea');
  out.buildings[id] = { ...(CHAINS ? { chain: String(row[3]).slice(1) } : {}), template, fascia, letters, read: labHex(agreed.board), ink: agreed.ink ? labHex(agreed.ink) : null, agree: agreed.agree, of: reads.length,
    receipts: reads.map(r => ({ pano: r.pano, date: r.date, distM: r.distM, obliquityDeg: r.obliquityDeg, hex: labHex(r.board), z: [r.z0, r.z1], share: r.share })) };
}
await purgeNew();
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log(`boards ${Object.keys(out.buildings).length}, skipped ${Object.keys(out.skipped).length}; ${http.requests} requests, ${(http.bytes / 1048576).toFixed(0)} MB -> ${OUT}`);
