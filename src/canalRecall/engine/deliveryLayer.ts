// The delivery shift's stall and customer in the ride (deliveryScene/kit.ts has the shapes, game/deliveryRuntime.ts says
// where they stand). Nothing is built until a shift places something, so an ordinary ride never pays for it. At most
// two things stand at once: a handful of draws, waving on the frame's own clock.
import { RIDE_BASE_LIFT_M } from '../streetFurniture/models';
import { CUSTOMERS, customerModel, FASCIA, SHOULDER, stallModel, type SceneMesh } from '../deliveryScene/kit';

const W = () => globalThis as any;
/** Below this zoom a person is a pixel. */
const MIN_ZOOM = 15;

/** A thing on the ground; `yaw` turns its front (local +y, north at 0) counter-clockwise, radians. */
export interface ScenePlace { lng: number; lat: number; yaw: number }
export interface DeliveryScene {
  stall: ScenePlace | null;
  /** The customer, `look` picks who (kit.ts CUSTOMERS). */
  customer: (ScenePlace & { look: number }) | null;
}

export class DeliveryLayer {
  readonly debug = { stall: false, customer: false, triangles: 0 };
  private readonly scene: any; private readonly transform: any; private readonly origin: any; private readonly scale: number;
  private unregister: (() => void) | null;
  private material: any = null;
  private stall: any = null; private customer: any = null; private arm: any = null;
  private placed: Array<{ group: any; place: ScenePlace }> = [];
  private key = '';
  private groundBase: ((p: [number, number]) => number | null | undefined) | null = null;

  constructor(private readonly cameraMap: any, private readonly mercator: any, opts: { sharedFrame?: any } = {}) {
    const { THREE } = W().CanalRecallThree;
    this.scene = new THREE.Group(); this.scene.name = 'delivery';
    this.origin = mercator.MercatorCoordinate.fromLngLat([4.9, 52.37], 0); this.scale = this.origin.meterInMercatorCoordinateUnits();
    this.transform = new THREE.Matrix4().makeTranslation(this.origin.x, this.origin.y, this.origin.z).scale(new THREE.Vector3(this.scale, -this.scale, this.scale));
    this.unregister = opts.sharedFrame?.register('delivery', {
      root: this.scene,
      mercatorFromLocal: () => this.transform.elements,
      beforeRender: (ctx: any) => {
        if (!this.placed.length || ctx.zoom < MIN_ZOOM) return false;
        if (this.customer) this.arm.rotation.y = 0.28 * Math.sin(performance.now() / 170);
        return true;
      },
    }, { order: 35 }) ?? null;
  }

  setGroundBase(fn: ((p: [number, number]) => number | null | undefined) | null): void { this.groundBase = fn; this.refreshGroundBases(); }
  refreshGroundBases(): void {
    for (const { group, place } of this.placed) {
      const h = this.groundBase?.([place.lng, place.lat]);
      if (h != null && Number.isFinite(h)) group.position.z = h + RIDE_BASE_LIFT_M;
      group.updateMatrixWorld(true);
    }
    this.cameraMap.triggerRepaint?.();
  }

  set(scene: DeliveryScene | null): void {
    const key = JSON.stringify(scene);
    if (key === this.key) return;
    this.key = key;
    this.clear();
    if (scene?.stall) { this.stall = this.buildStall(); this.stand(this.stall, scene.stall); }
    if (scene?.customer) { this.customer = this.buildCustomer(scene.customer.look); this.stand(this.customer, scene.customer); }
    Object.assign(this.debug, { stall: !!this.stall, customer: !!this.customer });
    this.refreshGroundBases();
  }
  remove(): void { this.unregister?.(); this.unregister = null; this.clear(); this.material?.dispose(); this.material = null; }

  private stand(group: any, place: ScenePlace): void {
    const p = this.mercator.MercatorCoordinate.fromLngLat([place.lng, place.lat], 0);
    group.position.set((p.x - this.origin.x) / this.scale, -(p.y - this.origin.y) / this.scale, 0);
    group.rotation.z = place.yaw;
    this.scene.add(group);
    this.placed.push({ group, place });
  }
  private clear(): void {
    for (const { group } of this.placed) {
      this.scene.remove(group);
      group.traverse((o: any) => { o.geometry?.dispose(); if (o.material && o.material !== this.material) { o.material.map?.dispose(); o.material.dispose(); } });
    }
    this.placed = []; this.stall = this.customer = this.arm = null; this.debug.triangles = 0;
  }
  private mesh(a: SceneMesh): any {
    const { THREE } = W().CanalRecallThree;
    this.material ??= new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a.positions, 3));
    g.setAttribute('color', new THREE.BufferAttribute(a.colours, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.material);
    m.castShadow = true; m.receiveShadow = true;
    this.debug.triangles += a.triangles;
    return m;
  }
  private buildCustomer(look: number): any {
    const { THREE } = W().CanalRecallThree;
    const model = customerModel(CUSTOMERS[look % CUSTOMERS.length]), group = new THREE.Group();
    this.arm = this.mesh(model.arm); this.arm.position.set(...SHOULDER);
    group.add(this.mesh(model.body), this.arm);
    return group;
  }
  private buildStall(): any {
    const { THREE } = W().CanalRecallThree;
    const group = new THREE.Group();
    group.add(this.mesh(stallModel()));
    const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 148;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#a32a23'; ctx.fillRect(0, 0, 1024, 148);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 122px Georgia, "Times New Roman", serif';
    ctx.fillStyle = '#5e1410'; ctx.fillText('OLIEBOLLEN', 518, 86, 960);
    ctx.fillStyle = '#ffe9b0'; ctx.fillText('OLIEBOLLEN', 512, 80, 960);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(FASCIA.width, FASCIA.height), new THREE.MeshStandardMaterial({ map, roughness: 0.7 }));
    // The plane faces +z; stand it up to face +y, reading left to right from the front.
    board.rotation.set(Math.PI / 2, Math.PI, 0);
    board.position.set(0, FASCIA.y, FASCIA.z);
    group.add(board);
    return group;
  }
}
