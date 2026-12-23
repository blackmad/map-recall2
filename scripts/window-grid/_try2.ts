import fs from 'node:fs'; import { openGlb, gridPrims } from './faces.ts'; import { fitWindowGrid } from '../../src/canalRecall/look/fitWindowGrid.ts'; import { gridWindows, isCut } from '../../src/canalRecall/look/cutWindows.ts';
const D='public/canal-drive/models/ordinary-buildings';let tot=0,noWhole=0,rest=0,why:any={side:0,top:0,bottom:0,shape:0},wallsRest=0,small=0;
for(const d of [D,D+'/chunks'])for(const f of fs.readdirSync(d)){ if(!f.endsWith('.glb')||/lod/.test(f))continue; const raw=fs.readFileSync(d+'/'+f); if(!raw.includes('windowGrid'))continue;
 const doc=await openGlb(d+'/'+f);for(const p of gridPrims(doc)){const r=fitWindowGrid(p.positions,p.box,p.uvs);const by=new Map<any,any[]>();for(const c of r.cut)(by.get(c.wall)??by.set(c.wall,[]).get(c.wall)!).push(c);
  for(const [w,cs] of by){tot+=cs.length;const mv=w.uv.map((q:any)=>q.map((x:number,i:number)=>x+(i%2?cs[0].dv:cs[0].du)));const g=gridWindows(mv,p.box),whole=g.filter(x=>!isCut(x)).length;if(!whole){noWhole+=cs.length;continue;}rest+=cs.length;wallsRest++;
   const us=mv.flatMap((q:any)=>[q[0],q[2],q[4]]),vs=mv.flatMap((q:any)=>[q[1],q[3],q[5]]),a=Math.min(...us),b=Math.max(...us),lo=Math.min(...vs),hi=Math.max(...vs);
   for(const c of cs){const [i,j]=c.window.cell,x0=(i+p.box[0])*3,x1=(i+p.box[2])*3,y0=(j+p.box[1])*3.2,y1=(j+p.box[3])*3.2;if(y1>hi)why.top++;else if(y0<lo)why.bottom++;else if(x0<a||x1>b)why.side++;else why.shape++;}}}}
console.log({tot,noWhole,rest,wallsRest,why});
