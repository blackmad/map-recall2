// Every shore of the game's own water (bridges, berths opened) in RD, with the water's level and quay top, by cell.
import { readFileSync, existsSync, writeFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { join } from 'node:path';
import { createRequire } from 'node:module'; const proj4 = createRequire('/home/user/map-recall2/package.json')('proj4');
import { GroundStore, fromLocal } from '/home/user/map-recall2/src/canalRecall/ownGround/groundStore.ts';
import { RD } from '/home/user/map-recall2/scripts/houseboat-kinds/ortho.ts';
const ROOT='/home/user/map-recall2/public/data/extracts/amsterdam';
const read = async (p:string)=>{const f=join(ROOT,p); if(!existsSync(f)) throw new Error(p+': missing'); const b=readFileSync(f); return new Uint8Array(b[0]===0x1f&&b[1]===0x8b?gunzipSync(b):b);};
const s:any = new GroundStore(read,{}); await s.init();
const keys:string[] = [...(s.osmCells as Set<string>)]; const out:any[]=[]; let km=0;
const R=(p:any)=>{const [lng,lat]=fromLocal(p[0],p[1]) as any; const q=proj4('EPSG:4326',RD,[lng,lat]); return [+q[0].toFixed(2),+q[1].toFixed(2)];};
for (const k of keys.sort()) { const g=await s.waterCell(k).catch(()=>null); if(!g) continue;
  const shores=g.shores.map((l:any,i:number)=>({l:l.map(R),z:g.shoreLevels?.[i]??null})); for(const {l} of shores) for(let i=1;i<l.length;i++) km+=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1])/1000;
  out.push({k,shores,polys:g.polygons.map((p:any)=>p.map((r:any)=>r.map(R)))}); }
writeFileSync('/tmp/b/shores.json',JSON.stringify(out)); console.log(keys.length,out.length,km.toFixed(0)+' km'); process.exit(0);
