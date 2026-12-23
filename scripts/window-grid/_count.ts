import fs from 'node:fs'; import { openGlb, gridPrims } from './faces.ts'; import { gridWindows, isCut } from '../../src/canalRecall/look/cutWindows.ts';
import { wallFaces } from '../../src/canalRecall/look/windowGridUvs.ts';
const D='public/canal-drive/models/ordinary-buildings'; let F=0,FC=0,W=0,C=0;const rows:any[]=[];
for(const d of [D,D+'/chunks'])for(const f of fs.readdirSync(d)){ if(!f.endsWith('.glb'))continue; const raw=fs.readFileSync(d+'/'+f); if(!raw.includes('windowGrid'))continue;
 const doc=await openGlb(d+'/'+f); let w=0,c=0,tri=0,faces=0;const bx=new Set<string>();
 for(const p of gridPrims(doc)){tri+=p.positions.length/9;bx.add(p.box.map(x=>x.toFixed(2)).join());for(const face of wallFaces(p.positions)){faces++;const uv=face.map(t=>[...p.uvs.slice(t*6,t*6+6)] as any);const g=gridWindows(uv,p.box);w+=g.length;c+=g.filter(isCut).length;}}
 rows.push({f,w,c,tri,faces,bx:bx.size});F++;if(c)FC++;W+=w;C+=c;}
console.log({F,FC,W,C});const lod=(r:any)=>/lod/.test(r.f);console.log('lod0',rows.filter(r=>!lod(r)).length,'cut',rows.filter(r=>!lod(r)&&r.c).length,rows.filter(r=>!lod(r)).reduce((a,r)=>a+r.w,0),rows.filter(r=>!lod(r)).reduce((a,r)=>a+r.c,0));
console.log(rows.sort((a,b)=>b.c-a.c).slice(0,12)); console.log('tri',rows.reduce((a,r)=>a+r.tri,0),'faces',rows.reduce((a,r)=>a+r.faces,0));
