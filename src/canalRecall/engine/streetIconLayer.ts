// Things of Amsterdam that are not buildings and stand in one known spot: harbour cranes, herring stalls, cruise
// moorings, rental sloops, the I amsterdam letters and the bronze lizards by the Leidseplein
// (streetIcons/ has the shapes and the places). One mesh each, built when the rider first comes near and drawn only
// within its range; a working crane has a second mesh that turns or runs on the frame's own clock, as the wind turbines'
// rotors do (a still frame costs nothing and nothing asks for repaints).
// The real playgrounds and children's farms (playPlaces/) stand here too, one mesh a part so each finds its own ground.
// `?harbourCranes=0`, `?fishStalls=0`, `?playPlaces=0`, `?cruiseMoorings=0`, `?rentalSloops=0`, `?cityLetters=0`
// and `?lizards=0` leave each out.
import { RIDE_BASE_LIFT_M } from '../streetFurniture/models';
import { CRUISE_MOORINGS, cruiseBoat, cruiseBooth, cruiseJetty, type CruiseMooring, type Lettering, type MooringPart } from '../streetIcons/cruiseMooring';
import { CITY_LETTERS, cityLetters } from '../streetIcons/cityLetters';
import { FISH_STALLS, signRect, stallModel, type FishStall } from '../streetIcons/fishStalls';
import { LIZARD_BED, lizardGardenSteps } from '../streetIcons/lizards';
import { HARBOUR_CRANES, craneAt, craneModel, type Crane, type CraneMotion } from '../streetIcons/harbourCranes';
import { PLAY_PLACES } from '../playPlaces';
import { SLOOP_SPOTS, sloopFleet, sloopFleetSteps } from '../streetIcons/rentalSloops';
import { IconSoup, offsetFrom, yawOf, type IconArrays, type V } from '../streetIcons/soup';
import { paintMooringSigns, signUv } from './mooringSigns';
import { dockSignUv, paintDockSigns } from './dockSigns';
import { CRUISE_DOCKS, dockModel, dockModelSteps, type CruiseDock } from '../streetIcons/cruiseDocks';
import { urlParams } from '../urlParams';
import { PixelRelease, paintedTexture, releasesPixels } from '../rendererShared/pixelRelease';

const W = () => globalThis as any;
/** Cranes stand over the flat harbour like the turbines; a stall is street furniture. */
/** What a frame may give to a model made in steps. */
const STEP_MS = 2;
export const CRANE_RANGE_M = 3000, STALL_RANGE_M = 450, MOORING_RANGE_M = 700, LETTERS_RANGE_M = 900, SLOOPS_RANGE_M = 450, DOCK_RANGE_M = 500, PLAY_RANGE_M = 320, LIZARD_RANGE_M = 300, MIN_ZOOM = 13;
/** How often what is near reads its ground again, s. */
const STAND_EVERY_S = 0.25;
type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> }; matchMedia?: (q: string) => { matches: boolean } };
const on = (flag: string, env: string): boolean => {
  const g = globalThis as G;
  return urlParams(g.location?.search ?? '').get(flag) !== '0' && g.process?.env?.[env] !== '0';
};
export const harbourCranesOn = (): boolean => on('harbourCranes', 'HARBOUR_CRANES');
export const fishStallsOn = (): boolean => on('fishStalls', 'FISH_STALLS');
export const cruiseMooringsOn = (): boolean => on('cruiseMoorings', 'CRUISE_MOORINGS');
export const rentalSloopsOn = (): boolean => on('rentalSloops', 'RENTAL_SLOOPS');
export const cityLettersOn = (): boolean => on('cityLetters', 'CITY_LETTERS');
export const lizardsOn = (): boolean => on('lizards', 'LIZARDS');
export const playPlacesOn = (): boolean => on('playPlaces', 'PLAY_PLACES');
export const iconStepsOn = (): boolean => on('iconSteps', 'ICON_STEPS');
export function iconPrewarmOn(
  search = (globalThis as G).location?.search ?? '',
  touch = !!(globalThis as G).matchMedia?.('(pointer: coarse)')?.matches,
): boolean {
  const raw = urlParams(search).get('iconPrewarm');
  if (raw === '0' || (globalThis as G).process?.env?.ICON_PREWARM === '0') return false;
  if (raw === '1') return true;
  return touch;
}
export const iconAsyncOn = (): boolean => on('iconAsync', 'ICON_ASYNC');
export function iconSignScale(search = (globalThis as G).location?.search ?? '', touch = !!(globalThis as G).matchMedia?.('(pointer: coarse)')?.matches): number {
  const raw = urlParams(search).get('iconSignScale');
  if (raw !== null && raw !== '') {
    const n = Number(raw);
    if (Number.isFinite(n) && n > 0 && n <= 2) return n;
  }
  return touch ? 0.5 : 1;
}

/** A stall's level is the pavement its customers stand on: behind it is often the canal, where the relief falls away. */
export function stallFoot(s: FishStall): [number, number] {
  const a = s.bearing * Math.PI / 180, d = s.depth / 2 + 0.6;
  return offsetFrom(s.at[1], s.at[0], Math.sin(a) * d, Math.cos(a) * d);
}

/** A point in the boat's own frame: metres towards the bow, metres to starboard. */
export function mooringPoint(m: CruiseMooring, along: number, starboard: number): [number, number] {
  const a = m.bearing * Math.PI / 180, s = Math.sin(a), c = Math.cos(a);
  return offsetFrom(m.at[1], m.at[0], along * s + starboard * c, along * c - starboard * s);
}

type GroundBase = (p: [number, number]) => number | null | undefined;
interface Built { group: any; moving: any; motion: CraneMotion | null; triangles: number }
interface Icon { id: string; at: [number, number]; /** Where its ground is read. */ foot: [number, number]; yaw: number; range: number; phase: number; /** Lies on the water, not the ground. */ afloat?: boolean; /** A model too large for one frame, made a few milliseconds at a time in place of `build`. */ steps?: Generator<void, Built>; makeSteps?: () => Generator<void, Built>; build(): Built; built: Built | null; /** Its ground's height has been read. */ known?: boolean; nearNow?: boolean }

export class StreetIconLayer {
  readonly debug = { icons: 0, built: 0, drawn: 0, triangles: 0 };
  private readonly scene: any; private readonly transform: any; private readonly origin: any; private readonly scale: number;
  private unregister: (() => void) | null;
  private pixels = new PixelRelease(releasesPixels());
  private icons: Icon[] = []; private material: any = null; private signs: any = null; private glass: any = null; private cutoutPrimer: any = null; private cutoutPrimerTex: any = null; private readonly mooringSigns = new Map<string, any>();
  private suspended = false; private groundBase: GroundBase | null = null; private waterBase: GroundBase | null = null; private stoodAt = -Infinity;
  private asyncTimer: ReturnType<typeof setTimeout> | null = null;
  private asyncBusy = false;
  private activeIcon: Icon | null = null;

  constructor(private readonly cameraMap: any, private readonly mercator: any, private readonly opts: { sharedFrame?: any; rider?: () => [number, number] | null } = {}) {
    const { THREE } = W().CanalRecallThree;
    this.scene = new THREE.Group(); this.scene.name = 'street-icons';
    this.origin = mercator.MercatorCoordinate.fromLngLat([4.9, 52.37], 0); this.scale = this.origin.meterInMercatorCoordinateUnits();
    this.transform = new THREE.Matrix4().makeTranslation(this.origin.x, this.origin.y, this.origin.z).scale(new THREE.Vector3(this.scale, -this.scale, this.scale));
    this.unregister = opts.sharedFrame?.register('street-icons', {
      root: this.scene, lateRoot: () => this.scene, mercatorFromLocal: () => this.transform.elements,
      onAttach: (frame: any) => { this.prewarmShaders(frame); },
      onContextRestored: (frame: any) => {
        this.pixels.restore();
        this.prewarmShaders(frame);
        for (const i of this.icons) if (i.built) {
          let freed = false;
          i.built.group.traverse((o: any) => { if (o.geometry?.userData?.shapesReleased) freed = true; });
          if (freed) {
            this.scene.remove(i.built.group);
            i.built.group.traverse((o: any) => o.geometry?.dispose());
            i.built = null; i.steps = undefined; i.known = false;
          }
        }
      },
      beforeRender: (ctx: any) => !this.suspended && ctx.zoom >= MIN_ZOOM && this.update(performance.now() / 1000) > 0,
    }, { order: 35 }) ?? null;
  }

  /** Pre-compile the cutout (`alphaTest: 0.5`) and vertex-colour StreetIconLayer programs behind the loading screen and keep a live reference so Three.js never `gl.deleteProgram`s the cutout shader before the rider reaches Damrak / Leidseplein. */
  private prewarmShaders(frame: any): void {
    if (!frame?.compile || !iconPrewarmOn()) return;
    const { THREE } = W().CanalRecallThree;
    if (!THREE) return;
    this.material ??= new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75, metalness: 0, vertexColors: true });
    if (!this.cutoutPrimerTex) {
      this.cutoutPrimerTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
      this.cutoutPrimerTex.colorSpace = THREE.SRGBColorSpace;
      this.cutoutPrimerTex.needsUpdate = true;
    }
    this.cutoutPrimer ??= new THREE.MeshStandardMaterial({ map: this.cutoutPrimerTex, roughness: 0.7, metalness: 0, alphaTest: 0.5 });
    const receive = !!this.opts.sharedFrame;
    const colorGeo = new THREE.BufferGeometry();
    colorGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    colorGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
    colorGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(9), 3));
    const uvGeo = new THREE.BufferGeometry();
    uvGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    uvGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
    uvGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2));
    const group = new THREE.Group();
    const mSolid = new THREE.Mesh(colorGeo, this.material); mSolid.castShadow = false; mSolid.receiveShadow = receive;
    const mCutout = new THREE.Mesh(uvGeo, this.cutoutPrimer); mCutout.castShadow = false; mCutout.receiveShadow = false;
    group.add(mSolid, mCutout);
    try { frame.compile(group); }
    finally { colorGeo.dispose(); uvGeo.dispose(); }
  }

  load(extractPath: string): void {
    if (!extractPath.endsWith('/amsterdam')) return;
    const stepped = iconStepsOn();
    if (harbourCranesOn()) HARBOUR_CRANES.forEach((c, i) => this.icons.push({
      id: c.id, at: c.at, foot: c.at, yaw: yawOf(c.bearing), range: CRANE_RANGE_M, phase: (i * 0.37) % 1, built: null,
      ...(stepped ? { makeSteps: () => this.craneSteps(c) } : {}),
      build: () => { const m = craneModel(c); return this.assemble(c.id, m.still, m.moving, m.motion); },
    }));
    // A stall's own frame has its counter on +y, a quarter turn from +x.
    if (fishStallsOn()) FISH_STALLS.forEach((s, i) => this.icons.push({
      id: s.id, at: s.at, foot: stallFoot(s), yaw: yawOf(s.bearing) - Math.PI / 2, range: STALL_RANGE_M, phase: 0, built: null,
      ...(stepped ? { makeSteps: () => this.fishStallSteps(s, i) } : {}),
      build: () => { const b = this.assemble(s.id, stallModel(s), null, null), sign = this.sign(s, i); if (sign) b.group.add(sign); return b; },
    }));
    if (cruiseMooringsOn()) for (const m of CRUISE_MOORINGS) {
      const add = (part: string, at: [number, number], foot: [number, number], model: () => MooringPart, afloat = false) => {
        const id = `${m.id}/${part}`;
        this.icons.push({
          id, at, foot, yaw: yawOf(m.bearing), range: MOORING_RANGE_M, phase: 0, afloat, built: null,
          ...(stepped ? { makeSteps: () => this.mooringPartSteps(id, m, model) } : {}),
          build: () => this.mooringPart(id, m, model()),
        });
      };
      const quay = mooringPoint(m, m.jetty.gate, m.jetty.quay + 1.2), booth = mooringPoint(m, ...m.booth);
      add('boat', m.at, m.at, cruiseBoat, true); add('jetty', m.at, quay, () => cruiseJetty(m)); add('booth', booth, booth, cruiseBooth);
    }
    if (cruiseMooringsOn()) for (const d of CRUISE_DOCKS) {
      const at: [number, number] = [d.at[0], d.at[1]], [e, n] = d.boats[0].bow, near = offsetFrom(at[1], at[0], e, n);
      this.icons.push({
        id: d.id, at, foot: near, yaw: 0, range: DOCK_RANGE_M, phase: 0, afloat: true, built: null,
        ...(stepped ? { makeSteps: () => this.dockSteps(d) } : {}),
        build: () => this.dock(d),
      });
    }
    if (rentalSloopsOn()) for (const s of SLOOP_SPOTS) this.icons.push({
      id: s.id, at: s.at, foot: s.at, yaw: 0, range: SLOOPS_RANGE_M, phase: 0, afloat: true, built: null,
      ...(stepped ? { makeSteps: () => this.sloopSteps(s.id, s) } : {}),
      build: () => this.assemble(s.id, sloopFleet(s), null, null),
    });
    if (cityLettersOn()) this.icons.push({
      id: CITY_LETTERS.id, at: CITY_LETTERS.at, foot: CITY_LETTERS.at, yaw: yawOf(CITY_LETTERS.bearing), range: LETTERS_RANGE_M, phase: 0, built: null,
      ...(stepped ? { makeSteps: () => this.simpleSteps(CITY_LETTERS.id, cityLetters) } : {}),
      build: () => this.assemble(CITY_LETTERS.id, cityLetters(), null, null),
    });
    if (lizardsOn()) this.icons.push({
      id: LIZARD_BED.id, at: LIZARD_BED.at, foot: LIZARD_BED.at, yaw: 0, range: LIZARD_RANGE_M, phase: 0, built: null,
      makeSteps: () => this.lizardSteps(),
      build: () => { throw Error('built in steps'); },
    });
    if (playPlacesOn()) for (const p of PLAY_PLACES) for (const part of p.parts) {
      const at = offsetFrom(p.origin[0], p.origin[1], ...part.foot), id = `${p.id}/${part.id}`;
      this.icons.push({
        id, at, foot: at, yaw: part.yaw ?? 0, range: PLAY_RANGE_M, phase: 0, built: null,
        ...(stepped ? { makeSteps: () => this.simpleSteps(id, () => { const b = new IconSoup(); part.build(b); return b.done(); }) } : {}),
        build: () => { const b = new IconSoup(); part.build(b); return this.assemble(id, b.done(), null, null); },
      });
    }
    this.debug.icons = this.icons.length;
    this.cameraMap.triggerRepaint?.();
  }
  /** Register boxes a stall or a farm's own model replaces, to hide. */
  hiddenPands(): string[] {
    if (!this.icons.length) return [];
    return [...(fishStallsOn() ? FISH_STALLS.flatMap(s => s.pand ? [s.pand] : []) : []), ...(playPlacesOn() ? PLAY_PLACES.flatMap(p => p.pands) : []), ...(cruiseMooringsOn() ? CRUISE_DOCKS.flatMap(d => d.pands) : [])];
  }
  setGroundBase(fn: GroundBase | null, water: GroundBase | null = null): void { this.groundBase = fn; this.waterBase = water; this.refreshGroundBases(); }
  /** Stand every built icon on the ground known under it; one whose ground has not loaded keeps the height it had. */
  refreshGroundBases(): void { for (const i of this.icons) if (i.built) this.stand(i); }
  setSuspended(v: boolean): void { this.suspended = !!v; }
  private stopAsyncBuild(): void {
    if (this.asyncTimer != null) { clearTimeout(this.asyncTimer); this.asyncTimer = null; }
    if (this.asyncBusy) { this.asyncBusy = false; this.cameraMap?.busy?.(false); }
    this.activeIcon = null;
  }
  remove(): void {
    this.stopAsyncBuild();
    this.unregister?.(); this.unregister = null;
    for (const i of this.icons) if (i.built) { this.scene.remove(i.built.group); i.built.group.traverse((o: any) => o.geometry?.dispose()); }
    this.icons = []; this.material?.dispose(); this.signs?.map?.dispose(); this.signs?.dispose(); this.glass?.dispose(); this.cutoutPrimer?.dispose(); this.cutoutPrimerTex?.dispose(); for (const s of this.mooringSigns.values()) { s?.map?.dispose(); s?.dispose(); }
    this.mooringSigns.clear(); this.pixels = new PixelRelease(releasesPixels()); this.material = this.signs = this.glass = this.cutoutPrimer = this.cutoutPrimerTex = null;
  }

  private scheduleAsyncSlice(): void {
    if (this.asyncTimer != null) return;
    if (!this.asyncBusy) { this.asyncBusy = true; this.cameraMap?.busy?.(true); }
    this.asyncTimer = setTimeout(() => {
      this.asyncTimer = null;
      this.runAsyncSlice();
    }, 0);
  }

  private runAsyncSlice(): void {
    if (this.suspended || !this.icons.length) { this.stopAsyncBuild(); return; }
    let target = this.activeIcon;
    if (!target || target.built || !target.nearNow) {
      target = null;
      for (const i of this.icons) if (i.nearNow && !i.built) { target = i; break; }
      this.activeIcon = target;
    }
    if (!target) { this.stopAsyncBuild(); return; }
    const built = this.make(target);
    if (built) {
      target.built = built;
      this.scene.add(built.group);
      this.place(target);
      this.debug.built++;
      this.activeIcon = null;
      this.cameraMap.triggerRepaint?.();
    }
    // Continue slicing on subsequent macrotasks if more near icons remain unbuilt.
    for (const i of this.icons) {
      if (i.nearNow && !i.built) { this.scheduleAsyncSlice(); return; }
    }
    this.stopAsyncBuild();
  }

  /** Show what is in range, building off-frame while riding (or inline when ?iconAsync=0 / headless), and move the working cranes. */
  update(seconds: number): number {
    const v = this.opts.rider?.() ?? (() => { const c = this.cameraMap.getCenter?.(); return c ? [c.lng, c.lat] as [number, number] : null; })();
    let drawn = 0, triangles = 0, building = false, wantsAsync = false;
    const asyncBuild = iconAsyncOn() && typeof setTimeout === 'function' && !!this.opts.sharedFrame;
    // The ground's own news comes late (the buildings re-base first, in slices, and each new piece of relief starts them
    // again), so after a jump or on a slow machine a playground stood at the canal streets' level: half a metre into the
    // grass on the Zeeburgerdijk. Few things are near at a time, so each reads its own ground.
    const restand = seconds - this.stoodAt >= STAND_EVERY_S || seconds < this.stoodAt;
    if (restand) this.stoodAt = seconds;
    for (const i of this.icons) {
      const near = !!v && Math.hypot((i.at[0] - v[0]) * 111320 * Math.cos(i.at[1] * Math.PI / 180), (i.at[1] - v[1]) * 111250) <= i.range;
      i.nearNow = near;
      if (near && !i.built) {
        if (asyncBuild) {
          wantsAsync = true;
        } else if (!building) {
          building = true; i.built = this.make(i);
          if (i.built) { this.scene.add(i.built.group); this.place(i); this.debug.built++; }
        }
      }
      if (!i.built) continue;
      if (near && restand) this.stand(i);
      // Nothing is shown at a guessed height while its ground is still loading (rendererShared/knownGround.ts).
      i.built.group.visible = near && (!this.groundBase || !!i.known);
      if (!i.built.group.visible) continue;
      drawn++; triangles += i.built.triangles;
      if (i.built.moving && i.built.motion) { const m = craneAt(i.built.motion, seconds, i.phase); i.built.moving.rotation.z = m.turn; i.built.moving.position.x = m.x; }
    }
    if (wantsAsync) this.scheduleAsyncSlice();
    if (building) this.cameraMap.triggerRepaint?.();
    Object.assign(this.debug, { drawn, triangles });
    return drawn;
  }
  /** The model, or null while a stepped one still has parts to make. */
  private make(i: Icon): Built | null {
    if (!i.steps && i.makeSteps) i.steps = i.makeSteps();
    if (!i.steps) return i.build();
    for (const until = performance.now() + STEP_MS; ;) {
      const r = i.steps.next();
      if (r.done) { i.steps = undefined; return r.value; }
      if (performance.now() >= until) return null;
    }
  }
  private *craneSteps(c: Crane): Generator<void, Built> {
    const m = craneModel(c);
    yield;
    return this.assemble(c.id, m.still, m.moving, m.motion);
  }
  private *lizardSteps(): Generator<void, Built> {
    const gen = lizardGardenSteps();
    for (;;) {
      const r = gen.next();
      if (r.done) { yield; return this.assemble(LIZARD_BED.id, r.value, null, null); }
      yield;
    }
  }
  private *sloopSteps(id: string, spot: (typeof SLOOP_SPOTS)[number]): Generator<void, Built> {
    const gen = sloopFleetSteps(spot);
    for (;;) {
      const r = gen.next();
      if (r.done) { yield; return this.assemble(id, r.value, null, null); }
      yield;
    }
  }
  private *simpleSteps(id: string, model: () => IconArrays): Generator<void, Built> {
    const arrays = model();
    yield;
    return this.assemble(id, arrays, null, null);
  }
  private *fishStallSteps(s: FishStall, row: number): Generator<void, Built> {
    const arrays = stallModel(s);
    yield;
    const b = this.assemble(s.id, arrays, null, null);
    yield;
    const sign = this.sign(s, row);
    if (sign) b.group.add(sign);
    return b;
  }
  private *mooringPartSteps(id: string, m: CruiseMooring, model: () => MooringPart): Generator<void, Built> {
    const part = model();
    yield;
    const b = this.assemble(id, part.solid, null, null);
    yield;
    this.pane(b, id, part.glass);
    if (part.lettering.length) {
      yield;
      const signs = this.lettering(id, m, part.lettering);
      if (signs) b.group.add(signs);
    }
    return b;
  }
  private *dockSteps(d: CruiseDock): Generator<void, Built> {
    const gen = dockModelSteps(d);
    let m;
    for (;;) {
      const r = gen.next();
      if (r.done) { m = r.value; break; }
      yield;
    }
    yield;
    const b = this.assemble(d.id, m.solid, null, null);
    yield;
    this.pane(b, d.id, m.glass);
    if (m.signs.length) {
      yield;
      const signScale = iconSignScale();
      const signs = this.letteredMesh(d.id, `dock/${d.operator}`, doc => paintDockSigns(doc, d.operator, signScale), m.signs.map(f => ({ corners: f.corners, uv: dockSignUv(d.operator, f.face) })));
      if (signs) b.group.add(signs);
    }
    return b;
  }
  private place(i: Icon): void {
    const p = this.mercator.MercatorCoordinate.fromLngLat(i.at, 0), g = i.built!.group;
    g.position.set((p.x - this.origin.x) / this.scale, -(p.y - this.origin.y) / this.scale, RIDE_BASE_LIFT_M); g.rotation.z = i.yaw;
    this.stand(i);
  }
  private stand(i: Icon): void {
    const h = (i.afloat ? this.waterBase : this.groundBase)?.(i.foot);
    if (h !== undefined && h !== null && Number.isFinite(h)) { i.built!.group.position.z = h + (i.afloat ? 0 : RIDE_BASE_LIFT_M); i.known = true; }
  }
  private releaseIconGeometry(g: any): any {
    if (!g.boundingSphere) g.computeBoundingSphere();
    if (!releasesPixels() || new URLSearchParams(W().location?.search ?? '').get('iconShapes') === '1') return g;
    for (const attr of [...Object.values(g.attributes || {}), ...(g.index ? [g.index] : [])] as any[]) {
      if (!attr || attr.isInterleavedBufferAttribute) continue;
      attr.onUpload(function (this: any) {
        if (!this.array?.length) return;
        this.array = new this.array.constructor(0);
        g.userData.shapesReleased = true;
      });
    }
    return g;
  }
  private assemble(id: string, still: IconArrays, moving: IconArrays | null, motion: CraneMotion | null): Built {
    const { THREE } = W().CanalRecallThree;
    this.material ??= new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75, metalness: 0, vertexColors: true });
    const mesh = (a: IconArrays, name: string) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(a.positions, 3)); g.setAttribute('color', new THREE.BufferAttribute(a.colours, 3));
      if (a.normals) g.setAttribute('normal', new THREE.BufferAttribute(a.normals, 3)); else g.computeVertexNormals();
      this.releaseIconGeometry(g);
      const m = new THREE.Mesh(g, this.material); m.name = `street-icons/${name}`; m.castShadow = false; m.receiveShadow = !!this.opts.sharedFrame;
      return m;
    };
    const group = new THREE.Group(); group.name = id; group.add(mesh(still, id));
    const mover = moving ? mesh(moving, `${id}/moving`) : null;
    if (mover) group.add(mover);
    return { group, moving: mover, motion, triangles: still.triangles + (moving?.triangles ?? 0) };
  }
  /** The stall's name on its board: one shared sheet of names, one row a stall. */
  private sign(s: FishStall, row: number): any {
    const { THREE } = W().CanalRecallThree, doc = W().document;
    if (!doc?.createElement) return null;
    const H = 96, wide = 704, rows = FISH_STALLS.length;
    if (!this.signs) {
      const signScale = iconSignScale();
      const map = paintedTexture(THREE, this.pixels, () => {
        const canvas = doc.createElement('canvas');
        canvas.width = Math.max(1, Math.round(wide * signScale));
        canvas.height = Math.max(1, Math.round(H * rows * signScale));
        const c = canvas.getContext('2d'); if (!c) return null;
        if (signScale !== 1) c.scale(signScale, signScale);
        FISH_STALLS.forEach((f, k) => {
          const y = k * H, r = signRect(f), px = Math.min(wide, H * r.width / r.height);
          c.fillStyle = '#fbfaf5'; c.fillRect(0, y, wide, H);
          for (const x of [0, px - 62]) ['#cf3b36', '#ffffff', '#2b5aa6'].forEach((hex, i) => { c.fillStyle = hex; c.fillRect(x, y + i * H / 3, 62, H / 3); });
          c.fillStyle = f.letters; c.textAlign = 'center'; c.textBaseline = 'middle';
          let size = 66; do { c.font = `italic 700 ${size}px Georgia, "Times New Roman", serif`; size -= 2; } while (c.measureText(f.name).width > px - 156 && size > 20);
          c.fillText(f.name, px / 2, y + H / 2 + 3);
        });
        return canvas;
      }); if (!map) return null;
      map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
      this.signs = new THREE.MeshStandardMaterial({ map, roughness: 0.7, metalness: 0 });
    }
    const r = signRect(s), u = Math.min(1, H * r.width / r.height / wide), v1 = 1 - row / rows, v0 = 1 - (row + 1) / rows, g = new THREE.BufferGeometry();
    // Seen from +y, the reader's left is +x.
    const [l, q, z0, z1] = [r.width / 2, -r.width / 2, r.z - r.height / 2, r.z + r.height / 2];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([l, r.y, z0, q, r.y, z0, q, r.y, z1, l, r.y, z0, q, r.y, z1, l, r.y, z1]), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, v0, u, v0, u, v1, 0, v0, u, v1, 0, v1]), 2)); g.computeVertexNormals();
    this.releaseIconGeometry(g);
    const m = new THREE.Mesh(g, this.signs); m.name = `street-icons/${s.id}/sign`; m.frustumCulled = false;
    return m;
  }
  private mooringPart(id: string, m: CruiseMooring, part: MooringPart): Built {
    const b = this.assemble(id, part.solid, null, null); this.pane(b, id, part.glass);
    const signs = this.lettering(id, m, part.lettering); if (signs) b.group.add(signs);
    return b;
  }
  private pane(b: Built, id: string, glass: IconArrays | null): void {
    if (!glass) return;
    const { THREE } = W().CanalRecallThree;
    this.glass ??= new THREE.MeshStandardMaterial({ roughness: 0.2, metalness: 0, vertexColors: true, transparent: true, opacity: 0.38, depthWrite: false });
    const pane = this.assemble(`${id}/glass`, glass, null, null).group.children[0];
    pane.material = this.glass; b.group.add(pane); b.triangles += glass.triangles;
  }
  /** A cruise company's landing: planks, cabins, signs and boats as one still piece on the water. */
  private dock(d: CruiseDock): Built {
    const signScale = iconSignScale();
    const m = dockModel(d), b = this.assemble(d.id, m.solid, null, null); this.pane(b, d.id, m.glass);
    const signs = this.letteredMesh(d.id, `dock/${d.operator}`, doc => paintDockSigns(doc, d.operator, signScale), m.signs.map(f => ({ corners: f.corners, uv: dockSignUv(d.operator, f.face) }))); if (signs) b.group.add(signs);
    return b;
  }
  private lettering(id: string, m: CruiseMooring, faces: Lettering[]): any { const signScale = iconSignScale(); return this.letteredMesh(id, m.operator, doc => paintMooringSigns(doc, m.operator, signScale), faces.map(f => ({ corners: f.corners, uv: signUv(f.face) }))); }
  /** Lettered rectangles reading from one painted sheet, kept by `key`. */
  private letteredMesh(id: string, key: string, paint: (doc: any) => any, faces: { corners: V[]; uv: [number, number][] }[]): any {
    const { THREE } = W().CanalRecallThree, doc = W().document;
    if (!doc?.createElement || !faces.length) return null;
    if (!this.mooringSigns.has(key)) {
      const map = paintedTexture(THREE, this.pixels, () => paint(doc)); if (!map) return null;
      map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
      this.mooringSigns.set(key, new THREE.MeshStandardMaterial({ map, roughness: 0.7, metalness: 0, alphaTest: 0.5 }));
    }
    const order = [0, 1, 2, 0, 2, 3], g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(faces.flatMap(f => order.flatMap(k => f.corners[k]))), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(faces.flatMap(f => order.flatMap(k => f.uv[k]))), 2)); g.computeVertexNormals();
    this.releaseIconGeometry(g);
    const mesh = new THREE.Mesh(g, this.mooringSigns.get(key)); mesh.name = `street-icons/${id}/lettering`; mesh.frustumCulled = false;
    return mesh;
  }
}
