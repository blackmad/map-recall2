/**
 * The soft corner shade (rendererShared/contactAo.ts) on a wall of fine ribs. Ride note d8fff53b ("moire banding"): the
 * ribs of the hall at Haparandaweg 57, 2.6 cm wide every 20 cm and 5 cm proud, drew dark rings, because the pass looks at
 * every second or third pixel and took a rib's edge for a corner. All white here, so whatever shows is the pass's own.
 *
 *   PW_PORT=4671 npx playwright test tests/e2e/contact-ao-ribs.spec.ts --project=desktop
 */
import { test, expect } from '@playwright/test';
import { build } from 'esbuild';

const PAGE = `
import * as THREE from 'three';
import { ContactAo } from './src/canalRecall/rendererShared/contactAo.ts';
(window as any).shade = (dpr: number, metres: number, turn: number, relief: boolean) => {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(dpr); renderer.setSize(960, 600); renderer.setClearColor(0xffffff);
  const scene = new THREE.Scene(), white = new THREE.MeshBasicMaterial({ color: 0xffffff }), hall = new THREE.Group();
  // World frame of the game's pass: the eye at the origin, z up. The hall faces the eye, turned by 'turn' degrees.
  const box = (w: number, d: number, h: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, d, h), white); m.position.set(x, y, z); hall.add(m); };
  box(60, 4, 12, 0, 2, 2); // the wall: its front at y = 0
  for (let x = -30; x < 30; x += 0.2) box(0.026, 0.05, 12, x, -0.025, 2);
  hall.position.set(0, metres, 0); hall.rotation.z = turn * Math.PI / 180;
  const ground = new THREE.Mesh(new THREE.BoxGeometry(200, 200, 1), white); ground.position.set(0, 60, -2.2);
  scene.add(hall, ground);
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.7, 400); camera.up.set(0, 0, 1); camera.lookAt(0, 1, 0); camera.updateMatrixWorld();
  const clip = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), gl = renderer.getContext() as WebGL2RenderingContext;
  renderer.render(scene, camera);
  const drawn = new ContactAo().draw(gl, clip.elements, clip.clone().invert().elements as any, { strength: 2.6, reachM: 2.2, near: 0.5, nearM: 0.4, proud: 0, relief });
  const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
  // Mean brightness of the blocks of a band of the picture (shares of its height, from the bottom).
  const blocks = (from: number, to: number) => { const out: number[] = [], n = 12 * dpr; for (let y = Math.round(from * H); y + n <= to * H; y += n) for (let x = Math.round(W * 0.3); x + n <= W * 0.7; x += n) { let s = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) s += px[((y + j) * W + x + i) * 4 + 1]; out.push(s / n / n / 255); } return out; };
  const foot = -1.7 / metres / Math.tan(Math.PI / 6) / 2 + 0.5, wall = blocks(0.52, 0.56), corner = blocks(foot - 0.03, foot + 0.03);
  renderer.dispose();
  return { drawn, wall: Math.min(...wall), mean: wall.reduce((s, v) => s + v, 0) / wall.length, corner: Math.min(...corner) };
};`;

test('fine ribs on a wall draw no dark patches, and the foot of the wall keeps its shade', async ({ page }) => {
  const bundle = await build({ stdin: { contents: PAGE, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'iife' });
  await page.goto('about:blank');
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  let darkest = 1;
  for (const dpr of [1, 2]) for (const [metres, turn] of [[25, 0], [35, 25], [45, 40]]) {
    const got = await page.evaluate(([d, m, t]) => ({ ...(window as any).shade(d, m, t, true), before: (window as any).shade(d, m, t, false).wall }), [dpr, metres, turn]);
    const at = `${dpr}x at ${metres} m, turned ${turn}: ${JSON.stringify(got)}`;
    console.log(at);
    expect.soft(got.drawn, at).toBe(true);
    expect.soft(got.wall, at).toBeGreaterThan(0.97);
    // How dark the rings get differs by graphics chip (0.982 at 45 m on an M-series Mac), so each view must show some and one must show them plainly.
    expect.soft(got.before, `the rings without the fix, ${at}`).toBeLessThan(0.99);
    darkest = Math.min(darkest, got.before);
    expect.soft(got.corner, at).toBeLessThan(0.97);
  }
  expect(darkest, 'the rings without the fix, at their plainest').toBeLessThan(0.96);
});
