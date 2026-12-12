/**
 * Lane blank-walls (2026-12-12) step 1: which pand and which wall sits under a feedback note's anchor.
 *
 *   node --import tsx scripts/look/blank-walls-notes.ts <notes.json> [--fov=65,60,70]
 *
 * The notes were left in the first-person view (handlebars in the frame). The eye is the rider: the note's `player`
 * in game px (3 px a metre, y down, gameCamera.ts PIXELS_PER_METRE), placed in lng/lat through the note's own
 * `camera` <-> `mapCenter` pair; height FPS_EYE_HEIGHT_M (1.8 m); bearing = 90 deg + player.angle (angle 0 = east,
 * +y = south; checked against the chase lead `camera - player`, which points along the same heading in every note);
 * look-down FPS_LOOK_DOWN_DEG (5 deg); vertical fov FPS_FOV_DEG (65 deg) unless the rider zoomed (fpsZoomFov), so the
 * ray is cast at several fovs. Aspect 16:9 (the screenshots are 960x540). The ray is marched against every footprint
 * of the z14 building tiles around the eye, extruded minHeight..height (ground taken as z = 0); the first hit is the
 * pand under the anchor. Reads only; prints JSON.
 */
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { FPS_EYE_HEIGHT_M, FPS_FOV_DEG, FPS_LOOK_DOWN_DEG } from '../../src/canalRecall/engine/fpsCamera.ts';

const ROOT = path.resolve(import.meta.dirname, '../../public/data/extracts/amsterdam/building-tiles/14');
const argv = process.argv.slice(2);
const fovs = (argv.find(a => a.startsWith('--fov='))?.slice(6) ?? `${FPS_FOV_DEG},60,70`).split(',').map(Number);
const notes = JSON.parse(fs.readFileSync(argv[0], 'utf8')) as Array<{ id: string; text: string; anchor: { x: number; y: number }; player: { x: number; y: number; angle: number }; camera: { x: number; y: number }; mapCenter: { lng: number; lat: number } }>;
const tileOf = (lng: number, lat: number) => { const n = 2 ** 14, r = lat * Math.PI / 180; return [Math.floor(((lng + 180) / 360) * n), Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)] as const; };

type Feat = { id: string; height: number; minHeight: number; rings: number[][][] };
const cache = new Map<string, Feat[]>();
function feats(tx: number, ty: number): Feat[] {
  const k = `${tx}/${ty}`; if (cache.has(k)) return cache.get(k)!;
  const f = path.join(ROOT, `${tx}/${ty}.geojson.gz`);
  const out: Feat[] = [];
  if (fs.existsSync(f)) for (const ft of JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString()).features) {
    const g = ft.geometry; const rings: number[][][] = g.type === 'Polygon' ? g.coordinates : g.coordinates.flat();
    out.push({ id: String(ft.properties.id).replace(/^NL\.IMBAG\.Pand\./, ''), height: Number(ft.properties.height) || 0, minHeight: Number(ft.properties.minHeight) || 0, rings });
  }
  cache.set(k, out); return out;
}

const wantAll = argv.includes('--all');
const out = [];
for (const n of notes) {
  const lat0 = n.mapCenter.lat, mLng = 111_320 * Math.cos(lat0 * Math.PI / 180), mLat = 111_320;
  const lng = n.mapCenter.lng + (n.player.x - n.camera.x) / (mLng * 3), lat = n.mapCenter.lat - (n.player.y - n.camera.y) / (mLat * 3);
  const bearing = ((90 + n.player.angle * 180 / Math.PI) % 360 + 360) % 360;
  const lead = ((90 + Math.atan2(n.camera.y - n.player.y, n.camera.x - n.player.x) * 180 / Math.PI) % 360 + 360) % 360;
  const [tx, ty] = tileOf(lng, lat);
  const fs9: Feat[] = []; for (const x of [tx - 1, tx, tx + 1]) for (const y of [ty - 1, ty, ty + 1]) fs9.push(...feats(x, y));
  const p = (q: number[]) => [(q[0] - lng) * mLng, (q[1] - lat) * mLat];
  const hits = [];
  const all: unknown[] | null = wantAll ? [] : null;
  for (const fov of fovs) {
    const b = bearing * Math.PI / 180, d = FPS_LOOK_DOWN_DEG * Math.PI / 180, tv = Math.tan(fov * Math.PI / 360), th = tv * 16 / 9;
    const fwd = [Math.sin(b) * Math.cos(d), Math.cos(b) * Math.cos(d), -Math.sin(d)], up = [Math.sin(b) * Math.sin(d), Math.cos(b) * Math.sin(d), Math.cos(d)], right = [Math.cos(b), -Math.sin(b), 0];
    const sx = (2 * n.anchor.x - 1) * th, sy = (1 - 2 * n.anchor.y) * tv;
    const dir = [0, 1, 2].map(i => fwd[i] + right[i] * sx + up[i] * sy);
    const hl = Math.hypot(dir[0], dir[1]), ux = dir[0] / hl, uy = dir[1] / hl, slope = dir[2] / hl; // z per horizontal metre
    let best: { t: number; id: string; z: number; edgeBearing: number; edgeLen: number; height: number; minHeight: number; faceNormal: number } | null = null;
    for (const f of fs9) for (const ring of f.rings) {
      const r = ring.map(p);
      for (let i = 0; i + 1 < r.length; i++) {
        const [ax, ay] = r[i], [bx, by] = r[i + 1], ex = bx - ax, ey = by - ay;
        const den = ux * ey - uy * ex; if (Math.abs(den) < 1e-12) continue;
        const t = (ax * ey - ay * ex) / den, s = (ax * uy - ay * ux) / den;
        if (t <= 0.3 || s < 0 || s > 1) continue;
        const z = FPS_EYE_HEIGHT_M + slope * t;
        if (all && fov === fovs[0] && t < 400) all.push({ pand: f.id, distM: +t.toFixed(1), rayZ: +z.toFixed(1), heightM: f.height });
        if (z < f.minHeight - 0.05 || z > f.height + 0.05) continue;
        if (!best || t < best.t) {
          const eb = ((Math.atan2(ex, ey) * 180 / Math.PI) + 360) % 360;
          // Outward normal facing the eye: the side of the edge the eye is on.
          const nx = ey, ny = -ex, toward = (nx * -ax + ny * -ay) > 0 ? 1 : -1;
          const fn = ((Math.atan2(nx * toward, ny * toward) * 180 / Math.PI) + 360) % 360;
          best = { t, id: f.id, z, edgeBearing: Math.round(eb), edgeLen: +Math.hypot(ex, ey).toFixed(1), height: f.height, minHeight: f.minHeight, faceNormal: Math.round(fn) };
        }
      }
    }
    hits.push({ fov, hit: best && { pand: best.id, distM: +best.t.toFixed(1), hitZ: +best.z.toFixed(1), heightM: best.height, minHeightM: best.minHeight, wallLenM: best.edgeLen, wallFacesDeg: best.faceNormal } });
  }
  out.push({ note: n.id.slice(0, 8), text: n.text, eye: [+lng.toFixed(6), +lat.toFixed(6)], bearing: +bearing.toFixed(1), leadBearing: +lead.toFixed(1), tile: `${tx}/${ty}`, hits, ...(all ? { along: (all as { distM: number }[]).sort((a, b) => a.distM - b.distM) } : {}) });
}
console.log(JSON.stringify(out, null, 1));
