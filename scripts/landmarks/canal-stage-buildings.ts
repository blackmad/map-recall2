import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import specs from './canal-stage-buildings-specs.json';
import sources from './canal-stage-buildings-footprints.json';
type Colour = Parameters<BuildingTools['add']>[1];

/** Original venue architecture on surveyed parents; no neighboring houses or park slab. */
export function buildCanalStageLandmark(id: string, _width: number, _depth: number, b: BuildingTools) {
  const {add, box, sign} = b;
  const spec = specs.find(s => s.id === id)!;
  const source = sources.find(s => s.id === id)!;
  const anchor = spec.surveyed.anchor;
  const heading = (90 + spec.surveyed.northOffsetDegrees) * Math.PI / 180;
  const rings = source.parts[0].polygons[0].map(r => r.map(([lng, lat]) => {
    const east = (lng - anchor[0]) * 111320 * Math.cos(anchor[1] * Math.PI / 180);
    const north = (lat - anchor[1]) * 110540;
    return new T.Vector2(east * Math.sin(heading) + north * Math.cos(heading), east * Math.cos(heading) - north * Math.sin(heading));
  }));
  const clip = (ring: T.Vector2[], axis: 'x' | 'y', value: number, greater: boolean) => {
    const out: T.Vector2[] = [];
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length];
      const insideP = greater ? p[axis] >= value : p[axis] <= value;
      const insideQ = greater ? q[axis] >= value : q[axis] <= value;
      if (insideP) out.push(p.clone());
      if (insideP !== insideQ) out.push(p.clone().lerp(q, (value - p[axis]) / (q[axis] - p[axis])));
    }
    return out;
  };
  const region = (x0: number, x1: number, z0: number, z1: number) =>
    clip(clip(clip(clip(rings[0], 'x', x0, true), 'x', x1, false), 'y', z0, true), 'y', z1, false);
  const shape = (rs: T.Vector2[][]) => {
    const s = new T.Shape(rs[0]);
    for (const r of rs.slice(1)) s.holes.push(new T.Path(r));
    return s;
  };
  const body = (rs: T.Vector2[][], height: number, colour: Colour = 'brick') => {
    if (rs[0].length < 3) return;
    const g = new T.ExtrudeGeometry(shape(rs), {depth: height, bevelEnabled: false});
    g.rotateX(Math.PI / 2); g.translate(0, height, 0); add(g, colour);
  };
  const plane = (rs: T.Vector2[][], y: number, colour: Colour = 'slate') => {
    if (rs[0].length < 3) return;
    const g = new T.ShapeGeometry(shape(rs));
    g.rotateX(-Math.PI / 2); g.scale(1, 1, -1);
    const index = g.getIndex()!;
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i); index.setX(i, index.getX(i + 2)); index.setX(i + 2, a);
    }
    g.computeVertexNormals(); add(g, colour, 0, y, 0);
  };
  const roofZ = (x0: number, x1: number, z0: number, z1: number, y: number, rise: number) => {
    const mid = (x0 + x1) / 2, g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([
      x0,y,z0, x1,y,z0, x1,y,z1, x0,y,z1, mid,y+rise,z0, mid,y+rise,z1,
    ], 3));
    g.setIndex([0,3,5, 0,5,4, 1,4,5, 1,5,2, 0,4,1, 3,2,5]);
    g.computeVertexNormals(); add(g, 'slate');
  };
  const gable = (x: number, y: number, z: number, width: number, rise: number, colour: Colour = 'brick') => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-width/2,0,0, width/2,0,0, 0,rise,0], 3));
    g.computeVertexNormals(); add(g, colour, x, y, z);
  };
  const sash = (x: number, y: number, z: number, width: number, height: number, angle = 0) => {
    const dx = Math.sin(angle), dz = Math.cos(angle);
    box(x,y,z,width+.18,height+.18,.14,'white',angle);
    box(x+dx*.10,y+.09,z+dz*.10,width,height,.06,'glass',angle);
    box(x+dx*.15,y+.09,z+dz*.15,.055,height,.05,'frame',angle);
    box(x+dx*.15,y+height*.53,z+dz*.15,width,.055,.05,'frame',angle);
  };
  const arch = (x: number, y: number, z: number, width: number, height: number, colour: Colour, angle = 0) => {
    const r = width/2, sh = new T.Shape();
    sh.moveTo(-r,0); sh.lineTo(r,0); sh.lineTo(r,height-r); sh.absarc(0,height-r,r,0,Math.PI,false); sh.closePath();
    const g = new T.ShapeGeometry(sh); g.rotateY(angle); add(g,colour,x,y,z);
  };
  const beam = (p: number[], q: number[], radius: number, colour: Colour) => {
    const start = new T.Vector3(...p), end = new T.Vector3(...q), delta = end.clone().sub(start);
    const g = new T.CylinderGeometry(radius,radius,delta.length(),6);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize()));
    const mid = start.add(end).multiplyScalar(.5); add(g,colour,mid.x,mid.y,mid.z);
  };

  if (id === 'vondelpark-open-air-theater') {
    // Operator drawing: measured 13.3→5m platform,10.5m deep,1.2m high.
    const platform = [[new T.Vector2(-6.65,5.85),new T.Vector2(6.65,5.85),new T.Vector2(2.5,-4.65),new T.Vector2(-2.5,-4.65)]];
    body(platform,1.2,'dark'); plane(platform,1.23,'slate');
    // Roof arch and steel legs are original approximations of the primary overview photo.
    const count = 10;
    const front: number[][] = [], rear: number[][] = [];
    for (let i=0;i<=count;i++) {
      const t=i/count, archHeight=Math.sin(t*Math.PI);
      front.push([-6.9+13.8*t,5.7+2.5*archHeight,6.60]);
      rear.push([-2.8+5.6*t,4.3+1.95*archHeight,-6.64]);
    }
    for (let i=0;i<count;i++) {
      const p=[front[i],rear[i],rear[i+1],front[i+1]], g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p.flat(),3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();add(g,'slate');
      beam(front[i],front[i+1],.12,'stone'); beam(rear[i],rear[i+1],.10,'frame');
      beam(front[i],rear[i],.085,'gold');
    }
    beam(front[count],rear[count],.085,'gold');
    for (const s of [-1,1]) {
      beam([s*7.55,.03,8.15],[s*6.35,5.86,5.90],.19,'stone');
      beam([s*2.91,.03,-6.15],[s*2.75,4.57,-6.44],.16,'stone');
      beam([s*6.35,5.86,5.90],[s*2.75,4.57,-6.44],.12,'frame');
      // Permanent light side panels are open at the front and remain below the roof spring.
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute([s*5.65,1.2,3.3,s*2.5,1.2,-4.65,s*2.5,4.10,-4.65,s*5.65,4.35,3.3],3));
      g.setIndex(s===1?[0,1,2,0,2,3]:[0,2,1,0,3,2]);g.computeVertexNormals();add(g,'stone');
      beam([s*5.65,1.2,3.3],[s*5.65,4.35,3.3],.045,'white');
      beam([s*2.5,4.10,-4.65],[s*5.65,4.35,3.3],.045,'white');
    }
    box(0,1.2,-4.70,5.04,3.72,.09,'dark');
    // Current lighting-grid clearance is independently measured; the roof envelope remains approximate.
    for (const z of [-3.6,3.2]) {
      const y=z>0?6.0:5.3;
      beam([-3,y,z],[3,y,z],.055,'frame'); beam([-3,y+.25,z],[3,y+.25,z],.055,'frame');
      for(let x=-3;x<2.8;x+=.6) beam([x,y,z],[x+.6,y+.25,z],.035,'frame');
      for (const x of [-2.4,-1.7,1.7,2.4]) box(x,y-.35,z,.28,.3,.36,'dark');
    }
    for (let i=0;i<4;i++) box(-5.15,i*.3,8.08-i*.44,2.1,.3,.47,'stone');
  } else throw new Error(`No canal/stage builder for ${id}`);
}
