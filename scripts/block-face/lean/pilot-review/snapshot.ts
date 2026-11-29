/**
 * Records a lean run into the pilot page (review-data/lean-pilot/pilot.json) right after it ran:
 *
 *   node --import tsx scripts/block-face/lean/pilot-review/snapshot.ts --face=<id> --account=<ledger face> \
 *        [--variant="held as retail-conflict"] [--also=<earlier account>,...] [--read="Claude's photo-vs-render read"]
 *        [--lane]   (also render the face's lane intent.json beside the lean render: lean vs lane)
 *   node --import tsx scripts/block-face/lean/pilot-review/snapshot.ts --read-only --key=<key> --read="..."   (update a read)
 *
 * The run's photo, render and overlay are copied to artifacts/lean-pilot/<key>/ (a later rerun of the face overwrites
 * artifacts/lean-faces/<face>/, and ceintuurbaan-157-191 is shown both ways), the state comes from the face's lean.json,
 * the per-stage model table from the model-call ledger.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readLedger} from '../../../lib/modelCall.ts';
import {stageTable, type PilotFace, type PilotManifest} from '../../../../src/canalRecall/blockFace/lean/pilotReview.ts';
import {FACES, LEAN_OUT, STAGING} from '../facts.ts';

export const PILOT_DIR = 'review-data/lean-pilot', SNAP_DIR = 'artifacts/lean-pilot';
export const MANIFEST = path.join(PILOT_DIR, 'pilot.json');
/** Round 3's model-call budget: 5 M tokens over the ledger's total when the round began (round 3 ran on a fresh ledger in
 *  its own worktree, so the base is 0; round 2's base was 4,090,340 of a 4 M budget). */
const ROUND_BASE = Number(process.env.LEAN_ROUND_BASE ?? 0), ROUND_TOKENS = Number(process.env.LEAN_ROUND_TOKENS ?? 5_000_000);

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const readJson = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));

export function readManifest(): PilotManifest {
  return fs.existsSync(MANIFEST) ? readJson(MANIFEST) : {generatedAt: '', budget: {roundTokens: ROUND_TOKENS, spent: 0}, faces: []};
}

function write(m: PilotManifest) {
  const rows = readLedger();
  m.budget = {roundTokens: ROUND_TOKENS, spent: rows.filter(r => !r.cached).reduce((s, r) => s + r.usage.total, 0) - ROUND_BASE};
  m.generatedAt = new Date().toISOString();
  fs.mkdirSync(PILOT_DIR, {recursive: true});
  fs.writeFileSync(MANIFEST, JSON.stringify(m, null, 1) + '\n');
}

async function snapshot() {
  const face = arg('face'), account = arg('account');
  if (!face || !account) throw Error('--face and --account are required');
  const variant = arg('variant'), key = variant ? `${face}~${variant.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}` : face;
  const state = readJson(path.join(FACES, face, 'lean.json')), strip = readJson(path.join(FACES, face, 'strip.json'));
  const disc = readJson(path.join(FACES, face, 'discovery.json'));
  const snap = path.join(SNAP_DIR, key);
  fs.rmSync(snap, {recursive: true, force: true});
  fs.mkdirSync(snap, {recursive: true});
  const copy = (from: string, name: string) => { if (!fs.existsSync(from)) return null; const to = path.join(snap, name); fs.copyFileSync(from, to); return to; };
  // A run held before compiling (retail-conflict, author-invalid) has no render; its last round's review may exist.
  const review = path.join(LEAN_OUT, face, 'review');
  const fresh = state.staged || /judge|self-check/.test(state.status);
  const images: PilotFace['images'] = {
    photo: copy(path.join(STAGING, face, 'strip.jpg'), 'photo.jpg')!,
    render: fresh ? copy(path.join(review, 'model-ortho.png'), 'render.png') : null,
    overlay: fresh ? copy(path.join(review, 'overlay.png'), 'overlay.png') : null,
  };
  if (process.argv.includes('--lane')) {
    // The lane face drawn by the same self-check path (calibrate.ts), so both renders share pose and scale.
    const {selfCheck} = await import('../selfCheck.ts'), {faceFacts} = await import('../facts.ts');
    const run = await selfCheck(await faceFacts(face), readJson(path.join(FACES, face, 'intent.json')), new Map(), 'lane');
    images.lane = copy(run.modelOrtho, 'lane.png') ?? undefined;
  }
  // Runs before the round-2 fix ledgered the partition call under the bare face id: count those made during this run.
  const rows = readLedger().map(r => r.face === face && r.stage === 'partition' && r.at >= state.startedAt ? {...r, face: account} : r), also = (arg('also') ?? '').split(',').filter(Boolean);
  const stages = stageTable(rows, [account]);
  const roundTokens = stageTable(rows, [account, ...also]).reduce((s, r) => s + r.tokens, 0);
  const addr = (pandId: string) => { try { return readJson(path.join(FACES, face, 'pands', pandId, 'facts.json')).address ?? ''; } catch { return ''; } };
  const j = state.stages?.judge;
  const entry: PilotFace = {
    key, face, ...(variant ? {variant} : {}), street: disc.street, status: state.status, why: state.why ?? '',
    tokens: stages.reduce((s, r) => s + r.tokens, 0), roundTokens, accounts: [account, ...also], stages,
    judge: j ? {verdict: j.verdict, holds: j.holds ?? [], note: j.note ?? ''} : null,
    read: arg('read') ?? readManifest().faces.find(f => f.key === key)?.read ?? '',
    plots: strip.spans.map((s: {pandId: string; px: [number, number]}, i: number) => ({n: i + 1, pandId: s.pandId, address: addr(s.pandId), px: s.px})),
    images, stripDate: strip.date, stripWidth: strip.width,
  };
  const m = readManifest();
  m.faces = [...m.faces.filter(f => f.key !== key), entry];
  write(m);
  console.log(`${key}: ${entry.status}, ${entry.tokens} tokens (round ${roundTokens}); images in ${snap}`);
}

function setRead() {
  const key = arg('key'), read = arg('read');
  if (!key || read === undefined) throw Error('--key and --read are required');
  const m = readManifest(), f = m.faces.find(x => x.key === key);
  if (!f) throw Error(`no entry ${key}`);
  f.read = read;
  write(m);
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) { if (process.argv.includes('--read-only')) setRead(); else await snapshot(); }
