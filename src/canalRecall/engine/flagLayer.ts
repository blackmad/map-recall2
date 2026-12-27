// Free-standing flag masts in the ride (lane props-flags-20261211; David 12-11, 515fd246: "please model real flags off a
// flag pole"): the OSM masts of <extract>/flagpoles-v1.json (scripts/flags/build-flagpoles.ts), each a white mast with a
// gilt truck, and on those whose tags name a flag we can source (flags/flagpoles.ts) that flag flying from its top in
// the city's one wind, rippled in the vertex shader (flags/flagCloth.ts FLAG_WAVE_GLSL). One InstancedMesh for the masts
// and one per design, one vertex-colour material each; the ripple's time is the frame's, so a still frame costs nothing
// and nothing asks for repaints. Masts within RADIUS_M of the rider, rebuilt (coalesced) when it has moved REBUILD_M.
// Default on; `?flagMasts=0` (FLAG_MASTS=0, `__canalRecallFlagMasts = false`): cityExtras never builds the layer.
import { RebuildCoalescer, extrasRebuildSync } from '../rendererShared/rebuildCoalescer';
import { onKnownGround } from '../rendererShared/knownGround';
import { InstanceCull } from '../rendererShared/instanceCull';
import { radiusCentre } from '../rendererShared/riderViewBox';
import { RIDE_BASE_LIFT_M } from '../streetFurniture/models';
import { FLAG_DESIGNS, FLAG_WAVE_GLSL, MAST_FLAG_HOIST_M, MAST_WAVE, clothArrays, mastArrays, type FlagDesign } from '../flags/flagCloth';
import { DEFAULT_MAST_M, FLAGPOLES_EXTRACT, type FlagpolesExtract } from '../flags/flagpoles';

const W = () => globalThis as any;
export const MIN_ZOOM = 16;
export const RADIUS_M = 300;
export const REBUILD_M = 40;
/** The wind: from the south-west (Amsterdam's prevailing wind), so every flag flies toward the north-east. Radians ccw from east. */
export const WIND_YAW = Math.PI / 4;

type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> }; __canalRecallFlagMasts?: boolean };
export function flagMastsOn(): boolean {
  const g = globalThis as G;
  if (typeof g.__canalRecallFlagMasts === 'boolean') return g.__canalRecallFlagMasts;
  return !/[?&]flagMasts=0\b/.test(g.location?.search ?? '') && g.process?.env?.FLAG_MASTS !== '0';
}

export function flagMaterial(THREE: any, time: { value: number } | null, key: string) {
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, metalness: 0, flatShading: true, vertexColors: true, side: THREE.FrontSide });
  if (time) material.onBeforeCompile = (shader: any) => {
    shader.uniforms.uFlagTime = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec2 flagST;\nattribute float flagPhase;\nuniform float uFlagTime;\n${FLAG_WAVE_GLSL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
 transformed.y += flagWave(flagST.x, flagST.y, uFlagTime, vec4(${MAST_WAVE.amp.toFixed(3)} * ${(MAST_FLAG_HOIST_M * 1.5).toFixed(2)} / 1.5, ${MAST_WAVE.waves.toFixed(2)}, ${MAST_WAVE.speed.toFixed(2)}, flagPhase));
 transformed.x -= 0.04 * flagST.x * flagST.x;`);
  };
  material.customProgramCacheKey = () => key;
  return material;
}

export class FlagLayer {
  readonly debug = { ready: false, masts: 0, flags: 0, drawn: 0, flying: 0, rebuilds: 0, buildMs: 0, draws: 0 };
  private scene: any; private transform: any; private origin: any; private scale = 1;
  private unregister: (() => void) | null = null;
  private poles: Array<{ lng: number; lat: number; x: number; y: number; design: FlagDesign | null; h: number; id: number }> = [];
  private meshes: any[] = []; private culls: InstanceCull[] = [];
  private geometries = new Map<string, any>(); private materials = new Map<string, any>();
  private readonly time = { value: 0 };
  private builtAt: [number, number] | null = null; private suspended = false; private groundBase: ((p: [number, number]) => number | undefined) | null = null;
  private readonly rebuilds: RebuildCoalescer;
  private readonly clipFromLocal: any; private readonly frustum: any;
  constructor(private readonly cameraMap: any, private readonly mercator: any, private readonly opts: { sharedFrame?: any; camera?: any; rider?: () => [number, number] | null } = {}) {
    const { THREE } = W().CanalRecallThree;
    this.scene = new THREE.Group(); this.scene.name = 'flags';
    this.origin = mercator.MercatorCoordinate.fromLngLat([4.9, 52.37], 0); this.scale = this.origin.meterInMercatorCoordinateUnits();
    this.transform = new THREE.Matrix4().makeTranslation(this.origin.x, this.origin.y, this.origin.z).scale(new THREE.Vector3(this.scale, -this.scale, this.scale));
    this.clipFromLocal = new THREE.Matrix4(); this.frustum = new THREE.Frustum();
    this.rebuilds = new RebuildCoalescer(() => this.rebuild(), undefined, extrasRebuildSync());
    this.unregister = opts.sharedFrame?.register('flags', {
      root: this.scene, lateRoot: () => this.scene,
      mercatorFromLocal: () => this.transform.elements,
      beforeRender: (ctx: any) => {
        const on = this.debug.ready && !this.suspended && ctx.zoom >= MIN_ZOOM;
        if (!on) { this.debug.draws = 0; return false; }
        const c = this.centreLocal();
        if (c && (!this.builtAt || Math.hypot(c[0] - this.builtAt[0], c[1] - this.builtAt[1]) > REBUILD_M)) this.rebuilds.request();
        if (!this.meshes.length) { this.debug.draws = 0; return false; }
        this.time.value = (performance.now() / 1000) % 3600;
        this.clipFromLocal.multiplyMatrices(ctx.clipFromWorld, ctx.worldFromMercator).multiply(this.transform);
        let draws = 0;
        for (const cull of this.culls) { cull.update(this.clipFromLocal, this.frustum); const n = cull.mesh.count; cull.mesh.visible = n > 0; if (n > 0) draws++; }
        this.debug.draws = draws;
        return draws > 0;
      },
    }, { order: 34 }) ?? null;
  }
  private local(lng: number, lat: number): [number, number] {
    const p = this.mercator.MercatorCoordinate.fromLngLat([lng, lat], 0);
    return [(p.x - this.origin.x) / this.scale, -(p.y - this.origin.y) / this.scale];
  }
  private centreLocal(): [number, number] | null {
    const cam = this.opts.camera ?? this.cameraMap?.api;
    const view = cam?.center?.() ?? this.cameraMap?.getCenter?.();
    const c = radiusCentre(this.opts.rider?.() ?? null, view ? { lng: view.lng, lat: view.lat } : { lng: NaN, lat: NaN });
    return Number.isFinite(c[0]) && Number.isFinite(c[1]) ? this.local(c[0], c[1]) : null;
  }
  async load(extractPath: string): Promise<void> {
    if (!extractPath.endsWith('/amsterdam')) return;
    try {
      const res = await fetch(new URL(`${extractPath}/${FLAGPOLES_EXTRACT}`, location.href));
      if (!res.ok) return;
      const ex = await res.json() as FlagpolesExtract;
      if (ex.version !== 1 || !Array.isArray(ex.poles)) throw new Error('Invalid flagpoles extract');
      this.poles = ex.poles.map(([lng, lat, d, h, id]) => {
        const name = d >= 0 ? ex.designs[d] : null, design = name && (FLAG_DESIGNS as readonly string[]).includes(name) ? name as FlagDesign : null;
        const [x, y] = this.local(lng, lat);
        return { lng, lat, x, y, design, h: h || DEFAULT_MAST_M, id };
      });
      Object.assign(this.debug, { masts: this.poles.length, flags: this.poles.filter(p => p.design).length, ready: true });
      this.rebuilds.request(); this.cameraMap.triggerRepaint?.();
    } catch (error) { console.warn('Flag masts unavailable.', error); }
  }
  setGroundBase(fn: ((p: [number, number]) => number | undefined) | null): void { this.groundBase = fn; this.refreshGroundBases(); }
  refreshGroundBases(): void { if (this.debug.ready) { this.builtAt = null; this.rebuilds.request(); } }
  /**
   * Only waking from a suspension rebuilds, as TerraceLayer (acd6030ede): the world view calls this every frame
   * (cityExtras.setSuspended from the game's sync). A request on each call rebuilt the masts ~8 times a second at a
   * standing pose, each rebuild asking for a repaint; the detail governor read those 125 ms intervals as missed frames
   * and stepped the pixel ratio and shadows down in every still capture (round 46, lane governor-r46-20261212).
   */
  setSuspended(v: boolean): void { const was = this.suspended; this.suspended = !!v; if (was && !v) this.rebuilds.request(); }
  remove(): void { this.unregister?.(); this.unregister = null; this.rebuilds.cancel(); this.clear(); for (const g of this.geometries.values()) g.dispose(); this.geometries.clear(); for (const m of this.materials.values()) m.dispose(); this.materials.clear(); }
  private clear(): void { for (const m of this.meshes) { this.scene.remove(m); m.dispose?.(); if (m.geometry.userData.own) m.geometry.dispose(); } this.meshes = []; this.culls = []; }
  private geometry(key: 'mast' | FlagDesign): any {
    let g = this.geometries.get(key);
    if (!g) {
      const { THREE } = W().CanalRecallThree, a = key === 'mast' ? mastArrays() : clothArrays(key);
      g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(a.positions, 3)); g.setAttribute('color', new THREE.BufferAttribute(a.colours, 3));
      if ('st' in a) g.setAttribute('flagST', new THREE.BufferAttribute(a.st, 2));
      g.computeVertexNormals(); g.computeBoundingSphere();
      // The ripple moves the cloth up to ~0.2 m off its plane: widen the bound so the cull keeps it.
      if (key !== 'mast') g.boundingSphere.radius += 0.3;
      g.userData.triangles = a.triangles;
      this.geometries.set(key, g);
    }
    return g;
  }
  private material(key: 'mast' | 'cloth'): any {
    let m = this.materials.get(key);
    if (!m) { const { THREE } = W().CanalRecallThree; m = flagMaterial(THREE, key === 'cloth' ? this.time : null, `canal-flags-${key}`); this.materials.set(key, m); }
    return m;
  }
  private rebuild(): void {
    if (!this.debug.ready || this.suspended) return;
    const t0 = performance.now();
    this.clear();
    const c = this.centreLocal();
    if (!c || (this.cameraMap.getZoom?.() ?? 20) < MIN_ZOOM) { this.builtAt = null; return; }
    this.builtAt = c;
    const near = onKnownGround(this.poles.filter(p => Math.hypot(p.x - c[0], p.y - c[1]) <= RADIUS_M), this.groundBase);
    const { THREE } = W().CanalRecallThree;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), z = new THREE.Vector3(0, 0, 1), pos = new THREE.Vector3(), sc = new THREE.Vector3();
    const base = (p: typeof near[number]) => (this.groundBase ? (this.groundBase([p.lng, p.lat]) ?? 0) + RIDE_BASE_LIFT_M : 0);
    const add = (key: 'mast' | FlagDesign, items: typeof near, place: (p: typeof near[number]) => void) => {
      if (!items.length) return;
      const shared = this.geometry(key), geometry = key === 'mast' ? shared : shared.clone(), mesh = new THREE.InstancedMesh(geometry, this.material(key === 'mast' ? 'mast' : 'cloth'), items.length);
      mesh.name = `flags/${key}`;
      if (geometry !== shared) { geometry.boundingSphere = shared.boundingSphere.clone(); geometry.userData = { ...shared.userData, own: true }; }
      if (key !== 'mast') {
        // Each flag's own phase, so a row of three masts does not ripple in lockstep.
        const phase = new Float32Array(items.map(p => ((p.id * 2654435761) % 1000) / 1000 * Math.PI * 2));
        geometry.setAttribute('flagPhase', new THREE.InstancedBufferAttribute(phase, 1));
      }
      items.forEach((p, j) => { place(p); mesh.setMatrixAt(j, m4); });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = !!this.opts.sharedFrame;
      this.scene.add(mesh); this.meshes.push(mesh);
      if (this.opts.sharedFrame) this.culls.push(new InstanceCull(THREE, mesh, { castShadow: false }));
    };
    add('mast', near, p => { pos.set(p.x, p.y, base(p)); q.identity(); sc.set(1, 1, p.h); m4.compose(pos, q, sc); });
    let flying = 0;
    for (const d of FLAG_DESIGNS) {
      const items = near.filter(p => p.design === d);
      flying += items.length;
      // The hoist hangs from just under the truck; the fly points down-wind.
      add(d, items, p => { pos.set(p.x, p.y, base(p) + p.h - 0.08); q.setFromAxisAngle(z, WIND_YAW); sc.set(1, 1, 1); m4.compose(pos, q, sc); });
    }
    Object.assign(this.debug, { drawn: near.length, flying, rebuilds: this.debug.rebuilds + 1, buildMs: +(performance.now() - t0).toFixed(2) });
    this.cameraMap.triggerRepaint?.();
  }
}
