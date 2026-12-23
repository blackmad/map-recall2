// The facade atlas painter in a worker of its own (look/atlasPaint.ts starts it, once, and ends it): the pictures of walls,
// windows, roofs and shop fronts took ~3 s of the main thread on a first visit, in slices between frames, and no house
// is drawn before they are done. The painter is the page's own (look/paintLookAtlas.ts); the first import stands up the
// page it reads.
import { useScaledPicture } from './atlasWorkerEnv.js';
import { paintLookArrays } from './paintLookAtlas.js';
import type { AtlasPaintReply, AtlasWorkerJob } from './atlasPaint.js';

const scope = self as unknown as { onmessage: ((event: MessageEvent<AtlasWorkerJob>) => void) | null; postMessage(reply: AtlasPaintReply, transfer?: Transferable[]): void };

/**
 * A finished cell as a bitmap, through its pixels, its canvas given back for the next one (look/atlasWorkerEnv.ts):
 * drawing one worker canvas on another waits for the page's main thread, as a new canvas does.
 */
const bitmaps = new WeakMap<HTMLCanvasElement, Promise<ImageBitmap>>(); // bay cells of one variant share their canvas
const bitmapOf = (canvas: HTMLCanvasElement): Promise<ImageBitmap> => {
  const known = bitmaps.get(canvas);
  if (known) return known;
  const bitmap = createImageBitmap(canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, canvas.width, canvas.height));
  bitmaps.set(canvas, bitmap);
  canvas.width = 0;
  return bitmap;
};

scope.onmessage = event => {
  const { look, size, slotLayers, brick } = event.data;
  if (brick) useScaledPicture(brick.src, brick.bitmaps);
  paintLookArrays(look, size, { slotLayers, sliceMs: Infinity, drawable: bitmapOf }).then(
    atlas => scope.postMessage({ atlas }, [atlas.colour.buffer, atlas.mask.buffer]),
    (error: unknown) => scope.postMessage({ error: String(error) }),
  );
};
