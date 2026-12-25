/**
 * Plants on hand-made models: the builder says where its flowers stand (scripts/landmarks/plant-marks.ts, modelPlants.json) and the free
 * models' leaves and flowers are drawn there, beside the model and not in it, so no level of detail, highlight or batch touches them.
 * `?freePlants=0`: the empty troughs and the pots' green cores.
 */
import { PlantParts, type PlantModel } from './housePlants';
import { freePlantsOn } from './pack';

export interface ModelPlant {
  /** `box`: a trough on a wall. `flower`, `mound`: a pot with or without flowers. */ kind: 'box' | 'flower' | 'mound';
  /** Model metres, y up: a box's top front edge, a pot's rim. */ at: [number, number, number];
  /** Length along the wall, depth, height: factors of the shape, which is 1 long. */ size: [number, number, number];
  /** A box's outward direction (x, z). */ out?: [number, number];
  /** Of the petals, or of a mound's leaves. */ colour: string;
}
const MODEL: Record<ModelPlant['kind'], PlantModel> = { box: 'window-box/near', flower: 'plant-flower/near', mound: 'plant-mound/near' };

/** Column-major-by-row values for Matrix4.set: the shape's x along the wall, y out of it, z up. */
export function plantMatrix(p: ModelPlant): number[] {
  const [nx, nz] = p.out ?? [0, 1], [w, d, h] = p.size, [x, y, z] = p.at;
  return [-nz * w, nx * d, 0, x, 0, 0, h, y, nx * w, nz * d, 0, z, 0, 0, 0, 1];
}

export class ModelPlants {
  private readonly parts: PlantParts;
  constructor(private readonly THREE: any, root: string, private readonly all: Record<string, readonly ModelPlant[]>, private readonly arrived: () => void) { this.parts = new PlantParts(THREE, root); }

  /** A group with the model's plants in the model's own metres, or null when it has none; filled once the shapes are here. */
  group(id: string): any {
    const plants = this.all[id]; if (!plants?.length || !freePlantsOn('fronts')) return null;
    const { THREE } = this, group = new THREE.Group(); group.name = 'model-plants'; group.matrixAutoUpdate = false;
    void this.parts.ready().then(ok => {
      if (!ok || group.userData.gone) return;
      const place = new THREE.Matrix4(), colour = new THREE.Color();
      for (const kind of new Set(plants.map(p => p.kind))) {
        const some = plants.filter(p => p.kind === kind), mesh = new THREE.InstancedMesh(this.parts.shape(MODEL[kind]), this.parts.leaves(), some.length);
        some.forEach((p, i) => { const m = plantMatrix(p); mesh.setMatrixAt(i, place.set(...(m as Parameters<typeof place.set>))); mesh.setColorAt(i, colour.set(p.colour)); });
        mesh.castShadow = false; mesh.receiveShadow = true; mesh.computeBoundingSphere(); group.add(mesh);
      }
      this.arrived();
    });
    return group;
  }
  /** The shapes and the picture are shared: only the places are freed. */
  drop(group: any): void { if (!group) return; group.userData.gone = true; for (const mesh of [...group.children]) { group.remove(mesh); mesh.dispose(); } }
}
