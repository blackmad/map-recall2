import * as T from 'three';
import type {BuildingTools} from './cultural-builders';

/**
 * Mezrab, Veemkade 576 (Pakhuis Wilhelmina, BAG 0363100012118320): the storytelling house's loading bay, drawn as a
 * front piece on the installed large-recipe warehouse (recipe-large-waagdragerhof-198-118320), which keeps its pand.
 * Feedback 7a9a063c (2026-12-18). Read from Gemeente Amsterdam panoramas of 2025-06-16 (CC BY 4.0):
 * recording_2025-06-16_08-26-12_01555 / 01558 (aimed) and the Veemkade wall rectified at 23.7 px/m (01555, w01-16).
 *
 * Local frame: x along the Veemkade wall from the viewer's left (east) to right (west), 0 = the bay's axis at 52.5 m
 * from the wall's east end; z outward from the BAG line; y above the pavement. The warehouse brick of the recipe
 * stands 0.22 m behind the BAG line here (measured on its GLB), so every piece is set against WALL_FACE.
 */
type C=Parameters<BuildingTools['add']>[1];
const U=new T.Vector2(-.9604,-.2787), N=new T.Vector2(.2787,-.9604);   // GLB east/south axes of the wall's run and outward normal
const WALL_FACE=-.22, PERRON=.96, PERRON_DEPTH=2.0;   // perron under 1 m: its face is a sliver to the openings gate, not a host wall

export function buildMezrabVeemkade(_w:number,_d:number,b:BuildingTools){
 function place(g:T.BufferGeometry,col:C,role?:string){
  const p=g.getAttribute('position');
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setXYZ(i,U.x*x+N.x*z,p.getY(i),U.y*x+N.y*z);}
  g.computeVertexNormals();if(role)g.userData.role=role;if(col==='glass')g.userData.facadeFacing=N.toArray();b.add(g,col);
 }
 /** Box by its local min corner on x/z centre: x centre, y bottom, z front-to-back from z0 to z1. */
 const box=(x:number,y:number,z0:number,ww:number,h:number,z1:number,col:C,role?:string)=>{const g=new T.BoxGeometry(ww,h,z1-z0);g.translate(x,y+h/2,(z0+z1)/2);place(g,col,role);};
 const bar=(x0:number,y0:number,x1:number,y1:number,z:number,t:number,col:C,role?:string)=>{const g=new T.BoxGeometry(Math.hypot(x1-x0,y1-y0)+t,t,t);g.rotateZ(Math.atan2(y1-y0,x1-x0));g.translate((x0+x1)/2,(y0+y1)/2,z);place(g,col,role);};
 const F=WALL_FACE;

 // --- The warehouse's bays, read off the rectified wall (photo heights less 0.6 m: the crop assumes a 0.4 m NAP street).
 // Each bay is a recess between brick returns: glass 3 cm proud of the recipe brick, grey-green frames in front of it,
 // brick reveals .25 m proud either side, so the openings read as set into the wall. Feedback 2026-12-18: doors and windows, not a lattice.
 const PIER=.5,GLASS0=F,GLASS1=F+.03,FR0=F+.04,FR1=F+.10,REVEAL=.25;
 const glass=(x0:number,x1:number,y0:number,y1:number,role:string)=>box((x0+x1)/2,y0,GLASS0,x1-x0,y1-y0,GLASS1,'glass',role);
 const fr=(x0:number,x1:number,y0:number,y1:number,role='frame')=>box((x0+x1)/2,y0,FR0,x1-x0,y1-y0,FR1,'frame',role);
 /** A glazed opening: outer frame, leaves split by a mullion, a top light under a transom, glazing bars. */
 function glazed(x0:number,x1:number,y0:number,y1:number,leaves:number,topLight:number,bars:number,role:string,kick=0){
  glass(x0,x1,y0,y1,role);const t=.08;
  fr(x0,x0+t,y0,y1);fr(x1-t,x1,y0,y1);fr(x0+t,x1-t,y1-t,y1);fr(x0+t,x1-t,y0,y0+t);
  for(let i=1;i<leaves;i++){const x=x0+(x1-x0)*i/leaves;fr(x-.035,x+.035,y0+t,y1-t);}
  if(topLight>0)fr(x0+t,x1-t,y1-topLight-.03,y1-topLight+.03);
  if(kick>0)box((x0+x1)/2,y0+t,FR0+.03,x1-x0-2*t,kick,FR1,'frame',role+'-kick');
  const lw=(x1-x0)/leaves,hi=y1-topLight-(topLight>0?.03:t),lo=y0+t+kick;
  for(let i=0;i<leaves;i++)for(let k=1;k<=bars;k++){const y=lo+(hi-lo)*k/(bars+1);box(x0+lw*(i+.5),y-.018,FR0,lw-.15,.036,FR1,'frame',role+'-bar');}
 }
 /** Grey-green panel between storeys with its diamond lattice. */
 function panel(x0:number,x1:number,y0:number,y1:number,lattice:boolean){
  const g=new T.PlaneGeometry(x1-x0,y1-y0);g.translate((x0+x1)/2,(y0+y1)/2,F+.02);place(g,'bronze','bay-panel');   // one outward face: a box's back reads as an inward wall to the openings gate
  box((x0+x1)/2,y0,FR0,x1-x0,.07,FR1,'frame');box((x0+x1)/2,y1-.07,FR0,x1-x0,.07,FR1,'frame');
  if(lattice){const cells=6,cw=(x1-x0)/cells;for(let i=0;i<cells;i++){const a=x0+i*cw;bar(a,y0+.1,a+cw/2,y1-.1,F+.07,.025,'dark','lattice');bar(a+cw/2,y1-.1,a+cw,y0+.1,F+.07,.025,'dark','lattice');bar(a,y1-.1,a+cw/2,y0+.1,F+.07,.025,'dark','lattice');bar(a+cw/2,y0+.1,a+cw,y1-.1,F+.07,.025,'dark','lattice');}}
 }
 function balconet(x0:number,x1:number,y0:number,y1:number){
  box((x0+x1)/2,y1-.05,F+.18,x1-x0+.06,.05,F+.32,'bronze','balconet');box((x0+x1)/2,y0,F+.25,x1-x0,.04,F+.29,'bronze','balconet');box((x0+x1)/2,(y0+y1)/2,F+.25,x1-x0,.03,F+.29,'bronze','balconet');
  for(let x=x0+.06;x<=x1-.05;x+=.12)box(x,y0,F+.255,.02,y1-y0-.05,F+.285,'bronze','balconet');
  for(const x of [x0,x1])box(x,y0-.15,F+.1,.05,y1-y0+.15,F+.3,'bronze','balconet');
 }
 function bay(cx:number,ground:'gate'|'glass'|'dark'){
  const x0=cx-.95,x1=cx+.95,base=PERRON;
  for(const [a,c] of [[x0-PIER,x0],[x1,x1+PIER]])box((a+c)/2,base,F-.3,c-a,9.8-base,F+REVEAL,'brick','bay-reveal');   // pilasters wide enough that the sticker audit sees the wall around each pane
  box(cx,9.55,F-.02,x1-x0,.25,F+.14,'bronze','bay-lintel');
  if(ground==='dark'){glass(x0,x1,base,3.4,'bay-door');fr(x0,x1,3.32,3.4);fr(x0,x0+.1,base,3.32);fr(x1-.1,x1,base,3.32);
   box(cx-.11,base,FR0,1.48,3.0-base,FR1-.03,'dark','bay-door');fr(cx+.63,cx+.7,base,3.32);fr(x0+.1,x1-.1,3.0,3.08);}
  else glazed(x0,x1,base,3.4,2,.7,1,'bay-door',.45);
  if(ground==='gate'){   // the folding scissor gate, drawn open enough to show the doors behind it
   for(let x=x0+.08;x<x1-.05;x+=.19)box(x,base+.05,F+.17,.022,3.3-base-.05,F+.2,'dark','scissor-gate');
   for(let x=x0+.08;x<x1-.25;x+=.38){bar(x,2.75,x+.38,3.25,F+.185,.018,'dark','scissor-gate');bar(x+.38,2.75,x,3.25,F+.185,.018,'dark','scissor-gate');}
   box(cx,3.3,F+.05,x1-x0,.1,F+.22,'bronze','gate-track');box(cx,base+.08,F+.05,x1-x0,.05,F+.22,'bronze','gate-track');}
  panel(x0,x1,3.4,4.0,true);panel(x0,x1,4.0,4.4,false);
  glazed(x0,x1,4.4,7.0,2,.55,1,'bay-window');balconet(x0+.05,x1-.05,5.0,5.85);
  panel(x0,x1,7.0,7.6,false);
  glazed(x0,x1,7.6,9.55,2,.45,1,'bay-window');balconet(x0+.05,x1-.05,8.0,8.75);
 }
 /** The small segmental-headed warehouse windows with their orange brick headers and stone sills. */
 function archWindow(cx:number,ww:number,y0:number,y1:number){
  const x0=cx-ww/2,x1=cx+ww/2;glazed(x0,x1,y0,y1,1,0,2,'warehouse-window');
  box(cx,y1,F-.3,ww+.7,.4,F+.14,'brick','window-reveal');
  box(cx,y0-.09,F-.02,ww+.3,.09,F+.18,'stone','sill');
  const pts:T.Vector2[]=[],r=ww/2+.12;for(let i=0;i<=10;i++){const t=Math.PI*(.15+.7*i/10);pts.push(new T.Vector2(cx+r*Math.cos(Math.PI-t)*1.05,y1+.1+.12*Math.sin(t)));}
  for(let i=10;i>=0;i--){const t=Math.PI*(.15+.7*i/10);pts.push(new T.Vector2(cx+r*Math.cos(Math.PI-t)*1.05,y1+.3+.12*Math.sin(t)));}
  const g=new T.ExtrudeGeometry(new T.Shape(pts),{depth:.08,bevelEnabled:false});g.translate(0,0,F+.12);place(g,'ochre','window-header');
 }
 bay(-4.69,'glass');bay(0,'gate');bay(9.47,'dark');
 // brick piers either side of the pair, full height to the arch (over the 572-574 door they start at its head)
 for(const [a,c,y0] of [[3.38,3.73,PERRON],[4.29,5.21,PERRON+2.25],[5.83,6.18,PERRON]])box((a+c)/2,y0,F-.3,c-a,9.8-y0,F+.14,'brick','window-pier');
 const archWindows:[number,number,number,number][]=[];for(const [cx,ww] of [[4.01,.56],[5.52,.62]])for(const [y0,y1] of [[5.6,7.2],[8.3,9.7]]){archWindow(cx,ww,y0,y1);archWindows.push([cx-ww/2,cx+ww/2,y0,y1]);}
 // Downpipes on the piers (photo x 2.2 and 6.9), perron to the arch band.
 for(const x of [2.2,6.9]){const g=new T.CylinderGeometry(.05,.05,10.1-PERRON-.08,8);g.translate(x,(10.1+PERRON+.08)/2,F+.06);place(g,'dark','downpipe');}
 const DX0=3.8,DX1=5.4,CL=0;
 // the orange brick relieving arches, one per bay of the wall, each over its dark diaper field
 for(const c of [-4.85,0,4.95,9.5]){const x0=c-2.2,x1=c+2.15,cx=(x0+x1)/2,r=(x1-x0)/2,base=9.85,rise=.55,outer:T.Vector2[]=[],field:T.Vector2[]=[];
  const yAt=(x:number,off:number)=>base+off+rise*(1-((x-cx)/r)**2);
  for(let i=0;i<=16;i++){const x=x0+i*(x1-x0)/16;outer.push(new T.Vector2(x,yAt(x,.0)));}
  for(let i=16;i>=0;i--){const x=x0+i*(x1-x0)/16;outer.push(new T.Vector2(x,yAt(x,.38)));}
  const g=new T.ExtrudeGeometry(new T.Shape(outer),{depth:.04,bevelEnabled:false});g.translate(0,0,F);place(g,'ochre','relieving-arch');
  for(let i=0;i<=16;i++){const x=x0+.3+i*(x1-x0-.6)/16;field.push(new T.Vector2(x,yAt(x,-.02)));}
  const f2=new T.ExtrudeGeometry(new T.Shape(field.concat([new T.Vector2(x1-.3,base-.05),new T.Vector2(x0+.3,base-.05)]).reverse()),{depth:.015,bevelEnabled:false});f2.translate(0,0,F);place(f2,'greyBrick','arch-field');
 }

 // --- The perron (the warehouse's raised loading quay) in front of the bay and the 572-574 door, its steps and rails.
 const px0=-1.65,px1=10.6;
 for(const [a,c] of [[px0,px1],[-6.9,-3.4]]){box((a+c)/2,0,F,c-a,PERRON,F+PERRON_DEPTH,'concrete','perron');box((a+c)/2,PERRON-.04,F+.05,c-a+.12,.12,F+PERRON_DEPTH+.06,'stone','perron-edge');}
 box(-.05,.15,F+PERRON_DEPTH-.06,2.5,.62,F+PERRON_DEPTH+.05,'glass','basement-light');box(-.05,.09,F+PERRON_DEPTH-.06,2.6,.06,F+PERRON_DEPTH+.09,'bronze');
 const sx0=-3.3,sx1=px0+.3,steps=6,rise=PERRON/steps,run=.3;
 for(let i=0;i<steps;i++){const z1=F+PERRON_DEPTH+run*(steps-i);box((sx0+sx1)/2,i*rise,F+.1,sx1-sx0,rise,z1,'concrete','steps');box((sx0+sx1)/2,(i+1)*rise-.03,z1-.04,sx1-sx0+.02,.08,z1+.05,'stone','nosing');}
 for(const x of [sx0+.08,sx1-.08]){const zTop=F+.3,zBot=F+PERRON_DEPTH+run*steps;  const g=new T.BoxGeometry(.045,.045,Math.hypot(zBot-zTop,PERRON)+.1);g.rotateX(Math.atan2(PERRON,zBot-zTop));g.translate(x,.9+PERRON/2,(zTop+zBot)/2);place(g,'bronze','handrail');
  box(x,0,zBot-.05,.05,.95,zBot,'bronze','handrail');box(x,PERRON,F+.3,.05,.95,F+.35,'bronze','handrail');}
 // the glass balustrade in front of the bay
 const gx0=-1.35,gx1=1.45,gz=F+PERRON_DEPTH-.12;
 for(let x=gx0+.1;x<gx1;x+=.12)box(x,PERRON+.08,gz,.02,.9,gz+.02,'bronze','balustrade');box((gx0+gx1)/2,PERRON+.08,gz-.01,gx1-gx0,.05,gz+.03,'bronze','balustrade');box((gx0+gx1)/2,PERRON+1.0,gz-.02,gx1-gx0+.06,.05,gz+.05,'bronze','balustrade');
 for(const x of [gx0,gx1])box(x,PERRON,gz-.02,.05,1.05,gz+.05,'bronze','balustrade');
 for(const x of [gx0,gx1])box(x,PERRON+1.0,F+.2,.05,.05,gz,'bronze','balustrade');
 // rail along the rest of the perron edge
 const railEnd=3.2;box((gx1+railEnd)/2,PERRON+.95,gz,railEnd-gx1-.1,.05,gz+.05,'bronze','rail');for(let x=gx1+.9;x<railEnd;x+=1.3)box(x,PERRON,gz,.05,.98,gz+.05,'bronze','rail');

 // --- The 572-574 door on the perron, black frame and glass, set back in its stone reveal.
 const dx0=DX0,dx1=DX1;
 for(const x of [dx0-.06,dx1+.06])box(x,PERRON,F,.12,2.25,F+.08,'stone','door-surround');box((dx0+dx1)/2,PERRON+2.13,F,dx1-dx0+.24,.12,F+.08,'stone','door-surround');
 box((dx0+dx1)/2,PERRON,F,dx1-dx0,2.1,F+.04,'glass','door');
 for(const x of [dx0+.05,(dx0+dx1)/2,dx1-.05])box(x,PERRON,F-.05,.1,2.1,F+.09,'dark','door');box((dx0+dx1)/2,PERRON+1.55,F-.05,dx1-dx0,.08,F+.09,'dark','door');box((dx0+dx1)/2,PERRON+2.04,F-.05,dx1-dx0,.08,F+.09,'dark','door');

 // --- The blade signs on the pier right of the bay: the Grolsch roundel and MEZRAB, out over the perron.
 const sx=1.65;
 box(sx,4.35,F+CL,.06,.06,F+1.05,'bronze','sign-bracket');box(sx,3.55,F+CL,.06,.85,F+CL+.05,'bronze','sign-bracket');
 {const g=new T.CylinderGeometry(.3,.3,.05,20);g.rotateZ(Math.PI/2);g.translate(sx,4.0,F+.72);place(g,'green','grolsch-sign');
  const r=new T.TorusGeometry(.3,.025,4,20);r.rotateY(Math.PI/2);r.translate(sx,4.0,F+.72);place(r,'white','grolsch-sign');
  letters('GROLSCH',sx,4.0,F+.72,.06,'white',true);}
 box(sx,3.55,F+.3,.05,.28,F+1.0,'stone','mezrab-sign');letters('MEZRAB',sx,3.69,F+.65,.09,'dark',true);

 // --- The flag on its white pole on the perron: MEZRAB in white on black.
 const fx=3.55,fz=F+1.3,top=9.4;
 {const g=new T.CylinderGeometry(.04,.055,top-PERRON,8);g.translate(fx,(top+PERRON)/2,0);g.translate(0,0,fz);place(g,'white','flagpole');}
 {const fw=.95,fh=2.6,g=new T.BoxGeometry(fw,fh,.02);g.translate(fx-fw/2-.05,top-fh/2-.2,fz);place(g,'dark','flag');
  verticalLetters('MEZRAB',fx-.05-fw/2,top-.35,fz+.02,.3,'white');}

 /** Stroke capitals in the wall plane, or (blade) in the plane at right angles to it, read from the street side. */
 function letters(text:string,cx:number,cy:number,z:number,size:number,col:C,blade=false){
  const advance=size*1.3,width=text.length*advance-size*.3;let cursor=-width/2;
  for(const ch of text){for(const line of GLYPHS[ch]??[])for(let i=0;i<line.length-1;i++){const p=line[i],q=line[i+1],dx=(q[0]-p[0])*size*.8,dy=(q[1]-p[1])*size,g=new T.BoxGeometry(Math.hypot(dx,dy)+size*.12,size*.16,.012);g.rotateZ(Math.atan2(dy,dx));
    const lx=cursor+(p[0]+q[0])*size*.4,ly=cy-size/2+(p[1]+q[1])*size*.5;
    if(blade){for(const s of [-1,1]){const gg=g.clone();gg.rotateY(s*Math.PI/2);gg.translate(cx+s*.035,ly,z-s*lx);place(gg,col,'sign-letter');}}
    else{g.translate(cx+lx,ly,z);place(g,col,'sign-letter');}}
   cursor+=advance;}
 }
 function verticalLetters(text:string,cx:number,topY:number,z:number,size:number,col:C){
  let y=topY;for(const ch of text){for(const line of GLYPHS[ch]??[])for(let i=0;i<line.length-1;i++){const p=line[i],q=line[i+1],dx=(q[0]-p[0])*size*.8,dy=(q[1]-p[1])*size,g=new T.BoxGeometry(Math.hypot(dx,dy)+size*.12,size*.16,.012);g.rotateZ(Math.atan2(dy,dx));g.translate(cx-size*.4+(p[0]+q[0])*size*.4,y-size+(p[1]+q[1])*size*.5,z);place(g,col,'flag-letter');}y-=size*1.25;}
 }
}

const oval=Array.from({length:17},(_,i)=>{const t=2*Math.PI*i/16;return[.5+.5*Math.cos(t),.5+.5*Math.sin(t)];});
const GLYPHS:Record<string,number[][][]>={
 M:[[[0,0],[0,1],[.5,.45],[1,1],[1,0]]],E:[[[1,0],[0,0],[0,1],[1,1]],[[0,.53],[.75,.53]]],Z:[[[0,1],[1,1],[0,0],[1,0]]],A:[[[0,0],[.5,1],[1,0]],[[.23,.45],[.77,.45]]],
 R:[[[0,0],[0,1],[.75,1],[1,.85],[1,.65],[.75,.5],[0,.5]],[[.45,.5],[1,0]]],B:[[[0,0],[0,1]],[[0,1],[.7,1],[1,.85],[1,.65],[.7,.52],[0,.52]],[[0,.52],[.8,.52],[1,.35],[1,.15],[.7,0],[0,0]]],
 G:[[...oval.slice(2,15),[1,.45],[.55,.45]]],O:[oval],L:[[[0,1],[0,0],[1,0]]],S:[[[1,.9],[.8,1],[.2,1],[0,.85],[0,.6],[.2,.5],[.8,.5],[1,.4],[1,.15],[.8,0],[.2,0],[0,.1]]],C:[oval.slice(2,15)],H:[[[0,0],[0,1]],[[1,0],[1,1]],[[0,.5],[1,.5]]],
};
