/**
 * Named regressions for the one-off ships and floating ensembles (lane houseboats-oneoffs, 2026-12-17).
 *
 *   node --import tsx scripts/check-oneoff-boats.ts [id...]
 *
 * Per model, pinned to the place it was traced at (PDOK ortho, see each `<id>-footprints.json`):
 *  - placement: the catalogue anchor within 3 m of the named location, heading and length as traced;
 *  - suppression: `suppressOsmIds` exactly the identities that stood on that ground, each still found in the building tiles or
 *    the houseboat extract within reach of the anchor (so the model hides what it replaces, and nothing else);
 *  - a model that suppresses nothing (it lies where the game draws nothing) is checked clear: no building-tile or
 *    houseboat outline has a vertex inside its traced ring;
 *  - the builder runs in Node within the landmark budget (< 40,000 triangles), nothing far outside its footprint;
 *  - the exported GLB exists.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as T from 'three';
import type { BuildingTools } from './landmarks/cultural-builders';
import { buildBunkerstationSlurink } from './landmarks/bunkerstation-slurink-builder';
import { buildDeCeuvel } from './landmarks/de-ceuvel-builder';
import { buildPollux } from './landmarks/pollux-builder';
import { buildVocAmsterdam } from './landmarks/voc-amsterdam-builder';

type Builder = (w: number, d: number, b: BuildingTools) => void;

interface Pin {
  id: string;
  /** Where it lies, in words a reviewer can find. */
  place: string;
  /** Named location [lng, lat] the anchor must stay within 3 m of. */
  at: [number, number];
  headingDegrees: number;
  lengthMetres: number;
  suppress: string[];
  /** Where the suppressed identities live: building tiles (OSM building ways) or the houseboat extract. */
  suppressIn: 'tiles' | 'houseboats' | 'both';
  /** Extra reach (m) beyond the footprint for rig, bowsprit and flags. */
  overhang: number;
  build: Builder;
}

export const PINS: Pin[] = [
  {
    id: 'voc-amsterdam',
    place: 'Scheepvaartmuseum jetty, Oosterdok: west side of the museum jetty, bow north',
    at: [4.9142294, 52.372353],
    headingDegrees: 181.8,
    lengthMetres: 45.6,
    suppress: ['w324827054'],
    suppressIn: 'tiles',
    overhang: 12,
    build: buildVocAmsterdam,
  },
  {
    id: 'pollux',
    place: 'west end of the NDSM wharf, Amsterdam-Noord: bow east against the quay spit (PDOK 2026; not the 2022 pier berth)',
    at: [4.8907507, 52.3987487],
    headingDegrees: 282.9,
    lengthMetres: 64.9,
    suppress: [],
    suppressIn: 'tiles',
    overhang: 15,
    build: buildPollux,
  },
  {
    id: 'de-ceuvel',
    place: 'De Ceuvel, Korte Papaverweg 4, Buiksloterham: sixteen boats on land (BAG panden 0363100012242970-86 less 2242985)',
    at: [4.9106, 52.39315],
    headingDegrees: 0,
    lengthMetres: 100.47,
    suppress: [
      ...[70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 86].map(n => `NL.IMBAG.Pand.03631000122429${n}`),
      'w294351817',
      'w294351818',
    ],
    suppressIn: 'both',
    overhang: 3,
    build: buildDeCeuvel,
  },
  {
    id: 'bunkerstation-slurink',
    place: 'Bunkerstation Slurink, Zeeburg: the fuel pontoon on OSM houseboat way w280034281, footbridge to the east bank',
    at: [4.956368, 52.374023],
    headingDegrees: 171,
    lengthMetres: 74.97,
    suppress: ['w280034281'],
    suppressIn: 'houseboats',
    overhang: 2,
    build: buildBunkerstationSlurink,
  },
];

const catalogue = JSON.parse(fs.readFileSync('src/canalRecall/landmarks/manualCatalogue.json', 'utf8')) as Array<Record<string, any>>;
const metres = (a: [number, number], b: [number, number]) => {
  const kx = 111_320 * Math.cos((a[1] * Math.PI) / 180);
  return Math.hypot((a[0] - b[0]) * kx, (a[1] - b[1]) * 110_540);
};

function tileIdsNear(at: [number, number], reach: number): Set<string> {
  const n = 2 ** 14;
  const [lng, lat] = at;
  const x = Math.floor(((lng + 180) / 360) * n);
  const y = Math.floor(((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) * n);
  const out = new Set<string>();
  for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
    const p = `public/data/extracts/amsterdam/building-tiles/14/${x + dx}/${y + dy}.geojson.gz`;
    if (!fs.existsSync(p)) continue;
    const g = JSON.parse(zlib.gunzipSync(fs.readFileSync(p)).toString());
    for (const f of g.features) {
      const ring = (f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0]) as [number, number][];
      if (ring.some(q => metres(q, at) < reach)) out.add(String(f.properties.id));
    }
  }
  return out;
}

function inRing(q: [number, number], ring: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > q[1] !== yj > q[1] && q[0] < ((xj - xi) * (q[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Identities of building-tile features and houseboats with any vertex inside `ring` (lng/lat). */
function idsInside(ring: [number, number][], at: [number, number], reach: number): string[] {
  const out: string[] = [];
  const n = 2 ** 14;
  const [lng, lat] = at;
  const x = Math.floor(((lng + 180) / 360) * n);
  const y = Math.floor(((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) * n);
  for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
    const p = `public/data/extracts/amsterdam/building-tiles/14/${x + dx}/${y + dy}.geojson.gz`;
    if (!fs.existsSync(p)) continue;
    const g = JSON.parse(zlib.gunzipSync(fs.readFileSync(p)).toString());
    for (const f of g.features) {
      const r = (f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0]) as [number, number][];
      if (r.some(q => metres(q, at) < reach && inRing(q, ring))) out.push(String(f.properties.id));
    }
  }
  const { boats } = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/houseboats.json', 'utf8')) as { boats: { id: string; ring: [number, number][] }[] };
  for (const b of boats) if (b.ring.some(q => metres(q, at) < reach && inRing(q, ring))) out.push(b.id);
  return out;
}

function houseboatIdsNear(at: [number, number], reach: number): Set<string> {
  const { boats } = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/houseboats.json', 'utf8')) as { boats: { id: string; ring: [number, number][] }[] };
  return new Set(boats.filter(b => b.ring.some(q => metres(q, at) < reach)).map(b => b.id));
}

const only = process.argv.slice(2);
let failed = 0;
for (const pin of PINS.filter(p => !only.length || only.includes(p.id))) {
  try {
    const e = catalogue.find(c => c.id === pin.id);
    assert(e, `${pin.id}: not in manualCatalogue.json`);
    assert(e.status !== 'held', `${pin.id}: held`);
    const anchor = e.surveyed.anchor as [number, number];
    const off = metres(anchor, pin.at);
    assert(off < 3, `${pin.id}: anchor ${off.toFixed(1)} m from ${pin.place}`);
    const dh = Math.abs((((e.footprint.headingDegrees - pin.headingDegrees) % 360) + 540) % 360 - 180);
    assert(dh < 5, `${pin.id}: heading ${e.footprint.headingDegrees} vs traced ${pin.headingDegrees}`);
    assert(Math.abs(e.footprint.lengthMetres - pin.lengthMetres) < 2, `${pin.id}: length ${e.footprint.lengthMetres} vs traced ${pin.lengthMetres}`);
    assert.deepEqual([...e.suppressOsmIds].sort(), [...pin.suppress].sort(), `${pin.id}: suppressOsmIds`);
    assert.equal(e.spatialSuppression, false, `${pin.id}: suppression is by identity, never spatial`);
    const near = new Set([
      ...(pin.suppressIn !== 'houseboats' ? tileIdsNear(anchor, pin.lengthMetres) : []),
      ...(pin.suppressIn !== 'tiles' ? houseboatIdsNear(anchor, pin.lengthMetres) : []),
    ]);
    for (const id of pin.suppress) assert(near.has(id), `${pin.id}: suppressed ${id} no longer stands within ${pin.lengthMetres} m of ${pin.place}`);

    const raw = JSON.parse(fs.readFileSync(`scripts/landmarks/${pin.id}-footprints.json`, 'utf8')) as {
      ring?: [number, number][];
      lngLatRing?: [number, number][];
      boats?: { ring: [number, number][] }[];
    };
    const fp = { ...raw, ring: raw.ring ?? (raw.boats ?? []).flatMap(b => b.ring), lngLatRing: raw.lngLatRing ?? [] };
    if (!pin.suppress.length) {
      const under = idsInside(fp.lngLatRing, anchor, pin.lengthMetres);
      assert.deepEqual(under, [], `${pin.id}: suppresses nothing, but ${under.join(', ')} now stand(s) inside its footprint`);
    }
    const gs: T.BufferGeometry[] = [];
    const add: BuildingTools['add'] = (g, _c, x = 0, y = 0, z = 0, a = 0) => {
      g.rotateY(a);
      g.translate(x, y, z);
      gs.push(g);
    };
    const box: BuildingTools['box'] = (x, y, z, w, h, d, c, a = 0) => add(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z, a);
    const unused = () => {
      throw new Error('unused primitive');
    };
    pin.build(0, 0, { add, box, prism: unused, hip: unused, gableRoof: unused, window: unused, clock: unused, sign: unused });
    const bounds = new T.Box3();
    let tris = 0;
    for (const g of gs) {
      g.computeBoundingBox();
      bounds.union(g.boundingBox!);
      tris += (g.index?.count ?? g.getAttribute('position').count) / 3;
    }
    assert(tris < 40_000, `${pin.id}: ${tris} triangles`);
    assert(bounds.min.y >= -0.001, `${pin.id}: nothing below the waterline plane`);
    const xs = fp.ring.map(p => p[0]);
    const zs = fp.ring.map(p => p[1]);
    const m = pin.overhang;
    assert(bounds.min.x > Math.min(...xs) - m && bounds.max.x < Math.max(...xs) + m && bounds.min.z > Math.min(...zs) - m && bounds.max.z < Math.max(...zs) + m, `${pin.id}: parts beyond the footprint + ${m} m`);
    const glb = `public/canal-drive/models/${pin.id}.glb`;
    assert(fs.existsSync(glb), `${pin.id}: GLB missing`);
    console.log(`ok ${pin.id}: ${pin.place}; anchor ${off.toFixed(2)} m, heading ${e.footprint.headingDegrees}, ${e.footprint.lengthMetres} m, ${pin.suppress.length ? `suppresses ${pin.suppress.join(', ')}` : 'suppresses nothing, footprint clear'}; ${tris} triangles, ${(fs.statSync(glb).size / 1024).toFixed(0)} KB`);
  } catch (err) {
    failed++;
    console.error(`FAIL ${(err as Error).message}`);
  }
}
if (failed) process.exit(1);
