// Where models came from in rides behind load-lab/server.mjs: waiting for the file, or for their turn to be unpacked and drawn, and how near the rider was.
//   node scripts/perf/load-lab/arrivals.mjs <ride.json> ...      (each with its <ride>.net.json, the server's __log, beside it)
import fs from 'node:fs';
const q=(a,p)=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?a[Math.floor(p*(a.length-1))]:null};
for(const f of process.argv.slice(2).filter(f => !f.endsWith(".net.json"))){const d=JSON.parse(fs.readFileSync(f)),n=f.replace('.json','.net.json'),net=fs.existsSync(n)?JSON.parse(fs.readFileSync(n)):[];
const g=net.filter(e=>/\.glb/.test(e.url)),u=new Set(g.map(e=>e.url));
const a=(d.modelArrivals??[]).filter(x=>x.askedMs!=null&&x.askedMs>=0);
console.log(f.split('/').pop(),'ridden',d.rails.riddenM,'m | glb requests',g.length,'files',u.size,'MB',(g.reduce((s,e)=>s+e.bytes,0)/1e6).toFixed(1),'| all MB',(net.reduce((s,e)=>s+e.bytes,0)/1e6).toFixed(0));
const dl=a.map(x=>x.gotMs!=null&&x.fetchMs!=null?x.gotMs-x.fetchMs:null),pipe=a.map(x=>x.gotMs!=null?x.drawnMs-x.gotMs:null),tot=a.map(x=>x.drawnMs-x.askedMs);
const row=(n,v)=>console.log('  ',n.padEnd(28),'median',q(v,.5),'p90',q(v,.9),'max',q(v,1),'n',v.filter(x=>x!=null).length);
row('ask to drawn ms',tot);row('download ms',dl);row('after download ms',pipe);row('drawn at m from rider',a.map(x=>x.drawnM));
for(const m of [100,200,300])console.log('   first drawn within',m,'m:',a.filter(x=>x.drawnM!=null&&x.drawnM<m).length,'asked for within it:',a.filter(x=>x.askedM!=null&&x.askedM<m).length);
console.log('   frames >50/min',d.summary?.perMin?.h50,'p99',d.summary?.p99Ms);}
