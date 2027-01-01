import compression from 'compression';
import { panoAnchorRouter } from './scripts/review/pano-anchor-router.js';
import { isLoopback, sampleMachineLoad } from './scripts/perf/machineLoad.ts';
import express from 'express';
import { promises as fs } from 'node:fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // The Amsterdam extracts are large JSON: streets-routing.json alone is
  // 9.7 MB raw and 1.3 MB gzipped, and it is fetched on every route. Nothing
  // was compressing it.
  app.use(compression());
  app.use(express.json());

  app.use('/api/pano-anchor',panoAnchorRouter());

  // Machine load for the hitch recorder's dumps and the ride gate (loopback callers only; names local processes).
  app.get('/api/machine-load', async (req, res) => {
    if (!isLoopback(req.socket.remoteAddress)) { res.status(404).end(); return; }
    res.set('cache-control', 'no-store').json(await sampleMachineLoad());
  });
  // The hitch key's dump on localhost (engine/hitchKey.ts): the machine's load and per-process GPU share are added and
  // the lot written to artifacts/perf/hitch-dumps/<iso>.json (loopback only). Sent as text/plain: the global JSON parser
  // stops at 100 kB and a dump may be 256 kB.
  app.post('/api/hitch-dump', express.text({ type: 'text/plain', limit: '2mb' }), async (req, res) => {
    if (!isLoopback(req.socket.remoteAddress)) { res.status(404).end(); return; }
    let body: { dump?: unknown };
    try { body = JSON.parse(typeof req.body === 'string' ? req.body : ''); } catch { res.status(400).json({ error: 'expected JSON text' }); return; }
    if (typeof body?.dump !== 'string' || !body.dump.startsWith('hr1:')) { res.status(400).json({ error: 'expected { dump: "hr1:..." }' }); return; }
    const at = new Date().toISOString();
    const dir = path.join(process.cwd(), 'artifacts', 'perf', 'hitch-dumps');
    await fs.mkdir(dir, { recursive: true });
    const file = path.join(dir, `${at.replace(/[:.]/g, '-')}.json`);
    await fs.writeFile(file, JSON.stringify({ at, machine: await sampleMachineLoad(), ...body }, null, 1));
    res.json({ ok: true, file: path.relative(process.cwd(), file) });
  });

  // API routes
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Vite middleware for development or static serving for production
  if (process.env.NODE_ENV !== 'production') {
    // Vite's SPA fallback otherwise rewrites this directory URL to the React
    // root index. Serve the standalone vanilla-JS prototype first.
    const canalDrivePath = path.join(process.cwd(), 'public', 'canal-drive');
    // `GROUND_V2_DIR=<staging dir>`: serve a lane's staged ground v2 bake (index.json, <key>.lod<n>.bin.gz) as the
    // extract's ground-v2/, so `?groundV2=1` frames can be taken without copying unpublished cells into public/.
    if (process.env.GROUND_V2_DIR) app.use('/data/extracts/amsterdam/ground-v2', express.static(path.resolve(process.env.GROUND_V2_DIR), { setHeaders: (response) => response.setHeader('Cache-Control', 'no-cache') }));
    app.use('/canal-drive/local-shopfronts-thumbs', express.static(path.join(process.cwd(), 'artifacts', 'shopfronts', 'thumbs'), {
      setHeaders: (response) => response.setHeader('Cache-Control', 'no-cache'),
    }));
    // `NO_DRAW=1`: WebGL draws do nothing (scripts/perf/no-draw.js), for browser tests that read the game's state and no pixels.
    if (process.env.NO_DRAW) app.get(['/canal-drive/', '/canal-drive/index.html'], async (_req, res) => {
      const [page, script] = await Promise.all([fs.readFile(path.join(canalDrivePath, 'index.html'), 'utf8'), fs.readFile(path.join(process.cwd(), 'scripts/perf/no-draw.js'), 'utf8')]);
      res.type('html').send(page.replace('<head>', () => `<head><script>${script}</script>`));
    });
    app.use('/canal-drive', express.static(canalDrivePath, {
      index: 'index.html',
      // Canal Recall still uses unversioned browser bundles. Require
      // revalidation so a normal refresh cannot keep an obsolete HUD/player
      // renderer after a deploy or local rebuild.
      setHeaders: (response) => response.setHeader('Cache-Control', 'no-cache'),
    }));

    const vite = await createViteServer({
      server: { middlewareMode: true, host: '0.0.0.0', port: PORT, ...(process.env.DEV_NO_WATCH ? { watch: null, hmr: false } : {}) }, // DEV_NO_WATCH=1: long shoots survive edits
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
