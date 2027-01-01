// The first-person bike (engine/bikeHud.ts) as three.js objects: its own scene, camera and the rig's sun and sky,
// drawn after the world over a cleared depth buffer, so no wall or tram ever cuts into the bars. Two meshes, one
// material: 2 draw calls, ~650 triangles. Created on the first first-person frame only; `?bikeHud=0` never makes it.
// On the water the same layer draws the skipper's boat instead (engine/boatHud.ts, `kind: 'boat'`): hull and console
// at true size round the eye, and the wheel turning with the steer; 2 draw calls, ~1k triangles.

import { BOAT_HUD_WHEEL_AXIS, BOAT_HUD_WHEEL_HUB, BOAT_HUD_WHEEL_TURN, boatHudGeometry } from './boatHud';
import { bagDropM, BIKE_HUD_BAGS, BIKE_HUD_BAR_FROM_EYE, BIKE_HUD_PUSH, BIKE_HUD_STEER_AXIS, bikeCargoGeometry, bikeHudGeometry, bikeHudLayout, enuToBody, type MeshArrays } from './bikeHud';

export interface BikeHudFrame {
  /** What the rider is on: the bike's bars (default) or the boat's helm. */
  kind?: 'bike' | 'boat';
  /** The world camera's vertical fov, degrees, and the drawing buffer's size. */
  fovDeg: number;
  width: number;
  height: number;
  /** The body (bike heading) bearing, degrees, and the head look on top of it (yaw right +, down +), degrees. */
  bodyBearingDeg: number;
  lookYawDeg: number;
  lookDownDeg: number;
  /** A delivery shift's crate and the bags in it; null or absent: no crate. */
  cargo?: number | null;
  steer: number;
  lean: number;
  bobM: number;
}

/** The world's light rig, read live each frame (sun direction ENU, colours and intensities). */
export interface RigLike { toSun: readonly number[]; sun: any; sky: any }

export class BikeHudLayer {
  private readonly scene: any;
  private readonly camera: any;
  private readonly rig: any;
  private readonly anchor: any;
  private readonly leanPivot: any;
  private readonly steerGroup: any;
  private readonly sun: any;
  private readonly sky: any;
  private readonly material: any;
  private readonly meshes: any[] = [];
  private readonly mesh: (a: MeshArrays) => any;
  private layoutKey = '';
  private anchorAt: readonly number[] = BIKE_HUD_BAR_FROM_EYE;
  private boat: { root: any; wheel: any; tilt: any } | null = null;
  private readonly zAxis: any;
  private readonly steerAxis: any;
  /** Draw calls and triangles of the last draw (diagnostics, the spec reads them). */
  last = { calls: 0, triangles: 0, ms: 0 };

  constructor(private readonly THREE: any) {
    const g = bikeHudGeometry();
    this.zAxis = new THREE.Vector3(0, 0, 1);
    this.steerAxis = new THREE.Vector3(...BIKE_HUD_STEER_AXIS);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(65, 1, 0.02, 10);
    this.camera.rotation.order = 'YXZ';
    this.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 });
    const mesh = this.mesh = (a: MeshArrays) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(a.positions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(a.normals, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(a.colors, 3));
      const m = new THREE.Mesh(geo, this.material);
      m.name = 'bike-hud';
      m.frustumCulled = false;
      this.meshes.push(m);
      return m;
    };
    // eye (rig: lift) -> bar centre (anchor: scale, bob) -> lean pivot -> frame + steer group.
    this.rig = new THREE.Group();
    this.anchor = new THREE.Group();
    this.leanPivot = new THREE.Group();
    this.steerGroup = new THREE.Group();
    this.steerGroup.add(mesh(g.steer));
    this.leanPivot.add(mesh(g.frame), this.steerGroup);
    this.anchor.add(this.leanPivot);
    this.rig.add(this.anchor);
    this.scene.add(this.rig);
    this.sky = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
    this.sky.position.set(0, 1, 0);
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.scene.add(this.sky, this.sun, this.sun.target);
  }

  private cargo: { root: any; bags: Array<{ mesh: any; since: number }> } | null = null;
  /** The crate on the bars and its bags, made for the first shift; a bag added drops in, one handed over is gone. */
  private stepCargo(count: number | null | undefined): void {
    if (count == null) { if (this.cargo) this.cargo.root.visible = false; return; }
    if (!this.cargo) {
      const g = bikeCargoGeometry(), root = new this.THREE.Group();
      root.add(this.mesh(g.crate));
      const bags = BIKE_HUD_BAGS.map(() => { const mesh = this.mesh(g.bag); mesh.visible = false; root.add(mesh); return { mesh, since: 0 }; });
      this.steerGroup.add(root);
      this.cargo = { root, bags };
    }
    const now = performance.now();
    this.cargo.root.visible = true;
    let added = 0;
    this.cargo.bags.forEach((bag, i) => {
      const on = i < count;
      // Bags put in together land one after the other.
      if (on && !bag.mesh.visible) bag.since = now + 400 + 260 * added++;
      bag.mesh.visible = on;
      const [x, y, z] = BIKE_HUD_BAGS[i];
      bag.mesh.position.set(x, y + bagDropM((now - bag.since) / 1000), z);
      bag.mesh.rotation.y = (i - 1.5) * 0.12;
    });
  }

  /** The boat's hull and wheel, made on the first boat frame. */
  private boatRig(): { root: any; wheel: any; tilt: any } {
    if (this.boat) return this.boat;
    const THREE = this.THREE, g = boatHudGeometry();
    const root = new THREE.Group(), tilt = new THREE.Group(), wheel = new THREE.Group();
    root.add(this.mesh(g.hull));
    // hub (tilt: +z onto the wheel axis) -> wheel (turns about its own z).
    tilt.position.set(...BOAT_HUD_WHEEL_HUB);
    tilt.quaternion.setFromUnitVectors(this.zAxis, new THREE.Vector3(...BOAT_HUD_WHEEL_AXIS));
    wheel.add(this.mesh(g.wheel));
    tilt.add(wheel);
    root.add(tilt);
    this.scene.add(root);
    return (this.boat = { root, wheel, tilt });
  }

  draw(renderer: any, frame: BikeHudFrame, light: RigLike | null): void {
    const t0 = performance.now();
    const aspect = frame.width / Math.max(1, frame.height);
    const onBoat = frame.kind === 'boat';
    this.rig.visible = !onBoat;
    if (this.boat) this.boat.root.visible = onBoat;
    if (!onBoat) this.stepCargo(frame.cargo);
    const key = `${frame.fovDeg.toFixed(2)}|${aspect.toFixed(4)}`;
    if (key !== this.layoutKey) {
      this.layoutKey = key;
      const layout = bikeHudLayout(frame.fovDeg, aspect);
      this.rig.rotation.x = layout.liftRad;
      this.anchor.scale.setScalar(layout.scale);
      this.anchorAt = layout.anchor;
      this.camera.fov = frame.fovDeg; this.camera.aspect = aspect; this.camera.updateProjectionMatrix();
    }
    // The boat: the helm turns with the steer (a held key turns the wheel, as the bars).
    if (onBoat) this.boatRig().wheel.rotation.z = frame.steer * BOAT_HUD_WHEEL_TURN;
    this.anchor.position.set(this.anchorAt[0], this.anchorAt[1] + frame.bobM * BIKE_HUD_PUSH, this.anchorAt[2]);
    // Lean: roll about the bike's long axis through the ground under the bars (~1 m down), so the bars tip and slide.
    // (+lean: a right turn; the top tips to the rider's right, a negative turn about +z.)
    this.leanPivot.rotation.set(0, 0, -frame.lean);
    this.leanPivot.position.set(0, 1, 0).applyAxisAngle(this.zAxis, -frame.lean);
    this.leanPivot.position.y -= 1;
    this.steerGroup.quaternion.setFromAxisAngle(this.steerAxis, frame.steer);
    this.camera.rotation.set(-frame.lookDownDeg * Math.PI / 180, -frame.lookYawDeg * Math.PI / 180, 0);
    if (light) {
      const d = enuToBody(light.toSun, frame.bodyBearingDeg);
      this.sun.position.set(d[0] * 10, d[1] * 10, d[2] * 10);
      this.sun.color.copy(light.sun.color); this.sun.intensity = light.sun.intensity;
      this.sky.color.copy(light.sky.color); this.sky.groundColor.copy(light.sky.groundColor); this.sky.intensity = light.sky.intensity;
    }
    this.scene.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);
    const info = renderer.info?.render, c0 = info?.calls ?? 0, tr0 = info?.triangles ?? 0;
    renderer.resetState?.();
    renderer.setRenderTarget?.(null);
    renderer.setViewport?.(0, 0, frame.width, frame.height);
    renderer.clearDepth?.();
    const shadowNeeds = renderer.shadowMap?.needsUpdate;
    if (renderer.shadowMap) renderer.shadowMap.needsUpdate = false;
    try { renderer.render(this.scene, this.camera); } finally { if (renderer.shadowMap) renderer.shadowMap.needsUpdate = shadowNeeds; }
    this.last = { calls: (info?.calls ?? 0) - c0, triangles: (info?.triangles ?? 0) - tr0, ms: performance.now() - t0 };
  }

  /** Pre-compile the HUD's own material against its scene and lights through SharedFrame.compile so the first FPS frame never links a shader. */
  prewarm(frame: { compile?(object: any, pass?: any, scene?: any, camera?: any): void } | null | undefined): void {
    frame?.compile?.(this.scene, 'overlay', this.scene, this.camera);
  }

  dispose(): void {
    for (const m of this.meshes) m.geometry.dispose();
    this.material.dispose();
  }
}
