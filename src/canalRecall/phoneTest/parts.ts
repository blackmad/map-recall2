/**
 * What each part of the picture costs on this device (David's iPhone, 27 Dec 2026: 23 frames a second, our own work half
 * of a frame and nothing named the rest). Safari has no timer for the graphics chip, so the ride stops, and the same view
 * is drawn again and again, each time without one part; reading one pixel back waits until the chip is done. The rounds
 * go through all parts in turn, so a phone that gets warm meanwhile slows all of them alike.
 */
export interface FrameLike {
  readonly registry: { all(): Iterable<{ id: string; participant: { participant: { beforeRender?(ctx: unknown): boolean | void } } }> };
  frameCensus?(): { triangles: number; draws: number } | null;
  readonly scene: { overrideMaterial: unknown };
  readonly renderer?: { info?: { render?: { triangles?: number } } };
  readonly THREE: { MeshBasicMaterial: new (o: object) => { dispose(): void } };
}
export interface HostLike { renderer: { getContext(): WebGL2RenderingContext } | null; _render(): void; getPixelRatio(): number; setPixelRatio(ratio: number): void }

/** The layers of a frame that are left out together; any other goes by its own name. */
const PARTS: Readonly<Record<string, readonly string[]>> = {
  ground: ['own-ground'], houses: ['facades'], far: ['engine-overview'], plants: ['planting'],
  street: ['street-icons', 'parked-bikes', 'markets', 'terraces', 'flags', 'sculptures', 'city-life', 'turbines'], lines: ['engine-cycle', 'engine-hoods', 'engine-transit', 'highlight-marker', 'street-lights', 'delivery'],
};
export const partOf = (id: string): string => Object.keys(PARTS).find(p => PARTS[p].includes(id)) ?? id;

const ROUNDS = 15, COARSE = 0.5;
/** The mean of the middle half: Safari's clock gives whole ms, so a median can't tell parts of one ms from another. */
export const middle = (a: readonly number[]): number => {
  const cut = a.length > 2 ? Math.ceil(a.length / 4) : 0, kept = [...a].sort((x, y) => x - y).slice(cut, a.length - cut);
  return kept.length ? kept.reduce((x, y) => x + y, 0) / kept.length : 0;
};
/**
 * Shading that a layer lets this test switch: a uniform shared by its materials, `{ value: 1 }`, here by name. Switched in
 * the same view, turn by turn, a cost of one ms shows; between two rides it drowns in the noise.
 */
export type Switches = Record<string, { value: number }>;
const switches = (): Switches => (globalThis as { __canalPhoneTestSwitches?: Switches }).__canalPhoneTestSwitches ?? {};
/** What a part saves counts from here, ms: less is the noise of a phone. */
const COUNTS = 1;

/**
 * `all 31, page 14 | flat 12, half 5 | houses 9, ground 6`: a whole frame and the page's own frames with no picture drawn,
 * ms; what a frame saves in one colour (the surfaces' shading), at half the sharpness and without a switched shading; what it saves without a part.
 */
export function partsText(times: ReadonlyMap<string, readonly number[]>, switched: readonly string[] = []): string {
  const all = middle(times.get('all') ?? []), saves = (k: string) => Math.round((all - middle(times.get(k) ?? [])) * 10) / 10;
  const parts = [...times.keys()].filter(k => !['all', 'page', 'still', 'flat', 'half', 'submit', ...switched].includes(k)).sort((a, b) => saves(b) - saves(a));
  const own = ['submit', 'still', 'page'].filter(k => times.has(k)).map(k => `${k} ${Math.round(middle(times.get(k)!))}`);
  // Longest list last: a result is cut off at its end.
  return [[`all ${Math.round(all)}`, ...own].join(', '), ['flat', 'half', ...switched].filter(k => times.has(k)).map(k => `${k} ${saves(k)}`).join(', '), parts.filter(k => saves(k) >= COUNTS).map(k => `${k} ${saves(k)}`).join(', ')].join(' | ');
}

export async function measureParts(host: HostLike, frame: FrameLike, nextFrame: () => Promise<number> = () => new Promise(r => { requestAnimationFrame(r); }), shading = switches()): Promise<string> {
  const times = new Map<string, number[]>(), add = (k: string, ms: number) => { const l = times.get(k); if (l) l.push(ms); else times.set(k, [ms]); };
  const cadence = async (k: string) => { let last = await nextFrame(); for (let i = 0; i < 40; i++) { const t = await nextFrame(); if (i > 5) add(k, t - last); last = t; } };
  await cadence('still');
  const own = Object.prototype.hasOwnProperty.call(host, '_render') ? host._render : null, draw = host._render.bind(host), pixel = new Uint8Array(4);
  const ratio = host.getPixelRatio(), flat = new frame.THREE.MeshBasicMaterial({ color: '#888888' });
  const once = (): [number, number] => {
    const gl = host.renderer?.getContext(); if (!gl) return [0, 0];
    const t0 = performance.now(); draw(); const t1 = performance.now();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    return [performance.now() - t0, t1 - t0];
  };
  /** Twice: the first draw may still redraw the shadows or build a shader for the changed picture. */
  const timed = (k: string) => { once(); const [all, submit] = once(); add(k, all); if (k === 'all') add('submit', submit); };
  const without = (part: string) => {
    const undo: (() => void)[] = [];
    for (const { id, participant: { participant } } of frame.registry.all()) if (partOf(id) === part) {
      const had = Object.prototype.hasOwnProperty.call(participant, 'beforeRender'), before = participant.beforeRender;
      participant.beforeRender = () => false;
      undo.push(() => { if (had) participant.beforeRender = before; else delete participant.beforeRender; });
    }
    try { timed(part); } finally { for (const u of undo) u(); }
  };
  host._render = () => { /* the measurement draws */ };
  try {
    await cadence('page');
    const parts = [...new Set([...frame.registry.all()].map(e => partOf(e.id)))];
    for (let round = 0; round < ROUNDS; round++) {
      await nextFrame(); timed('all');
      for (const p of parts) { await nextFrame(); without(p); }
      for (const [name, uniform] of Object.entries(shading)) {
        await nextFrame();
        const was = uniform.value; uniform.value = 0;
        try { timed(name); } finally { uniform.value = was; }
      }
      await nextFrame();
      frame.scene.overrideMaterial = flat;
      try { timed('flat'); } finally { frame.scene.overrideMaterial = null; }
    }
    host.setPixelRatio(ratio * COARSE);
    for (let i = 0; i < ROUNDS; i++) { await nextFrame(); timed('half'); }
  } finally {
    host.setPixelRatio(ratio); flat.dispose();
    if (own) host._render = own; else delete (host as { _render?: unknown })._render;
  }
  const c = frame.frameCensus?.();
  return `${c ? `${Math.round(c.triangles / 1000)}k triangles, ${c.draws} draws | ` : ''}${partsText(times, Object.keys(shading))}`;
}
