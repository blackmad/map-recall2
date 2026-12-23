import {readFileSync} from 'node:fs';import {analyseSoup} from '../src/canalRecall/landmarks/glbQuality';import {loadMaterialSoup} from './landmarks/material-soup';
const id=process.argv[2],s=await loadMaterialSoup(`public/canal-drive/models/${id}.glb`);const a=JSON.parse(readFileSync(`scripts/landmarks/${id}-footprints.json`,'utf8')).anchor;
const K=111320*Math.cos(52.394*Math.PI/180),ax=(a[0]-4.885)*K,ay=(a[1]-52.394)*111250;
const r:any=analyseSoup(s as never,{} as never);for(const d of r.holes.details.slice(0,6))console.log(d.perimeter.toFixed(1),[d.min,d.max].map((p:number[])=>`${(p[0]+ax).toFixed(1)},${(ay-p[2]).toFixed(1)},y${p[1].toFixed(2)}`).join(' .. '));
