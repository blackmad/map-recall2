import assert from 'node:assert/strict';
import test from 'node:test';
import { OwnMultisample, ownSmoothingWanted } from './ownMultisample';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1';
const CHROME = 'Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';

test('only the browsers with the fault get our own smoothing, and the address decides over that', () => {
  assert.equal(ownSmoothingWanted({ userAgent: IPHONE }), true);
  assert.equal(ownSmoothingWanted({ userAgent: IPHONE.replace('Version/27.2', 'CriOS/140.0') }), true);
  assert.equal(ownSmoothingWanted({ userAgent: CHROME }), false);
  assert.equal(ownSmoothingWanted({ userAgent: 'Mozilla/5.0 (X11; rv:140.0) Gecko/20100101 Firefox/140.0' }), false);
  assert.equal(ownSmoothingWanted({ userAgent: IPHONE, search: '?ownSmoothing=0' }), false);
  assert.equal(ownSmoothingWanted({ userAgent: CHROME, search: '?ownSmoothing=1' }), true);
});

function context() {
  const bound: Record<string, unknown> = { read: null, draw: null }, log: string[] = [];
  let made = 0;
  const gl: any = {
    FRAMEBUFFER: 'both', READ_FRAMEBUFFER: 'read', DRAW_FRAMEBUFFER: 'draw', BACK: 'back', COLOR_ATTACHMENT0: 'c0', DEPTH_STENCIL_ATTACHMENT: 'ds',
    drawingBufferWidth: 400, drawingBufferHeight: 800, getParameter: () => 4,
    createFramebuffer: () => `fbo${++made}`, createRenderbuffer: () => 'rb', bindRenderbuffer() {}, framebufferRenderbuffer() {},
    renderbufferStorageMultisample: (_t: unknown, samples: number, _f: unknown, w: number, h: number) => log.push(`store ${samples} ${w}x${h}`),
    bindFramebuffer: (t: string, f: unknown) => { if (t !== 'draw') bound.read = f; if (t !== 'read') bound.draw = f; },
    drawBuffers: (b: string[]) => log.push(`draw ${b}`), readBuffer: (b: string) => log.push(`read ${b}`),
    readPixels: () => log.push(`pixels of ${bound.read}`),
    blitFramebuffer: () => log.push(`blit ${bound.read} to ${bound.draw}`), invalidateFramebuffer: () => log.push(`drop ${bound.read}`),
    getContextAttributes: () => ({ antialias: false, alpha: true }),
  };
  return { gl, bound, log };
}

test('the screen is our buffers during the world and the canvas after it', () => {
  const { gl, bound, log } = context(), own = new OwnMultisample(gl);
  own.begin();
  assert.deepEqual(log.splice(0), ['store 4 400x800', 'store 4 400x800']);
  assert.equal(bound.draw, 'fbo1');
  gl.bindFramebuffer('both', 'shadow'); gl.drawBuffers(['c0', 'c1']);
  gl.bindFramebuffer('both', null); gl.drawBuffers(['back']); gl.readBuffer('back');
  assert.equal(bound.draw, 'fbo1');
  assert.deepEqual(log.splice(0), ['draw c0,c1', 'draw c0', 'read c0']);
  own.present();
  assert.deepEqual(log.splice(0), ['blit fbo1 to null', 'drop fbo1']);
  assert.deepEqual(bound, { read: null, draw: null });
  gl.bindFramebuffer('both', null); gl.drawBuffers(['back']);
  assert.equal(bound.draw, null);
  assert.deepEqual(log.splice(0), ['draw back']);
  own.begin();
  assert.deepEqual(log, [], 'the same buffers serve the next frame');
});

test('reading the screen reads the finished frame, and other targets as asked', () => {
  const { gl, bound, log } = context(), own = new OwnMultisample(gl);
  own.begin(); log.length = 0;
  gl.readPixels();
  assert.equal(bound.read, 'fbo1');
  gl.bindFramebuffer('both', 'shadow'); gl.readPixels();
  assert.deepEqual(log, ['pixels of null', 'pixels of shadow']);
});

test('a new size gets new buffers, a lost context starts afresh, and the page hears its edges are smooth', () => {
  const { gl, bound, log } = context(), own = new OwnMultisample(gl);
  own.begin(); own.present(); log.length = 0;
  gl.drawingBufferWidth = 500; own.begin();
  assert.deepEqual(log.splice(0), ['store 4 500x800', 'store 4 500x800']);
  own.forget(); own.begin();
  assert.equal(bound.draw, 'fbo2');
  assert.equal(gl.getContextAttributes().antialias, true);
});
