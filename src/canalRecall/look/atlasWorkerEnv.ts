// What the atlas painter reads of a page, stood up inside a worker (look/atlasWorker.ts imports this first, so the page's
// switches are in place before any painter module reads one). The page's own query is the worker URL's, so `location.search`
// already answers every `?flag=`; the rest arrives as JSON in the worker's name (look/atlasPaint.ts `atlasWorkerName`).

export type AtlasWorkerEnv = {
  /** The page's `document.baseURI`: material pictures are relative to it. */
  baseURI: string;
  /** `(pointer: coarse)` on the page. */
  coarse: boolean;
  /** The page's `__canalRecall*` switches (booleans, numbers and strings). */
  globals: Record<string, boolean | number | string>;
};

/** An `Image` with `src` and `decode()`, as far as the painters use one; `decode()` leaves a bitmap to draw. */
class WorkerImage {
  src = '';
  bitmap: ImageBitmap | null = null;
  async decode(): Promise<void> {
    const response = await fetch(this.src);
    if (!response.ok) throw new Error(`${response.status} ${this.src}`);
    this.bitmap = await createImageBitmap(await response.blob());
  }
  get width(): number { return this.bitmap?.width ?? 0; }
  get height(): number { return this.bitmap?.height ?? 0; }
}

/**
 * A page canvas's stand-in over reused worker canvases. In Chrome without GPU compositing the first use of every worker
 * canvas waits for the page's main thread (~25 s over the ~400 cells of one busy start); a canvas used again does not.
 * `width = 0`, the painters' way of freeing a finished canvas, gives it back.
 */
const idle = new Map<string, OffscreenCanvas[]>();
class WorkerCanvas {
  private size = [300, 150];
  real: OffscreenCanvas | null = null;
  get width(): number { return this.size[0]; }
  set width(px: number) { this.resize(px, this.size[1]); }
  get height(): number { return this.size[1]; }
  set height(px: number) { this.resize(this.size[0], px); }
  getContext(type: '2d', options?: CanvasRenderingContext2DSettings): OffscreenCanvasRenderingContext2D | null {
    const key = `${this.size}:${!!options?.willReadFrequently}`;
    if (this.real) return this.real.getContext(type);
    this.real = idle.get(key)?.pop() ?? new OffscreenCanvas(this.size[0], this.size[1]);
    keyOf.set(this.real, key);
    const context = this.real.getContext(type, options);
    context?.reset();
    return context;
  }
  private resize(width: number, height: number): void {
    const real = this.real;
    this.real = null;
    this.size = [width, height];
    if (!real) return;
    const key = keyOf.get(real)!, list = idle.get(key);
    if (list) list.push(real); else idle.set(key, [real]);
  }
}
const keyOf = new WeakMap<OffscreenCanvas, string>();

/** Pictures the page has already scaled, by the width they are drawn at (look/atlasPaint.ts `scaledBrick`). */
const scaled = new Map<number, ImageBitmap>();
let scaledSrc = '';
export function useScaledPicture(src: string, bitmaps: readonly ImageBitmap[]): void {
  scaledSrc = src;
  scaled.clear();
  for (const bitmap of bitmaps) scaled.set(bitmap.width, bitmap);
}

/** Puts `document`, `Image`, `matchMedia` and the page's switches on `scope`. */
export function installAtlasWorkerEnv(scope: Record<string, unknown>, env: AtlasWorkerEnv): void {
  Object.assign(scope, env.globals);
  scope.matchMedia = (query: string) => ({ matches: env.coarse && query === '(pointer: coarse)' });
  scope.Image = WorkerImage;
  scope.document = {
    baseURI: env.baseURI,
    createElement: (tag: string) => {
      if (tag !== 'canvas') throw new Error(`atlas worker: createElement(${tag})`);
      return new WorkerCanvas();
    },
  };
  // A canvas draws bitmaps, not the stand-ins: hand it what they hold.
  const context = OffscreenCanvasRenderingContext2D.prototype as unknown as { drawImage: (source: unknown, ...rest: number[]) => void };
  const draw = context.drawImage;
  context.drawImage = function (source: unknown, ...rest: number[]) {
    const image = source instanceof WorkerImage ? source : null;
    const ready = image?.src === scaledSrc && rest.length === 4 && rest[2] === rest[3] ? scaled.get(rest[2]) : undefined;
    draw.call(this, ready ?? (image ? image.bitmap : source instanceof WorkerCanvas ? source.real : source), ...rest);
  };
}

const scope = globalThis as unknown as Record<string, unknown>, sent = scope.name;
if (!scope.document && typeof OffscreenCanvasRenderingContext2D !== 'undefined' && typeof sent === 'string' && sent.startsWith('{')) {
  installAtlasWorkerEnv(scope, JSON.parse(sent) as AtlasWorkerEnv);
}
