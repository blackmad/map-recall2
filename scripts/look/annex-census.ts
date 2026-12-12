/**
 * Lane blank-walls pass 3, job 3 (David's note 426e6067, "what are these weird windowless blocks everywhere?"): the
 * street-facing bare boxes (generic route with no facade: meshBuildingFor `bare`, not a shed, kiosk, industrial or kit
 * wall) and the taller pands they lean on.
 *
 *   node --import tsx scripts/look/annex-census.ts [--tiles 8413/5384,8413/5385] [--out file.json]
 *
 * Per box: what it draws (wall colour and its source, the wall layer, the lid), its street-facing walls (a ray from the
 * wall reaches a street or path centreline within 30 m before another footprint, as blank-walls-census.ts), and its
 * hosts: the taller pands (height >= box height + 1 m, base on the ground) within 0.5 m of its longest edge at >= 3 of
 * 5 points. A host is classed by what draws it: a model (coverage-v1 codes 0-4: bespoke, block-face chunk, large recipe,
 * ordinary GLB, building type), a landmark kit (5), a HouseSpec (`specRecipe`/`houseSpec`), or the generic route.
 * No writes but `--out`.
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { PreviewSession } from '../house-preview/preview.ts';
import { EXTRACT, type Feature } from '../world/pipeline.ts';
import { meshBuildingFor, asPolygons, ORIGIN } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { BAY_ENTRIES, BAY_LAYER_COUNT } from '../../src/canalRecall/bayLook.ts';
import { isGardenShed, streetAnnexParent } from '../../src/canalRecall/gardenSheds.ts';
import { SegmentGrid } from '../../src/canalRecall/streetFronts.ts';
import { shellStreets } from '../world/shellBake.ts';

const REPO_ROOT = new URL('../../', import.meta.url).pathname;
const argv = process.argv.slice(2);
const opt = (k: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const tiles = (opt('--tiles') ?? '8413/5384,8413/5385').split(',');
const short = (id: unknown) => String(id).replace(/^NL\.IMBAG\.Pand\./, '');
const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const loc = (lng: number, lat: number): [number, number] => [(lng - ORIGIN.lng) * KX, (lat - ORIGIN.lat) * KY];
type Pt = [number, number];
const outer = (f: Feature): Pt[] => (asPolygons(f.geometry)[0]?.[0] ?? []).map(([lng, lat]) => loc(lng, lat));

// Coverage codes per pand (coverage-v1, coverage/footprints.ts RENDER_MODES).
const codeOf = new Map<string, number>();
{
  const cov = path.join(REPO_ROOT, 'public/data/extracts/amsterdam/coverage-v1/pands/14');
  for (const x of fs.readdirSync(cov)) for (const f of fs.readdirSync(path.join(cov, x))) {
    if (!f.endsWith('.json.gz')) continue;
    const t = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(cov, x, f))).toString('utf8')).t as Record<string, number>;
    for (const [id, code] of Object.entries(t)) codeOf.set(short(id), code);
  }
}
const CODE_NAME = ['bespoke', 'face', 'largeRecipe', 'ordinaryGlb', 'buildingType', 'landmarkKit', 'describedHouse'];

// Street centrelines on a 50 m grid.
type Seg = [number, number, number, number];
const routing: Array<{ path: [number, number][] }> = JSON.parse(fs.readFileSync(path.join(EXTRACT, 'streets-routing.json'), 'utf8'));
const G = 50, gk = (x: number, y: number) => `${Math.floor(x / G)},${Math.floor(y / G)}`, segGrid = new Map<string, Seg[]>();
for (const s of routing) for (let i = 0; i + 1 < s.path.length; i++) {
  const [x0, y0] = loc(s.path[i][1], s.path[i][0]), [x1, y1] = loc(s.path[i + 1][1], s.path[i + 1][0]);
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 25)), keys = new Set<string>();
  for (let k = 0; k <= n; k++) keys.add(gk(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n));
  for (const k of keys) { let l = segGrid.get(k); if (!l) segGrid.set(k, l = []); l.push([x0, y0, x1, y1]); }
}
const cross = (ax: number, ay: number, bx: number, by: number, s: Seg): number | null => {
  const [cx, cy, dx, dy] = s, rx = bx - ax, ry = by - ay, qx = dx - cx, qy = dy - cy, den = rx * qy - ry * qx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((cx - ax) * qy - (cy - ay) * qx) / den, u = ((cx - ax) * ry - (cy - ay) * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null;
};
const segDist = (p: Pt, a: Pt, b: Pt) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
const ringDist = (p: Pt, r: Pt[]) => { let d = Infinity; for (let i = 0; i + 1 < r.length; i++) d = Math.min(d, segDist(p, r[i], r[i + 1])); return d; };
const inRing = (x: number, y: number, r: Pt[]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };

const session = new PreviewSession('photo');
type Foot = { id: string; f: Feature; ring: Pt[]; h: number; base: number; bb: [number, number, number, number] };
const feet: Foot[] = [];
const styledAll: Feature[] = [];
for (const tile of tiles) for (const r of await session.rows(tile) as unknown as Array<{ styled: Feature }>) {
  const ring = outer(r.styled); if (ring.length < 4) continue;
  const p = r.styled.properties as Record<string, unknown>;
  const bb: [number, number, number, number] = [Math.min(...ring.map(q => q[0])), Math.min(...ring.map(q => q[1])), Math.max(...ring.map(q => q[0])), Math.max(...ring.map(q => q[1]))];
  feet.push({ id: short(p.id), f: r.styled, ring, h: Number(p.height) || 0, base: Number(p.minHeight) || 0, bb });
  styledAll.push(r.styled);
}
const near = (bb: [number, number, number, number], m: number) => feet.filter(o => o.bb[0] <= bb[2] + m && o.bb[2] >= bb[0] - m && o.bb[1] <= bb[3] + m && o.bb[3] >= bb[1] - m);

function streetWalls(me: Foot): Array<{ len: number; face: number }> {
  const out: Array<{ len: number; face: number }> = [];
  const r = me.ring; let a2 = 0; for (let i = 0; i + 1 < r.length; i++) a2 += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1];
  const s = a2 > 0 ? 1 : -1, others = near(me.bb, 35).filter(o => o.id !== me.id);
  for (let i = 0; i + 1 < r.length; i++) {
    const [x0, y0] = r[i], [x1, y1] = r[i + 1], len = Math.hypot(x1 - x0, y1 - y0); if (len < 1) continue;
    const nx = s * (y1 - y0) / len, ny = -s * (x1 - x0) / len;
    let hits = 0;
    for (const t of [0.25, 0.5, 0.75]) {
      const px = x0 + (x1 - x0) * t + nx * 0.3, py = y0 + (y1 - y0) * t + ny * 0.3;
      if (others.some(o => inRing(px, py, o.ring))) continue;
      for (const deg of [0, 30, -30]) {
        const c = Math.cos(deg * Math.PI / 180), sn = Math.sin(deg * Math.PI / 180), dx = (nx * c - ny * sn) * 30, dy = (nx * sn + ny * c) * 30;
        let street = Infinity; for (const k of new Set([gk(px, py), gk(px + dx / 2, py + dy / 2), gk(px + dx, py + dy)])) for (const sg of segGrid.get(k) ?? []) { const tt = cross(px, py, px + dx, py + dy, sg); if (tt !== null) street = Math.min(street, tt); }
        if (!Number.isFinite(street)) continue;
        let blocked = false; for (let q = 1; q <= 12 && !blocked; q++) { const tt = q / 12 * street; blocked = others.some(o => inRing(px + dx * tt, py + dy * tt, o.ring)); }
        if (!blocked) { hits++; break; }
      }
    }
    if (hits >= 2) out.push({ len: +len.toFixed(1), face: Math.round((Math.atan2(nx, ny) * 180 / Math.PI + 360) % 360) });
  }
  return out;
}

function hostsOf(me: Foot): Foot[] {
  // Longest edge, 5 points along it; a host is within 0.5 m of >= 3.
  let best = 0, a: Pt = me.ring[0], b: Pt = me.ring[1];
  for (let i = 0; i + 1 < me.ring.length; i++) { const l = Math.hypot(me.ring[i + 1][0] - me.ring[i][0], me.ring[i + 1][1] - me.ring[i][1]); if (l > best) { best = l; a = me.ring[i]; b = me.ring[i + 1]; } }
  const pts: Pt[] = [0.1, 0.3, 0.5, 0.7, 0.9].map(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  return near(me.bb, 1).filter(o => o.id !== me.id && o.base <= 0.5 && o.h >= me.h + 1 && pts.filter(p => ringDist(p, o.ring) <= 0.5).length >= 3);
}

function hostKind(o: Foot): string {
  const code = codeOf.get(o.id), p = o.f.properties as Record<string, unknown>;
  if (code !== undefined && code <= 5) return CODE_NAME[code];
  if (p.specRecipe || p.houseSpec) return 'houseSpec';
  if (p.rowFront || p.designUnit) return 'row';
  const b = meshBuildingFor(o.f as never, 'photo');
  if (!b) return 'none';
  return b.bare ? 'bare' : b.industrial ? 'industrial' : p.kitWall ? 'kit' : 'generic';
}

/** Shared wall length (m) with each taller grounded pand: points every 0.5 m on every edge within 0.5 m of its ring. */
function contacts(me: Foot): Array<{ o: Foot; m: number }> {
  const out: Array<{ o: Foot; m: number }> = [];
  for (const o of near(me.bb, 1)) {
    if (o.id === me.id || o.base > 0.5 || !(o.h >= me.h + 1)) continue;
    let m = 0;
    for (let i = 0; i + 1 < me.ring.length; i++) {
      const a = me.ring[i], b = me.ring[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.5));
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; if (ringDist([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], o.ring) <= 0.5) m += l / n; }
    }
    if (m >= 1) out.push({ o, m: +m.toFixed(1) });
  }
  return out.sort((x, y) => y.m - x.m);
}
const boxes: Array<Record<string, unknown>> = [];
for (const me of feet) {
  const p = me.f.properties as Record<string, unknown>;
  if (codeOf.has(me.id) && codeOf.get(me.id)! <= 5) continue;
  const b = meshBuildingFor(me.f as never, 'photo');
  if (!b || !b.bare || b.industrial || p.kitWall || p.gardenShed || p.utilityKiosk || p.gardenRoom) continue;
  // What the chunk builder does with it today: a garden shed, a street annex (gardenSheds.ts streetAnnexParent), or a box.
  const grid = new SegmentGrid(shellStreets(REPO_ROOT, [me.f] as never));
  const shed = isGardenShed(me.f as never, grid, ORIGIN), annexParent = shed ? streetAnnexParent(me.f as never, styledAll as never, grid, ORIGIN) : null;
  const today = annexParent ? 'streetAnnex' : shed ? 'gardenShed' : 'box';
  const walls = streetWalls(me);
  const hosts = hostsOf(me);
  const wallSrc = [p.sideColour, p.colour, p.color].some(v => typeof v === 'string') ? (/not-measured$/.test(String(p.wallAppearanceStyleSource ?? p.appearanceStyleSource ?? '')) ? 'palette-guess' : 'mapped') : 'default';
  const layer = b.plainLayer !== undefined && b.plainLayer < BAY_LAYER_COUNT ? `${BAY_ENTRIES[b.plainLayer].archetype}:${BAY_ENTRIES[b.plainLayer].kind}` : `L${b.plainLayer}`;
  let area = 0; for (let i = 0; i + 1 < me.ring.length; i++) area += me.ring[i][0] * me.ring[i + 1][1] - me.ring[i + 1][0] * me.ring[i][1];
  boxes.push({ id: me.id, today, annexParent: annexParent ? short(annexParent) : null, h: me.h, areaM2: Math.round(Math.abs(area) / 2), year: p.constructionYear ?? null, wallHex: b.wallHex, wallSrc, layer, lid: b.lid?.hex ?? null,
    roof: b.roof ? b.roof.plan.kind : 'flat', streetM: +walls.reduce((s, w) => s + w.len, 0).toFixed(1), streetWalls: walls,
    hosts: hosts.map(o => ({ id: o.id, h: o.h, kind: hostKind(o) })), contacts: contacts(me).map(c => ({ id: c.o.id, h: c.o.h, m: c.m, kind: hostKind(c.o) })), noFacade: p.appearanceStyleSource ?? null, centre: [(me.bb[0] + me.bb[2]) / 2 / KX + ORIGIN.lng, (me.bb[1] + me.bb[3]) / 2 / KY + ORIGIN.lat] });
}
const street = boxes.filter(x => (x.streetM as number) > 0 && x.today === 'box');
const count = (l: typeof boxes, k: (x: Record<string, unknown>) => string) => l.reduce((m, x) => { const v = k(x); m[v] = (m[v] ?? 0) + 1; return m; }, {} as Record<string, number>);
const hostN = (x: Record<string, unknown>) => (x.hosts as unknown[]).length;
const summary = {
  tiles, bareBoxes: boxes.length, today: count(boxes, x => String(x.today)), streetFacingAll: count(boxes.filter(x => (x.streetM as number) > 0), x => String(x.today)), streetFacing: street.length, streetM: +street.reduce((s, x) => s + (x.streetM as number), 0).toFixed(0),
  hosts: { one: street.filter(x => hostN(x) === 1).length, more: street.filter(x => hostN(x) > 1).length, none: street.filter(x => hostN(x) === 0).length },
  contactHosts: { one: street.filter(x => (x.contacts as unknown[]).length === 1).length, more: street.filter(x => (x.contacts as unknown[]).length > 1).length, none: street.filter(x => (x.contacts as unknown[]).length === 0).length },
  contactOneKind: count(street.filter(x => (x.contacts as unknown[]).length === 1), x => (x.contacts as Array<{ kind: string }>)[0].kind),
  contactMainKind: count(street.filter(x => (x.contacts as unknown[]).length > 1), x => (x.contacts as Array<{ kind: string }>)[0].kind),
  oneHostKind: count(street.filter(x => hostN(x) === 1), x => (x.hosts as Array<{ kind: string }>)[0].kind),
  draws: { wallSrc: count(street, x => String(x.wallSrc)), layer: count(street, x => String(x.layer)), roof: count(street, x => String(x.roof)), wallHex: count(street, x => String(x.wallHex)) },
  noFacadeSource: count(street, x => String(x.noFacade)),
  heights: count(street, x => (x.h as number) < 4 ? '<4' : (x.h as number) < 7 ? '4-7' : (x.h as number) < 10 ? '7-10' : '>=10'),
};
console.log(JSON.stringify(summary, null, 1));
const out = opt('--out'); if (out) fs.writeFileSync(out, JSON.stringify({ summary, boxes }, null, 1));
