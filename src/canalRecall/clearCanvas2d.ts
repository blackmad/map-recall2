/**
 * Clear a 2D canvas cleanly across browsers, including iPadOS / iOS Safari.
 *
 * WebKit's GPU-accelerated 2D canvas (`RemoteImageBuffer` / CoreAnimation
 * tiled layers) can skip tile invalidation when `clearRect` is the first
 * operation on a transparent 2D canvas stacked over WebGL, leaving smeared
 * trails and vertical tile-boundary seams. Following `clearRect` with a
 * full-surface `copy` fill of transparent black forces every backing-store
 * tile to flush on WebKit without reallocating the canvas.
 */

export interface Canvas2dClearTarget {
  setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void;
  clearRect(x: number, y: number, w: number, h: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  globalAlpha: number;
  globalCompositeOperation: GlobalCompositeOperation;
  shadowColor: string;
  shadowBlur: number;
  fillStyle: string | CanvasGradient | CanvasPattern;
}

export function isWebKitBrowser(
  nav: { userAgent?: string; maxTouchPoints?: number } | undefined =
    typeof navigator !== 'undefined' ? navigator : undefined,
): boolean {
  const ua = nav?.userAgent ?? '';
  if (!ua) return false;
  if (/iPad|iPhone|iPod/i.test(ua)) return true;
  // iPadOS 13+ Safari reports a Macintosh user agent with touch points.
  if (/Macintosh/i.test(ua) && (nav?.maxTouchPoints ?? 0) > 1) return true;
  return /AppleWebKit\//i.test(ua) && !/Chrome|CriOS|FxiOS|Edg|OPR/i.test(ua);
}

export function clearCanvas2d(
  ctx: Canvas2dClearTarget,
  pixelWidth: number,
  pixelHeight: number,
  restoreScale = 1,
  forceCopyClear = isWebKitBrowser(),
): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, pixelWidth, pixelHeight);
  if (forceCopyClear && pixelWidth > 0 && pixelHeight > 0) {
    ctx.globalCompositeOperation = 'copy';
    ctx.fillStyle = 'rgba(0, 0, 0, 0)';
    ctx.fillRect(0, 0, pixelWidth, pixelHeight);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (restoreScale !== 1) ctx.setTransform(restoreScale, 0, 0, restoreScale, 0, 0);
}
