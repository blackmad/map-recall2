// Things first drawn in the middle of a ride (a bike rack, a planted bed, a market, a cruise boat's booth) had their
// shader built inside the frame that drew them: seven or eight of those a ride, each holding the picture for up to 0.1 s
// (rides at phone size, 2026-12-27). Such a mesh now stays out of the picture until its shader is ready, some frames later.

interface Part {
  isMesh?: boolean; isInstancedMesh?: boolean; visible: boolean; receiveShadow?: boolean; instanceColor?: unknown;
  layers: { mask: number }; children: readonly Part[];
  geometry?: { attributes: Record<string, unknown> }; material?: { uuid: string } | { uuid: string }[];
}

/** What decides which shader a mesh gets, as far as a mesh of one of these layers can differ from the next. */
const shaderKey = (o: Part): string => [
  ...(Array.isArray(o.material) ? o.material : [o.material!]).map(m => m.uuid),
  o.isInstancedMesh ? 'i' : '', o.instanceColor ? 'c' : '', o.receiveShadow ? 's' : '', Object.keys(o.geometry?.attributes ?? {}).sort().join(),
].join('|');

export class LateParts {
  /** Meshes already looked at: one that was drawn is never taken out again. */
  private readonly seen = new WeakSet<object>();
  private readonly ready = new Set<string>();
  private readonly waiting = new Map<string, { mesh: Part; mask: number }[]>();

  /** `compile` builds a mesh's shaders outside the frame and resolves when they can draw; `shown` follows a mesh's return. */
  constructor(private readonly compile: (mesh: object) => Promise<void>, private readonly shown: () => void, private readonly later: (run: () => void) => void = run => { setTimeout(run, 0); }) {}

  /** Meshes held out now. */
  get held(): number { let n = 0; for (const list of this.waiting.values()) n += list.length; return n; }

  /** Before a frame: looks through `root`'s visible meshes and holds out what has no shader yet. */
  hold(root: Part): void {
    if (!root.visible) return;
    if (root.isMesh && root.material && !this.seen.has(root)) this.look(root);
    for (const child of root.children) this.hold(child);
  }

  /** The graphics context was lost: every shader is gone, and what waits comes back with the next one. */
  reset(): void {
    this.ready.clear();
    for (const key of [...this.waiting.keys()]) this.release(key);
  }

  private look(mesh: Part): void {
    this.seen.add(mesh);
    const key = shaderKey(mesh);
    if (this.ready.has(key)) return;
    const list = this.waiting.get(key), one = { mesh, mask: mesh.layers.mask };
    mesh.layers.mask = 0;
    if (list) { list.push(one); return; }
    this.waiting.set(key, [one]);
    // Not here: a frame is being put together, and building a shader touches the state of the graphics context.
    this.later(() => { this.compile(mesh).then(() => { this.ready.add(key); this.release(key); }, () => this.release(key)); });
  }

  private release(key: string): void {
    const list = this.waiting.get(key);
    if (!list) return;
    this.waiting.delete(key);
    for (const { mesh, mask } of list) mesh.layers.mask = mask;
    this.shown();
  }
}
