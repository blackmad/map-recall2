/**
 * The lean pilot review page, a local tool (memory: review tools, not issues; modelled on the belt review server):
 *
 *   node --import tsx scripts/block-face/lean/pilot-review/server.ts [--port=4475] [--images-root=<checkout>]
 *
 * The page data (review-data/lean-pilot/pilot.json) is tracked; the images it names (artifacts/lean-pilot/<key>/...) are
 * not. `--images-root` (or env LEAN_PILOT_IMAGES) is the checkout whose artifacts/ holds them, so the page runs from any
 * worktree; default the current checkout.
 *   open http://localhost:4475/
 *
 *   GET  /                    the page (page.html beside this file)
 *   GET  /api/pilot           {manifest, marks, token}
 *   GET  /img?path=rel        a snapshot image (path-guarded to artifacts/lean-pilot/)
 *   POST /api/marks/:face     {expectedRevision, mark?: good|wrong|null, note?, addPin?: {x, y, layer, note}, removePin?}
 *
 * POSTs need header `x-review-token` (the GET's token; it changes when the server restarts) and the revision the page
 * last saw; a stale revision is 409 and nothing is written. Marks are saved to review-data/lean-pilot/marks.json in the
 * repo (commit it to hand David's verdicts back). The data comes from snapshot.ts.
 */
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {applyWrite, ReviewError, type MarksDoc} from '../../../../src/canalRecall/blockFace/lean/pilotReview.ts';
import {MANIFEST, PILOT_DIR, SNAP_DIR, readManifest} from './snapshot.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MARKS = path.join(PILOT_DIR, 'marks.json');
const port = Number(process.argv.find(a => a.startsWith('--port='))?.slice(7) ?? process.env.PORT ?? 4475);
const token = randomUUID();
const imagesRoot = path.resolve(process.argv.find(a => a.startsWith('--images-root='))?.slice(14) ?? process.env.LEAN_PILOT_IMAGES ?? '.');

const readMarks = (): MarksDoc => fs.existsSync(MARKS) ? JSON.parse(fs.readFileSync(MARKS, 'utf8')) : {revision: 0, faces: {}};
const app = express();
app.use(express.json());

app.get('/', (_req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(HERE, 'page.html')); });
app.get('/api/pilot', (_req, res) => {
  if (!fs.existsSync(MANIFEST)) { res.status(404).json({error: `${MANIFEST} missing: run snapshot.ts after a lean run`}); return; }
  res.json({manifest: readManifest(), marks: readMarks(), token});
});
app.get('/img', (req, res) => {
  const rel = String(req.query.path ?? ''), root = path.resolve(imagesRoot, SNAP_DIR), abs = path.resolve(imagesRoot, rel);
  if (!abs.startsWith(root + path.sep) || !fs.existsSync(abs)) { res.status(404).end(); return; }
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(abs);
});
app.post('/api/marks/:face', (req, res) => {
  try {
    if (req.get('x-review-token') !== token) throw new ReviewError(403, 'stale page: reload (the server restarted)');
    const keys = new Set(readManifest().faces.map(f => f.key));
    const b = req.body ?? {};
    const next = applyWrite(readMarks(), keys, {face: req.params.face, expectedRevision: b.expectedRevision, mark: b.mark, note: b.note, addPin: b.addPin, removePin: b.removePin}, new Date().toISOString());
    fs.mkdirSync(PILOT_DIR, {recursive: true});
    const tmp = `${MARKS}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(next, null, 1) + '\n');
    fs.renameSync(tmp, MARKS);
    res.json(next);
  } catch (e) {
    const status = e instanceof ReviewError ? e.status : 500;
    if (status === 500) console.error('lean-pilot:', e);
    res.status(status).json({error: (e as Error).message});
  }
});

app.listen(port, '127.0.0.1', () => console.log(`lean pilot review at http://localhost:${port}/ (images from ${path.join(imagesRoot, SNAP_DIR)})`));
