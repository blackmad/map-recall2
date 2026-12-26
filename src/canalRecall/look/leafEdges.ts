// Leaf edges on the move (ride notes aabfa8b4 and 244c11dc, 2026-12-26): a leaf is a picture on a card, cut out where the
// picture's alpha falls under a bar. A pixel was wholly leaf or wholly not, so every edge of every tree, hedge and pot
// plant jumped a whole pixel at a time while riding: three quarters of the strong flicker left on Frederik Hendrikstraat
// and at the OLVG. The canvas already draws four samples a pixel for the edges of buildings. Here the alpha says how many of
// the four a leaf takes, and the cut runs over EDGE_PX pixels instead of none.
//
// No blending: the old trial for thin building parts (`?thinFade=smooth`, 3 to 4.5 ms on an M4 Pro) blended every wall only to keep the
// picture's own alpha at 1. The frame host sets that back once a frame (`solidCanvas`).
//
// Without multisampling (small phones, `?msaa=0`) the hard cut stays. `?leafEdges=0` is the before.

/** The width of the soft edge, in pixels. One pixel is the exact share; a little more also calms leaves smaller than a pixel. */
export const EDGE_PX = 1.6;

const g = globalThis as Record<string, unknown>;
const inAddress = ((): string | null => { try { return new URLSearchParams((g.location as Location | undefined)?.search ?? '').get('leafEdges'); } catch { return null; } })();
/** `?leafEdges=0|1` (or `window.__canalRecallLeafEdges`, read live). On unless asked off. */
export function leafEdgesOn(): boolean {
  const asked = g.__canalRecallLeafEdges ?? inAddress;
  return !(asked === false || asked === '0');
}

/** The share of the pixel a leaf covers where the picture's alpha is `alpha` and changes by `perPx` a pixel (the shader's rule, for the tests). */
export const leafShare = (alpha: number, bar: number, perPx: number): number => Math.min(1, Math.max(0, (alpha - bar) / Math.max(EDGE_PX * perPx, 1e-4) + 0.5));

const CUT = '#include <alphatest_fragment>';
const SOFT = /* glsl */ `
#ifdef USE_ALPHATEST
  diffuseColor.a = clamp((diffuseColor.a - alphaTest) / max(${EDGE_PX.toFixed(1)} * fwidth(diffuseColor.a), 1e-4) + 0.5, 0.0, 1.0);
  if (diffuseColor.a == 0.0) discard;
#endif`;
const HARD = /* glsl */ `
#ifdef USE_ALPHATEST
  if (diffuseColor.a < alphaTest) discard;
  diffuseColor.a = 1.0;
#endif`;

/** Soft edges for a cut-out leaf material (`map` and `alphaTest`). Call it last: it wraps the material's own shader changes. */
export function softLeafEdges<M>(material: M): M {
  const m = material as any;
  if (!m.map || !(m.alphaTest > 0) || !leafEdgesOn()) return material;
  const before = m.onBeforeCompile, key = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey : undefined;
  m.alphaToCoverage = true;
  m.onBeforeCompile = function (this: unknown, shader: { fragmentShader: string }, renderer?: any) {
    before?.call(this, shader, renderer);
    const smooth = renderer?.getContext?.()?.getContextAttributes?.()?.antialias !== false;
    shader.fragmentShader = shader.fragmentShader.replace(CUT, smooth ? SOFT : HARD);
  };
  m.customProgramCacheKey = function (this: unknown) { return `${key ? key.call(this) : ''}|leafEdges`; };
  return material;
}

/**
 * Set the drawn canvas's alpha back to 1: soft leaf edges leave their share there, and the page would show through.
 * Only that channel is cleared, so it costs no shading and reads nothing back.
 */
export function solidCanvas(renderer: any): void {
  const gl = renderer?.getContext?.();
  if (!gl?.clearBufferfv || !leafEdgesOn()) return;
  renderer.setRenderTarget(null);
  renderer.state.disable(gl.SCISSOR_TEST);
  // Through three first, so that its own note of the mask is right again afterwards.
  renderer.state.buffers.color.setMask(true);
  gl.colorMask(false, false, false, true);
  gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 1]);
  gl.colorMask(true, true, true, true);
}
