/**
 * Step 1 & Step 2 repeatable measurement harness for the 1-block pre-baked canal house trial
 * (28 houses across 7 existing models between Singel 364–388 and Herengracht 325–361, around 52.3694, 4.8874).
 *
 * Rides both canals (Singel and Herengracht) towards and past the block in both directions
 * (southbound and northbound = 4 canal approaches) at bike speed from the saddle (`cam=fps`),
 * and records for these 7 models (plus the far block under `?blockBake=1` and their 28 suppressed
 * generated houses for swap detection):
 *   1. Main-thread time (`landmark-parse`, `landmark-add`, `landmark-level`) from HitchRecorder.
 *   2. Requests, bytes, draws, and triangles attributable to these models.
 *   3. Memory on the page (JS CPU buffers) and on the graphics chip (`levelGpuBytes` + `GlResident`),
 *      sampled at 500 m, 300 m, 100 m, and beside the block (closest approach).
 *   4. Every visible swap on these 28 houses / models with distance (m) and on-screen size (`areaPx` CSS px²)
 *      using `SwapProbe` (`installSwapHooks`).
 *
 * Usage:
 *   npx tsx scripts/landmarks/measure-block-bake-trial.ts [--query="blockBake=1&blockBakeSwapM=250"] [--device=desktop|phone] [--speed-mps=8] [--out=path.json]
 */
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import type { Browser } from 'playwright';
import { launchBrowser } from '../frame/ride.ts';
import { serveSite, type Site } from '../frame/site.ts';
import { PREFERENCES_STORAGE_KEY } from '../../src/canalRecall/game/preferences.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');

export const TRIAL_MODEL_IDS = [
  'singel-364-372',
  'singel-374-388',
  'herengracht-325-329',
  'herengracht-331-335',
  'herengracht-339-351',
  'herengracht-353-355',
  'herengracht-357-361',
] as const;

export const TRIAL_FAR_BLOCK_ID = 'trial-singel-herengracht-block-far';

export const TRIAL_PAND_IDS = [
  // singel-364-372 (5)
  '0363100012177453', '0363100012177452', '0363100012177454', '0363100012177455', '0363100012177460',
  // singel-374-388 (8)
  '0363100012171908', '0363100012177197', '0363100012171907', '0363100012172049', '0363100012172048',
  '0363100012177462', '0363100012177463', '0363100012177464',
  // herengracht-325-329 (3)
  '0363100012171900', '0363100012171899', '0363100012171898',
  // herengracht-331-335 (3)
  '0363100012171894', '0363100012171896', '0363100012171897',
  // herengracht-339-351 (4)
  '0363100012172047', '0363100012171821', '0363100012171890', '0363100012171822',
  // herengracht-353-355 (2)
  '0363100012171893', '0363100012176602',
  // herengracht-357-361 (3)
  '0363100012171892', '0363100012171891', '0363100012176590',
] as const;

/** Bounding box [west, south, east, north] of the 28-house block footprints. */
export const BLOCK_LNG_LAT_BOX: readonly [number, number, number, number] = [4.88710, 52.36895, 4.88760, 52.36986];
export const BLOCK_CENTRE_LAT_LNG: readonly [number, number] = [52.36940, 4.88735];

const CLOCK_MS = Date.parse('2026-06-18T10:00:00Z');
const SCREENS = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
} as const;

type Device = keyof typeof SCREENS;

interface ApproachSpec {
  id: string;
  canal: 'Singel' | 'Herengracht';
  direction: 'southbound' | 'northbound';
  start: [number, number];
  via: [number, number];
  end: [number, number];
}

const APPROACHES: readonly ApproachSpec[] = [
  {
    id: 'singel-southbound',
    canal: 'Singel',
    direction: 'southbound',
    // Singel west quay southbound: ~640 m north -> right past Singel 364-388 -> ~185 m south
    start: [52.375308, 4.889852],
    via: [52.369400, 4.887648],
    end: [52.367735, 4.888711],
  },
  {
    id: 'singel-northbound',
    canal: 'Singel',
    direction: 'northbound',
    // Singel east quay northbound: ~595 m south-east (Halvemaansbrug / Muntplein / Singel) -> across from Singel 388-364 -> ~205 m north
    start: [52.367003, 4.895766],
    via: [52.369611, 4.888282],
    end: [52.371948, 4.888734],
  },
  {
    id: 'herengracht-southbound',
    canal: 'Herengracht',
    direction: 'southbound',
    // Herengracht west quay southbound: ~590 m north -> across from Herengracht 325-361 -> ~190 m south
    start: [52.375114, 4.887937],
    via: [52.369400, 4.886560],
    end: [52.367718, 4.886405],
  },
  {
    id: 'herengracht-northbound',
    canal: 'Herengracht',
    direction: 'northbound',
    // Herengracht east quay northbound: ~555 m south-east -> right past Herengracht 361-325 -> ~210 m north
    start: [52.365180, 4.893800],
    via: [52.369400, 4.887060],
    end: [52.371512, 4.887239],
  },
];

interface StreetWay {
  id: string;
  name?: string;
  bridge?: boolean;
  path: [number, number][];
}

/** Build a smooth connected polyline along the real street graph in streets-routing.json. */
function buildCanalPolylines(): Map<string, [number, number][]> {
  const routing = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/extracts/amsterdam/streets-routing.json'), 'utf8')) as StreetWay[];
  const [lat0, lng0] = BLOCK_CENTRE_LAT_LNG;
  const cos0 = Math.cos(lat0 * Math.PI / 180);
  const toXY = (lat: number, lng: number): [number, number] => [(lng - lng0) * 111_320 * cos0, (lat - lat0) * 111_320];
  const dist0 = (lat: number, lng: number) => { const [x, y] = toXY(lat, lng); return Math.hypot(x, y); };

  const nearWays = routing.filter(w => Array.isArray(w.path) && w.path.some(p => dist0(p[0], p[1]) < 1000));
  const keyOf = (p: [number, number]) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`;
  const coords = new Map<string, [number, number]>();
  const adj = new Map<string, { to: string; w: number; name: string }[]>();

  // Densify long straight segments (> 25 m) so `via` snaps accurately right beside the block
  for (const way of nearWays) {
    const dense: [number, number][] = [way.path[0]];
    for (let i = 0; i + 1 < way.path.length; i++) {
      const a = way.path[i], b = way.path[i + 1];
      const [ax, ay] = toXY(a[0], a[1]), [bx, by] = toXY(b[0], b[1]);
      const len = Math.hypot(bx - ax, by - ay);
      const steps = Math.max(1, Math.ceil(len / 20));
      for (let s = 1; s <= steps; s++) {
        dense.push([a[0] + (b[0] - a[0]) * (s / steps), a[1] + (b[1] - a[1]) * (s / steps)]);
      }
    }
    for (const p of dense) coords.set(keyOf(p), p);
    for (let i = 0; i + 1 < dense.length; i++) {
      const ka = keyOf(dense[i]), kb = keyOf(dense[i + 1]);
      const [ax, ay] = toXY(dense[i][0], dense[i][1]), [bx, by] = toXY(dense[i + 1][0], dense[i + 1][1]);
      const len = Math.hypot(bx - ax, by - ay);
      if (!adj.has(ka)) adj.set(ka, []);
      if (!adj.has(kb)) adj.set(kb, []);
      adj.get(ka)!.push({ to: kb, w: len, name: way.name || '' });
      adj.get(kb)!.push({ to: ka, w: len, name: way.name || '' });
    }
  }

  const snap = (pt: [number, number], preferCanal?: string): string => {
    const [tx, ty] = toXY(pt[0], pt[1]);
    let best = '', bestScore = Infinity;
    for (const [k, [lat, lng]] of coords) {
      const [x, y] = toXY(lat, lng);
      const d = Math.hypot(x - tx, y - ty);
      const onCanal = preferCanal && (adj.get(k) || []).some(e => e.name === preferCanal);
      const score = d + (preferCanal && !onCanal ? 25 : 0);
      if (score < bestScore) { bestScore = score; best = k; }
    }
    return best;
  };

  const shortest = (start: string, end: string, canal: string): [number, number][] => {
    const dist = new Map<string, number>([[start, 0]]);
    const prev = new Map<string, string>();
    const q = new Set<string>([start]);
    while (q.size) {
      let u = '', best = Infinity;
      for (const k of q) { const d = dist.get(k)!; if (d < best) { best = d; u = k; } }
      q.delete(u);
      if (u === end) break;
      for (const e of adj.get(u) || []) {
        const penalty = e.name === canal ? 1 : 3.5;
        const nd = best + e.w * penalty;
        if (nd < (dist.get(e.to) ?? Infinity)) {
          dist.set(e.to, nd);
          prev.set(e.to, u);
          q.add(e.to);
        }
      }
    }
    const out: [number, number][] = [];
    let cur: string | undefined = end;
    while (cur) { out.unshift(coords.get(cur)!); cur = prev.get(cur); }
    return out;
  };

  const out = new Map<string, [number, number][]>();
  for (const a of APPROACHES) {
    const s = snap(a.start), v = snap(a.via, a.canal), e = snap(a.end, a.canal);
    const leg1 = shortest(s, v, a.canal);
    const leg2 = shortest(v, e, a.canal);
    out.set(a.id, [...leg1, ...leg2.slice(1)]);
  }
  return out;
}

async function buildProbeBundle(): Promise<string> {
  const res = await build({
    stdin: {
      contents: `
        export { SwapProbe, installSwapHooks, boxDistanceM, drawnIn } from './src/canalRecall/engine/swapProbe.ts';
        export { levelGpuBytes, geometryGpuBytes } from './src/canalRecall/landmarks/residentBytes.ts';
        export { RECIPE_LOOK_SHARED } from './src/canalRecall/buildingRecipe/recipeLook.ts';
      `,
      resolveDir: ROOT,
      loader: 'ts',
    },
    bundle: true,
    format: 'iife',
    globalName: '__BlockBakeProbe',
    write: false,
  });
  return res.outputFiles[0].text;
}

function bearingDeg(a: [number, number], b: [number, number]): number {
  const cos = Math.cos(((a[0] + b[0]) / 2) * Math.PI / 180);
  const dx = (b[1] - a[1]) * 111_320 * cos;
  const dy = (b[0] - a[0]) * 111_320;
  return ((Math.atan2(dx, dy) * 180 / Math.PI) + 360) % 360;
}

export interface SampleAtDistance {
  targetM: number | 'beside';
  actualDistM: number;
  riderLatLng: [number, number];
  residentIds: string[];
  residentLevels: Record<string, string>;
  visibleIds: string[];
  mainDraws: number;
  shadowDraws: number;
  mainTriangles: number;
  shadowTriangles: number;
  jsCpuBytes: number;
  levelGpuBytes: number;
  standInGpuBytes: number;
  glBufferBytes: number;
  pageGlResidentTotalMB: number | null;
  pageGlBufferMB: number | null;
}

export interface SwapHit {
  tMs: number;
  kind: string;
  key: string;
  id: string;
  distM: number | null;
  areaPx: number;
}

export interface ApproachMeasurement {
  approach: string;
  canal: string;
  direction: string;
  rideLengthM: number;
  speedMps: number;
  durationS: number;
  requests: { count: number; totalBytes: number; files: { url: string; bytes: number; status: number }[] };
  mainThread: {
    totalMs: number;
    byKind: Record<string, { calls: number; totalMs: number; maxMs: number; over05Ms: number }>;
    byId: Record<string, { parseMs: number; addMs: number; levelMs: number; totalMs: number; calls: number }>;
  };
  peakDrawsAndTriangles: {
    maxMainDraws: number;
    maxTotalDraws: number;
    maxMainTriangles: number;
    maxTotalTriangles: number;
  };
  samples: SampleAtDistance[];
  swaps: {
    allTargetSwaps: SwapHit[];
    visibleTargetSwaps: SwapHit[];
  };
}

async function runApproach(
  browser: Browser,
  site: Site,
  probeCode: string,
  approach: ApproachSpec,
  polyline: [number, number][],
  opts: { query: string; device: Device; speedMps: number },
): Promise<ApproachMeasurement> {
  const context = await browser.newContext({ ...SCREENS[opts.device] });
  await context.route(u => u.origin !== new URL(site.url).origin && /^https?:$/.test(u.protocol), r => r.abort());
  await context.addInitScript('globalThis.__name = f => f');

  const targetModelSet = new Set<string>([...TRIAL_MODEL_IDS, TRIAL_FAR_BLOCK_ID]);
  const targetObjectSet = new Set<string>([
    ...TRIAL_MODEL_IDS,
    TRIAL_FAR_BLOCK_ID,
    ...TRIAL_PAND_IDS,
    ...TRIAL_PAND_IDS.map(p => `NL.IMBAG.Pand.${p}`),
  ]);

  // Intercept HitchRecorder from t=0 so every landmark-parse / landmark-add / landmark-level slice is captured
  await context.addInitScript(({ clock, modelIds }) => {
    const w = window as any;
    let seed = 0x5eed1234;
    Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
    const Real = Date, offset = clock - Real.now();
    w.Date = class extends Real {
      constructor(...args: unknown[]) { if (args.length) super(...(args as [number])); else super(Real.now() + offset); }
      static now(): number { return Real.now() + offset; }
    };
    w.__canalRecallStillWater = true;
    w.requestIdleCallback = (run: (d: { didTimeout: boolean; timeRemaining(): number }) => void) =>
      setTimeout(() => { const end = performance.now() + 12; run({ didTimeout: false, timeRemaining: () => Math.max(0, end - performance.now()) }); }, 4);
    w.cancelIdleCallback = (id: number) => clearTimeout(id);

    const watchIds = new Set<string>(modelIds);
    w.__trialHitchMarks = [] as { kind: string; id: string; ms: number; bytes: number; inFrame: boolean; t: number }[];

    let recValue: any = undefined;
    const hookRecorder = (rec: any) => {
      if (!rec || rec.__trialHooked) return;
      rec.__trialHooked = true;
      const origEnd = rec.end.bind(rec);
      rec.end = function (kind: string, bytes = 0, id?: string | null) {
        const spBefore = this.sp;
        const t0 = spBefore > 0 && spBefore <= 16 ? this.stk[spBefore - 1] : performance.now();
        const inFrame = !!this.inFrame;
        const r = origEnd(kind, bytes, id);
        if (spBefore > 0 && spBefore <= 16 && id && watchIds.has(id) && kind.startsWith('landmark-')) {
          const ms = this.d[6];
          w.__trialHitchMarks.push({ kind, id, ms, bytes: bytes || 0, inFrame, t: t0 });
        }
        return r;
      };
      const origMark = rec.mark.bind(rec);
      rec.mark = function (kind: string, t0: number, ms: number, bytes = 0, id?: string | null) {
        const inFrame = !!this.inFrame;
        const r = origMark(kind, t0, ms, bytes, id);
        if (id && watchIds.has(id) && kind.startsWith('landmark-')) {
          w.__trialHitchMarks.push({ kind, id, ms, bytes: bytes || 0, inFrame, t: t0 });
        }
        return r;
      };
    };

    Object.defineProperty(globalThis, '__canalHitchRecorder', {
      configurable: true,
      get() { return recValue; },
      set(v) { recValue = v; hookRecorder(v); },
    });

    if (Object.keys({}).length) {
      localStorage.setItem('__noop', '');
    }
  }, { clock: CLOCK_MS, modelIds: [...targetModelSet] });

  await context.addInitScript(({ key }) => {
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key) ?? '{}') }));
  }, { key: PREFERENCES_STORAGE_KEY });

  const page = await context.newPage();
  const requests: { url: string; bytes: number; status: number }[] = [];
  const modelUrlRe = new RegExp(`/models/(${[...targetModelSet].join('|')}|trial-singel-herengracht-block)(?:\\.[^/?]+)?\\.glb\\b`);

  page.on('response', async res => {
    const url = res.url();
    if (!modelUrlRe.test(url)) return;
    try {
      const body = await res.body();
      requests.push({ url: new URL(url).pathname + new URL(url).search, bytes: body.byteLength, status: res.status() });
    } catch {
      const cl = Number(res.headers()['content-length'] || 0);
      requests.push({ url: new URL(url).pathname + new URL(url).search, bytes: cl, status: res.status() });
    }
  });

  const startPt = polyline[0];
  const startHeading = bearingDeg(polyline[0], polyline[1]);
  const url = `${site.url}/canal-drive/?at=${startPt[0].toFixed(6)},${startPt[1].toFixed(6)},${startHeading.toFixed(1)}&cam=fps&tier=high&governor=0&detailNotch=0&teach=0&renderOnChange=0&glCounters=1${opts.query ? `&${opts.query.replace(/^[?&]/, '')}` : ''}`;

  try {
    await page.goto(url);
    await page.waitForFunction(() => {
      const g = (window as any).canalRecallGame;
      return g?.player && g.camera?.introOverview === 0 && g.state >= 3 && g.vectorMap?._sharedFrame?.renderer;
    }, null, { timeout: 180_000, polling: 250 });

    await page.addScriptTag({ content: probeCode });

    // Park at start (> 550 m away), disable quiz interrupts, and install SwapProbe early (probe.on = false while initial city settles)
    await page.evaluate(({ startPt, startHeading }) => {
      const w = window as any, g = w.canalRecallGame, vm = g.vectorMap, l = g.osmLoader, ppm = 3;
      g.state = 4;
      g.freeRide = true;
      g.maxAsksPerMinute = 0;
      g._updateCanalQuiz = () => {};
      g._updateBridgeQuiz = () => {};
      if (w.CanalRecallCar) w.CanalRecallCar = { ...w.CanalRecallCar, constrainCarToRoad: () => 'on-road', trackDeadEnd: () => false };

      const placeAt = (lat: number, lng: number, hdg: number) => {
        const at = l.latLngToWorld(lat, lng);
        g.player.x = at.x; g.player.y = at.y;
        g.player.angle = (hdg - 90) * Math.PI / 180;
        g.player.speed = 0; g.player.vx = 0; g.player.vy = 0;
      };
      placeAt(startPt[0], startPt[1], startHeading);
      g.player.handleInput = () => {};
      g.player.update = function () { this.speed = 0; this.vx = 0; this.vy = 0; };
      g.viewMode = g.camera.viewMode = 'chase';
      vm.setCamView?.('fps');
      g.camera.resetForRide?.(g.player);

      const sf = vm._sharedFrame;
      const riderLngLat = (): [number, number] | null => {
        const kLng = 111_320 * Math.cos(l._lastCenterLat * Math.PI / 180) * ppm;
        const lng = l._lastCenterLng + (g.player.x - l._lastOffsetX) / kLng;
        const lat = l._lastCenterLat - (g.player.y - l._lastOffsetY) / (111_320 * ppm);
        return [lng, lat];
      };
      w.__riderLngLat = riderLngLat;
      const probe = new w.__BlockBakeProbe.SwapProbe({ THREE: sf.THREE, scene: sf.scene, camera: sf.camera, renderer: sf.renderer }, 0.5);
      probe.on = false;
      const hooked = w.__BlockBakeProbe.installSwapHooks(vm, probe, riderLngLat);
      // Also hook SignatureLandmarks._commitTrialBlockSwap so atomic far<->full handovers record their exact on-screen areaPx!
      const sl = vm._signatureLandmarks;
      if (sl && typeof sl._commitTrialBlockSwap === 'function') {
        const origCommit = sl._commitTrialBlockSwap.bind(sl);
        sl._commitTrialBlockSwap = (mode: 'full' | 'far', entries: any[]) => {
          origCommit(mode, entries);
          if (!probe.on || !entries?.length) return;
          const at = riderLngLat();
          const draws: any[] = [];
          const objects: { id: string; distM: number | null }[] = [];
          entries.forEach((entry: any, idx: number) => {
            const pid = idx + 1;
            const a = entry?.spec?.surveyed?.anchor || entry?.spec?.footprint?.centre;
            const distM = a && at ? w.__BlockBakeProbe.boxDistanceM([a[0], a[1], a[0], a[1]], at) : null;
            objects.push({ id: String(entry?.spec?.id), distM });
            entry?.imported?.traverse?.((o: any) => {
              if ((o.isMesh || o.isInstancedMesh) && o.geometry && !o.isSkinnedMesh) {
                draws.push({
                  geometry: o.geometry,
                  matrix: () => o.matrixWorld,
                  drawn: () => w.__BlockBakeProbe.drawnIn(o, sf?.scene),
                  pids: { by: 'whole', pid },
                });
              }
            });
          });
          if (objects.length && draws.length) {
            probe.push({
              t: Math.max(0, performance.now() - probe.t0),
              kind: mode === 'full' ? 'block-far→full' : 'block-full→far',
              key: `trial-block:${mode}`,
              objects,
              draws,
            });
          }
        };
      }
      w.__trialSwapProbe = { probe, hooked };
    }, { startPt, startHeading });

    // Wait for world at start (~600 m from block) to settle before starting the ride
    const settleDeadline = Date.now() + 120_000;
    let calm = 0;
    while (Date.now() < settleDeadline) {
      const pending = await page.evaluate(({ startPt, startHeading }) => {
        const w = window as any, g = w.canalRecallGame, vm = g.vectorMap, l = g.osmLoader;
        const at = l.latLngToWorld(startPt[0], startPt[1]);
        g.player.x = at.x; g.player.y = at.y;
        g.player.angle = (startHeading - 90) * Math.PI / 180;
        const ws = vm.worldSettled(), tb = vm._threeBuildings, t = vm._inventoryTrees;
        const trees = !!t && (t.busy ? t.busy() : !!(t.enabled && (!t.ready || t.pending?.size || t.queue?.length || t.cellJob || t.cellQueue?.length)));
        vm.host?.triggerRepaint?.();
        return [
          ...['ground', 'city', 'buildings', 'far', 'baked'].filter(k => !ws[k]),
          ...vm.pendingWork(),
          ...(tb?.loadingCount ? ['chunks'] : []),
          ...(trees ? ['trees'] : []),
          ...(w.__canalPlanting?.busy ? ['planting'] : []),
        ];
      }, { startPt, startHeading });
      const netIdle = site.traffic().idleMs >= 1200;
      if (!pending.length && netIdle) {
        calm++;
        if (calm >= 3) break;
      } else {
        calm = 0;
      }
      await page.waitForTimeout(350);
    }

    // Start SwapProbe & ride along the canal polyline at bike speed from the saddle (cam=fps)!
    const rideStartMs = Date.now();
    const rideInfo = await page.evaluate(({ polyline, speedMps, modelIds, blockBox }) => {
      const w = window as any, g = w.canalRecallGame, vm = g.vectorMap, l = g.osmLoader, ppm = 3;
      const probe = w.__trialSwapProbe.probe;
      probe.start();
      if (w.__canalPerf?.gl?.markWarm) w.__canalPerf.gl.markWarm();

      const watchModels = new Set<string>(modelIds);
      const { boxDistanceM, levelGpuBytes, geometryGpuBytes, RECIPE_LOOK_SHARED } = w.__BlockBakeProbe;
      const skipSharedMat = (mat: any) => !!mat?.userData?.[RECIPE_LOOK_SHARED];

      // Build cumulative distance table in metres along polyline
      const cos0 = Math.cos(52.3694 * Math.PI / 180);
      const cumM = [0];
      for (let i = 1; i < polyline.length; i++) {
        const dx = (polyline[i][1] - polyline[i - 1][1]) * 111_320 * cos0;
        const dy = (polyline[i][0] - polyline[i - 1][0]) * 111_320;
        cumM.push(cumM[i - 1] + Math.hypot(dx, dy));
      }
      const totalM = cumM[cumM.length - 1];

      const inspectModelsNow = (targetM: number | 'beside', distM: number, lat: number, lng: number) => {
        const sl = vm._signatureLandmarks;
        const renderer = vm._sharedFrame?.renderer;
        const glRes = w.__canalPerf?.gl?.counters?.resident;
        const glRep = w.__canalPerf?.gl?.report?.()?.resident ?? null;

        const entries = (sl?._entries || []).filter((e: any) => watchModels.has(e?.spec?.id));
        const residentIds: string[] = [];
        const residentLevels: Record<string, string> = {};
        const visibleIds: string[] = [];
        let mainDraws = 0, shadowDraws = 0, mainTriangles = 0, shadowTriangles = 0;
        let lvlGpu = 0, standInGpu = 0, glBufBytes = 0;

        const seenCpuBuffers = new Set<object>();
        const targetGeometries = new Set<object>();
        let jsCpuBytes = 0;

        const addAttrMemory = (attr: any) => {
          if (!attr) return;
          const arr = attr.isInterleavedBufferAttribute ? attr.data?.array : attr.array;
          if (arr && arr.byteLength > 0 && !seenCpuBuffers.has(arr)) {
            seenCpuBuffers.add(arr);
            jsCpuBytes += arr.byteLength;
          }
        };

        const walkRootCpuAndGl = (root: any) => {
          if (!root) return;
          root.traverse?.((o: any) => {
            const geom = o.geometry;
            if (!geom) return;
            targetGeometries.add(geom);
            for (const a of Object.values(geom.attributes || {})) addAttrMemory(a);
            addAttrMemory(geom.index);
          });
        };

        for (const e of entries) {
          const id = String(e.spec.id);
          residentIds.push(id);
          residentLevels[id] = String(e.level || 'full');
          const shown = !!e.holder?.visible;
          if (shown) visibleIds.push(id);

          lvlGpu += levelGpuBytes(e.imported, skipSharedMat);
          if (e.spare && e.spare !== e.imported) lvlGpu += levelGpuBytes(e.spare, skipSharedMat);
          walkRootCpuAndGl(e.imported);
          if (e.spare && e.spare !== e.imported) walkRootCpuAndGl(e.spare);

          if (e.standIn?.object) {
            walkRootCpuAndGl(e.standIn.object);
            e.standIn.object.traverse?.((so: any) => {
              if (so.isMesh && so.geometry) standInGpu += geometryGpuBytes(so.geometry);
            });
          }

          if (shown) {
            if (e.batched?.length) {
              // Batched into LandmarkBatch: counts its triangles, 0 separate draws (part of 1 BatchedMesh call)
              for (const bm of e.batched) {
                const idx = bm.geometry?.index, pos = bm.geometry?.attributes?.position;
                mainTriangles += Math.round((idx ? idx.count : pos?.count ?? 0) / 3);
              }
            } else {
              let castMeshes = 0;
              e.imported?.traverse?.((o: any) => {
                if (!o.isMesh || !o.geometry || o.visible === false) return;
                // Check ancestor visibility up to imported
                let cur = o;
                while (cur && cur !== e.imported) { if (cur.visible === false) return; cur = cur.parent; }
                mainDraws++;
                const idx = o.geometry.index, pos = o.geometry.attributes?.position;
                const tris = Math.round((idx ? idx.count : pos?.count ?? 0) / 3);
                mainTriangles += tris;
                if (o.castShadow) {
                  castMeshes++;
                  shadowTriangles += tris;
                }
              });
              if (e.standIn?.object) {
                let sDraws = 0, sTris = 0;
                e.standIn.object.traverse?.((so: any) => {
                  if (so.isMesh && so.geometry && so.visible !== false) {
                    sDraws++;
                    const idx = so.geometry.index, pos = so.geometry.attributes?.position;
                    sTris += Math.round((idx ? idx.count : pos?.count ?? 0) / 3);
                  }
                });
                shadowDraws += sDraws;
                shadowTriangles += sTris;
              } else {
                shadowDraws += castMeshes;
              }
            }
          }
        }

        // Sum exact WebGL gl.bufferData bytes from GlResident's WeakRef<BufferGeometry> buffer tags!
        if (glRes?.tags && glRes?.sizes?.buffer && targetGeometries.size > 0) {
          for (const [buf, token] of glRes.tags.entries()) {
            if (token instanceof WeakRef) {
              const g = token.deref();
              if (g && targetGeometries.has(g)) {
                const sz = glRes.sizes.buffer.get(buf);
                if (typeof sz === 'number') glBufBytes += sz;
              }
            }
          }
        }
        void renderer;

        return {
          targetM,
          actualDistM: +distM.toFixed(1),
          riderLatLng: [+lat.toFixed(6), +lng.toFixed(6)] as [number, number],
          residentIds,
          residentLevels,
          visibleIds,
          mainDraws,
          shadowDraws,
          mainTriangles,
          shadowTriangles,
          jsCpuBytes,
          levelGpuBytes: lvlGpu,
          standInGpuBytes: standInGpu,
          glBufferBytes: glBufBytes,
          pageGlResidentTotalMB: glRep?.totalMB ?? null,
          pageGlBufferMB: glRep?.bufferMB ?? null,
        };
      };

      const thresholds = [500, 300, 100];
      const takenThresholds = new Set<number>();
      const samples: any[] = [];
      let closestDistM = Infinity;
      let closestSample: any = null;
      let passedClosest = false;

      let peakMainDraws = 0, peakTotalDraws = 0, peakMainTriangles = 0, peakTotalTriangles = 0;
      let alongM = 0, seg = 1;

      w.__trialRideState = { done: false, samples: () => ({ samples, closestSample, peakMainDraws, peakTotalDraws, peakMainTriangles, peakTotalTriangles }) };

      g.player.update = function (dt: number) {
        g.state = 4;
        g.freeRide = true;
        if (w.__trialRideState.done) {
          this.speed = 0; this.vx = 0; this.vy = 0;
          return;
        }
        const stepDt = Math.min(dt, 0.05);
        alongM += speedMps * stepDt;
        if (alongM >= totalM) {
          alongM = totalM;
          w.__trialRideState.done = true;
        }
        while (seg < polyline.length - 1 && cumM[seg] < alongM) seg++;
        const a = polyline[seg - 1], b = polyline[seg];
        const t = (alongM - cumM[seg - 1]) / Math.max(1e-6, cumM[seg] - cumM[seg - 1]);
        const lat = a[0] + (b[0] - a[0]) * t;
        const lng = a[1] + (b[1] - a[1]) * t;
        const world = l.latLngToWorld(lat, lng);
        const worldNext = l.latLngToWorld(b[0], b[1]);
        const targetAngle = Math.atan2(worldNext.y - world.y, worldNext.x - world.x);
        let da = targetAngle - this.angle;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        this.x = world.x;
        this.y = world.y;
        this.angle = alongM < 2 ? targetAngle : this.angle + da * Math.min(1, stepDt * 8);
        const vPx = speedMps * ppm;
        this.speed = vPx;
        this.vx = Math.cos(this.angle) * vPx;
        this.vy = Math.sin(this.angle) * vPx;

        const dM = boxDistanceM(blockBox, [lng, lat]);
        const snap = inspectModelsNow(-1, dM, lat, lng);
        if (snap.mainDraws > peakMainDraws) peakMainDraws = snap.mainDraws;
        if (snap.mainDraws + snap.shadowDraws > peakTotalDraws) peakTotalDraws = snap.mainDraws + snap.shadowDraws;
        if (snap.mainTriangles > peakMainTriangles) peakMainTriangles = snap.mainTriangles;
        if (snap.mainTriangles + snap.shadowTriangles > peakTotalTriangles) peakTotalTriangles = snap.mainTriangles + snap.shadowTriangles;

        if (!passedClosest) {
          for (const th of thresholds) {
            if (!takenThresholds.has(th) && dM <= th) {
              takenThresholds.add(th);
              samples.push({ ...snap, targetM: th });
            }
          }
        }
        if (dM < closestDistM) {
          closestDistM = dM;
          closestSample = { ...snap, targetM: 'beside' };
        } else if (dM > closestDistM + 15) {
          passedClosest = true;
        }
        vm.host?.triggerRepaint?.();
      };
      vm.host?.triggerRepaint?.();

      return { totalM: +totalM.toFixed(1) };
    }, {
      polyline,
      speedMps: opts.speedMps,
      modelIds: [...targetModelSet],
      blockBox: [...BLOCK_LNG_LAT_BOX],
    });

    await page.waitForFunction(() => (window as any).__trialRideState?.done === true, null, {
      timeout: Math.max(180_000, Math.ceil((rideInfo.totalM / opts.speedMps) * 3000)),
      polling: 250,
    });
    // Allow trailing SwapProbe queue & final frame to flush
    await page.evaluate(() => (window as any).canalRecallGame?.vectorMap?.host?.triggerRepaint?.());
    await page.waitForTimeout(800);

    const durationS = +((Date.now() - rideStartMs) / 1000).toFixed(1);

    const collected = await page.evaluate(({ targetObjects }) => {
      const w = window as any;
      const watchSet = new Set<string>(targetObjects);
      const rideData = w.__trialRideState.samples();
      const orderedSamples = [...rideData.samples];
      if (rideData.closestSample) orderedSamples.push(rideData.closestSample);

      const marks: { kind: string; id: string; ms: number; bytes: number; inFrame: boolean; t: number }[] = w.__trialHitchMarks || [];
      const records: { t: number; kind: string; key: string; objects: { id: string; distM: number | null; areaPx: number }[] }[] =
        w.__trialSwapProbe?.probe?.records || [];

      const matchingSwaps: SwapHit[] = [];
      for (const r of records) {
        for (const o of r.objects) {
          if (watchSet.has(o.id)) {
            matchingSwaps.push({
              tMs: Math.round(r.t),
              kind: r.kind,
              key: r.key,
              id: o.id,
              distM: o.distM,
              areaPx: o.areaPx,
            });
          }
        }
      }
      return {
        marks,
        orderedSamples,
        peaks: {
          maxMainDraws: rideData.peakMainDraws,
          maxTotalDraws: rideData.peakTotalDraws,
          maxMainTriangles: rideData.peakMainTriangles,
          maxTotalTriangles: rideData.peakTotalTriangles,
        },
        matchingSwaps,
      };
    }, { targetObjects: [...targetObjectSet] });

    // Aggregate HitchRecorder landmark-* main-thread time
    const byKind: Record<string, { calls: number; totalMs: number; maxMs: number; over05Ms: number }> = {};
    const byId: Record<string, { parseMs: number; addMs: number; levelMs: number; totalMs: number; calls: number }> = {};
    let totalMs = 0;
    for (const m of collected.marks) {
      totalMs += m.ms;
      const k = byKind[m.kind] ??= { calls: 0, totalMs: 0, maxMs: 0, over05Ms: 0 };
      k.calls++;
      k.totalMs += m.ms;
      if (m.ms > k.maxMs) k.maxMs = m.ms;
      if (m.ms >= 0.5) k.over05Ms += m.ms;

      const row = byId[m.id] ??= { parseMs: 0, addMs: 0, levelMs: 0, totalMs: 0, calls: 0 };
      row.calls++;
      row.totalMs += m.ms;
      if (m.kind === 'landmark-parse') row.parseMs += m.ms;
      else if (m.kind === 'landmark-add') row.addMs += m.ms;
      else if (m.kind === 'landmark-level') row.levelMs += m.ms;
    }
    for (const k of Object.values(byKind)) {
      k.totalMs = +k.totalMs.toFixed(2);
      k.maxMs = +k.maxMs.toFixed(2);
      k.over05Ms = +k.over05Ms.toFixed(2);
    }
    for (const r of Object.values(byId)) {
      r.parseMs = +r.parseMs.toFixed(2);
      r.addMs = +r.addMs.toFixed(2);
      r.levelMs = +r.levelMs.toFixed(2);
      r.totalMs = +r.totalMs.toFixed(2);
    }

    const totalBytes = requests.reduce((s, r) => s + r.bytes, 0);

    return {
      approach: approach.id,
      canal: approach.canal,
      direction: approach.direction,
      rideLengthM: rideInfo.totalM,
      speedMps: opts.speedMps,
      durationS,
      requests: { count: requests.length, totalBytes, files: requests },
      mainThread: { totalMs: +totalMs.toFixed(2), byKind, byId },
      peakDrawsAndTriangles: collected.peaks,
      samples: collected.orderedSamples,
      swaps: {
        allTargetSwaps: collected.matchingSwaps,
        visibleTargetSwaps: collected.matchingSwaps.filter(s => s.areaPx > 0),
      },
    };
  } finally {
    await context.close();
  }
}

async function main(): Promise<void> {
  const arg = (name: string, fallback: string) => {
    const found = process.argv.find(a => a.startsWith(`--${name}=`));
    return found ? found.slice(name.length + 3) : fallback;
  };
  const query = arg('query', '');
  const device = arg('device', 'desktop') as Device;
  const speedMps = Number(arg('speed-mps', '12'));
  const jobs = Math.max(1, Number(arg('jobs', '2')));
  const outFile = arg('out', '');
  const only = arg('only', '');

  const polylines = buildCanalPolylines();
  const probeCode = await buildProbeBundle();
  const selected = only ? APPROACHES.filter(a => only.split(',').includes(a.id)) : [...APPROACHES];

  const browser = await launchBrowser();
  const resultsByIndex: (ApproachMeasurement | null)[] = new Array(selected.length).fill(null);
  try {
    let nextIdx = 0;
    const worker = async () => {
      for (;;) {
        const idx = nextIdx++;
        if (idx >= selected.length) return;
        const app = selected[idx];
        const site = await serveSite(ROOT);
        try {
          console.error(`[measure-block-bake-trial] Running ${app.id} (device=${device}, query="${query}", speed=${speedMps} m/s)...`);
          const res = await runApproach(browser, site, probeCode, app, polylines.get(app.id)!, { query, device, speedMps });
          resultsByIndex[idx] = res;
          console.error(
            `[measure-block-bake-trial] ${app.id} done in ${res.durationS}s: ` +
            `reqs=${res.requests.count} (${(res.requests.totalBytes / 1024).toFixed(1)} KB), ` +
            `landmark-*=${res.mainThread.totalMs} ms, ` +
            `peakDraws=${res.peakDrawsAndTriangles.maxMainDraws}+${res.peakDrawsAndTriangles.maxTotalDraws - res.peakDrawsAndTriangles.maxMainDraws}sh, ` +
            `peakTris=${res.peakDrawsAndTriangles.maxMainTriangles}, ` +
            `visibleSwaps=${res.swaps.visibleTargetSwaps.length}`,
          );
        } finally {
          site.close();
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(jobs, selected.length) }, () => worker()));
  } finally {
    await browser.close();
  }
  const results = resultsByIndex.filter((r): r is ApproachMeasurement => r !== null);

  const report = {
    generatedAt: new Date().toISOString(),
    query,
    device,
    speedMps,
    blockModels: TRIAL_MODEL_IDS,
    pandCount: TRIAL_PAND_IDS.length,
    approaches: results,
  };

  const json = JSON.stringify(report, null, 2);
  if (outFile) {
    fs.mkdirSync(path.dirname(path.resolve(ROOT, outFile)), { recursive: true });
    fs.writeFileSync(path.resolve(ROOT, outFile), json + '\n');
    console.error(`[measure-block-bake-trial] Wrote ${outFile}`);
  }
  console.log(json);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await main();
}
