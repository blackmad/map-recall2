/**
 * Draws kit rooms (`?roomKit=1`): every module is one instanced mesh a level, placed once per shop, so a street of shops
 * is a few dozen draws however many shops it has, and a shop costs a few hundred bytes of placements. The light is in the
 * vertices (bake.ts) and a shop's colours in one row of a small palette texture; nothing here is lit by the street.
 *
 * Levels: 0 within NEAR_M of the rider, 1 within MID_M, 2 beyond; a room is drawn when its glass faces the camera and
 * its front is in view. Until a trade's file has arrived a room is its bare painted shell, never a hole.
 */
import { TIME } from '../look/timeOfDay.js';
import { posterPacks } from './density.js';
import { layoutRoom, recipeFor, type Item, type Recipe } from './layout.js';
import type { Trade } from './common.js';
import { CELL_H, CELL_W, LABEL_COLS, LABEL_ROWS, PACK_ART, PACK_ART_READY, PACK_ART_ROWS, paintLabels } from './labels.js';
import { PLANS } from './plans.js';
import { BREAD_COL, BREAD_SHEET, isBread } from './breadSheet.js';
import { isArt, SHOP_ART, SHOP_ART_READY } from './shopArt.js';
import { decodePack, LIGHT_MAX, UNITS_PER_M, type Pack, type PackModule } from './pack.js';
import { floorClimb } from './floorClimb.js';
import type { KitRoom } from './slots.js';

export const NEAR_M = 9, MID_M = 22, FAR_M = 140;
/**
 * Rooms are placed about a point near the rider, not about the layer's own origin kilometres away: there a graphics card's
 * 32-bit numbers step by up to half a millimetre, and a picture on its frame or a label on its box flickered through it as
 * the bike moved (ride notes of 2026-12-23). The point moves on when the rider is this far from it.
 */
const REBASE_M = 128;
/** Rooms change level with this much slack, so a rider on the line does not flicker between two. */
const SLACK_M = 1.5;
const PALETTE_ROWS = 1024;
/** Goods this far behind the glass take the next plainer model (m). */
const DEEP_M = 4.5;
/** ...but from across the street only from here on: a hall seen through its open doors at 12 m had walls of plain colour blocks (Damrak 89). */
const DEEP_FROM_M = 16;
/** Meshes made in one frame at most: a street that comes into view with thirty new ones would hold the frame up. */
const NEW_MESHES = 6;

const VERTEX = /* glsl */`
attribute vec4 packN; attribute vec4 packC; attribute float row;
uniform sampler2D palette; uniform float unitM;
varying vec3 vCol; varying vec3 vN; varying vec3 vW; varying float vFlags; varying vec3 vLabel;
void main() {
  float s = packC.a * 255.0 + 0.5, down = step(128.0, s); s -= 128.0 * down;
  float label = step(64.0, s); s -= 64.0 * label; float glow = step(32.0, s); s -= 32.0 * glow; float gloss = step(16.0, s); s -= 16.0 * gloss;
  vec3 lit = packC.rgb * packC.rgb * ${LIGHT_MAX.toFixed(1)};
  vec3 pal = texture2D(palette, vec2((floor(s) + 0.5) / 16.0, (row + 0.5) / ${PALETTE_ROWS}.0)).rgb;
  // A label (labels.ts): red is its light, green and blue its place on the sheet. Light below nought: the other sheet (shopArt.ts).
  float art = label * glow * gloss; glow -= art; gloss -= art;
  // Bread (breadSheet.ts) is that mark on the palette's last column: ten under, and brown until its sheet is here.
  float bread = art * step(${BREAD_COL}.0, s); if (bread > 0.5) pal = vec3(0.78, 0.55, 0.34);
  vLabel = vec3(packC.gb * (1.0 - bread / 256.0), label * lit.r * (1.0 - 2.0 * art) - 10.0 * bread); lit = mix(lit, lit.rrr, label);
  vCol = lit * pal * pal; // the palette is stored as a square root of linear light
  vFlags = glow * 2.0 + gloss;
  vec3 n = vec3(packN.xy, sqrt(max(0.0, 1.0 - dot(packN.xy, packN.xy))) * (1.0 - 2.0 * down));
  mat3 r = mat3(instanceMatrix);
  vN = normalize(r * n);
  vec4 w = instanceMatrix * vec4(position * unitM, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * modelViewMatrix * w;
}`;
/** Evening and night: the shop's lamps are warmer (look/timeOfDay.ts). By day no text. */
const WARM = TIME ? ` * vec3(${TIME.kit.map(v => v.toFixed(3)).join(', ')})` : '';
const FRAGMENT = /* glsl */`
uniform vec3 eye; uniform float exposure; uniform sampler2D labels; uniform sampler2D shopArt; uniform sampler2D crust;
varying vec3 vCol; varying vec3 vN; varying vec3 vW; varying float vFlags; varying vec3 vLabel;
void main() {
  vec4 art = texture2D(labels, vLabel.xy) * step(0.0001, vLabel.z);
  vec2 ax = dFdx(vLabel.xy), ay = dFdy(vLabel.xy);
  float light = abs(vLabel.z);
  if (vLabel.z < -9.0) { art = textureGrad(crust, vLabel.xy, ax, ay); light -= 10.0; } else if (vLabel.z < -0.0001) art = textureGrad(shopArt, vLabel.xy, ax, ay);
  vec3 c = vCol * (1.0 - art.a) + art.rgb * light;
  float gloss = step(0.5, mod(vFlags, 2.0)), glow = step(1.5, vFlags);
  // Lacquer and wrappers catch the ceiling lamps and a little of the bright street behind the rider.
  vec3 v = normalize(eye - vW), n = normalize(vN), h = normalize(v + vec3(0.0, 0.0, 1.0));
  float f = pow(1.0 - max(0.0, dot(n, v)), 4.0);
  c += gloss * (0.55 * pow(max(0.0, dot(n, h)), 42.0) + 0.16 * f) * vec3(1.0, 0.97, 0.92);
  c *= exposure * mix(1.0, 1.35, glow)${WARM};
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SHELL_VERTEX = /* glsl */`
attribute vec2 face; attribute float row; attribute float light;
uniform sampler2D palette;
varying vec3 vCol; varying vec3 vRoom; varying float vLight; varying vec2 vFace; varying float vPat;
void main() {
  vec3 size = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), at = position;
  // A slanted side wall (fit.ts): the matrix's unused row holds how far in the left and right walls stand at the back.
  float u = at.x + 0.5; at.x += (1.0 - at.y) * (instanceMatrix[0].w * (1.0 - u) - instanceMatrix[1].w * u);
  mat4 place = instanceMatrix; place[0].w = 0.0; place[1].w = 0.0;
  vRoom = at * size; vLight = light; vFace = face;
  vec4 p = texture2D(palette, vec2((face.x + 0.5) / 16.0, (row + 0.5) / ${PALETTE_ROWS}.0));
  vCol = p.rgb * p.rgb; vPat = floor(p.a * 255.0 / 32.0 + 0.5);
  gl_Position = projectionMatrix * modelViewMatrix * (place * vec4(at, 1.0));
}`;
/** Floors and walls draw their boards and tiles here, fading out where a joint is thinner than a pixel. */
const SHELL_FRAGMENT = /* glsl */`
uniform float exposure;
varying vec3 vCol; varying vec3 vRoom; varying float vLight; varying vec2 vFace; varying float vPat;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.55); }
float joint(float x, float w) { float d = abs(fract(x) - 0.5), a = fwidth(x); return smoothstep(0.5 - w - a, 0.5 - w + a * 0.5, d) * clamp(w / max(a, 1e-4) * 3.0, 0.0, 1.0); }
void main() {
  vec3 c = vCol;
  if (vFace.y > 0.5 && vFace.y < 1.5) {
    if (vPat > 0.5 && vPat < 1.5) { float r = floor(vRoom.x / 0.14); float y = vRoom.y / 1.3 + hash(vec2(r, 3.0)); c *= 0.9 + 0.2 * hash(vec2(r, floor(y))); c *= 1.0 - 0.4 * max(joint(vRoom.x / 0.14 + 0.5, 0.012), joint(y + 0.5, 0.0015)); }
    else if (vPat < 2.5 && vPat > 1.5) { vec2 q = vRoom.xy / 0.6; c *= 0.97 + 0.06 * hash(floor(q)); c *= 1.0 - 0.22 * max(joint(q.x + 0.5, 0.005), joint(q.y + 0.5, 0.005)); }
    else if (vPat > 2.5) { vec2 q = vRoom.xy / 0.4; float k = mod(floor(q.x) + floor(q.y), 2.0), a = max(fwidth(q.x), fwidth(q.y)); c = mix(c, vPat > 3.5 ? c * 0.3 : vec3(0.93, 0.42, 0.5), k * 0.62 * (1.0 - smoothstep(0.5, 1.5, a)) + 0.31 * smoothstep(0.5, 1.5, a)); }
  } else if (vFace.y > 1.5 && vPat > 0.5) c *= 1.0 - 0.16 * joint((vFace.y > 2.5 ? vRoom.y : vRoom.x) / 0.3, 0.012);
  gl_FragColor = vec4(c * vLight * exposure${WARM}, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SHADOW_FRAGMENT = /* glsl */`
varying vec2 vUv2;
void main() { vec2 d = max(abs(vUv2) - 0.55, 0.0) / 0.45; float a = 0.42 * pow(max(0.0, 1.0 - length(d)), 1.6); gl_FragColor = vec4(0.09, 0.06, 0.05, a); }`;
/** The pane: next to nothing head on, the sky and the street's pale walls as it turns away. */
const GLASS_FRAGMENT = /* glsl */`
uniform vec3 eye; varying vec3 vW; varying vec3 vN;
void main() {
  vec3 v = normalize(eye - vW), n = normalize(vN), r = reflect(-v, n);
  float f = 0.03 + 0.62 * pow(1.0 - abs(dot(n, v)), 3.6);
  vec3 c = mix(vec3(0.50, 0.44, 0.40), vec3(0.74, 0.85, 0.96), smoothstep(-0.02, 0.38, r.z));
  gl_FragColor = vec4(c${TIME ? ` * ${TIME.ambient.toFixed(3)}` : ''}, f);
  #include <colorspace_fragment>
}`;

/** How far a lit shop's light reaches past the sides of its glass and out over the pavement (m). */
const SPILL_M = [0.8, 3.6] as const;
const SPILL_VERTEX = 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * (instanceMatrix * vec4(position, 1.0)); }';
const SPILL_FRAGMENT = /* glsl */`
varying vec2 vAt;
void main() { float side = 1.0 - smoothstep(0.24 + 0.1 * vAt.y, 0.5, abs(vAt.x)), out1 = 1.0 - vAt.y; gl_FragColor = vec4(vec3(${(TIME?.spill ?? [0, 0, 0]).map(v => v.toFixed(3)).join(', ')}) * side * out1 * out1, 1.0); }`;

const PATTERN = { plain: 0, planks: 1, tiles: 2, checker: 3, board: 4, panels: 1 } as const;
type Placed = { room: KitRoom; recipe: Recipe; items: Item[]; row: number; z: number; /** Climb of the floor to the back (floorClimb); undefined until the ground is known. */ climb?: number; level: number; /** Far enough off for plain goods deep inside. */ plain?: boolean; /** Centre of the glass, for distance and view. */ cx: number; cy: number; r: number };
type Batch = { mesh: any; row: any; module: PackModule; level: number; used: number };

/** The five inside faces of a unit room, gently lit: brighter under the lamps and by the window, soft in the corners. */
function shellGeometry(THREE: any): any {
  const pos: number[] = [], face: number[] = [], light: number[] = [], idx: number[] = [], N = 8;
  const soft = (t: number): number => { const d = Math.min(t, 1 - t); return 1 - 0.42 * Math.exp(-d * 9); };
  const side = (o: number[], u: number[], v: number[], col: number, kind: number, k: (a: number, b: number) => number): void => {
    const base = pos.length / 3;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const a = i / N, b = j / N; pos.push(o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + u[2] * a + v[2] * b); face.push(col, kind); light.push(k(a, b)); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = base + j * (N + 1) + i, c = a + N + 1; idx.push(a, a + 1, c + 1, a, c + 1, c); }
  };
  side([-0.5, 0, 0], [1, 0, 0], [0, 1, 0], 5, 1, (a, b) => 0.98 * soft(a) * (1 - 0.42 * Math.exp(-b * 9)) * (0.86 + 0.2 * b));
  side([0.5, 0, 0], [-1, 0, 0], [0, 0, 1], 1, 2, (a, b) => 0.92 * soft(a) * soft(b) * (0.82 + 0.26 * b));
  side([-0.5, 0, 0], [0, 1, 0], [0, 0, 1], 1, 3, (a, b) => 0.88 * (1 - 0.42 * Math.exp(-a * 9)) * soft(b) * (0.82 + 0.26 * b));
  side([0.5, 1, 0], [0, -1, 0], [0, 0, 1], 1, 3, (a, b) => 0.88 * (1 - 0.42 * Math.exp(-(1 - a) * 9)) * soft(b) * (0.82 + 0.26 * b));
  side([-0.5, 1, 1], [1, 0, 0], [0, -1, 0], 14, 0, (a, b) => 0.95 * soft(a) * (1 - 0.3 * Math.exp(-(1 - b) * 9)));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('face', new THREE.Float32BufferAttribute(face, 2)); g.setAttribute('light', new THREE.Float32BufferAttribute(light, 1)); g.setIndex(idx);
  return g;
}

/** The label sheet, painted once; where there is no page to paint on (tests) every label is its bare colour. */
function clearTexture(THREE: any): any { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; }
function labelTexture(THREE: any): any {
  const page = typeof document === 'undefined' ? null : document.createElement('canvas'), ink = page?.getContext('2d') ?? null;
  if (!page || !ink) return clearTexture(THREE);
  page.width = CELL_W * LABEL_COLS; page.height = CELL_H * LABEL_ROWS; paintLabels(ink);
  const t = new THREE.CanvasTexture(page);
  t.flipY = false; t.premultiplyAlpha = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  return t;
}

/** The pictured fronts over the painted ones, once they are here; without them the painted labels stay. */
function packArt(texture: any, url: string, done: () => void): void {
  const ink = (texture.image as HTMLCanvasElement).getContext?.('2d'); if (!ink) return;
  const img = new Image();
  img.onload = () => { ink.drawImage(img, 0, 0, CELL_W * LABEL_COLS, CELL_H * PACK_ART_ROWS); texture.needsUpdate = true; done(); };
  img.onerror = () => console.warn('room kit: pack pictures unavailable');
  img.src = url;
}

/** A sheet of pictures (covers and posters, bread), put in place once it is here; without it each piece keeps its plain colour. */
function sheetInto(THREE: any, slot: { value: any }, url: string, done: () => void): void {
  if (typeof Image === 'undefined') return;
  const img = new Image();
  img.onload = () => {
    const t = new THREE.Texture(img), clear = slot.value;
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    slot.value = t; clear.dispose(); done();
  };
  img.onerror = () => { console.warn(`room kit: ${url} unavailable`); done(); };
  img.fetchPriority = 'low'; img.src = url;
}

export class RoomKitLayer {
  readonly root: any;
  private artAsked = false; private readonly sheets = { shopArt: 'unasked', crust: 'unasked' } as Record<'shopArt' | 'crust', 'unasked' | 'loading' | 'done'>;
  private readonly rooms = new Map<string, Placed[]>();
  private readonly packs = new Map<string, Pack | 'loading' | 'failed'>();
  private readonly batches = new Map<string, Batch>();
  private readonly module = new Map<string, { pack: Pack; m: PackModule }>();
  private readonly palette: any; private readonly material: any; private readonly shell: any; private readonly shadow: any; private readonly glass: any;
  /** Evening and night: the lit shop's light on the pavement before it, one draw; empty by day. */
  private readonly spill: any[] = [];
  private readonly uniforms: { palette: { value: any }; labels: { value: any }; shopArt: { value: any }; crust: { value: any }; eye: { value: any }; exposure: { value: number }; unitM: { value: number } };
  private rows = 0; private readonly rowOf = new Map<string, number>(); private dirty = true; private shown = '';
  readonly stats = { rooms: 0, drawnRooms: 0, instances: 0, draws: 0, triangles: 0, bytes: 0, packKB: 0, packMs: 0, fillMs: 0, levels: [0, 0, 0] };

  constructor(private readonly THREE: any, private readonly opts: { base: string; liftOf: (chunk: string, id: string) => number | undefined; /** The ground's height at a layer point (metres), NaN while unknown. */ groundAt?: (x: number, y: number) => number; repaint: () => void; exposure?: number; /** Full detail within this of the rider (NEAR_M). */ nearM?: number }) {
    this.root = new THREE.Group(); this.root.name = 'room-kit';
    this.palette = new THREE.DataTexture(new Uint8Array(16 * PALETTE_ROWS * 4), 16, PALETTE_ROWS); this.palette.needsUpdate = true;
    this.uniforms = { palette: { value: this.palette }, labels: { value: labelTexture(THREE) }, shopArt: { value: clearTexture(THREE) }, crust: { value: clearTexture(THREE) }, eye: { value: new THREE.Vector3() }, exposure: { value: opts.exposure ?? 1 }, unitM: { value: 1 / UNITS_PER_M } };
    const make = (vertexShader: string, fragmentShader: string, more: object = {}): any => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: this.uniforms, ...more });
    this.material = make(VERTEX, FRAGMENT); this.shell = this.instanced(shellGeometry(THREE), make(SHELL_VERTEX, SHELL_FRAGMENT), 'shell', true);
    const flat = (vertices: number[], n: number[]): any => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
    this.shadow = this.instanced(flat([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), make('varying vec2 vUv2; void main() { vUv2 = position.xy; gl_Position = projectionMatrix * modelViewMatrix * (instanceMatrix * vec4(position, 1.0)); }', SHADOW_FRAGMENT, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 'shadow', false);
    this.glass = this.instanced(flat([0.5, 0, 0, -0.5, 0, 0, -0.5, 0, 1, 0.5, 0, 1], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), make('varying vec3 vW; varying vec3 vN; void main() { vec4 w = instanceMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * w; }', GLASS_FRAGMENT, { transparent: true, depthWrite: false }), 'glass', false);
    this.shadow.mesh.renderOrder = 1; this.glass.mesh.renderOrder = 2;
    if (TIME) {
      const spill = this.instanced(flat([-0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0, 0.5, 0, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), make(SPILL_VERTEX, SPILL_FRAGMENT, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 }), 'spill', false);
      spill.mesh.renderOrder = 1; this.spill.push(spill);
    }
  }
  private instanced(geometry: any, material: any, name: string, rows: boolean): Batch {
    const THREE = this.THREE, mesh = new THREE.InstancedMesh(geometry, material, 16), row = new THREE.InstancedBufferAttribute(new Float32Array(16), 1);
    if (rows) geometry.setAttribute('row', row);
    mesh.name = `room-kit/${name}`; mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; mesh.castShadow = mesh.receiveShadow = false;
    this.root.add(mesh);
    return { mesh, row: rows ? row : null, module: null as unknown as PackModule, level: 0, used: 0 };
  }

  /** The rooms of an installed wall chunk; an empty list takes them away. */
  setChunk(chunk: string, rooms: readonly KitRoom[]): void {
    if (!rooms.length) { if (this.rooms.delete(chunk)) this.dirty = true; return; }
    this.rooms.set(chunk, rooms.map(room => {
      let seed = 2166136261; for (const ch of `${room.seed}|${room.key}`) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
      seed >>>= 0;
      const recipe = recipeFor(room.trade, room.key, seed);
      for (const p of [...PLANS[room.trade].packs, ...posterPacks(room.trade)]) this.want(p); this.want('any');
      return { room, recipe, items: layoutRoom(room.trade, room, seed), row: this.paletteRow(`${room.trade}|${recipe.palette.join()}`, recipe), z: 0, level: -1, cx: room.at[0] + room.ay[0] * room.D, cy: room.at[1] + room.ay[1] * room.D, r: Math.hypot(room.W / 2, room.H) };
    }));
    this.dirty = true;
  }
  private paletteRow(key: string, r: Recipe): number {
    const held = this.rowOf.get(key); if (held !== undefined) return held;
    const row = this.rows++ % PALETTE_ROWS, d = this.palette.image.data as Uint8Array, lin = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    r.palette.forEach((hex, i) => { const n = parseInt(hex.slice(1), 16), o = (row * 16 + i) * 4; for (let k = 0; k < 3; k++) d[o + k] = Math.round(255 * Math.sqrt(lin(((n >> (16 - 8 * k)) & 255) / 255))); d[o + 3] = i === 5 ? PATTERN[r.floor] * 32 : i === 1 ? PATTERN[r.wall] * 32 : 0; });
    this.palette.needsUpdate = true; this.rowOf.set(key, row);
    return row;
  }
  /** Fetch a trade's modules, once. */
  want(trade: Trade | 'any'): void {
    if (this.packs.has(trade)) return;
    this.packs.set(trade, 'loading');
    if (PACK_ART_READY && !this.artAsked) { this.artAsked = true; packArt(this.uniforms.labels.value, `${this.opts.base}/${PACK_ART}`, () => { this.dirty = true; this.opts.repaint(); }); }
    const t0 = performance.now();
    void fetch(`${this.opts.base}/${trade}.bin`).then(r => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); }).then(b => {
      const pack = decodePack(b); this.packs.set(trade, pack); for (const m of pack.modules) this.module.set(m.id, { pack, m });
      this.stats.packKB += Math.round(b.byteLength / 1024); this.stats.packMs = Math.max(this.stats.packMs, performance.now() - t0); this.dirty = true; this.opts.repaint();
    }).catch(e => { this.packs.set(trade, 'failed'); console.warn(`room kit: ${trade} unavailable`, e); });
  }
  get loading(): boolean { return this.sheets.shopArt === 'loading' || this.sheets.crust === 'loading' || [...this.packs.values()].includes('loading'); }
  /** Compile the kit's programs while the ride loads, not in the first frame that shows a shop. `compile` must be the shared
   *  frame's: a program is keyed by the scene's lights, fog and tone curve, so one built against a bare scene is never used. */
  warm(compile: (object: any) => void): void {
    const THREE = this.THREE, warmGeo = new THREE.BufferGeometry();
    warmGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    warmGeo.setAttribute('packN', new THREE.BufferAttribute(new Int8Array(12), 4, true));
    warmGeo.setAttribute('packC', new THREE.BufferAttribute(new Uint8Array(12), 4, true));
    warmGeo.setIndex(new THREE.BufferAttribute(new Uint16Array([0, 1, 2]), 1));
    const spare = this.instanced(warmGeo, this.material, 'warm', true), held = [this.shell, this.shadow, this.glass, ...this.spill, spare].map(b => { const v = b.mesh.visible; b.mesh.visible = true; return v; });
    compile(this.root);
    [this.shell, this.shadow, this.glass, ...this.spill, spare].forEach((b, i) => { b.mesh.visible = held[i]; }); this.root.remove(spare.mesh); spare.mesh.geometry.dispose();
  }
  /** Fetch a sheet of pictures when the first mesh that shows it is made, once. */
  private sheet(slot: 'shopArt' | 'crust', file: string): void {
    if (this.sheets[slot] !== 'unasked') return;
    this.sheets[slot] = 'loading'; sheetInto(this.THREE, this.uniforms[slot], `${this.opts.base}/${file}`, () => { this.sheets[slot] = 'done'; this.dirty = true; this.opts.repaint(); });
  }
  private made = 0;
  private batch(id: string, level: number): Batch | null {
    const key = `${id}#${level}`, held = this.batches.get(key); if (held) return held;
    const at = this.module.get(id); if (!at) return null;
    if (this.made++ >= NEW_MESHES) { this.dirty = true; this.opts.repaint(); return this.batches.get(`${id}#2`) ?? this.batches.get(`${id}#1`) ?? this.batches.get(`${id}#0`) ?? null; }
    const THREE = this.THREE, l = at.m.levels[level], g = new THREE.BufferGeometry(), ib = new THREE.InterleavedBuffer(new Int16Array(at.pack.buffer, l.v, l.vn * 6), 6), bytes = new Int8Array(at.pack.buffer, l.v, l.vn * 12), ubytes = new Uint8Array(at.pack.buffer, l.v, l.vn * 12);
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0, false));
    // The normal's and colour's bytes share the vertex: own small arrays, as three.js wants one type per buffer.
    const n = new Int8Array(l.vn * 4), c = new Uint8Array(l.vn * 4);
    let art = false, bread = false;
    for (let i = 0; i < l.vn; i++) { const slot = ubytes[i * 12 + 11]; if (isBread(slot)) bread = true; else if (isArt(slot)) art = true; n[i * 4] = bytes[i * 12 + 6]; n[i * 4 + 1] = bytes[i * 12 + 7]; for (let k = 0; k < 4; k++) c[i * 4 + k] = ubytes[i * 12 + 8 + k]; }
    g.setAttribute('packN', new THREE.BufferAttribute(n, 4, true)); g.setAttribute('packC', new THREE.BufferAttribute(c, 4, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(at.pack.buffer, l.i, l.in), 1));
    if (art && SHOP_ART_READY) this.sheet('shopArt', SHOP_ART); if (bread) this.sheet('crust', BREAD_SHEET);
    const b = this.instanced(g, this.material, key, true); b.module = at.m; b.level = level;
    this.stats.bytes += l.vn * 20 + l.in * 2; this.batches.set(key, b);
    return b;
  }

  /** Per frame: which rooms show at which level; instances are rewritten only when that changes. */
  update(eye: { x: number; y: number; z: number }, clipFromLocal: any): void {
    const at = this.root.position;
    if (Math.hypot(eye.x - at.x, eye.y - at.y) > REBASE_M) { at.set(Math.round(eye.x), Math.round(eye.y), 0); this.root.updateMatrix(); this.dirty = true; }
    this.uniforms.eye.value.set(eye.x - at.x, eye.y - at.y, eye.z);
    const m = clipFromLocal.elements as number[], pick: string[] = [], list: Placed[] = [];
    for (const [chunk, rooms] of this.rooms) for (const [i, p] of rooms.entries()) {
      const dx = eye.x - p.cx, dy = eye.y - p.cy, d = Math.hypot(dx, dy), out = dx * p.room.ay[0] + dy * p.room.ay[1];
      const z = this.opts.liftOf(chunk, p.room.id); if (z === undefined) continue;
      if (z !== p.z) { p.z = z; p.climb = undefined; this.dirty = true; }
      if (d > FAR_M || out < -0.1) continue;
      if (p.climb === undefined && this.opts.groundAt) { p.climb = floorClimb(p.room, p.room.z0 + z, this.opts.groundAt); if (p.climb) this.dirty = true; }
      // In view: the front's sphere against the four side planes of the clip box.
      const cz = p.room.z0 + p.z + p.room.H / 2, w = m[3] * p.cx + m[7] * p.cy + m[11] * cz + m[15]; let seen = true;
      for (const [a, s] of [[0, 1], [0, -1], [1, 1], [1, -1]] as const) { const A = m[3] + s * m[a], B = m[7] + s * m[4 + a], C = m[11] + s * m[8 + a], e = w + s * (m[a] * p.cx + m[4 + a] * p.cy + m[8 + a] * cz + m[12 + a]); if (e < -(p.r + 0.5) * Math.hypot(A, B, C)) { seen = false; break; } }
      if (!seen) continue;
      const near = (this.opts.nearM ?? NEAR_M) + (p.level === 0 ? SLACK_M : 0), mid = MID_M + (p.level >= 0 && p.level < 2 ? SLACK_M : 0);
      p.level = d < near ? 0 : d < mid ? 1 : 2; p.plain = d > DEEP_FROM_M - (p.plain ? SLACK_M : 0);
      list.push(p); pick.push(`${chunk}/${i}/${p.level}${p.plain ? 'p' : ''}`);
    }
    const key = pick.join('|');
    if (key === this.shown && !this.dirty) return;
    this.shown = key; this.dirty = false; this.fill(list);
  }
  private fill(list: Placed[]): void {
    const t0 = performance.now(), THREE = this.THREE, all = [this.shell, this.shadow, this.glass, ...this.spill, ...this.batches.values()];
    for (const b of all) b.used = 0; this.made = 0;
    const levels = [0, 0, 0], ox = this.root.position.x, oy = this.root.position.y;
    const add = (b: Batch, row: number, e: number[]): void => {
      if (b.used >= b.mesh.instanceMatrix.count) {
        const n = b.used * 2, im = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16); im.array.set(b.mesh.instanceMatrix.array); b.mesh.instanceMatrix = im;
        if (b.row) { const r = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); r.array.set(b.row.array); b.row = r; b.mesh.geometry.setAttribute('row', r); }
      }
      b.mesh.instanceMatrix.array.set(e, b.used * 16); if (b.row) b.row.array[b.used] = row; b.used++;
    };
    for (const p of list) {
      const { room } = p, [ax, bx] = [room.ax, room.ay], climb = p.climb ?? 0, z = room.z0 + p.z; levels[p.level]++;
      // Room frame to layer metres: x along ax, y along ay.
      const mat = (x: number, y: number, zz: number, yaw: number, sx: number, sy: number, sz: number): number[] => { const c = Math.cos(yaw), s = Math.sin(yaw); return [(ax[0] * c + bx[0] * s) * sx, (ax[1] * c + bx[1] * s) * sx, 0, 0, (-ax[0] * s + bx[0] * c) * sy, (-ax[1] * s + bx[1] * c) * sy, 0, 0, 0, 0, sz, 0, room.at[0] - ox + ax[0] * x + bx[0] * y, room.at[1] - oy + ax[1] * x + bx[1] * y, z + zz, 1]; };
      const box = mat(0, 0, climb * room.D, 0, room.W, room.D, room.H); box[6] = -climb * room.D; box[3] = (room.tl ?? 0) / room.W; box[7] = (room.tr ?? 0) / room.W; add(this.shell, p.row, box);
      for (const it of p.items) {
        const up = climb * (room.D - it.y);
        // Deep in a hall the shelves are as far off as a shop across the street.
        const b = this.batch(it.id, Math.min(2, p.level + (room.D - it.y > DEEP_M && (p.level === 0 || p.plain) ? 1 : 0))); if (!b) continue;
        add(b, p.row, mat(it.x, it.y, it.z + up, it.yaw, it.sx, it.sy, it.sz));
        if (it.shadow && p.level < 2) add(this.shadow, 0, mat(it.x, it.y + it.shadow[1], it.z + 0.004 + up, 0, it.shadow[0] + 0.22, it.shadow[1] + 0.22, 1));
      }
      if (p.level < 2) for (const [x0, x1] of room.bays) add(this.glass, 0, mat((x0 + x1) / 2, room.D - 0.02, 0, 0, x1 - x0, 1, room.H));
      for (const spill of this.spill) for (const [x0, x1] of room.bays) {
        const x = (x0 + x1) / 2, y = room.D + 1, g = this.opts.groundAt?.(room.at[0] + ax[0] * x + bx[0] * y, room.at[1] + ax[1] * x + bx[1] * y) ?? NaN;
        if (Number.isFinite(g)) add(spill, 0, mat(x, room.D + 0.05, g - z + 0.05, 0, x1 - x0 + 2 * SPILL_M[0], SPILL_M[1], 1));
      }
    }
    const s = this.stats; s.drawnRooms = list.length; s.rooms = [...this.rooms.values()].reduce((n, r) => n + r.length, 0); s.instances = 0; s.draws = 0; s.triangles = 0; s.levels = levels;
    for (const b of [this.shell, this.shadow, this.glass, ...this.spill, ...this.batches.values()]) {
      b.mesh.count = b.used; b.mesh.visible = b.used > 0; if (!b.used) continue;
      b.mesh.instanceMatrix.needsUpdate = true; if (b.row) b.row.needsUpdate = true;
      s.instances += b.used; s.draws++; s.triangles += b.used * b.mesh.geometry.index.count / 3;
    }
    s.fillMs = +(performance.now() - t0).toFixed(2);
  }
  dispose(): void { for (const b of [this.shell, this.shadow, this.glass, ...this.spill, ...this.batches.values()]) { b.mesh.geometry.dispose(); b.mesh.dispose(); } this.material.dispose(); this.palette.dispose(); this.root.removeFromParent(); }
}
