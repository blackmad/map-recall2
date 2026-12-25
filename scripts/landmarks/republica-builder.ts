/**
 * Republica, Papaverweg 40, Buiksloterham (BAG 0363100012253630, 2023; Marc Koehler Architects with Loer Architecten): six volumes on one
 * raised plaza over a half-sunken car park.
 *
 * Plan from BAG and 3DBAG in the plot's own axes: `s` runs along the Papaverweg from the west corner, `d` into the plot. Heights are above
 * the street: 3DBAG measures from the lowest ground (NAP -0.58), 1.4 m under the Papaverweg, so its roofs are drawn 1.4 m lower. 3DBAG was
 * flown while the tower stood in scaffolding and the hotel's end was unfinished; those outlines come from the panoramas instead.
 *
 * Fronts measured on elevations rectified from Gemeente Amsterdam panoramas (CC BY 4.0): recording_2025-09-16_07-34-18_00045, _00048
 * (plaza front), _00053 (tower, cafe end wall), _00057 and _00063 (hotel end), _00555 (hotel penthouse), recording_2025-09-16_07-53-44_00025
 * (hotel street side), _00048 (white block), _00083, _00091 (north strip), _00097, _00102 (corten hall). Not seen from a street: the court
 * sides of the white block, the tower and the north strip, which repeat the fronts that are.
 */
import type {BuildingTools} from './cultural-builders';
import {Bow,Front,rect,roof,strokeLetters,type Hole,type P2} from './masonry-front-kit';

type C=Parameters<BuildingTools['add']>[1];
interface Cut extends Hole {depth?:number;lining?:C}
interface Box {s0:number;s1:number;d0:number;d1:number}

/** The west corner of the BAG outline and the plot's two axes. */
const O=[-31.005,19.669],U=[.8429,.5380],V=[.5380,-.8429];
const at=(s:number,d:number):P2=>[O[0]+s*U[0]+d*V[0],O[1]+s*U[1]+d*V[1]];
/** The plaza above the street. */
export const DECK=1.65;

const hole=(t0:number,t1:number,y0:number,y1:number,depth=.22,lining?:C):Cut=>({t:(t0+t1)/2,w:t1-t0,y0,y1,depth,lining});
const range=(n:number)=>Array.from({length:n},(_,k)=>k);

export function buildRepublica(_w:number,_d:number,b:BuildingTools){
 const front=(s0:number,d0:number,s1:number,d1:number)=>new Front(b,at(s0,d0),at(s1,d1));
 /** The four walls of a block, each seen from outside: south-west (plaza), south-east, north-east (street), north-west. */
 const walls=({s0,s1,d0,d1}:Box)=>({sw:front(s0,d0,s1,d0),se:front(s1,d0,s1,d1),ne:front(s1,d1,s0,d1),nw:front(s0,d1,s0,d0)});
 const top=({s0,s1,d0,d1}:Box,y:number,c:C)=>roof(b,[[s0,d0],[s1,d0],[s1,d1],[s0,d1]].map(([s,d])=>{const p=at(s,d);return [p[0],y,p[1]] as [number,number,number];}),c);
 /** A sheet seen from below. */
 const soffit=(pts:[number,number,number][],c:C)=>{const f=front(0,0,1,0);const P=pts.map(([s,d,y])=>[s,y,-d] as [number,number,number]);for(let i=1;i+1<P.length;i++)f.tris([P[0],P[i],P[i+1]],c);};
 const pierced=(f:Front,ring:P2[],cuts:Cut[],c:C,o=0)=>{const rings=cuts.map(h=>rect(h.t-h.w/2,h.t+h.w/2,h.y0,h.y1));f.face(ring,rings,o,c);cuts.forEach((h,i)=>f.rim(rings[i],o-(h.depth??.22),o,h.lining??c,true));};
 const solid=(f:Front,t0:number,t1:number,y0:number,y1:number,o0:number,o1:number,c:C)=>{f.box(t0,t1,y0,y1,o0,o1,c);if(o0<=0)f.quad([t1,y0,o0],[t0,y0,o0],[t0,y1,o0],[t1,y1,o0],c);};
 /** Glass at the back of an opening: frame, uprights at shares of the width, rails at heights. */
 const lights=(f:Front,h:Cut,{cols=[],rows=[],frame='frame',bar=.07}:{cols?:number[];rows?:number[];frame?:C;bar?:number}={},o=0)=>{
  const z=o-(h.depth??.22),t0=h.t-h.w/2,t1=h.t+h.w/2;
  f.patch(t0,t1,h.y0,h.y1,z,'glass');
  for(const [a,c,d,e]of[[t0,t1,h.y0,h.y0+bar],[t0,t1,h.y1-bar,h.y1],[t0,t0+bar,h.y0+bar,h.y1-bar],[t1-bar,t1,h.y0+bar,h.y1-bar]])f.patch(a,c,d,e,z+.06,frame);
  for(const k of cols)f.patch(t0+k*h.w-bar/2,t0+k*h.w+bar/2,h.y0+bar,h.y1-bar,z+.065,frame);
  for(const y of rows)f.patch(t0+bar,t1-bar,y-bar/2,y+bar/2,z+.07,frame);
 };
 const plain=(f:Front,y0:number,y1:number,cuts:Cut[],c:C,g:Parameters<typeof lights>[2]={})=>{pierced(f,rect(0,f.len,y0,y1),cuts,c);for(const h of cuts)lights(f,h,g);};
 /** An open railing: posts and a hand rail. */
 const rail=(f:Front,t0:number,t1:number,y:number,o:number,h=1,pitch=1.35)=>{
  solid(f,t0,t1,y+h-.05,y+h,o-.05,o,'slate');solid(f,t0,t1,y+h*.5-.02,y+h*.5+.02,o-.04,o-.01,'slate');
  const n=Math.max(1,Math.round((t1-t0)/pitch));for(let k=0;k<=n;k++){const t=t0+.03+(t1-t0-.06)*k/n;solid(f,t-.025,t+.025,y,y+h-.05,o-.045,o-.005,'slate');}
 };

 cafe();tower();white();hotel();north();hall();plaza();

 /** Recycled brick in tall bays, a timber-framed glass storey flush on it, a second one set back behind a terrace. */
 function cafe(){
  const B:Box={s0:0,s1:48.4,d0:3.7,d1:12.65},{sw,se,ne,nw}=walls(B),BRICK=9.95,ROOF=12.6,first=9.95,bay=4.03;
  const shops=range(10).map(k=>hole(first+bay*k-1.3,first+bay*k+1.3,DECK+.05,8.35,.42)),garage=hole(1.1,7.1,.4,8.35,.42);
  pierced(sw,rect(0,sw.len,0,BRICK),[garage,...shops],'brick');
  /** The paler mixed courses, between the openings. */
  const pale=(f:Front,y0:number,y1:number,cuts:Cut[],t0=0,t1=f.len,o=0)=>{let t=t0;for(const h of [...cuts,hole(t1,t1+1,0,20)]){if(h.y0<y1&&h.y1>y0){if(h.t-h.w/2>t+.05)f.box(t,h.t-h.w/2,y0,y1,Math.min(0,o),o+.045,'sandstone');t=h.t+h.w/2;}}};
  const COURSES=[[8.45,9.3],[6.6,7.7],[5.35,6.15],[4.2,4.75]];
  for(const [a,c]of COURSES)pale(sw,a,c,[garage,...shops]);
  shops.forEach((h,k)=>{const t0=h.t-1.3,t1=h.t+1.3,door=k===2||k===6||k===9;
lights(sw,hole(t0,t1,h.y0,4.95,.42),{cols:door?[.27,.5,.73]:[.5],rows:door?[4.05]:[],bar:.08});lights(sw,hole(t0,t1,5.55,h.y1,.42),{rows:[6.95],bar:.08});
   sw.box(t0,t1,4.95,5.55,-.42,-.24,'slate');
   if(k===2||k===6){sw.tris([[t0,3.95,.95],[t1,3.95,.95],[t1,4.95,.14],[t0,3.95,.95],[t1,4.95,.14],[t0,4.95,.14]],'red');sw.tris([[t1,3.95,.95],[t0,3.95,.95],[t0,4.95,.12],[t1,3.95,.95],[t0,4.95,.12],[t1,4.95,.12]],'red');sw.box(t0,t1,3.75,3.95,.93,.97,'red');}
  });
  // garage: two windows between dark panels over folding doors
  {const g=garage,t0=g.t-3,panes=[hole(t0+.15,t0+2.55,5.75,8.2,.08),hole(t0+3.45,t0+5.85,5.75,8.2,.08)];
   pierced(sw,rect(t0,t0+6,.4,8.35),panes,'slate',-.34);for(const h of panes)lights(sw,h,{rows:[7]},-.34);
   sw.box(t0,t0+6,4.95,5.5,-.34,-.24,'slate');for(const k of[0,1,2,3])sw.box(t0+.35+k*1.33,t0+1.6+k*1.33,.45,4.1,-.34,-.26,'slate');}
  solid(sw,0,sw.len,BRICK-.08,BRICK+.03,-.1,.08,'brick');
  /** A storey of glass between timber posts, `n` bays from t0; the first may be closed. */
  const storey=(f:Front,t0:number,n:number,y0:number,y1:number,closed:boolean)=>{
   const w=range(n).map(k=>hole(t0+bay*k+.27,t0+bay*(k+1)-.27,y0+.06,y1-.42,.18));if(closed)w.shift();
   if(closed)w.unshift(hole(.35,t0+bay-.27,y0+.06,y1-.42,.18));
   pierced(f,rect(0,f.len,y0,y1),w,'bronze');w.forEach((h,k)=>{if(closed&&!k){f.patch(h.t-h.w/2,h.t+h.w/2,h.y0,h.y1,-.18,'slate');return;}lights(f,h,{cols:[1/3,2/3]});});
   for(let k=closed?1:0;k<=n;k++){const t=Math.min(f.len-.2,Math.max(.2,t0+bay*k));solid(f,t-.19,t+.19,y0,y1-.35,0,.1,'bronze');}
   solid(f,-.15,f.len+.15,y1-.36,y1+.06,-.3,.22,'bronze');
  };
  storey(sw,-.05,12,BRICK,ROOF,true);
  // end walls: a sunk brick panel and vertical timber boards; the back edge of the glass storey is an open corner
  for(const f of[se,nw]){const L=f.len,p=hole(1.4,L-1.4,2.9,8.4,.12);pierced(f,rect(0,L,0,BRICK),[p],'brick');f.patch(1.4,L-1.4,2.9,8.4,-.12,'brick');
   for(const [a,c]of COURSES){pale(f,a,c,[],0,1.4);pale(f,a,c,[],L-1.4,L);pale(f,a,c,[],1.4,L-1.4,a<8?-.12:0);}
   solid(f,0,L,BRICK-.08,BRICK+.03,-.1,.08,'brick');pierced(f,rect(0,L,BRICK,ROOF),[],'bronze');
   for(let t=.5;t<L-.3;t+=.62)f.box(t,t+.5,BRICK+.08,ROOF-.36,0,.05,'bronze');solid(f,-.15,L+.15,ROOF-.36,ROOF+.06,-.3,.22,'bronze');}
  const back=range(11).map(k=>hole(2.2+bay*k,4.8+bay*k,3,7.6)),upper=range(11).map(k=>hole(2+bay*k,5.1+bay*k,BRICK+.1,ROOF-.5));
  plain(ne,0,BRICK,back,'brick',{cols:[.5],rows:[5.6]});plain(ne,BRICK,ROOF,upper,'bronze',{cols:[1/3,2/3]});
  top(B,ROOF,'concrete');
  const T:Box={s0:2.9,s1:35.7,d0:5,d1:11},w=walls(T),TOP=15.7;
  storey(w.sw,.28,8,ROOF,TOP,false);plain(w.ne,ROOF,TOP,range(8).map(k=>hole(.6+bay*k,3.7+bay*k,ROOF+.3,TOP-.5)),'bronze',{cols:[1/3,2/3]});
  for(const f of[w.se,w.nw]){pierced(f,rect(0,f.len,ROOF,TOP),[],'bronze');for(let t=.3;t<f.len-.4;t+=.62)f.box(t,t+.5,ROOF+.08,TOP-.36,0,.05,'bronze');solid(f,-.15,f.len+.15,TOP-.36,TOP+.06,-.3,.22,'bronze');}
  top(T,TOP,'concrete');rail(sw,.1,38.3,ROOF+.06,.1,1.05,2);
 }

 /** The Superlofts tower: a concrete frame of two bays, deep loggias of one or two storeys on the plaza, pale panels round the corner. */
 function tower(){
  const B:Box={s0:35.1,s1:48.2,d0:28,d1:45.8},{sw,se,ne,nw}=walls(B),TOP=31.9,FLOORS=[7.2,13.4,19.6,25.6,TOP],L=sw.len;
  const cols:[number,number][]=[[.75,L/2-.3],[L/2+.3,L-.75]],D=2.4;
  const loggias=cols.flatMap(([t0,t1],i)=>[
   {h:hole(t0,t1,7.35,12.95,D),two:true,i},{h:hole(t0,t1,13.4,15.95,D),two:false,i},{h:hole(t0,t1,16.25,19.15,D),two:false,i},
   {h:hole(t0,t1,19.6,25.15,D),two:true,i},{h:hole(t0,t1,25.6,28.2,D),two:false,i},{h:hole(t0,t1,28.45,31.3,D),two:false,i}]);
  const ground=cols.map(([t0,t1])=>hole(t0,t1,DECK+.05,6.75,.35));
  pierced(sw,rect(0,L,0,TOP),[...loggias.map(l=>l.h),...ground],'green');
  for(const h of ground)lights(sw,h,{cols:[.5],rows:[4.1],bar:.1});
  for(const {h,two,i}of loggias){const t0=h.t-h.w/2,t1=h.t+h.w/2,pane=hole(t0+(i?.25:1.1),t1-.15,h.y0+.05,h.y1-.35,.08);
   pierced(sw,rect(t0,t1,h.y0,h.y1),[pane],'stone',-D);lights(sw,pane,{cols:[.25,.5,.75],rows:two?[h.y0+2.75]:[],bar:.09},-D);
   if(h.y0>28&&i){const bow=new Bow(sw,t0,t1,.95,-.15);bow.box(0,bow.len,h.y0-.25,h.y0+.02,-.2,0,'green');bow.plate(h.y0+.02,0,true,'green');bow.plate(h.y0-.25,0,false,'green');bow.box(0,bow.len,h.y0+.95,h.y0+1.02,-.05,0,'frame');for(let k=0;k<=16;k++){const s=.03+(bow.len-.08)*k/16;bow.box(s,s+.03,h.y0+.02,h.y0+.95,-.04,-.01,'frame');}}
   else rail(sw,t0,t1,h.y0,-.08,1,.55);}
  // the glazed box hung in the upper left loggia
  {const [t0,t1]=cols[0],a=t1-2.45,c=t1-.02,p=hole(a+.08,c-.08,22.45,25,.05);pierced(sw,rect(a,c,22.35,25.1),[p],'frame',.35);lights(sw,p,{},.35);sw.rim(rect(a,c,22.35,25.1),-D,.35,'slate');}
  // side walls: a panel in every field, some with a tall window
  const side=(f:Front,pick:(i:number,k:number)=>number)=>{const n=3,p=f.len/n,cuts:Cut[]=[];
   for(let k=0;k<n;k++){cuts.push(hole(p*k+.3,p*(k+1)-.3,DECK+.05,6.75,.3));for(let i=0;i<4;i++)cuts.push(hole(p*k+.3,p*(k+1)-.3,FLOORS[i]+.25,FLOORS[i+1]-.35,.16));}
   pierced(f,rect(0,f.len,0,TOP),cuts,'green');
   cuts.forEach((h,j)=>{const k=Math.floor(j/5),i=j%5-1,t0=h.t-h.w/2,t1=h.t+h.w/2;if(i<0){lights(f,h,{cols:[1/3,2/3],rows:[4.1],bar:.1});return;}
    const w=pick(i,k),q=w<0?null:hole(t0+.1+w*(h.w-(k?1.5:2.3)),t0+.1+w*(h.w-(k?1.5:2.3))+(k?1.2:2.1),h.y0+.03,h.y1-.1,.1);
    pierced(f,rect(t0,t1,h.y0,h.y1),q?[q]:[],'blue',-.16);if(q)lights(f,q,{cols:k?[]:[.5],rows:[h.y0+2.75]},-.16);});};
  // upwards per field, from the photo of the south-east side: where the window stands (0 left, 1 right), -1 for none
  const SE=[[-1,-1,-1],[.1,.05,.1],[-1,.6,.5],[.1,.6,.25]];side(se,(i,k)=>SE[i][k]);side(ne,(i,k)=>SE[(i+1)%4][k]);side(nw,(i,k)=>SE[i][2-k]);
  top(B,TOP,'concrete');
  const P:Box={s0:38,s1:44,d0:34,d1:41},w=walls(P);for(const f of[w.sw,w.se,w.ne,w.nw])pierced(f,rect(0,f.len,TOP,32.8),[],'stone');top(P,32.8,'concrete');
 }

 /** White concrete, two storeys to a tier, each tier stepping in half a metre behind a railing. */
 function white(){
  const TIERS=[[DECK,8.7],[8.7,14.6],[14.6,20.5],[20.5,26.4]];
  TIERS.forEach(([y0,y1],g)=>{const e=.5*(3-g),B:Box={s0:7.1-e,s1:24.1+e,d0:21.4-e,d1:50.5+e},w=walls(B);
   for(const [f,long]of[[w.sw,false],[w.se,true],[w.ne,false],[w.nw,true]] as const){const x=(f.len-(long?29.1:17))/2;
    const wins=long?[...range(4).map(k=>5.1+1.6*k),...range(7).map(k=>14.8+1.6*k)].map(t=>[t-.4,t+.4]):[[4.8,5.5],[9.8,10.5],[11.4,12.1],[13,13.7]];
    const open=long?[[.9,3.7],[11,13.3],[25.4,28.3]]:[[.9,3.2],[14.4,16.2]],big=long?[]:[[6.5,8.8]];
    const low=g?.2:.5,rows:[number,number][]=[[y0+low,g?y0+1.95:y0+3.1],[g?y0+2.25:y0+3.7,y1-.95]],cuts:{h:Cut;kind:number}[]=[];
    for(const [r0,r1]of rows){for(const [a,c]of wins)cuts.push({h:hole(x+a,x+c,r0,r1,.3),kind:0});for(const [a,c]of big)cuts.push({h:hole(x+a,x+c,r0,r1,.3),kind:1});for(const [a,c]of open)cuts.push({h:hole(x+a,x+c,r0,r1,1.5),kind:2});}
    pierced(f,rect(0,f.len,g?y0:0,y1),cuts.map(q=>q.h),'pink');
    for(const {h,kind}of cuts){const t0=h.t-h.w/2,t1=h.t+h.w/2;
     if(kind===0){f.patch(t0,t1,h.y0,h.y1,-.3,'glass');f.patch(t0,t0+.08,h.y0,h.y1,-.24,'frame');f.patch(t0+.08,t1,h.y1-.08,h.y1,-.24,'frame');}
     else if(kind===1)lights(f,h,{cols:[.5]});
     else{const p=hole(t0+.2,t1-.2,h.y0+.05,h.y1-.15,.08);pierced(f,rect(t0,t1,h.y0,h.y1),[p],'pink',-1.5);lights(f,p,{cols:[.5]},-1.5);if(h.y1-h.y0>2){f.box(t0,t1,h.y0,h.y0+1,-.12,-.08,'canopyGlass');f.box(t0,t1,h.y0+1,h.y0+1.05,-.14,-.06,'frame');}}}
    if(g)rail(f,-.42,f.len+.42,y0,.42,.95,2);}
   top(B,y1,'concrete');});
  const P:Box={s0:9.7,s1:15.7,d0:25.8,d1:29},w=walls(P);for(const f of[w.sw,w.se,w.ne,w.nw])pierced(f,rect(0,f.len,26.4,28),[],'pink');top(P,28,'concrete');
 }

 /** The timber hotel: storey-high modules in a raised grid over a set-back glass ground floor, a brown timber top storey further back. */
 function hotel(){
  const B:Box={s0:63.6,s1:76.5,d0:-3.3,d1:75.3},{sw,se,ne,nw}=walls(B),Y0=5.2,H=3.2,TOP=18.4;
  type Kind='low'|'sill'|'full'|'side'|'mid'|'cross';const RUN:Kind[]=['low','sill','full','side'];
  const grid=(f:Front,xs:number[],kind:(c:number,r:number)=>Kind,skip:(c:number)=>boolean=()=>false)=>{
   const cuts:{h:Cut;k:Kind}[]=[];
   for(let c=0;c+1<xs.length;c++){const a=xs[c]+.36,z=xs[c+1]-.36,w=z-a;if(skip(c))continue;for(let r=0;r<4;r++){const y0=Y0+H*r+.36,y1=Y0+H*(r+1)-.3,k=kind(c,r);
    const [t0,t1]=k==='side'?[a,a+w*.62]:k==='mid'||k==='cross'?[a+w*.36,a+w*.64]:[a,z];cuts.push({h:hole(t0,t1,k==='sill'?y0+.85:y0,y1,.2),k});}}
   pierced(f,rect(0,f.len,Y0,TOP),cuts.map(q=>q.h),'ochre');
   for(const {h,k}of cuts)lights(f,h,{cols:k==='side'?[.5]:k==='mid'||k==='cross'?[]:[1/3,2/3],rows:k==='low'||k==='cross'?[h.y0+.8]:[],bar:.08});
   for(const [c,x]of xs.entries())solid(f,Math.max(-.12,x-.17),Math.min(f.len+.12,x+.17),Y0,TOP-.3,0,.12,'stone');
   for(let r=0;r<4;r++)solid(f,-.12,f.len+.12,Y0+H*r-(r?.14:.02),Y0+H*r+.18,0,.16,'stone');
   solid(f,-.3,f.len+.3,TOP-.34,TOP+.08,-.3,.34,'stone');
  };
  const EDGE:Kind[][]=[['sill','mid','side'],['low','cross','full'],['side','mid','sill'],['full','cross','low']];
  grid(sw,[0,4.3,8.4,sw.len],(c,r)=>EDGE[r][c]);grid(ne,[0,4.4,8.6,ne.len],(c,r)=>EDGE[(r+2)%4][c]);
  // the long sides: ten bays, the closed stair in brown timber, seven bays more
  const east=[...range(11).map(k=>k*4.2),45.6,...range(7).map(k=>45.6+(se.len-45.6)*(k+1)/7)];
  grid(se,east,(c,r)=>RUN[(c-r+8)%4],c=>c===10);for(let r=0;r<4;r++)se.box(42.2,45.4,Y0+H*r+.24,Y0+H*(r+1)-.2,0,.06,'gold');
  const west=range(19).map(k=>nw.len*k/18);grid(nw,west,(c,r)=>RUN[(c+r)%4]);
  // ground floor: glass set back under a chamfered timber soffit, two tapered concrete columns under the free end
  const G:Box={s0:66.2,s1:75.9,d0:3.2,d1:74.9},g=walls(G),h=4.55;
  for(const [f,doors]of[[g.sw,true],[g.se,false],[g.ne,false],[g.nw,false]] as const){const n=Math.round(f.len/3.3),p=f.len/n,cuts=range(n).map(k=>hole(p*k+.1,p*(k+1)-.1,DECK+.05,h-.15,.12));
   pierced(f,rect(0,f.len,f===g.se||f===g.ne?0:DECK-.1,h),cuts,'slate');cuts.forEach((q,k)=>lights(f,q,{cols:doors&&k===1?[.2,.5,.8]:[.5],rows:doors&&k===1?[3.9]:[],bar:.08}));}
  const S=(a:Box,ya:number,c:Box,yc:number)=>{const A=[[a.s0,a.d0],[a.s1,a.d0],[a.s1,a.d1],[a.s0,a.d1]],Z=[[c.s0,c.d0],[c.s1,c.d0],[c.s1,c.d1],[c.s0,c.d1]];for(let i=0;i<4;i++){const j=(i+1)%4;soffit([[A[i][0],A[i][1],ya],[A[j][0],A[j][1],ya],[Z[j][0],Z[j][1],yc],[Z[i][0],Z[i][1],yc]],'ochre');}};
  S(B,Y0,G,h);
  for(const s of[66.4,73.2]){const f=front(s-1,-1,s+1,-1);f.prism([[.68,DECK-.05],[1.32,DECK-.05],[1.55,5.15],[.45,5.15]],-.6,0,'green');}
  top(B,TOP,'concrete');
  // roof terrace, its lower pavilion and the brown top storey
  const T:Box={s0:65,s1:76.3,d0:36,d1:69.4},t=walls(T),R=22.3;
  plain(t.se,TOP,R,[hole(13,16.4,TOP+.5,R-.9)],'gold',{cols:[.5]});plain(t.nw,TOP,R,range(6).map(k=>hole(2+5.3*k,5+5.3*k,TOP+.4,R-.9)),'gold',{cols:[1/3,2/3]});
  for(const f of[t.sw,t.ne])plain(f,TOP,R,[hole(3.4,7.8,TOP+.4,R-.9)],'gold',{cols:[1/3,2/3]});
  for(const f of[t.sw,t.se,t.ne,t.nw])solid(f,-.2,f.len+.2,R-.5,R+.06,-.3,.3,'stone');top(T,R,'concrete');
  const Q:Box={s0:66.5,s1:74.6,d0:19.4,d1:36},q=walls(Q),W=20.9;
  for(const f of[q.sw,q.se,q.nw]){const n=Math.round(f.len/2.8),p=f.len/n;plain(f,TOP,W,range(n).map(k=>hole(p*k+.12,p*(k+1)-.12,TOP+.12,W-.35)),'bronze',{cols:[.5]});solid(f,-.3,f.len+.3,W-.3,W+.05,-.3,.4,'bronze');}top(Q,W,'concrete');
  for(const [f,a,c]of[[sw,.2,sw.len-.2],[se,.2,39.1],[nw,39.5,nw.len-.2]] as const)rail(f,a,c,TOP+.08,-.5,1.1,2.1);
  // BOB W on the roof edge, over the plaza end
  solid(sw,1,5.6,TOP+.08,TOP+.34,.1,.34,'slate');for(const [w,x,m]of[['BOB',2.4,2.6],['W',4.8,1.1]] as const)strokeLetters(sw,w,x,TOP+.76,.38,.86,'pink',m,.11);
 }

 /** The north strip: two light storeys in a concrete frame, dark clad storeys with long open balconies above. */
 function north(){
  const S1=32,LOW=7,MID=13.7,TOP=17,F:Box={s0:0,s1:S1,d0:63.2,d1:75.2},{sw,se,ne,nw}=walls(F);
  const n=4,p=ne.len/n;
  // street front below: white panels and two rows of windows between concrete posts
  {const cuts=range(n).flatMap(k=>[[1.45,3.7],[4.35,6.1]].map(([y0,y1])=>hole(p*k+.95,p*(k+1)-.95,y0,y1,.15)));plain(ne,0,LOW,cuts,'pink',{cols:[.25,.5,.75],rows:[],frame:'white'});
   for(let k=0;k<=n;k++){const t=Math.min(ne.len-.42,Math.max(.42,p*k));ne.slab([[t-.28,1.2],[t+.28,1.2],[t+.42,6.35],[t-.42,6.35]],0,.22,'green');}
   solid(ne,0,ne.len,6.35,LOW,-.1,.26,'green');ne.box(0,ne.len,0,1.2,0,.12,'greyBrick');}
  // street front above: recessed galleries, every other bay with a balcony that stands out
  const gallery=(y0:number,y1:number,f:Front)=>{const D=1.5,cuts=range(n).map(k=>hole(p*k+.2,p*(k+1)-.2,y0+.05,y1-.4,D));pierced(f,rect(0,f.len,y0,y1),cuts,'slate');
   cuts.forEach((h,k)=>{const t0=h.t-h.w/2,t1=h.t+h.w/2,w=hole(t0+.4,t1-.4,h.y0+.05,h.y1-.2,.08);pierced(f,rect(t0,t1,h.y0,h.y1),[w],'slate',-D);lights(f,w,{cols:[.25,.5,.75]},-D);
    if((k+Math.round(y0))%2){solid(f,t0+.2,t1-.2,y0-.12,y0+.08,0,1.35,'slate');rail(f,t0+.2,t1-.2,y0+.08,1.3,1.02,.6);for(const t of[t0+.25,t1-.25])solid(f,t-.03,t+.03,y0+1.05,y0+1.1,0,1.3,'slate');}else rail(f,t0,t1,h.y0,-.06,1.02,.6);});};
  gallery(LOW,10.35,ne);gallery(10.35,MID,ne);
  const U:Box={s0:0,s1:S1,d0:65.7,d1:73.6},u=walls(U);
  const plainUp=(f:Front)=>plain(f,MID,TOP,range(8).map(k=>hole(f.len*(k+.5)/8-1.3,f.len*(k+.5)/8+1.3,MID+.15,TOP-.55,.2)),'slate',{cols:[.5]});plainUp(u.ne);plainUp(u.sw);
  // blind ends: dark sheets with raised seams over light panels in the concrete frame
  for(const [f,w]of[[se,u.se],[nw,u.nw]] as const){const L=f.len;pierced(f,rect(0,L,0,LOW),[],'pink');solid(f,0,L,6.35,LOW,-.1,.1,'green');for(const t of[.35,L-.35])f.box(t-.35,t+.35,1.2,6.35,0,.1,'green');f.box(0,L,0,1.2,0,.08,'greyBrick');
   for(let t=2;t<L-1;t+=1.6)f.box(t-.02,t+.02,1.2,6.35,0,.04,'stone');
   pierced(f,rect(0,L,LOW,MID),[],'slate');for(const y of[LOW+.35,10.2,10.65,MID-.4])f.box(0,L,y-.05,y+.05,0,.06,'bronze');for(let t=.6;t<L;t+=1.2)f.box(t-.025,t+.025,LOW,MID,0,.05,'bronze');
   pierced(w,rect(0,w.len,MID,TOP),[],'slate');for(const y of[MID+.4,TOP-.4])w.box(0,w.len,y-.05,y+.05,0,.06,'bronze');for(let t=.5;t<w.len;t+=1.2)w.box(t-.025,t+.025,MID,TOP,0,.05,'bronze');}
  // court side
  plain(sw,0,LOW,range(8).map(k=>hole(4*k+.9,4*k+3.1,DECK+.3,LOW-1.6)),'pink',{cols:[.5],rows:[4.1]});plain(sw,LOW,MID,range(8).flatMap(k=>[hole(4*k+.7,4*k+3.3,LOW+.4,9.9),hole(4*k+.7,4*k+3.3,10.7,MID-.5)]),'slate',{cols:[.5]});
  for(const [f,y]of[[ne,MID],[sw,MID],[u.ne,TOP],[u.sw,TOP],[u.se,TOP],[u.nw,TOP]] as const)solid(f,-.04,f.len+.04,y-.12,y+.05,-.2,.1,'frame');
  top(F,MID,'concrete');top(U,TOP,'concrete');for(const f of[ne,sw])rail(f,.1,f.len-.1,MID+.05,-.05,.95,2);
 }

 /** The corten hall: six saw teeth, each climbing to the west and dropping straight down. */
 function hall(){
  const B:Box={s0:34.9,s1:59.7,d0:52,d1:75.3},{sw,se,ne,nw}=walls(B),L=ne.len,LOW=7.4,HIGH=9.35,n=6,p=L/n,GIRT=6.55;
  const teeth=(up:boolean):P2[]=>range(n).flatMap(k=>up?[[p*k,LOW],[p*(k+1),HIGH]]:[[p*k,HIGH],[p*(k+1),LOW]]) as P2[];
  const seams=(f:Front,y0:number,topAt:(t:number)=>number,cuts:Cut[])=>{for(let t=.69;t<f.len-.1;t+=.69){const h=cuts.find(q=>Math.abs(q.t-t)<q.w/2+.04);if(h){if(h.y0>y0+.1)f.box(t-.02,t+.02,y0,h.y0,0,.04,'bronze');f.box(t-.02,t+.02,h.y1,topAt(t)-.02,0,.04,'bronze');}else f.box(t-.02,t+.02,y0,topAt(t)-.02,0,.04,'bronze');}
   for(const y of[3.75,GIRT]){let t=0;for(const h of [...cuts.filter(q=>q.y0<y&&q.y1>y),hole(f.len,f.len+1,0,1)]){if(h.t-h.w/2>t+.02)f.box(t,h.t-h.w/2,y-.03,y+.03,0,.045,'bronze');t=h.t+h.w/2;}}};
  const grid=(f:Front,cuts:Cut[])=>{for(const h of cuts)lights(f,h,{cols:[.25,.5,.75],rows:range(3).map(k=>h.y0+(h.y1-h.y0)*(k+1)/4),bar:.09});};
  {const cuts=[[.75,3.3],[4.85,7.4],[17,19.65]].map(([a,c])=>hole(a,c,1.05,6.45)),t=teeth(true);pierced(ne,[[0,0],[L,0],...[...t].reverse()],cuts,'copper');grid(ne,cuts);seams(ne,1,x=>LOW+(HIGH-LOW)*((x%p)/p),cuts);ne.box(0,L,0,.98,0,.09,'greyBrick');}
  {const cuts=range(n).map(k=>hole(p*k+.7,p*k+3.3,DECK+.08,6.45)),t=teeth(false);pierced(sw,[[0,0],[L,0],...[...t].reverse()],cuts,'copper');grid(sw,cuts);seams(sw,DECK,x=>HIGH-(HIGH-LOW)*((x%p)/p),cuts);}
  for(const [f,h]of[[se,LOW],[nw,HIGH]] as const){pierced(f,rect(0,f.len,0,h),[],'copper');seams(f,DECK,()=>h,[]);}
  for(let k=0;k<n;k++){const s0=B.s0+p*k,s1=s0+p,P=(s:number,d:number,y:number):[number,number,number]=>{const q=at(s,d);return [q[0],y,q[1]];};roof(b,[P(s0,B.d0,HIGH),P(s1,B.d0,LOW),P(s1,B.d1,LOW),P(s0,B.d1,HIGH)],'copper');
   if(k){const f=front(s0,B.d1,s0,B.d0);f.patch(0,f.len,LOW,HIGH,0,'copper');}}
 }

 /** The raised plaza: stone paving, wide steps down to the Papaverweg and two flights to the street behind. */
 function plaza(){
  const P=(s:number,d:number,y:number):[number,number,number]=>{const q=at(s,d);return [q[0],y,q[1]];},c:C='greyBrick',END=[72,76.4];
  // the drive to the garage stays at street height
  for(const [s0,s1,d0,d1]of[[7.6,76.4,0,12.65],[0,76.4,12.65,52],[0,34.9,52,63.2],[59.7,76.4,52,72.9],[32,34.9,63.2,72.9],[63.4,76.4,72.9,75.3]])roof(b,[P(s0,d0,DECK),P(s1,d0,DECK),P(s1,d1,DECK),P(s0,d1,DECK)],c);
  roof(b,[P(0,0,.38),P(7.6,0,.38),P(7.6,3.7,.38),P(0,3.7,.38)],c);
  const wall=(s0:number,d0:number,s1:number,d1:number,y0:number,y1:number)=>{const f=front(s0,d0,s1,d1);f.patch(0,f.len,y0,y1,0,c);};
  wall(0,0,7.6,0,0,.38);wall(0,3.7,0,0,0,.38);wall(7.6,3.7,7.6,0,.38,DECK);wall(0,63.2,0,12.65,0,DECK);wall(76.4,0,76.4,75.3,0,DECK);wall(END[0],0,END[1],0,0,DECK);wall(76.4,75.3,63.4,75.3,0,DECK);wall(63.4,75.3,63.4,72.9,0,DECK);wall(7.6,0,12,0,0,DECK);
  /** Steps from the deck's edge down to the street, `n` risers outward along the front's normal. */
  const flight=(f:Front,t0:number,t1:number,n:number,tread:number)=>{for(let k=0;k<n;k++)solid(f,t0,t1,0,DECK*(n-k)/(n+1),tread*k,tread*(k+1),c);};
  {const f=front(12,0,END[0],0);f.patch(0,f.len,0,DECK,0,c);flight(f,0,f.len,6,.42);}
  // seat-high walls along the terrace
  {const f=front(12,1.2,35,1.2);solid(f,0,23,DECK,DECK+.42,-.5,0,'stone');}
  {const f=front(72,-3.2,76.4,-3.2);solid(f,0,4.4,0,2.6,-3.1,0,'pink');}
  for(const [a,z]of[[63.4,59.8],[34.8,32.1]]){const f=front(a,72.9,z,72.9);f.patch(0,f.len,0,DECK,0,c);flight(f,0,f.len,7,.32);for(const t of[.15,f.len-.15]){solid(f,t-.03,t+.03,DECK,DECK+.95,-.04,.02,'stone');solid(f,t-.03,t+.03,0,.95,2.2,2.26,'stone');f.tris([[t+.03,DECK+.9,0],[t+.03,.88,2.24],[t+.03,.96,2.24],[t+.03,DECK+.9,0],[t+.03,.96,2.24],[t+.03,DECK+.98,0]],'stone');f.tris([[t-.03,.88,2.24],[t-.03,DECK+.9,0],[t-.03,.96,2.24],[t-.03,.96,2.24],[t-.03,DECK+.9,0],[t-.03,DECK+.98,0]],'stone');}}
 }
}
