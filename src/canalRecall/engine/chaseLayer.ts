// The stolen-bike chase in the ride (game/chaseRuntime.ts says where everything is): the gull on your bike, moved every
// frame, and the bystanders at the next corners, who point after it. Nothing is built until a chase asks for it.
import { RIDE_BASE_LIFT_M } from '../streetFurniture/models';
import { GULL, myBike, SEAT, SEAT_YAW } from '../chaseScene/gull';
import { mascotModel, MASCOTS, type MascotLook, type SculptMesh } from '../deliveryScene/mascot';

const W = () => globalThis as any;
const MIN_ZOOM = 15;
/** Milliseconds between two frames asked for while something moves; the ride itself draws faster. */
const REPAINT_MS = 30;

/** `yaw` turns the front counter-clockwise, radians: the bike's from east, a bystander's from north. */
export interface ChaseBike { lng: number; lat: number; yaw: number; lean: number; /** The gull is on it; else it stands alone. */ ridden: boolean; /** Flat out: it crouches and flaps. */ spurting: boolean }
export interface Bystander { id: number; lng: number; lat: number; yaw: number; /** Points the way `yaw` faces; else waves. */ points: boolean }

export class ChaseLayer {
  readonly debug = { bike: false, bystanders: 0, triangles: 0 };
  private readonly scene: any; private readonly transform: any; private readonly origin: any; private readonly scale: number;
  private unregister: (() => void) | null;
  private material: any = null;
  private bike: any = null; private gull: any = null; private wings: any[] = [];
  private state: ChaseBike | null = null;
  private height: number | null = null;
  private readonly people = new Map<number, { group: any; arm: any; at: Bystander; turn: number }>();
  private readonly shapes = new Map<MascotLook, { body: any; arm: any }>();
  private groundBase: ((p: [number, number]) => number | null | undefined) | null = null;
  private poseAt = 0; private repaintAt = 0;

  constructor(private readonly cameraMap: any, private readonly mercator: any, opts: { sharedFrame?: any } = {}) {
    const { THREE } = W().CanalRecallThree;
    this.scene = new THREE.Group(); this.scene.name = 'chase';
    this.origin = mercator.MercatorCoordinate.fromLngLat([4.9, 52.37], 0); this.scale = this.origin.meterInMercatorCoordinateUnits();
    this.transform = new THREE.Matrix4().makeTranslation(this.origin.x, this.origin.y, this.origin.z).scale(new THREE.Vector3(this.scale, -this.scale, this.scale));
    this.unregister = opts.sharedFrame?.register('chase', {
      root: this.scene,
      mercatorFromLocal: () => this.transform.elements,
      beforeRender: (ctx: any) => {
        if ((!this.state && !this.people.size) || ctx.zoom < MIN_ZOOM) return false;
        this.pose();
        return true;
      },
    }, { order: 36 }) ?? null;
  }

  setGroundBase(fn: ((p: [number, number]) => number | null | undefined) | null): void { this.groundBase = fn; this.refreshGroundBases(); }
  refreshGroundBases(): void { for (const p of this.people.values()) this.stand(p.group, p.at); this.cameraMap.triggerRepaint?.(); }

  /** Sculpts everyone ahead of time: a mascot takes a tenth of a second, too long for a frame of the ride. */
  prepare(): void { this.buildBike(); for (const who of MASCOTS) this.shape(who); }

  setBike(state: ChaseBike | null): void {
    if (state) this.buildBike();
    if (!state || !this.state) this.height = null;
    this.state = state;
    if (this.bike) this.bike.visible = !!state;
    this.debug.bike = !!state;
  }
  setBystanders(list: readonly Bystander[]): void {
    for (const [id, p] of this.people) if (!list.some(b => b.id === id)) { this.scene.remove(p.group); this.people.delete(id); }
    for (const at of list) {
      const had = this.people.get(at.id);
      if (had) { had.at = at; continue; }
      const { THREE } = W().CanalRecallThree, who = MASCOTS[at.id % MASCOTS.length], shape = this.shape(who), group = new THREE.Group(), arm = this.mesh(shape.arm);
      arm.position.set(...who.shoulder);
      group.add(this.mesh(shape.body), arm); group.rotation.z = at.yaw;
      this.stand(group, at); this.scene.add(group);
      this.people.set(at.id, { group, arm, at, turn: at.yaw });
    }
    this.debug.bystanders = this.people.size;
  }

  private ground(p: { lng: number; lat: number }): number | null { const h = this.groundBase?.([p.lng, p.lat]); return h != null && Number.isFinite(h) ? h + RIDE_BASE_LIFT_M : null; }
  private place(group: any, p: { lng: number; lat: number }, z: number): void {
    const m = this.mercator.MercatorCoordinate.fromLngLat([p.lng, p.lat], 0);
    group.position.set((m.x - this.origin.x) / this.scale, -(m.y - this.origin.y) / this.scale, z);
  }
  private stand(group: any, p: { lng: number; lat: number }): void { this.place(group, p, this.ground(p) ?? group.position.z); }

  private pose(): void {
    const now = performance.now(), dt = Math.min(0.1, (now - this.poseAt) / 1000), t = now / 1000, ease = (k: number) => 1 - Math.exp(-dt * k);
    this.poseAt = now;
    const s = this.state;
    if (s && this.bike) {
      const h = this.ground(s);
      // Eased, so a step in the height data is a bump and not a jump.
      if (h !== null) this.height = this.height === null || Math.abs(h - this.height) > 2 ? h : this.height + (h - this.height) * ease(12);
      this.place(this.bike, s, this.height ?? 0);
      this.bike.rotation.set(s.ridden ? s.lean : 0.12, 0, s.yaw);
      this.gull.visible = s.ridden;
      const hurry = s.spurting ? 1 : 0;
      this.gull.rotation.y = hurry * 0.28 + Math.sin(t * 7) * 0.02;
      this.gull.position.z = SEAT[2] + Math.abs(Math.sin(t * (6 + hurry * 6))) * 0.025;
      this.wings.forEach((w, i) => { const side = i ? -1 : 1; w.rotation.set(-1.15 + hurry * Math.sin(t * 22) * 0.5, hurry * side * 0.9, 0); });
    }
    for (const p of this.people.values()) {
      p.turn += Math.atan2(Math.sin(p.at.yaw - p.turn), Math.cos(p.at.yaw - p.turn)) * ease(6);
      p.group.rotation.z = p.turn;
      if (p.at.points) p.arm.rotation.set(-1.6 + Math.sin(t * 6) * 0.12, 0, 0); else p.arm.rotation.set(0, 2.7 + 0.28 * Math.sin(now / 170), 0);
    }
    if (now - this.repaintAt > REPAINT_MS) { this.repaintAt = now; this.cameraMap.triggerRepaint?.(); }
  }

  private geometry(a: SculptMesh): any {
    const { THREE } = W().CanalRecallThree, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a.positions, 3)); g.setAttribute('color', new THREE.BufferAttribute(a.colours, 3)); g.setAttribute('normal', new THREE.BufferAttribute(a.normals, 3));
    this.debug.triangles += a.triangles;
    return g;
  }
  private mesh(geometry: any): any {
    const { THREE } = W().CanalRecallThree;
    this.material ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, side: THREE.DoubleSide });
    // The sun's shadows are drawn anew only now and then, too slow for what moves.
    const m = new THREE.Mesh(geometry, this.material); m.receiveShadow = true;
    return m;
  }
  private shape(who: MascotLook): { body: any; arm: any } {
    let s = this.shapes.get(who);
    if (!s) { const m = mascotModel(who); this.shapes.set(who, s = { body: this.geometry(m.body), arm: this.geometry(m.arm) }); }
    return s;
  }
  private buildBike(): void {
    if (this.bike) return;
    const { THREE } = W().CanalRecallThree, { body, arm } = this.shape(GULL), [sx, sy, sz] = GULL.shoulder;
    this.bike = new THREE.Group(); this.bike.rotation.order = 'ZYX'; this.bike.visible = false;
    this.gull = new THREE.Group(); this.gull.rotation.order = 'YZX';
    const turned = new THREE.Group(); turned.rotation.z = SEAT_YAW;
    this.wings = [1, -1].map(side => { const w = this.mesh(arm); w.position.set(side * sx, sy, sz); w.scale.x = side; w.rotation.order = 'YXZ'; return w; });
    turned.add(this.mesh(body), ...this.wings); this.gull.add(turned); this.gull.position.set(...SEAT);
    this.bike.add(this.mesh(this.geometry(myBike())), this.gull);
    this.scene.add(this.bike);
  }
  clear(): void { this.setBike(null); this.setBystanders([]); }
  remove(): void {
    this.unregister?.(); this.unregister = null; this.clear();
    this.scene.traverse((o: any) => o.geometry?.dispose());
    for (const s of this.shapes.values()) { s.body.dispose(); s.arm.dispose(); }
    this.shapes.clear(); this.material?.dispose(); this.material = this.bike = null;
  }
}
