import * as T from 'three';
import {MeshoptSimplifier} from 'meshoptimizer';
import {formSkin, type FormOptions, type Rod} from '../../src/canalRecall/sculptures/bodyForm';

await MeshoptSimplifier.ready;

/** The skin over `rods` as a smooth-shaded geometry: drawn on a fine grid, then thinned to at most `triangles`. */
export function figureSkin(rods: readonly Rod[], triangles: number, options: FormOptions): T.BufferGeometry {
  const {positions, indices} = formSkin(rods, options);
  const [kept] = indices.length > triangles * 3 ? MeshoptSimplifier.simplify(indices, positions, 3, triangles * 3, 0.03) : [indices];
  const place = new Map<number, number>(), used: number[] = [], index: number[] = [];
  for (const v of kept) {
    if (!place.has(v)) { place.set(v, place.size); used.push(positions[v * 3], positions[v * 3 + 1], positions[v * 3 + 2]); }
    index.push(place.get(v)!);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(used, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
