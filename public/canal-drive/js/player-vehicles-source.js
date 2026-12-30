// three.js is shared across the 3D bundles — see three-runtime-source.js.
import { multiplyMat4, projectLocalBox } from '../../../src/canalRecall/game/vehicleScreenBox.ts';
import { bikeLeanFromTurn } from '../../../src/canalRecall/drive/steerModel.ts';
import { mergeRigidParts, vehicleMergeOn } from '../../../src/canalRecall/engine/rigidMerge.ts';

const { THREE, GLTFLoader, MeshoptDecoder } = window.CanalRecallThree;

const assetUrl = path => new URL(path, window.location.href).href;

// The chase bicycle is the omafiets, without its optional rear child seat.
// Other bikes (pink city bike, Swapfiets) are kept only for bike-preview.html.
const BIKE_MODEL_URL = assetUrl('./omafiets-runtime.glb');

const BOAT_MODEL_URL = assetUrl('./canal-boat-runtime.glb');
/** Demo chase mesh for transit mode — GVB metro 51 lookalike from mini-amsterdam-3d. */
const TRANSIT_MODEL_URL = assetUrl('./gvb-metro-51-runtime.glb');

/**
 * Chase mode sees the world from tens of metres up. A literal-size bicycle
 * disappears there, so the grounded model is scaled as a world-space game
 * piece rather than reverting to a screen-space icon. The boat is a far bigger
 * object seen over open water, so it needs much less exaggeration.
 */
const BIKE_GAME_SCALE = 4.5;
const BOAT_GAME_SCALE = 1.5;
/** Metro car is ~6 m long; exaggerate more than boat so it reads cartoony at chase altitude. */
const TRANSIT_GAME_SCALE = 3.4;

/**
 * Measured off each model, not assumed. The authored omafiets points its blue
 * front tyre along native +X. The canal sloop's
 * bow is on -X — its transom and motor bracket are the squared-off +X end — so
 * it still takes Math.PI. That boat value is exactly what `boat-model.spec.ts`
 * pins, because a boat sailing stern-first looks very nearly right in a still.
 */
const BIKE_HEADING_OFFSET = 0;
const BOAT_HEADING_OFFSET = Math.PI;
/** Metro-51 source is long on +X; same convention as the bike. Flip to Math.PI if playtests show it reverse. */
const TRANSIT_HEADING_OFFSET = 0;

/** Radians of bar travel at full lock — a bicycle, not a shopping trolley. */
const MAX_STEER = 0.42;
// Omafiets is authored straight: `Lenker` is upright (+Y), wheel axles are +Z.
const AUTHORED_STEER_OFFSET = 0;
const STEER_EASING = 0.18;
/** Lean into the turn the bike is making (bikeLeanFromTurn in
 *  src/canalRecall/drive/steerModel.ts: atan(v·ω/g), capped at 0.34 rad),
 *  eased at 9/s. Until 2026-11-01 the lean came from the raw steer key, so a
 *  tap flopped the bike to the full 0.34 rad at once, and the roll sign put
 *  it on the outside of the turn (#129, user's screenshot). */
const LEAN_RATE = 9;
const WHEEL_RADIUS_M = 0.35;
/** The world scale the game uses; kept local so the bundle stays standalone. */
const PIXELS_PER_METER_FALLBACK = 3;
/** How far the boat heels into a turn, and how lazily it gets there. */
const MAX_HEEL = 0.16;
const HEEL_EASING = 0.05;

/**
 * Paint a single-primitive boat mesh like a canal sloep. Height is the only
 * reliable cue on this asset: the outer hull sits low, the benches and cockpit
 * rise into the open cockpit, and the gunwale is the thin top rim.
 */
function paintBoatMesh(geometry, hull, seat, gunwale) {
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const span = Math.max(1e-6, max.y - min.y);
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  const mixed = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const t = (position.getY(i) - min.y) / span;
    if (t < 0.42) mixed.copy(hull);
    else if (t < 0.78) mixed.copy(hull).lerp(seat, (t - 0.42) / 0.36);
    else mixed.copy(seat).lerp(gunwale, Math.min(1, (t - 0.78) / 0.22));
    colors[i * 3] = mixed.r;
    colors[i * 3 + 1] = mixed.g;
    colors[i * 3 + 2] = mixed.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

// Y-up omafiets: steer about vertical (+Y), roll wheels about the axle (+Z).
const STEER_AXIS = new THREE.Vector3(0, 1, 0);
const WHEEL_AXIS = new THREE.Vector3(0, 0, 1);
const SCRATCH_QUAT = new THREE.Quaternion();

/**
 * The shared MapLibre custom-layer scaffold. Both vehicles load a GLB, ground
 * it, and are drawn in world space with the map's pitch, bearing and depth.
 * They differ in the model, which way its nose points, and what moves — so
 * that is all a subclass supplies.
 */
class Vehicle3D {
  constructor(map, maplibregl, options) {
    this.map = map;
    this.maplibregl = maplibregl;
    this.options = options;
    this.ready = false;
    this.visible = false;
    this.lngLat = null;
    this.angle = 0;
    this.parts = {};
    this._scene = null;
    this._modelRoot = null;
    this.altitudeM = 0.22;
    /** Nose-up pitch (radians) on a bridge ramp; visual only (see elevation/). */
    this.surfacePitch = 0;
    /** Set per frame by the game for the camera zoom; see vehicleZoomScale.ts. */
    this.zoomScale = 1;
    /** CSS-pixel box of the drawn mesh, updated each frame it draws; null otherwise. */
    this.screenBox = null;
    this._localBox = null;
    // Draw in the shared frame's overlay pass, which runs last in the frame (so the x-ray still sees every
    // building's depth) and is lit by the same rig as the city. No frame: nothing to draw into.
    this.sharedFrame = map._canalSharedFrame || null;
    if (this.sharedFrame) this._attachShared();
  }

  _attachShared() {
    const { id, modelUrl } = this.options;
    this._scene = new THREE.Group();
    this._scene.name = id;
    this._occlusionMaterial = this._makeOcclusionMaterial();
    const order = { 'player-bike-3d': 100, 'player-ferry-3d': 110, 'player-boat-3d': 120, 'player-transit-3d': 130 }[id] ?? 100;
    this.sharedFrame.register(id, {
      root: this._scene,
      onAttach: frame => { this._renderer = frame.renderer; this._loadModel(modelUrl); },
      onContextRestored: frame => { this._renderer = frame.renderer; },
      beforeRender: (ctx) => {
        if (!this.ready || !this.visible || !this.lngLat || !this._modelRoot) { this.screenBox = null; return false; }
        // The drawn pose is taken when the rounded pose key changes, not every render: a rider at rest creeps
        // ~1e-5 px a frame and the wheel and lean ease below the key's rounding, so a redraw of a still frame put
        // the model on different pixels (#129 render on change). Anything that changes the key is drawn at once.
        const key = this._poseKey();
        if (key !== this._renderedKey || !this._drawn) { this._renderedKey = key; this._drawn = this._poseState(); this._xformDirty = true; }
        this._modelRoot.scale.setScalar(this.options.gameScale * this.viewportScale() * (this._drawn.zoomScale || 1));
        this._pose(this._modelRoot);
        const xform = (!this._xformDirty && this._xformMat) ? this._xformMat : (this._xformDirty = false, this._transform());
        if (ctx && ctx.clipFromWorld && ctx.worldFromMercator) {
          const cfm = multiplyMat4(ctx.clipFromWorld.elements, ctx.worldFromMercator.elements, this._clipFromMercator ??= new Float64Array(16));
          this._updateScreenBox(cfm, xform.elements);
        }
        // No repaint from here: drawing asked for the next frame forever, so a still ride redrew at the display
        // rate (#129 render on change). `update` asks when the pose moved.
        return true;
      },
      mercatorFromLocal: () => ((!this._xformDirty && this._xformMat) ? this._xformMat : (this._xformDirty = false, this._transform())).elements,
      // The x-ray is drawn by twins in this root (see `addXrayTwins`): the overlay pass is one render. The frame's
      // override pass (one more full render per vehicle) is kept only for the A/B switch `setXrayTwins(false)`.
      xrayMaterial: () => (this._xrayTwins ? null : this._occlusionMaterial),
    }, { pass: 'overlay', order });
  }

  /** A second depth pass paints only model fragments that failed the normal
   *  pass because nearer map geometry covered them. The bike stays
   *  depth-correct in the open, while a building turns it into a restrained
   *  cartoon x-ray instead of making the whole city glassy. */
  _makeOcclusionMaterial() {
    if (this.options.occlusionColor == null) return null;
    return new THREE.MeshBasicMaterial({
      color: this.options.occlusionColor,
      opacity: 0.82,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      depthFunc: THREE.GreaterDepth,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
  }

  /** What `_transform` and `_pose` draw (see beforeRender); subclasses add their animated parts. */
  _poseState() {
    return { lngLat: this.lngLat, angle: this.angle, altitudeM: this.altitudeM, surfacePitch: this.surfacePitch, zoomScale: this.zoomScale };
  }

  /** Model → Mercator for this frame's position, heading and ramp pitch (the drawn pose once there is one). */
  _transform() {
    const d = this._drawn || this;
    const coordinate = this.maplibregl.MercatorCoordinate.fromLngLat(
      d.lngLat,
      Number.isFinite(d.altitudeM) ? d.altitudeM : 0.22,
    );
    const units = coordinate.meterInMercatorCoordinateUnits();
    const out = (this._xformMat ??= new THREE.Matrix4());
    const rot = (this._xformRot ??= new THREE.Matrix4());
    const scl = (this._xformScale ??= new THREE.Vector3());
    return out
      .makeTranslation(coordinate.x, coordinate.y, coordinate.z)
      .scale(scl.set(units, -units, units))
      .multiply(rot.makeRotationZ(this.options.headingOffset - d.angle))
      // In the Z-up map frame, negative Y rotation raises native +X (the bike's nose).
      .multiply(rot.makeRotationY(-(d.surfacePitch || 0)))
      .multiply(rot.makeRotationX(Math.PI / 2));
  }

  /**
   * The mesh's CSS-pixel box this frame (`screenBox`, null while not drawn), from its local bounds, scale and
   * pose transform under the frame's clip-from-Mercator matrix. The START tag keeps off it (vehicleScreenBox.ts).
   */
  /**
   * The map's container element, asked once: it is the same element for the map's life, and asking the CameraMap shim
   * every frame was its last per-frame call from this bundle (P5 B6, 29 calls/s).
   */
  _container() {
    return this._containerEl || (this._containerEl = (this.map.getContainer && this.map.getContainer()) || null);
  }

  _updateScreenBox(clipFromMercator, localElements = this._transform().elements) {
    const box = this._localBox;
    const container = this._container();
    if (!box || !container) { this.screenBox = null; return; }
    const clipFromLocal = multiplyMat4(clipFromMercator, localElements, this._clipFromLocal ??= new Float64Array(16));
    this.screenBox = projectLocalBox(clipFromLocal, box.min, box.max, this._modelRoot.scale.x, container.clientWidth, container.clientHeight);
  }

  setAltitude(metres) {
    const value = Number(metres);
    this.altitudeM = Number.isFinite(value) ? value : 0.22;
  }

  setSurfacePose(metres, pitch) {
    this.setAltitude(metres);
    this.surfacePitch = Number.isFinite(pitch) ? pitch : 0;
  }

  update(lngLat, angle, visible) {
    this.lngLat = lngLat;
    this.angle = angle || 0;
    this.visible = !!visible;
    if (!this.visible) this.screenBox = null;
    this._repaintOnChange();
  }

  /**
   * What the drawn vehicle depends on, rounded below a pixel: unchanged means the last frame still shows it. The
   * game calls `update` every frame; only a change asks for a repaint (#129 render on change).
   */
  _poseKey() {
    if (!this.visible) return 'hidden';
    const p = this.lngLat, lng = Array.isArray(p) ? p[0] : p?.lng, lat = Array.isArray(p) ? p[1] : p?.lat;
    const r = (v, d) => (Number.isFinite(v) ? v.toFixed(d) : '-');
    return `${r(lng, 8)},${r(lat, 8)},${r(this.angle, 4)},${this.visible ? 1 : 0},${r(this.altitudeM, 3)},${r(this.surfacePitch, 4)},${r(this.zoomScale, 4)},${this.ready ? 1 : 0}`;
  }

  _repaintOnChange() {
    const key = this._poseKey();
    if (key === this._drawnKey) return;
    this._drawnKey = key;
    this.map.triggerRepaint();
  }

  /** Extra scale for the window size; 1 unless the vehicle opts in. */
  viewportScale() {
    const reference = this.options.viewportReferencePx;
    if (!reference) return 1;
    const container = this._container();
    const shortSide = container ? Math.min(container.clientWidth, container.clientHeight) : 0;
    if (!(shortSide > 0)) return 1;
    return Math.max(1, Math.min(this.options.viewportMaxScale || 1, shortSide / reference));
  }

  /** Subclasses pose their moving parts here; a hull has none by default. */
  _pose() {}

  /** Subclasses claim named nodes here, once the model has loaded. */
  _bind() {}

  _mountGltf(gltf) {
    const { gameScale, normaliseTo, widthScale = 1 } = this.options;
    const imported = gltf.scene;
    const bounds = new THREE.Box3().setFromObject(imported);
    const size = bounds.getSize(new THREE.Vector3());
    const uniform = normaliseTo / Math.max(size.x, size.z, 0.001);
    imported.scale.set(uniform, uniform, uniform * widthScale);
    imported.updateMatrixWorld(true);
    const scaledBounds = new THREE.Box3().setFromObject(imported);
    const scaledCenter = scaledBounds.getCenter(new THREE.Vector3());
    imported.position.set(-scaledCenter.x, -scaledBounds.min.y, -scaledCenter.z);

    const presentationMeshes = [];
    imported.traverse(child => {
      const materialNames = (Array.isArray(child.material) ? child.material : [child.material])
        .filter(Boolean).map(material => material.name || '').join(' ');
      if (/shadow/i.test(`${child.name || ''} ${materialNames}`)) {
        presentationMeshes.push(child);
        return;
      }
      if (!child.isMesh) return;
      child.castShadow = false;
      child.receiveShadow = false;
    });
    for (const child of presentationMeshes) child.parent?.remove(child);

    imported.traverse(child => {
      if (!child.isMesh || !child.material) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const mat of mats) {
        if (!mat) continue;
        mat.side = THREE.DoubleSide;
        mat.transparent = false;
        mat.depthWrite = true;
      }
    });

    if (this._modelRoot && this._scene) {
      this._scene.remove(this._modelRoot);
    }
    // The x-ray as a twin of each mesh in the same scene, so one render draws both (legacy layer and shared frame).
    // Articulated vehicles (the bike) merge to a mesh per (rigid part, material) and one x-ray twin per part
    // (src/canalRecall/engine/rigidMerge.ts, `?vehicleMerge=0` keeps the GLB's meshes): bound first, so the parts are
    // found by name and a hidden part (the child seat) stays out of the merge.
    const rigidParts = this.options.rigidParts && vehicleMergeOn() ? this.options.rigidParts : null;
    if (rigidParts) {
      this._bind(imported);
      const merged = mergeRigidParts(THREE, imported, rigidParts);
      this._twins = this._occlusionMaterial ? addSilhouetteTwins(merged, this._occlusionMaterial) : [];
    } else {
      this._twins = this._occlusionMaterial ? addXrayTwins(imported, this._occlusionMaterial) : [];
    }
    this._xrayTwins = this._twins.length > 0;
    const model = new THREE.Group();
    model.add(imported);
    // Bounds in the model frame (before the per-frame game scale): what `_updateScreenBox` projects.
    model.updateMatrixWorld(true);
    const local = new THREE.Box3().setFromObject(imported);
    this._localBox = { min: [local.min.x, local.min.y, local.min.z], max: [local.max.x, local.max.y, local.max.z] };
    if (!rigidParts) this._bind(imported);
    model.scale.setScalar(gameScale);
    this._scene.add(model);
    this._modelRoot = model;
    this.model = model;
    this._precompile();
    this.ready = true;
    this.map.triggerRepaint();
  }

  /** Compile the model's shaders (and the x-ray's) and upload its textures now, while the ride is
   *  still loading, instead of on the first frame the vehicle is visible. */
  _precompile() {
    if (!this.sharedFrame?.compile || !this._scene) return;
    const hidden = [];
    this._scene.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    try { this.sharedFrame.compile(this._scene, 'overlay'); }
    finally { for (const o of hidden) o.visible = false; }
    const renderer = this.sharedFrame.renderer;
    let initTex = typeof renderer?.initTexture === 'function';
    if (initTex) {
      try { initTex = new URLSearchParams(window.location?.search ?? '').get('prewarmVehicleTextures') !== '0'; } catch { /* default on */ }
    }
    if (initTex) {
      const seen = new Set();
      this._scene.traverse(o => {
        if (!o.isMesh || !o.material) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          for (const v of Object.values(m || {})) {
            if (v?.isTexture && !seen.has(v)) { seen.add(v); try { renderer.initTexture(v); } catch { /* context unavailable */ } }
          }
        }
      });
    }
  }

  /**
   * Diagnostics (A/B in one page): x-ray twins (default) or, in the shared frame, its override pass as before
   * 2026-10-14 (transparent override material, one more render per vehicle). Returns the mode now in force.
   */
  setXrayTwins(on) {
    const material = this._occlusionMaterial;
    if (!material || !this._twins?.length) return false;
    this._xrayTwins = !!on || !this.sharedFrame;
    for (const twin of this._twins) twin.visible = this._xrayTwins;
    xrayBlending(material, this._xrayTwins);
    this.map.triggerRepaint();
    return this._xrayTwins;
  }

  _loadModel(url) {
    if (!this._scene) return;
    this.ready = false;
    const loader = new GLTFLoader();
    if (MeshoptDecoder) loader.setMeshoptDecoder(MeshoptDecoder);
    const { label } = this.options;
    loader.load(
      url,
      gltf => this._mountGltf(gltf),
      undefined,
      error => console.warn(`3D ${label} unavailable; retaining canvas marker.`, error),
    );
  }
}

/**
 * The x-ray look as part of the scene instead of a second render with an
 * override material. Each mesh gets a twin sharing its geometry and the
 * occlusion material, made opaque-list: same colour, opacity, depth test
 * (GreaterDepth, no depth write) and both sides, blended with the same
 * factors as three's NormalBlending (straight alpha) through CustomBlending,
 * which three still blends on an opaque material and does not force to
 * alpha 1. Being opaque, the twins sort by renderOrder ahead of every model
 * mesh (all opaque: `_mountGltf` sets `transparent = false`), so the depth
 * buffer they test holds only the map's depth, as in the old first pass.
 * Children of their mesh: they follow its pose and its visibility.
 */
function addXrayTwins(root, material) {
  // In place: nothing else uses it, and tests toggle it (bike-xray.spec colorWrite).
  xrayBlending(material, true);
  const twins = [];
  const meshes = [];
  root.traverse(child => { if (child.isMesh && !child.isSkinnedMesh) meshes.push(child); });
  for (const mesh of meshes) {
    const twin = new THREE.Mesh(mesh.geometry, material);
    twin.name = `${mesh.name || 'mesh'}/xray`;
    twin.renderOrder = -1e6;
    twin.frustumCulled = mesh.frustumCulled;
    twin.castShadow = twin.receiveShadow = false;
    twin.raycast = () => {};
    mesh.add(twin);
    twins.push(twin);
  }
  return twins;
}

/** addXrayTwins for a merged model: one twin per rigid part, its silhouette (every material's triangles) in the part's frame. */
function addSilhouetteTwins(parts, material) {
  xrayBlending(material, true);
  return parts.map(({ node, silhouette }) => {
    const twin = new THREE.Mesh(silhouette, material);
    twin.name = `${node.name || 'part'}/xray`;
    twin.renderOrder = -1e6;
    twin.castShadow = twin.receiveShadow = false;
    twin.raycast = () => {};
    node.add(twin);
    return twin;
  });
}

/** Twin (opaque list, straight-alpha CustomBlending) or override (transparent, NormalBlending) blending of the x-ray. */
function xrayBlending(material, twin) {
  material.transparent = !twin;
  material.blending = twin ? THREE.CustomBlending : THREE.NormalBlending;
  material.blendEquation = THREE.AddEquation;
  material.blendSrc = THREE.SrcAlphaFactor;
  material.blendDst = THREE.OneMinusSrcAlphaFactor;
  material.blendEquationAlpha = twin ? THREE.AddEquation : null;
  material.blendSrcAlpha = twin ? THREE.OneFactor : null;
  material.blendDstAlpha = twin ? THREE.OneMinusSrcAlphaFactor : null;
  material.needsUpdate = true;
}

export class PlayerBike3D extends Vehicle3D {
  constructor(map, maplibregl) {
    super(map, maplibregl, {
      id: 'player-bike-3d',
      modelUrl: BIKE_MODEL_URL,
      label: 'bicycle',
      gameScale: BIKE_GAME_SCALE,
      headingOffset: BIKE_HEADING_OFFSET,
      normaliseTo: 2.15,
      widthScale: 1.35,
      occlusionColor: 0xffd21f,
      rigidParts: ['Lenker', 'RadVorn', 'RadHinten'],
    });
    this.steerAngle = 0;
    this.wheelSpin = 0;
  }

  // Named `Lenker` / `RadVorn` / `RadHinten` empties. Missing parts must not
  // throw — chase mode still needs the grounded bicycle if a rebuild drops a node.
  _bind(imported) {
    this.parts = {
      steer: imported.getObjectByName('Lenker') || null,
      frontWheel: imported.getObjectByName('RadVorn') || null,
      rearWheel: imported.getObjectByName('RadHinten') || null,
      babySeat: imported.getObjectByName('BabySeat') || null,
    };
    for (const part of Object.values(this.parts)) {
      if (part && part.quaternion) part.userData.restQuaternion = part.quaternion.clone();
    }
    if (this.parts.steer && AUTHORED_STEER_OFFSET) {
      this.parts.steer.userData.restQuaternion
        .multiply(SCRATCH_QUAT.setFromAxisAngle(STEER_AXIS, AUTHORED_STEER_OFFSET));
    }
    // The omafiets GLB carries an optional child seat; the game never shows it.
    if (this.parts.babySeat) this.parts.babySeat.visible = false;
  }

  update(lngLat, angle, visible, steerInput = 0, distancePx = 0) {
    super.update(lngLat, angle, visible);
    // Keyboard/right-pad: +1 = turn right. With the bike facing +X and steer
    // about +Y, a positive angle yaws the fork toward +Z (the bike's left).
    // Negate so the bars and front wheel follow the turn the rider asked for.
    const target = -Math.max(-1, Math.min(1, steerInput || 0)) * MAX_STEER;
    this.steerAngle += (target - this.steerAngle) * STEER_EASING;
    this.wheelSpin = (distancePx || 0) / (PIXELS_PER_METER_FALLBACK * WHEEL_RADIUS_M);
    // Speed from the odometer and the yaw rate from the heading, so the lean
    // needs nothing new from the game and follows the turn actually made.
    const now = performance.now();
    const seconds = this._leanAt ? Math.min(0.25, (now - this._leanAt) / 1000) : 0;
    this._leanAt = now;
    const heading = this.angle || 0;
    if (seconds > 0) {
      const speed = Math.abs((distancePx || 0) - (this._leanDistance || 0)) / seconds;
      let turned = heading - (this._leanHeading ?? heading);
      turned = Math.atan2(Math.sin(turned), Math.cos(turned));
      const target = bikeLeanFromTurn(speed, turned / seconds);
      this.lean = (this.lean || 0) + (target - (this.lean || 0)) * (1 - Math.exp(-LEAN_RATE * seconds));
    }
    this._leanDistance = distancePx || 0;
    this._leanHeading = heading;
    this._repaintOnChange();
  }

  _poseKey() {
    const base = super._poseKey();
    return base === 'hidden' ? base : `${base}|${(this.steerAngle || 0).toFixed(4)},${(this.lean || 0).toFixed(4)},${(this.wheelSpin || 0).toFixed(2)}`;
  }

  _poseState() { return { ...super._poseState(), steerAngle: this.steerAngle, lean: this.lean, wheelSpin: this.wheelSpin }; }

  _pose(model) {
    const d = this._drawn || this;
    // Roll about the bike's long axis (+X) into the turn: +lean is a right
    // turn and +Z is the rider's right (nose +X, up +Y), so a positive roll
    // about +X tips the top toward +Z. (The boat's heel leans out of it.)
    if (model) {
      model.rotation.set(0, 0, 0);
      model.rotateX(d.lean || 0);
    }
    const { steer, frontWheel, rearWheel } = this.parts;
    if (steer) {
      steer.quaternion.copy(steer.userData.restQuaternion)
        .multiply(SCRATCH_QUAT.setFromAxisAngle(STEER_AXIS, d.steerAngle));
    }
    for (const wheel of [frontWheel, rearWheel]) {
      if (!wheel) continue;
      wheel.quaternion.copy(wheel.userData.restQuaternion)
        .multiply(SCRATCH_QUAT.setFromAxisAngle(WHEEL_AXIS, d.wheelSpin));
    }
  }
}

export class PlayerBoat3D extends Vehicle3D {
  constructor(map, maplibregl) {
    super(map, maplibregl, {
      id: 'player-boat-3d', modelUrl: BOAT_MODEL_URL, label: 'boat model',
      gameScale: BOAT_GAME_SCALE, headingOffset: BOAT_HEADING_OFFSET, normaliseTo: 6,
    });
    this.heel = 0;
  }

  // A hull has no steering geometry to turn, so the turn has to be legible in
  // the whole boat: it leans out of the corner and rights itself slowly, which
  // is what reads as "on the water" rather than "sliding on ice".
  update(lngLat, angle, visible, steerInput = 0) {
    super.update(lngLat, angle, visible);
    const target = Math.max(-1, Math.min(1, steerInput || 0)) * MAX_HEEL;
    this.heel += (target - this.heel) * HEEL_EASING;
    this._repaintOnChange();
  }

  _poseKey() { const base = super._poseKey(); return base === 'hidden' ? base : `${base}|${(this.heel || 0).toFixed(4)}`; }

  // The model is raw geometry: no normals, no materials, no textures — one
  // mesh, one primitive. Without normals glTF requires flat shading; without
  // a material every face is default white. Both are cheaper to supply here
  // than to ship. Colour is painted by height so the same mesh reads as a
  // classic Amsterdam rental sloep (dark green hull, cream seats) instead of
  // bare aluminium. A multi-material swap would need a new GLB.
  _bind(imported) {
    const hull = new THREE.Color(0x1a3d34);
    const seat = new THREE.Color(0xe8dcc4);
    const gunwale = new THREE.Color(0xf4efe4);
    const paint = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.48, metalness: 0.08, vertexColors: true,
    });
    imported.traverse((child) => {
      if (!child.isMesh) return;
      if (!child.geometry.getAttribute('normal')) child.geometry.computeVertexNormals();
      paintBoatMesh(child.geometry, hull, seat, gunwale);
      child.material = paint;
    });
  }

  _poseState() { return { ...super._poseState(), heel: this.heel }; }

  _pose(model) {
    model.rotation.set(0, 0, 0);
    model.rotateX((this._drawn || this).heel);
  }
}

/**
 * Transit chase vehicle. Rigid hull (no bellows animation) — demo stand-in
 * using the GVB metro 51 mesh. Look-only; no wheel spin yet.
 */
export class PlayerTransit3D extends Vehicle3D {
  constructor(map, maplibregl) {
    super(map, maplibregl, {
      id: 'player-transit-3d',
      modelUrl: TRANSIT_MODEL_URL,
      label: 'transit model',
      gameScale: TRANSIT_GAME_SCALE,
      headingOffset: TRANSIT_HEADING_OFFSET,
      normaliseTo: 6.1,
    });
  }
}

/** Double-ended IJ ferry at its real street-scene scale. */
export class PlayerFerry3D extends Vehicle3D {
  constructor(map, maplibregl) {
    super(map, maplibregl, {
      id: 'player-ferry-3d', modelUrl: assetUrl('./gvb-ferry-runtime.glb'),
      label: 'IJ ferry', gameScale: 1, headingOffset: 0, normaliseTo: 33,
    });
  }
}
