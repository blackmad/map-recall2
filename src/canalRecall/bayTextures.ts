/**
 * Hand-drawn Amsterdam bay textures for the rendering spike. One bay wide and
 * one storey tall (about 1 px per cm), drawn twice: a colour pass, and a tint
 * mask (R = wall, G = accent such as door leaf, shutters, awning) so a shader
 * can recolour walls and accents per building without a canvas per colour.
 * One look, `photo` (CC0 ambientCG brick, shaded detail); the outlined storybook painter was deleted 2026-11-29
 * (#405, photo look only). Browser only.
 */
import { shopPassOn } from './shopProps/flags.js';
import { ERA_SHAPE, SHUTTERED_OCCUPANCY } from './look/eraWindows.js';
import { paintedShuttersClear, shutterDoorClearOn } from './shutterDoorClear.js';
import { hashSeed } from './wallBays.js';
import { PUI, RETAIL_HELD_KINDS, retailGroundOn } from './retailTemplates.js';
import { PALETTES, periodForYear, type Period, type TexturedLook } from './look/palette.js';
// The glazing gradient: the measured city glass (look/cityGlass.ts), shared with the analytic redraw (look/windowSdf.ts).
import { GLASS_STOPS } from './look/windowSdf.js';
import { BAR_HALF, frameColour as frameColourOf, frameWidth } from './look/clearWindows.js';
import { paintSurface, wallSurfaceOn, wallSurfaceStrength, type CellPart } from './look/wallSurface.js';
import { stoneAccentsOn, stoneCellHex } from './look/stoneAccents.js';
import { windowRecessOn } from './look/windowRecess.js';
import { doorRecessOn, DOOR_REVEAL_PX } from './look/doorRecess.js';

export const PX_PER_M = 100;
export const BAY_PX = 520;
export const STOREY_PX = 310;
export const GROUND_PX = 340;

/** The textured Building looks (look/palette.ts). */
export type Look = TexturedLook;
/** Construction periods inform palette and details; opening family is independent (the palette's one era scheme). */
export type Archetype = Period;
export type BayKind = 'plain' | 'groundDoor' | 'groundShop' | 'shopCafe' | 'shopWindow' | 'shopBar' | 'shopDeli' | 'shopFlorist' | 'shopBike' | 'ground' | 'upper' | 'upperTall' | 'attic';
export const SHOP_KINDS = ['groundShop', 'shopCafe', 'shopWindow', 'shopBar', 'shopDeli', 'shopFlorist', 'shopBike'] as const;
export type ShopKind = (typeof SHOP_KINDS)[number];
export type WindowShape = 'rect' | 'arch' | 'round' | 'segmental';

/** Everything that changes how a bay is drawn; colours are not part of it. */
export interface BayVariant {
  archetype: Archetype;
  kind: BayKind;
  windows: 1 | 2 | 3;
  shape: WindowShape;
  shutters: boolean;
  /** Frame woodwork: white, or the accent colour (painted frames). */
  paintedFrames: boolean;
  family?: 'masonry' | 'punched' | 'ribbon' | 'curtain';
  proportions?: 'tall' | 'balanced' | 'wide';
  frameTone?: 'pale' | 'dark';
  lintel?: 'flat' | 'arch' | 'none';
  paleAccents?: boolean;
  openingOccupancy?: number;
  openingHeight?: number;
  sash?: 'plain' | 'transom' | 'paired-transom' | 'six-over-six' | 'mullions' | 't-window' | 'wide-narrow' | 'narrow-wide' | 'two-lights' | 'six-panes' | 'nine-panes';
  facadeAssembly?: 'stacked-open-balcony' | 'stacked-iron-balcony' | 'french-balcony' | 'balcony-band';
  openingGroup?: 'canal-two' | 'canal-three' | 'canal-return';
  groundAssembly?: 'tall-side-entry' | 'tall-commercial';
  entranceAssembly?: 'raised-pilaster' | 'raised-plain';
  trimDensity?: 'restrained' | 'ornate';
  wallMaterial?: 'brick' | 'smooth';
  /** A paired sash's centre mullion as a share of the window's width (white frame): two casements parted by a broad
   *  white post read as one cell (buurt kit, Plan Zuid: Maasstraat's pairs). */
  mullionShare?: number;
  /** The entrance: `portiek-pair` two leaves under one transom in a white frame (buurt kit, Plan Zuid portiek). */
  door?: 'portiek-pair';
  /** Lane C (`?c19Windows=1`, look/c19Windows.ts): the frame's width in canvas px (1 px = 1 cm), in place of the trim
   *  density's 5 / 9 / 13. Absent: as before. */
  frameCm?: number;
  /** Lane C: the head drawn over the opening (`c19Head`) with a thin stone sill under it, in place of the lintel slab:
   *  a segmental brick relieving arch, a white stone segmental head, a flat brick soldier course or a flat stone lintel. */
  head?: 'brick-arch' | 'stone-arch' | 'brick-flat' | 'stone-flat';
  /** Lane C: a white stone keystone at the crown of an arch head (stone, or pass 3 a brick arch). */
  keystone?: boolean;
  /** Lane C pass 2 (`?modernWindows=1`, look/modernWindows.ts): the frame's colour in place of the tone's literal. */
  frameHex?: string;
  /** Lane C pass 2: a light sill board under the window (post-1945 fronts). Absent: no sill, as before. */
  sill?: 'board';
  /** Lane C pass 3 (`?modernWindows=1`): a 2-window row as a wide fixed light (toplight) beside a narrow casement
   *  (`pairLayout`), not two equal windows. Absent: as before. */
  pair?: 'wide-narrow';
  /** Lane C pass 3: the ground cell (kind 'ground') glazes one wide window in quarter lights (`GROUND_WIDE`). */
  groundWide?: boolean;
}

/** The cell's wall is the smooth (painted, render) wall, not brick (wall() below). */
export const isSmoothCell = (v: Pick<BayVariant, 'archetype' | 'wallMaterial'>): boolean => v.wallMaterial === 'smooth' || (v.archetype === 'modern' && v.wallMaterial !== 'brick');
/** Lane E (`?wallSurface=1`, look/wallSurface.ts): a smooth cell paints a plaster or render surface. Read once, as the cells are. */
/** Window recess, sills and plinth contact (look/windowRecess.ts). Read once, as the cells are. */
const WINDOW_RECESS = windowRecessOn();
/** Door reveal round the generic front doors (look/doorRecess.ts). Read once, as the cells are. */
const DOOR_RECESS = doorRecessOn();
const WALL_SURFACE = wallSurfaceOn(), WALL_SURFACE_K = WALL_SURFACE ? wallSurfaceStrength() : 1;
/** `?stoneAccents=1` (look/stoneAccents.ts CELL_STONE): the cells' warm stone and stucco inks in the measured neutral family. Read once. */
const STONE_CELLS = stoneAccentsOn();
export const variantKey = (v: BayVariant, look: Look) => variantKeyBase(v, look) + (WALL_SURFACE && isSmoothCell(v) ? `|ws${WALL_SURFACE_K}` : '');
const variantKeyBase = (v: BayVariant, look: Look) =>
  `${look}|${v.archetype}|${v.kind}|${v.windows}|${v.shape}|${v.shutters}|${v.paintedFrames}|${v.family ?? "masonry"}|${v.proportions ?? "tall"}|${v.frameTone ?? "pale"}|${v.lintel ?? "flat"}|${!!v.paleAccents}|${v.openingOccupancy ?? "legacy"}|${v.openingHeight ?? "legacy"}|${v.sash ?? "legacy"}|${v.trimDensity ?? "legacy"}|${v.wallMaterial ?? "legacy"}|${v.facadeAssembly ?? "none"}|${v.entranceAssembly ?? "none"}|${v.openingGroup ?? "none"}|${v.groundAssembly ?? "none"}${v.mullionShare ? `|m${v.mullionShare}` : ''}${v.door ? `|${v.door}` : ''}${v.frameCm !== undefined ? `|f${v.frameCm}` : ''}${v.head ? `|h:${v.head}${v.keystone ? '+k' : ''}` : ''}${v.frameHex ? `|fx${v.frameHex}` : ''}${v.sill ? `|s:${v.sill}` : ''}${v.pair ? `|p:${v.pair}` : ''}${v.groundWide ? '|gw' : ''}`;

/** Building-level choices, derived from a seed so every wall of a building agrees. */
export function buildingStyle(seed: string, archetype: Archetype): Omit<BayVariant, 'kind'> & { shop: boolean } {
  const h = hashSeed(seed);
  const windows = (archetype === 'modern' ? 1 : [2, 2, 3, 1][h % 4]) as 1 | 2 | 3;
  const shape: WindowShape = archetype === 'canal' ? (['rect', 'rect', 'rect', 'arch', 'round'] as const)[(h >>> 3) % 5] : 'rect';
  return {
    archetype, windows, shape, family: archetype === 'modern' ? 'punched' : 'masonry',
    shutters: archetype === 'canal' && (h >>> 8) % 4 === 0,
    paintedFrames: (h >>> 10) % 5 === 0,
    shop: (h >>> 13) % 4 === 0,
  };
}

/** Wall and accent colour for a building. */
export function paletteFor(seed: string, archetype: Archetype, look: Look): { wall: string; accent: string } {
  const h = hashSeed(seed), p = PALETTES[look][archetype];
  return { wall: p.walls[h % p.walls.length], accent: p.accents[(h >>> 5) % p.accents.length] };
}

/** Known construction period, otherwise a conservative low-rise masonry/tall punched fallback. */
export function archetypeFor(_seed: string, year: number | null, heightM: number): Archetype {
  // The same periods as `facadeStyleFor`: 1860-1914 and post-war blocks no longer draw as canal houses.
  if (year !== null && year > 1500 && year < 2100) return periodForYear(year);
  if (heightM >= 28) return 'modern';
  return 'c19';
}

type Pass = 'colour' | 'mask';
const cache = new Map<string, { colour: HTMLCanvasElement; mask: HTMLCanvasElement }>();

class Painter {
  constructor(readonly ctx: CanvasRenderingContext2D, readonly pass: Pass, readonly look: Look) {}
  get stone() { return '#e6dbc3'; }
  /** Fill with a role-aware colour: `wall`/`accent` become mask channels; `ink` is untinted. */
  fill(role: 'wall' | 'accent' | 'ink', colour: string | CanvasGradient): void {
    this.ctx.fillStyle = this.pass === 'mask' ? (role === 'wall' ? '#ff0000' : role === 'accent' ? '#00ff00' : '#000000')
      : role === 'accent' ? '#ffffff' : STONE_CELLS && role === 'ink' && typeof colour === 'string' ? stoneCellHex(colour) : colour;
  }
  stroke(colour: string, width: number): void {
    this.ctx.strokeStyle = this.pass === 'mask' ? '#000000' : colour; this.ctx.lineWidth = width;
  }
  /** Shading that only exists in the colour pass. */
  shade(fn: () => void): void { if (this.pass === 'colour') fn(); }
  rr(x: number, y: number, w: number, h: number, r: number): void {
    const c = this.ctx; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
}

/**
 * A brick photo that failed to load or decode is an `HTMLImageElement` in the
 * 'broken' state, and `drawImage` throws on it (Sentry CANAL-RECALL-3, Chrome
 * Mobile on a low-end Android 10). Such a wall falls back to drawn coursing.
 */
export function isDrawable(source: CanvasImageSource): boolean {
  if (typeof HTMLImageElement !== 'undefined' && source instanceof HTMLImageElement) return source.complete && source.naturalWidth > 0;
  return true;
}

/** The side of one tile of the brick photo on a bay cell, px. */
export const BAY_BRICK_PX = 105;

function wall(p: Painter, w: number, h: number, brick: CanvasImageSource, archetype: Archetype, material?: 'brick' | 'smooth', kind?: BayKind): void {
  const { ctx } = p;
  if (p.pass === 'mask') { p.fill('wall', ''); ctx.fillRect(0, 0, w, h); return; }
  const smooth = material === 'smooth' || archetype === 'modern' && material !== 'brick';
  if (smooth && WALL_SURFACE) {
    // Lane E (`?wallSurface=1`): faint plaster (pre-1945 painted cells) or render (modern smooth cells) mottling over the
    // white base the tint colours; no lines or joints. Off: the flat cell below, byte-identical.
    const part: CellPart = kind === 'plain' ? 'plain' : kind === 'upper' || kind === 'upperTall' || kind === 'attic' ? 'upper' : 'ground';
    paintSurface(ctx, archetype === 'modern' ? 'render' : 'stucco', part, w, h, WALL_SURFACE_K);
    return;
  }
  if (smooth || !isDrawable(brick)) {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = smooth ? 'rgba(0,0,0,0.05)' : 'rgba(60,30,20,0.16)'; ctx.lineWidth = 2;
    if (smooth) { for (let x = 130; x < w; x += 130) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); } return; }
    for (let row = 0, y = 6; y < h; y += 14, row++) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      for (let x = (row % 2) * 24; x < w; x += 48) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 14); ctx.stroke(); }
    }
    return;
  }
  for (let y = 0; y < h; y += BAY_BRICK_PX) for (let x = 0; x < w; x += BAY_BRICK_PX) ctx.drawImage(brick, x, y, BAY_BRICK_PX, BAY_BRICK_PX);
  ctx.strokeStyle = 'rgba(235,223,205,0.18)'; ctx.lineWidth = 1.7;
  for (let row = 0, y = 6; y < h; y += 14, row++) {
    ctx.beginPath(); ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();
    for(let x=(row%2)*24;x<w;x+=48){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+14);ctx.stroke();}
  }
  if (archetype === 'school') { ctx.fillStyle = 'rgba(20,10,5,0.08)'; ctx.fillRect(0, 0, w, h); }
}

/** A shallow segmental head, distinct from a semicircular arch or rounded rectangle. */
function segmentalPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rise: number): void {
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + rise);
  ctx.quadraticCurveTo(x + w / 2, y - rise, x + w, y + rise);
  ctx.lineTo(x + w, y + h); ctx.closePath();
}

/**
 * Lane C head geometry (canvas px, or shares of the window's width): a segmental arch springs at the window's top
 * corners, `archOver` of its ring past each jamb, rises `archRise` of the width at the intrados, ring `archRing` deep;
 * flat heads stand `flatH` px over the opening and `flatOver` px past each jamb; the sill is `sillH` px under it.
 */
export const C19_HEAD = { archRise: 0.12, archRing: 0.11, archOver: 0.5, brickFlatH: 16, brickFlatOver: 6, stoneFlatH: 18, stoneFlatOver: 8, sillH: 6, sillOver: 5, keyW: 0.09 } as const;
function c19Head(p: Painter, x: number, y: number, w: number, h: number, v: BayVariant): void {
  const { ctx } = p, H = C19_HEAD, cx = x + w / 2;
  const rise = w * H.archRise, t = w * H.archRing, o = t * H.archOver;
  const ring = () => {
    ctx.beginPath(); ctx.moveTo(x - o, y); ctx.quadraticCurveTo(cx, 2 * (y - rise - t) - y, x + w + o, y);
    ctx.lineTo(x + w, y); ctx.quadraticCurveTo(cx, 2 * (y - rise) - y, x, y); ctx.closePath();
  };
  // A point on the outer (k = 1) or inner (k = 0) curve at parameter u (quadratic Bezier, endpoints on the springing line).
  const at = (u: number, k: number): [number, number] => {
    const x0 = k ? x - o : x, x1 = k ? x + w + o : x + w, cy = 2 * (y - rise - k * t) - y;
    return [(1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * cx + u * u * x1, (1 - u) * (1 - u) * y + 2 * u * (1 - u) * cy + u * u * y];
  };
  if (v.head === 'brick-arch') {
    // A darker soldier ring in the wall's own brick (the mask keeps it wall, so it takes the wall's tint), with joints.
    // Pass 3: 0.55 / 0.30 read as no head at all in the lit frame (Brederodestraat 67, round 2); 0.68 / 0.42 is a
    // soldier ring a clear step darker than the wall with its joints showing, still the wall's own brick.
    p.shade(() => {
      ctx.fillStyle = 'rgba(40,24,16,0.68)'; ring(); ctx.fill();
      ctx.strokeStyle = 'rgba(235,223,205,0.42)'; ctx.lineWidth = 1.5;
      const n = Math.max(6, Math.round(w / 11));
      for (let k = 1; k < n; k++) { const [ax, ay] = at(k / n, 0), [bx, by] = at(k / n, 1); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); }
    });
    // A white stone keystone in the brick ring: the white of a pale c19 front (the hand-read keystones, 18 of 88).
    if (v.keystone) { const kw = w * H.keyW; p.fill('ink', '#f1ede4'); ctx.fillRect(cx - kw / 2, y - rise - t - 3, kw, t + 5); }
  } else if (v.head === 'stone-arch') {
    p.fill('ink', '#e9e4d8'); ring(); ctx.fill();
    if (v.keystone) { const kw = w * H.keyW; p.fill('ink', '#f1ede4'); ctx.fillRect(cx - kw / 2, y - rise - t - 4, kw, t + 6); }
  } else if (v.head === 'brick-flat') {
    p.shade(() => {
      ctx.fillStyle = 'rgba(40,24,16,0.60)'; ctx.fillRect(x - H.brickFlatOver, y - H.brickFlatH, w + 2 * H.brickFlatOver, H.brickFlatH);
      ctx.fillStyle = 'rgba(235,223,205,0.20)'; for (let bx = x - H.brickFlatOver + 8; bx < x + w + H.brickFlatOver; bx += 8) ctx.fillRect(bx, y - H.brickFlatH, 1.5, H.brickFlatH);
    });
  } else if (v.head === 'stone-flat') {
    p.fill('ink', '#e9e4d8'); ctx.fillRect(x - H.stoneFlatOver, y - H.stoneFlatH, w + 2 * H.stoneFlatOver, H.stoneFlatH);
  }
  // A thin stone sill and its shadow.
  p.fill('ink', '#ddd6c6'); ctx.fillRect(x - H.sillOver, y + h + 1, w + 2 * H.sillOver, H.sillH);
  p.shade(() => { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - H.sillOver, y + h + 1 + H.sillH, w + 2 * H.sillOver, 3); });
}

/** `door` (px across the cell): the door painted in this cell; with shutterDoorClear (shutterDoorClear.ts) a window whose
 *  leaves would come within DOOR_CLEAR_PX of it is painted without them. */
/** Window recess (look/windowRecess.ts): a sill's lit top edge and the shadow it drops `drop` px down the wall. */
function sillShade(p: Painter, sx: number, sy: number, sw: number, sh: number, drop: number, alpha: number): void {
  const { ctx } = p;
  p.shade(() => {
    ctx.fillStyle = 'rgba(255,252,244,0.32)'; ctx.fillRect(sx + 1, sy, sw - 2, 1.5);
    const sg = ctx.createLinearGradient(0, sy + sh, 0, sy + sh + drop);
    sg.addColorStop(0, `rgba(18,14,12,${alpha})`); sg.addColorStop(1, 'rgba(18,14,12,0)');
    ctx.fillStyle = sg; ctx.fillRect(sx + 1, sy + sh, sw - 2, drop);
  });
}

/**
 * Door reveal (look/doorRecess.ts), all in the colour pass: the head soffit and the far (left) jamb as shaded wall in a
 * band `band` px wide outside the frame at fx..fx+fw, fy..bottom; a thin near-jamb line; the head's shadow down the top
 * ~12 % of the opening at x..x+w, y..bottom, and the far jamb's shadow along its left edge.
 */
function doorReveal(p: Painter, fx: number, fy: number, fw: number, x: number, y: number, w: number, bottom: number, band = DOOR_REVEAL_PX): void {
  const { ctx } = p;
  p.shade(() => {
    ctx.fillStyle = 'rgba(20,14,10,0.58)'; ctx.fillRect(fx - band, fy - band, fw + 2 * band, band);
    ctx.fillStyle = 'rgba(20,14,10,0.48)'; ctx.fillRect(fx - band, fy, band, bottom - fy);
    ctx.fillStyle = 'rgba(20,14,10,0.30)'; ctx.fillRect(fx + fw, fy, 3, bottom - fy);
    doorLeafShade(p, x, y, w, bottom);
  });
}
/** Door reveal: the head's shadow over the top of the opening and the far jamb's along its left edge (colour pass). */
function doorLeafShade(p: Painter, x: number, y: number, w: number, bottom: number): void {
  const { ctx } = p, headH = Math.max(14, (bottom - y) * 0.12);
  p.shade(() => {
    const hg = ctx.createLinearGradient(0, y, 0, y + headH);
    hg.addColorStop(0, 'rgba(0,0,0,0.46)'); hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg; ctx.fillRect(x, y, w, headH);
    const lg = ctx.createLinearGradient(x, 0, x + 10, 0);
    lg.addColorStop(0, 'rgba(0,0,0,0.26)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lg; ctx.fillRect(x, y, 10, bottom - y);
  });
}
/** Door reveal: the threshold at the foot of the opening x..x+w: the leaf's shadow line, a stone step face with a lit top edge, and its drop shadow. */
function doorThreshold(p: Painter, x: number, w: number, bottom: number): void {
  const { ctx } = p;
  p.shade(() => { ctx.fillStyle = 'rgba(20,14,10,0.34)'; ctx.fillRect(x, bottom - 7.5, w, 1.5); ctx.fillStyle = 'rgba(120,110,96,0.30)'; ctx.fillRect(x, bottom - 6, w, 6); });
  sillShade(p, x, bottom - 6, w, 6, 9, 0.5);
}

/** Post-war wide-and-narrow window: where the post stands (share of the width), its width, and the casement's toplight bar (share of the height). */
export const CASEMENT_SPLIT = 0.66, CASEMENT_POST_PX = 10, CASEMENT_TOPLIGHT = 0.3;
function windowAt(p: Painter, x: number, y: number, w: number, h: number, v: BayVariant, door?: readonly [number, number]): void {
  const { ctx } = p;
  const shape = v.shape, headRise = Math.min(w * .10, h * .07);
  const topR = shape === 'arch' ? w / 2 : shape === 'round' ? 18 : 6;
  const shutterColour = '#ffffff';
  // Shutters belong to a canal house's ground floor; on every storey they read as New England (user screenshots 2026-10-02).
  if (v.shutters && v.archetype === 'canal' && (v.kind === 'ground' || v.kind === 'groundDoor') && !(door && shutterDoorClearOn() && !paintedShuttersClear(x, w, door))) {
    for (const sx of [x - w * 0.46, x + w * 1.06]) {
      p.fill('accent', shutterColour); p.rr(sx, y + 4, w * 0.4, h - 8, 5); ctx.fill();
      p.shade(() => { ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = 2; for (let ly = y + 18; ly < y + h - 12; ly += 15) { ctx.beginPath(); ctx.moveTo(sx + 5, ly); ctx.lineTo(sx + w * 0.4 - 5, ly); ctx.stroke(); } });
    }
  }
  // Reveal shadow, then lintel (soldier course or cream block) and sill.
  p.fill('ink', 'rgba(20,14,10,0.55)');
  if (shape === 'segmental') { segmentalPath(ctx,x-4,y-4,w+8,h+8,headRise+2); ctx.fill(); }
  else ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
  // Window recess (look/windowRecess.ts): the masonry reveal round the frame, the soffit darkest.
  if (WINDOW_RECESS && shape !== 'segmental' && shape !== 'arch') p.shade(() => {
    ctx.fillStyle = 'rgba(20,14,10,0.62)'; ctx.fillRect(x - 10, y - 15, w + 20, 11);
    ctx.fillStyle = 'rgba(20,14,10,0.50)'; ctx.fillRect(x - 10, y - 4, 6, h + 4);
    ctx.fillStyle = 'rgba(20,14,10,0.30)'; ctx.fillRect(x + w + 4, y - 4, 6, h + 4);
  });
  const restrained = v.trimDensity === 'restrained';
  const stone = '#cfc8b8';
  if (v.head) c19Head(p, x, y, w, h, v);
  if (v.lintel !== 'none' && v.family !== 'punched' && v.archetype !== 'modern') {
    p.fill('ink', stone);
    if (v.lintel === 'arch' || (v.lintel === undefined && shape === 'arch')) { ctx.beginPath(); ctx.ellipse(x + w / 2, y + 2, w / 2 + (restrained ? 5 : 12), restrained ? 12 : 30, 0, Math.PI, 0); ctx.fill(); }
    else { p.rr(x - (restrained ? 4 : 12), y - (restrained ? 12 : 32), w + (restrained ? 8 : 24), restrained ? 8 : 26, 1); ctx.fill();
      p.shade(() => { if (!restrained) { ctx.strokeStyle = 'rgba(80,58,44,0.7)'; ctx.lineWidth = 2; for (let bx = x - 10; bx < x + w + 12; bx += 10) { ctx.beginPath(); ctx.moveTo(bx, y - 32); ctx.lineTo(bx, y - 6); ctx.stroke(); } } }); }
    const sx = x - (restrained ? 4 : 10), sy = y + h + 2, sw = w + (restrained ? 8 : 20), sh = restrained ? 5 : 12;
    p.fill('ink', stone); p.rr(sx, sy, sw, sh, 1); ctx.fill();
    // Window recess (look/windowRecess.ts): the sill's lit top edge and its drop shadow on the wall below.
    if (WINDOW_RECESS) sillShade(p, sx, sy, sw, sh, restrained ? 12 : 18, 0.55);
  } else if (WINDOW_RECESS && v.sill !== 'board' && v.family !== 'ribbon' && v.family !== 'curtain' && !v.facadeAssembly && !v.groundAssembly && !v.entranceAssembly) {
    // A punched opening with no lintel, sill board or assembly: a slim precast sill.
    const sx = x - 3, sy = y + h + 1, sw = w + 6, sh = 4;
    p.fill('ink', '#c4bfb5'); p.rr(sx, sy, sw, sh, 1); ctx.fill();
    sillShade(p, sx, sy, sw, sh, 14, 0.5);
  }
  // Alternating pale masonry blocks sit outside the rectangular glazing, not in it.
  if (v.paleAccents && !v.entranceAssembly) {
    p.fill('ink', '#eee9de');
    for (let by = y + 8; by < y + h; by += restrained ? 70 : 42) {
      ctx.fillRect(x - (restrained ? 10 : 18), by, restrained ? 10 : 18, restrained ? 12 : 18); ctx.fillRect(x + w, by, restrained ? 10 : 18, restrained ? 12 : 18);
    }
  }
  // Frame and glass.
  if (v.openingGroup) {
    p.fill('accent', '#ffffff');
    if (shape === 'segmental') { segmentalPath(ctx,x-11,y-11,w+22,h+22,headRise+3); ctx.fill(); }
    else ctx.fillRect(x - 11, y - 11, w + 22, h + 22);
  }
  const frameColour = frameColourOf(v);
  // Lane C pass 2: a light sill board under the opening, its shadow on the wall below.
  if (v.sill === 'board') { p.fill('ink', '#dcd8cf'); ctx.fillRect(x - 6, y + h, w + 12, 7); p.shade(() => { ctx.fillStyle = 'rgba(30,22,16,0.35)'; ctx.fillRect(x - 6, y + h + 7, w + 12, 4); }); }
  p.fill(v.paintedFrames ? 'accent' : 'ink', frameColour);
  if (shape === 'segmental') segmentalPath(ctx,x,y,w,h,headRise);
  else if (shape === 'arch') { ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath(); }
  else if (shape === 'round') { p.rr(x, y, w, h, Math.min(w / 2, 28)); } else p.rr(x, y, w, h, topR);
  ctx.fill();
  const m = frameWidth(v);
  p.shade(() => {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, GLASS_STOPS[0]); g.addColorStop(0.55, GLASS_STOPS[1]); g.addColorStop(1, GLASS_STOPS[2]);
    ctx.fillStyle = g;
    if (shape === 'segmental') { segmentalPath(ctx,x+m,y+m,w-2*m,h-2*m,headRise); ctx.fill(); }
    else if (shape === 'arch') { ctx.beginPath(); ctx.moveTo(x + m, y + h - m); ctx.lineTo(x + m, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2 - m, Math.PI, 0); ctx.lineTo(x + w - m, y + h - m); ctx.closePath(); ctx.fill(); }
    else { p.rr(x + m, y + m, w - 2 * m, h - 2 * m, 5); ctx.fill(); }
    // Window recess (look/windowRecess.ts): the head's shadow down the top of the glass and the jambs' at its sides,
    // clipped to the glass path just filled.
    if (WINDOW_RECESS) {
      ctx.save(); ctx.clip();
      const headH = Math.min(45, (h - 2 * m) * 0.34);
      const hg = ctx.createLinearGradient(0, y + m, 0, y + m + headH);
      hg.addColorStop(0, 'rgba(0,0,0,0.48)'); hg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hg; ctx.fillRect(x + m, y + m, w - 2 * m, headH);
      if (v.family !== 'ribbon' && v.family !== 'curtain') {
        const lg = ctx.createLinearGradient(x + m, 0, x + m + 12, 0);
        lg.addColorStop(0, 'rgba(0,0,0,0.28)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lg; ctx.fillRect(x + m, y + m, 12, h - 2 * m);
        const rg = ctx.createLinearGradient(x + w - m - 12, 0, x + w - m, 0);
        rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.28)');
        ctx.fillStyle = rg; ctx.fillRect(x + w - m - 12, y + m, 12, h - 2 * m);
      }
      ctx.restore();
    }
  });
  if (p.pass === 'mask') { ctx.fillStyle = '#000'; if (shape === 'segmental') { segmentalPath(ctx,x+m,y+m,w-2*m,h-2*m,headRise);ctx.fill(); } else ctx.fillRect(x + m, y + m, w - 2 * m, h - 2 * m); }
  // Muntins: six-over-six sashes, a cross in a punched opening.
  p.fill(v.paintedFrames ? 'accent' : 'ink', frameColour);
  if (v.sash === 'paired-transom') {
    const bar = 2 * BAR_HALF.bar;
    ctx.fillRect(x + m, y + h * .27 - bar / 2, w - 2 * m, bar);
    const mb = v.mullionShare ? Math.round(w * v.mullionShare) : bar;
    ctx.fillRect(x + w / 2 - mb / 2, v.mullionShare ? y : y + m, mb, v.mullionShare ? h : h - 2 * m);
  } else if (v.sash === 'transom') {
    ctx.fillRect(x + m, y + h * .29 - BAR_HALF.bar, w - 2 * m, 2 * BAR_HALF.bar);
  } else if (v.sash === 't-window') {
    // Lane C pass 3b: the T-window, an undivided toplight over two leaves; the mullion stops at the toplight bar (MUNTIN.tWindow).
    const bar = 2 * BAR_HALF.bar, tb = y + h * .27;
    ctx.fillRect(x + m, tb - bar / 2, w - 2 * m, bar);
    ctx.fillRect(x + w / 2 - bar / 2, tb, bar, y + h - m - tb);
  } else if (v.sash === 'wide-narrow' || v.sash === 'narrow-wide') {
    // Post-war housing (look/postwarWindows.ts): a wide fixed light beside a narrow casement under its own toplight (MUNTIN.wideNarrow).
    const right = v.sash === 'wide-narrow', xb = x + w * (right ? CASEMENT_SPLIT : 1 - CASEMENT_SPLIT), post = CASEMENT_POST_PX;
    ctx.fillRect(xb - post / 2, y + m, post, h - 2 * m);
    ctx.fillRect(right ? xb : x + m, y + h * CASEMENT_TOPLIGHT - 3, right ? x + w - m - xb : xb - x - m, 6);
  } else if (v.sash === 'two-lights') {
    // Post-war housing: two equal lights, one post (MUNTIN.twoLights).
    ctx.fillRect(x + w / 2 - CASEMENT_POST_PX / 2, y + m, CASEMENT_POST_PX, h - 2 * m);
  } else if (v.sash === 'six-panes' || v.sash === 'nine-panes') {
    // Counted panes (look/smallPanes.ts): three equal rows, two or three across, thin bars (MUNTIN.sixPanes, ninePanes).
    const { pane } = BAR_HALF, across = v.sash === 'six-panes' ? 2 : 3;
    for (let r = 1; r < 3; r++) ctx.fillRect(x + m, y + (h * r) / 3 - pane, w - 2 * m, 2 * pane);
    for (let c = 1; c < across; c++) ctx.fillRect(x + m + ((w - 2 * m) * c) / across - pane, y + m, 2 * pane, h - 2 * m);
  } else if (v.sash === 'mullions') {
    // Lane C pass 3: a wide ground window in four lights, three 3 px mullions at the quarters (MUNTIN.ribbon).
    for (let c = 1; c < 4; c++) ctx.fillRect(x + m + ((w - 2 * m) * c) / 4 - 1.5, y + m, 3, h - 2 * m);
  } else if (v.sash === 'plain') {
    // Unsubdivided modern opening; perimeter frame already drawn.
  } else if (v.family === 'punched') { ctx.fillRect(x + w / 2 - 4, y + m, 8, h - 2 * m); ctx.fillRect(x + m, y + h * 0.42, w - 2 * m, 8); }
  else {
    const { rail, pane } = BAR_HALF;
    ctx.fillRect(x + m, y + h / 2 - rail, w - 2 * m, 2 * rail);
    for (let c = 1; c < 3; c++) ctx.fillRect(x + m + ((w - 2 * m) * c) / 3 - pane, y + m, 2 * pane, h - 2 * m);
    for (const half of [0, 1]) ctx.fillRect(x + m, y + h / 4 + half * (h / 2) - pane, w - 2 * m, 2 * pane);
  }
}

/** Joint tall ground row, shared by painted shells and near opening placement. */
export function canalGroundGeometry(v: Pick<BayVariant, 'windows' | 'groundAssembly'>) {
  const axes = Array.from({length:v.windows},(_,i)=>(i+.5)/v.windows);
  return {axes, width:.66/v.windows, sill:v.groundAssembly==='tall-side-entry'?.14:.06, head:.91, doorAxis:axes[axes.length-1]};
}

/** Shared modern/quiet entry layout; keep it clear of the adjacent window. */
export function bayDoorGeometry(v: BayVariant) {
  const quiet = v.trimDensity === 'restrained' && !v.head; // lane C: a c19 head preset keeps the full door
  if (v.door === 'portiek-pair') return { x: 30, width: 200, height: 236, bottom: 24, fanlight: false };
  if(v.groundAssembly) { const row = canalGroundGeometry(v); return {x:BAY_PX*(row.doorAxis-row.width/2),width:BAY_PX*row.width,height:GROUND_PX*(row.head-row.sill),bottom:GROUND_PX*row.sill,fanlight:false}; }
  if(v.entranceAssembly === 'raised-plain')return {x:BAY_PX*.71,width:BAY_PX*.18,height:222,bottom:70,fanlight:false};
  if(v.entranceAssembly === 'raised-pilaster')return {x:BAY_PX*.115,width:BAY_PX*.18,height:222,bottom:52,fanlight:true};
  if(v.facadeAssembly === 'stacked-open-balcony')return {x:BAY_PX*(.5-.14),width:BAY_PX*.28,height:274,bottom:24,fanlight:false};
  return { x: BAY_PX * .14, width: quiet ? 98 : 118, height: quiet ? 214 : 226, bottom: 24, fanlight: !quiet };
}
export function bayDoorWindowGeometry(v: BayVariant, look: Look = 'photo') {
  const quiet = v.trimDensity === 'restrained' && !v.head; // lane C: a c19 head preset keeps the full door
  if(v.groundAssembly) { const row=canalGroundGeometry(v); return {axis:row.axes[0],width:BAY_PX*row.width,y:GROUND_PX*(1-row.head),height:GROUND_PX*(row.head-row.sill)}; }
  if(v.entranceAssembly === 'raised-plain')return {axis:.335,width:BAY_PX*.205,y:78,height:166};
  if(v.entranceAssembly === 'raised-pilaster')return {axis:.68,width:BAY_PX*.205,y:78,height:166};
  // The balcony door stands on the middle axis: the window keeps the side axis the storeys above have (layoutWindows).
  if(v.facadeAssembly === 'stacked-open-balcony')return {axis:.83,width:BAY_PX*.145,y:88,height:166};
  if (quiet || v.head) return { axis: .66, width: v.family === 'punched' ? 160 : 170, y: 88, height: 166 };
  // The door takes the place of the cell's other windows: the one beside it is as wide as each of them, not all together.
  // A door cell paints no shutters, so there the shuttered design's window has the width of every other one.
  const share = v.shutters && v.openingOccupancy === SHUTTERED_OCCUPANCY ? ERA_SHAPE.canal.occupancy : v.openingOccupancy;
  const g = bayWindowGeometry({ ...v, windows: 1, ...(share === undefined ? {} : { openingOccupancy: share / v.windows }) }, 76, 150, look);
  // A measured pair keeps its second axis, under the windows above; an unmeasured cell keeps the older off-centre window.
  return { axis: v.openingOccupancy !== undefined && v.windows === 2 ? .75 : .64, ...g };
}
function quietDoorAt(p: Painter, v: BayVariant, groundY: number): void {
  const { ctx } = p, g = bayDoorGeometry(v), y = GROUND_PX - g.bottom - g.height;
  if (v.door === 'portiek-pair') { portiekPair(p, g.x, y, g.width, g.height); return; }
  p.fill('ink', '#c9c7be'); ctx.fillRect(g.x - 5, y - 5, g.width + 10, g.height + 5);
  p.fill(v.entranceAssembly === 'raised-plain' ? 'ink' : 'accent', v.entranceAssembly === 'raised-plain' ? '#30342f' : '#ffffff'); ctx.fillRect(g.x, y, g.width, g.height);
  // Modern communal entry has a flush rectangular glazed leaf, never a historic fanlight.
  if (v.family === 'punched' || v.family === 'curtain' || v.family === 'ribbon') {
    glassRect(p, g.x + 9, y + 10, g.width - 18, g.height - 24, 1);
    p.fill('ink', '#bdbdb4'); ctx.fillRect(g.x + g.width - 16, y + g.height * .5, 3, 24);
  } else {
    glassRect(p, g.x + 8, y + 9, g.width - 16, 36, 1);
    p.shade(() => { ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2; ctx.strokeRect(g.x + 12, y + 66, g.width - 24, g.height - 82); });
    p.fill('ink', '#b3aea0'); ctx.fillRect(g.x + g.width - 17, y + g.height * .6, 4, 13);
  }
  // Door reveal (look/doorRecess.ts): the frame sits back in a shaded opening on a lit threshold.
  if (DOOR_RECESS) { doorReveal(p, g.x - 5, y - 5, g.width + 10, g.x, y, g.width, y + g.height); doorThreshold(p, g.x - 5, g.width + 10, y + g.height); }
}

/**
 * The Plan Zuid portiek entrance (Biesboschstraat, Maasstraat panoramas): two leaves side by side under one glazed
 * transom, in one white frame with a white centre stile; each leaf a glass panel over a closed lower panel.
 */
function portiekPair(p: Painter, x: number, y: number, w: number, h: number): void {
  const { ctx } = p, white = '#e9e7e0', fw = 9, th = Math.round(h * 0.2);
  p.fill('ink', white); ctx.fillRect(x - fw, y - fw, w + 2 * fw, h + fw);
  glassRect(p, x, y, w, th - fw, 1);
  p.fill('ink', white); ctx.fillRect(x, y + th - fw, w, fw);
  const lw = (w - fw) / 2;
  for (const lx of [x, x + lw + fw]) {
    p.fill('accent', '#ffffff'); ctx.fillRect(lx, y + th, lw, h - th);
    glassRect(p, lx + 12, y + th + 12, lw - 24, (h - th) * 0.5, 1);
    p.shade(() => { ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2; ctx.strokeRect(lx + 14, y + th + (h - th) * 0.62, lw - 28, (h - th) * 0.3); });
  }
  p.fill('ink', white); ctx.fillRect(x + lw, y + th, fw, h - th);
  p.fill('ink', '#b3aea0'); ctx.fillRect(x + lw - 14, y + th + (h - th) * 0.55, 4, 13); ctx.fillRect(x + lw + fw + 10, y + th + (h - th) * 0.55, 4, 13);
  // Door reveal (look/doorRecess.ts): the portiek's frame sits back in a shaded opening on a lit threshold.
  if (DOOR_RECESS) { doorReveal(p, x - fw, y - fw, w + 2 * fw, x, y, w, y + h); doorThreshold(p, x - fw, w + 2 * fw, y + h); }
}

function doorAt(p: Painter, x: number, groundY: number, v: BayVariant): void {
  const { ctx } = p, w = 118, h = 226, top = groundY - h;
  p.fill('ink', 'rgba(20,14,10,0.55)'); ctx.fillRect(x - 5, top - 5, w + 10, h + 5);
  p.fill('ink', '#d9d4c7'); p.rr(x - 14, top - 40, w + 28, h + 40, 3); ctx.fill();
  p.fill('accent', '#ffffff'); p.rr(x, top, w, h, 2); ctx.fill();
  // Fanlight.
  p.fill('ink', '#1d2a33');
  ctx.beginPath(); ctx.arc(x + w / 2, top + 52, 38, Math.PI, 0); ctx.lineTo(x + w / 2 + 38, top + 66); ctx.lineTo(x + w / 2 - 38, top + 66); ctx.closePath(); ctx.fill();
  p.stroke('#f1ede2', 3);
  if (p.pass === 'colour') for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + w / 2, top + 66); ctx.lineTo(x + w / 2 - 38 + (76 * i) / 4, top + 20); ctx.stroke(); }
  p.shade(() => { ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 4; p.rr(x + 16, top + 86, w - 32, 56, 6); ctx.stroke(); p.rr(x + 16, top + 152, w - 32, 56, 6); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x + w - 22, top + h * 0.55, 7, 0, Math.PI * 2); ctx.fill(); });
  p.fill('ink', '#bdb8ab'); p.rr(x - 26, groundY - 16, w + 52, 16, 1); ctx.fill();
  // Door reveal (look/doorRecess.ts): inside the stone case the leaf sits back: the soffit and far jamb in shade, the
  // head's shadow on the fanlight, a thin near-jamb line; the step's lit edge and its shadow on the plinth.
  if (DOOR_RECESS) { doorReveal(p, x, top, w, x, top, w, groundY - 16); sillShade(p, x - 26, groundY - 16, w + 52, 16, 10, 0.5); }
  void v;
}

/**
 * A shop's ground floor is one painted surface down to the pavement, as Amsterdam shopfronts
 * are (user report 2026-10-02: the white surround stopped above a strip of brick). It is drawn
 * flat white on the wall channel, so the mesh tints it with the building's ground-floor paint
 * (`groundHex`: white, cream, black, dark green, ...); frames and muntins take the same paint.
 */
function paintedGround(p: Painter, w: number, h: number): void {
  p.fill('wall', '#f6f3ec'); p.ctx.fillRect(0, 0, w, h);
}

function shopAt(p: Painter, w: number, groundY: number): void {
  const { ctx } = p, x = 36, top = 74, sw = w - 72, sh = groundY - top - 8;
  p.fill('ink', 'rgba(20,14,10,0.5)'); ctx.fillRect(x - 6, top - 6, sw + 12, sh + 6);
  p.fill('wall', '#e4dfd2'); p.rr(x, top, sw, sh, 2); ctx.fill();
  p.shade(() => { const g = ctx.createLinearGradient(0, top, 0, top + sh); g.addColorStop(0, '#7e97a6'); g.addColorStop(1, '#27363f');
    ctx.fillStyle = g; p.rr(x + 12, top + 12, sw - 24, sh - 24, 6); ctx.fill(); });
  if (p.pass === 'mask') { ctx.fillStyle = '#000'; ctx.fillRect(x + 12, top + 12, sw - 24, sh - 24); }
  p.fill('wall', '#e4dfd2');
  for (const mx of [x + sw * 0.36, x + sw * 0.7]) ctx.fillRect(mx - 4, top + 12, 8, sh - 24);
  // Awning: scalloped accent colour stripe over the shopfront.
  p.fill('accent', '#ffffff'); p.rr(x - 10, top - 44, sw + 20, 40, 6); ctx.fill();
  p.shade(() => { ctx.fillStyle = 'rgba(255,255,255,0.55)'; for (let sx = x; sx < x + sw; sx += 60) ctx.fillRect(sx, top - 40, 30, 32); });
}

/** A pane of glass: gradient in the colour pass, a hole in the tint mask. */
function glassRect(p: Painter, x: number, y: number, w: number, h: number, r = 6): void {
  const { ctx } = p;
  p.shade(() => {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#7e97a6'); g.addColorStop(1, '#27363f');
    ctx.fillStyle = g; p.rr(x, y, w, h, r); ctx.fill();
  });
  if (p.pass === 'mask') { ctx.fillStyle = '#000'; p.rr(x, y, w, h, r); ctx.fill(); }
}

/** Fascia sign: an accent-coloured board with pale blocks standing in for lettering. */
function fascia(p: Painter, x: number, y: number, w: number, h: number): void {
  const { ctx } = p;
  p.fill('accent', '#ffffff'); p.rr(x, y, w, h, 2); ctx.fill();
  p.fill('ink', '#e8e2d2');
  const letters = 7;
  for (let i = 0; i < letters; i++) ctx.fillRect(x + w * 0.16 + (i * w * 0.68) / letters, y + h * 0.3, (w * 0.68) / letters - 6, h * 0.4);
}

/** The other shopfronts: a café, a display window under a sign, a brown café. */
/** Quiet observed streets use real facade openings, not painted pavement props. */
function quietShopAt(p: Painter, w: number, groundY: number, kind: BayKind): void {
  const { ctx } = p;
  const x = 24, y = 78, width = w - 48, height = groundY - y - 12;
  p.fill('wall', '#ffffff'); ctx.fillRect(x, y, width, height);
  glassRect(p, x + 7, y + 7, width - 14, height - 14, 1);
  p.fill('wall', '#ffffff');
  for (const mx of [w * .34, w * .70]) ctx.fillRect(mx - 3, y + 7, 6, height - 14);
  ctx.fillRect(x + 7, y + 42, width - 14, 5);
  // A narrow plain fascia. Synthetic lettering and terrace objects do not describe architecture.
  p.fill('ink', kind === 'shopBar' ? '#43322f' : '#39423e'); ctx.fillRect(x, 35, width, 28);
  // Only mapped cafe/restaurant categories retain a small straight valance.
  if (kind === 'shopCafe' || kind === 'groundShop') {
    p.fill('accent', '#ffffff'); ctx.fillRect(x, 66, width, 10);
  }
}

/**
 * A brown café / bar (OSM amenity bar or pub): a dark timber front under the business's fascia, glazed from a low
 * panelled stall riser to the head in big panes with a transom bar, warm lamps behind the glass. Lane
 * shopfront-hendrix-20261114 (feedback 7be6c55a, café Hendrix, Bilderdijkkade): the old cell was a wall of vertical
 * timber planks from 1.7 m down with two small 1.0 x 0.6 m panes above, washed 30 % amber, which read as opaque beige
 * panels, and a painted hanging disc in the sign colour. Amsterdam's cafés are glazed (the panorama: big panes, dark
 * frames); this is the retail lane's measured bar (puiAt) for the flag-off look.
 */
export const BROWN_CAFE = { fasciaTop: 20, fasciaH: 46, glassTop: 90, riser: 72, side: 30, mullions: 3, transom: 0.26 } as const;
function brownCafeAt(p: Painter, w: number, groundY: number): void {
  const { ctx } = p, B = BROWN_CAFE;
  const timber = '#2e1c12', panel = '#3b261a';
  const x0 = B.side, x1 = w - B.side, y0 = B.glassTop, y1 = groundY - B.riser, gw = x1 - x0, gh = y1 - y0;
  // Dark timber over the whole storey (untinted: the cream surround under a bar is what read wrong).
  p.fill('ink', timber); ctx.fillRect(0, 10, w, groundY - 10);
  fascia(p, 14, B.fasciaTop, w - 28, B.fasciaH);
  // Stall riser: one sunk panel under each pane.
  const panes = B.mullions + 1, pw = gw / panes;
  p.fill('ink', panel);
  for (let k = 0; k < panes; k++) ctx.fillRect(x0 + k * pw + 10, y1 + 14, pw - 20, B.riser - 30);
  // Glass: the same sky-to-dark gradient as the house windows, with warm lamps low behind it.
  glassRect(p, x0, y0, gw, gh, 1);
  p.shade(() => {
    for (let k = 0; k < panes; k++) {
      const cx = x0 + pw * (k + 0.5), cy = y0 + gh * (0.55 + 0.06 * (k % 2)), r = pw * 0.32;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,186,110,0.35)'); g.addColorStop(1, 'rgba(255,186,110,0)');
      ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    }
    // A reflection streak so the pane reads as glass, not a painted panel.
    ctx.fillStyle = 'rgba(230,236,240,0.10)'; ctx.beginPath(); ctx.moveTo(x0 + gw * 0.58, y0); ctx.lineTo(x0 + gw * 0.70, y0); ctx.lineTo(x0 + gw * 0.46, y1); ctx.lineTo(x0 + gw * 0.34, y1); ctx.closePath(); ctx.fill();
  });
  // Mullions and the transom bar in the timber.
  p.fill('ink', timber);
  for (let k = 1; k < panes; k++) ctx.fillRect(x0 + Math.round(k * pw) - 4, y0, 8, gh);
  ctx.fillRect(x0, y0 + Math.round(gh * B.transom), gw, 6);
  p.shade(() => { ctx.fillStyle = 'rgba(0,0,0,0.40)'; ctx.fillRect(x0, y0, gw, 7); ctx.fillRect(x0, y0, 6, gh); });
}

function shopVariantAt(p: Painter, w: number, groundY: number, kind: BayKind): void {
  const { ctx } = p;
  const frame = '#e4dfd2';
  if (kind === 'shopCafe') {
    // Café / restaurant: a sign, a scalloped awning over a wide window, a terrace of small
    // tables out front: the busiest ground floors in the city have to read as cafés at a glance.
    fascia(p, 24, 16, w - 48, 44);
    p.fill('wall', frame); p.rr(24, 100, w - 48, groundY - 108, 2); ctx.fill();
    glassRect(p, 36, 112, w - 72, groundY - 196, 6);
    p.fill('wall', frame); ctx.fillRect(w / 2 - 4, 112, 8, groundY - 196);
    p.fill('accent', '#ffffff'); ctx.fillRect(10, 66, w - 20, 34);
    ctx.beginPath(); for (let sx = 10; sx < w - 10; sx += 40) ctx.arc(sx + 20, 100, 20, 0, Math.PI); ctx.fill();
    p.shade(() => { ctx.fillStyle = 'rgba(255,255,255,0.65)'; for (let sx = 10; sx < w - 10; sx += 80) ctx.fillRect(sx, 66, 40, 34); });
    for (let cx = 60; cx < w - 40; cx += 110) {
      p.fill('ink', '#2c2a28'); ctx.fillRect(cx - 3, groundY - 52, 6, 44);
      p.fill('accent', '#ffffff'); ctx.beginPath(); ctx.ellipse(cx, groundY - 54, 28, 8, 0, 0, Math.PI * 2); ctx.fill();
      p.fill('ink', '#2c2a28'); for (const dx of [-38, 30]) { ctx.fillRect(cx + dx, groundY - 40, 8, 32); ctx.fillRect(cx + dx - 4, groundY - 42, 16, 6); }
    }
  } else if (kind === 'shopWindow') {
    fascia(p, 18, 24, w - 36, 62);
    p.fill('wall', frame); p.rr(24, 102, w - 48, groundY - 110, 2); ctx.fill();
    glassRect(p, 36, 114, w - 72, groundY - 134, 6);
    p.fill('wall', frame); for (const mx of [w * 0.34, w * 0.67]) ctx.fillRect(mx - 4, 114, 8, groundY - 134);
  } else if (kind === 'shopDeli') {
    // Food shop (bakery, cheese, deli, greengrocer): striped awning, a wide window, crates of produce out front.
    fascia(p, 24, 18, w - 48, 44);
    p.fill('wall', frame); p.rr(24, 104, w - 48, groundY - 112, 2); ctx.fill();
    glassRect(p, 36, 116, w - 72, groundY - 196, 6);
    p.fill('accent', '#ffffff'); ctx.beginPath(); ctx.moveTo(14, 70); ctx.lineTo(w - 14, 70); ctx.lineTo(w - 4, 110); ctx.lineTo(4, 110); ctx.closePath(); ctx.fill();
    p.shade(() => { ctx.fillStyle = 'rgba(255,255,255,0.6)'; for (let sx = 14; sx < w - 14; sx += 48) { ctx.beginPath(); ctx.moveTo(sx, 70); ctx.lineTo(sx + 24, 70); ctx.lineTo(sx + 28, 110); ctx.lineTo(sx + 4, 110); ctx.closePath(); ctx.fill(); } });
    const produce = ['#e85a3c', '#f2b92e', '#7cb342', '#ee7f2c', '#c0392b', '#9ccc65'];
    for (let i = 0, cx = 40; cx < w - 60; cx += 62, i++) {
      p.fill('ink', '#7a5a3a'); ctx.fillRect(cx, groundY - 70, 52, 54);
      p.shade(() => { ctx.fillStyle = produce[i % produce.length]; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(cx + 9 + (k % 3) * 17, groundY - 74 + Math.floor(k / 3) * 10, 8, 0, Math.PI * 2); ctx.fill(); } });
    }
  } else if (kind === 'shopFlorist') {
    // Florist: a green fascia, a deep window, buckets of flowers stepping up in front.
    fascia(p, 24, 22, w - 48, 52);
    p.fill('wall', frame); p.rr(24, 92, w - 48, groundY - 100, 2); ctx.fill();
    glassRect(p, 36, 104, w - 72, groundY - 124, 6);
    const blooms = ['#e84a7f', '#f2b92e', '#ffffff', '#c04fd0', '#ff7a45', '#e8573d'];
    for (let row = 0; row < 3; row++) for (let i = 0, cx = 30 + row * 14; cx < w - 40; cx += 44, i++) {
      const by = groundY - 14 - row * 34;
      p.fill('ink', '#33473d'); ctx.fillRect(cx, by - 26, 30, 26);
      p.shade(() => { ctx.fillStyle = '#3f7d3a'; ctx.beginPath(); ctx.arc(cx + 15, by - 30, 17, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = blooms[(i + row * 2) % blooms.length]; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(cx + 6 + (k % 2) * 18, by - 38 + Math.floor(k / 2) * 10, 6, 0, Math.PI * 2); ctx.fill(); } });
    }
  } else if (kind === 'shopBike') {
    // Bike shop: wide display window with bikes standing in it, bikes parked out front.
    fascia(p, 18, 24, w - 36, 56);
    p.fill('wall', frame); p.rr(24, 96, w - 48, groundY - 104, 2); ctx.fill();
    glassRect(p, 36, 108, w - 72, groundY - 128, 6);
    const bike = (bx: number, by: number, s: number) => {
      ctx.beginPath(); ctx.arc(bx, by, 16 * s, 0, Math.PI * 2); ctx.arc(bx + 48 * s, by, 16 * s, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 18 * s, by - 26 * s); ctx.lineTo(bx + 40 * s, by - 26 * s); ctx.lineTo(bx + 48 * s, by); ctx.moveTo(bx + 18 * s, by - 26 * s); ctx.lineTo(bx + 24 * s, by); ctx.lineTo(bx + 40 * s, by - 26 * s); ctx.stroke();
    };
    p.stroke('#1c1c1c', 5);
    for (let bx = 60; bx < w - 90; bx += 92) bike(bx, groundY - 70, 1);
    p.stroke('#2f3a40', 6);
    for (let bx = 30; bx < w - 70; bx += 70) bike(bx, groundY - 18, 0.9);
  } else {
    brownCafeAt(p, w, groundY);
  }
}

/**
 * The measured shopfront (lane retail-ground, `?retailGround=1`; retailTemplates.ts PUI from Haarlemmerdijk's 66 traced
 * fronts): a fascia band in the business's colour, one wide pane over a stall riser, a thin frame, and behind the glass
 * a dark, warm, low-saturation interior with a soft band of shelf light (round 2: the photos' glass reads dark and warm,
 * never the flat blue-grey of a sky reflection). No painted props, awnings or lettering (templates draw those as
 * geometry). A brown bar is dark timber from the pavement up: small deep-set panes, dark inside, a warm glint only.
 */
function puiAt(p: Painter, w: number, h: number, kind: BayKind): void {
  const { ctx } = p;
  const x0 = Math.round(w * (1 - PUI.glassShare) / 2), x1 = w - x0, y0 = Math.round(h * PUI.glassTop), y1 = Math.round(h * (1 - PUI.riser));
  const fT = Math.round(h * PUI.fasciaTop), fB = Math.round(h * PUI.fasciaBottom), f = PUI.framePx, gw = x1 - x0, gh = y1 - y0;
  const bar = kind === 'shopBar';
  // Round 3 (lane retail-look-20261114): the photo look draws no fixed frame colour (the pale #e8e4da frames of round 2
  // read as the "pale surrounds" on the Haarlemmerdijk frames); its frame is the shop's paint, below. `frame` is the
  // brown bar's timber.
  const frame = bar ? '#2a1a10' : '#2e2b28';
  // A brown bar's whole ground storey is dark timber (untinted ink): the cream surround is what read wrong.
  if (bar) { p.fill('ink', '#2e1c12'); ctx.fillRect(0, fB, w, h - fB); p.shade(() => { ctx.fillStyle = 'rgba(255,220,170,0.06)'; for (let x = 6; x < w; x += 23) ctx.fillRect(x, fB, 2, h - fB); }); }
  // Round 3b tone: the pui's paint a step down (the measured shop paints read pale against the photos' ground storey,
  // mean L 0.43 drawn against 0.37 photographed): a muting shade over the painted ground, under everything drawn after.
  if (!bar) p.shade(() => { ctx.fillStyle = 'rgba(20,18,16,0.16)'; ctx.fillRect(0, fB, w, h - fB); });
  // The fascia band across the bay, in the accent (the business's colour), with a thin shadow line under it.
  p.fill('accent', '#ffffff'); ctx.fillRect(0, fT, w, fB - fT);
  p.fill('ink', 'rgba(0,0,0,0.35)'); ctx.fillRect(0, fB, w, 4);
  // Round 3: the board's cornice cap (a darker moulding with a lit top edge) and a bead under it, so it reads as a board.
  p.shade(() => { ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.fillRect(0, fT, w, 9); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(0, fT, w, 2); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, fB - 6, w, 6); });
  // Stall riser: a panel under the glass with an inset line (the surround's paint, a shade darker).
  // Round 3: a sunk panel with a lit lower edge and a shadow under the sill, so it reads as a panel, not a pale band.
  p.shade(() => { ctx.fillStyle = 'rgba(0,0,0,0.30)'; ctx.fillRect(x0, y1, gw, h - y1 - 6); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x0 + 12, y1 + 16, gw - 24, h - y1 - 34); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x0 + 12, h - 20, gw - 24, 2); });
  // Frame, then the glass inside it. Round 3 (photo look): the frame is the pui's own paint (the cell's tinted ground,
  // the measured shop paint: black, charcoal, brown, cream...), so the posts, riser and frame read as one painted
  // shopfront; only a brown bar keeps its fixed timber.
  if (bar) { p.fill('ink', frame); ctx.fillRect(x0 - f, y0 - f, gw + 2 * f, gh + 2 * f); }
  p.shade(() => {
    // Dark warm interior, a touch lighter up top where the ceiling lights are.
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    if (bar) { g.addColorStop(0, '#2a1a12'); g.addColorStop(1, '#170e09'); }
    else { g.addColorStop(0, '#3a332c'); g.addColorStop(0.3, '#272320'); g.addColorStop(1, '#1b1815'); }
    ctx.fillStyle = g; ctx.fillRect(x0, y0, gw, gh);
    if (bar) {
      // A warm glint per pane, low and soft (lamps behind the glass), never a lit fill.
      for (let k = 0; k < 5; k++) { const cx = x0 + gw * (k + 0.5) / 5, cy = y0 + gh * (0.3 + 0.08 * (k % 2)), r = gw / 14;
        const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r); rg.addColorStop(0, 'rgba(255,176,92,0.55)'); rg.addColorStop(1, 'rgba(255,176,92,0)'); ctx.fillStyle = rg; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
      return;
    }
    const warm = kind === 'shopDeli' || kind === 'shopFlorist' || kind === 'shopCafe' || kind === 'groundShop' ? '255,196,128' : '236,214,180';
    // Dark reflective glass with a hint of a lit room: two soft pools of warm light deep in the shop,
    // a row of ceiling points, the street's reflection over the top and a diagonal streak.
    for (const [cx, cy, rr, a] of [[0.3, 0.5, 0.34, 0.16], [0.72, 0.56, 0.28, 0.12]] as const) {
      const X = x0 + gw * cx, Y = y0 + gh * cy, R = gw * rr, rg = ctx.createRadialGradient(X, Y, 0, X, Y, R);
      rg.addColorStop(0, `rgba(${warm},${a})`); rg.addColorStop(1, `rgba(${warm},0)`); ctx.fillStyle = rg; ctx.fillRect(X - R, Y - R, 2 * R, 2 * R);
    }
    for (let x = x0 + gw / 8; x < x1; x += gw / 4) { ctx.fillStyle = 'rgba(255,228,184,0.45)'; ctx.fillRect(x - 4, y0 + gh * 0.33, 8, 3); }
    const sky = ctx.createLinearGradient(0, y0, 0, y0 + gh * 0.5);
    sky.addColorStop(0, 'rgba(150,164,174,0.40)'); sky.addColorStop(0.6, 'rgba(130,144,154,0.16)'); sky.addColorStop(1, 'rgba(140,154,164,0)');
    ctx.fillStyle = sky; ctx.fillRect(x0, y0, gw, gh * 0.5);
    ctx.fillStyle = 'rgba(214,222,228,0.08)'; ctx.beginPath(); ctx.moveTo(x0 + gw * 0.55, y0); ctx.lineTo(x0 + gw * 0.72, y0); ctx.lineTo(x0 + gw * 0.42, y1); ctx.lineTo(x0 + gw * 0.25, y1); ctx.closePath(); ctx.fill();
  });
  if (p.pass === 'mask') { ctx.fillStyle = '#000'; ctx.fillRect(x0, y0, gw, gh); }
  // Transom bar at the door head (a quarter down the glass) and sill in the pui's frame colour, each with its shadow.
  if (!bar) {
    p.fill('ink', frame); const tz = y0 + Math.round(gh * 0.27); ctx.fillRect(x0, tz, gw, 8); ctx.fillRect(x0 - f, y1, gw + 2 * f, 9);
    p.shade(() => { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x0, tz + 8, gw, 4); ctx.fillRect(x0 - f, y1 + 9, gw + 2 * f, 5); ctx.fillRect(x0, y0, gw, 6); ctx.fillRect(x0, y0, 5, gh); });
  }
  p.fill('ink', frame);
  if (bar) {
    // Small panes: muntins over the whole glass, a transom bar, and an inner shadow so the glass reads set back.
    p.fill('ink', frame);
    for (let k = 1; k < 5; k++) ctx.fillRect(x0 + Math.round(gw * k / 5) - 3, y0, 6, gh);
    for (const t of [0.27, 0.62]) ctx.fillRect(x0, y0 + Math.round(gh * t), gw, 5);
    p.shade(() => { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x0, y0, gw, 8); ctx.fillRect(x0, y0, 7, gh); });
  }
}

function ribbon(p: Painter, w: number, y: number, h: number): void {
  const { ctx } = p;
  p.fill('ink', '#cfd3d4'); ctx.fillRect(14, y - 8, w - 28, h + 16);
  p.shade(() => { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#8fa6b4'); g.addColorStop(1, '#2d3d48');
    ctx.fillStyle = g; ctx.fillRect(24, y, w - 48, h); });
  if (p.pass === 'mask') { ctx.fillStyle = '#000'; ctx.fillRect(24, y, w - 48, h); }
  p.fill('ink', '#cfd3d4');
  for (let mx = 24 + (w - 48) / 4; mx < w - 30; mx += (w - 48) / 4) ctx.fillRect(mx - 3, y, 6, h);
  // Spandrel panel under the band takes the accent colour.
  p.fill('accent', '#ffffff'); ctx.fillRect(14, y + h + 10, w - 28, 44);
}

/**
 * The ground storey of a ribbon or curtain front (ride of 2026-12-22: Overschiestraat, Willinklaan and Zeeburgerdijk
 * offices stood on a cottage window and a fanlight door). The upper floors' band runs on at the street, and the entrance
 * is a flush two-leaf glazed door beside it. The openings the extras read (facadeOpenings.ts)
 * and the shader's window table (look/windowTable.ts) use the same numbers.
 */
export const RIBBON_GROUND = {
  ribbon: { y: 80, height: 170 }, curtain: { y: 36, height: 250 },
  /** Share of the door cell the glazing keeps, the entrance stands in the rest. */
  doorCellGlazing: 0.62,
  door: { x: BAY_PX * 0.64, width: 156, height: 244, bottom: 12, fanlight: false },
} as const;

function ribbonGround(p: Painter, w: number, h: number, v: BayVariant): void {
  const { ctx } = p, band = RIBBON_GROUND[v.family === 'curtain' ? 'curtain' : 'ribbon'];
  if (v.kind !== 'groundDoor') { ribbon(p, w, band.y, band.height); return; }
  ribbon(p, w * RIBBON_GROUND.doorCellGlazing, band.y, band.height);
  const d = RIBBON_GROUND.door, y = h - d.bottom - d.height, leaf = (d.width - 24) / 2;
  p.fill('ink', '#aeb4b6'); ctx.fillRect(d.x, y, d.width, d.height);
  for (const x of [d.x + 8, d.x + 16 + leaf]) glassRect(p, x, y + 10, leaf, d.height - 26, 1);
  p.fill('ink', '#e4e6e6');
  for (const x of [d.x + leaf - 4, d.x + 24 + leaf]) ctx.fillRect(x, y + d.height * 0.42, 4, 54);
  if (DOOR_RECESS) { doorReveal(p, d.x - 4, y - 4, d.width + 8, d.x, y, d.width, y + d.height); doorThreshold(p, d.x - 4, d.width + 8, y + d.height); }
}

/**
 * Lane C pass 3 (`?modernWindows=1`, look/modernWindows.ts): a post-war pair, the photographed wide fixed light with a
 * toplight beside a narrow opening casement (Slotermeer, the 1981 Lennep block). The two windows' glass is the equal
 * pair's (2 x `ww`), split PAIR_WIDE : 1 - PAIR_WIDE with a PAIR_GAP pier between them, the group centred in the bay.
 */
export const PAIR_WIDE = 0.62, PAIR_GAP = 0.12;
export function pairLayout(w: number, ww: number): { x: number; w: number; sash: 'transom' | 'plain' }[] {
  const wide = 2 * ww * PAIR_WIDE, narrow = 2 * ww - wide, gap = w * PAIR_GAP, x0 = (w - wide - gap - narrow) / 2;
  return [{ x: x0, w: wide, sash: 'transom' }, { x: x0 + wide + gap, w: narrow, sash: 'plain' }];
}
/** Lane C pass 3: the wide ground window, GROUND_WIDE of the bay, centred (David's Lennep note: wide, many lights). */
export const GROUND_WIDE = 0.8;
export const groundWideOf = (w: number) => ({ x: w * (1 - GROUND_WIDE) / 2, w: w * GROUND_WIDE });

/** Shared by the painter and 3D ornament placement. Fractions are quantized into bounded presets. */
export function bayWindowGeometry(v: Pick<BayVariant, 'windows' | 'proportions' | 'openingOccupancy' | 'openingHeight'>, y: number, h: number, look?: Look) {
  const width = v.openingOccupancy !== undefined ? BAY_PX * v.openingOccupancy / v.windows : (v.windows === 1 ? 150 : v.windows === 2 ? 112 : 82) * (v.proportions === 'wide' ? 1.35 : v.proportions === 'balanced' ? 1.12 : 1);
  const height = v.openingHeight !== undefined ? Math.min((y === 70 || y === 76 ? GROUND_PX : STOREY_PX) * v.openingHeight, h * 1.18) : h * (v.proportions === 'wide' ? 0.76 : v.proportions === 'balanced' ? 0.88 : 1);
  return { width, y: y + (h - height) / 2, height };
}
/** The i-th window's sash: a wide-narrow cell mirrors its odd windows, as flats either side of a stair are. */
export const sashAt = (v: BayVariant, i: number): BayVariant => v.sash === 'wide-narrow' && i % 2 === 0 ? { ...v, sash: 'narrow-wide' } : v;
function layoutWindows(p: Painter, v: BayVariant, w: number, y: number, h: number): void {
  const geometry = bayWindowGeometry(v, y, h, p.look), ww = geometry.width;
  y = geometry.y; h = geometry.height;
  if(v.entranceAssembly==='raised-plain'){for(const axis of [.20,.47,.80])windowAt(p,w*axis-ww/2,y,ww,h,v);return;}
  if(v.entranceAssembly==='raised-pilaster'){for(const axis of [.205,.53,.80])windowAt(p,w*axis-ww/2,y,ww,h,v);return;}
  if(v.facadeAssembly==='stacked-open-balcony'){for(const axis of [.17,.5,.83]){const wide=w*(axis===.5?.28:.145);windowAt(p,w*axis-wide/2,y,wide,h,{...v,sash:axis===.5?'paired-transom':'transom'});}return;}
  if (v.groundWide && v.kind === 'ground') { const g = groundWideOf(w); windowAt(p, g.x, y, g.w, h, { ...v, sash: 'mullions' }); return; }
  if (v.pair === 'wide-narrow' && v.windows === 2) { for (const q of pairLayout(w, ww)) windowAt(p, q.x, y, q.w, h, { ...v, sash: q.sash }); return; }
  for (let i = 0; i < v.windows; i++) windowAt(p, ((i + 0.5) / v.windows) * w - ww / 2, y, ww, h, sashAt(v, i));
  if (v.facadeAssembly === 'french-balcony') frenchBalconyRails(p, v, w, ww, y, h);
  if (v.facadeAssembly === 'balcony-band' && (v.kind === 'upper' || v.kind === 'upperTall')) balconyBand(p, w);
}

/** The balcony band's top edge in an upper cell (canvas px, y down): the glass behind it ends here (look/windowTable.ts). */
export const BALCONY_BAND_TOP_PX = STOREY_PX - 112;
/**
 * A balcony band (contemporaryFamily.ts): a pale balustrade slab across the whole bay from the floor up about 1.1 m,
 * with a dark shadow line at its top edge, drawn as ink so it stays pale on a dark brick wall (Zeeburgereiland 2016,
 * Overhoeks, Sluisbuurt fronts on the panorama sheet).
 */
function balconyBand(p: Painter, w: number): void {
  const { ctx } = p, top = BALCONY_BAND_TOP_PX;
  p.fill('ink', '#c9c8c2'); ctx.fillRect(0, top, w, STOREY_PX - top);
  p.fill('ink', '#6d6e6b'); ctx.fillRect(0, top, w, 5);
  p.fill('ink', '#9c9b96'); ctx.fillRect(0, STOREY_PX - 8, w, 8);
}

/**
 * A French balcony (contemporaryFamily.ts): a dark steel rail across the lower third of each tall window, a top bar and
 * thin balusters, drawn as ink (untinted) so it stays dark on any wall. The bottom bar sits on the window's bottom frame
 * (the restrained 5 px inset), not over the glass, so the painted pane ends where the window table's does
 * (look/windowTable.test.ts).
 */
function frenchBalconyRails(p: Painter, v: BayVariant, w: number, ww: number, y: number, h: number): void {
  const { ctx } = p, top = y + h * 0.64, bottom = y + h - 2, ink = '#2a2d2e';
  p.fill('ink', ink);
  for (let i = 0; i < v.windows; i++) {
    const x0 = ((i + 0.5) / v.windows) * w - ww / 2 - 4, width = ww + 8;
    ctx.fillRect(x0, top, width, 5);
    ctx.fillRect(x0, bottom - 3, width, 3);
    for (let x = x0 + 9; x < x0 + width - 4; x += 11) ctx.fillRect(x, top + 5, 2, bottom - top - 8);
  }
}

/**
 * Bare wall bays: a gable, party wall or chamfer. Their layer carries wall only — no opening, no
 * shop and no accent band, at every archetype. Modern used to draw its ribbon window here, so a
 * modern gable face read as a window band (user report 2026-10-04). `draw` branches on this first,
 * and `check-three-buildings` pins it.
 */
export const isBareBay = (kind: BayKind): boolean => kind === 'plain';

function draw(p: Painter, v: BayVariant, w: number, h: number, brick: CanvasImageSource): void {
  const { ctx } = p;
  wall(p, w, h, brick, v.archetype, v.wallMaterial, v.kind);
  if(v.facadeAssembly==='stacked-open-balcony'&&(v.kind==='ground'||v.kind==='groundDoor')){
    p.shade(()=>{ctx.strokeStyle='rgba(0,0,0,.19)';ctx.lineWidth=2;for(let row=0,y=12;y<h;y+=38,row++){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();for(let x=(row%2)*65;x<w;x+=130){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+38);ctx.stroke();}}});
  }
  if(v.entranceAssembly==='raised-pilaster'&&!isBareBay(v.kind)){
    // Joined pale courses cross the masonry piers; opening painting masks the glass.
    p.fill('ink','#eee9de');
    for(const fraction of [.26,.56,.84])ctx.fillRect(0,h*fraction,w,9);
  }
  const isShop = (SHOP_KINDS as readonly string[]).includes(v.kind);
  const ground = v.kind === 'groundDoor' || isShop || v.kind === 'ground';
  if (isBareBay(v.kind)) {
    // wall only
  } else if (v.family === 'ribbon' || v.family === 'curtain') {
    if (!ground) ribbon(p, w, v.family === 'curtain' ? 8 : v.kind === 'attic' ? 120 : 70, v.family === 'curtain' ? h - 24 : v.kind === 'attic' ? 90 : 140);
    else if (isShop) { paintedGround(p, w, h); if (retailGroundOn() && !RETAIL_HELD_KINDS.includes(v.kind)) puiAt(p, w, h, v.kind); else if (v.trimDensity === 'restrained') quietShopAt(p, w, h, v.kind); else if (v.kind === 'groundShop') shopAt(p, w, h); else shopVariantAt(p, w, h, v.kind); }
    else ribbonGround(p, w, h, v);
  } else if (ground) {
    if (v.groundAssembly) {
      const row=canalGroundGeometry(v), door=v.kind==='groundDoor'||v.groundAssembly==='tall-side-entry';
      if(v.groundAssembly==='tall-side-entry'){p.fill('ink',p.stone);ctx.fillRect(0,h*(1-row.sill),w,h*row.sill);}
      // shutterDoorClear (shutterDoorClear.ts, notes a32f9c65, edbf13d9): no leaf against the door, and the door unshuttered.
      const dg=door&&shutterDoorClearOn()?bayDoorGeometry(v):null, dspan=dg?[dg.x,dg.x+dg.width] as const:undefined;
      for(const axis of (door?row.axes.slice(0,-1):row.axes))windowAt(p,w*(axis-row.width/2),h*(1-row.head),w*row.width,h*(row.head-row.sill),v,dspan);
      if(door){const d=bayDoorGeometry(v),y=h-d.bottom-d.height;windowAt(p,d.x,y,d.width,d.height,dspan?{...v,shutters:false}:v);p.fill('ink','#30342f');ctx.fillRect(d.x+5,y+d.height*.48,d.width-10,d.height*.52-5);p.fill('ink','#1d2421');ctx.fillRect(d.x+13,y+d.height*.56,d.width-26,d.height*.30);p.fill('ink','#686a60');ctx.fillRect(d.x+d.width-18,y+d.height*.58,3,18);
        // Door reveal (look/doorRecess.ts): windowAt drew the opening's reveal; the far jamb's shadow over the lower panel and the threshold.
        if(DOOR_RECESS){doorLeafShade(p,d.x+5,y+d.height*.48,d.width-10,y+d.height-5);doorThreshold(p,d.x-4,d.width+8,h-d.bottom);}}
    } else if (v.facadeAssembly==='stacked-open-balcony'&&!isShop){
      const g=bayWindowGeometry(v,70,240,p.look);
      for(const axis of (v.kind==='groundDoor'?[.17,.83]:[.17,.5,.83])){const ww=w*(axis===.5?.28:.145);windowAt(p,w*axis-ww/2,g.y,ww,g.height,{...v,sash:axis===.5?'paired-transom':'transom'});}
      if(v.kind==='groundDoor')quietDoorAt(p,v,h-24);
    } else if (isShop) { paintedGround(p, w, h); if (retailGroundOn() && !RETAIL_HELD_KINDS.includes(v.kind)) puiAt(p, w, h, v.kind); else if (v.trimDensity === 'restrained') quietShopAt(p, w, h, v.kind); else if (v.kind === 'groundShop') shopAt(p, w, h); else shopVariantAt(p, w, h, v.kind); }
    else if (v.entranceAssembly === 'raised-plain') {
      const g=bayDoorWindowGeometry(v,p.look), axes=v.kind==='groundDoor'?[.20,.47]:[.20,.47,.80];
      // A quiet raised residence: paired ground glazing and its side entrance share the upper axes.
      p.fill('ink',p.stone); ctx.fillRect(0,h-82,w,82);
      for(const axis of axes)windowAt(p,w*axis-g.width/2,g.y,g.width,g.height,v);
      if(v.kind==='groundDoor'){
        quietDoorAt(p,v,h-70);
        const d=bayDoorGeometry(v); p.fill('ink',p.stone);
        for(let i=1;i<=4;i++)ctx.fillRect(d.x-10,h-17.5*i,d.width+20,3);
      }
      // Source-supported low basement lights stay inside the raised base, beneath the paired windows.
      for(const axis of [.20,.47])glassRect(p,w*axis-w*.075,h-42,w*.15,28,1);
    }
    else if (v.kind === 'groundDoor' && v.entranceAssembly === 'raised-pilaster') {
      quietDoorAt(p, v, h - 52);
      const g = bayDoorWindowGeometry(v, p.look);
      for(const axis of [.53,.80])windowAt(p,w*axis-g.width/2,g.y,g.width,g.height,v);
      // Painted stair treads preserve the entrance hierarchy in distant shells.
      p.fill('ink',p.stone);
      const d=bayDoorGeometry(v);
      for(let i=0;i<3;i++)ctx.fillRect(d.x-10,h-17*(i+1),d.width+20,3);
    } else if (v.kind === 'groundDoor') {
      if (v.trimDensity === 'restrained' && !v.head) quietDoorAt(p, v, h - 24); else doorAt(p, w * .14, h - 24, v);
      const g = bayDoorWindowGeometry(v, p.look), d = bayDoorGeometry(v);
      // shutterDoorClear (shutterDoorClear.ts, note edbf13d9): the window beside the door keeps its leaves off the door.
      windowAt(p, w * g.axis - g.width / 2, g.y, g.width, g.height, v, shutterDoorClearOn() ? [d.x, d.x + d.width] : undefined);
    }
    else layoutWindows(p, v, w, 70, 150);
    // No pale stone course 0.7 m up the school ground storey: 1 front in 18 panoramas showed one (feedback 4bc14dee, lane F).
    if (v.archetype === 'c19') { p.fill('ink', p.stone); ctx.fillRect(0, 0, w, 12); }
  } else {
    const [y, wh] = v.kind === 'upperTall' ? [26, 250] : v.kind === 'attic' ? [96, 118] : [62, 188];
    if (v.archetype === 'school' && !v.proportions) {
      // Paired tall windows under a pale stone band at the floor line.
      p.fill('ink', '#c9c1ae'); ctx.fillRect(0, 0, w, 16); ctx.fillRect(0, h - 10, w, 10);
      for (const cx of [0.3, 0.7]) { windowAt(p, w * cx - 38, y + 6, 76, wh - 8, { ...v, shape: 'rect', shutters: false }); }
    } else layoutWindows(p, v, w, y, wh);
    if (v.archetype === 'c19') {
      // White stucco string course at the floor line and a sill band: the 19th-century street's horizontal lines.
      p.fill('ink', p.stone); ctx.fillRect(0, h - (v.entranceAssembly === 'raised-pilaster' ? 12 : v.trimDensity === 'restrained' && !v.head ? 4 : 12), w, v.entranceAssembly === 'raised-pilaster' ? 12 : v.trimDensity === 'restrained' && !v.head ? 4 : 12); if (v.trimDensity !== 'restrained' || v.head) ctx.fillRect(0, y + wh + 4, w, 7);
    } else if (v.archetype === 'canal' && v.kind !== 'attic' && !v.openingGroup) {
      // A pale cornice line under each canal-house floor, the white trim the streets show.
      p.fill('ink', p.stone); ctx.fillRect(0, h - 7, w, 7);
    }
    if (v.kind === 'upperTall' && v.archetype === 'canal') {
      // French-window balustrade across the bay.
      p.fill('ink', '#2b2b2b'); ctx.fillRect(w * 0.1, y + wh - 40, w * 0.8, 6);
      for (let bx = w * 0.1; bx < w * 0.9; bx += 18) ctx.fillRect(bx, y + wh - 40, 4, 38);
    }
  }
  // A dark plinth under a house's ground floor; a shop's paint runs to the pavement instead.
  if (ground && !isShop && v.entranceAssembly !== 'raised-plain') {
    if (!WINDOW_RECESS) p.shade(() => { ctx.fillStyle = 'rgba(40,36,34,0.78)'; ctx.fillRect(0, h - 24, w, 24); });
    else p.shade(() => {
      // Window recess (look/windowRecess.ts): a capped stone plinth with joints, and its contact with the pavement.
      ctx.fillStyle = 'rgba(34,31,29,0.72)'; ctx.fillRect(0, h - 24, w, 24);
      ctx.fillStyle = 'rgba(255,250,242,0.16)'; ctx.fillRect(0, h - 24, w, 1.5);
      ctx.fillStyle = 'rgba(18,16,14,0.28)'; ctx.fillRect(0, h - 22.5, w, 1.5);
      ctx.strokeStyle = 'rgba(18,16,14,0.20)'; ctx.lineWidth = 1.5;
      for (let jx = 130; jx < w; jx += 130) { ctx.beginPath(); ctx.moveTo(jx, h - 22); ctx.lineTo(jx, h); ctx.stroke(); }
      const pg = ctx.createLinearGradient(0, h - 9, 0, h);
      pg.addColorStop(0, 'rgba(12,10,9,0)'); pg.addColorStop(1, 'rgba(12,10,9,0.34)');
      ctx.fillStyle = pg; ctx.fillRect(0, h - 9, w, 9);
    });
  } else if (WINDOW_RECESS && ground && isShop) {
    p.shade(() => {
      const pg = ctx.createLinearGradient(0, h - 8, 0, h);
      pg.addColorStop(0, 'rgba(14,12,10,0)'); pg.addColorStop(1, 'rgba(14,12,10,0.26)');
      ctx.fillStyle = pg; ctx.fillRect(0, h - 8, w, 8);
    });
  }
}

/** One tileable bay in colour plus its tint mask, drawn once per variant and cached. */
export function bayTextures(v: BayVariant, brick: CanvasImageSource, look: Look): { colour: HTMLCanvasElement; mask: HTMLCanvasElement } {
  const key = variantKey(v, look) + (retailGroundOn() && (SHOP_KINDS as readonly string[]).includes(v.kind) && !RETAIL_HELD_KINDS.includes(v.kind) ? '|pui' : ''), hit = cache.get(key);
  if (hit) return hit;
  const w = BAY_PX, h = v.kind === 'upper' || v.kind === 'upperTall' || v.kind === 'attic' || v.kind === 'plain' ? STOREY_PX : GROUND_PX;
  // `willReadFrequently`: a CPU-backed canvas. Every consumer reads these back (paintLookArrays draws each one into its
  // scratch and calls getImageData). A default canvas is GPU-raster, so each of the ~380 reads waited on the GPU
  // process's queue behind the WebGL frames (RasterImplementation::ReadbackImagePixels → WaitForCmd): 23 s of main
  // thread in a 30 s trace under SwiftShader, and the photo-look spec's multi-minute CI stalls (2026-12-12).
  const make = (pass: Pass) => {
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
    draw(new Painter(canvas.getContext('2d', { willReadFrequently: true })!, pass, look), v, w, h, brick);
    return canvas;
  };
  const out = { colour: make('colour'), mask: make('mask') };
  cache.set(key, out);
  return out;
}

/**
 * Free every cached bay canvas once its pixels are copied into a texture array.
 * The ride's building textures paint ~190 variants, two 520×310–340 canvases
 * each: kept in the cache that was ~250 MB of 2D canvas backing store on a
 * phone for pixels already on the GPU (memory-infra dump, 2026-10-23). A zero
 * size releases the backing store even if something still holds the element.
 */
export function releaseBayTextures(): void {
  for (const { colour, mask } of cache.values()) for (const canvas of [colour, mask]) { canvas.width = 0; canvas.height = 0; }
  cache.clear();
}
