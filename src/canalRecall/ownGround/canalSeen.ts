/**
 * What the canal water (livelyWater.ts) smears: the frame just drawn, shrunk eight times and blurred
 * four times as far up and down as sideways, for the next frame's water to read. One copy of the buffer and two small
 * passes; nothing is drawn twice. The pattern is engine/postAA.ts's. Never built on a touch device.
 */
import type { SeenUniforms } from './livelyWater.js';

/** A copy serves this many frames: the picture remembers which way it looked, so a turn does not drag it along. The copy is 1.0 ms at 3024 x 1800 on an M4 Pro, the water that reads it 0.6 ms a full screen (canalSurfaces.ts's: 1.5; 2026-12-25). */
export const SEEN_EVERY = 3;
const SHRINK = 8;
const QUAD = 'varying vec2 at;\nvoid main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
/** Sixteen bilinear taps cover the 8 x 8 pixels of one small one. */
const SHRINK_GLSL = `varying vec2 at; uniform sampler2D from; uniform vec2 px;
void main() { vec3 c = vec3(0.0); for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) c += texture2D(from, at + (vec2(float(i), float(j)) * 2.0 - 3.0) * px).rgb; gl_FragColor = vec4(c / 16.0, 1.0); }`;
/** Up and down over about a tenth of the picture, a little sideways. */
const SMEAR_GLSL = `varying vec2 at; uniform sampler2D from; uniform vec2 px;
void main() { vec3 c = vec3(0.0); float sum = 0.0; for (int j = -5; j <= 5; j++) for (int i = -1; i <= 1; i++) { float y = float(j), w = exp(-y * y / 12.0) * (i == 0 ? 1.0 : 0.6); c += texture2D(from, at + vec2(float(i) * 1.5 * px.x, y * 0.011)).rgb * w; sum += w; } gl_FragColor = vec4(c / sum, 1.0); }`;

export class CanalSeen {
  readonly uniforms: SeenUniforms;
  private frame: any = null;
  private small: any = null;
  private smeared: any;
  private readonly scene: any;
  private readonly camera: any;
  private readonly quad: any;
  private readonly shrink: any;
  private readonly smear: any;
  private readonly turn: any;
  private readonly none: any;
  private size = '';

  constructor(private readonly THREE: any) {
    // toneMapped off: the bright tone curve is on during the main pass only, and is part of a program's key.
    const pass = (fragmentShader: string): any => new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader, uniforms: { from: { value: null }, px: { value: new THREE.Vector2(1, 1) } }, depthTest: false, depthWrite: false, toneMapped: false });
    this.shrink = pass(SHRINK_GLSL); this.smear = pass(SMEAR_GLSL);
    this.scene = new THREE.Scene(); this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.shrink); this.quad.frustumCulled = false; this.scene.add(this.quad);
    this.turn = new THREE.Matrix4();
    // Alpha 0 until a frame has been copied: the water keeps its own tones.
    this.none = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat); this.none.needsUpdate = true;
    this.uniforms = { canalSeen: { value: this.none }, canalSeenClip: { value: new THREE.Matrix4() } };
  }

  /** Both programs, linked before a frame needs them. */
  compile(compile: (object: any) => void): void {
    const group = new this.THREE.Group();
    for (const m of [this.shrink, this.smear]) group.add(new this.THREE.Mesh(this.quad.geometry, m));
    compile(group);
  }

  private target(w: number, h: number): any {
    const T = this.THREE;
    return new T.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false });
  }

  private draw(renderer: any, material: any, from: any, px: readonly [number, number], to: any): void {
    material.uniforms.from.value = from; material.uniforms.px.value.set(px[0], px[1]);
    this.quad.material = material;
    renderer.setRenderTarget(to);
    renderer.render(this.scene, this.camera);
  }

  /** After a frame with water in it: keep its colours, and the turn that finds a direction in it. */
  take(renderer: any, width: number, height: number, camera: any, ground: any): void {
    if (!width || !height) return;
    const T = this.THREE, size = `${width}x${height}`;
    if (size !== this.size) {
      this.size = size;
      this.frame?.dispose(); this.small?.dispose(); this.smeared?.dispose();
      this.frame = new T.FramebufferTexture(width, height);
      this.frame.minFilter = this.frame.magFilter = T.LinearFilter;
      const w = Math.ceil(width / SHRINK), h = Math.ceil(height / SHRINK);
      this.small = this.target(w, h); this.smeared = this.target(w, h);
    }
    const { autoClear } = renderer, shadows = renderer.shadowMap?.needsUpdate;
    renderer.setRenderTarget(null);
    renderer.copyFramebufferToTexture(this.frame, null);
    renderer.autoClear = false;
    try {
      this.draw(renderer, this.shrink, this.frame, [1 / width, 1 / height], this.small);
      this.draw(renderer, this.smear, this.small.texture, [1 / this.small.width, 1 / this.small.height], this.smeared);
    } finally {
      renderer.setRenderTarget(null); renderer.setViewport(0, 0, width, height);
      renderer.autoClear = autoClear;
      if (renderer.shadowMap) renderer.shadowMap.needsUpdate = shadows;
    }
    this.uniforms.canalSeen.value = this.smeared.texture;
    this.turn.multiplyMatrices(camera.matrixWorldInverse, ground.matrixWorld).setPosition(0, 0, 0);
    (this.uniforms.canalSeenClip.value as any).multiplyMatrices(camera.projectionMatrix, this.turn);
  }

  /** Frees the copies; a later `take` makes them again. Until then the water keeps its own tones. */
  dispose(): void {
    this.frame?.dispose(); this.small?.dispose(); this.smeared?.dispose();
    this.size = ''; this.uniforms.canalSeen.value = this.none;
  }
}
