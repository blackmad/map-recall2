/**
 * What flickers in a view, and why: `node --import tsx scripts/frame/flicker.ts --notes id,id --queue file.json --out DIR`
 * (the options of `npm run frame`). The rider stands still; between shots only one thing changes:
 *  - depth: the near plane moves by a few tenths of a percent. No point moves on screen, so a pixel that changes is two
 *    surfaces whose order the depth buffer cannot settle (z-fighting);
 *  - fine: the view turns by a fraction of a pixel. What changes beyond the depth pixels is detail smaller than a pixel.
 * Writes <pose>-flicker.jpg (red: depth, blue: fine detail) and prints the pixel counts.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { parseArgs } from './options.ts';
import { launchBrowser, Ride } from './ride.ts';
import { serveSite } from './site.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');
const NEAR_STEPS = [1.0013, 1.0031, 0.9977, 1.0057, 0.9949, 1.0083], TURN_PX = [0.25, -0.25, 0.5], TOLERANCE = 24;
/** In the page: the surfaces within 3 cm behind the first one drawn at each point (fractions of the view). */
function surfacesAt(points: [number, number][]): { at: number[]; hits: string[] }[] {
  const vm = (window as any).canalRecallGame.vectorMap, T = vm.host.THREE, f = vm._sharedFrame, tb = vm._threeBuildings;
  const inv = new T.Matrix4().fromArray(f.camera.projectionMatrix.elements).invert(), drawn = new Set(f.lastDrawn?.main ?? []), chunks = new Map<any, any>();
  for (const [key, e] of tb?.chunks ?? []) if (e.mesh) chunks.set(e.mesh, { key, e });
  for (const e of tb?.bakedEntries?.values() ?? []) if (e.mesh) chunks.set(e.mesh, { key: `baked:${e.key}`, e });
  const name = (h: any): string => {
    const c = chunks.get(h.object) ?? chunks.get(h.object.parent), g = h.object.geometry, vi = g?.index ? g.index.getX(h.faceIndex * 3) : h.faceIndex * 3;
    let who = '';
    if (c) { for (const [id, r] of c.e.ranges ?? []) if (vi >= r.start && vi < r.start + r.count) { who = id.slice(-12); break; } if (g.getAttribute('hidden')?.array && g.getAttribute('hidden').getX(vi)) who += ' HIDDEN'; }
    const live = (k: string) => { const a = g.getAttribute(k); return a?.array ? a : null; }, tint = live('tint'), names: string[] = [];
    for (let n = h.object; n && names.length < 3; n = n.parent) if (n.name) names.unshift(n.name);
    return `${h.distance.toFixed(4)} ${c ? `${c.key} ${who} layer ${live('layer')?.getX(vi)} tint ${tint ? [0, 1, 2, 3].map(k => +tint.getComponent(vi, k).toFixed(2)) : ''}` : names.join('/')} at ${h.point.toArray().map((v: number) => +v.toFixed(3))} n ${h.face?.normal?.toArray().map((v: number) => +v.toFixed(2))}`;
  };
  return points.map(([x, y]) => {
    const at = (z: number) => { const v = new T.Vector4(x * 2 - 1, 1 - y * 2, z, 1).applyMatrix4(inv); return new T.Vector3(v.x / v.w, v.y / v.w, v.z / v.w); };
    const o = at(-1), e = at(1), rc = new T.Raycaster(o, e.clone().sub(o).normalize(), 0, o.distanceTo(e)), hits: any[] = [];
    const visit = (obj: any): void => {
      if (/^shared-frame\//.test(obj.name)) { if (/player-/.test(obj.name) || !drawn.has(obj.name.slice(13))) return; } else if (!obj.visible) return;
      if (obj.isMesh) try { obj.raycast(rc, hits); } catch { /* a mesh without CPU geometry */ }
      for (const c of obj.children) visit(c);
    };
    visit(f.scene);
    hits.sort((a, b) => a.distance - b.distance);
    const names = hits.map(h => ({ d: h.distance, t: name(h) })), shown = names.filter(h => !h.t.includes('HIDDEN'));
    return { at: [x, y], hits: shown.filter(h => h.d < shown[0].d + 0.6).slice(0, 5).map(h => h.t) };
  });
}
const o = parseArgs(process.argv.slice(2), f => JSON.parse(fs.readFileSync(path.resolve(ROOT, f), 'utf8')));
const out = path.resolve(ROOT, o.out);
fs.mkdirSync(out, { recursive: true });
const browser = await launchBrowser(), site = await serveSite(ROOT);
try {
  const ride = await Ride.open(browser, { site, device: 'desktop', cam: o.cam, query: o.query, hud: false, boat: o.boat, timeoutMs: o.timeoutS * 1000 }, o.poses[0]);
  const page = (ride as any).page, results: unknown[] = [];
  await page.evaluate(() => {
    const w = window as any, cam = w.canalRecallGame.vectorMap.cameraMap.camera, range = cam.depthRange.bind(cam), clip = cam.clipFromMercator.bind(cam);
    w.__probe = { near: 1, turn: 0 };
    cam.depthRange = () => { const r = range(); return { near: r.near * w.__probe.near, far: r.far }; };
    // A sideways shift of the picture by a fraction of a pixel: clip x += turn * w.
    cam.clipFromMercator = () => { const m = clip(), k = 2 * w.__probe.turn / (cam.frame().viewport.width); for (let c = 0; c < 4; c++) m[c * 4] += k * m[c * 4 + 3]; return m; };
  });
  for (const p of o.poses) {
    await page.evaluate(() => { (window as any).__probe = { near: 1, turn: 0 }; });
    const shot = await ride.shoot(p);
    await (ride as any).pixelRatio(null);
    const take = async (near: number, turn: number): Promise<Buffer> => {
      await page.evaluate((s: object) => { (window as any).__probe = s; (window as any).canalRecallGame.vectorMap.host.triggerRepaint(); }, { near, turn });
      await page.waitForTimeout(350);
      return sharp(await page.screenshot({ type: 'png' })).removeAlpha().raw().toBuffer();
    };
    const { width, height } = await sharp(shot.image).metadata() as { width: number; height: number }, n = width * height;
    const base = await take(1, 0), still = new Uint8Array(n), depth = new Uint8Array(n), fine = new Uint8Array(n);
    const mark = (a: Buffer, into: Uint8Array) => { for (let i = 0; i < n; i++) if (Math.max(Math.abs(a[i * 3] - base[i * 3]), Math.abs(a[i * 3 + 1] - base[i * 3 + 1]), Math.abs(a[i * 3 + 2] - base[i * 3 + 2])) > TOLERANCE) into[i]++; };
    for (let k = 0; k < 2; k++) mark(await take(1, 0), still);
    for (const s of NEAR_STEPS) mark(await take(s, 0), depth);
    for (const t of TURN_PX) mark(await take(1, t), fine);
    const img = Buffer.alloc(n * 3), count = { still: 0, depth: 0, fine: 0 };
    for (let i = 0; i < n; i++) {
      const g = 0.6 * (base[i * 3] + base[i * 3 + 1] + base[i * 3 + 2]) / 3 + 90;
      let c = [g, g, g];
      if (still[i]) { count.still++; c = [0, 160, 0]; } else if (depth[i]) { count.depth++; c = [255, 0, 0]; } else if (fine[i]) { count.fine++; c = [g * 0.7, g * 0.8, 255]; }
      img.set(c, i * 3);
    }
    await sharp(img, { raw: { width, height, channels: 3 } }).jpeg({ quality: 90 }).toFile(path.join(out, `${p.name}-flicker.jpg`));
    await sharp(shot.image).jpeg({ quality: 88 }).toFile(path.join(out, `${p.name}.jpg`));
    // Which surfaces fight: the busiest 40 px blocks of depth pixels, a ray through one pixel of each.
    const blocks = new Map<number, number[]>();
    for (let i = 0; i < n; i++) if (depth[i] && !still[i]) { const x = i % width, y = (i - x) / width, k = Math.floor(y / 40) * 1000 + Math.floor(x / 40); (blocks.get(k) ?? blocks.set(k, []).get(k)!).push(i); }
    const pick = [...blocks.values()].filter(b => b.length >= 8).sort((a, b) => b.length - a.length).slice(0, 6).map(b => b[b.length >> 1]);
    await page.evaluate(() => { (window as any).__probe = { near: 1, turn: 0 }; });
    const fights = await page.evaluate(surfacesAt, pick.map(i => [(i % width + 0.5) / width, (Math.floor(i / width) + 0.5) / height]));
    console.log(p.name, JSON.stringify(count), shot.problems.join('; '));
    for (const f of fights) console.log(`   ${f.at.map((v: number) => v.toFixed(3))}  ${f.hits.join('  |  ')}`);
    results.push({ pose: p.name, ...count, fights });
  }
  fs.writeFileSync(path.join(out, 'flicker.json'), JSON.stringify(results, null, 1));
  await ride.close();
} finally { site.close(); await browser.close(); }
