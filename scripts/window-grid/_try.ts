import fs from 'node:fs'; import { openGlb, gridPrims } from './faces.ts'; import { fitWindowGrid, walls } from '../../src/canalRecall/look/fitWindowGrid.ts'; import { gridWindows, isCut } from '../../src/canalRecall/look/cutWindows.ts';
const D='public/canal-drive/models/ordinary-buildings';let W0=0,C0=0,W1=0,C1=0,sides=0;const rows:any[]=[];const t0=Date.now();
for(const d of [D,D+'/chunks'])for(const f of fs.readdirSync(d)){ if(!f.endsWith('.glb')||/lod/.test(f))continue; const raw=fs.readFileSync(d+'/'+f); if(!raw.includes('windowGrid'))continue;
 const doc=await openGlb(d+'/'+f);let a=[0,0,0,0];for(const p of gridPrims(doc)){const flat=p.uvs;for(const w of walls(p.positions)){const g=gridWindows(w.tris.map(t=>p.uvs.slice(t*6,t*6+6) as any),p.box);a[0]+=g.length;a[1]+=g.filter(isCut).length;}const r=fitWindowGrid(p.positions,p.box,flat);a[2]+=r.windows;a[3]+=r.cut.length;}
 rows.push({f,a:a.join(' ')});W0+=a[0];C0+=a[1];W1+=a[2];C1+=a[3];}
console.log({W0,C0,W1,C1,s:(Date.now()-t0)/1000});console.log(rows.filter(r=>/hoofdweg|westerdok-186|palmkade|leeuwendal/.test(r.f)));
