// The city's wind turbines in the ride, their rotors turning (turbines/windTurbines.ts has the shapes and the data).
// All of them always stand: there are under fifty and they are seen from kilometres away, so three instanced draws and
// no rebuilds round the rider. The rotor turns in the vertex shader on the frame's own clock, as the flags ripple
// (flagLayer.ts): a still frame costs nothing and nothing asks for repaints. `?windTurbines=0` never builds the layer.
import { WIND_YAW } from './flagLayer';
import { RIDE_BASE_LIFT_M } from '../streetFurniture/models';
import { ROTOR_GLSL, TURBINES_EXTRACT, nacelleArrays, rotorArrays, towerArrays, type TurbineArrays, type TurbinesExtract } from '../turbines/windTurbines';

const W = () => globalThis as any;
/** Below this zoom (the city from high above) a turbine is a pixel. */
export const MIN_ZOOM = 13;
type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
export function windTurbinesOn(): boolean {
  const g = globalThis as G;
  return !/[?&]windTurbines=0\b/.test(g.location?.search ?? '') && g.process?.env?.WIND_TURBINES !== '0';
}

type GroundBase = (p: [number, number]) => number | undefined;
interface Turbine { lng: number; lat: number; x: number; y: number; hub: number; rotor: number; base: number }

export class TurbineLayer {
  readonly debug = { ready: false, turbines: 0, placed: 0 };
  private readonly scene: any; private readonly transform: any; private readonly origin: any; private readonly scale: number;
  private unregister: (() => void) | null;
  private turbines: Turbine[] = [];
  private meshes: { tower: any; nacelle: any; rotor: any } | null = null;
  private readonly time = { value: 0 };
  private suspended = false; private groundBase: GroundBase | null = null;

  constructor(private readonly cameraMap: any, private readonly mercator: any, opts: { sharedFrame?: any } = {}) {
    const { THREE } = W().CanalRecallThree;
    this.scene = new THREE.Group(); this.scene.name = 'turbines';
    this.origin = mercator.MercatorCoordinate.fromLngLat([4.9, 52.37], 0); this.scale = this.origin.meterInMercatorCoordinateUnits();
    this.transform = new THREE.Matrix4().makeTranslation(this.origin.x, this.origin.y, this.origin.z).scale(new THREE.Vector3(this.scale, -this.scale, this.scale));
    this.unregister = opts.sharedFrame?.register('turbines', {
      root: this.scene, lateRoot: () => this.scene,
      mercatorFromLocal: () => this.transform.elements,
      beforeRender: (ctx: any) => {
        if (!this.meshes || this.suspended || ctx.zoom < MIN_ZOOM) return false;
        this.time.value = (performance.now() / 1000) % 3600;
        return true;
      },
    }, { order: 34 }) ?? null;
  }

  async load(extractPath: string): Promise<void> {
    if (!extractPath.endsWith('/amsterdam')) return;
    try {
      const res = await fetch(new URL(`${extractPath}/${TURBINES_EXTRACT}`, location.href));
      if (!res.ok) return;
      const ex = await res.json() as TurbinesExtract;
      if (ex.version !== 1 || !Array.isArray(ex.turbines)) throw new Error('Invalid wind turbines extract');
      this.turbines = ex.turbines.map(([lng, lat, hub, rotor]) => {
        const p = this.mercator.MercatorCoordinate.fromLngLat([lng, lat], 0);
        return { lng, lat, hub, rotor, base: 0, x: (p.x - this.origin.x) / this.scale, y: -(p.y - this.origin.y) / this.scale };
      });
      this.build();
      Object.assign(this.debug, { ready: true, turbines: this.turbines.length });
      this.refreshGroundBases();
      this.cameraMap.triggerRepaint?.();
    } catch (error) { console.warn('Wind turbines unavailable.', error); }
  }
  setGroundBase(fn: GroundBase | null): void { this.groundBase = fn; this.refreshGroundBases(); }
  /** Stand every turbine on the ground known under it; one whose ground has not loaded keeps the height it had. */
  refreshGroundBases(): void {
    if (!this.meshes || !this.groundBase) return;
    let moved = false;
    for (const t of this.turbines) {
      const h = this.groundBase([t.lng, t.lat]);
      if (h !== undefined && Number.isFinite(h) && Math.abs(h + RIDE_BASE_LIFT_M - t.base) > 0.02) { t.base = h + RIDE_BASE_LIFT_M; moved = true; }
    }
    if (moved) this.place();
  }
  setSuspended(v: boolean): void { this.suspended = !!v; }
  remove(): void {
    this.unregister?.(); this.unregister = null;
    if (this.meshes) for (const m of Object.values(this.meshes)) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose?.(); }
    this.meshes = null;
  }

  private build(): void {
    const { THREE } = W().CanalRecallThree;
    const mesh = (name: string, a: TurbineArrays, turns = false) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(a.positions, 3)); g.setAttribute('normal', new THREE.BufferAttribute(a.normals, 3));
      const material = new THREE.MeshStandardMaterial({ color: '#eceeed', roughness: 0.6, metalness: 0 });
      if (turns) {
        material.onBeforeCompile = (shader: any) => {
          shader.uniforms.uRotorTime = this.time;
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>\nuniform float uRotorTime;\n${ROTOR_GLSL}`)
            .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = rotorTurn(objectNormal, uRotorTime, instanceMatrix[3].xyz);')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = rotorTurn(transformed, uRotorTime, instanceMatrix[3].xyz);');
        };
        material.customProgramCacheKey = () => 'canal-turbine-rotor';
      }
      const m = new THREE.InstancedMesh(g, material, this.turbines.length);
      m.name = `turbines/${name}`; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false;
      this.scene.add(m);
      return m;
    };
    this.meshes = { tower: mesh('tower', towerArrays()), nacelle: mesh('nacelle', nacelleArrays()), rotor: mesh('rotor', rotorArrays(), true) };
    this.place();
  }
  /** Towers scaled to their hub height, nacelles and rotors at the top facing the city's south-west wind. */
  private place(): void {
    if (!this.meshes) return;
    const { THREE } = W().CanalRecallThree;
    const m4 = new THREE.Matrix4(), still = new THREE.Quaternion(), pos = new THREE.Vector3(), size = new THREE.Vector3();
    const upwind = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), WIND_YAW + Math.PI);
    const { tower, nacelle, rotor } = this.meshes;
    this.turbines.forEach((t, i) => {
      tower.setMatrixAt(i, m4.compose(pos.set(t.x, t.y, t.base), still, size.set(1, 1, t.hub)));
      pos.z = t.base + t.hub + 1.2;
      nacelle.setMatrixAt(i, m4.compose(pos, upwind, size.set(1, 1, 1)));
      rotor.setMatrixAt(i, m4.compose(pos, upwind, size.set(1, t.rotor / 2, t.rotor / 2)));
    });
    for (const m of [tower, nacelle, rotor]) m.instanceMatrix.needsUpdate = true;
    this.debug.placed++;
    this.cameraMap.triggerRepaint?.();
  }
}
