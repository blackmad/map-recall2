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

 // --- The loading bay: a grey-green steel column 2 m wide from the perron to the top lintel, proud of the brick.
 const bx0=-1.0,bx1=1.0,bw=bx1-bx0,frame=.12,proud=.16;
 box(bx0+frame/2,PERRON,F-.05,frame,9.75-PERRON,F+proud,'bronze','bay-frame');box(bx1-frame/2,PERRON,F-.05,frame,9.75-PERRON,F+proud,'bronze','bay-frame');
 box(0,9.55,F-.05,bw,.22,F+proud+.05,'bronze','bay-lintel');   // jambs, lintel and bands in different planes: a recess, not one frame wall
 const inner=bw-2*frame;
 // ground: glazed doors behind a folding scissor gate
 box(0,PERRON,F-.04,inner,3.25-PERRON,F+.01,'glass','bay-doors');
 for(let x=bx0+frame+.06;x<bx1-frame;x+=.13)box(x,PERRON+.05,F+.17,.022,3.2-PERRON-.05,F+.2,'dark','scissor-gate');
 for(const [y0,y1] of [[PERRON+.15,1.8],[1.8,2.5],[2.5,3.15]])for(let x=bx0+frame+.06;x<bx1-frame-.2;x+=.26){bar(x,y0,x+.26,y1,F+.185,.018,'dark','scissor-gate');bar(x+.26,y0,x,y1,F+.185,.018,'dark','scissor-gate');}
 box(0,3.15,F,inner,.1,F+.12,'bronze','gate-track');box(0,PERRON,F,inner,.06,F+.13,'bronze','gate-track');
 // ornamental grille panels between the levels
 for(const [y0,y1] of [[3.25,4.05],[6.05,7.05]]){{const g=new T.PlaneGeometry(inner,y1-y0);g.translate(0,(y0+y1)/2,F+.04);place(g,'bronze','grille-panel');}   // a single outward face: a box's back read as an inward wall to the openings gatebox(0,y0,F,bw,.08,F+proud-.05,'bronze');
  const cells=5,cw=inner/cells;for(let i=0;i<cells;i++){const x0=-inner/2+i*cw;bar(x0,y0+.08,x0+cw,y1-.04,F+.06,.03,'dark','grille');bar(x0+cw,y0+.08,x0,y1-.04,F+.06,.03,'dark','grille');}}
 // two french windows, each with a balconet
 for(const [y0,y1,r1] of [[4.05,6.05,5.0],[7.05,9.55,8.05]]){
  box(0,y0+.05,F-.06,inner,y1-y0-.1,F-.04,'glass','bay-window');
  box(0,y0,F-.04,.07,y1-y0,F+.04,'frame');box(0,y0+(y1-y0)*.72,F-.04,inner,.06,F+.04,'frame');box(0,y0,F-.04,inner,.07,F+.04,'frame');
  box(0,r1,F+.04,bw-.04,.05,F+.3,'dark','balconet');box(0,y0+.05,F+.26,bw-.04,.04,F+.3,'dark','balconet');
  for(let x=bx0+.08;x<=bx1-.07;x+=.11)box(x,y0+.05,F+.27,.018,r1-y0-.05,F+.29,'dark','balconet');
 }
 // the orange brick relieving arch over the bay, its dark diaper field
 {const x0=-2.2,x1=2.15,cx=(x0+x1)/2,r=(x1-x0)/2,base=9.85,rise=.55,outer:T.Vector2[]=[],field:T.Vector2[]=[];
  const yAt=(x:number,off:number)=>base+off+rise*(1-((x-cx)/r)**2);
  for(let i=0;i<=16;i++){const x=x0+i*(x1-x0)/16;outer.push(new T.Vector2(x,yAt(x,.0)));}
  for(let i=16;i>=0;i--){const x=x0+i*(x1-x0)/16;outer.push(new T.Vector2(x,yAt(x,.38)));}
  const g=new T.ExtrudeGeometry(new T.Shape(outer),{depth:.04,bevelEnabled:false});g.translate(0,0,F);place(g,'ochre','relieving-arch');
  for(let i=0;i<=16;i++){const x=x0+.3+i*(x1-x0-.6)/16;field.push(new T.Vector2(x,yAt(x,-.02)));}field.push(new T.Vector2(x1-.3,9.8),new T.Vector2(x0+.3,9.8));
  const f2=new T.ExtrudeGeometry(new T.Shape(field.slice(0,17).concat([new T.Vector2(x1-.3,base-.05),new T.Vector2(x0+.3,base-.05)]).reverse()),{depth:.015,bevelEnabled:false});f2.translate(0,0,F);place(f2,'brick','arch-field');
 }

 // --- The perron (the warehouse's raised loading quay) in front of the bay and the 572-574 door, its steps and rails.
 const px0=-1.65,px1=5.8;
 box((px0+px1)/2,0,F,px1-px0,PERRON,F+PERRON_DEPTH,'concrete','perron');box((px0+px1)/2,PERRON-.04,F+.05,px1-px0+.12,.12,F+PERRON_DEPTH+.06,'stone','perron-edge');
 box(-.05,.15,F+PERRON_DEPTH-.06,2.5,.62,F+PERRON_DEPTH+.05,'glass','basement-light');box(-.05,.09,F+PERRON_DEPTH-.06,2.6,.06,F+PERRON_DEPTH+.09,'bronze');
 const sx0=-3.9,sx1=px0+.3,steps=6,rise=PERRON/steps,run=.3;
 for(let i=0;i<steps;i++){const z1=F+PERRON_DEPTH+run*(steps-i);box((sx0+sx1)/2,i*rise,F+.1,sx1-sx0,rise,z1,'concrete','steps');box((sx0+sx1)/2,(i+1)*rise-.03,z1-.04,sx1-sx0+.02,.08,z1+.05,'stone','nosing');}
 for(const x of [sx0+.08,sx1-.08]){const zTop=F+.3,zBot=F+PERRON_DEPTH+run*steps;  const g=new T.BoxGeometry(.045,.045,Math.hypot(zBot-zTop,PERRON)+.1);g.rotateX(Math.atan2(PERRON,zBot-zTop));g.translate(x,.9+PERRON/2,(zTop+zBot)/2);place(g,'bronze','handrail');
  box(x,0,zBot-.05,.05,.95,zBot,'bronze','handrail');box(x,PERRON,F+.3,.05,.95,F+.35,'bronze','handrail');}
 // the glass balustrade in front of the bay
 const gx0=-1.35,gx1=1.45,gz=F+PERRON_DEPTH-.12;
 for(let x=gx0+.1;x<gx1;x+=.12)box(x,PERRON+.08,gz,.02,.9,gz+.02,'bronze','balustrade');box((gx0+gx1)/2,PERRON+.08,gz-.01,gx1-gx0,.05,gz+.03,'bronze','balustrade');box((gx0+gx1)/2,PERRON+1.0,gz-.02,gx1-gx0+.06,.05,gz+.05,'bronze','balustrade');
 for(const x of [gx0,gx1])box(x,PERRON,gz-.02,.05,1.05,gz+.05,'bronze','balustrade');
 for(const x of [gx0,gx1])box(x,PERRON+1.0,F+.2,.05,.05,gz,'bronze','balustrade');
 // rail along the rest of the perron edge
 box((gx1+px1)/2,PERRON+.95,gz,px1-gx1-.1,.05,gz+.05,'bronze','rail');for(let x=gx1+.9;x<px1;x+=1.3)box(x,PERRON,gz,.05,.98,gz+.05,'bronze','rail');

 // --- The 572-574 door on the perron, black frame and glass, set back in its stone reveal.
 const dx0=3.8,dx1=5.4;
 for(const x of [dx0-.06,dx1+.06])box(x,PERRON,F,.12,2.25,F+.08,'stone','door-surround');box((dx0+dx1)/2,PERRON+2.13,F,dx1-dx0+.24,.12,F+.1,'stone','door-surround');
 box((dx0+dx1)/2,PERRON,F,dx1-dx0,2.1,F+.04,'glass','door');
 for(const x of [dx0+.05,(dx0+dx1)/2,dx1-.05])box(x,PERRON,F-.05,.1,2.1,F+.09,'dark','door');box((dx0+dx1)/2,PERRON+1.55,F-.05,dx1-dx0,.08,F+.09,'dark','door');box((dx0+dx1)/2,PERRON+2.04,F-.05,dx1-dx0,.08,F+.09,'dark','door');

 // --- The blade signs on the pier right of the bay: the Grolsch roundel and MEZRAB, out over the perron.
 const sx=1.65;
 box(sx,4.35,F,.06,.06,F+1.05,'bronze','sign-bracket');box(sx,3.55,F,.06,.85,F+.05,'bronze','sign-bracket');
 {const g=new T.CylinderGeometry(.3,.3,.05,20);g.rotateZ(Math.PI/2);g.translate(sx,4.0,F+.72);place(g,'green','grolsch-sign');
  const r=new T.TorusGeometry(.3,.025,4,20);r.rotateY(Math.PI/2);r.translate(sx,4.0,F+.72);place(r,'white','grolsch-sign');
  letters('GROLSCH',sx,4.0,F+.72,.06,'white',true);}
 box(sx,3.55,F+.3,.05,.28,F+1.0,'white','mezrab-sign');letters('MEZRAB',sx,3.69,F+.65,.09,'dark',true);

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
