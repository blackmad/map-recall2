/**
 * Kazerne Willem and The Cloud, Ringdijk / Wibautstraat (BAG 0363100012143776): the fire station on the canal and the office block behind it,
 * one pand of pale brick on a grid of 7.2 m bays.
 *
 * Office fronts: stone band over a glazed ground floor, two storeys of curtain wall in one opening, then two rows of ribbon windows; glass
 * stair slots between the wings; on the Wibautstraat an entrance hall set back behind round columns. Canal front: seven engine doors under
 * black boarding, the red lobby, the red loggia round the corner. Plan from BAG (its vertices give every bay and pier), roof parts and heights
 * from 3DBAG. Heights of openings measured in Gemeente Amsterdam panoramas (CC BY 4.0): TMX7316010203-002544_pano_0000_001191, _001178,
 * _001018 (2022), recording_2025-06-20_12-01-53_01385, _01389, _01377, _01315, recording_2025-09-30_08-33-50_00122, _00126,
 * TMX7316010203-001986_pano_0000_000837 (2021, from the water).
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {openTopPrism,upwardRoofPlane} from './house-geometry';
import {Front,rect,strokeLetters,type Hole,type P2} from './masonry-front-kit';
import source from './fire-station-willem-footprints.json';
import lettering from './fire-station-willem-lettering.json';
type C=Parameters<BuildingTools['add']>[1];
const TOP=17.89;

interface Cut extends Hole {depth?:number;lining?:C}
/** A wall whose openings each have their own depth. */
function pierced(f:Front,ring:P2[],cuts:Cut[],c:C,o=0){
 const rings=cuts.map(h=>rect(h.t-h.w/2,h.t+h.w/2,h.y0,h.y1));f.face(ring,rings,o,c);
 cuts.forEach((h,i)=>f.rim(rings[i],o-(h.depth??.25),o,h.lining??c,true));
}
const hole=(t0:number,t1:number,y0:number,y1:number,depth=.25,lining?:C):Cut=>({t:(t0+t1)/2,w:t1-t0,y0,y1,depth,lining});
/** A box closed on all six sides. */
function solid(f:Front,t0:number,t1:number,y0:number,y1:number,o0:number,o1:number,c:C){f.box(t0,t1,y0,y1,o0,o1,c);f.quad([t1,y0,o0],[t0,y0,o0],[t0,y1,o0],[t1,y1,o0],c);}
/** The stone coping along the top of a wall. */
const coping=(f:Front)=>solid(f,0,f.len,TOP-.2,TOP+.06,-.25,.07,'concrete');
interface Grid {cols?:number[];rows?:number[];panels?:[number,number][];frame?:C;bar?:number;glass?:C|null}
/** Glass at the back of an opening with a frame, uprights at `cols` (shares of the width), rails at heights `rows` and closed `panels`. */
function lights(f:Front,h:Cut,g:Grid={},o=0){
 const {cols=[],rows=[],panels=[],frame='frame',bar=.08,glass='glass'}=g,z=o-(h.depth??.25),t0=h.t-h.w/2,t1=h.t+h.w/2;
 if(glass)f.patch(t0,t1,h.y0,h.y1,z,glass);
 for(const [a,c]of panels)f.patch(t0,t1,a,c,z+.035,'bronze');
 for(const [a,c,d,e]of[[t0,t1,h.y0,h.y0+bar],[t0,t1,h.y1-bar,h.y1],[t0,t0+bar,h.y0+bar,h.y1-bar],[t1-bar,t1,h.y0+bar,h.y1-bar]])f.patch(a,c,d,e,z+.07,frame);
 for(const k of cols)f.patch(t0+k*h.w-bar/2,t0+k*h.w+bar/2,h.y0+bar,h.y1-bar,z+.075,frame);
 for(const y of rows)f.patch(t0+bar,t1-bar,y-bar/2,y+bar/2,z+.08,frame);
}
const COLS=[.2,.5,.8];

/** One wall of the office grid: `bays` are the BAG spans between its piers. */
function officeWall(f:Front,bays:[number,number][],o:{skip?:(i:number)=>boolean;extra?:Cut[]}={}){
 const cuts:Cut[]=[...(o.extra??[])];
 const items=bays.map(([t0,t1],i)=>{const low=!o.skip?.(i),b={ribbon:[hole(t0,t1,11.55,13.3),hole(t0,t1,15,16.6)],big:low?hole(t0,t1,4.4,9.8,.28):null,gf:low?hole(t0,t1,.5,3.05,.45):null,low,t0,t1};
  cuts.push(...b.ribbon);if(b.big&&b.gf)cuts.push(b.big,b.gf);return b;});
 pierced(f,rect(0,f.len,0,TOP),cuts,'brick');
 for(const b of items){
  for(const r of b.ribbon){lights(f,r,{cols:COLS,rows:[r.y0+.42]});f.box(b.t0-.04,b.t1+.04,r.y0-.09,r.y0,0,.07,'frame');}
  if(!b.big||!b.gf)continue;
  lights(f,b.big,{cols:COLS,rows:[4.95,6.75,7.85,8.3],panels:[[6.75,7.85]]});lights(f,b.gf,{cols:COLS,rows:[1.05],bar:.09});
  f.box(b.t0,b.t1,3.05,4.28,0,.07,'concrete');f.box(b.t0-.04,b.t1+.04,4.28,4.4,0,.1,'frame');f.box(b.t0,b.t1,0,.5,0,.05,'concrete');
 }
 coping(f);
}

export function buildFireStationWillem(_w:number,_d:number,b:BuildingTools){
 const origin=source.nativeRing[111],a=.6256042816734996,c=Math.cos(a),s=Math.sin(a),world=(u:number,v:number)=>new T.Vector2(origin[0]+c*u+s*v,origin[1]-s*u+c*v);
 const shape=(r:number[][])=>new T.Shape(r.map(p=>new T.Vector2(p[0],p[2])));
 function cleanRoof(g:T.BufferGeometry){const f=g.index?g.toNonIndexed():g,p=f.getAttribute('position'),values:number[]=[];for(let i=0;i<p.count;i+=3){const vs=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,i+j)),cross=vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])),longest=Math.max(vs[0].distanceTo(vs[1]),vs[1].distanceTo(vs[2]),vs[2].distanceTo(vs[0]));if(cross.length()/longest<.025)continue;for(const v of vs)values.push(v.x,v.y,v.z)}const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(values,3));out.computeVertexNormals();out.userData.tag='roof';return out;}
 function cap(sh:T.Shape,h:number,col:C){b.add(cleanRoof(upwardRoofPlane(sh,h)),col)}
 const N=(i:number):P2=>source.nativeRing[i] as P2,main=source.surveyRoofParts.find(r=>r.index===563)!,M=main.rings[0].map(p=>[p[0],p[2]] as P2);
 /** A wall from BAG vertex i to j, and the span of a BAG edge along it. */
 const wallOf=(i:number,j:number)=>{const f=new Front(b,N(i),N(j)),tx=(N(j)[0]-N(i)[0])/f.len,tz=(N(j)[1]-N(i)[1])/f.len,at=(k:number)=>(N(k)[0]-N(i)[0])*tx+(N(k)[1]-N(i)[1])*tz;return {f,span:(k:number):[number,number]=>[at(k),at((k+1)%158)]};};
 // The stair slots: glass over the full height, set back between two brick returns.
 const outline:P2[]=[];
 const slot=(p:number,q:number,m:number,n:number)=>{
  for(const [i,j]of[[p,q],[m,n]])pierced(new Front(b,N(i),N(j)),rect(0,Math.hypot(N(j)[0]-N(i)[0],N(j)[1]-N(i)[1]),0,TOP),[],'brick');
  const f=new Front(b,N(q),N(m)),panes=[[.16,3.05],[3.75,6.8],[7.6,10.3],[11.1,13.8],[14.6,TOP-.35]].map(([y0,y1])=>hole(.14,f.len-.14,y0,y1,.12));
  pierced(f,rect(0,f.len,0,TOP),panes,'bronze');for(const h of panes)lights(f,h,{rows:[h.y1-.55]});
  outline.push(N(p),N(q),N(m),N(n));
 };
 // --- Wibautstraat ---------------------------------------------------------------------------------------------------------------------------
 {const w=wallOf(147,150);officeWall(w.f,[w.span(148)]);outline.push(N(147));slot(150,152,153,155);}
 {const w=wallOf(155,12),f=w.f,bays=[156,0,2,4,6,8,10].map(w.span),h0=bays[2][0],h1=bays[4][1],D=2.6,hall=hole(h0,h1,.03,9.8,D,'pink');
  officeWall(f,bays,{skip:i=>i>=2&&i<=4,extra:[hall]});
  // the entrance hall: a glass wall behind two round columns, the first floor's white edge standing out in front of it
  f.patch(h0,h1,.03,9.8,-D,'glass');const w3=(h1-h0)/3;
  for(let k=0;k<3;k++)lights(f,hole(h0+k*w3,h0+(k+1)*w3,.03,9.8,D),{cols:[.25,.5,.75],rows:[2.75,4.2,8.3],bar:.09,glass:null});
  solid(f,h0+.02,h1-.02,5.5,6.4,-D+.1,-D+1.15,'pink');solid(f,h0+.02,h1-.02,6.4,7.35,-D+1.02,-D+1.08,'canopyGlass');
  for(const [,x]of[bays[2],bays[3]])f.column(x+.49,-.75,0,9.8,.46,'pink',14);
  const m=(h0+h1)/2;f.box(m-2.6,m+2.6,2.55,2.85,-D+.1,-D+.45,'pink');
  for(let k=0;k<5;k++)f.box(m-2.5+k*1.25-.06,m-2.5+k*1.25+.06,0,2.55,-D+.1,-D+.24,'pink');
  const [s0,s1]=bays[5],mid=(s0+s1)/2;strokeLetters(f,'SPACES',mid+.25,3.68,.13,.42,'paintBlack',2.3,.11);f.disc(mid-1.35,3.68,.24,.13,'paintBlack',6);
  slot(12,14,15,17);}
 {const w=wallOf(17,20);officeWall(w.f,[w.span(18)]);}
 // --- the two long sides ---------------------------------------------------------------------------------------------------------------------
 {const w=wallOf(20,26);officeWall(w.f,[w.span(21),w.span(24)]);outline.push(N(20));slot(26,28,29,31);}
 {const w=wallOf(31,46);officeWall(w.f,[32,34,36,38,40,42,44].map(w.span));slot(46,48,49,51);}
 {const w=wallOf(51,54);officeWall(w.f,[w.span(52)]);outline.push(N(54));}
 // --- court: the surveyed inner outline, plain rows of windows -------------------------------------------------------------------------------
 const court=[N(54),...M.slice(49,84),N(64)];outline.push(...M.slice(49,84));
 for(let i=1;i<court.length;i++){const f=new Front(b,court[i-1],court[i]);if(f.len<.02)continue;const n=f.len>3.4?Math.floor((f.len-.4)/3.6):0,p=n?f.len/n:0,cuts:Cut[]=[];
  if(f.len>3.4&&!n)cuts.push(hole(.6,f.len-.6,11.6,13.3),hole(.6,f.len-.6,15,16.6));
  for(let k=0;k<n;k++)for(const [y0,y1]of[[8.3,9.8],[11.6,13.3],[15,16.6],...(f.len>5?[[1,3],[4.6,6.8]]:[])])cuts.push(hole(k*p+.45,(k+1)*p-.45,y0,y1));
  pierced(f,rect(0,f.len,0,TOP),cuts,'brick');for(const h of cuts)lights(f,h,{cols:[1/3,2/3]});}
 // --- side towards the railway: rows of single windows, the red window band, two workshop doors -----------------------------------------------
 {const f=new Front(b,N(64),N(74)),L=f.len,reds=[0,1,2].map(k=>hole(.9+(L-1.9)*k/3+(k?.2:0),.9+(L-1.9)*(k+1)/3-(k<2?.2:0),7.8,9.65,.12)),end=hole(L-.86,L-.02,7.8,9.65,1.5,'red'),small:Cut[]=[1.7,3.6,6.2,8.1,10.55,13.15,15.25,17.55,19.7].flatMap(t=>[hole(t,t+1.3,11.75,13.1),hole(t,t+1.3,14.85,16.15)]);
  const low=[hole(13.2,14.5,4.2,5.6),hole(15.4,16.7,4.2,5.6)],doors=[hole(3.4,7.0,.03,6.2,.45),hole(7.95,11.6,.03,6.2,.45)];
  pierced(f,rect(0,L,0,TOP),[...small,...low,...doors,...reds,end],'brick');
  for(const h of [...small,...low]){lights(f,h);f.box(h.t-.7,h.t+.7,h.y0-.08,h.y0,0,.06,'concrete');}
  for(const h of reds)lights(f,h,{cols:[1/3,2/3],frame:'red',bar:.13});for(const k of[1/3,2/3]){const t=.9+(L-1.9)*k;f.box(t-.24,t+.24,7.76,9.69,0,.05,'red');}
  f.patch(L-.86,L-.02,7.8,9.65,-1.5,'red');
  for(const [i,h]of doors.entries()){const t0=h.t-h.w/2,t1=h.t+h.w/2;
   const pane=hole(t0+.25,t1-.25,2.6,4.3,.1);pierced(f,rect(t0,t1,.03,6.2),[pane],'greyBrick',-.45);
   for(let t=t0+.2;t<t1-.1;t+=.4)f.box(t-.05,t+.05,4.5,6.15,-.44,-.36,'frame');
   lights(f,pane,{cols:[1/3,2/3],rows:[3.45]},-.45);f.box(t0+.25,t1-.25,.06,2.5,-.44,-.34,i?'greyBrick':'stone');f.box(h.t-.04,h.t+.04,.1,2.45,-.34,-.31,'frame');}
  coping(f);f.box(0,3.35,0,.5,0,.05,'concrete');f.box(11.65,L,0,.5,0,.05,'concrete');outline.push(N(64),N(74));}
 // --- canal front ----------------------------------------------------------------------------------------------------------------------------
 {const w=wallOf(74,102),f=w.f,doors=[82,84,86,88,90,92,94].map(w.span),lobby:[number,number]=[9.12,12.72],way=w.span(98),last=w.span(100);
  const loggia=hole(.02,9.02,7.8,9.65,.06),lob=hole(...lobby,.03,9.65,.12),bays=doors.map(([t0,t1])=>hole(t0,t1,.03,9.6,.5)),rooms=[lobby,...doors];
  const three=rooms.map(([t0,t1])=>hole(t0+.04,t1-.04,11.4,13.1)),four=rooms.map(([t0,t1])=>hole(t0+.04,t1-.04,14.9,16.1));
  const single=[1.25,3.25,5.55,7.55].map(t=>hole(t,t+1.32,14.85,16.15)),corner=[4.1,6.1].flatMap(t=>[hole(t,t+1.35,4.2,5.65),hole(t,t+1.35,.85,2.15)]);
  const ribbons=[way,last].flatMap(([t0,t1])=>[hole(t0,t1,11.55,13.3),hole(t0,t1,15,16.6)]);
  const over=hole(way[0],way[1],6.2,9.8,.28),gate=hole(way[0],way[1],.03,6,3.2,'brick'),big=hole(last[0],last[1],4.4,9.8,.28),gf=hole(last[0],last[1],.5,3.05,.45);
  pierced(f,rect(0,f.len,0,TOP),[loggia,lob,...bays,...three,...four,...single,...corner,...ribbons,over,gate,big,gf],'brick');
  for(const h of [...single,...corner]){lights(f,h);f.box(h.t-h.w/2-.04,h.t+h.w/2+.04,h.y0-.08,h.y0,0,.06,'concrete');}
  for(const h of three)lights(f,h,{cols:[.2,.4,.6,.8]});for(const h of four)lights(f,h,{cols:[1/3,2/3],rows:[h.y0+.36]});
  for(const h of [...three,...four])f.box(h.t-h.w/2-.03,h.t+h.w/2+.03,h.y0-.08,h.y0,0,.06,'concrete');
  for(const h of ribbons)lights(f,h,{cols:COLS,rows:[h.y0+.42]});
  // red loggia: two open bays between red piers, a low strip of windows at the back
  const open=[hole(.86,4.55,7.8,9.65,1.5,'red'),hole(5.2,8.98,7.8,9.65,1.5,'red')];pierced(f,rect(.02,9.02,7.8,9.65),open,'red',-.06);
  for(const h of open){const back=hole(h.t-h.w/2+.35,h.t+h.w/2-.35,8.35,9.25,.1);pierced(f,rect(h.t-h.w/2,h.t+h.w/2,7.8,9.65),[back],'red',-1.56);lights(f,back,{cols:[1/3,2/3],frame:'red'},-1.56);}
  f.box(0,9.05,7.62,7.8,0,.06,'concrete');
  // red lobby: tall glass with the doors in it, a red panel, a window under the wall above
  {const [t0,t1]=lobby,tall=hole(t0+.2,t1-.2,.05,5.95,.14),up=hole(t0+.2,t1-.2,8,9.5,.14),m=(t0+t1)/2;
   pierced(f,rect(t0,t1,.03,9.65),[tall,up],'red',-.1);lights(f,tall,{rows:[2.7],frame:'red',bar:.07},-.1);lights(f,up,{cols:[1/3,2/3],frame:'red'},-.1);
   for(const x of[-1.05,-.35,.35,1.05])f.patch(m+x-.05,m+x+.05,.05,2.7,-.14,'red');f.patch(m-1.05,m+1.05,.05,.25,-.135,'red');}
  // seven engine doors
  doors.forEach(([t0,t1],i)=>{const m=(t0+t1)/2,z=-.5;
   lights(f,hole(t0,t1,.62,4.3,.5),{cols:[.25,.5,.75],rows:[1.24,1.86,2.48,3.1,3.72],bar:.1,frame:'greyBrick'});f.box(t0,t1,.03,.62,z,z+.1,'greyBrick');
   if(i%4!==2){f.patch(t0+.5,t1-.5,.72,2.42,z+.04,'copper');f.patch(t0+.5,t1-.5,1.3,1.55,z+.085,'white');}
   f.box(t0,t1,4.3,8,z,z+.2,'greyBrick');for(let t=t0+.22;t<t1-.1;t+=.29)f.box(t-.05,t+.05,4.36,7.94,z+.2,z+.26,'frame');
   lights(f,hole(t0,t1,8,9.6,.5),{cols:[.2,.5,.8]});
   f.box(m-.04,m+.04,5.5,5.58,z+.2,.25,'stone');f.box(m-.22,m+.22,5.36,5.62,.05,.35,'white');});
  // the way through to the yard, with glass above
  lights(f,over,{cols:COLS,rows:[6.75,7.85,8.3],panels:[[6.75,7.85]]});f.box(way[0]-.03,way[1]+.03,6.03,6.17,0,.06,'frame');
  f.patch(way[0],way[1],.03,6,-3.2,'greyBrick');for(let k=1;k<9;k++){const t=way[0]+(way[1]-way[0])*k/9;f.box(t-.04,t+.04,.05,3.2,-3.2,-3.1,'stone');}f.box(way[0]+.02,way[1]-.02,3.2,3.35,-3.2,-3.08,'stone');
  lights(f,big,{cols:COLS,rows:[4.95,6.75,7.85,8.3],panels:[[6.75,7.85]]});lights(f,gf,{cols:COLS,rows:[1.05],bar:.09});
  f.box(last[0],last[1],3.05,4.28,0,.07,'concrete');f.box(last[0],last[1],4.28,4.4,0,.1,'frame');f.box(last[0],last[1],0,.5,0,.05,'concrete');
  coping(f);f.box(0,9.02,0,.5,0,.05,'concrete');
  // BRANDWEER and its flame
  const path=new T.ShapePath();for(const cmd of lettering.commands as {type:string;x:number;y:number;x1:number;y1:number;x2:number;y2:number}[]){if(cmd.type==='M')path.moveTo(cmd.x,-cmd.y);else if(cmd.type==='L')path.lineTo(cmd.x,-cmd.y);else if(cmd.type==='Q')path.quadraticCurveTo(cmd.x1,-cmd.y1,cmd.x,-cmd.y);else if(cmd.type==='C')path.bezierCurveTo(cmd.x1,-cmd.y1,cmd.x2,-cmd.y2,cmd.x,-cmd.y);else if(cmd.type==='Z')path.currentPath?.closePath();}
  const text=new T.ShapeGeometry(path.toShapes(),2);text.computeBoundingBox();const bb=text.boundingBox!,size=bb.getSize(new T.Vector3());text.translate(-bb.min.x,-bb.min.y,0);text.scale(6.1/size.x,.72/size.y,1);text.translate(2.85,12.75,.1);f.put(text,'red');
  for(const [x,y,h]of[[1.35,12.75,1.1],[1.8,12.55,1.5],[2.25,12.75,1.1]])f.slab([[x-.05,y],[x+.18,y+h*.35],[x+.02,y+h],[x-.2,y+h*.45]],0,.1,'red');
  outline.push(N(102));}
 slot(102,103,107,108);
 {const w=wallOf(108,111),[t0,t1]=w.span(110);officeWall(w.f,[[t0,t1-.35]]);outline.push(N(111));}
 {const w=wallOf(111,119);officeWall(w.f,[113,115,117].map(w.span));slot(119,121,122,124);}
 {const w=wallOf(124,139);officeWall(w.f,[125,127,129,131,133,135,137].map(w.span));slot(139,141,142,144);}
 {const w=wallOf(144,147),[t0,t1]=w.span(145);officeWall(w.f,[[t0,t1-1.4]]);}
 // --- roof -----------------------------------------------------------------------------------------------------------------------------------
 const ring=outline.filter((p,i)=>{const q=outline[(i+1)%outline.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>.02;}),upperRing=ring.map(p=>[p[0],TOP,p[1]]);
 const rooflightIds=new Set([492,493,495,505,508,509,515,517,518,521,522,523,530,533,534,537,544,545,546,551,552,559,561,562]);
 const top=shape(upperRing);for(const r of source.surveyRoofParts)if(rooflightIds.has(r.index))top.holes.push(new T.Path(r.rings[0].map(p=>new T.Vector2(p[0],p[2]))));cap(top,TOP,'slate');
 for(const r of source.surveyRoofParts){if(r.index===563||rooflightIds.has(r.index))continue;const ps=r.rings[0],h=ps.reduce((s,p)=>s+p[1],0)/ps.length;
  if([504,556].includes(r.index))continue; // Atrium slope fitted separately below.
  const ss=shape(ps);if(r.index===557){b.add(openTopPrism(ss,0,7.42),'brick');cap(ss,7.42,'glass');continue;}
  if(h<TOP)continue;b.add(openTopPrism(ss,TOP,h),'stone');cap(ss,h,'slate');
 }
 // The rear white grid is glazed rooflighting, not photovoltaic panels. Preserve
 // original surveyed sloping vertices rather than replacing each slope with an
 // opaque extrusion at its average height. White framing follows the 3D surface.
 function beam(p:T.Vector3,q:T.Vector3,width:number,col:C){const d=q.clone().sub(p),side=new T.Vector3(-d.z,0,d.x).normalize().multiplyScalar(width/2),vs=[p.clone().add(side),q.clone().add(side),q.clone().sub(side),p.clone().sub(side)],values:number[]=[];for(const ids of[[0,1,2],[0,2,3]]){let tri=ids.map(i=>vs[i]);if(tri[1].clone().sub(tri[0]).cross(tri[2].clone().sub(tri[0])).y<0)tri=[tri[0],tri[2],tri[1]];for(const v of tri)values.push(v.x,v.y,v.z);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(values,3));g.computeVertexNormals();g.userData.tag='roof-frame';b.add(g,col);}
 function glazedRoof(index:number){const part=source.surveyRoofParts.find(r=>r.index===index)!,ps=part.rings[0],ring=ps.map(p=>new T.Vector2(p[0],p[2])),tri=T.ShapeUtils.triangulateShape(ring,[]),values:number[]=[];
  for(const t of tri){let vs=t.map(i=>new T.Vector3(ps[i][0],ps[i][1]+.035,ps[i][2]));if(vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])).y<0)vs=[vs[0],vs[2],vs[1]];for(const v of vs)values.push(v.x,v.y,v.z);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(values,3));g.computeVertexNormals();const cleaned=cleanRoof(g);cleaned.userData={tag:'roof',rooflight:index};b.add(cleaned,'glass');
  // Upstand skirt: the slab is cut open under the rooflight, so close the rim up to the glazing's edge (sunk 5 mm into the slab) instead of leaving a boundary loop around every rooflight.
  for(let i=0;i<ps.length;i++){const p=ps[i],q=ps[(i+1)%ps.length],hp=Math.max(p[1]+.035,17.9),hq=Math.max(q[1]+.035,17.9);if(Math.hypot(q[0]-p[0],q[2]-p[2])<.05)continue;const v=[p[0],17.885,p[2],q[0],17.885,q[2],q[0],hq,q[2],p[0],17.885,p[2],q[0],hq,q[2],p[0],hp,p[2]];const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(v,3));sg.computeVertexNormals();b.add(sg,'white');}
  for(let i=0;i<ps.length;i++){const p=ps[i],q=ps[(i+1)%ps.length],P=new T.Vector3(p[0],p[1]+.09,p[2]),Q=new T.Vector3(q[0],q[1]+.09,q[2]);if(P.distanceTo(Q)>.65)beam(P,Q,.08,'white');}
  // Repeated cross-bars on the actual triangle planes, clipped to their polygons.
  // A vertical first-hit intersection finds the precise supported height.
  const mesh=new T.Mesh(cleaned,new T.MeshBasicMaterial({side:T.DoubleSide})),ray=new T.Raycaster();mesh.updateMatrixWorld();const sample=(x:number,z:number)=>{ray.set(new T.Vector3(x,30,z),new T.Vector3(0,-1,0));return ray.intersectObject(mesh)[0]?.point;};
  const ang=.303,cc=Math.cos(ang),ss=Math.sin(ang),uv=ps.map(p=>[cc*p[0]-ss*p[2],ss*p[0]+cc*p[2]]),umin=Math.min(...uv.map(p=>p[0])),umax=Math.max(...uv.map(p=>p[0])),vmin=Math.min(...uv.map(p=>p[1])),vmax=Math.max(...uv.map(p=>p[1]));
  for(let u=Math.ceil(umin/1.8)*1.8;u<umax;u+=1.8){let first:T.Vector3|undefined,last:T.Vector3|undefined;const flush=()=>{if(first&&last&&first.distanceTo(last)>.4)beam(first,last,.055,'white');first=last=undefined;};for(let v=vmin+.08;v<vmax;v+=.18){const hit=sample(cc*u+ss*v,-ss*u+cc*v);if(hit){hit.y+=.055;first??=hit;last=hit;}else flush();}flush();}
  for(let v=Math.ceil(vmin/2.3)*2.3;v<vmax;v+=2.3){let first:T.Vector3|undefined,last:T.Vector3|undefined;const flush=()=>{if(first&&last&&first.distanceTo(last)>.4)beam(first,last,.055,'white');first=last=undefined;};for(let u=umin+.08;u<umax;u+=.18){const hit=sample(cc*u+ss*v,-ss*u+cc*v);if(hit){hit.y+=.058;first??=hit;last=hit;}else flush();}flush();}
 }
 for(const index of rooflightIds)glazedRoof(index);
 // Real low atrium at the notch; tilted glazed roof, no whole-building high slab.
 for(const index of[504,556]){const r=source.surveyRoofParts.find(q=>q.index===index)!,ps=r.rings[0],rr=ps.map(p=>new T.Vector2(p[0],p[2])),tri=T.ShapeUtils.triangulateShape(rr,[]),values:number[]=[];for(const t of tri){let vs=t.map(i=>new T.Vector3(...ps[i] as [number,number,number]));if(vs[1].clone().sub(vs[0]).cross(vs[2].clone().sub(vs[0])).y<0)vs=[vs[0],vs[2],vs[1]];for(const v of vs)values.push(v.x,v.y,v.z)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(values,3));g.computeVertexNormals();b.add(cleanRoof(g),'glass');}
 // Contractor Sampre photos identify PV only on the long front station wing,
 // around its roof plant/court. The rear sawtooth rooflight grid is never PV.
 const insideRing=(x:number,z:number,rr:number[][])=>{let hit=false;for(let i=0,j=rr.length-1;i<rr.length;j=i++){const p=rr[i],q=rr[j];if((p[2]>z)!==(q[2]>z)&&x<(q[0]-p[0])*(z-p[2])/(q[2]-p[2])+p[0])hit=!hit;}return hit;};
 const obstacles=source.surveyRoofParts.filter(r=>r.index!==563&&Math.max(...r.rings[0].map(p=>p[1]))>17.9);
 let panelCount=0;for(const [u0,v0,cols,rows]of [[2,2,14,3],[2,8,11,3],[2,14,9,2],[42,2,7,3],[55,2,5,2],[55,17,5,2]] as number[][]){for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){if(panelCount>=125)continue;const u=u0+i*1.5,v=v0+j*1.9,corners=[[-.64,-.85],[.64,-.85],[.64,.85],[-.64,.85]].map(([du,dv])=>world(u+du,v+dv));if(!corners.every(p=>insideRing(p.x,p.y,upperRing)))continue;const ctr=world(u,v);if(obstacles.some(r=>corners.some(p=>insideRing(p.x,p.y,r.rings[0]))||insideRing(ctr.x,ctr.y,r.rings[0])||r.rings[0].some(p=>{const uu=c*(p[0]-origin[0])-s*(p[2]-origin[1]),vv=s*(p[0]-origin[0])+c*(p[2]-origin[1]);return Math.abs(uu-u)<.7&&Math.abs(vv-v)<.9;})))continue;const g=new T.BoxGeometry(1.28,.08,1.7);g.rotateY(a);g.translate(ctr.x,18.03,ctr.y);g.userData={tag:'solar',sample:{x:ctr.x,y:18.07,z:ctr.y,corners:corners.map(p=>[p.x,p.y])}};b.add(g,'blue');panelCount++;}}
}
