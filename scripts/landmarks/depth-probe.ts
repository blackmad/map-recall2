/**
 * Depth probe (rule 9 of the gaps-and-flicker plan): how far apart two parallel surfaces must be before they stop swapping, by distance, with the
 * game's own near and far planes. Draws a green face `gap` in front of a red one on a 24-bit depth buffer, nudges the near plane as the camera does
 * when it breathes, and reports the smallest gap whose worst share of red pixels stays under 0.1 %.
 *
 *   node --import tsx scripts/landmarks/depth-probe.ts [--near=0.155,0.3] [--far=2500]
 *
 * First-person view: near = eye-to-centre distance / FPS_NEAR_DIVISOR. A phone draws into the same 24-bit canvas; the page prints DEPTH_BITS, so
 * opening it on a phone settles that (a 16-bit buffer would need 256 times the gap).
 */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {launchBrowser} from '../frame/ride';
import {FPS_FAR_CAP_M, FPS_FOV_DEG, FPS_NEAR_DIVISOR, fpsPose} from '../../src/canalRecall/engine/fpsCamera';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const today = fpsPose({rider: [4.9, 52.37], bearingDeg: 0, viewportHeightPx: 900}).distanceM / FPS_NEAR_DIVISOR;
const nears = arg('near')?.split(',').map(Number) ?? [today, 0.3, 0.5], far = Number(arg('far') ?? FPS_FAR_CAP_M);
const threeDir = path.resolve(path.dirname(createRequire(import.meta.url).resolve('three')), '..');
const HTML = `<html><body><script type="importmap">{"imports":{"three":"http://local/build/three.module.js"}}</script><script type="module">
import * as T from 'three';
const W=1440,H=900,r=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(W,H);
const gl=r.getContext(),s=new T.Scene(),px=new Uint8Array(W*H*4),mk=c=>new T.Mesh(new T.PlaneGeometry(1,1,7,5),new T.MeshBasicMaterial({color:c}));
const front=mk(0x00ff00),rear=mk(0xff0000);s.add(rear,front);
window.bits=gl.getParameter(gl.DEPTH_BITS);
// The front face is centred d metres ahead, turned deg away from the camera, off the axes so no two corners share a depth.
window.share=(near,far,d,deg,gap)=>{let worst=0;const size=d*0.5;
 for(const k of [1,1.0013,1.0031,0.9977,1.0057]){
  const c=new T.PerspectiveCamera(${FPS_FOV_DEG},W/H,near*k,far);c.position.set(311.3,1.6,-207.9);c.rotation.set(0.03,0.4,0,'YXZ');c.updateMatrixWorld();
  const dir=new T.Vector3(0,0,-1).applyQuaternion(c.quaternion);
  for(const [m,g] of [[front,0],[rear,gap]]){m.rotation.set(0,0.4+deg*Math.PI/180,0);m.scale.set(size/Math.cos(deg*Math.PI/180),size*.6,1);const n=new T.Vector3(0,0,1).applyEuler(m.rotation);m.position.copy(c.position).addScaledVector(dir,d).addScaledVector(n,-g);m.updateMatrixWorld();}
  r.render(s,c);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,px);let red=0,all=0;
  // the rim, where the rear face shows past the front one, is left out
  for(let y=${Math.round(900 * 0.42)};y<${Math.round(900 * 0.58)};y++)for(let x=${Math.round(1440 * 0.42)};x<${Math.round(1440 * 0.58)};x++){const i=(y*W+x)*4;if(px[i]>200)red++;if(px[i]>200||px[i+1]>200)all++;}
  if(all)worst=Math.max(worst,red/all);}
 return worst;};
document.title='ready';</script></body></html>`;

const browser = await launchBrowser();
try {
  const page = await browser.newPage();
  await page.route('http://local/**', route => route.fulfill({body: fs.readFileSync(path.join(threeDir, new URL(route.request().url()).pathname.replace(/^\//, ''))), contentType: 'text/javascript'}));
  await page.setContent(HTML);
  await page.waitForFunction(() => document.title === 'ready');
  console.log(`depth bits ${await page.evaluate(() => (window as unknown as {bits: number}).bits)}, far ${far} m; smallest gap (cm) that holds, facing it / turned 45 / turned 75 degrees`);
  const table: Record<string, Record<string, string>> = {};
  for (const near of nears) for (const d of [50, 100, 200, 400]) {
    const need = await page.evaluate(([near, far, d]) => {
      const share = (window as unknown as {share: (...a: number[]) => number}).share, gaps = [0.1, 0.2, 0.3, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 15, 20];
      return [0, 45, 75].map(deg => { let last = 99; for (let i = gaps.length - 1; i >= 0 && share(near, far, d, deg, gaps[i] / 100) < 0.001; i--) last = gaps[i]; return last; }).join(' / ');
    }, [near, far, d]);
    (table[`near ${near.toFixed(3)} m`] ??= {})[`${d} m`] = need;
  }
  console.table(table);
} finally { await browser.close(); }
