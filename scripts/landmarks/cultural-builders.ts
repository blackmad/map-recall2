import * as T from 'three';
import {type Aabb,type GridBox,type Pane,boxAabb,planWallGrids} from '../../src/canalRecall/landmarks/wallGrid';
type Colour='brick'|'stone'|'slate'|'white'|'gold'|'glass'|'dark'|'frame'|'red'|'blue'|'pink'|'bronze'|'copper'|'green'|'ochre'|'concrete'|'greyBrick'|'canopyGlass'|'glassShop'|'voidLining'|'paintBlack';
export interface BuildingTools {
 add(g:T.BufferGeometry,c:Colour,x?:number,y?:number,z?:number,angle?:number):void;
 box(x:number,y:number,z:number,w:number,h:number,d:number,c:Colour,angle?:number):void;
 prism(x:number,y:number,z:number,w:number,d:number,h:number,c:Colour):void;
 gableRoof(x:number,y:number,z:number,w:number,d:number,h:number,c:Colour):void;
 hip(x:number,y:number,z:number,w:number,d:number,h:number,c:Colour):void;
 window(x:number,y:number,z:number,w:number,h:number):void;
 clock(x:number,y:number,z:number,wind?:boolean):void;
 sign(text:string,x:number,y:number,z:number,pixel:number,c?:Colour,maxWidth?:number,angle?:number):void;
}
/**
 * Each model is authored against its measured footprint, not stretched after export.
 * Two passes (wallGrid.ts, feedback a4013653): a dry run records every box and every grid() box, then the real build
 * glazes each grid face knowing the others, so overlapping and coplanar boxes get one window grid, not a chequer.
 */
export function buildCulturalLandmark(id:string,w:number,d:number,b:BuildingTools){
 const grids:GridBox[]=[],others:Aabb[]=[];let inGrid=false;
 const noop=()=>{};
 const dry:BuildingTools={add:noop,prism:noop,gableRoof:noop,hip:noop,window:noop,clock:noop,sign:noop,
  box(x,y,z,w,h,d,_c,angle){if(!inGrid)others.push(boxAabb(x,y,z,w,h,d,angle??0));}};
 buildCulturalPass(id,w,d,dry,{record(g){grids.push(g);},panes:()=>[]},()=>inGrid=true,()=>inGrid=false);
 const plan=planWallGrids(grids,others);let next=0;
 buildCulturalPass(id,w,d,b,{record:noop,panes:()=>plan[next++]},noop,noop);
}
interface GridPlan {record(g:GridBox):void;panes():Pane[]}
function buildCulturalPass(id:string,w:number,d:number,b:BuildingTools,plan:GridPlan,gridOpen:()=>void,gridClose:()=>void){
 const {add,box,prism,gableRoof,hip,window,clock,sign}=b;
 function grid(x:number,y:number,z:number,width:number,height:number,depth:number,c:Colour='stone',step=4){
  gridOpen();box(x,y,z,width,height,depth,c);box(x,y+height,z,width+.4,.3,depth+.4,'slate');gridClose();
  plan.record({x,y,z,width,height,depth,step});
  for(const p of plan.panes()){
   const zFace=p.w>=p.d;
   const span=zFace?p.w:p.d,thk=zFace?p.d:p.w;
   if(span<0.6)continue;
   // Recessed glass pane + 5 cm proud frame, mullion, transom, and stone sill (zero z-fight)
   box(p.x,p.y,p.z,p.w,p.h,p.d,'glass');
   const dirX=zFace?0:(p.x>=x?1:-1),dirZ=zFace?(p.z>=z?1:-1):0;
   const fOff=thk/2+0.02,ft=0.06;
   const fx=p.x+dirX*fOff,fz=p.z+dirZ*fOff;
   const fw=zFace?span-0.02:ft,fd=zFace?ft:span-0.02;
   box(fx,p.y+p.h-.07,fz,fw,.07,fd,'frame');
   box(fx,p.y+p.h*.54,fz,fw,.06,fd,'frame');
   box(fx,p.y+.07,fz,zFace?.06:ft,p.h-.14,zFace?ft:.06,'frame');
   for(const s of [-1,1]){
    const off=s*(span/2-.035);
    box(fx+(zFace?off:0),p.y+.07,fz+(zFace?0:off),zFace?.07:ft,p.h-.14,zFace?ft:.07,'frame');
   }
   box(fx,p.y,fz,zFace?span:ft+.02,.07,zFace?ft+.02:span,'stone');
  }
 }
 function rail(x:number,y:number,z:number,width:number,depth:number){for(let s of [-1,1]){box(x,y,z+s*depth/2,width,.1,.12,'frame');box(x+s*width/2,y,z,.12,.1,depth,'frame');}for(let u=-width/2;u<=width/2;u+=3)for(let s of [-1,1])box(x+u,y-1,z+s*depth/2,.12,1,.12,'frame');}
 function ellipse(x:number,y:number,z:number,rx:number,rz:number,height:number,c:Colour){let g=new T.CylinderGeometry(1,1,height,24);g.scale(rx,1,rz);add(g,c,x,y+height/2,z);}
 function strut(a:T.Vector3,c:T.Vector3,r:number,colour:Colour){let delta=c.clone().sub(a),g=new T.CylinderGeometry(r,r,delta.length(),6);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));let mid=a.clone().add(c).multiplyScalar(.5);add(g,colour,mid.x,mid.y,mid.z);}
 if(id==='van-gogh-museum'){
  // Rietveld's stacked rectilinear block with recessed glazed base, clerestory & stair bay; Kurokawa's ribbed ellipse.
  let rw=w*.46,rd=d*.77,cx=-w*.25;
  box(cx,0,0,rw,14,rd,'stone');
  // Recessed ground-floor glazed plinth & entrance canopy on front/back (+Z/-Z)
  for(const sz of [-1,1]){
   box(cx,.2,sz*(rd/2+.02),rw*.72,3.4,.14,'glass');
   for(let x=cx-rw*.34;x<=cx+rw*.34;x+=2.2)box(x,.2,sz*(rd/2+.09),.1,3.4,.08,'frame');
   box(cx,3.6,sz*(rd/2+.45),rw*.76,.28,1.1,'white');
  }
  // Oversailing white attic cornice + recessed clerestory glazing
  box(cx,13.6,0,rw+.24,.45,rd+.24,'white');
  box(cx,14,0,rw+.4,.9,rd+.4,'white');
  box(cx+rw*.18,14.85,0,rw*.65,3.55,rd*.75,'stone');
  box(cx+rw*.18,18.35,0,rw*.69,.25,rd*.79,'white');
  for(let y of [4.7,9.6]){
   box(cx,y,rd/2+.04,rw+.08,.55,.14,'dark');
   box(cx,y,-rd/2-.04,rw+.08,.55,.14,'dark');
   box(cx,y+.55,rd/2+.06,rw+.12,.14,.18,'white');
   box(cx,y+.55,-rd/2-.06,rw+.12,.14,.18,'white');
  }
  // West glass stair bay with vertical mullions & horizontal transoms (tucked under y=13.6 cornice)
  box(cx-rw/2-.03,1,0,.2,12.5,rd*.31,'glass');
  for(let z=-rd*.15;z<=rd*.15;z+=1.7)box(cx-rw/2-.16,1,z,.12,12.5,.1,'frame');
  for(let y=4.0;y<=13.2;y+=3.1)box(cx-rw/2-.16,y,0,.12,.1,rd*.32,'frame');
  // Kurokawa's elliptical wing: stone drum with vertical ribs + curved glass atrium with mullions + skylight lantern
  let ex=w*.27,rx=w*.23,rz=d*.36;
  ellipse(ex,0,0,rx,rz,6.5,'stone');
  ellipse(ex,6.35,0,rx*1.02,rz*1.02,.32,'white');
  for(let i=0;i<24;i++){
   let a=i*Math.PI*2/24;
   box(ex+rx*Math.cos(a),0,rz*Math.sin(a),.18,6.4,.18,'frame',-a);
  }
  let dome=new T.SphereGeometry(1,24,8,0,Math.PI*2,0,Math.PI/2);dome.scale(rx,3.7,rz);add(dome,'slate',ex,6.5,0);
  box(ex-w*.07,6.6,0,w*.2,5.4,d*.18,'stone',-.22);
  box(ex-w*.07+.35,7.2,d*.095,w*.17,4.2,.12,'glass',-.22);
  // Curved glass entrance atrium with roof rim & mullions
  ellipse(ex,0,d*.25,rx*.92,rz*.49,4.2,'glass');
  ellipse(ex,4.2,d*.25,rx*.96,rz*.53,.32,'white');
  for(let i=0;i<14;i++){
   let a=(i/13)*Math.PI;
   box(ex+rx*.93*Math.cos(a),0,d*.25+rz*.50*Math.sin(a),.12,4.2,.12,'frame',-a);
  }
  sign('VAN GOGH',cx,12.1,rd/2+.16,.14,'dark');
 }else if(id==='stedelijk-museum'){
  // Weissman's brick museum remains visible behind the new Museumplein wing.
  grid(0,0,-d*.29,w*.87,15.2,d*.33,'brick',5.8);
  for(let x of [-w*.36,w*.36]){
   grid(x,0,-d*.005,w*.15,14.8,d*.39,'brick',4);
   gableRoof(x,14.8,-d*.005,w*.16,d*.41,4.8,'slate');
  }
  gableRoof(0,15.2,-d*.29,w*.88,d*.34,5,'slate');
  for(let x of [-w*.33,0,w*.33]){
   box(x,13.5,-d*.33,10,7.2,11,'brick');
   for(let y of [14,17.5,20.3])box(x,y,-d*.33,10.6,.3,11.6,'stone');
   hip(x,20.7,-d*.33,11,12,6,'slate');
   box(x,26.7,-d*.33,2.1,1.8,2.1,'stone');
   hip(x,28.5,-d*.33,2.7,2.7,1.4,'slate');
  }
  for(let y of [1.1,4.8,8.5,12.2,14.8])box(0,y,-d*.123,w*.88,.26,.26,'stone');
  // A tapered rounded rectangular shell: broad rim above a narrow underside.
  // The oversized canopy is at the TOP, its uninterrupted white edge defines
  // the building. The earlier block placed this canopy beneath the bathtub.
  const length=w*.71,depth=d*.37,z=d*.215;
  function outline(width:number,deep:number,r:number){
   const out:number[][]=[];
   for(const [cx,cz,start] of [[width/2-r,deep/2-r,0],[-width/2+r,deep/2-r,90],[-width/2+r,-deep/2+r,180],[width/2-r,-deep/2+r,270]])
    for(let i=0;i<=5;i++){let angle=(start+i*90/5)*Math.PI/180;out.push([cx+r*Math.cos(angle),cz+r*Math.sin(angle)]);}
   return out;
  }
  const levels=[{y:5.4,w:length*.82,d:depth*.67,r:4},{y:6.2,w:length*.87,d:depth*.75,r:5},{y:8.7,w:length*.95,d:depth*.9,r:6},{y:15.7,w:length,d:depth,r:6}];
  const rings=levels.map(l=>outline(l.w,l.d,l.r));const positions:number[]=[];
  function tri(a:number[],b:number[],c:number[]){positions.push(...a,...b,...c);}
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<rings[j].length;i++){
   const n=(i+1)%rings[j].length,p=(k:number,l:number)=>[rings[k][l][0],levels[k].y,rings[k][l][1]+z];
   tri(p(j,i),p(j+1,i),p(j+1,n));tri(p(j,i),p(j+1,n),p(j,n));
  }
  for(const j of [0,rings.length-1])for(let i=0;i<rings[j].length;i++)tri([0,levels[j].y,z],[rings[j][i][0],levels[j].y,rings[j][i][1]+z],[rings[j][(i+1)%rings[j].length][0],levels[j].y,rings[j][(i+1)%rings[j].length][1]+z]);
  const shell=new T.BufferGeometry();shell.setAttribute('position',new T.Float32BufferAttribute(positions,3));shell.computeVertexNormals();add(shell,'white');
  box(0,15.7,z+.8,length*1.29,.65,depth*1.28,'white');
  box(0,16.35,z,length*.78,.12,depth*.73,'slate');
  for(let x of [-length*.23,length*.23])box(x,16.47,z,length*.24,.8,depth*.32,'glass');
  box(0,0,z,length*.73,5.4,depth*.68,'glass');
  for(let x=-length*.34;x<=length*.34;x+=4.6)box(x,0,z+depth*.35,.12,5.5,.18,'frame');
  for(let x of [-length*.56,length*.56])box(x,0,z+depth*.43,.35,15.7,.35,'frame');
  sign('STEDELIJK',0,3.5,z+depth*.36,.22,'white');
 }else if(id==='oba-oosterdok'){
  // Rotate authored façade to the short side of this north/south plot.
  grid(0,0,0,w*.92,31,d*.92,'stone',5);
  box(0,31,-d*.02,w,4.3,d*.97,'stone');box(0,32,d*.51,w*.88,2,.2,'glass');box(0,35.3,0,w,.5,d,'slate');
  for(let z=-d*.42;z<=d*.42;z+=5.3){box(w*.465,4,z,.15,25,3.4,'dark');box(w*.475,4,z,.25,25,.37,'stone');}
  // Waterfront entrance is on model +X (east/south in fitted orientation).
  box(w*.49,0,0,5,5.5,d*.68,'glass');box(w*.47,5.5,0,8,.65,d*.84,'stone');for(let z of [-d*.3,0,d*.3])box(w*.55,0,z,.9,5.5,.9,'white');sign('OBA',w*.24,6.4,d*.49,.28,'red');
 }else if(id==='adam-tower'){
  // Panoramas 2021-01-22 (from the IJ) and 2024-10-21 (Overhoeksplein, west): a dark curtain-wall shaft on a square
  // module grid, every pane inside its own cell (feedback 3dee2b2a: the panes ran on a 3.4 m pitch against 3.2 m
  // transoms), lifted on white splayed corner legs over a glazed ground floor with the LOOKOUT entrance sign, under a
  // wider observation crown. Bay and storey come from one module so frames and panes cannot drift apart.
  // The shaft is turned 45 degrees against the crown and the podium: OSM w593068474 (64 m, a 25.5 m square, faces at
  // 9/99 deg) under w750257537 (75 m, a 33 m square, faces at 54/144 deg); the panoramas agree, a shaft face seen
  // square-on (headings 7 and 107) under a crown 1.6x its width, the shaft seen corner-on (heading 323) under a crown
  // no wider than its diagonal. The model's axes follow the crown and podium (catalogue heading 139).
  const side=d*.71,shaftY=7,top=66,bays=8,storeys=19,bay=side/bays,storey=(top-shaftY)/storeys,h=side/2,R=Math.PI/4,cr=Math.cos(R),sr=Math.sin(R);
  const rb=(x:number,y:number,z:number,bw:number,bh:number,bd:number,c:Colour)=>box(x*cr+z*sr,y,-x*sr+z*cr,bw,bh,bd,c,R);
  const rv=(x:number,y:number,z:number)=>new T.Vector3(x*cr+z*sr,y,-x*sr+z*cr);
  // Glazed pavilion storey on the crown axis (OSM w593068473): fills the footprint corners the turned shaft leaves
  // open, under a white roof slab; LOOKOUT sign on its face. Above it a recessed glass lobby under the shaft and the
  // four white splayed legs, which land on the plaza just past the pavilion faces (the panoramas' signature).
  const pw=w*.97,pd=d*.97,ph=4.4,n=4,cw=pw/2-n,cd=pd/2-n;
  // The pavilion is four corner blocks; each face midpoint keeps an 8 m notch where the shaft corner and its leg come
  // down to the plaza in front of the lobby glass (recess under 4 m).
  for(const sx of [-1,1])for(const sz of [-1,1]){const cx=sx*(n+cw/2),cz=sz*(n+cd/2);
   box(cx,0,cz,cw,.4,cd,'concrete');box(cx,.4,cz,cw-.3,ph-1,cd-.3,'glass');box(cx,.4,cz,cw-5,ph-1,cd-5,'dark');box(cx,ph-.6,cz,cw,.6,cd,'white');
   for(let k=1;k<4;k++){box(cx-cw/2+k*cw/4,.4,sz*(pd/2-.13),.14,ph-1,.14,'frame');box(sx*(pw/2-.13),.4,cz-cd/2+k*cd/4,.14,ph-1,.14,'frame');}}
  // The pavilions run on along the long axis past the legs: close the notch there.
  { const x0=h*Math.SQRT2+2.5,fw=pw/2-x0;for(const sx of [-1,1]){const cx=sx*(x0+fw/2);box(cx,0,0,fw,.4,2*n,'concrete');box(cx,.4,0,fw,ph-1,2*n-.3,'dark');box(sx*(x0+.08),.4,0,.16,ph-1,2*n-.3,'glass');box(cx,ph-.6,0,fw,.6,2*n,'white');}}
  sign('LOOKOUT',n+cw/2,2.2,pd/2-.11,.16,'white',cw*.8);
  rb(0,0,0,side-.6,shaftY,side-.6,'glass');rb(0,0,0,side-6,shaftY,side-6,'dark');
  for(let j=1;j<6;j++)for(const s of [-1,1]){const u=-h+.3+j*(side-.6)/6;rb(u,0,s*(h-.23),.14,shaftY-.9,.14,'frame');rb(s*(h-.23),0,u,.14,shaftY-.9,.14,'frame');}
  for(const s of [-1,1]){rb(0,shaftY-.9,s*(h-.3),side,.9,.6,'white');rb(s*(h-.3),shaftY-.9,0,.6,.9,side,'white');}
  for(const sx of [-1,1])for(const sz of [-1,1])strut(rv(sx*(h-.5),shaftY-.5,sz*(h-.5)),rv(sx*(h+.4),0,sz*(h+.4)),.8,'concrete');
  // Shaft: dark spandrel body, a pane per module cell, light frame lines on the module lines.
  rb(0,shaftY,0,side,top-shaftY,side,'dark');
  const paneW=bay-.42,paneH=storey*.66;
  for(let k=0;k<storeys;k++){const y0=shaftY+k*storey+storey*.2;
   for(let j=0;j<bays;j++){const u=-h+(j+.5)*bay;for(const s of [-1,1]){rb(u,y0,s*(h+.05),paneW,paneH,.1,'glass');rb(s*(h+.05),y0,u,.1,paneH,paneW,'glass');}}}
  for(let k=0;k<=storeys;k++){const y=shaftY+k*storey-.09;for(const s of [-1,1]){rb(0,y,s*(h+.12),side+.3,.18,.12,'frame');rb(s*(h+.12),y,0,.12,.18,side+.3,'frame');}}
  for(let j=0;j<=bays;j++){const u=-h+j*bay;for(const s of [-1,1]){rb(u,shaftY,s*(h+.14),.16,top-shaftY,.1,'frame');rb(s*(h+.14),shaftY,u,.1,top-shaftY,.16,'frame');}}
  // Observation crown on the crown axis: a sloped dark-glass skirt from the shaft up to the overhang, then the glazed
  // storeys, the deck and the rooftop swing.
  { const skirt=new T.CylinderGeometry((side+8)/Math.SQRT2,side/Math.SQRT2*.98,3.6,4,1);skirt.rotateY(R);add(skirt,'glass',0,top-.2,0); }
  box(0,top+1.6,0,side+10,.5,side+10,'white');box(0,67.6,0,side+8,7.2,side+8,'glass');
  for(let u=-(side+8)/2;u<=(side+8)/2+.01;u+=(side+8)/10)for(const s of [-1,1]){box(u,67.6,s*((side+8)/2+.05),.14,7.2,.1,'frame');box(s*((side+8)/2+.05),67.6,u,.1,7.2,.14,'frame');}
  box(0,74.8,0,side+11,1.2,side+11,'white');rail(0,77,0,side+10,side+10);box(-side*.24,76,-side*.25,6,3,6,'white');for(let z of [-side/2-3,side/2+3])box(0,76,z,9,3,.22,'red');box(0,78.7,side/2+3,9,.25,.25,'red');box(-side*.24,79,-side*.25,1,9,1,'white');for(let y of [80,82.5,85]){box(-side*.24,y,-side*.25+.55,1.5,.2,.15,'dark',.65);box(-side*.24,y,-side*.25+.62,1.5,.2,.15,'dark',-.65);}
 }else if(id==='rem-eiland'){
  let width=w*.95,depth=d*.93;
  for(let x of [-width*.4,width*.4])for(let z of [-depth*.4,depth*.4]){box(x,0,z,.8,12,.8,'red');}
  for(let z of [-depth*.4,depth*.4])for(let s of [-1,1])strut(new T.Vector3(-width*.4,s<0?1:11,z),new T.Vector3(width*.4,s<0?11:1,z),.17,'red');
  box(0,12,0,width,1,depth,'white');box(0,13,0,width*.89,6.5,depth*.88,'red');for(let x=-width*.37;x<width*.4;x+=3)for(let z of [-depth*.447,depth*.447])box(x,14.5,z,2,2.5,.15,'glass');box(0,19.5,0,width+1,.6,depth+1,'white');rail(0,21.1,0,width+1,depth+1);box(width*.3,20,0,4,4.6,depth*.6,'red');box(width*.3,24.6,0,4.5,.6,depth*.7,'white');box(width*.3,25.2,0,.25,9,.25,'frame');
  add(new T.CylinderGeometry(depth*.58,depth*.58,.35,16),'slate',-width*.1,20.5,0);sign('H',-width*.1,20.9,depth*.25,.18,'white');sign('REM',0,17.5,depth*.45,.17);for(let j=0;j<13;j++)box(width*.48,12-j*.85,depth*.39+j*.28,2.2,.25,.55,'frame');
 }else if(id==='paradiso'){
  // Long church nave; entrance at the short northeast end.
  box(0,0,0,w*.97,11,d*.94,'brick');gableRoof(0,11,0,w*.97,d*.94,6,'slate');
  for(let x=-w*.38;x<w*.4;x+=4.5)for(let z of [-d*.48,d*.48])window(x,5.2,z,2,4.5);
  let fx=w*.44;box(fx,0,0,w*.1,13,d*.97,'brick');for(let y of [1,4.2,10.7,12.8])box(fx,y,0,w*.12,.38,d,'stone');prism(fx,13,0,w*.14,d*.98,4,'brick');
  // Portal and round-arched triplet on the actual short front (rotate a local elevation).
  for(let z of [-d*.29,0,d*.29]){box(w*.501,5.8,z,.25,4.5,2.1,'dark');box(w*.507,5.65,z,.4,.2,2.7,'stone');}
  box(w*.505,0,0,.35,3.8,3.8,'stone');box(w*.513,.4,0,.4,3,2.8,'dark');box(w*.515,12,0,.2,2,2,'white');sign('PARADISO',0,3.9,d*.5,.15,'white');
 }else if(id==='melkweg'){
  grid(0,0,0,w*.95,10,d*.9,'brick',4);prism(-w*.16,10,0,w*.48,d*.91,4.5,'slate');prism(w*.3,10,0,w*.24,d*.91,4.5,'slate');prism(-w*.16,10,d*.456,w*.49,.55,4.5,'brick');prism(w*.3,10,d*.456,w*.25,.55,4.5,'brick');
  // Round oculus in the main gable peak (Lijnbaansgracht photo ref-n.jpg)
  add(new T.CylinderGeometry(.95,.95,.25,16).rotateX(Math.PI/2),'stone',-w*.16,12.1,d*.456+.22);
  add(new T.CylinderGeometry(.72,.72,.28,16).rotateX(Math.PI/2),'glass',-w*.16,12.1,d*.456+.25);
  // Entrance glass vestibule with dark steel mullions and projecting canopy frame
  box(-w*.16,0,d*.5,w*.44,3.5,3.4,'glass');
  for(let u=-w*.36;u<=w*.05;u+=w*.1)box(u,0,d*.5+1.72,.12,3.5,.12,'frame');
  box(-w*.16,3.5,d*.5,w*.49,.45,4,'dark');
  for(const sx of [-1,1])box(-w*.16+sx*w*.22,0,d*.5+1.9,.18,3.6,.18,'frame');
  sign('MELKWEG',-w*.13,10.1,d*.46+.25,.24,'white');
  for(let x of [-w*.24,-w*.08,w*.3]){box(x,10.8,d*.456+.38,.14,1.0,.14,'white');box(x,11.25,d*.456+.38,.9,.14,.14,'white');}
  box(w*.25,0,-d*.28,w*.46,16,d*.33,'dark');box(w*.25,16,-d*.28,w*.47,.3,d*.34,'slate');
 }else throw Error(`No builder for ${id}`);
}
