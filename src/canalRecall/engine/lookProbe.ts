// Takes the two small pictures of deliveryScene/look.ts with the shared frame's own scene, outside a frame. One draw of
// the houses and street things round the bike, once per delivery.
import { LOOK, Look, unpackDepth, type LookPicture, type Vec2 } from '../deliveryScene/look';

/** The shared frame's layers a front is made of, and what can stand before it. Trees and rooms place themselves in their own shaders, so they are left out. */
const LAYERS = /^shared-frame\/(facades|landmarks|street-furniture|street-icons|markets|terraces|street-posts|street-bins)$/;
const VERTEX = `attribute float hidden;
#include <common>
#include <batching_pars_vertex>
void main() {
  #include <batching_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  if (hidden > 0.5 && hidden < 1.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const FRAGMENT = `void main() {
  float d = min(1.0 / gl_FragCoord.w / ${LOOK.farM.toFixed(1)}, 0.9999) * 255.0;
  gl_FragColor = vec4(floor(d) / 255.0, floor(fract(d) * 256.0) / 255.0, 0.0, 1.0);
}`;

/** One picture: from where, toward where, and half its width and height over its distance. */
interface View { from: any; to: any; up: any; wide: number; tall: number }

/** Distances (metres ahead, 0 for nothing) of what the chosen layers draw, per view. The frame is left as it was. */
function distances(THREE: any, frame: any, layers: RegExp, leaveOut: RegExp, width: number, height: number, views: readonly View[]): Float32Array[] | null {
  const { scene, renderer } = frame ?? {};
  if (!scene || !renderer) return null;
  const { nearM: n, farM } = LOOK;
  const target = new THREE.WebGLRenderTarget(width, height, { depthBuffer: true, stencilBuffer: false });
  const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, toneMapped: false });
  const camera = new THREE.Camera();
  const was = { target: renderer.getRenderTarget(), autoClear: renderer.autoClear, shadowAuto: renderer.shadowMap.autoUpdate, shadowNeeds: renderer.shadowMap.needsUpdate, colour: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha(), background: scene.background, override: scene.overrideMaterial };
  const shown: [any, boolean][] = [];
  const show = (o: any, on: boolean): void => { shown.push([o, o.visible]); o.visible = on; };
  for (const layer of scene.children) {
    show(layer, layers.test(layer.name));
    if (layer.visible) layer.traverse((o: any) => { if (o.isMesh && o.visible && (o.geometry?.isInstancedBufferGeometry || leaveOut.test(o.name) || o.material?.transparent)) show(o, false); });
  }
  const pictures: Float32Array[] = [];
  try {
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
    renderer.autoClear = false; renderer.setClearColor(0x000000, 0);
    scene.background = null; scene.overrideMaterial = material;
    renderer.resetState();
    renderer.setRenderTarget(target);
    const pixels = new Uint8Array(width * height * 4);
    for (const { from, to, up, wide, tall } of views) {
      const view = new THREE.Matrix4().lookAt(from, to, up).setPosition(from).invert();
      camera.projectionMatrix.makePerspective(-n * wide, n * wide, n * tall, -n * tall, n, farM).multiply(view);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      renderer.clear(true, true, true);
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
      pictures.push(unpackDepth(pixels));
    }
  } finally {
    for (const [o, visible] of shown.reverse()) o.visible = visible;
    scene.background = was.background; scene.overrideMaterial = was.override;
    renderer.setRenderTarget(was.target); renderer.setClearColor(was.colour, was.alpha); renderer.autoClear = was.autoClear;
    renderer.shadowMap.autoUpdate = was.shadowAuto; renderer.shadowMap.needsUpdate = was.shadowNeeds;
    renderer.resetState();
    target.dispose(); material.dispose();
  }
  return pictures;
}

/** `eye` in the frame's world (x east, y north, z up); `heading` with y south. Null while the houses there are not drawn in full. */
export function lookRound(THREE: any, frame: any, eye: readonly [number, number, number], heading: Vec2): Look | null {
  const c = Math.SQRT1_2, from = new THREE.Vector3(...eye), up = new THREE.Vector3(0, 0, 1);
  const ways = [-1, 1].map(side => ({ x: heading.x * c - heading.y * c * side, y: heading.y * c + heading.x * c * side }));
  // The far city's coarse shell lies under the houses drawn here. Glass is left out, so a shop window shows as the hole it is.
  const seen = distances(THREE, frame, LAYERS, /^baked-coarse|shadow|^room-kit/, LOOK.width, LOOK.height,
    ways.map(ahead => ({ from, to: new THREE.Vector3(eye[0] + ahead.x, eye[1] - ahead.y, eye[2]), up, wide: 1, tall: LOOK.tall })));
  if (!seen) return null;
  const look = new Look(seen.map((depth, i): LookPicture => ({ ahead: ways[i], depth })));
  return look.filled > 0.05 ? look : null;
}

/** How far under `eye` (the frame's world) the paving is drawn; null where none is. The height data knows the street, not its kerbs. */
export function pavingUnder(THREE: any, frame: any, eye: any): number | null {
  const seen = distances(THREE, frame, /^shared-frame\/own-ground$/, /shadow/, 4, 4, [{ from: eye, to: eye.clone().setZ(eye.z - 1), up: new THREE.Vector3(0, 1, 0), wide: 0.03, tall: 0.03 }]);
  const found = seen?.[0].filter(d => d > 0).sort();
  return found?.length ? found[found.length >> 1] : null;
}
