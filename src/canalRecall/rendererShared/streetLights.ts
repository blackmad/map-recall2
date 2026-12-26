/**
 * The street lamps' light, for the evening and the night (look/timeOfDay.ts). By day nothing here is made.
 *
 * The lamps stand where the city's registers have them: the layers that draw them (street furniture, hanging lamps) hand
 * over their heads. The nearest LIT of them are real lights, so walls, trees, paving and the bike take their glow; every
 * other one in reach lays a soft round of light on the street (one draw), and every head shines (one draw). A lamp that
 * joins or leaves the nearest fades over the distance between it and the next, so nothing blinks as the rider passes.
 */
import type { TimeLook } from '../look/timeOfDay.js';

/** One lamp in the layers' metres (east, north from the city's origin): its head's height and the ground under it. */
export interface LampAt { readonly x: number; readonly y: number; readonly z: number; readonly ground: number }

/** Real lights at once, a constant number: three.js builds every lit program for it. Each costs about 0.3 ms a frame on David's Mac at the Amstel. */
export const LIT = 4;
/** Metres over which the farthest of the nearest gives way to the next. */
const YIELD_M = 7;
const REACH_M = 260, POOL_M = 7.5, REBUILD_M = 12, LIGHT_REACH_M = 21;

export interface LampPick { readonly index: number; readonly weight: number }
/** The `n` nearest lamps to (x, y) and how strongly each is lit: 1 well inside, 0 where the next one is as near. */
export function nearestLamps(lamps: readonly LampAt[], x: number, y: number, n = LIT, reach = 70): LampPick[] {
  const near: { index: number; d: number }[] = [];
  lamps.forEach((l, index) => {
    const d = Math.hypot(l.x - x, l.y - y);
    if (d > reach || (near.length > n && d >= near[n].d)) return;
    let at = near.length; while (at > 0 && near[at - 1].d > d) at--;
    near.splice(at, 0, { index, d }); if (near.length > n + 1) near.pop();
  });
  const edge = Math.min(reach, near[n]?.d ?? reach);
  return near.slice(0, n).map(({ index, d }) => ({ index, weight: Math.max(0, Math.min(1, (edge - d) / YIELD_M)) }));
}

const HEAD_VERTEX = /* glsl */`
uniform float pixels;
varying float vNear;
void main() {
  // Half a metre before its lamp, or the lamp's own glass hides it.
  vec4 eye = modelViewMatrix * vec4(position, 1.0);
  eye.xyz *= max(0.2, 1.0 - 0.5 / length(eye.xyz));
  vec4 at = projectionMatrix * eye;
  gl_Position = at;
  gl_PointSize = clamp(pixels * 0.95 / at.w, 3.0, pixels * 0.075);
  vNear = 1.0 - smoothstep(${(REACH_M * 0.6).toFixed(1)}, ${REACH_M.toFixed(1)}, at.w);
}`;
const HEAD_FRAGMENT = /* glsl */`
uniform vec3 colour; uniform float strength;
varying float vNear;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  if (r > 1.0) discard;
  float core = 1.0 - smoothstep(0.08, 0.2, r), halo = pow(1.0 - r, 2.6);
  gl_FragColor = vec4((mix(colour, vec3(1.0, 0.95, 0.85), core) * core + colour * halo * 0.38) * strength * vNear, 1.0);
}`;
const POOL_VERTEX = /* glsl */`
attribute float strength;
varying vec2 vAt; varying float vK;
void main() {
  vAt = position.xy; vK = strength;
  vec4 at = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vK *= 1.0 - smoothstep(${(REACH_M * 0.55).toFixed(1)}, ${(REACH_M * 0.9).toFixed(1)}, at.w);
  gl_Position = at;
}`;
const POOL_FRAGMENT = /* glsl */`
uniform vec3 colour;
varying vec2 vAt; varying float vK;
void main() { float r = min(1.0, length(vAt)); gl_FragColor = vec4(colour * vK * pow(1.0 - r * r, 2.0), 1.0); }`;

export class StreetLights {
  /** Heads and rounds, in the layers' metres; the frame places it like their own scenes. */
  readonly root: any;
  /** The real lights, in the frame's own world (metres from the eye). */
  readonly lights: any[] = [];
  readonly stats = { lamps: 0, inReach: 0, lit: 0 };
  private readonly sources = new Map<string, readonly LampAt[]>();
  private lamps: LampAt[] = [];
  private shown: LampAt[] = [];
  private at: [number, number] | null = null;
  private picks: LampPick[] = []; private pickedAt: [number, number] = [Infinity, Infinity];
  private heads: any = null; private pools: any = null;
  private readonly headMaterial: any; private readonly poolMaterial: any;

  constructor(private readonly THREE: any, private readonly look: TimeLook) {
    const s = look.street, colour = new THREE.Color(s.colour);
    this.root = new THREE.Group(); this.root.name = 'street-lights';
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false };
    this.headMaterial = new THREE.ShaderMaterial({ vertexShader: HEAD_VERTEX, fragmentShader: HEAD_FRAGMENT, uniforms: { colour: { value: colour }, strength: { value: s.head }, pixels: { value: 900 } }, ...add });
    this.poolMaterial = new THREE.ShaderMaterial({ vertexShader: POOL_VERTEX, fragmentShader: POOL_FRAGMENT, uniforms: { colour: { value: colour } }, ...add, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 });
    if (s.light > 0) for (let i = 0; i < LIT; i++) {
      const light = new THREE.PointLight(s.colour, 0, LIGHT_REACH_M, 1);
      light.name = `street-light-${i}`; light.castShadow = false; this.lights.push(light);
    }
  }
  /** A layer's lamps, whole; an empty list takes them away. */
  set(source: string, lamps: readonly LampAt[]): void { this.sources.set(source, lamps); this.lamps = [...this.sources.values()].flat(); this.stats.lamps = this.lamps.length; this.at = null; }

  /** Per frame: `x, y` the eye in the layers' metres, `toWorld` from those metres to the frame's world, `pixels` the height of the picture. */
  update(x: number, y: number, pixels: number, toWorld: (p: LampAt) => readonly number[]): boolean {
    this.headMaterial.uniforms.pixels.value = pixels;
    const moved = !this.at || Math.hypot(this.at[0] - x, this.at[1] - y) > REBUILD_M;
    if (moved) this.rebuild(x, y);
    const k = this.look.street, again = moved || Math.hypot(this.pickedAt[0] - x, this.pickedAt[1] - y) > 0.1;
    if (again) { this.picks = this.lights.length ? nearestLamps(this.shown, x, y) : []; this.pickedAt = [x, y]; }
    const picks = this.picks;
    this.stats.lit = picks.length;
    this.lights.forEach((light, i) => {
      const p = picks[i]; light.intensity = p ? k.light * p.weight : 0;
      if (p) { const w = toWorld(this.shown[p.index]); light.position.set(w[0], w[1], w[2] - 0.35); }
      light.updateMatrixWorld?.();
    });
    if (this.pools && again) {
      const a = this.pools.geometry.getAttribute('strength'); a.array.fill(k.pool);
      for (const p of picks) a.array[p.index] = k.pool * (1 - p.weight);
      a.needsUpdate = true;
    }
    return this.shown.length > 0;
  }
  private rebuild(x: number, y: number): void {
    const { THREE } = this;
    this.at = [x, y]; this.shown = this.lamps.filter(l => Math.hypot(l.x - x, l.y - y) < REACH_M); this.stats.inReach = this.shown.length;
    this.clear();
    if (!this.shown.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(this.shown.flatMap(l => [l.x, l.y, l.z])), 3));
    this.heads = new THREE.Points(g, this.headMaterial); this.heads.name = 'street-lights/heads'; this.heads.renderOrder = 20;
    this.heads.frustumCulled = false; this.root.add(this.heads);
    if (!this.look.street.pool) return;
    const disc = new THREE.CircleGeometry(1, 16); disc.setAttribute('strength', new THREE.InstancedBufferAttribute(new Float32Array(this.shown.length), 1));
    this.pools = new THREE.InstancedMesh(disc, this.poolMaterial, this.shown.length); this.pools.name = 'street-lights/pools'; this.pools.renderOrder = 19; this.pools.frustumCulled = false;
    const m = new THREE.Matrix4();
    this.shown.forEach((l, i) => { const r = POOL_M * Math.max(0.6, Math.min(1.3, (l.z - l.ground) / 7)); this.pools.setMatrixAt(i, m.makeScale(r, r, 1).setPosition(l.x, l.y, l.ground + 0.08)); });
    this.root.add(this.pools);
  }
  private clear(): void {
    for (const o of [this.heads, this.pools]) if (o) { this.root.remove(o); o.geometry.dispose(); o.dispose?.(); }
    this.heads = this.pools = null;
  }
}
