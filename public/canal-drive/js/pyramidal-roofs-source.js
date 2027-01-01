/**
 * Draw OSM `roof:shape=pyramidal` caps that fill-extrusions cannot.
 *
 * Walls stop at the eaves; this layer draws the cone to the apex. Placement
 * matches the photoreal custom layer: local metres as east/north/up, then
 * translate × scale(s, −s, s) into mercator. GLTF landmarks still use
 * rotateX(π/2) because those assets are Y-up; applying that here stood the
 * Waag cones on edge.
 */
import {
  eavesHeightM,
  effectiveRoofHeightM,
  pyramidalRoofMesh,
  wantsPyramidalRoof,
} from '../../../src/canalRecall/pyramidalRoof.ts';
import { capsMergeOn, mergeCaps } from '../../../src/canalRecall/engine/capsMerge.ts';

const { THREE } = window.CanalRecallThree;

function outerRing(geometry) {
  if (!geometry || !geometry.coordinates) return null;
  if (geometry.type === 'Polygon') return geometry.coordinates[0];
  if (geometry.type === 'MultiPolygon') return geometry.coordinates[0] && geometry.coordinates[0][0];
  return null;
}

function parseColour(hex, fallback = 0x708090) {
  if (typeof hex !== 'string' || !/^#?[0-9a-fA-F]{6}$/.test(hex)) return fallback;
  return Number.parseInt(hex.replace('#', ''), 16);
}

/** Local metres relative to the footprint centroid: [east, north, up]. */
function localPositions(vertices, originLng, originLat) {
  const metresPerDegLat = 111320;
  const metresPerDegLng = 111320 * Math.cos(originLat * Math.PI / 180);
  const positions = new Float32Array(vertices.length * 3);
  for (let i = 0; i < vertices.length; i++) {
    const { lng, lat, altM } = vertices[i];
    const o = i * 3;
    positions[o] = (lng - originLng) * metresPerDegLng;
    positions[o + 1] = (lat - originLat) * metresPerDegLat;
    positions[o + 2] = altM;
  }
  return positions;
}

/**
 * East/north/up metres → mercator.
 *
 * Same as the Google photoreal layer: x is east, z is altitude, and the
 * negative Y scale is the north-to-south mercator flip. `rotateX(π/2)` is for
 * Y-up GLTF, not for this mesh — it swapped north and up and stood the cones
 * on edge (the shards through the Waag's turrets).
 */
function mercatorTransform(maplibregl, lng, lat) {
  const coordinate = maplibregl.MercatorCoordinate.fromLngLat([lng, lat], 0);
  const units = coordinate.meterInMercatorCoordinateUnits();
  return new THREE.Matrix4()
    .makeTranslation(coordinate.x, coordinate.y, coordinate.z)
    .scale(new THREE.Vector3(units, -units, units));
}

export class PyramidalRoofs {
  constructor(map, maplibregl, options = {}) {
    this.map = map;
    this.maplibregl = maplibregl;
    // Caps live in a Mercator-space root of the page's one three.js frame (one draw pass for all of them, lit by
    // its rig). Without a frame (headless checks) the root is built but drawn by nobody.
    this.sharedFrame = options.sharedFrame || null;
    this.enabled = true;
    this._entries = [];
    this._hiddenIds = new Set();
    this._hiddenReasons = new Map([['surveyed-envelope', new Set(map._surveyedEnvelopeRoofIds || [])]]);
    this._sharedRoot = new THREE.Group();
    this._sharedRoot.name = 'osm-pyramidal-roofs';
    // One draw for every visible cap (src/canalRecall/engine/capsMerge.ts; `?capsMerge=0` draws a mesh each).
    this._merge = capsMergeOn();
    this._mergeDirty = false;
    this._merged = null;
    this.sharedFrame?.register('pyramidal-roofs', {
      root: this._sharedRoot,
      beforeRender: () => {
        this._warmProgram();
        if (this._merge && this._mergeDirty) this._rebuildMerged();
        return this.enabled && (this._merge ? !!this._merged : this._entries.length > 0);
      },
      revision: () => this._hiddenRevision,
    }, { order: options.sharedOrder ?? 40 });
    map._pyramidalRoofs = this;
    this.setHiddenReason('surveyed-envelope', map._surveyedEnvelopeRoofIds || []);
  }

  setEnabled(enabled) {
    this.enabled = !!enabled;
    this.map.triggerRepaint();
  }

  // Loaded landmark models also replace these separately rendered roof cones.
  // Toggle visibility without disposing and rebuilding every roof on each model load.
  setHidden(ids) {
    this.setHiddenReason('landmarks', ids);
  }

  setHiddenReason(reason, ids) {
    this._hiddenReasons.set(reason, new Set([...ids].map(String)));
    const nextHidden = new Set();
    for (const values of this._hiddenReasons.values()) for (const id of values) nextHidden.add(id);
    this._hiddenIds = nextHidden;
    let visChanged = false;
    for (const entry of this._entries) {
      const want = !entry.ids.some(id => nextHidden.has(id));
      if (entry.mesh.visible !== want) { entry.mesh.visible = want; visChanged = true; }
    }
    if (!visChanged && this._merged !== null) return;
    this._hiddenRevision = (this._hiddenRevision || 0) + 1;
    this._mergeDirty = true;
    this.map.triggerRepaint();
  }

  // Caps are kept per feature object between calls: the streamer hands over the whole resident set on every tile
  // flush, and rebuilding (and re-uploading) every cap each time was ~3 ms of that flush's frame (lane
  // hitch-tiles-publish 2026-11-30). A feature object's cap never changes, so a kept one is the one a rebuild makes.
  setFeatures(features) {
    // `?tilesPublish=0` (src/canalRecall/segmentedGrouping.ts): rebuild every cap, as before.
    this._keepCaps ??= (() => { try { return globalThis.__canalRecallTilesPublish !== false && !/[?&]tilesPublish=0\b/.test(globalThis.location?.search || ''); } catch { return true; } })();
    if (!this._keepCaps || !this._capOf) this._capOf = new WeakMap();
    const capOf = this._capOf;
    const used = new Set();
    const entries = [];
    for (const feature of features || []) {
      let entry = capOf.get(feature);
      if (entry === undefined || entry?.disposed) capOf.set(feature, entry = this._buildEntry(feature));
      if (!entry) continue;
      // The same feature twice in one list draws twice, as before: the second gets a cap of its own (not remembered).
      if (used.has(entry)) entry = this._buildEntry(feature);
      used.add(entry);
      entry.mesh.visible = !entry.ids.some(id => this._hiddenIds.has(id));
      entries.push(entry);
    }
    for (const entry of this._entries) if (!used.has(entry)) this._disposeEntry(entry);
    if (!this._keepCaps) this._capOf = null;
    // Re-adding moves a kept holder to the end: the root's children end in the new list's order, as a rebuild left them.
    if (!this._merge) for (const entry of entries) this._sharedRoot.add(entry.holder);
    this._entries = entries;
    this._mergeDirty = true;
    this.debugCount = entries.length;
    this.debugRadii = entries.map(entry => entry.mesh.geometry.boundingSphere?.radius ?? null);
    this.map.triggerRepaint();
  }

  /** One feature's cap (mesh in its Mercator holder, not yet in the root), or null when it has none. */
  _buildEntry(feature) {
    {
      const props = feature.properties || {};
      if (!wantsPyramidalRoof(props)) return null;
      const ring = outerRing(feature.geometry)?.map(point => [Number(point[0]), Number(point[1])]);
      if (!ring || ring.length < 4) return null;
      // Skip clipped tile leftovers: a real turret is a few metres across.
      // A tile-boundary slice is a long sliver whose centroid fan looks like
      // a shard through the Waag.
      let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
      for (const [lng, lat] of ring) {
        if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
        minLng = Math.min(minLng, lng); maxLng = Math.max(maxLng, lng);
        minLat = Math.min(minLat, lat); maxLat = Math.max(maxLat, lat);
      }
      const widthM = (maxLng - minLng) * 111320 * Math.cos(minLat * Math.PI / 180);
      const heightM = (maxLat - minLat) * 111320;
      if (!(widthM > 0.5) || !(heightM > 0.5) || widthM > 40 || heightM > 40) return null;
      const height = Number(props.height);
      const roofHeight = effectiveRoofHeightM(props);
      const eaves = eavesHeightM(height, roofHeight);
      const meshData = pyramidalRoofMesh({
        ring,
        apexHeightM: height,
        eavesHeightM: eaves + 0.05,
        colour: props.roofColour || props.colour || '#708090',
      });
      if (!meshData) return null;
      const positions = localPositions(meshData.vertices, meshData.originLng, meshData.originLat);
      let maxRadius = 0;
      for (let i = 1; i < meshData.vertices.length; i++) {
        const o = i * 3;
        maxRadius = Math.max(maxRadius, Math.hypot(positions[o], positions[o + 1]));
      }
      if (maxRadius < 0.4 || maxRadius > 25) return null;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        'position',
        new THREE.BufferAttribute(positions, 3),
      );
      geometry.setIndex(new THREE.Uint16BufferAttribute(meshData.indices, 1));
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      // Lit inside the shared frame, like the facade roofs around it.
      const material = new THREE.MeshStandardMaterial({ color: parseColour(meshData.colour), side: THREE.DoubleSide, roughness: 0.9, metalness: 0, flatShading: true });
      const mesh = new THREE.Mesh(geometry, material);
      const ids = [props.osmId, props.id].filter(id => id != null).map(String);
      mesh.visible = !ids.some(id => this._hiddenIds.has(id));
      mesh.frustumCulled = false;
      const transform = mercatorTransform(this.maplibregl, meshData.originLng, meshData.originLat);
      const coordinate = this.maplibregl.MercatorCoordinate.fromLngLat([meshData.originLng, meshData.originLat], 0);
      const linear = new THREE.Color(parseColour(meshData.colour));
      const holder = new THREE.Group();
      holder.matrixAutoUpdate = false;
      holder.matrix.copy(transform);
      holder.add(mesh);
      this.sharedFrame?.constructor.setShadows(mesh, true, true);
      return {
        mesh,
        holder,
        transform,
        mergePart: { positions, indices: meshData.indices, colour: [linear.r, linear.g, linear.b], origin: [coordinate.x, coordinate.y, coordinate.z], units: coordinate.meterInMercatorCoordinateUnits() },
        id: props.osmId || props.id || null,
        ids,
        maxRadius,
      };
    }
  }

  // Every cap shares one program (the material differs only in colour). Each setFeatures disposes the old caps, and
  // three deletes a program no material uses, so the next batch linked it again inside a frame (P4 counters gate,
  // #129: an iPad-profile ride linked it 10+ s in). One never-drawn anchor, compiled off the frame through the shared
  // frame's compileAsync on its first draw, holds the program for the session.
  _warmProgram() {
    if (this._programAnchor || typeof this.sharedFrame?.compileAsync !== 'function' || !this.sharedFrame.renderer || this.sharedFrame.coverPaused) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9), 3));
    geometry.setIndex(new THREE.Uint16BufferAttribute([0, 1, 2], 1));
    // The merged caps draw with vertex colours: the anchor holds that program (and only that one) when merging.
    if (this._merge) geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(9), 3));
    const anchor = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9, metalness: 0, flatShading: true, vertexColors: this._merge }));
    this.sharedFrame.constructor.setShadows(anchor, true, true);
    this._programAnchor = anchor;
    this.sharedFrame.compileAsync(anchor);
  }

  /** The visible caps as one mesh (one draw, one shadow draw), rebuilt when the caps or the hidden set change. */
  _rebuildMerged() {
    this._mergeDirty = false;
    if (this._merged) {
      this._merged.holder.parent?.remove(this._merged.holder);
      this._merged.mesh.geometry.dispose();
      this._merged = null;
    }
    const merged = mergeCaps(this._entries.filter(entry => entry.mesh.visible).map(entry => entry.mergePart));
    if (!merged) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(merged.positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(merged.colours, 3));
    geometry.setIndex(new THREE.BufferAttribute(merged.indices, 1));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    this._mergedMaterial ??= new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9, metalness: 0, flatShading: true, vertexColors: true });
    const mesh = new THREE.Mesh(geometry, this._mergedMaterial);
    mesh.name = 'pyramidal-caps';
    mesh.frustumCulled = false;
    const holder = new THREE.Group();
    holder.matrixAutoUpdate = false;
    holder.matrix.makeTranslation(merged.origin[0], merged.origin[1], merged.origin[2]).scale(new THREE.Vector3(merged.units, -merged.units, merged.units));
    holder.add(mesh);
    this.sharedFrame?.constructor.setShadows(mesh, true, true);
    this._sharedRoot.add(holder);
    this._merged = { mesh, holder, triangles: merged.triangles };
    this._hiddenRevision = (this._hiddenRevision || 0) + 1;
  }

  _disposeEntry(entry) {
    entry.disposed = true;
    entry.holder?.parent?.remove(entry.holder);
    entry.mesh.geometry.dispose();
    entry.mesh.material.dispose();
  }

  _disposeEntries() {
    for (const entry of this._entries) this._disposeEntry(entry);
    this._entries = [];
  }
}

window.CanalRecallPyramidalRoofs = { PyramidalRoofs, eavesHeightM, effectiveRoofHeightM, wantsPyramidalRoof };
