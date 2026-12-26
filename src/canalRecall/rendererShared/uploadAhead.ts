// Sends finished meshes to the graphics card before they first come into view, so the page can drop its copy.
//
// Ground, houses and landmarks free their arrays once the card has them (`onUpload`), but three.js uploads a mesh only
// when the frustum first meets it. Everything behind the rider therefore stayed in the page: ~90 MB after 25 s at the
// Westerkerk, on a phone whose browser closes a page at 2 GB while the graphics process has its own allowance.
//
// A few geometries a frame are drawn with an empty range through a scene of their own: three uploads their attributes
// and index as for any draw, no triangle is drawn and nothing in the city changes. Only geometries that free something
// on upload are taken; one that keeps its arrays gains nothing by going early.
// `?uploadAhead=1|0` sets it on any device; touch devices have it by default.

/** Bytes sent a frame at most (one geometry always goes): about a millisecond of a phone's frame. */
export const UPLOAD_AHEAD_BYTES = 2 * 1048576;
/** Between looks for new meshes, ms. */
export const UPLOAD_AHEAD_SCAN_MS = 500;

export function uploadAheadOn(search = (globalThis as { location?: { search?: string } }).location?.search ?? '', touch?: boolean): boolean {
  const asked = /[?&]uploadAhead=([01])(?:&|$)/.exec(search)?.[1];
  if (asked) return asked === '1';
  if (touch !== undefined) return touch;
  try { return !!globalThis.matchMedia?.('(pointer: coarse)')?.matches; } catch { return false; }
}

type Buffer = { array?: { byteLength: number } | null; onUploadCallback?: unknown };
/** three's own callback, on the prototype, does nothing: one of its own is a release. */
const freesOnUpload = (b: Buffer): boolean => Object.prototype.hasOwnProperty.call(b, 'onUploadCallback');
/** The buffers of a geometry, an interleaved one once. */
function buffersOf(geometry: any): Set<Buffer> {
  const out = new Set<Buffer>();
  for (const a of [...Object.values(geometry.attributes ?? {}), geometry.index] as any[]) if (a) out.add(a.isInterleavedBufferAttribute ? a.data : a);
  return out;
}
/** Bytes the page would free by uploading this geometry: buffers with an `onUpload` of their own that still hold data. */
export function bytesFreedByUpload(geometry: any): number {
  let bytes = 0;
  for (const b of buffersOf(geometry)) if (freesOnUpload(b)) bytes += b.array?.byteLength ?? 0;
  return bytes;
}

export class UploadAhead {
  private readonly scene: any;
  private readonly camera: any;
  private readonly mesh: any;
  private queue: any[] = [];
  private scannedAt = -Infinity;
  /** What went early so far (diagnostics). */
  readonly stats = { geometries: 0, bytes: 0 };

  constructor(THREE: any) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.Camera();
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }));
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }

  /** Send the next few geometries under `root`; true while more wait. Call it outside three's own render, before `info` is reset. */
  step(renderer: any, root: any, now = performance.now()): boolean {
    if (!this.queue.length && now - this.scannedAt >= UPLOAD_AHEAD_SCAN_MS) {
      this.scannedAt = now;
      const found = new Set<any>();
      root.traverse((o: any) => { if (o.isMesh && !o.geometry.isInstancedBufferGeometry && !found.has(o.geometry) && bytesFreedByUpload(o.geometry)) found.add(o.geometry); });
      this.queue = [...found];
    }
    for (let sent = 0; this.queue.length && sent < UPLOAD_AHEAD_BYTES;) {
      const geometry = this.queue.pop(), bytes = bytesFreedByUpload(geometry); // drawn since the look: nothing left
      if (!bytes) continue;
      sent += bytes;
      this.send(renderer, geometry);
      this.stats.geometries++; this.stats.bytes += bytes;
    }
    return this.queue.length > 0;
  }

  /** Forget what was found: a new renderer (a lost context) starts over. */
  reset(): void { this.queue = []; this.scannedAt = -Infinity; }

  private send(renderer: any, geometry: any): void {
    const { start, count } = geometry.drawRange, own = this.mesh.geometry;
    geometry.drawRange.start = 0; geometry.drawRange.count = 0;
    this.mesh.geometry = geometry;
    try {
      renderer.render(this.scene, this.camera);
      // A buffer given its `onUpload` only after it went up is not sent again, so three does not call it: the card has it.
      for (const b of buffersOf(geometry)) if (freesOnUpload(b) && b.array?.byteLength) (b.onUploadCallback as () => void)();
    } finally { this.mesh.geometry = own; geometry.drawRange.start = start; geometry.drawRange.count = count; }
  }
}
