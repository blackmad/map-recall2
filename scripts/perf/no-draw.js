// Served ahead of the game's own scripts by `NO_DRAW=1 npm run dev` (server.ts) and by scripts/perf/quick-counts.ts:
// every WebGL draw, clear and blit does nothing. The game runs as it is (streams, compiles, uploads, counts its draws)
// but a machine without a graphics card no longer spends seconds a frame on pixels nobody looks at. Pictures are blank,
// so nothing that reads a screenshot or a pixel may run with it.
(() => {
  const nothing = () => {};
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C) for (const f of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'clear', 'clearBufferfv', 'blitFramebuffer', 'generateMipmap']) if (C.prototype[f]) C.prototype[f] = nothing;
  window.__noDraw = true;
})();
