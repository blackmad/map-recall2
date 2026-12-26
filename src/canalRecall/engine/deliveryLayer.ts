// The delivery shift's stall and customer in the ride (deliveryScene/kit.ts has the shapes, game/deliveryRuntime.ts says
// where they stand). Nothing is built until a shift places something, so an ordinary ride never pays for it. At most
// two things stand at once: a handful of draws, moving on the frame's own clock. Where a wall is near, the customer
// lives behind a door that opens (deliveryScene/door.ts).
import { LOOK, type Look, type Vec2 } from '../deliveryScene/look';
import { lookRound, pavingUnder } from './lookProbe';
import { Doorway } from './throughDoor';
import { RIDE_BASE_LIFT_M } from '../streetFurniture/models';
import { bagModel, DOOR, CustomerWalk, DOORSTEP_M, doorModel, meetPlace, type DoorStage } from '../deliveryScene/door';
import { BAKER_AT, FASCIA, stallModel, type SceneMesh } from '../deliveryScene/kit';
import { BAKER, handOut, monsterModel, MONSTERS, type MonsterLook } from '../deliveryScene/monster';

const W = () => globalThis as any;
/** Below this zoom a person is a pixel. */
const MIN_ZOOM = 15;

/** A thing on the ground; `yaw` turns its front (local +y, north at 0) counter-clockwise, radians. */
export interface ScenePlace { lng: number; lat: number; yaw: number }
export interface MeetPlace { lng: number; lat: number }
export interface DeliveryScene {
  stall: ScenePlace | null;
  /** The customer, `look` picks who (monster.ts MONSTERS). `door`: the place is on a wall, and they come out of a door there. `meet`: where they walk up to. */
  customer: (ScenePlace & { look: number; door?: boolean; meet?: MeetPlace | null }) | null;
}
/** Milliseconds between two frames asked for while something moves; the ride itself draws faster. */
const REPAINT_MS = 30;

export class DeliveryLayer {
  readonly debug = { stall: false, customer: false, door: false, stage: 'open' as DoorStage, triangles: 0 };
  private readonly scene: any; private readonly transform: any; private readonly origin: any; private readonly scale: number;
  private unregister: (() => void) | null;
  private material: any = null;
  private stall: any = null; private customer: any = null; private arm: any = null;
  /** The door the customer comes out of: its leaf, and the bag on its way from the bike. */
  private leaf: any = null; private bag: any = null; private person: any = null;
  /** In the customer's own metres: who walks, where to, how they stand turned, and where the bag comes from. */
  private walk: CustomerWalk | null = null; private meet: [number, number] = [0, 0]; private turn = 0; private poseAt = 0;
  private meetAt: MeetPlace | null = null; private rise = 0; private kerb = 0; private start: [number, number] = [0, 0]; private startRise = 0;
  private bagFrom: [number, number, number] = [0, 3, 0.9];
  /** The customer's hand when it is held out, from their own origin. */
  private hand: [number, number, number] = [0.35, 0.55, 1.2];
  /** The last customer's shape: finding their door sets the scene anew, and a monster takes a tenth of a second to sculpt. */
  private sculpted: { who: MonsterLook; model: ReturnType<typeof monsterModel> } | null = null;
  /** The doorway, and the materials of what is seen through it: the hall, and anyone or anything still inside. */
  private doorway: Doorway | null = null; private hallMaterial: any = null; private insideMaterial: any = null;
  private placed: Array<{ group: any; place: ScenePlace }> = [];
  private key = '';
  private groundBase: ((p: [number, number]) => number | null | undefined) | null = null;

  constructor(private readonly cameraMap: any, private readonly mercator: any, private readonly opts: { sharedFrame?: any } = {}) {
    const { THREE } = W().CanalRecallThree;
    this.scene = new THREE.Group(); this.scene.name = 'delivery';
    this.origin = mercator.MercatorCoordinate.fromLngLat([4.9, 52.37], 0); this.scale = this.origin.meterInMercatorCoordinateUnits();
    this.transform = new THREE.Matrix4().makeTranslation(this.origin.x, this.origin.y, this.origin.z).scale(new THREE.Vector3(this.scale, -this.scale, this.scale));
    this.unregister = opts.sharedFrame?.register('delivery', {
      root: this.scene,
      mercatorFromLocal: () => this.transform.elements,
      beforeRender: (ctx: any) => {
        this.world = (this.world ?? new THREE.Matrix4()).copy(ctx.worldFromMercator).multiply(this.transform);
        if (!this.placed.length || ctx.zoom < MIN_ZOOM) return false;
        if (this.customer) this.pose(ctx.clipFromWorld);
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
      // The pavement by the door and the road by the bike are not level.
      if (group === this.customer && this.meetAt) this.rise = this.riseAt(this.meetAt, this.kerb) ?? this.rise;
    }
    this.cameraMap.triggerRepaint?.();
  }

  set(scene: DeliveryScene | null): void {
    const key = JSON.stringify(scene);
    if (key === this.key) return;
    this.key = key;
    this.clear();
    if (scene?.stall) { this.stall = this.buildStall(); this.stand(this.stall, scene.stall); }
    if (scene?.customer) { this.customer = this.buildCustomer(scene.customer.look, !!scene.customer.door); this.stand(this.customer, scene.customer); }
    if (scene?.customer) {
      const door = !!scene.customer.door, step = door ? DOORSTEP_M : 0;
      this.meetAt = scene.customer.meet ?? null; this.kerb = this.meetAt ? this.kerbAt(this.meetAt) : 0; this.rise = this.startRise = 0; this.start = [0, step];
      this.meet = scene.customer.meet ? this.local(scene.customer.meet) : [0, step];
      this.bagFrom = [this.meet[0], this.meet[1] + 3, 0.9]; this.turn = 0;
      this.walk = new CustomerWalk(door, Math.hypot(this.meet[0], this.meet[1] - step), performance.now() / 1000);
    } else this.walk = null;
    this.debug.stage = this.walk?.stage ?? 'open';
    Object.assign(this.debug, { stall: !!this.stall, customer: !!this.customer, door: !!this.leaf });
    this.refreshGroundBases();
  }
  /** What the customer does now; `from` is the bike, which the bag leaves. */
  act(stage: DoorStage, from: { lng: number; lat: number } | null = null): { lng: number; lat: number } | null {
    if (from && this.customer) this.bagFrom = [...this.local(from), 0.9];
    let met: { lng: number; lat: number } | null = null;
    if (this.walk?.outside && this.customer) {
      const { x, y } = this.person.position, home = stage === 'bye', rise = this.riseHere();
      if (from) {
        // From where they are to the bike where it really stands.
        const meet = meetPlace({ x: this.bagFrom[0], y: this.bagFrom[1] }, { x: 0, y: this.leaf ? DOORSTEP_M : 0 }, this.leaf ? { x: 0, y: 1 } : null);
        this.start = [x, y]; this.startRise = rise; this.meet = [meet.x, meet.y];
        met = this.placeOf(this.meet);
        this.kerb = this.kerbAt(met);
        this.rise = this.riseAt(met, this.kerb) ?? rise;
      } else if (home) { this.start = [0, this.leaf ? DOORSTEP_M : 0]; this.startRise = 0; this.meet = [x, y]; this.rise = rise; }
      if (from || home) this.walk.aim(this.span(), home ? this.span() : 0);
    }
    this.walk?.act(stage, performance.now() / 1000); this.debug.stage = stage;
    this.cameraMap.triggerRepaint?.();
    return met;
  }
  /** How far the ground at a place lies above the customer's own, by the height data; `kerb` is what the drawn paving there adds. */
  private riseAt(place: MeetPlace, kerb: number): number | null {
    const own = this.placed.find(p => p.group === this.customer)?.place, h = own && this.groundBase?.([own.lng, own.lat]), end = this.groundBase?.([place.lng, place.lat]);
    return h != null && end != null && Number.isFinite(end - h) ? end - h + kerb : null;
  }
  /** What the height data does not know: a carriageway is drawn a kerb lower than a pavement. Looks at the drawn ground. */
  private kerbAt({ lng, lat }: MeetPlace): number {
    const end = this.groundBase?.([lng, lat]), above = 2.5;
    if (end == null || !this.world) return 0;
    const { THREE } = W().CanalRecallThree, p = this.mercator.MercatorCoordinate.fromLngLat([lng, lat], 0);
    const eye = new THREE.Vector3((p.x - this.origin.x) / this.scale, -(p.y - this.origin.y) / this.scale, end + above).applyMatrix4(this.world);
    const under = pavingUnder(THREE, this.opts.sharedFrame, eye), kerb = under === null ? 0 : above - under - RIDE_BASE_LIFT_M;
    return Math.abs(kerb) < 0.4 ? kerb : 0;
  }
  private placeOf([x, y]: readonly [number, number]): { lng: number; lat: number } {
    const at = this.customer.position, a = this.customer.rotation.z, c = Math.cos(a), sn = Math.sin(a);
    const p = new this.mercator.MercatorCoordinate(this.origin.x + (at.x + x * c - y * sn) * this.scale, this.origin.y - (at.y + x * sn + y * c) * this.scale, 0).toLngLat();
    return { lng: p.lng, lat: p.lat };
  }
  private riseHere(): number { const far = this.span(); return this.startRise + (this.rise - this.startRise) * (far ? Math.min(1, Math.hypot(this.person.position.x - this.start[0], this.person.position.y - this.start[1]) / far) : 1); }
  private span(): number { return Math.hypot(this.meet[0] - this.start[0], this.meet[1] - this.start[1]); }
  /** A place in the customer's own frame, metres. */
  private local(place: { lng: number; lat: number }): [number, number] {
    const p = this.mercator.MercatorCoordinate.fromLngLat([place.lng, place.lat], 0), at = this.customer.position, a = -this.customer.rotation.z;
    const dx = (p.x - this.origin.x) / this.scale - at.x, dy = -(p.y - this.origin.y) / this.scale - at.y;
    return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
  }
  private repaintAt = 0;
  /** This layer's metres in the shared frame, from the last frame drawn. */
  private world: any = null;
  /** What stands round someone on a bike at `at` looking along `heading` (y south); null before the first frame or while the houses are not there. */
  lookFrom([lng, lat]: readonly [number, number], heading: Vec2, frame: any): Look | null {
    if (!this.world) return null;
    const { THREE } = W().CanalRecallThree, p = this.mercator.MercatorCoordinate.fromLngLat([lng, lat], 0), ground = this.groundBase?.([lng, lat]) ?? 0;
    const eye = new THREE.Vector3((p.x - this.origin.x) / this.scale, -(p.y - this.origin.y) / this.scale, ground + LOOK.eyeM).applyMatrix4(this.world);
    return lookRound(THREE, frame, eye.toArray(), heading);
  }
  /** Everything that moves, for this moment. */
  private pose(clipFromWorld: any): void {
    if (!this.walk) return;
    const now = performance.now(), dt = Math.min(0.1, (now - this.poseAt) / 1000), p = this.walk.pose(now / 1000), step = this.leaf ? DOORSTEP_M : 0;
    this.poseAt = now;
    if (this.leaf) this.leaf.rotation.z = -p.leaf;
    this.person.visible = p.along !== null;
    // Straight out of the door as far as the step, then on to the bike.
    const out = (p.along ?? step - 1) > step - 1e-6, past = out ? (p.along ?? step) - step : 0, k = past / (this.span() || 1), [sx, sy] = this.start, [mx, my] = this.meet;
    const x = out ? sx + (mx - sx) * k : 0, y = out ? sy + (my - sy) * k : p.along ?? 0;
    const lift = out ? this.startRise + (this.rise - this.startRise) * k : this.leaf && y < DOOR.proud + 0.3 ? DOOR.step : 0;
    this.person.position.set(x, y, p.bob + lift);
    // A monster rolls from foot to foot.
    this.person.rotation.y = p.bob ? Math.sin(((p.along ?? 0) * Math.PI) / 0.72) * 0.07 : 0;
    // Facing +y is turn 0; they turn over about a third of a second.
    const bearing = (dx: number, dy: number) => Math.atan2(-dx, dy), way = out ? bearing(mx - sx, my - sy) : 0;
    const want = p.face === 'home' ? way + Math.PI : p.face === 'way' ? way : bearing(this.bagFrom[0] - x, this.bagFrom[1] - y);
    this.turn += Math.atan2(Math.sin(want - this.turn), Math.cos(want - this.turn)) * (1 - Math.exp(-dt * 9));
    this.person.rotation.z = this.turn;
    this.arm.rotation.set(-1.75 * (p.reach ?? 0), p.reach === null ? 2.7 : (1 - p.reach) * 0.28 * Math.sin(now / 170), 0);
    this.bag.visible = p.bag !== null;
    if (p.bag !== null) {
      const [hx, hy, hz] = this.hand, c = Math.cos(this.turn), s = Math.sin(this.turn), t = p.bag;
      const to = [x + hx * c - hy * s, y + hx * s + hy * c, hz - 0.32 + this.person.position.z];
      this.bag.position.set(...this.bagFrom.map((f, i) => f + (to[i] - f) * t) as [number, number, number]);
      this.bag.position.z += Math.sin(t * Math.PI) * 0.45;
      this.bag.rotation.z = (1 - t) * 2.4 + this.turn;
    }
    this.customer.updateMatrixWorld(true);
    if (this.leaf && this.doorway) {
      this.doorway.look(this.customer, clipFromWorld);
      // Whoever is still in the house is seen through the door.
      const inside = y < DOORSTEP_M - 0.3 && !out;
      this.person.traverse((o: any) => { if (o.material === (inside ? this.material : this.insideMaterial)) o.material = inside ? this.insideMaterial : this.material; });
    }
    if (now - this.repaintAt > REPAINT_MS) { this.repaintAt = now; this.cameraMap.triggerRepaint?.(); }
  }
  remove(): void {
    this.unregister?.(); this.unregister = null; this.clear();
    for (const m of this.shared()) m?.dispose();
    this.sculpted = null;
    this.material = this.hallMaterial = this.insideMaterial = this.doorway = null;
  }
  private shared(): any[] { return [this.material, this.hallMaterial, this.insideMaterial]; }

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
      group.traverse((o: any) => { o.geometry?.dispose(); if (o.material && !this.shared().includes(o.material)) { o.material.map?.dispose(); o.material.dispose(); } });
    }
    this.placed = []; this.stall = this.customer = this.arm = this.person = this.leaf = this.bag = null; this.debug.triangles = 0;
  }
  private mesh(a: SceneMesh, material: any = null): any {
    const { THREE } = W().CanalRecallThree;
    this.material ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a.positions, 3));
    g.setAttribute('color', new THREE.BufferAttribute(a.colours, 3));
    if (a.normals) g.setAttribute('normal', new THREE.BufferAttribute(a.normals, 3)); else g.computeVertexNormals();
    const m = new THREE.Mesh(g, material ?? this.material);
    m.castShadow = m.receiveShadow = !material;
    this.debug.triangles += a.triangles;
    return m;
  }
  /** A soft dark spot under the feet. */
  private footShade(): any {
    const { THREE } = W().CanalRecallThree, canvas = document.createElement('canvas'); canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d')!, spot = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
    spot.addColorStop(0, 'rgba(20,18,24,.5)'); spot.addColorStop(1, 'rgba(20,18,24,0)');
    ctx.fillStyle = spot; ctx.fillRect(0, 0, 64, 64);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.position.z = 0.03;
    return m;
  }
  private buildCustomer(look: number, door: boolean): any {
    const { THREE } = W().CanalRecallThree;
    const who = MONSTERS[look % MONSTERS.length], group = new THREE.Group();
    if (this.sculpted?.who !== who) this.sculpted = { who, model: monsterModel(who) };
    const { model } = this.sculpted;
    this.arm = this.mesh(model.arm); this.arm.position.set(...who.shoulder); this.hand = handOut(who);
    this.person = new THREE.Group(); this.person.rotation.order = 'ZXY';
    this.person.add(this.mesh(model.body), this.arm);
    this.bag = this.mesh(bagModel());
    if (door) this.buildDoor(group, look);
    // The sun's shadows are drawn anew only now and then, too slow for someone walking: they bring their own.
    for (const part of [this.person, this.bag]) part.traverse((o: any) => { o.castShadow = false; });
    this.person.add(this.footShade());
    group.add(this.person, this.bag);
    return group;
  }
  /** The door and the hall behind it, seen through its opening (throughDoor.ts): the house itself is solid. */
  private buildDoor(group: any, look: number): void {
    const { THREE } = W().CanalRecallThree, model = doorModel(look), y = DOOR.proud - 0.03;
    this.doorway ??= new Doorway(THREE, { half: DOOR.width / 2, foot: DOOR.step, head: DOOR.step + DOOR.height + 0.09 + DOOR.fanlight, out: y });
    this.hallMaterial ??= this.doorway.through(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    this.insideMaterial ??= this.doorway.through(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }));
    this.leaf = new THREE.Group();
    this.leaf.add(this.mesh(model.leaf, this.insideMaterial));
    this.leaf.position.set(-DOOR.width / 2 + 0.01, y - 0.02, DOOR.step);
    const hall = this.mesh(model.hall, this.hallMaterial);
    hall.position.y = y;
    group.add(hall, this.leaf, this.mesh(model.front));
  }
  private buildStall(): any {
    const { THREE } = W().CanalRecallThree;
    const group = new THREE.Group();
    const baker = monsterModel(BAKER), arm = this.mesh(baker.arm), who = new THREE.Group();
    arm.position.set(...BAKER.shoulder); arm.rotation.y = 0.15;
    who.add(this.mesh(baker.body), arm); who.position.set(...BAKER_AT);
    group.add(this.mesh(stallModel()), who);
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
