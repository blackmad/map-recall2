import { test, expect, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { openRoute } from './helpers';
import { AB_SPOTS } from '../../scripts/world/abSpots';

// `?world=v1` (the default since 2026-11-01) against the live tile path (`?world=live`) at the world-compiler sentinels (lane L3, issue #130).
// Opt-in measurement until world-v1 is published:
//   WORLD_AB=1 [WORLD_DIR=artifacts/world/staging] [BUNDLES_DIR=dir] PW_PORT=4525 \
//     /tmp/canal-pw.sh npx playwright test world-v1-ab --project=desktop
// WORLD_DIR serves staged cells at /data/extracts/amsterdam/world-v1/ (nothing is published);
// BUNDLES_DIR serves *.bundle.js built from this checkout, for both variants alike.
// Per spot it records: the styled resident features per tile (hash), the three.js layer's stats, the
// screenshot difference, and world-v1 cell decode ms; output under artifacts/world/ab/.
// Per tile it also dumps the resident ids and a hash of each styled feature (ids-<spot>-<variant>.json), and
// compare.json lists, per tile, the ids only in world, only in default, and styled differently.
// First it runs scripts/world/verify.ts on WORLD_DIR: cells compiled from an older extract or older code
// differ for that reason alone (the 2026-10-30 Westerkerk A/B), and that is a compile step, not a runtime bug.
// WORLD_AB_STALE=1 skips that gate (to measure stale cells on purpose).
// AB_CAMERA=fixed: the chase camera lands sub-pixel differently on every load, so default vs default differs in
// 0.65-1.1 M of 1.3 M pixels (2026-10-31) and no pixel claim can be proven. Fixed mode stops the game driving the
// world camera after settle (`sync`/`aimAtWorld` held), sets one pose per spot through the WorldView API
// (`jumpToLngLat`, as engine-parity.spec replays poses), settles again and reads the world canvas itself
// (`captureFrame`: no HUD, no car sprite). Run it with AB_NOISE=1 to show the floor before a policy claim.
// AB_OWNERS=1 (with AB_CAMERA=fixed) also writes per-spot owner frames; scripts/world/classify-ab-owners.ts turns
// them into diff images classed coverage / chunk / shadow / shading / edge, by pand, roof or wall, and mesh. First
// result (materials, 2026-11-01): every pixel over 30 at four spots is the cells' centimetre heights (cells compiled
// --no-policy give 0 px there and identical styled features); the fifth (ijburg-edge, 141 px) is the own ground's
// LOD at the far edge.
test.skip(!process.env.WORLD_AB, 'set WORLD_AB=1 to measure');

const OUT = process.env.AB_DIR || 'artifacts/world/ab';
const WORLD_DIR = path.resolve(process.env.WORLD_DIR || 'artifacts/world/staging');
const SPOTS = AB_SPOTS;
// AB_SPOTS=westerkerk,nassaukade measures a subset (diagnosis runs).
const SPOT_FILTER = (process.env.AB_SPOTS ?? '').split(',').filter(Boolean);
const RUN_SPOTS = SPOT_FILTER.length ? SPOTS.filter(s => SPOT_FILTER.includes(s.name)) : SPOTS;
// AB_QUERY='&x=1' is added to both variants (e.g. `buildingSource=0`: the default path without MapLibre's copy of the
// buildings, which world-v1 never makes). AB_NOISE=1 adds a second default run: default vs default2 is the noise floor.
const AB_QUERY = (process.env.AB_QUERY ?? '').replace(/^[?&]/, '');
const withQuery = (q: string) => (q || AB_QUERY ? `?${[q.replace(/^\?/, ''), AB_QUERY].filter(Boolean).join('&')}` : '');
const FIXED_CAMERA = process.env.AB_CAMERA === 'fixed';
// AB_ZOOM=18.5: hold the fixed shots closer (default 17.5), for looks that change with camera distance.
const FIXED_ZOOM = Number(process.env.AB_ZOOM) || 17.5;
/** Degrees clockwise from north, from the spot to the face it looks at. */
const bearingOf = (at: readonly number[], face: readonly number[]) =>
  Math.atan2((face[0] - at[0]) * Math.cos(at[1] * Math.PI / 180), face[1] - at[1]) * 180 / Math.PI;
// The first page load of a run renders a different state from every later one (~1 K px of edges and seams at
// Westerkerk, 353 over 30; byte-identical within each state; camera, lifts, styled features and chunk sets equal;
// not worker vs inline builds, not install order; 2026-11-01, cause open). With AB_CAMERA=fixed a throwaway load runs
// first, so default, world and default2 are all later loads.
// AB_B_QUERY replaces `world=v1` as the B side (files keep the name `world`), for frozen-frame pins of other flags. The
// quality-tier pin (#129): on a real GPU the probe must pick `high` and leave nothing behind, so auto equals `?tier=high`
// to the pixel; `?tier=` skips the probe. Headed (Metal), own engine, governor off so neither side steps:
//   ENGINE=own WORLD_AB=1 WORLD_AB_STALE=1 AB_CAMERA=fixed AB_DPR=2 AB_SPOTS=westerkerk,nassaukade AB_QUERY=governor=0 \
//     AB_B_QUERY=tier=high npx playwright test world-v1-ab --project=desktop --headed
// Since 2026-11-01 the compiled cells are the default world: the world A/B's A side asks `world=live` explicitly, while a
// pin of another flag leaves both sides on the default world.
const B_QUERY = (process.env.AB_B_QUERY ?? 'world=v1').replace(/^[?&]/, '');
const A_QUERY = process.env.AB_B_QUERY ? '' : 'world=live';
if (Number(process.env.AB_DPR) > 0) test.use({ deviceScaleFactor: Number(process.env.AB_DPR) });
const VARIANTS = [...(process.env.AB_CAMERA === 'fixed' && !process.env.AB_NO_WARMUP ? [{ name: 'warmup', query: withQuery(A_QUERY) }] : []), { name: 'default', query: withQuery(A_QUERY) }, { name: 'world', query: withQuery(B_QUERY) }, ...(process.env.AB_NOISE ? [{ name: 'default2', query: withQuery(A_QUERY) }] : [])];

async function serve(page: Page) {
  // On the context, so a worker's cell fetches are served too.
  await page.context().route(/\/data\/extracts\/amsterdam\/world-v1\/(.+)$/, route => {
    const rel = /world-v1\/([^?]+)/.exec(route.request().url())![1], file = path.join(WORLD_DIR, rel);
    if (!file.startsWith(WORLD_DIR) || !existsSync(file)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ body: readFileSync(file), contentType: rel.endsWith('.json') ? 'application/json' : 'application/octet-stream' });
  });
  if (process.env.BUNDLES_DIR) await page.route(/\/canal-drive\/js\/([\w-]+\.bundle\.js)(\?.*)?$/, route => {
    const file = path.join(process.env.BUNDLES_DIR!, /\/([\w-]+\.bundle\.js)/.exec(route.request().url())![1]);
    return existsSync(file) ? route.fulfill({ body: readFileSync(file), contentType: 'application/javascript' }) : route.continue();
  });
}

async function park(page: Page, at: readonly number[], face: readonly number[]) {
  await page.evaluate(({ at, face }) => {
    const g = (window as any).canalRecallGame, L = g.osmLoader;
    const k = 111320 * Math.cos(L._lastCenterLat * Math.PI / 180) * PIXELS_PER_METER;
    const toWorld = ([lng, lat]: number[]) => ({ x: L._lastOffsetX + (lng - L._lastCenterLng) * k, y: L._lastOffsetY - (lat - L._lastCenterLat) * 111320 * PIXELS_PER_METER });
    const a = toWorld(at as number[]), b = toWorld(face as number[]);
    g._updateCanalQuiz = () => {}; g._updateBridgeQuiz = () => {};
    g.player.x = a.x; g.player.y = a.y; g.player.angle = Math.atan2(b.y - a.y, b.x - a.x);
    g.player.speed = 0; g.player.vx = 0; g.player.vy = 0;
    g.viewMode = 'chase'; g.camera.viewMode = 'chase'; g.camera.northUp = false;
  }, { at, face });
}

/** Hold the world camera at one pose per spot (AB_CAMERA=fixed) and return the world canvas as PNG bytes. */
async function fixedShot(page: Page, at: readonly number[], face: readonly number[], owners?: Record<string, any>): Promise<Buffer> {
  const pose = { center: [at[0], at[1]] as [number, number], zoom: FIXED_ZOOM, bearing: bearingOf(at, face) };
  await page.evaluate((pose) => {
    const vm = (window as any).canalRecallGame.vectorMap;
    vm.__abHeld ??= { sync: vm.sync, aimAtWorld: vm.aimAtWorld };
    vm.sync = () => {}; vm.aimAtWorld = () => {};
    // The player's vehicle is posed and animated per frame (wheel spin, lean): nearly every > 30 px pixel of default
    // vs default2 (materials, 2026-11-01). Off every camera layer, so neither the main nor the shadow pass draws it.
    for (const top of vm._sharedFrame?.scene?.children ?? []) {
      if (!/(^|\/)player-/.test(`${top.userData?.participant ?? ''} ${top.name ?? ''}`)) continue;
      top.traverse((o: any) => o.layers?.disableAll?.());
    }
    // The camera's elevation is the rider's eased surface height, which a jump keeps: whatever the ride left behind
    // when sync was held (0.26 m in one load, 0.29 m in the next at the Westerkerk: a 0.05–0.13 px vertical shift over
    // the whole frame, 1.5–3.2 M px of 1–3 level emboss, #129 2026-11-01). Pin it to the ground under the pose.
    const g = vm._ownGround;
    vm.jumpToLngLat({ ...pose, pitch: vm.pitchForViewMode('chase'), elevation: g?.ready ? g.heightAt(pose.center) : 0 });
  }, pose);
  await settled(page, 'fixed shot, first jump');
  // The own ground re-plans its ring only after the centre moves RESIDENCY_STEP_M from where it last planned, so each
  // cell's LOD is a function of the path that led to the pose (ijburg-edge: one far cell at lod1 in one variant, its
  // neighbour at lod0 in the other, 141 px over 30, 2026-11-01). Re-plan at the held pose and wait for the builds.
  // Builds done and every arrival's dissolve (a per-cell screen-door clone over FADE_MS) finished: `settled`'s ground phase.
  await page.evaluate(() => { const g = (window as any).canalRecallGame.vectorMap._ownGround; if (g?.centre && g.ready) { g.residencyAt = null; g.updateResidency(); } });
  await settled(page, 'fixed shot, ground re-planned');
  // Jump again now the ground is in, so the pose is set over the same ground in every load (the camera's matrices are
  // recorded with the owner frames: identical in every load measured, 2026-11-01).
  await page.evaluate((pose) => { const vm = (window as any).canalRecallGame.vectorMap, g = vm._ownGround; vm.jumpToLngLat({ ...pose, pitch: vm.pitchForViewMode('chase'), elevation: g?.ready ? g.heightAt(pose.center) : 0 }); }, pose);
  await settled(page, 'fixed shot, second jump');
  // The shadow map is redrawn only when its snapped box or the root-level caster signature changes, and between
  // redraws it is re-aimed at the moving origin: what it holds depends on when the last redraw happened. Its snap
  // grid (sharedFrame.ts absOf) is anchored at the first map centre the frame saw, which is wherever the boot
  // happened to be: a different texel grid each run, so every shadow edge rasterised differently (the remaining
  // default vs default2 speckle, 2026-11-01). Re-anchor at the held pose and redraw, so the shot is a function of
  // the scene and the pose, not of the path that led to it.
  await page.evaluate(() => {
    const frame = (window as any).canalRecallGame.vectorMap._sharedFrame;
    if (!frame) return;
    frame.anchor = null;
    // Opaque draws ordered by creation-independent keys (depth, then the object's name path and material) instead of
    // three's material and mesh ids, which follow load order: coplanar ties then resolve the same way in every run.
    // With the re-anchor: 0 px default vs default2 at all five spots; without the sort the same anchor gave 7 px in
    // one run and 2,647 px > 30 in the next (2026-11-01). AB_SORT=three keeps three's order.
    if ((window as any).__abStableSort && frame.renderer?.setOpaqueSort) {
      // Facade chunk meshes are unnamed and share one origin (equal z): their chunk key goes in the sort key, so two
      // chunks draw in the same order whatever order they installed in.
      const chunkOf = new Map<any, string>();
      for (const [key, e] of (window as any).canalRecallGame.vectorMap._threeBuildings?.chunks ?? []) if (e.mesh) chunkOf.set(e.mesh, key);
      const keyOf = new WeakMap<object, string>();
      const k = (o: any, m: any) => { let v = keyOf.get(o); if (v === undefined) { let n = ''; for (let p = o; p; p = p.parent) n = `${chunkOf.get(p) ?? p.name ?? ''}${p.name || chunkOf.has(p) ? '' : p.type}/${n}`; v = `${m.type}:${m.name}|${n}`; keyOf.set(o, v); } return v; };
      frame.renderer.setOpaqueSort((a: any, b: any) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (a.z - b.z) || (k(a.object, a.material) < k(b.object, b.material) ? -1 : k(a.object, a.material) > k(b.object, b.material) ? 1 : 0));
    }
    frame.invalidateShadows?.();
  });
  const url: string = await page.evaluate(() => (window as any).canalRecallGame.vectorMap.captureFrame().then((c: HTMLCanvasElement | null) => c?.toDataURL('image/png') ?? ''));
  // The camera at capture (before the held sync is restored): a whole-frame emboss between loads is a sub-pixel pose.
  shotCameras.push(await page.evaluate(() => {
    const vm = (window as any).canalRecallGame.vectorMap, f = vm._sharedFrame, cm = vm.cameraMap?.camera ?? vm.cameraMap;
    return { clip: f ? Array.from(f.camera.projectionMatrix.elements as number[]) : null, state: cm ? { lng: cm.lng, lat: cm.lat, zoom: cm.zoom, bearing: cm.bearing, pitch: cm.pitch, elevation: cm.elevation, fovDeg: cm.fovDeg } : null };
  }));
  // AB_PICK="x,y;x,y" (CSS px): the building under each point at the held pose, with its roof and colour properties.
  if (process.env.AB_PICK) shotPicks.push(await page.evaluate((points: number[][]) => {
    const vm = (window as any).canalRecallGame.vectorMap, tb = vm._threeBuildings, vp = vm.host.viewport();
    return points.map(([x, y]) => {
      const hit = tb?.inspectAtScreen?.(x * vp.width / innerWidth, y * vp.height / innerHeight, vp.width, vp.height);
      if (!hit) return { x, y, id: null };
      let props: Record<string, unknown> | null = null;
      for (const chunk of tb.chunks.values()) { const f = chunk.source?.find?.((f: any) => String(f.properties?.id) === hit.id); if (f) { props = Object.fromEntries(Object.entries(f.properties).filter(([k]) => /roof|colou?r|facade|style|tier|height|type|year|kit|recipe/i.test(k))); break; } }
      return { x, y, id: hit.id, lngLat: hit.lngLat, props };
    });
  }, process.env.AB_PICK.split(';').map(p => p.split(',').map(Number))));
  // AB_EVAL='expr': a JavaScript expression evaluated in the page at the held pose (`vm` is the vector map); its JSON
  // result lands in the spot's `eval`, for probing renderer state where the frame was taken.
  if (process.env.AB_EVAL) shotEvals.push(await page.evaluate((expr: string) => {
    const vm = (window as any).canalRecallGame.vectorMap;
    try { return JSON.parse(JSON.stringify(new Function('vm', `return (${expr});`)(vm) ?? null)); } catch (error) { return { error: String(error) }; }
  }, process.env.AB_EVAL));
  // AB_FRAMES=N: N more frames at the held pose, hashed, to tell a per-frame flicker from a per-load difference.
  if (Number(process.env.AB_FRAMES) > 0) frameRuns.push(await page.evaluate(async (n: number) => {
    const vm = (window as any).canalRecallGame.vectorMap, seen: string[] = [], seq: number[] = [];
    const fnv = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i += 7) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };
    for (let i = 0; i < n; i++) { const c = await vm.captureFrame(); const h = fnv(c?.toDataURL('image/png') ?? ''); let k = seen.indexOf(h); if (k < 0) { k = seen.length; seen.push(h); } seq.push(k); }
    return { distinct: seen.length, flips: seq.filter((v, i) => i && v !== seq[i - 1]).length, seq: seq.join('') };
  }, Number(process.env.AB_FRAMES)));
  if (owners) owners.camera = await page.evaluate(() => { const f = (window as any).canalRecallGame.vectorMap._sharedFrame; return f ? { clip: Array.from(f.camera.projectionMatrix.elements as number[]), anchor: f.anchor ?? null } : null; });
  if (owners) Object.assign(owners, await ownerPasses(page));
  await page.evaluate(() => { const vm = (window as any).canalRecallGame.vectorMap; if (vm.__abHeld) { Object.assign(vm, vm.__abHeld); delete vm.__abHeld; } });
  expect(url.startsWith('data:image/png;base64,'), 'world canvas captured').toBe(true);
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
}

/**
 * AB_OWNERS=1: after the colour shot, at the same held pose, three more frames that say who owns each pixel
 * (scripts/world/classify-ab-owners.ts reads them): `noshadow` (the colour frame with every light's castShadow off),
 * `pand` (flat codes: a building chunk's pixel is its pand id and wall/roof, anything else its mesh) and `mesh`
 * (flat codes per mesh: a chunk's pixel is its chunk key). MapLibre's own layers are hidden for the code frames, so
 * an uncoded pixel is MapLibre ground or an antialiased edge. Codes are 24-bit FNV hashes of the label, the same in
 * every variant; `codes` maps them back.
 */
async function ownerPasses(page: Page): Promise<Record<string, any>> {
  const grab = () => page.evaluate(() => (window as any).canalRecallGame.vectorMap.captureFrame().then((c: HTMLCanvasElement | null) => c?.toDataURL('image/png') ?? ''));
  const bytes = (url: string) => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
  await page.evaluate(() => {
    const lights: any[] = [];
    (window as any).canalRecallGame.vectorMap._sharedFrame.scene.traverse((o: any) => { if (o.isLight && o.castShadow) { lights.push(o); o.castShadow = false; } });
    (window as any).__abLights = lights;
  });
  const noshadow = bytes(await grab());
  await page.evaluate(() => { for (const l of (window as any).__abLights) l.castShadow = true; });
  const codes: Record<number, string> = {}, out: Record<string, Buffer> = { noshadow };
  for (const pass of ['pand', 'mesh']) {
    Object.assign(codes, await page.evaluate((pass) => {
      const vm = (window as any).canalRecallGame.vectorMap, frame = vm._sharedFrame, tb = vm._threeBuildings, map = vm.map;
      const THREE = frame.THREE ?? (window as any).THREE;
      const fnv = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ((h >>> 8) ^ (h & 0xff)) & 0xffffff || 1; };
      const codes: Record<number, string> = {};
      const code = (label: string) => { const c = fnv(label); codes[c] = label; return c; };
      const rgb = (c: number) => new THREE.Vector3((c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255);
      const roofBase = 191;  // BAY_LAYER_COUNT: the photo atlas's first roof layer
      const vertexShader = `attribute vec3 abWall; attribute vec3 abRoof; attribute float layer; attribute float hidden; varying vec3 vC; varying float vH;
        uniform vec3 uOwner; uniform float useAttr;
        #include <common>
        #include <logdepthbuf_pars_vertex>
        void main() { vH = useAttr > 0.5 ? hidden : 0.0; vC = useAttr > 0.5 ? (layer >= ${roofBase}.0 - 0.5 && layer < ${roofBase + 4}.0 - 0.5 ? abRoof : abWall) : uOwner;
          vec4 p = vec4(position, 1.0);
          #ifdef USE_INSTANCING
          p = instanceMatrix * p;
          #endif
          gl_Position = projectionMatrix * modelViewMatrix * p;
          #include <logdepthbuf_vertex>
        }`;
      const fragmentShader = `varying vec3 vC; varying float vH;
        #include <logdepthbuf_pars_fragment>
        void main() { if (vH > 0.5 && vH < 1.5) discard; gl_FragColor = vec4(vC, 1.0);
          #include <logdepthbuf_fragment>
        }`;
      const chunkOf = new Map<any, string>();
      for (const [key, e] of tb?.chunks ?? []) if (e.mesh) chunkOf.set(e.mesh, key);
      const swapped: [any, any][] = [], added: [any, string[]][] = [], hiddenObjs: any[] = [];
      const labelOf = (o: any) => { let n = ''; for (let p = o; p && p !== frame.scene; p = p.parent) n = `${p.name || p.userData?.participant || p.type}/${n}`; return n; };
      frame.scene.traverse((o: any) => {
        if (o.isSprite || o.isPoints) { if (o.visible) { o.visible = false; hiddenObjs.push(o); } return; }
        if (!o.material) return;
        const key = chunkOf.get(o);
        const perPand = pass === 'pand' && key !== undefined && o.geometry.getAttribute('hidden');
        // Depth state copied from the real material (the first, for a multi-material mesh): the detail extras sit on
        // their walls through polygonOffset, and without it the code frame z-fights where the colour frame does not.
        const src = Array.isArray(o.material) ? o.material[0] : o.material;
        const m = new THREE.ShaderMaterial({ vertexShader, fragmentShader, side: src.side ?? THREE.FrontSide,
          depthTest: src.depthTest, depthWrite: src.depthWrite, polygonOffset: src.polygonOffset, polygonOffsetFactor: src.polygonOffsetFactor, polygonOffsetUnits: src.polygonOffsetUnits,
          colorWrite: src.colorWrite, visible: src.visible,
          uniforms: { uOwner: { value: rgb(code(key !== undefined ? `chunk:${key}` : `mesh:${labelOf(o)}`)) }, useAttr: { value: perPand ? 1 : 0 } } });
        if (perPand) {
          const n = o.geometry.getAttribute('position').count, wall = new Float32Array(n * 3), roof = new Float32Array(n * 3);
          for (const [id, r] of tb.chunks.get(key).ranges) {
            const w = rgb(code(`pand:${id}|wall`)), f = rgb(code(`pand:${id}|roof`));
            for (let v = r.start; v < r.start + r.count; v++) { wall.set([w.x, w.y, w.z], v * 3); roof.set([f.x, f.y, f.z], v * 3); }
          }
          o.geometry.setAttribute('abWall', new THREE.BufferAttribute(wall, 3)); o.geometry.setAttribute('abRoof', new THREE.BufferAttribute(roof, 3));
          added.push([o.geometry, ['abWall', 'abRoof']]);
        }
        swapped.push([o, o.material]);
        o.material = Array.isArray(o.material) ? o.material.map(() => m) : m;
      });
      const layers: [string, string][] = [];
      for (const l of map?.getStyle?.()?.layers ?? []) if (l.type !== 'custom') { layers.push([l.id, map.getLayoutProperty(l.id, 'visibility') ?? 'visible']); map.setLayoutProperty(l.id, 'visibility', 'none'); }
      (window as any).__abRestore = () => {
        for (const [o, m] of swapped) o.material = m;
        for (const [g, names] of added) for (const n of names) g.deleteAttribute(n);
        for (const o of hiddenObjs) o.visible = true;
        for (const [id, v] of layers) map.setLayoutProperty(id, 'visibility', v);
      };
      return codes;
    }, pass));
    out[pass] = bytes(await grab());
    await page.evaluate(() => { (window as any).__abRestore(); delete (window as any).__abRestore; });
  }
  out.layers = Buffer.from(JSON.stringify(await page.evaluate(() => ((window as any).canalRecallGame.vectorMap.map?.getStyle?.()?.layers ?? []).map((l: any) => [l.id, l.type, l.layout?.visibility ?? 'visible']))));
  return { ...out, codes };
}

/** Each phase of `settled` must finish within this, or the test fails naming the phase (it used to hang to 15 min). */
const PHASE_MS = 60_000;

/**
 * The view is settled, in four phases, each guarded by PHASE_MS and named in the failure with what it still saw:
 * - `map idle`: MapLibre loaded, not moving, its tiles in (polled, not its `idle` event); under the own engine the
 *   camera's pending work other than the ground and the buildings, which the next phases wait on.
 *   `camera.whenIdle()` was the wait here and is what hung every variant (#129 round 22, 2026-11-02): MapLibre's
 *   `idle` is an edge, fired after a frame that leaves nothing to do. With the world camera held and the rider parked,
 *   nothing asks MapLibre for another frame once the ground's fades end (0 renders in 2 s, measured), so a
 *   `once('idle')` added after that waits for ever.
 * - `ground resident`: the own ground's builds done at this pose and every arrival's dissolve finished.
 * - `cells fresh`: the building streamer idle (nothing in flight, queued or styling) and the three.js layer done
 *   building, unchanged over two polls 1.5 s apart.
 * - `frame settled`: a frame drawn after all of that.
 */
async function settled(page: Page, where: string) {
  const phase = async (name: string, probe: () => Promise<{ ok: boolean; detail: unknown }>, intervalMs = 250) => {
    const start = Date.now();
    let last: { ok: boolean; detail: unknown } = { ok: false, detail: null };
    while (Date.now() - start < PHASE_MS) {
      last = await probe();
      if (last.ok) return;
      await page.waitForTimeout(intervalMs);
    }
    throw new Error(`${where}: not settled after ${PHASE_MS / 1000} s, stuck in "${name}": ${JSON.stringify(last.detail)}`);
  };
  await phase('map idle', () => page.evaluate(() => {
    const vm = (window as any).canalRecallGame.vectorMap, map = vm.map;
    if (map) {
      const style = map.style, caches = style?.tileManagers ?? style?.sourceCaches ?? {};
      const detail = { loaded: map.loaded(), moving: map.isMoving(), tiles: map.areTilesLoaded(), styleLoaded: map.isStyleLoaded(),
        styleDirty: !!map._styleDirty, sourcesDirty: !!map._sourcesDirty, styleChanged: !!style?._changed, images: style?.imageManager?.isLoaded?.() ?? null,
        sourcesLoading: Object.entries<any>(caches).filter(([, c]) => !c.loaded?.()).map(([id]) => id) };
      // Not map.loaded(): it is false while `_sourcesDirty`, which every frame sets again here (a GeoJSON source fed
      // per frame), so a poll that asks for frames never sees it true (2 full runs stuck 60 s, 2026-11-02). What the
      // shot needs is the style and every source's tiles in and the camera still.
      const ok = detail.styleLoaded && !detail.moving && detail.tiles && !detail.sourcesLoading.length && detail.images !== false;
      if (!ok) map.triggerRepaint();
      return { ok, detail };
    }
    const pending = (vm.pendingWork?.() ?? []).filter((n: string) => !['ownGround', 'buildingTiles', 'facades'].includes(n));
    if (pending.length) vm.host?.triggerRepaint?.();
    return { ok: !pending.length, detail: { pending } };
  }));
  await phase('ground resident', () => page.evaluate(() => {
    const g = (window as any).canalRecallGame.vectorMap._ownGround;
    if (!g) return { ok: true, detail: 'no own ground' };
    const fading = [...(g.resident?.values?.() ?? [])].filter((r: any) => r.fade).length;
    const detail = { ready: !!g.ready, loadingCells: g.loadingCells ?? 0, fading };
    return { ok: detail.ready && detail.loadingCells === 0 && fading === 0, detail };
  }));
  let previous = '';
  await phase('cells fresh', async () => {
    const now = await page.evaluate(() => {
      const vm = (window as any).canalRecallGame.vectorMap, s = vm._completeCity?.status?.(), t = vm._threeBuildings?.stats?.();
      return { inFlight: s?.inFlight ?? 0, queued: s?.queued ?? 0, styling: !!s?.styling, tiles: s?.tiles, features: s?.features, chunks: t?.chunks, vertices: t?.vertices, pending: vm._threeBuildings?.pending?.length ?? 0 };
    });
    const key = JSON.stringify(now), ok = key === previous && now.inFlight === 0 && now.queued === 0 && !now.styling;
    previous = key;
    return { ok, detail: now };
  }, 1500);
  const before = await page.evaluate(() => {
    const vm = (window as any).canalRecallGame.vectorMap, w = window as any;
    w.__abFrames = 0;
    if (vm.map) vm.map.once('render', () => { w.__abFrames++; });
    return vm.host?.stats?.frames ?? 0;
  });
  await phase('frame settled', () => page.evaluate((before) => {
    const vm = (window as any).canalRecallGame.vectorMap, w = window as any;
    const drawn = vm.map ? w.__abFrames : (vm.host?.stats?.frames ?? 0) - before;
    if (!drawn) (vm.map ?? vm.host)?.triggerRepaint?.();
    return { ok: drawn > 0, detail: { framesSinceSettle: drawn } };
  }, before));
}

const results: Record<string, any> = {};
const frameRuns: { distinct: number; flips: number; seq: string }[] = [];
const shotCameras: unknown[] = [];
const shotPicks: unknown[] = [];
const shotEvals: unknown[] = [];
test.beforeAll(() => {
  if (process.env.WORLD_AB_STALE) return;
  mkdirSync(OUT, { recursive: true });
  try { execFileSync(process.execPath, ['--import', 'tsx', 'scripts/world/verify.ts', `--dir=${WORLD_DIR}`, `--report=${OUT}/verify.json`], { stdio: 'pipe', timeout: 300_000 }); }
  catch (e: any) { throw Error(`staged cells in ${WORLD_DIR} are not the default path of this checkout (recompile: npm run world:compile -- --out=${WORLD_DIR}):\n${String(e.stdout ?? e).slice(0, 2000)}`); }
});
for (const variant of VARIANTS) {
  test(`world ab: ${variant.name}`, async ({ page }) => {
    test.setTimeout(900_000);
    await serve(page);
    // AB_TREES3D=1 keeps the 3D trees (a tree A/B); by default they are off, as the world-cell comparison needs.
    await page.addInitScript(([stable, trees]) => { if (!trees) (window as any).__canalRecallTrees3d = false; (window as any).__canalRecallChunkFade = false; (window as any).__abStableSort = stable; }, [process.env.AB_SORT !== 'three', process.env.AB_TREES3D === '1'] as const);
    await openRoute(page, { travelMode: 'car', viewMode: 'chase', enterRacing: true, query: variant.query });
    // The landmark card's highlight (lit building, marker beam) follows the ride's timing, not the variant: a card shown
    // by capture time in one load and not the other moved 26 k px at the Westerkerk (#129, 2026-11-01). Once the route
    // is open, no drive-by card comes up (the last one always reads as just shown) and any card already up is closed with its
    // highlight, so A and B capture the same state. AB_HIGHLIGHT=1 keeps the cards.
    if (process.env.AB_HIGHLIGHT !== '1') await page.evaluate(() => {
      const g = (window as any).canalRecallGame;
      if (!g) return;
      Object.defineProperty(g, '_lastDriveByAt', { configurable: true, get: () => g.raceTime, set: () => {} });
      if (g._landmarkNotice) g._clearLandmarkNotice?.();
      g.vectorMap?.setActiveLandmark?.(null);
    });
    mkdirSync(OUT, { recursive: true });
    if (variant.name === 'warmup') { await park(page, RUN_SPOTS[0].at, RUN_SPOTS[0].face); await settled(page, 'warmup'); return; }
    const spots: Record<string, any> = {};
    for (const spot of RUN_SPOTS) {
      await park(page, spot.at, spot.face);
      await page.waitForTimeout(3000);
      await park(page, spot.at, spot.face);
      await settled(page, `${variant.name} ${spot.name}`);
      await park(page, spot.at, spot.face);
      await page.waitForTimeout(800);
      const shot = `${OUT}/${spot.name}-${variant.name}.png`;
      const owners: Record<string, any> | undefined = process.env.AB_OWNERS ? {} : undefined;
      if (FIXED_CAMERA) writeFileSync(shot, await fixedShot(page, spot.at, spot.face, owners));
      else await page.screenshot({ path: shot });
      spots[spot.name] = await page.evaluate((dumpIds: string[]) => {
        const vm = (window as any).canalRecallGame.vectorMap, city = vm._completeCity;
        const fnv = (s: string) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };
        const tiles: Record<string, string> = {}, ids: Record<string, [string, string][]> = {}, dumped: Record<string, unknown> = {};
        for (const [key, features] of city.cache.entries()) {
          const styled = features.map((f: any) => city.styled(f));
          tiles[key] = fnv(JSON.stringify(styled));
          ids[key] = styled.map((f: any) => [String(f.properties?.id), fnv(JSON.stringify(f))]);
          for (const f of styled) if (dumpIds.includes(String(f.properties?.id))) dumped[String(f.properties.id)] = f.properties;
        }
        const t = vm._threeBuildings?.stats?.() ?? {};
        // Per facade chunk: the ground lift applied to each building (ids and metres), to find a load-order dependence.
        const lifts: Record<string, string | null> = {};
        for (const [k, e] of vm._threeBuildings?.chunks ?? []) lifts[k] = e.lift ? fnv(JSON.stringify([...e.lift.applied].sort())) + `:${e.lift.pending?.size ?? 0}` : null;
        return { tier: (window as any).__canalPerf?.tier ?? null, tierProbeMs: (window as any).__canalPerf?.tierProbe?.frameMs ?? null, pixelRatio: vm.host?.getPixelRatio?.() ?? vm.map?.getPixelRatio?.() ?? null, lifts, usingWorldCells: !!city.usingWorldCells, publishing: city.isPublishing, status: city.status(), tiles, ids, three: { chunks: t.chunks, buildings: t.buildings, walls: t.walls, quads: t.quads, vertices: t.vertices, triangles: t.triangles },
          decodeMs: city.world ? Object.fromEntries(city.world.decodeMs) : null, inflateMs: city.world?.inflateMs ? Object.fromEntries(city.world.inflateMs) : null, decodeThread: city.world?.decodeThread ?? null, worldMessages: city.world?.messages ?? null, longestMessageMs: city.world?.longestMessageMs ?? null, dumped };
      }, (process.env.AB_DUMP_IDS ?? '').split(',').filter(Boolean));
      spots[spot.name].shot = shot;
      if (frameRuns.length) spots[spot.name].frames = frameRuns.pop();
      if (shotCameras.length) spots[spot.name].camera = shotCameras.pop();
      if (shotPicks.length) spots[spot.name].picks = shotPicks.pop();
      if (shotEvals.length) spots[spot.name].eval = shotEvals.pop();
      if (owners) {
        for (const pass of ['noshadow', 'pand', 'mesh']) writeFileSync(`${OUT}/${spot.name}-${variant.name}-${pass}.png`, owners[pass]);
        writeFileSync(`${OUT}/owners-${spot.name}-${variant.name}.json`, JSON.stringify({ codes: owners.codes, camera: owners.camera, layers: JSON.parse(owners.layers.toString()) }));
      }
      writeFileSync(`${OUT}/ids-${spot.name}-${variant.name}.json`, JSON.stringify(spots[spot.name].ids));
      delete spots[spot.name].ids;
      // AB_DUMP_IDS=id,id: the styled properties of those buildings, to diff what differs.
      if (Object.keys(spots[spot.name].dumped).length) writeFileSync(`${OUT}/dump-${spot.name}-${variant.name}.json`, JSON.stringify(spots[spot.name].dumped, null, 1));
      delete spots[spot.name].dumped;
    }
    results[variant.name] = spots;
    writeFileSync(`${OUT}/${variant.name}.json`, JSON.stringify(spots, null, 2));
    if (variant.name === 'world' && /(^|&)world=v1(&|$)/.test(B_QUERY)) for (const s of Object.values(spots)) expect(s.usingWorldCells, 'world-v1 index served').toBe(true);
  });
}

test('world ab: compare', async () => {
  const read = (n: string) => results[n] ?? JSON.parse(readFileSync(`${OUT}/${n}.json`, 'utf8'));
  const a = read('default'), b = read('world'), rows: Record<string, any> = {};
  for (const spot of RUN_SPOTS) {
    const x = a[spot.name], y = b[spot.name];
    const common = Object.keys(x.tiles).filter(k => k in y.tiles), differing = common.filter(k => x.tiles[k] !== y.tiles[k]);
    const idsA = JSON.parse(readFileSync(`${OUT}/ids-${spot.name}-default.json`, 'utf8')), idsB = JSON.parse(readFileSync(`${OUT}/ids-${spot.name}-world.json`, 'utf8'));
    const perTile: Record<string, any> = {};
    for (const k of differing) {
      const a = new Map<string, string>(idsA[k]), b = new Map<string, string>(idsB[k]);
      const orderA = idsA[k].map((e: string[]) => e[0]).join(), orderB = idsB[k].map((e: string[]) => e[0]).join();
      perTile[k] = { default: a.size, world: b.size, onlyWorld: [...b.keys()].filter(id => !a.has(id)), onlyDefault: [...a.keys()].filter(id => !b.has(id)),
        styledDiffer: [...a.keys()].filter(id => b.has(id) && a.get(id) !== b.get(id)), orderDiffers: orderA !== orderB };
    }
    const [ia, ib] = await Promise.all([x.shot, y.shot].map((f: string) => sharp(f).raw().toBuffer({ resolveWithObject: true })));
    const differ = (p: typeof ia, q: typeof ia) => { let n = 0, over30 = 0; for (let i = 0; i < p.data.length; i += p.info.channels) { const d = Math.abs(p.data[i] - q.data[i]) + Math.abs(p.data[i + 1] - q.data[i + 1]) + Math.abs(p.data[i + 2] - q.data[i + 2]); if (d) n++; if (d > 30) over30++; } return { n, over30 }; };
    const px = differ(ia, ib).n, pxOver30 = differ(ia, ib).over30;
    const noise = process.env.AB_NOISE ? differ(ia, await sharp(read('default2')[spot.name].shot).raw().toBuffer({ resolveWithObject: true })) : null;
    const tiles2 = process.env.AB_NOISE ? read('default2')[spot.name].tiles : null;
    rows[spot.name] = { tier: [x.tier, y.tier], pixelRatio: [x.pixelRatio, y.pixelRatio], tierProbeMs: x.tierProbeMs, commonTiles: common.length, tilesOnlyDefault: Object.keys(x.tiles).filter(k => !(k in y.tiles)), tilesOnlyWorld: Object.keys(y.tiles).filter(k => !(k in x.tiles)), tilesWithDifferentFeatures: differing, perTile, threeDefault: x.three, threeWorld: y.three, pixelsDiffering: px, pixelsDifferingOver30: pxOver30, noiseFloor: noise && { pixelsDiffering: noise.n, pixelsDifferingOver30: noise.over30, sameTilesAsDefault: JSON.stringify(Object.keys(tiles2).sort()) === JSON.stringify(Object.keys(x.tiles).sort()), tilesWithDifferentFeatures: Object.keys(x.tiles).filter(k => k in tiles2 && tiles2[k] !== x.tiles[k]) }, pixels: ia.info.width * ia.info.height, decodeMs: y.decodeMs, inflateMs: y.inflateMs, decodeThread: y.decodeThread, worldMessages: y.worldMessages, longestMessageMs: y.longestMessageMs };
  }
  writeFileSync(`${OUT}/compare.json`, JSON.stringify(rows, null, 2));
  const brief = (r: any) => ({ ...r, perTile: Object.fromEntries(Object.entries<any>(r.perTile).map(([k, t]) => [k, { ...t, onlyWorld: t.onlyWorld.length, onlyDefault: t.onlyDefault.length, styledDiffer: t.styledDiffer.length }])) });
  console.log(JSON.stringify(Object.fromEntries(Object.entries(rows).map(([k, r]) => [k, brief(r)])), null, 2));
  // The fetch ring (world/worldRing.ts, #130) cuts a world-v1 tile from the cells round the ride only, so a world tile
  // holds a subset of the live tile's buildings: ids only on the live side are the ring's cut, not a difference. Every
  // building the world side has must be there on the live side and styled identically, in any order. `worldRing=0`
  // reads whole tiles, and then the tiles must be equal outright.
  const ringOn = !/(^|[?&])worldRing=0(&|$)/.test(withQuery(B_QUERY));
  for (const [name, r] of Object.entries(rows)) {
    const wrong = Object.entries<any>(r.perTile).filter(([, t]) => t.onlyWorld.length || t.styledDiffer.length || (!ringOn && (t.onlyDefault.length || t.orderDiffers))).map(([k]) => k);
    expect(wrong, `${name}: styled features per tile (${ringOn ? 'ring on: world a subset of live' : 'ring off: equal'})`).toEqual([]);
  }
});
