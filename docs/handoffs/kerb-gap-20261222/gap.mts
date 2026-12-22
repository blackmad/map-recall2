import { readFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
const R = process.argv[2]; const keys = process.argv[3].split(','); const spot = process.argv[4]?.split(',').map(Number);
const { GroundStore, toLocal } = await import(join(R, 'src/canalRecall/ownGround/groundStore.ts'));
const { buildCell, GROUND_LAYERS } = await import(join(R, 'src/canalRecall/ownGround/groundCell.ts'));
const ROOT = join(R, 'public/data/extracts/amsterdam');
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true }); await store.init();
if (spot) { const [x, y] = toLocal(spot[1], spot[0]); console.log('spot cell', store.cellAt(x, y), 'local', x.toFixed(1), y.toFixed(1)); if (keys[0] === 'auto') keys[0] = store.cellAt(x, y); }
const SKIP = new Set(['kerb', 'paint', 'bollard', 'furniture', 'deckBody', 'hedge', 'water', 'quay', 'track', 'tram', 'wall']);
for (const key of keys) {
  const cell = buildCell(await store.cellInput(key, 0));
  // spatial grid of ground triangles
  const G = 2, tris: number[][] = []; const grid = new Map<string, number[]>();
  for (const layer of GROUND_LAYERS as string[]) { if (SKIP.has(layer)) continue; const m = cell.layers[layer]; if (!m) continue; const p = m.positions, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3; const T:any = [p[a], p[a+1], p[a+2], p[b], p[b+1], p[b+2], p[c], p[c+1], p[c+2]]; T.L=layer; const id = tris.push(T) - 1;
      const x0 = Math.floor(Math.min(T[0], T[3], T[6]) / G), x1 = Math.floor(Math.max(T[0], T[3], T[6]) / G), y0 = Math.floor(Math.min(T[1], T[4], T[7]) / G), y1 = Math.floor(Math.max(T[1], T[4], T[7]) / G);
      if ((x1 - x0) * (y1 - y0) > 400) continue; for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const k = i + ',' + j; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(id); } } }
  const zAt = (x: number, y: number): number[] => { const out: number[] = []; for (const id of grid.get(Math.floor(x / G) + ',' + Math.floor(y / G)) ?? []) { const T = tris[id]; const det = (T[4] - T[7]) * (T[0] - T[6]) + (T[6] - T[3]) * (T[1] - T[7]); if (Math.abs(det) < 1e-12) continue; const u = ((T[4] - T[7]) * (x - T[6]) + (T[6] - T[3]) * (y - T[7])) / det, v = ((T[7] - T[1]) * (x - T[6]) + (T[0] - T[6]) * (y - T[7])) / det; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const zz:any=new Number(u * T[2] + v * T[5] + (1 - u - v) * T[8]); zz.L=(T as any).L; out.push(zz); } return out; };
  const k = cell.layers.kerb; if (!k) { console.log(key, 'no kerb'); continue; }
  const p = k.positions, n = p.length / 3; const byXY = new Map<string, number[]>();
  for (let i = 0; i < n; i++) { const s = p[i*3].toFixed(3) + ',' + p[i*3+1].toFixed(3); let l = byXY.get(s); if (!l) byXY.set(s, l = []); l.push(i); }
  let faces = 0, gap1 = 0, gap3 = 0, gap6 = 0, sumM = 0, gapM3 = 0; const worst: any[] = [];
  const bottoms: number[][] = [];
  for (const l of byXY.values()) { if (l.length < 2) continue; const zs = l.map(i => p[i*3+2]); const hi = Math.max(...zs), lo = Math.min(...zs); if (hi - lo < 0.05 || hi - lo > 0.4) continue; bottoms.push([p[l[0]*3], p[l[0]*3+1], lo, hi]); }
  for (const [x, y, zb] of bottoms) {
    // the lowest ground surface within 8 cm around the foot (the low side)
    let zl = Infinity; for (const [dx, dy] of [[0.06,0],[-0.06,0],[0,0.06],[0,-0.06],[0.04,0.04],[-0.04,0.04],[0.04,-0.04],[-0.04,-0.04]]) for (const z of zAt(x + dx, y + dy)) zl = Math.min(zl, z);
    if (!Number.isFinite(zl)) continue; faces++; const g = zb - zl;
    if (g > 0.01) gap1++; if (g > 0.03) gap3++; if (g > 0.06) gap6++;
    if (g > 0.03) { const [lng, lat] = (await import(join(R, 'src/canalRecall/ownGround/groundStore.ts'))).fromLocal?.(x, y) ?? [NaN, NaN]; worst.push({ g: +g.toFixed(3), lat: +lat?.toFixed?.(6), lng: +lng?.toFixed?.(6) }); }
  }
  worst.sort((a, b) => b.g - a.g); const H:any={}; for (const [x,y,zb] of bottoms){let zl=Infinity; for(const [dx,dy] of [[0.06,0],[-0.06,0],[0,0.06],[0,-0.06]]) for(const z of zAt(x+dx,y+dy)) zl=Math.min(zl,z); if(!Number.isFinite(zl))continue; const g=zb-zl; if(g>0.5)continue; const b=Math.max(-5,Math.min(10,Math.floor(g*100))); H[b]=(H[b]??0)+1;} console.log('cell hist cm (decks excluded)',JSON.stringify(H)); const LL:any={}; for (const [x,y,zb] of bottoms){let zl:any=null; for(const [dx,dy] of [[0.06,0],[-0.06,0],[0,0.06],[0,-0.06]]) for(const z of zAt(x+dx,y+dy)) if(zl===null||+z<+zl) zl=z; if(zl===null)continue; const g=zb-(+zl); const k2=(g>0.015&&g<0.035?'gap2cm:':g>=0.035&&g<0.5?'gap>3.5cm:':'ok:')+zl.L; LL[k2]=(LL[k2]??0)+1;} console.log(JSON.stringify(LL));
  console.log(JSON.stringify({ key, faces, gapOver1cm: gap1, gapOver3cm: gap3, gapOver6cm: gap6, worst: worst.slice(0, 8) }));
  if (spot) { const [sx, sy] = toLocal(spot[1], spot[0]); const near = bottoms.filter(b => Math.hypot(b[0]-sx, b[1]-sy) < 40).map(([x,y,zb]) => { let zl = Infinity; for (const [dx,dy] of [[0.06,0],[-0.06,0],[0,0.06],[0,-0.06]]) for (const z of zAt(x+dx,y+dy)) zl=Math.min(zl,z); return +(zb-zl).toFixed(3); }).filter(Number.isFinite); const h:any={}; for(const g of near){const b=(Math.floor(g*100)); h[b]=(h[b]??0)+1;} console.log('near spot (40 m) n',near.length,'hist cm',JSON.stringify(h)); }
}
