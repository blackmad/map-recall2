import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import survey from './centraal-complex-footprints.json';
import {thickenSheet, trianglePositions} from './thicken-sheet';
type Point = [number, number];
type Colour = Parameters<BuildingTools['add']>[1];

/** Clip panels to the actual roof perimeter, including its angled end edges. */
export function clipRoofPanel(ring:number[][],x0:number,z0:number,x1:number,z1:number):Point[] {
 let points = ring.slice(0,-1).map(p=>[p[0],p[1]] as Point);
 for(const [axis,bound,sign] of [[0,x0,1],[0,x1,-1],[1,z0,1],[1,z1,-1]]){
  const next:Point[]=[];
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length],insideA=(a[axis]-bound)*sign>=-1e-8,insideB=(b[axis]-bound)*sign>=-1e-8;
   if(insideA)next.push(a);
   if(insideA!==insideB){const t=(bound-a[axis])/(b[axis]-a[axis]);next.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
  }
  points=next;
 }
 return points;
}

/**
 * AMSTERDAM on the IJ canopy (the glass roof over the bus station), measured on the rectified PDOK 2023 orthophoto
 * (2023_orthoHR, open data; artifacts/centraal-lane/ortho.ts). The word is laid out to be read from the IJ: tops of
 * the letters face the station, so from above, with north up, it reads M-A-D-R-E-T-S-M-A west to east, upside down.
 * Glyph boxes are along the canopy (model x, west to east). Rows are across it: the letters run from 2.5 to 22 m south
 * of the canopy's north edge on the photo. The photo is not true-ortho (the 22 m roof leans 3.7 m north and reads 6%
 * wider), so the band is scaled onto the 3DBAG outline: z -164.9 (letter feet) to -146.5 (letter tops).
 */
export const AMSTERDAM_GLYPHS:[string,number,number][]=[
 ['M',-127.5,-101],['A',-94,-71],['D',-66.7,-45.7],['R',-35.7,-16.7],['E',-9.7,7.6],['T',12.6,32.6],['S',36.6,58.6],['M',64.9,92.9],['A',98.9,123.9],
];
export const AMSTERDAM_BAND:[number,number]=[-164.9,-146.5];
const letters:Record<string,string[]>={
 A:['01110','10001','10001','11111','10001','10001','10001'],
 M:['10001','11011','10101','10101','10001','10001','10001'],
 S:['01111','10000','10000','01110','00001','00001','11110'],
 T:['11111','00100','00100','00100','00100','00100','00100'],
 E:['11111','10000','10000','11110','10000','10000','11111'],
 R:['11110','10001','10001','11110','10100','10010','10001'],
 D:['11110','10001','10001','10001','10001','10001','11110'],
};

/**
 * The IJ canopy's cross-section (feedback bbbeaceb, 2026-10-29), measured, not the symmetric half ellipse it used to be (an
 * opaque tube whose north side fell vertically from 22 m to 9.2 m at the OSM outline, with nothing on the quay).
 * AHN4 DSM 0.5 m (PDOK WCS, CC0), sampled across the canopy at x -120, -60, -5, 60, 120 and 170 in this frame: the south eave
 * sits at 10.3 m over the bus deck (z -118.8), the vault rises fast to a 22 m crest at z -149, and the north side sweeps down
 * through 18 m at z -162 and 12.5-13.9 m at z -170/-172, past the OSM outline (z -164.4 to -167.3). The steel arch ribs carry on
 * below the glass edge and land on the De Ruijterkade quay: their feet are at z -178.1 on the 2023 orthophoto (rotated to this
 * frame; artifacts in the #99 lane scratchpad), 29 of them at x = 0.9 + 12.56 k, k = -14..14 (peaks along the quay, spread
 * under 0.4 m). Panoramas recording_2025-06-17_09-10-34_02640 and _02605 (CC BY 4.0) show the ribs as plain grey blades that
 * rise steeply from a shoe on the quay and curve over under the glass.
 */
/**
 * footSink: each rib's shoe runs this far under the model's base (metres). The De Ruijterkade quay the shoes stand on lies
 * 0.37-0.47 m under the base the model is placed at (the game's ground at the east-end shoes, lane ij-viaduct-notes-20261218),
 * so the shoes hovered: David's 15de4de9 (52.38069, 4.89917) saw the IJ under them and asked if the ribs float. The
 * panorama (recording_2025-06-17_09-10-34_02692) shows each blade on a shoe sitting on the paving.
 */
export const IJ_CANOPY={crestZ:-149.1,crest:22,southEave:10.3,southSpan:30.3,glassEdgeZ:-171,footZ:-178.1,ribX0:.9,ribPitch:12.56,ribCount:29,ribBelowGlass:.6,footSink:1.2};
/**
 * Rib centre line north of the crest. Under the glass, 21.4 m x (1 - 0.613 u^1.5), u from 0 at the crest to 1 at the foot (fits the
 * AHN samples within 0.4 m); past the glass edge it drops to its shoe as sqrt(1 - s)(1 + 0.2 s), vertical at the quay and matching
 * the glass slope at the edge.
 */
export function ijRibNorth(z:number){
 const c=IJ_CANOPY,top=c.crest-c.ribBelowGlass,span=c.crestZ-c.footZ,u=Math.min(1,Math.max(0,(c.crestZ-z)/span)),ue=(c.crestZ-c.glassEdgeZ)/span;
 const under=(v:number)=>top*(1-.613*Math.pow(v,1.5));
 if(u<=ue)return under(u);
 const s=(u-ue)/(1-ue);return under(ue)*Math.sqrt(Math.max(0,1-s))*(1+.2*s);
}
/** Glass vault height: rib + 0.6 m on the north side; on the south a 0.6-exponent quarter ellipse down to the 10.3 m eave. */
export function ijCanopyHeight(z:number){const c=IJ_CANOPY;if(z<=c.crestZ)return ijRibNorth(z)+c.ribBelowGlass;const v=Math.min(1,(z-c.crestZ)/c.southSpan);return c.southEave+(c.crest-c.southEave)*Math.pow(Math.max(0,1-v*v),.6);}
export const ijRibXs=()=>Array.from({length:IJ_CANOPY.ribCount},(_,i)=>IJ_CANOPY.ribX0+IJ_CANOPY.ribPitch*(i-(IJ_CANOPY.ribCount-1)/2));
/** A rectangular blade swept along a centre line in the plane x = const: width across x, depth in the line's normal. */
export function sweptRib(x:number,line:[number,number][],width:number,depth:number){
 const pos:number[]=[],quad=(a:number[],b:number[],c:number[],d:number[])=>pos.push(...a,...b,...c,...a,...c,...d);
 const frames=line.map(([z,y],i)=>{const [za,ya]=line[Math.max(0,i-1)],[zb,yb]=line[Math.min(line.length-1,i+1)];const tz=zb-za,ty=yb-ya,L=Math.hypot(tz,ty)||1;const nz=-ty/L,ny=tz/L;
  return [[x-width/2,y+ny*depth/2,z+nz*depth/2],[x+width/2,y+ny*depth/2,z+nz*depth/2],[x+width/2,y-ny*depth/2,z-nz*depth/2],[x-width/2,y-ny*depth/2,z-nz*depth/2]];});
 for(let i=0;i+1<frames.length;i++){const a=frames[i],b=frames[i+1];for(let k=0;k<4;k++)quad(a[k],b[k],b[(k+1)%4],a[(k+1)%4]);}
 for(const [f,flip] of [[frames[0],true],[frames[frames.length-1],false]] as const){if(flip)quad(f[3],f[2],f[1],f[0]);else quad(f[0],f[1],f[2],f[3]);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g;
}

/** Four original roof structures behind the existing Cuypers facade. */
export function buildCentraalComplex(b:BuildingTools){
 const {add,box}=b;
 for(const surveyed of survey.parts){
  // The IJ canopy's glass runs 4-7 m past the OSM outline's north edge (AHN, IJ_CANOPY): its roof outline moves to the measured
  // glass edge. The raised bus deck below keeps the surveyed outline.
  const roofPolygons=surveyed.glass?surveyed.localPolygons.map(poly=>poly.map(ring=>ring.map(([x,z])=>[x,z<-160?IJ_CANOPY.glassEdgeZ:z]))):surveyed.localPolygons;
  const part={...surveyed,localPolygons:roofPolygons,bounds:surveyed.glass?[surveyed.bounds[0],IJ_CANOPY.glassEdgeZ,surveyed.bounds[2],surveyed.bounds[3]]:surveyed.bounds};
  const [x0,z0,x1,z1]=part.bounds,span=z1-z0,columns=part.glass?60:10;
  // Rows north of the letter band: three for the curved IJ canopy edge (it falls 13.5 -> 16.7 m there), one elsewhere.
  const pre=part.glass?3:1;
  // Row boundaries across the roof. The glass canopy puts seven rows exactly on the measured letter band.
  const uniform=(a:number,b:number,n:number)=>Array.from({length:n},(_,i)=>a+(b-a)*i/n);
  const zs=part.glass
   ?[...uniform(z0,AMSTERDAM_BAND[0],pre),...uniform(AMSTERDAM_BAND[0],AMSTERDAM_BAND[1],7),...uniform(AMSTERDAM_BAND[1],z1,9),z1]
   :[...uniform(z0,z1,12),z1];
  const segments=zs.length-1;
  // A faceted half ellipse; published Zuidkap height is preserved exactly.
  const height=(z:number)=>part.glass?ijCanopyHeight(z):part.eaves+(part.top-part.eaves)*Math.sqrt(Math.max(0,1-((z-(z0+z1)/2)/(span/2))**2));
  const heightLinear=(z:number)=>{
   let i=0;while(i<segments-1&&z>zs[i+1])i++;const a=zs[i],c=zs[i+1];
   return height(a)+(height(c)-height(a))*(z-a)/(c-a);
  };
  function panel(xa:number,za:number,xb:number,zb:number,c:Colour,lift=0,sink?:number[],emit=true){
   for(const poly of part.localPolygons){
    const ring=clipRoofPanel(poly[0],xa,za,xb,zb);if(ring.length<3)continue;
    const area=Math.abs(ring.reduce((v,p,i)=>v+p[0]*ring[(i+1)%ring.length][1]-ring[(i+1)%ring.length][0]*p[1],0))/2;
    if(area<.00001)continue;
    const g=new T.ShapeGeometry(new T.Shape(ring.map(p=>new T.Vector2(...p))));
    const p=g.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getY(i);p.setXYZ(i,x,heightLinear(z)+lift,z);}
    g.computeVertexNormals();if(emit)add(g,c);if(sink)sink.push(...trianglePositions(g));
   }
  }
  // The sheds are closed slabs, not single-sided sheets: an underside and skirts close every edge (the audit read 800 m of open roof perimeter).
  // Skirts follow a coarse copy of the sheet (one panel per segment): the same outline without a vertex at every arch, so the eaves are
  // not cut into 20 cm skirt pieces (the fine sheet's eave edges lie on these skirts, within the shell audit's 3 cm).
  function slab(sink:number[],d:number,c:Colour){if(!sink.length)return;const bottom:number[]=[],top:number[]=[];for(let j=0;j<segments;j++){panel(x0,zs[j],x1,zs[j+1],c,-d,bottom,false);panel(x0,zs[j],x1,zs[j+1],c,0,top,false);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(thickenSheet(top,d,{vertical:true,bottom}),3));g.computeVertexNormals();add(g,c);}
  const roofSink:number[]=[];
  // The steel arches are a material split of the roof sheet: 20 cm 'frame' bands between the panels, in the sheet's own plane.
  // They used to be separate strips floating 2.2 cm over the cells (and 1.6 cm purlins across them), which z-fought from
  // the air (lane zfight-audit 2026-10-13: 1,166 m2 of overlap under 3 cm). The purlin strips are gone; the glazed
  // bands at rows 7-8 already mark the ridge.
  // On the IJ canopy the bands sit over its arch ribs (ijRibXs), so the rib rhythm reads from above as it does on the orthophoto.
  const frameX=part.glass?ijRibXs():Array.from({length:part.frames},(_,i)=>x0+.3+(x1-x0-.6)*i/(part.frames-1));
  const glyphCuts=part.glass?AMSTERDAM_GLYPHS.flatMap(([,a,b])=>Array.from({length:6},(_,k)=>a+(b-a)*k/5)):[];
  const cuts=[x0,x1,...(part.glass?glyphCuts:Array.from({length:columns-1},(_,i)=>x0+(x1-x0)*(i+1)/columns)),...frameX.flatMap(x=>[x-.1,x+.1])].filter(x=>x>=x0&&x<=x1).sort((a,b)=>a-b);
  const strips=cuts.slice(1).map((xb,k)=>({xa:cuts[k],xb})).filter(s=>s.xb-s.xa>=1e-4).map(s=>{
   const mid=(s.xa+s.xb)/2;return {...s,arch:frameX.some(x=>Math.abs(mid-x)<.1),i:Math.min(columns-1,Math.floor((mid-x0)/(x1-x0)*columns))};
  });
  // Wait: keep Zuidkap/Middenkap/Noordkap glazed band in the middle of the 12 segments (j===5||j===6).
  for(let j=0;j<segments;j++){
   const colour=(s:typeof strips[number]):Colour=>{
    if(s.arch)return 'frame';
    // Letter colors belong to existing glass panels, not pasted text geometry.
    if(part.glass){
     // Rotated 180 degrees: the glyph's top row is the southernmost band row and its left column the eastern one.
     const mid=(s.xa+s.xb)/2,g=AMSTERDAM_GLYPHS.find(([,a,b])=>mid>a&&mid<b),row=6+pre-j;
     if(!g||row<0||row>6)return 'canopyGlass';
     const col=4-Math.min(4,Math.floor((mid-g[1])/(g[2]-g[1])*5));
     return letters[g[0]][row][col]==='1'?'pink':'canopyGlass';
    }
    return j===5||j===6?'glass':'bronze';
   };
   // Neighbouring strips of one colour in one segment are coplanar: one panel (keeps the GLB under its 500 kB budget).
   for(let k=0;k<strips.length;){
    const c=colour(strips[k]);let e=k;while(e+1<strips.length&&colour(strips[e+1])===c)e++;
    panel(strips[k].xa,zs[j],strips[e].xb,zs[j+1],c,0,roofSink);k=e+1;
   }
  }
  slab(roofSink,.14,part.glass?'canopyGlass':'bronze');
  // Open supports. No filled ground-level station or bike-path slab.
  // The Zuidkap's station-side posts stand 0.8 m off its edge: clear of the Cuypers rear wall (z -15.8) they used to pierce.
  // The IJ canopy's north side stands on its arch ribs, not on posts.
  for(let i=0;i<8;i++)for(const z of part.glass?[z1-.4]:[z0+.4,z1-(part.name==='Zuidkap'?.8:.4)]){
   const x=x0+4+(x1-x0-8)*i/7;
   if(clipRoofPanel(part.localPolygons[0][0],x-.3,z-.3,x+.3,z+.3).length<3)continue;
   const base=part.glass?6.5:0;box(x,base,z,.32,Math.max(.2,heightLinear(z)-base),.32,'frame');
  }
  if(!part.glass){
   // Glazed barrel-vault gable ends (seen from De Ruijterkade in panoramas TMX7316010203-002532_pano_0000_000719,
   // b_20241211_1256_Track11_Sphere_00021, recording_2024-12-23_09-14-39_16023). Recessed glass sheet with steel
   // arch rim, vertical mullions, horizontal transoms and eaves tie beam.
   buildVaultGableEnds(b,part.localPolygons[0][0],z0,z1,part.eaves,heightLinear,part.name);
  }
  if(part.glass){
   // Raised bus deck, shaped to the current IJ canopy outline. Clear below at the west ramp and central passage ray.
   for(const poly of surveyed.localPolygons){const s=new T.Shape(poly[0].map(p=>new T.Vector2(p[0],p[1])));const g=new T.ExtrudeGeometry(s,{depth:.55,bevelEnabled:false});g.rotateX(Math.PI/2);g.translate(0,6.7,0);add(g,'concrete');}
   // Bus-deck edge parapet walls, guardrail, piers, IJ-hal north facade, south concourse wall, and hanging control tube.
   buildIjHalAndBusDeck(b,surveyed.localPolygons[0][0],x0,x1,z1,surveyed.bounds[1],heightLinear);
   // The arch ribs (IJ_CANOPY): one grey blade per measured position, 0.6 m under the faceted glass from the south eave to the glass
   // edge, then on the measured curve down to its shoe on the quay. Sampled more sparsely so the whole complex stays under 18k tris.
   const c=IJ_CANOPY,line:[number,number][]=[];
   for(let i=0;i<=4;i++){const t=i/4*Math.PI/2,z=c.footZ+(c.glassEdgeZ-c.footZ)*(1-Math.cos(t));line.push([z,ijRibNorth(z)]);}
   // Under the glass the offset is along the facets' normal, not straight down: near the steep south eave a vertical 0.6 m left
   // the blade's top 3 cm under the slab (zfight-tight, 2026-10-29).
   const glassLine=zs.map(z=>[z,heightLinear(z)] as [number,number]);
   for(let i=1;i<glassLine.length;i++){
    if(i>1&&i<glassLine.length-1&&i%2===1)continue;
    const [za,ya]=glassLine[i-1],[zb,yb]=glassLine[i],[zc,yc]=glassLine[Math.min(glassLine.length-1,i+1)];
    const n1=[ya-yb,zb-za],n2=[yb-yc,zc-zb],L1=Math.hypot(...n1)||1,L2=Math.hypot(...n2)||1;
    const nz=(n1[0]/L1+(i+1<glassLine.length?n2[0]/L2:n1[0]/L1)),ny=(n1[1]/L1+(i+1<glassLine.length?n2[1]/L2:n1[1]/L1)),L=Math.hypot(nz,ny);
    // Mitred offset: at a facet joint the bisector is stretched so both facets keep the full clearance.
    const cos=Math.max(.5,(nz*n1[0]/L1+ny*n1[1]/L1)/L),k=c.ribBelowGlass/cos;
    line.push([zb-nz/L*k,yb-ny/L*k]);
   }
   for(const x of ijRibXs()){add(sweptRib(x,line,.45,.6),'frame');box(x,0,c.footZ+.35,.9,.35,1.6,'frame');box(x,-c.footSink,c.footZ+.35,.9,c.footSink,1.6,'concrete');}
  }
 }
}

/** Sample x on the vault end edges (west = -1, east = +1) for a given z. */
function edgeX(ring:number[][],z:number,side:'min'|'max'){
 const xs:number[]=[];
 for(let i=0;i<ring.length-1;i++){
  const [xa,za]=ring[i],[xb,zb]=ring[i+1];
  if((za<=z&&zb>=z)||(zb<=z&&za>=z)){
   if(Math.abs(zb-za)<1e-6)xs.push(xa,xb);
   else xs.push(xa+(xb-xa)*(z-za)/(zb-za));
  }
 }
 if(!xs.length)return undefined;
 return side==='min'?Math.min(...xs):Math.max(...xs);
}

/**
 * Semi-circular glazed curtain-wall gable ends for Zuidkap, Middenkap and Noordkap.
 * The real west and east ends (panoramas TMX7316010203-002532_pano_0000_000719, b_20241211_1256_Track11_Sphere_00021)
 * have a heavy dark steel arch frame, recessed glass glazing and a crisp vertical mullion grid with horizontal transoms.
 */
function buildVaultGableEnds(b:BuildingTools,ring:number[][],z0:number,z1:number,eaves:number,heightAt:(z:number)=>number,name:string){
 const {add,box}=b;
 const sides:Array<'min'|'max'>=name==='Zuidkap'?['max']:['min','max'];
 // Sample a clean semi-circular arch profile across the vault span.
 const n=12,zs=Array.from({length:n+1},(_,i)=>z0+(z1-z0)*i/n);
 for(const side of sides){
  const sign=side==='min'?1:-1;
  // Build recessed glass curtain sheet in the y-z plane at the end edge, inset 0.35 m behind the rim.
  const pts=zs.map(z=>new T.Vector2(z,heightAt(z)));
  const glassShape=new T.Shape();
  glassShape.moveTo(z0,eaves);
  for(const p of pts)glassShape.lineTo(p.x,p.y-0.18);
  glassShape.lineTo(z1,eaves);
  glassShape.closePath();
  const xMid=(edgeX(ring,(z0+z1)/2,side)??0)+sign*0.35;
  const gGlass=new T.ShapeGeometry(glassShape);
  // ShapeGeometry sits in (x=z, y=y, z=0); rotate into (x=xMid, y=y, z=z).
  gGlass.rotateY(-Math.PI/2);
  gGlass.translate(xMid,0,0);
  add(gGlass,'glass');
  // Lower eaves tie beam spanning the full vault opening.
  const zMid=(z0+z1)/2,span=z1-z0;
  box(xMid,eaves-0.25,zMid,0.55,0.45,span+0.2,'frame');
  // Heavy outer steel arch rim segments following the vault curve (0.12 m proud of glass, inside glass silhouette).
  for(let i=0;i<n;i++){
   const za=zs[i],zb=zs[i+1],ya=heightAt(za),yb=heightAt(zb);
   const dz=zb-za,dy=yb-ya,len=Math.hypot(dz,dy);
   const ang=Math.atan2(dy,dz);
   const gRim=new T.BoxGeometry(0.42,0.22,len+0.04);
   gRim.rotateX(-ang);
   gRim.translate(xMid-sign*0.12,(ya+yb)/2-0.36,(za+zb)/2);
   add(gRim,'frame');
  }
  // Vertical steel mullions every ~3.5-4 m across the vault opening (recessed reveal: proud 0.14 m off glass).
  const mullionStep=span>30?4.0:3.2;
  for(let z=z0+mullionStep;z<z1-1.5;z+=mullionStep){
   const top=Math.min(heightAt(z-0.15),heightAt(z),heightAt(z+0.15))-0.38;
   if(top<=eaves+0.5)continue;
   box(xMid-sign*0.14,eaves,z,0.28,top-eaves,0.22,'frame');
  }
  // Horizontal transom bars spanning the curtain wall inside the arch.
  const maxH=Math.max(...pts.map(p=>p.y));
  for(let y=eaves+3.0;y<maxH-1.5;y+=3.2){
   let zMin=Infinity,zMax=-Infinity;
   for(let i=0;i<n;i++){
    const za=zs[i],zb=zs[i+1],ya=heightAt(za),yb=heightAt(zb);
    if(ya>=y&&yb>=y){zMin=Math.min(zMin,za,zb);zMax=Math.max(zMax,za,zb);}
    else if((ya<y&&yb>y)||(ya>y&&yb<y)){const zc=za+(zb-za)*(y-ya)/(yb-ya);zMin=Math.min(zMin,zc);zMax=Math.max(zMax,zc);}
   }
   if(zMax-zMin>2.0)box(xMid-sign*0.14,y-0.11,(zMin+zMax)/2,0.26,0.22,zMax-zMin,'frame');
  }
 }
}

/**
 * IJ-hal north facade, raised bus-deck concrete parapet, steel guardrail, tapered concrete piers,
 * south-side station concourse facade, and hanging cylindrical control tube ("buis").
 * Evidence (Gemeente Amsterdam panoramas, CC BY 4.0):
 *  - b_20241211_1256_Track08_Sphere_00172 (2024-12-11): HEMA / Amsterdam Centraal fascia + glass curtain wall
 *  - b_20241211_1256_Track08_Sphere_00201 (2024-12-11): Wagamama / Doner Company ground-floor bays under concrete slab
 *  - TMX7316010203-001668_pano_0000_000744 (2020-04-22): open central IJ-hal entrance portal + round chrome columns
 *  - TMX7316010203-001178_pano_0000_000634 (2019-05-13): curved deck parapet, south concourse glass, hanging tube
 *  - TMX7316010203-001178_pano_0000_000700 (2019-05-13): concrete piers + glazed concourse + white upper ribbon
 *  - TMX7316010203-000172_pano_0000_000808 (2016-11-01): full north elevation seen from the IJ ferry pier
 */
function buildIjHalAndBusDeck(
 b:BuildingTools,
 _ring:number[][],
 x0:number,
 x1:number,
 zSouth:number,
 zNorthSurvey:number,
 heightAt:(z:number)=>number,
){
 const {add,box}=b;
 const deckW=x1-x0,xMid=(x0+x1)/2;
 // 1. Concrete bus-deck edge fascia & parapet along the north (IJ) and south edges + east cap.
 // Runs along the slightly slanted north edge of the surveyed polygon (-164.4 at x=-183 to -167.3 at x=+179).
 const northZ=(x:number)=>zNorthSurvey+2.9*(1-(x-x0)/deckW);
 const paraSegs=12;
 for(let i=0;i<paraSegs;i++){
  const xa=x0+deckW*i/paraSegs,xb=x0+deckW*(i+1)/paraSegs,xm=(xa+xb)/2;
  const za=northZ(xa),zb=northZ(xb),zm=(za+zb)/2;
  const segLen=Math.hypot(xb-xa,zb-za),ang=-Math.atan2(zb-za,xb-xa);
  // Heavy concrete edge slab + parapet (y = 5.95..7.55)
  box(xm,5.95,zm,segLen+0.08,1.6,0.55,'concrete',ang);
  // Dark steel handrail above the parapet (y = 8.15)
  box(xm,8.12,zm,segLen+0.08,0.12,0.14,'frame',ang);
 }
 // South bus-deck edge parapet (zSouth = -118.8)
 box(xMid,5.95,zSouth,deckW,1.45,0.45,'concrete');
 // Concrete east end cap on the bus deck
 box(x1-0.25,5.95,(northZ(x1)+zSouth)/2,0.5,1.6,Math.abs(zSouth-northZ(x1)),'concrete');

 // 2. Concrete piers supporting the raised bus deck (paired north/south rows, keeping the central ray clear).
 const pierXs=[-168,-132,-96,-60,-24,24,60,96,132,168];
 for(const px of pierXs){
  const zn=northZ(px)+4.5;
  box(px,0,zn,0.95,6.15,0.95,'concrete');
  box(px,0,zSouth-3.8,1.15,6.15,1.15,'concrete');
 }

 // 3. IJ-hal ground-floor north facade (x = -110..+110 along De Ruijterkade, recessed beneath the concrete overhang).
 // Leaves the west bus/bike tunnel approach (x = -183..-110) and the midpoint ray (x = -1.6, z = -144.9) completely open.
 const halX0=-110,halX1=110;
 const zGlassAt=(x:number)=>northZ(x)+1.85;
 const zBackAt=(x:number)=>northZ(x)+3.05;
 const portalHalf=15; // central open entrance portal x = -15..+15
 // Continuous plinth curb + silver aluminum fascia band + recessed backing walls (with portal opening)
 const wings:[number,number][]=[[halX0,-portalHalf],[portalHalf,halX1]];
 for(const [wa,wb] of wings){
  const wm=(wa+wb)/2,za=zGlassAt(wa),zb=zGlassAt(wb),zG=(za+zb)/2;
  const ww=Math.hypot(wb-wa,zb-za),ang=-Math.atan2(zb-za,wb-wa);
  const nx=Math.sin(ang),nz=Math.cos(ang); // outward unit normal (pointing slightly south for +z)
  // Concrete plinth curb (y = 0..0.32)
  box(wm-nx*0.08,0,zG-nz*0.08,ww,0.32,0.4,'concrete',ang);
  // Recessed dark interior wall 1.2 m behind glass so there is no see-through void
  box(wm+nx*1.2,0.32,zG+nz*1.2,ww,5.65,0.3,'dark',ang);
  // Continuous recessed glass curtain wall (0.20 m behind mullion front face)
  box(wm+nx*0.12,0.32,zG+nz*0.12,ww,4.6,0.12,'glass',ang);
  // Mid-height dark steel transom bar at y = 3.05
  box(wm-nx*0.06,3.02,zG-nz*0.06,ww,0.16,0.32,'frame',ang);
  // Vertical dark steel mullions every ~6.5 m (with reveal depth), inset inside the wing edge so none pokes past the glass.
  const bays=Math.max(2,Math.round(ww/6.5));
  for(let k=0;k<=bays;k++){
   const t=k/bays,mx=wa+(wb-wa)*t,mz=za+(zb-za)*t;
   const inset=k===0?0.18:k===bays?-0.18:0;
   box(mx+inset-nx*0.06,0.32,mz-nz*0.06,0.22,4.6,0.36,'frame',ang);
  }
 }
 // Continuous smooth light-grey aluminum fascia band directly under the concrete deck (y = 4.92..5.95)
 {
  const za=zGlassAt(halX0),zb=zGlassAt(halX1),zm=(za+zb)/2;
  const fLen=Math.hypot(halX1-halX0,zb-za),fAng=-Math.atan2(zb-za,halX1-halX0);
  const nz=Math.cos(fAng);
  box(0,4.92,zm-nz*0.12,fLen,1.03,0.48,'frame',fAng);
  // Bright white/silver sign band over the main entrance ("Amsterdam Centraal")
  box(0,5.2,zm-nz*0.40,32,0.48,0.08,'white',fAng);
  // Central entrance portal recessed dark backing & flanking chrome/light-grey columns
  box(0,0,zBackAt(0)+0.8,portalHalf*2+2,4.92,0.35,'dark',fAng);
  for(const cx of [-11,-4,4,11]){
   const col=new T.CylinderGeometry(0.32,0.32,4.92,8);
   col.translate(cx,2.46,zGlassAt(cx)+0.15);
   add(col,'white');
  }
  // Portal ceiling soffit
  box(0,4.72,zGlassAt(0)+0.95,portalHalf*2,0.22,2.2,'frame',fAng);
 }

 // 4. Upper station / south concourse facade along the bus deck (y = 6.5..10.3 at zSouth + 0.5).
 // Seen clearly from the IJ side in panoramas TMX7316010203-001178_pano_0000_000634 and _000700.
 const conW=332,zCon=zSouth+0.6;
 box(xMid,6.5,zCon-0.18,conW,2.55,0.16,'glass');
 box(xMid,6.5,zCon+0.12,conW,2.55,0.22,'dark');
 box(xMid,9.05,zCon-0.1,conW,1.25,0.36,'white');
 // Vertical mullions along the glazed upper concourse (every ~12 m)
 for(let mx=-160;mx<=160;mx+=12){
  box(mx,6.5,zCon-0.28,0.26,2.55,0.32,'frame');
 }

 // 5. Iconic hanging cylindrical passenger/control tube ("buis") inside the IJ canopy vault.
 // Positioned at x = -48..-16, z = -153, y = 12.6 (clear of the midpoint raycast at x = -1.6).
 {
  const tubeX=-32,tubeZ=-153,tubeY=12.6,tubeLen=32,tubeR=2.35;
  const gTube=new T.CylinderGeometry(tubeR,tubeR,tubeLen,14);
  gTube.rotateZ(Math.PI/2);
  gTube.translate(tubeX,tubeY,tubeZ);
  add(gTube,'white');
  // Recessed dark glazed end caps + collar rings on west and east ends
  for(const endX of [tubeX-tubeLen/2,tubeX+tubeLen/2]){
   const cap=new T.CylinderGeometry(tubeR-0.25,tubeR-0.25,0.3,12);
   cap.rotateZ(Math.PI/2);
   cap.translate(endX+(endX<tubeX?0.12:-0.12),tubeY,tubeZ);
   add(cap,'dark');
   const rim=new T.CylinderGeometry(tubeR+0.12,tubeR+0.12,0.35,14);
   rim.rotateZ(Math.PI/2);
   rim.translate(endX,tubeY,tubeZ);
   add(rim,'frame');
  }
  // Support pier from bus deck up to tube + hanger rod to roof
  const roofY=heightAt(tubeZ)-0.4;
  box(tubeX-10,6.7,tubeZ,1.4,tubeY-tubeR-6.7,1.4,'concrete');
  box(tubeX+10,tubeY+tubeR,tubeZ,0.35,Math.max(0.5,roofY-(tubeY+tubeR)),0.35,'frame');
 }
}
