// Shopfront templates as geometry (lane retail-ground-20261114, `?retailGround=1`): a fascia board with the chain's
// or the business's lettering, window content just proud of the glass, and what stands on the pavement, built on the
// street wall nearest the POI. Flat-colour triangles in the sign layer (threeBuildingMesh SignTri), so no texture
// layer is spent: the atlas has two free layers. Pure (no DOM): runs in the mesh worker and in Node tests.
import {softGlareOn} from './glassGlare.ts';
import { historicPuiFront, type HistoricPuiHost } from './retailFit/historicPuiFront.js';
import { glyphLayout } from './retailLogos.js';
import { goodsCell, goodsTiles, isGoods2, type GoodsKind } from './retailGoods.js';
import { fillerCell } from './retailPaneFillers.js';
import { ROOM_FAMILY_OF } from './retailRoomTone.js';
import { planPanes, shopVarietyOn } from './shopVariety.js';
import { drawRedLightFront, RED_LIGHT_LOOK, type RedLightFront } from './groundParts/redLightFront.js';
import { retailBrandOn } from './retailPages.js';
import { brandAccepted, brandLook } from './retailBrandStyles.js';
import { capShare, titleCase, typeLayout, type TypeFace } from './retailTypeFaces.js';
import { type BikeClass } from './retailBikes.js';
import { roomFurnishing } from './barSeating.js';
import { type PropTri } from './shopProps/kit.js';
import { BIKE_HEXES } from './shopProps/props.js';
import { insideProps, outsideProps, SHOP_PROPS, shopPropsFor } from './shopProps/layout.js';
import { baySeed, goodsTileRect } from './shopProps/variety.js';
import { shop3dInteriorsOn, shopPassOn } from './shopProps/flags.js';
import { archetypeFor, interiorTris, roomThemeFor } from './shopProps/archetypes/index.js';
import { intoRoom, ROOM, roomTris } from './shopProps/interiors.js';
import { cellPaneGoodsOn, ROOM_MIN_DEPTH_M, roomGlassOn } from './shopCellRooms.js';
import { SPEC_GLASS_TINT, tintToward } from './specRooms.js';
import { DANGLING } from './boardNames.js';
import { boardWord, CHAIN_TEMPLATES, signCutsOn, TEMPLATE_LOOKS, type RetailTemplate, type TemplateLook } from './retailTemplates.js';
import { archRiseM, type GfFinish, type GfHead, type GfOpeningKind, type GfPier, type GroundFloorDraw } from './groundFloor/types.js';
import { BLADE_CLEAR, TPL_BLADE } from './retailR3.js';
import { frontPieces } from './spanDoors.js';
import { HOME_DOOR, homeDoorHex, piecesBeside, porchForm, type HomeBay } from './homeDoors.js';
import { propPavementLift } from './shopPropGround.js';
import { noEmptyBoardOn } from './shopFixFlags.js';
import { namelessDress, namelessFrontsOn } from './namelessFronts.js';
import { GLASS_CUT_HEX, logoTint, wordColours } from './signFlush.js';
import { encodeShopRoomAccent, roomFamilyForTemplate, roomOverGoods, SHOP_ROOM_WARMTH, shopRoomCell } from './look/shopRoomAtlas.js';
import { frontCoplanarOn, paneGlassOn, shopUpgradesOn } from './shopProps/flags.js';
import { awningBays, type PhotoAwning } from './shopPhotoFronts.js';
import { AWNING_CASE, AWNING_CLEAR_M, awningProbe, hangAwning, type AwningRec } from './awningFit.js';
import { bestsellerPaletteFor } from './bestsellerPalette.js';
import { tradeScheme } from './tradeSchemes.js';
import { separateCoplanar } from './shopProps/coplanar.js';
import { chainFrontKey, chainFrontStyle, VINYL_WORD, vinylWordsOn, type ChainFrontStyle } from './retailChainFront.js';
import { frontToneOn, measuredDefaultFrame } from './frontTone.js';
import { frontFitOn } from './frontFit.js';
import { glassNameFor } from './glassName.js';
import { kitDoor, kitFront, kitSlot, kitStep } from './roomKit/shopSlot.js';
import type { BayGlass } from './retailBays/types.js';
import { drawMainSign, SIGN_BAY, underSign, type SignBayIn, type SignContent } from './retailBays/signBay.js';

export type V3 = [number, number, number];
/** `tag` (lane shop-interiors-20261211, the near-room tier): 'pane' marks what a room bay draws in the walls chunk until the
 *  rider's rooms chunk hides it (the mesher gives it its own range, `<id>:pane`); 'room' marks the room (rooms chunk only). */
export type FrontTri = { p: V3[]; hex: string; n: V3; lit?: boolean; uv?: [number, number][]; layer?: number; accentHex?: string; ao?: number; tag?: 'pane' | 'room' | 'cellpane' | 'cellroom' | 'front' };
/** The wall: origin, unit direction along it, outward normal (x along, y out, z up). */
export type WallFrame = { x0: number; y0: number; ux: number; uy: number; nx: number; ny: number };

/** Measured proportions (Haarlemmerdijk traces, retailTemplates.ts PUI): fascia 0.6 m under the ground storey top. */
export const FRONT = {
  /** Board under the ground storey's top (m), its height and how far it stands out. */
  fasciaGapM: 0.12, fasciaM: 0.6, fasciaOutM: 0.16,
  // Round 3b: letters and logos stand 3 cm proud of the board (raised letters). At 5 mm they z-fought the board at ride
  // distance and read as dotted glyphs (Utrechtsestraat 61 zoom).
  letterOutM: 0.03,
  /** The window content's zone: from the stall riser to a little under the fascia. */
  riserM: 0.5, headGapM: 0.18,
  /** Storefronts 2.0: glazing sits recessed behind projecting piers/cornices/mullions (+0.14..0.24 m). */
  contentOutM: 0.01,
  /** At most this much of a long wall carries one template front (m): round 2's Kinkerstraat sheet showed 14 m fronts
   *  over what the photo has as two or three shops; the Haarlemmerdijk traces' shopfronts are 4-8 m. */
  maxSpanM: 9,
  /** Round 2 doors: one per front (48 of the 66 traced Haarlemmerdijk fronts had one, ~0.75 m leaf), its head at most
   *  this high, the frame's depth proud of the wall, and a traced door's recess when the trace gives none. */
  doorM: 1.0, doorHeadM: 2.4, frameOutM: 0.1, recessM: 0.5,
  /** Storefronts 2.0: architectural cornice cap (+0.24 m), end piers (0.22 m wide, +0.14 m deep), 3D mullions, sill. */
  capM: 0.09, capOutM: 0.24, beadM: 0.04, postM: 0.22, mullionM: 0.06, paneMaxM: 1.9, transomM: 0.08, sillOutM: 0.07,
  reflectShare: 0.2,
} as const;

/** Behind the glass reads dark and warm (round 2; round 3 pulls further, 0.62 lit / 0.68 unlit, under the reflection): content colours pulled toward the interior's dark. */
const GLASS_DARK = [38, 33, 28] as const, GLASS_PULL = 0.55;
export function glassTone(hex: string, pull = GLASS_PULL): string {
  const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const grey = (c[0] + c[1] + c[2]) / 3;
  return '#' + c.map((v, i) => Math.round((v * 0.6 + grey * 0.4) * (1 - pull) + GLASS_DARK[i] * pull)).map(v => v.toString(16).padStart(2, '0')).join('');
}
/** Content that is its own light (lit windows, neon, FEBO's heated doors) or stuck on the glass (a sigarenwinkel's
 *  placards) keeps its colours. */
const OWN_LIGHT = new Set(['redGlow', 'neon', 'automatiek', 'placards']);

/** Stable 0..1 hash of a string (FNV-1a). */
function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

/** How far behind a fin its crack-catching back stands (m); see Builder.fin. */
export const FIN_BACK_M = 0.012;
export class Builder {
  readonly out: FrontTri[] = [];
  /** Lane r24-d (farFronts.ts): the far form draws no letters, glyphs or props. */
  far = false;
  /** A colour a letter (retailShopBoard.ts CRAYONS), in turn; else the ink. */
  hues?: readonly string[];
  /** Note 8d7fa6e3: fins draw a crack-catching back (the ground-floor path, whose wall is cut behind the front). */
  backs = false;
  constructor(readonly e: WallFrame) {}
  P(a: number, o: number, z: number): V3 { const e = this.e; return [e.x0 + e.ux * a + e.nx * o, e.y0 + e.uy * a + e.ny * o, z]; }
  N(a: number, o: number, z: number): V3 { const e = this.e; return [e.ux * a + e.nx * o, e.uy * a + e.ny * o, z]; }
  face(q: V3[], n: V3, hex: string, lit?: boolean, ao?: number): void {
    const [A, B, C, D] = q;
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const flip = c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0;
    const t = (p: V3[]): FrontTri => ({ p, hex, n, ...(lit ? { lit } : {}), ...(ao !== undefined && ao < 0.999 ? { ao } : {}) });
    this.out.push(t(flip ? [A, C, B] : [A, B, C]), t(flip ? [A, D, C] : [A, C, D]));
  }
  /** One triangle wound to `n` (lane ground-floor: an arch's fanlight). */
  tri(A: V3, B: V3, C: V3, n: V3, hex: string, ao?: number): void {
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const flip = (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] < 0;
    this.out.push({ p: flip ? [A, C, B] : [A, B, C], hex, n, ...(ao !== undefined && ao < 0.999 ? { ao } : {}) });
  }
  /** Lane shop-goods: a prop's triangles (shopProps/kit.ts, x along, y out, z up) placed by `at`, each wound to its normal. */
  put(tris: readonly PropTri[], at: (p: readonly [number, number, number]) => [number, number, number], recolour?: (hex: string) => string): void {
    if (this.far) return;
    for (const t of tris) {
      const [A, B, C] = t.p.map(q => { const [a, o, z] = at(q); return this.P(a, o, z); }), n = this.N(t.n[0], t.n[1], t.n[2]);
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const flip = (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] < 0;
      // A prop's own light (a mirror's lamp) keeps its colour and draws lit; everything else takes the recolour.
      if (t.lit) this.out.push({ p: flip ? [A, C, B] : [A, B, C], hex: t.hex, n, lit: true });
      else this.out.push({ p: flip ? [A, C, B] : [A, B, C], hex: recolour ? recolour(t.hex) : t.hex, n });
    }
  }
  /** A flat panel parallel to the wall at `o` out. */
  /** A paper rainbow stuck on the glass, standing on `z`: half discs one over the other, 6 mm apart (20 triangles). */
  rainbow(a: number, z: number, r: number, o: number): void {
    const N = this.N(0, 1, 0), n = 6;
    for (const [k, hex] of ['#dc4a3d', '#f5cb45', '#4a93cf', '#fbf9f4'].entries()) {
      const at = (i: number): V3 => this.P(a + Math.cos(Math.PI * i / n) * r * (1 - k * 0.2), o + k * 0.006, z + Math.sin(Math.PI * i / n) * r * (1 - k * 0.2));
      for (let i = 1; i < n; i++) this.tri(at(0), at(i), at(i + 1), N, hex);
    }
  }
  panel(a0: number, a1: number, o: number, z0: number, z1: number, hex: string, lit?: boolean, ao?: number): void {
    if (a1 - a0 < 1e-3 || z1 - z0 < 1e-3) return;
    this.face([this.P(a0, o, z0), this.P(a1, o, z0), this.P(a1, o, z1), this.P(a0, o, z1)], this.N(0, 1, 0), hex, lit, ao);
  }
  /** Storefronts 2.0: 2-triangle parallax interior glazing quad sampling ShopRoomAtlas. */
  parallaxPane(a0: number, a1: number, o: number, z0: number, z1: number, layer: number, sub: number, warmth: number, tintHex = '#ffffff', ao?: number): void {
    if (a1 - a0 < 1e-3 || z1 - z0 < 1e-3) return;
    const first = this.out.length;
    const aspect = (a1 - a0) / Math.max(0.2, z1 - z0);
    const enc = encodeShopRoomAccent(sub, aspect, warmth);
    this.panel(a0, a1, o, z0, z1, tintHex, false, ao);
    for (const t of this.out.slice(first)) {
      t.layer = layer;
      t.accentHex = enc;
      t.uv = t.p.map(q => {
        const a = (q[0] - this.e.x0) * this.e.ux + (q[1] - this.e.y0) * this.e.uy;
        return [(a - a0) / (a1 - a0), (q[2] - z0) / (z1 - z0)] as [number, number];
      });
    }
  }
  /** A panel carrying a texture rect (u0, v0, u1, v1) of `layer` (the logo layer). */
  textured(a0: number, a1: number, o: number, z0: number, z1: number, layer: number, r: readonly [number, number, number, number], tint = '#ffffff', lit = true): void {
    const first = this.out.length;
    this.panel(a0, a1, o, z0, z1, tint, lit);
    for (const t of this.out.slice(first)) {
      t.layer = layer;
      t.uv = t.p.map(q => { const a = (q[0] - this.e.x0) * this.e.ux + (q[1] - this.e.y0) * this.e.uy; return [r[0] + (r[2] - r[0]) * (a - a0) / (a1 - a0), r[1] + (r[3] - r[1]) * (q[2] - z0) / (z1 - z0)] as [number, number]; });
    }
  }
  /** A box: front, both ends and the top (and the bottom when it floats). */
  box(a0: number, a1: number, o0: number, o1: number, z0: number, z1: number, hex: string, lit?: boolean, bottom = false): void {
    const P = this.P.bind(this), N = this.N.bind(this);
    this.face([P(a0, o1, z0), P(a1, o1, z0), P(a1, o1, z1), P(a0, o1, z1)], N(0, 1, 0), hex, lit);
    this.face([P(a0, o0, z0), P(a0, o1, z0), P(a0, o1, z1), P(a0, o0, z1)], N(-1, 0, 0), hex, lit);
    this.face([P(a1, o0, z0), P(a1, o1, z0), P(a1, o1, z1), P(a1, o0, z1)], N(1, 0, 0), hex, lit);
    this.face([P(a0, o0, z1), P(a1, o0, z1), P(a1, o1, z1), P(a0, o1, z1)], [0, 0, 1], hex, lit);
    if (bottom) this.face([P(a0, o0, z0), P(a1, o0, z0), P(a1, o1, z0), P(a0, o1, z0)], [0, 0, -1], hex, lit);
  }
  /** Round 3c + Storefronts 2.0: a horizontal member with baked vertex AO on its underside soffit (0.68x). */
  slab(a0: number, a1: number, o0: number, o1: number, z0: number, z1: number, hex: string, seen: 'top' | 'bottom', ends: boolean | { start?: boolean; end?: boolean } = false, lit?: boolean): void {
    const P = this.P.bind(this), N = this.N.bind(this);
    this.face([P(a0, o1, z0), P(a1, o1, z0), P(a1, o1, z1), P(a0, o1, z1)], N(0, 1, 0), hex, lit);
    const z = seen === 'top' ? z1 : z0;
    this.face([P(a0, o0, z), P(a1, o0, z), P(a1, o1, z), P(a0, o1, z)], [0, 0, seen === 'top' ? 1 : -1], hex, lit, seen === 'bottom' ? 0.68 : 1);
    const endStart = typeof ends === 'boolean' ? ends : !!ends.start;
    const endEnd = typeof ends === 'boolean' ? ends : !!ends.end;
    if (endStart) this.face([P(a0, o0, z0), P(a0, o1, z0), P(a0, o1, z1), P(a0, o0, z1)], N(-1, 0, 0), hex, lit, 0.88);
    if (endEnd) this.face([P(a1, o0, z0), P(a1, o1, z0), P(a1, o1, z1), P(a1, o0, z1)], N(1, 0, 0), hex, lit, 0.88);
  }
  /** A slim upright (mullion, post, pier): its front and both ends with subtle side AO. */
  fin(a0: number, a1: number, o0: number, o1: number, z0: number, z1: number, hex: string): void {
    const P = this.P.bind(this), N = this.N.bind(this);
    this.face([P(a0, o1, z0), P(a1, o1, z0), P(a1, o1, z1), P(a0, o1, z1)], N(0, 1, 0), hex);
    this.face([P(a0, o0, z0), P(a0, o1, z0), P(a0, o1, z1), P(a0, o0, z1)], N(-1, 0, 0), hex, false, 0.82);
    this.face([P(a1, o0, z0), P(a1, o1, z0), P(a1, o1, z1), P(a1, o0, z1)], N(1, 0, 0), hex, false, 0.82);
    // Lane shops-ride-review (note 8d7fa6e3): a back FIN_BACK_M behind the upright, facing the street. Its sides meet the
    // reveals and spandrels in T-junctions, and the rasteriser's pinholes along those edges showed the sky through the
    // cut wall as dotted white lines up every post. The back lies inside the fin's silhouette, so only those pinholes see it.
    if (this.backs && !this.far) this.face([P(a0, o0 - FIN_BACK_M, z0), P(a1, o0 - FIN_BACK_M, z0), P(a1, o0 - FIN_BACK_M, z1), P(a0, o0 - FIN_BACK_M, z1)], N(0, 1, 0), shadeHex(hex, 0.6));
  }
  /** Storefronts 2.0: 3D Dutch uitvalscherm awning with side cheeks, front valance drop and dark underside AO. */
  slope(a0: number, a1: number, out: number, z0: number, z1: number, hex: string, valance = 0.18): void {
    const n = this.N(0, z0 - z1, out), l = Math.hypot(...n);
    const P = this.P.bind(this), N = this.N.bind(this);
    this.face([P(a0, 0.02, z0), P(a1, 0.02, z0), P(a1, out, z1), P(a0, out, z1)], [n[0] / l, n[1] / l, n[2] / l], hex);
    this.panel(a0, a1, out, z1 - valance, z1, hex, false, 0.92);
    if (!this.far) {
      // Dark underside fabric + triangular side cheeks so the awning reads as solid 3D canvas from any angle
      this.face([P(a0, out, z1), P(a1, out, z1), P(a1, 0.02, z0), P(a0, 0.02, z0)], [-n[0] / l, -n[1] / l, -n[2] / l], shadeHex(hex, 0.62), false, 0.62);
      this.tri(P(a0, 0.02, z0), P(a0, out, z1), P(a0, 0.02, z1), N(-1, 0, 0), shadeHex(hex, 0.78), 0.78);
      this.tri(P(a1, 0.02, z0), P(a1, 0.02, z1), P(a1, out, z1), N(1, 0, 0), shadeHex(hex, 0.78), 0.78);
    }
  }
  /** A photo's awning (shopPhotoFronts.ts): the sloped cloth from `z0`, its name and smaller line lettered on the slope. */
  letteredSlope(a0: number, a1: number, A: PhotoAwning, z0: number, layer: number | undefined): void {
    const z1 = z0 - A.dropM, len = Math.hypot(A.outM, A.dropM), co = A.outM / len, si = A.dropM / len;
    this.slope(a0, a1, A.outM, z0, z1, A.hex);
    if (this.far || !A.word) return;
    // Set flat first, on a wall whose height is the way up the cloth, then laid on the slope a centimetre proud of it.
    const flat = new Builder(this.e), pad = 0.2, name = A.sub ? 0.56 : 0.5;
    flat.word(A.word, a0 + pad, a1 - pad, len * name, 0, Math.min(MAX_LETTER_H, len * 0.42), A.letters, A.hex, false, layer);
    if (A.sub) flat.smallWord(A.sub, a0 + pad, a1 - pad, len * 0.2, 0, len * 0.17, 0.1, A.letters, A.hex, layer);
    const n = this.N(0, si, co);
    for (const t of flat.out) this.out.push({ ...t, n, p: t.p.map(q => { const a = (q[0] - this.e.x0) * this.e.ux + (q[1] - this.e.y0) * this.e.uy, h = q[2]; return this.P(a, A.outM - h * co + 0.012 * si, z1 + h * si + 0.012 * co); }) });
  }
  /** Storefronts 2.0: classic Dutch curved quarter-round markies awning (3-segment arc, timber hood, side cheeks). */
  markies(a0: number, a1: number, out: number, z0: number, z1: number, hex: string, hoodHex = '#2c2622', valance = 0.16): void {
    if (this.far) { this.slope(a0, a1, out, z0, z1, hex, valance); return; }
    const P = this.P.bind(this), N = this.N.bind(this), h = z0 - z1;
    // Timber hood box at top of markies
    this.slab(a0 - 0.03, a1 + 0.03, 0.01, 0.16, z0, z0 + 0.08, hoodHex, 'bottom', true);
    const segs = 3;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= segs; i++) {
      const ang = (i / segs) * (Math.PI / 2);
      pts.push([0.02 + Math.sin(ang) * (out - 0.02), z1 + Math.cos(ang) * h]);
    }
    for (let i = 0; i < segs; i++) {
      const [oA, zA] = pts[i], [oB, zB] = pts[i + 1];
      const n = N(0, zA - zB, oB - oA), l = Math.hypot(...n) || 1;
      const shade = i === 0 ? 1 : i === 1 ? 0.94 : 0.86;
      this.face([P(a0, oA, zA), P(a1, oA, zA), P(a1, oB, zB), P(a0, oB, zB)], [n[0] / l, n[1] / l, n[2] / l], hex, false, shade);
      // Curved side cheeks
      this.tri(P(a0, 0.02, z1), P(a0, oB, zB), P(a0, oA, zA), N(-1, 0, 0), shadeHex(hex, 0.82), 0.78);
      this.tri(P(a1, 0.02, z1), P(a1, oA, zA), P(a1, oB, zB), N(1, 0, 0), shadeHex(hex, 0.82), 0.78);
    }
    // Front valance drop
    this.panel(a0, a1, out, z1 - valance, z1, hex, false, 0.88);
  }
  /** An awning over [a0, a1] fixed at `z0`, hung so that nobody `base` metres up walks into it, or rolled up in its case. */
  awning(kind: AwningRec['kind'], who: Pick<RetailFrontInput, 'seed' | 'template'>, a0: number, a1: number, base: number, z0: number, hex: string, hoodHex?: string): void {
    const round = kind === 'markies', hang = hangAwning(z0 - base, round ? 0.54 : 0.5, round ? 0.16 : 0.18), C = AWNING_CASE;
    if (!this.far) awningProbe.sink?.({ seed: who.seed, template: who.template, kind, attachM: z0 - base, footM: z0 - base - (hang ? hang.dropM + hang.valanceM : C.heightM + C.lipM), rolled: !hang });
    if (!hang) {
      this.slab(a0, a1, 0.01, C.outM, z0 - C.heightM, z0, hoodHex ?? shadeHex(hex, 0.8), 'bottom', true);
      this.panel(a0 + 0.04, a1 - 0.04, C.outM - 0.03, z0 - C.heightM - C.lipM, z0 - C.heightM, hex, false, 0.92);
    } else if (round) this.markies(a0, a1, 1.05, z0, z0 - hang.dropM, hex, hoodHex, hang.valanceM);
    else this.slope(a0, a1, kind === 'opening' ? 1 : 1.1, z0, z0 - hang.dropM, hex, hang.valanceM);
  }
  /** Round 7: one glyph on a face across the wall (a blade sign's side), the face's normal along +-u, reading left to
   *  right for a rider facing it: its texture's u runs along the viewer's right (-normal x up). */
  sideGlyph(ch: string, a: number, side: 1 | -1, oMid: number, zMid: number, h: number, layer: number, hex: string, accent: string, lit: boolean): void {
    if (this.far) return;
    const q = glyphLayout(ch).quads[0];
    if (!q) return;
    const w = (q.a1 - q.a0) * h, n = this.N(side, 0, 0), right: V3 = [-n[1], n[0], 0];
    const pts = [this.P(a, oMid - w / 2, zMid - h / 2), this.P(a, oMid + w / 2, zMid - h / 2), this.P(a, oMid + w / 2, zMid + h / 2), this.P(a, oMid - w / 2, zMid + h / 2)];
    const first = this.out.length;
    const wc = wordColours(hex, accent);
    this.face(pts, n, wc.hex, lit);
    const ref = this.P(a, oMid, zMid), r = q.rect;
    for (const t of this.out.slice(first)) {
      t.layer = layer + q.page; t.accentHex = wc.accentHex;
      t.uv = t.p.map(p => [r[0] + (r[2] - r[0]) * (((p[0] - ref[0]) * right[0] + (p[1] - ref[1]) * right[1]) / w + 0.5), r[1] + (r[3] - r[1]) * ((p[2] - zMid) / h + 0.5)] as [number, number]);
    }
  }
  /** The word centred on [a0, a1] at height zMid, letters at most `maxH` m tall, from the logo layer's lettering cell
   *  (retailLogos.ts glyphLayout); the shortest form that fits at legible size (fitWord), else nothing: a plain board. Returns the lettering's extent along the wall (null: none drawn). */
  word(text: string, a0: number, a1: number, zMid: number, o: number, maxH: number, hex: string, board: string, lit: boolean, layer: number | undefined, face?: { face: TypeFace; layer: number }, keepFullMultiWord: boolean | 'oneWordToo' = false): [number, number] | null {
    if (this.far || (layer === undefined && !face)) return null;
    const fit = fitWord(text, a1 - a0, maxH, face?.face, keepFullMultiWord ? { keepFullMultiWord } : undefined);
    if (!fit) return null;
    const { quads, width } = face ? typeLayout(face.face, fit.text) : glyphLayout(fit.text), h = fit.heightM, w0 = (a0 + a1) / 2 - (width * h) / 2;
    if (face) layer = face.layer;
    for (const [i, q] of quads.entries()) {
      const first = this.out.length;
      // An accent mark (retailLogos.ts glyphLayout `z`) stands over its capital, 3 mm proud of the letter quads it overlaps.
      const { z, page = 0 } = q as { z?: readonly [number, number]; page?: number }, at = layer! + page;
      if (z) this.textured(w0 + q.a0 * h, w0 + q.a1 * h, o + 0.003, zMid - h / 2 + z[0] * h, zMid - h / 2 + z[1] * h, at, q.rect);
      else this.textured(w0 + q.a0 * h, w0 + q.a1 * h, o, zMid - h / 2, zMid + h / 2, at, q.rect);
      const wc = wordColours(this.hues?.[i % this.hues.length] ?? hex, board);
      for (const t of this.out.slice(first)) { t.hex = wc.hex; t.accentHex = wc.accentHex; if (!lit) delete t.lit; }
    }
    return [w0, w0 + width * h];
  }
  /** Small print (a window poster's words, retailChainFront.ts vinylWordsOn): the bold sans fitted to [a0, a1] at most
   *  `maxH` tall, under the fascia minimum (MIN_LETTER_H), down to `minH`; nothing when it would be smaller. */
  smallWord(text: string, a0: number, a1: number, zMid: number, o: number, maxH: number, minH: number, hex: string, ground: string, layer: number | undefined): void {
    if (this.far || layer === undefined) return;
    const { quads, width } = glyphLayout(text.trim());
    if (!quads.length || !(width > 0)) return;
    const h = Math.min(maxH, (a1 - a0) / width);
    if (h < minH) return;
    const w0 = (a0 + a1) / 2 - (width * h) / 2, wc = wordColours(hex, ground);
    for (const q of quads) {
      const first = this.out.length, z = (q as { z?: readonly [number, number] }).z;
      if (z) this.textured(w0 + q.a0 * h, w0 + q.a1 * h, o + 0.003, zMid - h / 2 + z[0] * h, zMid - h / 2 + z[1] * h, layer + q.page, q.rect);
      else this.textured(w0 + q.a0 * h, w0 + q.a1 * h, o, zMid - h / 2, zMid + h / 2, layer + q.page, q.rect);
      for (const t of this.out.slice(first)) { t.hex = wc.hex; t.accentHex = wc.accentHex; delete t.lit; }
    }
  }
}

/**
 * Round 3c (lane retail-look-20261114): fascia letters are one textured quad each from a bold sans in the logo layer
 * (retailLogos.ts GLYPH_*), replacing the 5 x 7 block letters whose strips broke into dot matrices at ride distance.
 * A letter quad's height: the caps are 0.725 of it and a stem 0.142 of it. At the smallest, 0.35 m, a stem is 5 cm,
 * 2.6 css px at the first-person lens (72 deg, 900 px) from 12 m. A name that cannot reach it is not lettered at all.
 */
export const MIN_LETTER_H = 0.35;
/**
 * Lane fb-shop-extent-20261213 (notes f0863d66 Lunchroom Wilhelmina, 5e3c2e7f Checkpoint Charlie): a multi-word
 * business name may scale down to 0.24 m (still ~18 cm caps, realistic on a 4-5 m Dutch shopfront) before dropping
 * trailing words, avoiding aggressive truncation like "LUNCHROOM" instead of "LUNCHROOM WILHELMINA".
 */
export const MIN_MULTIWORD_LETTER_H = 0.24;
/** The tallest letter quad: caps 0.36 m on the 0.6 m board. */
export const MAX_LETTER_H = 0.5;
/** The same for loose letters on a building's own beam (signBaySigns), whose slot is measured. */
const BEAM_LETTER_H = 0.8;
/** A stem's width as a share of the letter quad's height (Helvetica Neue Bold at the atlas's size). */
export const LETTER_STEM = 0.142;
/** CSS px of a `m`-metre stroke at the first-person lens from `distM` (the acceptance pose: 72 deg, 900 px, 12 m). */
export const strokePx = (m: number, distM = 12, vfovDeg = 72, heightPx = 900) => m * (heightPx / 2 / Math.tan(vfovDeg * Math.PI / 360)) / distM;

/**
 * The lettering a fascia `availM` wide draws: the whole text if it fits at a letter height of at least MIN_LETTER_H
 * (or MIN_MULTIWORD_LETTER_H for a multi-word full name before truncating words), else the longest leading run of whole
 * words that fits at MIN_LETTER_H, else null (a plain board: broken letters read worse than none).
 */
/** The smallest letter quad a face draws (its caps as tall as the bold sans's at `baseH`). */
export const minLetterH = (face?: TypeFace, baseH = MIN_LETTER_H) => (face ? baseH * 0.725 / capShare(face) : baseH);
export function fitWord(text: string, availM: number, maxH: number, face?: TypeFace, opts?: { keepFullMultiWord?: boolean | 'oneWordToo' }): { text: string; heightM: number; widthM: number } | null {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  // Lane retail-real: a face's quad is its whole row (ascender to descender), so its minimum keeps the same cap height
  // as the bold sans at MIN_LETTER_H (caps 0.725 of that quad).
  const minH = minLetterH(face);
  if (opts?.keepFullMultiWord && (words.length > 1 || opts.keepFullMultiWord === 'oneWordToo')) {
    // Allow full multi-word names (e.g. "LUNCHROOM WILHELMINA", "CHECKPOINT CHARLIE") down to MIN_MULTIWORD_LETTER_H
    // on narrow 4-5 m Dutch shopfronts before dropping trailing words.
    const full = words.join(' '), fullLayout = face ? typeLayout(face, full) : glyphLayout(full);
    if (fullLayout.quads.length && fullLayout.width > 0) {
      const h = Math.min(maxH, availM / fullLayout.width);
      if (h >= minLetterH(face, MIN_MULTIWORD_LETTER_H) - 1e-9) return { text: full, heightM: h, widthM: fullLayout.width * h };
    }
  }
  const cuts = signCutsOn();
  for (let k = words.length; k >= 1; k--) {
    // A shortened name never ends on a joining word (BOEKHANDEL VAN; boardNames.ts): drop it with the cut (`?signCuts=0` off).
    if (cuts && k < words.length && DANGLING.test(words[k - 1])) continue;
    const t = words.slice(0, k).join(' '), { quads, width } = face ? typeLayout(face, t) : glyphLayout(t);
    if (!quads.length || width <= 0) continue;
    // A first word of three letters ("TER" of TER MARSCH & CO) names nobody: a real sign place stays plain before it reads that.
    if (opts?.keepFullMultiWord === 'oneWordToo' && k < words.length && t.replace(/[^\p{L}\p{N}]/gu, '').length <= 3) break;
    const heightM = Math.min(maxH, availM / width);
    if (heightM >= minH - 1e-9) return { text: t, heightM, widthM: width * heightM };
  }
  // On a front too narrow for THE DUCHESS, the name goes on without its article.
  return words.length > 1 && /^(THE|DE|HET|'T)$/i.test(words[0]) ? fitWord(words.slice(1).join(' '), availM, maxH, face, opts) : null;
}

const PRODUCT = ['#d8452f', '#f2b92e', '#3f8f4a', '#2f6fb0', '#e8e2d2', '#c0392b', '#7cb342', '#ee7f2c'];
const SPINES = ['#7a1f2b', '#1c3a5e', '#d6c7a1', '#2a6f6f', '#c9a227', '#3a3a3a', '#8a3b12', '#e8e2d2', '#4b2c5e', '#b8442c'];

/** Window content over [a0, a1] x [z0, z1], `o` out from the wall. `seed` keeps rows varied but stable. */
function content(b: Builder, look: TemplateLook, a0: number, a1: number, z0: number, z1: number, seed: string): void {
  const o = FRONT.contentOutM, w = a1 - a0, h = z1 - z0, lit = look.lit;
  const r = (k: string) => hash01(`${seed}:${k}`);
  switch (look.content) {
    case 'shelves': case 'deli': case 'bread': case 'magazines': case 'books': case 'souvenirs': case 'ducks': case 'cheese': {
      // A lit interior: a pale back wall, then rows of goods. Supermarkets and chemists read as bright shelving.
      const back = look.content === 'bread' ? '#f3dcb0' : look.content === 'cheese' ? '#f6e7b8' : look.content === 'books' ? '#e9dfc8' : '#f1efe8';
      b.panel(a0, a1, o, z0, z1, back, lit);
      const rows = look.content === 'ducks' ? 7 : look.content === 'books' || look.content === 'magazines' ? 5 : 4;
      const step = w > 0 ? (look.content === 'books' ? 0.12 : look.content === 'ducks' ? 0.2 : look.content === 'magazines' ? 0.32 : 0.42) : 1;
      // Round 3: goods only under the glass's reflection (the upper FRONT.reflectShare covers the rest), each row on a
      // shelf edge, items of uneven width so a supermarket's window is not a sheet of equal tiles.
      const under = z1 - h * FRONT.reflectShare;
      for (let row = 0; row < rows; row++) {
        const zr0 = z0 + h * (row + 0.18) / rows, zr1 = Math.min(under, z0 + h * (row + 0.8) / rows);
        if (zr1 - zr0 < 0.05) continue;
        if (look.content === 'shelves') b.panel(a0, a1, o + 0.008, zr0 - 0.035, zr0, '#d9d4c8', lit);
        for (let a = a0 + 0.05, k = 0, st = step; a < a1 - step * 0.6; a += st, k++) {
          st = step * (look.content === 'shelves' ? 0.6 + 0.8 * r(`sw${row}:${k}`) : 1);
          const hex = look.content === 'ducks' ? (r(`d${row}:${k}`) < 0.88 ? '#ffd21f' : '#ff8a1f')
            : look.content === 'cheese' ? (r(`c${row}:${k}`) < 0.7 ? '#f2c230' : '#e0a21c')
            : look.content === 'bread' ? (r(`b${row}:${k}`) < 0.5 ? '#c98a3a' : '#a8692c')
            : look.content === 'books' ? SPINES[Math.floor(r(`s${row}:${k}`) * SPINES.length)]
            : look.content === 'souvenirs' ? ['#1f4f9c', '#ffffff', '#e8572d', '#d9302f', '#f2b92e'][Math.floor(r(`v${row}:${k}`) * 5)]
            : look.content === 'deli' ? (row === 0 ? '#c9b79a' : PRODUCT[Math.floor(r(`p${row}:${k}`) * PRODUCT.length)])
            : PRODUCT[Math.floor(r(`p${row}:${k}`) * PRODUCT.length)];
          b.panel(a, Math.min(a1, a + st * (look.content === 'books' ? 0.85 : 0.82)), o + 0.01, zr0, look.content === 'books' ? zr1 - r(`h${row}:${k}`) * 0.06 : zr1, hex, lit);
        }
      }
      // Cheese wheels stand in stacks; a counter runs along the deli's foot.
      if (look.content === 'deli') b.box(a0 + 0.1, a1 - 0.1, o, o + 0.08, z0, z0 + h * 0.3, '#d9d4c7', lit);
      break;
    }
    case 'automatiek': {
      // FEBO's wall of small heated doors: a steel grid, every cell lit warm.
      b.panel(a0, a1, o, z0, z1, '#b7b9b8');
      const cols = Math.max(2, Math.floor(w / 0.45)), rows = 4, cw = w / cols, ch = h / rows;
      for (let c = 0; c < cols; c++) for (let row = 0; row < rows; row++) b.panel(a0 + c * cw + 0.04, a0 + (c + 1) * cw - 0.04, o + 0.01, z0 + row * ch + 0.04, z0 + (row + 1) * ch - 0.04, r(`f${c}:${row}`) < 0.85 ? '#ffd27a' : '#e8a23a', true);
      break;
    }
    case 'barGlow': {
      // A brown cafe: dark inside, a warm glint behind the glass here and there (lamps), never a lit fill.
      b.panel(a0, a1, o, z0, z1, '#1e130c');
      const panes = Math.max(2, Math.round(w / 0.42)), pw = w / panes;
      for (let k = 0; k < panes; k++) if (r(`g${k}`) < 0.45) { const c = a0 + pw * (k + 0.5) + (r(`gx${k}`) - 0.5) * pw * 0.3, zc = z0 + h * (0.45 + 0.25 * r(`gz${k}`)); b.panel(c - 0.06, c + 0.06, o + 0.008, zc - 0.04, zc + 0.04, '#c88a46', true); }
      // Round 3: no bars of its own; the pui's mullions and transom lights divide the glass (retailFrontTris).
      break;
    }
    case 'curtains': {
      // A pancake house: warm light, a checked half curtain.
      b.panel(a0, a1, o, z0, z1, '#d58a2e', true);
      b.panel(a0, a1, o + 0.008, z0, z0 + h * 0.5, '#e8e2d2', false);
      for (let a = a0, k = 0; a < a1; a += 0.12, k++) if (k % 2) b.panel(a, Math.min(a1, a + 0.12), o + 0.008, z0 + h * 0.25, z0 + h * 0.5, '#b8302a');
      const panes = Math.max(2, Math.round(w / 0.4));
      for (let k = 1; k < panes; k++) { const a = a0 + (w * k) / panes; b.panel(a - 0.025, a + 0.025, o + 0.01, z0 + h * 0.5, z1, '#2b1a12'); }
      b.panel(a0, a1, o + 0.01, z0 + h * 0.74, z0 + h * 0.74 + 0.05, '#2b1a12');
      break;
    }
    case 'menu': case 'bainMarie': case 'counter': {
      // A takeaway: menu boards across the top, a counter with lit trays (toko) or a grill (doner) below.
      b.panel(a0, a1, o, z0, z1, look.content === 'bainMarie' ? '#e9d9b4' : '#f1e6cf', lit);
      const mb = Math.max(1, Math.floor(w / 0.9)), mw = w / mb;
      for (let k = 0; k < mb; k++) {
        b.panel(a0 + k * mw + 0.05, a0 + (k + 1) * mw - 0.05, o + 0.01, z1 - h * 0.32, z1 - 0.05, look.content === 'menu' ? '#2a2a2a' : '#fff6d8', true);
        for (let line = 0; line < 4; line++) b.panel(a0 + k * mw + 0.12, a0 + k * mw + mw * (0.5 + 0.4 * r(`l${k}:${line}`)), o + 0.01, z1 - h * 0.3 + line * h * 0.065, z1 - h * 0.3 + line * h * 0.065 + 0.03, look.content === 'menu' ? '#f6e27a' : '#7a1f12', true);
      }
      b.box(a0 + 0.05, a1 - 0.05, o, o + 0.1, z0, z0 + h * 0.42, look.content === 'menu' ? '#b03024' : '#b9bcbd', false);
      if (look.content === 'bainMarie') for (let a = a0 + 0.12; a < a1 - 0.3; a += 0.32) b.panel(a, a + 0.26, o + 0.105, z0 + h * 0.34, z0 + h * 0.42, r(`t${a.toFixed(2)}`) < 0.5 ? '#d9822b' : '#b4482a', true);
      if (look.content === 'menu') b.box(a0 + w * 0.15, a0 + w * 0.15 + 0.22, o + 0.1, o + 0.32, z0 + h * 0.42, z0 + h * 0.85, '#8a4a22', true);
      break;
    }
    case 'meat': {
      b.panel(a0, a1, o, z0, z1, '#f4f4f2', lit);
      for (let a = a0 + 0.1; a < a1 - 0.2; a += 0.25) b.panel(a, a + 0.18, o + 0.01, z0 + h * 0.3, z0 + h * 0.42, r(`m${a.toFixed(2)}`) < 0.5 ? '#b3262b' : '#d9707a', lit);
      b.box(a0 + 0.05, a1 - 0.05, o, o + 0.1, z0, z0 + h * 0.3, '#e6e6e4', lit);
      break;
    }
    case 'produce': case 'bowls': {
      b.panel(a0, a1, o, z0, z1, look.content === 'bowls' ? '#f4f6ef' : '#5a5148', lit);
      // Lane shop-goods: a greengrocer's and a florist's window goods are props (shopProps), crates and plants.
      if (look.content === 'produce') break;
      for (let a = a0 + 0.1, k = 0; a < a1 - 0.3; a += 0.35, k++) {
        b.panel(a, a + 0.28, o + 0.01, z0 + h * 0.25, z0 + h * 0.45, look.content === 'bowls' ? '#3f8f4a' : PRODUCT[Math.floor(r(`g${k}`) * PRODUCT.length)], lit);
        if (look.content === 'bowls') b.panel(a + 0.04, a + 0.24, o + 0.01, z0 + h * 0.6, z0 + h * 0.85, '#6aa84f', lit);
      }
      break;
    }
    case 'papered': {
      // Lane r25-d: a vacant unit: the glass whitewashed or papered over (uneven pale sheets, a darker band where the
      // paper stops short of the head), a TE HUUR bill taped inside.
      b.panel(a0, a1, o, z0, z1, '#d9d5cb');
      const sheets = Math.max(1, Math.round(w / 0.7)), sw = w / sheets;
      for (let k = 0; k < sheets; k++) b.panel(a0 + k * sw + 0.02, a0 + (k + 1) * sw - 0.02, o + 0.006, z0 + 0.04, z1 - h * (0.06 + 0.1 * r(`p${k}`)), r(`ps${k}`) < 0.5 ? '#ebe8e0' : '#e2ded3');
      if (w >= 1) { const c = a0 + w * (0.3 + 0.4 * r('bill')); b.panel(c - 0.22, c + 0.22, o + 0.012, z0 + h * 0.45, z0 + h * 0.75, '#ffffff'); b.panel(c - 0.18, c + 0.18, o + 0.014, z0 + h * 0.62, z0 + h * 0.7, '#c8341f'); }
      break;
    }
    case 'frosted': {
      // A coffeeshop: frosted or painted glass, dark inside, the green-and-white licence sticker by the door.
      b.panel(a0, a1, o, z0, z1, '#9fae9a');
      b.panel(a0, a1, o + 0.008, z0 + h * 0.62, z1, '#24302a');
      b.panel(a1 - 0.35, a1 - 0.17, o + 0.008, z0 + h * 0.45, z0 + h * 0.57, '#1f8a3a', true);
      b.panel(a1 - 0.33, a1 - 0.19, o + 0.012, z0 + h * 0.48, z0 + h * 0.54, '#ffffff', true);
      break;
    }
    case 'neon': {
      b.panel(a0, a1, o, z0, z1, '#1b1426');
      for (let k = 0; k < 4; k++) { const z = z0 + h * (0.25 + 0.17 * k), x0 = a0 + w * 0.1 + r(`n${k}`) * w * 0.2; b.panel(x0, x0 + w * (0.3 + 0.3 * r(`nw${k}`)), o + 0.014, z, z + 0.045, ['#ff4fd8', '#3fe0ff', '#9dff4f', '#ffb13f'][k], true); }
      for (let a = a0 + 0.1, k = 0; a < a1 - 0.2; a += 0.22, k++) b.panel(a, a + 0.16, o + 0.008, z0 + 0.05, z0 + h * 0.2, PRODUCT[k % PRODUCT.length]);
      break;
    }
    case 'bikes': case 'salon': {
      // Lane shop-goods: the shop's back wall only; its bikes, chairs and stations are props (shopProps), not crosses.
      b.panel(a0, a1, o, z0, z1, look.content === 'salon' ? '#e9e4da' : '#8f8d86', lit);
      break;
    }
    case 'redGlow': {
      // Window rows: a glass door per 1.1 m, lit red or purple inside, curtains half drawn, a red tube round each.
      const doors = Math.max(1, Math.floor(w / 1.1)), dw = w / doors;
      for (let k = 0; k < doors; k++) {
        const d0 = a0 + k * dw + 0.08, d1 = a0 + (k + 1) * dw - 0.08, purple = r(`rl${k}`) < 0.3;
        b.panel(d0, d1, o, z0 - FRONT.riserM + 0.05, z1, purple ? '#8a2ad0' : '#d8102e', true);
        b.panel(d0, d0 + (d1 - d0) * (0.25 + 0.15 * r(`c${k}`)), o + 0.008, z0 - FRONT.riserM + 0.05, z1, '#5a0a1e');
        const t = 0.035, hex = look.tube ?? '#ff2a3a';
        b.panel(d0 - t, d1 + t, o + 0.008, z1, z1 + t, hex, true); b.panel(d0 - t, d0, o + 0.008, z0 - FRONT.riserM + 0.05, z1, hex, true); b.panel(d1, d1 + t, o + 0.008, z0 - FRONT.riserM + 0.05, z1, hex, true);
      }
      break;
    }
    case 'placards': {
      // A sigarenwinkel's cluttered window: cigarette-carton stacks low, lottery and tobacco placards as coloured cards
      // at every height, a blue-and-yellow lottery card or two (plain, no brand artwork).
      b.panel(a0, a1, o, z0, z1, '#3a332c');
      const CARDS = ['#d9302f', '#1a3a8f', '#ffd200', '#f4efe2', '#2f7d32', '#e8572d', '#7a1f6e', '#1d1d1b', '#c9a227'];
      for (let a = a0 + 0.04, k = 0; a < a1 - 0.08; a += 0.09, k++) b.panel(a, a + 0.07, o + 0.008, z0 + 0.02, z0 + 0.18 + 0.12 * r(`c${k}`), CARDS[Math.floor(r(`cc${k}`) * CARDS.length)], true);
      for (let k = 0; k < Math.max(4, Math.round(w * 3.5)); k++) {
        const cw = 0.16 + 0.22 * r(`w${k}`), ch = 0.12 + 0.22 * r(`h${k}`), ca = a0 + (w - cw) * r(`x${k}`), cz = z0 + 0.3 + (h - 0.3 - ch) * r(`z${k}`);
        b.panel(ca, ca + cw, o + 0.014 + 0.002 * (k % 5), cz, cz + ch, CARDS[Math.floor(r(`p${k}`) * CARDS.length)], true);
      }
      for (let k = 0; k < Math.max(1, Math.floor(w / 1.6)); k++) { const ca = a0 + 0.15 + k * 1.6; if (ca + 0.5 > a1) break; b.panel(ca, ca + 0.5, o + 0.013, z1 - 0.42, z1 - 0.08, '#1a3a8f', true); b.panel(ca + 0.05, ca + 0.45, o + 0.016, z1 - 0.3, z1 - 0.2, '#ffd200', true); }
      break;
    }
    case 'stickers': {
      b.panel(a0, a1, o, z0, z1, '#e9ece9', lit);
      for (let a = a0 + 0.1, k = 0; a < a1 - 0.3; a += 0.3, k++) b.panel(a, a + 0.24, o + 0.01, z1 - h * 0.45, z1 - h * 0.15, ['#ffdd00', '#1d1d1b', '#d9302f', '#2f6fb0'][k % 4], lit);
      for (let row = 0; row < 3; row++) for (let a = a0 + 0.15; a < a1 - 0.2; a += 0.22) b.panel(a, a + 0.14, o + 0.01, z0 + h * (0.1 + row * 0.12), z0 + h * (0.17 + row * 0.12), '#3a3a3a');
      break;
    }
    case 'jars': {
      // A notenbar: rows of glass bins, each a warm nut or fruit colour, on pale shelving.
      b.panel(a0, a1, o, z0, z1, '#f4efe2', lit);
      const NUTS = ['#b07a3c', '#d9a35a', '#7a4a22', '#e8c27a', '#9c2f2f', '#5f7d2a', '#c46a2a'];
      for (let row = 0; row < 3; row++) for (let a = a0 + 0.08, k = 0; a < a1 - 0.25; a += 0.28, k++) b.panel(a, a + 0.22, o + 0.01, z0 + h * (0.12 + row * 0.3), z0 + h * (0.34 + row * 0.3), NUTS[Math.floor(r(`j${row}:${k}`) * NUTS.length)], lit);
      break;
    }
    case 'waffles': {
      b.panel(a0, a1, o, z0, z1, '#ffe3ef', true);
      for (let row = 0; row < 3; row++) for (let a = a0 + 0.1; a < a1 - 0.15; a += 0.16) b.panel(a, a + 0.11, o + 0.01, z0 + h * (0.2 + row * 0.22), z0 + h * (0.34 + row * 0.22), row === 2 ? '#7a3b1a' : r(`w${row}${a.toFixed(2)}`) < 0.5 ? '#c98a3a' : '#e85a8c', true);
      break;
    }
  }
}

/** Where the two stands before a shop go, 0.6 m wide: near its ends, and beside a door rather than before it. */
export function standsClearOf(a0: number, a1: number, door?: { a0: number; a1: number } | null): number[] {
  const W = 0.6, gap = 0.15, blocks = (a: number): boolean => !!door && a < door.a1 + gap && a + W > door.a0 - gap;
  const at = [a0 + 0.4, a1 - 1.0].map((a, k) => door && blocks(a) ? (k ? door.a0 - gap - W : door.a1 + gap) : a).filter(a => a >= a0 && a + W <= a1 && !blocks(a));
  return at.length === 2 && at[1] - at[0] < W ? at.slice(0, 1) : at;
}
/** What stands on the pavement in front of the shop. */
function pavement(b: Builder, look: TemplateLook, a0: number, a1: number, base: number, seed: string, door?: { a0: number; a1: number } | null): void {
  if (!look.pavement) return;
  const stands = standsClearOf(a0, a1, door);
  if (look.pavement === 'crates') {
    for (let a = a0 + 0.3, k = 0; a < a1 - 0.6; a += 0.62, k++) {
      // Round 3c (cost): front and top of each crate and of the produce in it.
      b.slab(a, a + 0.52, 0.15, 0.75, base, base + 0.62, '#7a5a3a', 'top');
      b.slab(a + 0.02, a + 0.5, 0.17, 0.73, base + 0.62, base + 0.7, PRODUCT[Math.floor(hash01(`${seed}:cr${k}`) * PRODUCT.length)], 'top');
    }
  } else if (look.pavement === 'racks' && retailBrandOn()) {
    // Round 7 (David: "weird blue slabs"): a postcard stand: two slim dark uprights, a top bar and, on its face, rows
    // of small cards in many colours with the gaps between them open.
    const CARDS = ['#f4efe2', '#2f6fb0', '#e8572d', '#f2b92e', '#d9302f', '#3f8f4a', '#8fc6e8', '#f7a8c4', '#1d1d1b'];
    for (const a of stands) {
      for (const x of [a, a + 0.57]) b.fin(x, x + 0.03, 0.34, 0.38, base, base + 1.65, '#3a3a3a');
      b.box(a, a + 0.6, 0.34, 0.38, base + 1.62, base + 1.66, '#3a3a3a');
      for (let row = 0; row < 6; row++) for (let col = 0; col < 3; col++) {
        const x = a + 0.06 + col * 0.17, z = base + 0.45 + row * 0.19;
        b.panel(x, x + 0.14, 0.39, z, z + 0.16, CARDS[Math.floor(hash01(`${seed}:pc${a.toFixed(1)}:${row}:${col}`) * CARDS.length)]);
      }
    }
  } else if (look.pavement === 'promo') {
    // A chain's promotional stand (Kruidvat): a solid stand in the template's rack colour, 0.6 x 1.4 m, three shelves of
    // small boxed products in mixed colours and a header panel on top. Fronts and tops only.
    const BOXES = ['#f4efe2', '#2f6fb0', '#f2b92e', '#3f8f4a', '#f7a8c4', '#ffffff', '#8fc6e8'], red = look.rack ?? '#c8102e';
    for (const a of stands) {
      b.slab(a, a + 0.6, 0.3, 0.42, base, base + 1.2, red, 'top');
      for (let row = 0; row < 3; row++) {
        const z = base + 0.12 + row * 0.34;
        b.panel(a + 0.04, a + 0.56, 0.425, z, z + 0.3, '#8c0f1d');
        for (let col = 0; col < 3; col++) {
          const x = a + 0.07 + col * 0.16, h = 0.16 + 0.05 * hash01(`${seed}:pm${a.toFixed(1)}:${row}:${col}`);
          b.slab(x, x + 0.13, 0.425, 0.46, z + 0.02, z + 0.02 + h, BOXES[Math.floor(hash01(`${seed}:pb${a.toFixed(1)}:${row}:${col}`) * BOXES.length)], 'top');
        }
      }
      b.box(a - 0.02, a + 0.62, 0.3, 0.44, base + 1.2, base + 1.42, red);
      b.panel(a + 0.04, a + 0.58, 0.445, base + 1.24, base + 1.38, '#ffffff');
    }
  } else if (look.pavement === 'boards' && retailBrandOn()) {
    // Round 7: an A-board: a timber frame round a chalkboard with a few lines of chalk on it.
    for (const a of stands) {
      b.box(a, a + 0.6, 0.34, 0.4, base, base + 0.95, '#2a342e');
      b.panel(a + 0.05, a + 0.55, 0.405, base + 0.3, base + 0.9, '#2b2f2c');
      for (const [k, w] of [[0, 0.36], [1, 0.28], [2, 0.32], [3, 0.2]] as const) b.panel(a + 0.1, a + 0.1 + w, 0.41, base + 0.78 - k * 0.12, base + 0.805 - k * 0.12, '#e8e4da');
    }
  } else if (look.pavement === 'racks' || look.pavement === 'boards') {
    for (const a of stands) {
      b.box(a, a + 0.6, 0.3, 0.42, base, base + (look.pavement === 'racks' ? 1.6 : 0.9), look.pavement === 'racks' ? '#d9d4c7' : '#5a4632');
      b.panel(a + 0.04, a + 0.56, 0.425, base + 0.3, base + (look.pavement === 'racks' ? 1.5 : 0.85), look.pavement === 'racks' ? look.rack ?? '#2f6fb0' : '#c9a227');
    }
  } else if (look.pavement === 'flowers') {
    // A bloemist's display (round 6): a low timber table along the front with pots of greens and blooms on it, and a
    // row of zinc buckets of cut flowers on the pavement before it. Fronts and tops only.
    const BLOOMS = ['#e85a8c', '#f2c21b', '#f4efe2', '#c8262d', '#8a4fb0', '#f08a2a', '#f7a8c4'], LEAF = ['#3d6b35', '#4f7a3a', '#2f5a30'];
    const r = (k: string) => hash01(`${seed}:fl:${k}`);
    for (const [t0, t1] of [[a0 + 0.2, a0 + Math.min(2.4, (a1 - a0) * 0.45)], [a1 - Math.min(2.4, (a1 - a0) * 0.45), a1 - 0.2]] as const) {
      if (t1 - t0 < 0.6) continue;
      b.slab(t0, t1, 0.25, 0.85, base + 0.62, base + 0.68, '#6b4e33', 'top');
      b.panel(t0 + 0.04, t0 + 0.1, 0.8, base, base + 0.62, '#4a3624');
      b.panel(t1 - 0.1, t1 - 0.04, 0.8, base, base + 0.62, '#4a3624');
      // Each pot: its terracotta front, then one mass of leaf or bloom (front and top) over it.
      for (let a = t0 + 0.06, k = 0; a < t1 - 0.2; a += 0.26, k++) {
        const h = 0.16 + r(`h${t0}${k}`) * 0.22, bloom = r(`b${t0}${k}`) < 0.7;
        b.panel(a, a + 0.18, 0.62, base + 0.68, base + 0.8, '#a0522d');
        b.slab(a - 0.03, a + 0.21, 0.42, 0.6, base + 0.8, base + 0.8 + h, bloom ? BLOOMS[Math.floor(r(`c${t0}${k}`) * BLOOMS.length)] : LEAF[k % LEAF.length], 'top');
      }
      // Buckets on the pavement: the zinc front, the bunch over it.
      for (let a = t0 + 0.1, k = 0; a < t1 - 0.25; a += 0.32, k++) {
        b.panel(a, a + 0.24, 1.05, base, base + 0.32, '#8d9396');
        b.slab(a - 0.03, a + 0.27, 0.92, 1.07, base + 0.32, base + 0.55 + r(`s${t0}${k}`) * 0.15, BLOOMS[Math.floor(r(`d${t0}${k}`) * BLOOMS.length)], 'top');
      }
    }
  } else if (look.pavement === 'bikes') {
    // A row of bikes parked nose-in to the wall (side-on to the street): wheel discs as thin boxes, a top tube.
    for (let a = a0 + 0.3, k = 0; a < a1 - 0.3; a += 0.55, k++) {
      const hex = ['#1c1c1c', '#2a3a48', '#7a1f2b', '#2f5d3a'][k % 4];
      // Round 3c (cost): the wheels as their two discs (faces along the street), the top tube as its top.
      const P = b.P.bind(b), N = b.N.bind(b);
      b.face([P(a, 0.25, base + 0.6), P(a + 0.05, 0.25, base + 0.6), P(a + 0.05, 0.9, base + 0.6), P(a, 0.9, base + 0.6)], [0, 0, 1], hex);
      for (const o of [0.35, 0.8]) for (const [x, n] of [[a - 0.01, -1], [a + 0.06, 1]] as const) b.face([P(x, o - 0.3, base), P(x, o + 0.3, base), P(x, o + 0.3, base + 0.62), P(x, o - 0.3, base + 0.62)], N(n, 0, 0), '#2a2a2a');
    }
  }
}

export type RetailFrontInput = {
  /** businessRooms.ts: the first / last room opens onto the same business's shop windows beside the front (no end wall). */
  roomOpen?: [boolean, boolean];
  /** Lane shop-interiors (`?modelFronts=1`, modelFronts.ts): the board alone (fascia, cap, bead and name), over a bespoke model. */
  signOnly?: boolean;
  /** With signOnly: the board this far out from the wall line (m), in front of the model's own face. */
  outM?: number;
  /** With signOnly: a name plate only as long as its name, on a house wall that keeps its own windows (hotelFront.ts). */
  plate?: boolean;
  template: RetailTemplate; word?: string; seed: string;
  /** Lane shop-tenant-data (`?shopStale=1`): a successor's own word, lettered on a fixed-word look too (retailTemplates.ts boardWord). */
  ownWord?: boolean;
  /** A chamfer between a named shop's two faces (cornerMeet.ts cornerBoardOf): the shop's board without letters, not an unnamed shop's. */
  plainBoard?: boolean;
  /** Lane shop-host-fit (`?shopHost=1`): a ground-floor record synthesised from the host's run (groundFloor/synth.ts),
   *  not read on a photo: the tenant's own measured paint, board and frame, else its template's look, colour the pui. */
  hostLook?: boolean;
  /** Lane r25-d (shopSpan.ts spanOnRun): one member of a business over several buildings. `word` the stretch of this
   *  front the board's lettering (or logo) is centred on, null when another member letters it; a join end has no post. */
  span?: { word: [number, number] | null; joinStart?: boolean; joinEnd?: boolean };
  /** Lane bay-tenants (retailBays/mesh.ts quietFront): a multi-bay business's window bay: no street door of its own. */
  windowOnly?: boolean;
  /** Lane bay-tenants: the model bay this piece fills; a store over several bays keeps one room theme and shows a
   *  different display in each (shopRoom3d props variant), not the same counter and shelves six times (HEMA Kinkerstraat). */
  bayAt?: number;
  /** Whose window an unlettered bay is (retailBays/mesh.ts quietFront): never drawn, it only gives the bay its shop's own goods, props and room. */
  shopWord?: string;
  /** Lane r25-h (spanDoors.ts, `?spanDoors=0` off): a span member's own street door, the bay [a0, a1] along the wall
   *  between its posts: the fascia and glass stop for it and the house's door stands set back in it (houseDoorOpening),
   *  its leaf `hex`; over the door's transom the wall (`wallHex`) shows. Absent: the front as before. */
  spanDoor?: { a0: number; a1: number; hex: string; wallHex?: string };
  /** homeDoors.ts (`?homeDoors=0` off): the street doors of the homes over the shop, along the wall. They stand under the
   *  shop's own board, which runs on over them; the glass stops either side. */
  homeDoors?: readonly HomeBay[];
  /** Lane r24-d (farFronts.ts): the coarse tier's far form, without letters, props, mullions and glazing bars. */
  far?: boolean;
  /** A traced door (row-front ground box) over [a0, a1] metres along the wall: drawn set back `depthM` into a hole the
   *  mesher cuts (retailFrontCut). Absent: one flush door at an end of the front. */
  door?: { a0: number; a1: number; depthM: number };
  /** The chain's logo: the logo layer and its rect there (retailLogos.ts). */
  logo?: { layer: number; rect: readonly [number, number, number, number]; aspect: number };
  /** Round 3c: the logo layer, whose lettering cell letters the name; absent: no lettering (a plain board). */
  letters?: number;
  /** Round 3c: the building's shop cell and its glass's uv rect: each pane's interior is one quad of it. Absent: the
   *  flat-colour goods. */
  interior?: { layer: number; rect: readonly [number, number, number, number] };
  /** Round 4: the pui paint measured on a street panorama (measure-pui.ts), in the look's palette; it paints the frame
   *  (bead, posts, mullions, transom) in place of the template's, and (round 5b) on a front with no chain logo also the
   *  fascia board and cap, the letters in a contrasting dark or white: the photos' independent shops (Keurslagerij Pouw)
   *  paint board and frame one colour. Absent: the template's frame and board. */
  paint?: string;
  /** Lane retail-r3-20261129 (`?shopBoard=0` off): the pand's own board measured on its panorama (measure-board.ts,
   *  retailShopBoard.ts) and its letters: over the template's board (and a measured pui paint's) on a front with no logo. */
  board?: { fascia: string; letters: string; /** A colour a letter, in turn. */ hues?: readonly string[] };
  /** Lane ground-floor: a held or unaccepted template drawn only for its ground-floor record: a neutral fill (dark frame
   *  and board, glass, the type's goods; no template board colours, awning or blade). */
  neutral?: boolean;
  /** Live retail in a raised bay (retailBays/mesh.ts RAISED_BAY_SILL_M): the bay's floor, metres over `base` (the
   *  pavement). The front keeps the whole ground storey's proportions (board, transom, door head from `base + groundM`)
   *  but stands on that sill: posts, a short stall riser, glass and the room from the sill up, no street door (the
   *  model's doors are the shop's), pavement props at `base`. Absent: as before. */
  sillM?: number;
  /** Live retail in a bay that starts at the shop's window sill: how far the pavement lies under `base` (m). The front stands on
   *  the sill, its pots, crates and racks on the pavement (note 7246f9af, Oudezijds Voorburgwal: pots hanging at the window). */
  paveDropM?: number;
  /** Live retail in an opening taller than any front (over 4.6 m; Cartier, P.C. Hooftstraat 132: 5.4 m): the lights over the
   *  transom run up to its lintel, with rails. Else the empty model showed over the board. */
  tall?: boolean;
  /** Live retail in an open bay: a strip in the frame's colour behind the lintel, seen only where the model's opening stands
   *  higher over the street than its record says (Gallery 3, Bilderdijkstraat: a 0.3 m black slit over the board). */
  bayHead?: boolean;
  /** Live retail: how the photo divides this bay's glass (retailBays/types.ts BayGlass). Absent: as before. */
  glass?: BayGlass;
  /** Live retail beside a sign bay (retailBays/signBay.ts): the sign stands in the building's own slot (heights over this
   *  front's base), so the front draws no fascia board, awning or blade and its glass runs up to a plain head. */
  signBay?: SignBayIn;
  /** Another bay or wall of the same shop carries its name: this one is its window, not a nameless shop. */
  quietSign?: boolean;
  /** Lane 2d-h (specRooms.ts): a storefront spec's own glass colour, for the open pane and the room behind it
   *  (shopCellFillTris). Absent: as before. */
  glassTint?: string;
  /** Live retail bays (retailBays/mesh.ts BAY_MIN_SPAN_M): the narrowest front that draws (m; absent 1.2). A bay is the
   *  model's void, so a narrow one is filled rather than left bare. */
  minSpanM?: number;
  /** Round 6: a bike shop's class (retailBikes.ts bikeShopClass, staged per pand): side-on bikes parked against the
   *  front (used: a muted irregular row; premium: a neat clean row; rental: the fleet's identical bikes) and two to
   *  four side-on behind the glass. Absent: the template's racks and pavement discs. */
  bike?: { cls: BikeClass; fleetHex?: string };
  /** Lane shop-bikes-perp: the pavement in front of the wall (wall to kerb, metres) where the mesher knows it
   *  (threeBuildingMesh.ts: wall to street centreline less GENERIC_STOOP.carriageHalfM). Pavement props that need more
   *  room give way (perpendicular bikes need 2.5 m; side-on bikes 1 m); unknown counts as wide. */
  pavementM?: number;
  /** Lane retail-pass round 2 (`?shopInteriors=1`): the window bays (indices into retailWindowBays) whose wall the mesher
   *  cut, so they draw a room behind the glass (shopProps/interiors.ts) in place of the pane and the props' relief. */
  rooms?: readonly number[];
  /** Lane shop-interiors-20261211, the near-room tier (`?shop3dInteriors`): where a 3D room bay is drawn. 'walls' (the
   *  walls chunk): the goods pane on a dark backing over the cut, tagged 'pane'; 'rooms' (the rider's rooms chunk): only
   *  the room, tagged 'room', and nothing else of the front. Absent: the room in place (tests, the gallery). */
  roomTier?: 'walls' | 'rooms';
  /** Lane shop-glass-20261212 (`?roomClip`, shopCellRooms.ts roomDepthIn): how deep a room over [r0, r1] along the wall may
   *  reach and stay inside the footprint. Absent: ROOM.depthM. */
  roomDepthM?: (r0: number, r1: number) => number;
  /** Lane shop-interiors-20261211 (`?shop3dInteriors`, HEMA Jan Pieter Heijestraat, note 816c73b2): a ground-floor front
   *  (groundFloorFrontTris) whose storey the mesher cut whole draws a 3D room behind each shop opening's glass, tiered by
   *  roomTier like the bays above. */
  gfRooms?: boolean;
  /** Round 7: the awning measured on a street panorama (measure-awning.ts, staged per pand), over the window in this
   *  colour, in place of the template's (the black awnings of Unique Eyefashion, Gall & Gall). Absent: the template's. */
  awning?: string;
  /** A photo of this shop shows lettered awnings, one per window (shopPhotoFronts.ts): drawn in place of `awning`. */
  photoAwning?: PhotoAwning;
  /** Lane retail-real: the first window-goods layer (retailPages.ts GOODS_BASE from the logo layer); with it a template
   *  with `goods` shows its goods cell in every pane tile. Absent: round n's interior. */
  goods?: number;
  /** Storefronts 2.0: the first ShopRoomAtlas layer (retailPages.ts shopRoomBase); with it every window bay renders
   *  as a 2-triangle tangent-space parallax interior + Schlick Fresnel glass quad. */
  shopRoom?: number;
  /** Lane retail-r2-20261129: the second goods block's layer (retailPages.ts goods2Base); a template whose goods kind is
   *  on it (retailGoods.ts GOODS_KINDS_2) shows it only with this. */
  goods2?: number;
  /** Lane shop-variety (default on; `?shopVariety=0` off): the first pane-filler layer (retailPages.ts VARIETY_BASE); with it and
   *  `goods` the signature goods show in the window they belong in and the other panes take the kind's pane set
   *  (shopVariety.ts). Absent: the goods cell in every pane tile. */
  variety?: number;
  /** Lane retail-real: the first lettering-face layer (retailPages.ts TYPE_BASE); with it a template with `face` letters
   *  its word in that face. Absent: the bold sans. */
  faces?: number;
  /** Lane retail-real: a chain's board and letter colours and its name (lettered when it has no logo). */
  chain?: { fascia: string; letters: string; word: string; goods?: GoodsKind; /** An unlettered window's chain front (retailChainFront.ts blankChain). */ style?: string; /** The word such a window's room is chosen by. */ shop?: string };
  /** Round 7 (`?retailBrand=1`): the chain's key in BRAND_STYLES (retailBrandStyles.ts), and the building's wall colour
   *  that shows behind letters on the wall. */
  brand?: string;
  wallHex?: string;
  /** The front fills an opening of a custom model: with no name, its band takes the shopfront's own frame colour. The
   *  pand's `wallHex` is not the model's wall there (a brown strip in Kinkerstraat's blue stone). */
  bandInFrame?: true;
  /** Lane retail-real: the host front's ground-floor cells across [s0, s1] where a read or register traced them
   *  (specRecipe.groundBoxes); a red-light front puts one door in each. Absent: doors at the measured 1.15 m pitch. */
  bays?: number;
  /** Lane retail-real: lane R's audited window front (doors, tube, curtains, frame) for this pand; it outranks `bays`. */
  redLight?: RedLightFront;
  /** A chain's frame colour (retailChains.ts): the posts, mullions, transom and riser in place of the template's
   *  surround; the board keeps its own. */
  frameHex?: string;
  /** Lane retail-fit round 5: a register-named historic pui (retailFit/historicPui.ts): the template draws nothing; the
   *  host's measured kit pui stands in its place, or only its name on the pand's own front (historicPuiFront.ts).
   *  Absent: unchanged. */
  host?: HistoricPuiHost;
};

/** Where the door's head stands: under the fascia, at most FRONT.doorHeadM. */
/** The pavement's top before a front that stands on `base`. */
const paveTop = (input: Pick<RetailFrontInput, 'paveDropM'>, base: number): number => base - (input.paveDropM ?? 0) + propPavementLift();
/** The glass bays of a front over [s0, s1] (either side of its door, inside the end posts), as retailFrontTris lays
 *  them out; a red-light row has one. Lane retail-pass round 2: the mesher cuts the wall behind these for rooms. */
export function retailWindowBays(input: Pick<RetailFrontInput, 'template' | 'door' | 'seed' | 'spanDoor' | 'homeDoors' | 'sillM' | 'chain' | 'neutral'>, s0: number, s1: number): Array<[number, number]> {
  const door = retailDoor(input, s0, s1);
  if (TEMPLATE_LOOKS[input.template].content === 'redGlow') return [[s0 + 0.1, s1 - 0.1]];
  // Lane r25-h: a span member's street door splits the front in two pieces, each between its posts (an end post or the
  // door bay's); the shop door stands in one of them.
  return (input.homeDoors?.length ? piecesBeside(s0, s1, input.homeDoors) : frontPieces(s0, s1, input.spanDoor && [input.spanDoor.a0, input.spanDoor.a1])).flatMap(([p0, p1]): Array<[number, number]> =>
    door && door.a0 >= p0 && door.a1 <= p1 ? [[p0 + FRONT.postM, door.a0 - FRONT.mullionM], [door.a1 + FRONT.mullionM, p1 - FRONT.postM]] : [[p0 + FRONT.postM, p1 - FRONT.postM]]);
}

/** How far a chain's automatic doors stand behind its glass (m). */
const SLIDING_DOOR_M = 0.14;
/** The narrowest shop door, and the narrowest opening two sliding leaves fit (m). */
const DOOR_MIN_M = 0.9, SLIDING_MIN_M = 1.2, WIDE_FRONT_M = 8;
/** The front read off a chain's own shops, when this is one. */
const chainStyleOf = (input: Pick<RetailFrontInput, 'template' | 'chain' | 'neutral'>): ChainFrontStyle | undefined => input.neutral ? undefined : chainFrontStyle(chainFrontKey({ template: input.template, ...(input.chain ? { chain: input.chain } : {}) }));
/** The panes' foot and head on a front, as the mesher cuts the wall behind them: a chain's glass runs nearly to the
 *  pavement, and up to its board where it has no transom bar. */
export function retailGlassSpan(input: Pick<RetailFrontInput, 'template' | 'chain' | 'neutral' | 'sillM'>, base: number, groundM: number): { z0: number; z1: number } {
  const own = input.sillM ? undefined : chainStyleOf(input), head = doorHead(base, groundM);
  return { z0: base + (own ? Math.min(FRONT.riserM, Math.max(0.04, own.glazing.riserM)) : FRONT.riserM), z1: own && !own.glazing.transom ? Math.max(head, retailPuiTop(base, groundM)) : head };
}
export function doorHead(base: number, groundM: number): number {
  const top = base + Math.min(Math.max(2.8, groundM), 4.6) - FRONT.fasciaGapM;
  return Math.min(base + FRONT.doorHeadM, top - FRONT.fasciaM - 0.15);
}

/**
 * The front's door over [s0, s1] (round 3): the traced one, else one at the end the seed picks, inside the end post.
 * Every door is set back in a recess (round 3: Amsterdam shop doors stand in a portiek; a flush door on the glass line
 * was the round-2 default and read as a painted panel). Window rows (red-light) have none. The mesher cuts the wall
 * over the returned span (threeBuildingMesh retailFrontOn), so the recess is open.
 */
export function retailDoor(input: Pick<RetailFrontInput, 'template' | 'door' | 'seed' | 'spanDoor' | 'homeDoors' | 'sillM' | 'windowOnly' | 'chain' | 'neutral'>, s0: number, s1: number): { a0: number; a1: number; depthM: number } | null {
  const look = TEMPLATE_LOOKS[input.template];
  if (input.windowOnly) return null;
  // A raised bay's front has no street door: it stands on its sill, the model's own doors serve the shop.
  if (look.content === 'redGlow' || s1 - s0 < 1.2 || input.sillM) return null;
  // homeDoors.ts: the shop's own door stands in the longest piece of glass beside the homes' doors.
  if (input.homeDoors?.length) {
    const clear = (d: { a0: number; a1: number }) => input.homeDoors!.every(h => d.a1 <= h.a0 - FRONT.postM + 1e-6 || d.a0 >= h.a1 + FRONT.postM - 1e-6);
    const [p0, p1] = piecesBeside(s0, s1, input.homeDoors).sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0] ?? [s0, s0];
    const traced = input.door && clear(input.door) ? input.door : undefined;
    const d = retailDoor({ template: input.template, seed: input.seed, chain: input.chain, neutral: input.neutral, ...(traced ? { door: traced } : {}) }, traced ? s0 : p0, traced ? s1 : p1);
    if (!d || !clear(d)) return null;
    // At the end of that piece away from the homes' door (8 of 12 read fronts), unless a photo traced it.
    const left = input.homeDoors.some(h => Math.abs(h.a1 - p0) < 1e-6), right = input.homeDoors.some(h => Math.abs(h.a0 - p1) < 1e-6);
    if (traced || left === right) return d;
    const w = d.a1 - d.a0, a0 = left ? p1 - FRONT.postM - w : p0 + FRONT.postM;
    return { ...d, a0, a1: a0 + w };
  }
  // Lane r25-h: with a span member's street door the shop door goes in the longer piece beside it (a traced door only
  // when it lies clear of the bay).
  if (input.spanDoor) {
    const { a0: b0, a1: b1 } = input.spanDoor, [p0, p1] = frontPieces(s0, s1, [b0, b1]).sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0];
    const traced = input.door && (input.door.a1 <= b0 - FRONT.postM || input.door.a0 >= b1 + FRONT.postM) ? input.door : undefined;
    const d = retailDoor({ template: input.template, seed: input.seed, chain: input.chain, neutral: input.neutral, ...(traced ? { door: traced } : {}) }, p0, p1);
    return d && (d.a1 <= b0 - FRONT.postM + 1e-6 || d.a0 >= b1 + FRONT.postM - 1e-6) ? d : null;
  }
  const own = chainStyleOf(input), lo = s0 + FRONT.postM, hi = s1 - FRONT.postM;
  if (input.door) {
    // Wide enough to walk in by, about the place the photo gave. One that misses this front leaves the door to the rules below.
    const mid = Math.max(lo, Math.min(hi, (input.door.a0 + input.door.a1) / 2)), want = Math.max(input.door.a1 - input.door.a0, DOOR_MIN_M) / 2;
    const over = Math.min(input.door.a1, hi) - Math.max(input.door.a0, lo);
    let a0 = Math.max(lo, mid - want), a1 = Math.min(hi, mid + want);
    if (a1 - a0 < DOOR_MIN_M) { a0 = Math.max(lo, Math.min(a0, hi - DOOR_MIN_M)); a1 = Math.min(hi, Math.max(a1, a0 + DOOR_MIN_M)); }
    if (over > 0.3) return { a0, a1, depthM: input.door.depthM > 0 ? input.door.depthM : own?.door.kind === 'sliding' && a1 - a0 >= SLIDING_MIN_M ? SLIDING_DOOR_M : FRONT.recessM };
  }
  if (own) {
    // The chain's own door (retailChainFront.ts): sliding glass leaves stand on the glass line, not in a porch. Which end it
    // is at differs from shop to shop, so the seed picks; a door in the middle needs a window's width on either side.
    // On a wide front automatic doors stand in the middle, under the name (Damrak 89), where a rider sees them.
    const { kind, side } = own.door, dw = Math.min(own.door.widthM, Math.max((s1 - s0) * 0.36, Math.min(DOOR_MIN_M, hi - lo))), depthM = kind === 'sliding' ? SLIDING_DOOR_M : FRONT.recessM;
    const a0 = (side === 'centre' || kind === 'sliding' && s1 - s0 >= WIDE_FRONT_M) && s1 - s0 - dw >= 3.4 ? (s0 + s1 - dw) / 2 : hash01(`${input.seed}:door`) < 0.5 ? s0 + FRONT.postM : s1 - FRONT.postM - dw;
    return { a0, a1: a0 + dw, depthM };
  }
  // A quarter of the front, but never too narrow to walk in by: a small shop is mostly door.
  const w = Math.min(look.doorM ?? FRONT.doorM, Math.max((s1 - s0) * 0.25, Math.min(DOOR_MIN_M, hi - lo)));
  const atStart = hash01(`${input.seed}:door`) < 0.5;
  return atStart ? { a0: s0 + FRONT.postM, a1: s0 + FRONT.postM + w, depthM: FRONT.recessM } : { a0: s1 - FRONT.postM - w, a1: s1 - FRONT.postM, depthM: FRONT.recessM };
}

/** Glass with nothing modelled behind it, in a front whose rooms are lit: the street's pale sky in it. */
const DAY_GLASS = '#8d9aa1';
/** Polished steel and the white of what is stuck on a door's glass. */
const DOOR_STEEL = '#c3c8ca', DOOR_WHITE = '#eceeec';
/**
 * A shop door, at `o` from the wall. It has to be told from the window panes beside it at riding speed (David on Albert
 * Heijn, Damrak 89, 2026-12-25: "will this shop still have a door?"), so the leaf is never one more pane in the window's
 * frame: its stiles are broad and in a tone of their own, over a tall kick plate, with a long steel pull.
 */
function doorUnit(b: Builder, d0: number, d1: number, o: number, base: number, head: number, frame: string, open = false, glassHex = glassTone('#4a4642', 0.6), sliding = false): void {
  const w = d1 - d0, dark = hexLuma(frame) < 0.18;
  const bars = (a0: number, a1: number, t: number, foot: number, top: number, z1: number, hex: string): void => {
    for (const [x0, x1, z0, z] of [[a0, a0 + t, base, z1], [a1 - t, a1, base, z1], [a0 + t, a1 - t, base, base + foot], [a0 + t, a1 - t, z1 - top, z1]] as const) if (z > z0) b.panel(x0, x1, o + 0.01, z0, z, hex);
  };
  if (sliding) {
    // Two automatic glass leaves under the box that drives them, in bright metal between dark window frames (dark between
    // light ones), with the white band across that keeps people from walking into the glass. A shop with a room behind
    // stands with its leaves half apart: that gap is the way in.
    const mid = (d0 + d1) / 2, gap = open ? Math.min(0.7, w * 0.36) / 2 : 0, metal = dark ? DOOR_STEEL : '#3b4044', z1 = head - 0.2;
    b.panel(d0, d1, o + 0.02, z1, head, metal);
    for (const [a0, a1] of [[d0, mid - gap], [mid + gap, d1]] as const) {
      if (!open) b.panel(a0, a1, o, base, z1, glassHex);
      bars(a0, a1, 0.055, 0.12, 0, z1, metal);
      if (!b.far) b.panel(a0 + 0.055, a1 - 0.055, o + 0.012, base + 1.02, base + 1.1, DOOR_WHITE);
    }
    return;
  }
  const leaf = shadeHex(frame, dark ? 1.16 : 0.72), t = Math.min(0.11, w * 0.13), kick = 0.36;
  if (open) bars(d0, d1, t, kick, t, head, leaf);
  else { b.panel(d0, d1, o, base, head, leaf); b.panel(d0 + t, d1 - t, o + 0.01, base + kick, head - t, glassHex); }
  if (b.far) return;
  b.panel(d1 - t * 0.5 - 0.03, d1 - t * 0.5 + 0.03, o + 0.05, base + 0.8, base + 1.5, DOOR_STEEL);
}

/** A hex's relative luminance (linear sRGB, Rec. 709). */
function hexLuma(hex: string): number {
  const n = parseInt(hex.slice(1), 16), lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}
/** A hex a step darker (k < 1) or lighter (k > 1), kept in gamut. */
export function shadeHex(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)))).map(v => v.toString(16).padStart(2, '0')).join('');
}

/** Storefronts 2.0: calibrate fascia albedo for SUNNY_LIGHT so white boards read as warm painted timber (#ebe7de)
 *  and saturated brand primaries never blow out like unshaded MS-Paint neon. */
export function calibrateFasciaHex(hex: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  // Tame raw white (#f5f5f5..#ffffff) into warm painted architectural board (#ebe7de)
  if (r > 238 && g > 238 && b > 238) return '#ebe7de';
  // Clamp extreme saturation & peak channel luminance slightly toward warm neutral daylight
  const max = Math.max(r, g, b), min = Math.min(r, g, b), sat = max > 0 ? (max - min) / max : 0;
  if (sat > 0.72 && max > 180) {
    const mean = (r + g + b) / 3;
    const pull = (sat - 0.72) * 0.48;
    r = Math.round(r + (mean - r) * pull);
    g = Math.round(g + (mean - g) * pull);
    b = Math.round(b + (mean - b) * pull);
  }
  const scale = max > 232 ? 232 / max : 1;
  r = Math.min(238, Math.round(r * scale));
  g = Math.min(234, Math.round(g * scale));
  b = Math.min(226, Math.round(b * scale));
  return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
}

/** Heritage shopfront templates that use a classic curved Dutch markies awning instead of a straight uitvalscherm. */
const MARKIES_TEMPLATES = new Set<string>([
  'brownBar', 'bakery', 'butcher', 'cheese', 'florist', 'boutique', 'books', 'pancake', 'eatery', 'cafe',
  'pizzeria', 'indian', 'wineShop', 'chocolatier', 'deli', 'jeweller',
]);

const MENUKAST_TEMPLATES = new Set<string>([
  'eatery', 'restaurant', 'pizzeria', 'japanese', 'asian', 'indian', 'steakhouse', 'mexican',
  'pancake', 'coffeeBar', 'brownBar', 'cocktailBar', 'queerBar', 'hotel',
]);
const SCONCE_TEMPLATES = new Set<string>([
  'eatery', 'restaurant', 'pizzeria', 'japanese', 'asian', 'indian', 'steakhouse', 'mexican',
  'pancake', 'coffeeBar', 'brownBar', 'cocktailBar', 'bakery', 'butcher', 'boutique', 'books', 'jeweller',
  'wineShop', 'chocolatier', 'deli', 'hotel',
]);
const CURTAIN_TEMPLATES = new Set<string>(['eatery', 'restaurant', 'cafe', 'coffeeBar', 'brownBar', 'pizzeria', 'indian', 'pancake']);
const FROSTED_BAND_TEMPLATES = new Set<string>(['office', 'practice', 'dentalClinic', 'veterinary', 'beautySalon']);
const TILED_RISER_TEMPLATES = new Set<string>([
  'bakery', 'turkishBakery', 'deli', 'fishmonger', 'butcher', 'cheese', 'pizzeria', 'eatery',
  'cafe', 'coffeeBar', 'brownBar', 'chocolatier', 'gelato', 'pancake',
  'asian', 'mexican', 'steakhouse', 'doner', 'frites', 'snackbar',
]);
const TILE_RISER_HEXES = ['#1f3e32', '#5c2428', '#d8cfbe', '#223850', '#38463a'] as const;

/** The menu in its wooden frame, printed paper and not a lit screen (David on Mamas & Tapas, 2026-12-22: "looks like a digital display"), beside a restaurant or café entrance: mounts either on an
 *  adjacent solid wall cheek/pier or snug against the door jamb mullion with a vertical mounting stanchion down to the sill. */
function drawMenukast(b: Builder, door: { a0: number; a1: number } | null, p0: number, p1: number, base: number, zr: number, head: number, frame: string): void {
  if (!door || b.far) return;
  const w = 0.30, jambGap = 0.02;
  const leftCheek = door.a0 - p0, rightCheek = p1 - door.a1;
  const leftSolidCheek = leftCheek >= w + 0.08 && leftCheek - FRONT.postM - FRONT.mullionM < 0.4;
  const rightSolidCheek = rightCheek >= w + 0.08 && rightCheek - FRONT.postM - FRONT.mullionM < 0.4;
  const leftSpace = leftCheek - FRONT.postM, rightSpace = rightCheek - FRONT.postM;
  let m0: number | null = null, needsPost = true;
  if (rightSolidCheek) { m0 = door.a1 + 0.04; needsPost = false; }
  else if (leftSolidCheek) { m0 = door.a0 - 0.04 - w; needsPost = false; }
  else if (rightSpace >= w + jambGap + 0.04 && rightSpace >= leftSpace) m0 = door.a1 + jambGap;
  else if (leftSpace >= w + jambGap + 0.04) m0 = door.a0 - jambGap - w;
  if (m0 === null) return;
  const m1 = m0 + w, z1 = Math.min(base + 1.68, head - 0.08), z0 = Math.min(base + 1.18, z1 - 0.36);
  if (z1 - z0 < 0.32 || z0 <= zr + 0.05) return;
  // Vertical mounting post connecting the menukast cleanly down to the stall riser sill (never floating over open glass).
  if (needsPost) {
    const mid = (m0 + m1) / 2;
    b.box(mid - 0.024, mid + 0.024, FRONT.contentOutM + 0.01, FRONT.frameOutM - 0.025, zr - 0.04, z0, shadeHex(frame, 0.72));
  }
  b.box(m0, m1, FRONT.contentOutM + 0.01, FRONT.frameOutM + 0.035, z0, z1, '#6b4a31', false, true);
  // The printed card: paper, a heading, two columns of dishes.
  b.panel(m0 + 0.032, m1 - 0.032, FRONT.frameOutM + 0.039, z0 + 0.04, z1 - 0.04, '#e9dcc0');
  const o = FRONT.frameOutM + 0.043, ink = '#8a7a68', mid = (m0 + m1) / 2;
  b.panel(mid - 0.055, mid + 0.055, o, z1 - 0.092, z1 - 0.074, '#5a4636');
  for (let z = z1 - 0.135, i = 0; z > z0 + 0.06; z -= 0.034, i++) { b.panel(m0 + 0.05, mid - 0.018 - (i % 3) * 0.012, o, z, z + 0.009, ink); b.panel(mid + 0.014, m1 - 0.05 - ((i + 1) % 3) * 0.012, o, z, z + 0.009, ink); }
}

/** Slim gooseneck / bracket fascia sconce lights over warm/historic signboards (6 tris per sconce). */
function drawFasciaSconces(b: Builder, pieces: readonly [number, number][], top: number, frame: string): void {
  if (b.far) return;
  const armHex = shadeHex(frame, 0.72);
  for (const [p0, p1] of pieces) {
    const span = p1 - p0;
    if (span < 2.2) continue;
    const count = span >= 6.5 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const a = p0 + ((i + 0.5) / count) * span;
      // Top arm strip from fascia cap out to lamp head (2 tris)
      b.face([b.P(a - 0.015, FRONT.fasciaOutM, top + 0.05), b.P(a + 0.015, FRONT.fasciaOutM, top + 0.05), b.P(a + 0.015, FRONT.capOutM + 0.24, top + 0.05), b.P(a - 0.015, FRONT.capOutM + 0.24, top + 0.05)], [0, 0, 1], armHex);
      // Downward lamp shade front (2 tris) + warm lit glow strip (2 tris)
      b.panel(a - 0.055, a + 0.055, FRONT.capOutM + 0.24, top - 0.03, top + 0.05, armHex);
      b.panel(a - 0.04, a + 0.04, FRONT.capOutM + 0.244, top - 0.03, top + 0.005, '#ffe0a0', true);
    }
  }
}

/** Window dressing & privacy layers drawn per-pane behind the mullion front: Japanese noren, subtle frosted lower
 *  privacy band with etched pinstripe gap, or low sill café curtain & brass rail (skipped on 3D room bays). */
function drawWindowDressing(b: Builder, tpl: string, c0: number, c1: number, zr: number, head: number, panes: number, pw: number, seed: string, room3d: boolean): void {
  if (b.far) return;
  const h = head - zr;
  if (h < 0.8 || c1 - c0 < 0.6) return;
  const o = FRONT.contentOutM + 0.008;
  const isNoren = tpl === 'japanese';
  const isDaycare = tpl === 'daycare';
  const isFrosted = FROSTED_BAND_TEMPLATES.has(tpl);
  const isCurtain = !room3d && CURTAIN_TEMPLATES.has(tpl) && hash01(`${seed}:curtain`) < 0.45;
  if (!isNoren && !isDaycare && !isFrosted && !isCurtain) return;
  const mClear = FRONT.mullionM / 2 + 0.015;
  const norenHex = isNoren ? (hash01(`${seed}:noren`) < 0.65 ? '#223048' : '#3a2628') : '';
  const curHex = tpl === 'indian' ? '#7a242c' : '#e8e0cf';
  for (let k = 0; k < panes; k++) {
    const x0 = c0 + k * pw + (k === 0 ? 0.025 : mClear);
    const x1 = c0 + (k + 1) * pw - (k === panes - 1 ? 0.025 : mClear);
    if (x1 - x0 < 0.25) continue;
    if (isNoren) {
      // Dark-indigo or burgundy noren valance split into crisp drops inside each pane
      const norenH = Math.min(0.42, h * 0.22), drops = Math.max(2, Math.floor((x1 - x0) / 0.45)), dw = (x1 - x0) / drops;
      for (let j = 0; j < drops; j++) {
        b.panel(x0 + j * dw + 0.015, x0 + (j + 1) * dw - 0.015, o, head - norenH, head - 0.02, norenHex, false, 0.88);
      }
    } else if (isDaycare) {
      // Kinderopvang / daycare window dressing (Partou, CompaNanny, feedback 49443449; Fantasieland, Overtoom 215): a low
      // frosted band, and a paper rainbow standing on it.
      const bandH = h * 0.2, mid = (x0 + x1) / 2, w = x1 - x0;
      b.panel(x0, x1, o, zr + 0.02, zr + bandH, '#f0ece2', false, 0.94);
      if (k === (panes - 1) >> 1) b.rainbow(mid, zr + bandH, Math.min(0.42, w * 0.38), o + 0.004);
    } else if (isFrosted) {
      // Subtle lower privacy band (0.24 * h) with a fine acid-etched pinstripe gap above it
      const bandH = h * 0.24;
      b.panel(x0, x1, o, zr + 0.02, zr + bandH - 0.032, '#d6dcd9', false, 0.9);
      b.panel(x0, x1, o, zr + bandH - 0.018, zr + bandH, '#e8ece9', false, 0.94);
    } else if (isCurtain) {
      // Delicate low sill café rail & slim brass vitrage rod (<= 0.12 * h) so interior views remain clear
      const curH = Math.min(0.24, h * 0.12);
      b.panel(x0, x1, o, zr + 0.02, zr + curH - 0.014, curHex, false, 0.86);
      b.panel(x0, x1, o + 0.003, zr + curH - 0.014, zr + curH, '#c8a248', false, 0.92);
    }
  }
}

/** Glazed ceramic tile stall riser accent on classic Dutch food & hospitality puis (always crisp butcher-tile on slagerijen). */
function drawTiledRiser(b: Builder, tpl: string, c0: number, c1: number, base: number, zr: number, riserOut: number, seed: string): boolean {
  if (b.far || !TILED_RISER_TEMPLATES.has(tpl)) return false;
  const isButcher = tpl === 'butcher';
  if (!isButcher && hash01(`${seed}:tileRiser`) >= 0.35) return false;
  const tileHex = isButcher ? '#e4e8e6' : TILE_RISER_HEXES[Math.floor(hash01(`${seed}:tileHex`) * TILE_RISER_HEXES.length)];
  const plinthH = Math.min(0.11, (zr - base) * 0.25);
  b.panel(c0, c1, riserOut, base, base + plinthH, '#2c2a28', false, 0.84);
  b.panel(c0, c1, riserOut, base + plinthH, zr, tileHex, false, 0.92);
  // Subtle grout line mid-riser so the ceramic courses catch the light
  const mid = base + plinthH + (zr - base - plinthH) * 0.5;
  b.panel(c0, c1, riserOut + 0.004, mid - 0.008, mid + 0.008, shadeHex(tileHex, isButcher ? 0.82 : 0.72), false, 0.8);
  return true;
}

/**
 * Storefronts 2.0: clean architectural glazing fallback when parallax `shopRoom` is absent.
 * Zero opaque grey `REFLECT` duct-tape bars and zero 80-rectangle `content()` spreadsheet grids.
 */
function glass(b: Builder, look: TemplateLook, a0: number, a1: number, z0: number, z1: number, seed: string): void {
  if (look.content === 'redGlow') {
    content(b, look, a0, a1, z0, z1, seed);
    return;
  }
  if (look.content === 'papered') {
    // Vacant unit: warm kraft/whitewash papered glass (clean 2 tris + subtle header)
    b.panel(a0, a1, FRONT.contentOutM, z0, z1, '#c8c2b6', false, 0.92);
    b.panel(a0, a1, FRONT.contentOutM + 0.004, z1 - (z1 - z0) * 0.14, z1, '#8c867a', false, 0.72);
    return;
  }
  const h = z1 - z0;
  if (cellPaneGoodsOn()) {
    // Feedback c441f508 (Kinkerstraat solid black empty retail bay): never draw a pitch-black void for an unnamed or
    // fallback retail bay; render realistic warm-glazed / daylight-reflective architectural glass with subtle sheen.
    const baseTone = look.lit ? '#685e52' : '#56626c';
    const lintelTone = look.lit ? '#4c443c' : '#3f4952';
    b.panel(a0, a1, FRONT.contentOutM, z0, z1, baseTone, false, 0.95);
    b.panel(a0, a1, FRONT.contentOutM + 0.004, z1 - h * 0.14, z1, lintelTone, false, 0.78);
    // Subtle diagonal daylight reflection streak inside the pane
    const w = a1 - a0;
    if (w >= 0.35 && h >= 0.4) {
      const lean = Math.min(h * 0.28, w * 0.32), sw = Math.max(0.06, w * 0.11);
      const sx = a0 + 0.08 + Math.max(0, w - 0.16 - lean - sw) * (0.18 + 0.64 * hash01(`${seed}:glaze`));
      b.face(
        [b.P(sx, FRONT.contentOutM + 0.005, z0 + 0.04), b.P(sx + sw, FRONT.contentOutM + 0.005, z0 + 0.04),
          b.P(sx + sw + lean, FRONT.contentOutM + 0.005, z1 - 0.04), b.P(sx + lean, FRONT.contentOutM + 0.005, z1 - 0.04)],
        b.N(0, 1, 0), look.lit ? '#9a9286' : '#8696a4', false, 0.96,
      );
    }
    return;
  }
  const baseTone = look.lit ? '#2d2620' : '#1f1d1b';
  b.panel(a0, a1, FRONT.contentOutM, z0, z1, baseTone, false, 0.94);
  // Subtle top lintel shadow band (no opaque grey reflection bars)
  b.panel(a0, a1, FRONT.contentOutM + 0.004, z1 - h * 0.14, z1, '#1a1816', false, 0.68);
}
/** Lane retail-pass: legacy export kept for compatibility. */
export const PASS_REFLECT_SHARE = 0.14;

/** Lane shop-goods: props behind the glass are drawn as a relief between the pane (contentOutM) and the glass's
 *  reflection (contentOutM + 0.025): the wall is not cut behind a window, so a 2.5 m deep shop is pressed into 2.5 cm,
 *  deeper props nearer the pane, a little smaller and higher (the eye looks down into the shop). They keep their 3D
 *  normals, so they shade as solids; the shop-interiors lane's room (rooms.ts, 3.6-6 m deep) stays behind them. */
export const INSIDE = { o0: FRONT.contentOutM + 0.002, o1: FRONT.contentOutM + 0.022, deepM: 2.5, squash: 0.012, riserOutM: FRONT.contentOutM + 0.03 } as const;
function insideRelief(b: Builder, props: NonNullable<(typeof SHOP_PROPS)[string]>, c0: number, c1: number, base: number, head: number, seed: string, bay: number, lit: boolean): void {
  const items = insideProps(props, c0, c1, seed, bay).sort((p, q) => q.depth - p.depth);
  for (const { tris, depth } of items) {
    const f = Math.min(1, depth / INSIDE.deepM), k = 1 - 0.12 * f, lift = 0.1 * f, oMid = INSIDE.o1 - (INSIDE.o1 - INSIDE.o0) * f;
    const xs = tris.flatMap(t => t.p.map(p => p[0])), mid = (Math.min(...xs) + Math.max(...xs)) / 2;
    const top = Math.max(...tris.flatMap(t => t.p.map(p => p[2])));
    // Scaled about its centre along the wall; no taller than the glass; kept inside the bay.
    const kk = Math.min(k, (head - 0.05 - base - lift) / Math.max(0.1, top));
    const x0 = mid + (Math.min(...xs) - mid) * kk, x1 = mid + (Math.max(...xs) - mid) * kk;
    const shift = x0 < c0 + 0.02 ? c0 + 0.02 - x0 : x1 > c1 - 0.02 ? c1 - 0.02 - x1 : 0;
    if (x1 - x0 > c1 - c0 - 0.04) continue;
    b.put(tris, p => [mid + (p[0] - mid) * kk + shift, Math.max(INSIDE.o0, Math.min(INSIDE.o1, oMid + p[1] * INSIDE.squash)), base + 0.02 + lift + p[2] * kk], hex => glassTone(hex, lit ? 0.22 : 0.3));
  }
}

/** Lane retail-pass round 2: room surfaces through the glass are pulled this far toward its dark; props less.
 *  Blind round 2 (2026-11-19): at 0.55 the rooms read as pale flat boxes against the photos' dark glass with warm
 *  points of light; the surfaces now sit near the glass's dark, lamps and mirrors (lit) carry the read. */
export const ROOM_PULL = 0.75, ROOM_PROP_PULL = 0.4;
/** Feedback c80559c2 / 816c73b2 / 2011111c (brighter 3D rooms for AH, HEMA, modern bars): when room glass glazing is
 *  drawn in front of the 3D room (roomGlassOn), pull walls and props much less toward dark so lit white/oak/pastel
 *  interiors stay bright and inviting rather than dark grey caves. */
export const ROOM_3D_PULL = 0.36, ROOM_3D_PROP_PULL = 0.16;
function shopRoom(b: Builder, template: string, props: NonNullable<(typeof SHOP_PROPS)[string]>, c0: number, c1: number, base: number, head: number, seed: string, bay: number): void {
  b.put(roomTris(template, c0, c1, base, head, `${seed}:bay${bay}`), p => [p[0], p[1], p[2]], hex => glassTone(hex, ROOM_PULL));
  for (const { tris, depth } of insideProps(props, c0, c1, seed, bay)) b.put(intoRoom(tris, depth, base), p => [p[0], p[1], p[2]], hex => glassTone(hex, ROOM_PROP_PULL));
}

/**
 * Lane shop-interiors-20261211 (`?shop3dInteriors=1`): the Shopfronts gallery's room for this shop's archetype
 * (shopProps/archetypes, one source with the gallery), in the room behind one window bay: the shell walls in the
 * archetype's theme colours, then its furniture and goods at their real depth, centred on the bay. Chains pick their
 * archetype by the board's word (the gallery's chain ids are the slugged names).
 */
const hexOf = (n: number): string => '#' + n.toString(16).padStart(6, '0');
/** Feedback cause 9 (lane shop-interiors, `?oneRoom=0` off; notes 8d1956d8, d9561067, 8318be3f, 06bc9b79): the bays of
 *  one front share one room: a bay's shell reaches halfway across a mullion gap to its roomed neighbour and draws no
 *  side wall there; every prop stands behind the glass plane (ROOM_PROP_BACK_M). */
export const ROOM_JOIN_GAP_M = 1.8;
const ROOM_PROP_BACK_M = -0.08;
export function oneRoomOn(): boolean {
  const g = globalThis as { __canalRecallOneRoom?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallOneRoom === 'boolean') return g.__canalRecallOneRoom;
  return !/[?&]oneRoom=0\b/.test(g.location?.search ?? '') && g.process?.env?.ONE_ROOM !== '0';
}
/** A bay's room shell [r0, r1] and its side walls, joined to roomed neighbours across a mullion gap. */
/** `roomOpen` (businessRooms.ts): the front's end rooms lose the wall facing the same business's windows beside it. */
export function openFrontEnds<S extends { sides: [boolean, boolean] }>(shell: S, input: RetailFrontInput, bay: number): S {
  const o = input.roomOpen, r = input.rooms;
  if (!o || !r?.length) return shell;
  return { ...shell, sides: [shell.sides[0] && !(o[0] && bay === r[0]), shell.sides[1] && !(o[1] && bay === r[r.length - 1])] };
}
export function roomShell(segs: ReadonlyArray<readonly [number, number]>, roomed: (bay: number) => boolean, bay: number, gapM: number = ROOM_JOIN_GAP_M): { r0: number; r1: number; sides: [boolean, boolean] } {
  const [c0, c1] = segs[bay], prev = segs[bay - 1], next = segs[bay + 1];
  const joinPrev = !!prev && roomed(bay - 1) && c0 - prev[1] < gapM, joinNext = !!next && roomed(bay + 1) && next[0] - c1 < gapM;
  return { r0: joinPrev ? (prev![1] + c0) / 2 : c0, r1: joinNext ? (c1 + next![0]) / 2 : c1, sides: [!joinPrev, !joinNext] };
}
function shopRoom3d(b: Builder, input: RetailFrontInput, c0: number, c1: number, base: number, head: number, bay: number, shell?: { r0: number; r1: number; sides: [boolean, boolean] }, depthM?: number): void {
  // The chain's word, else the shop's own (an independent's name keys its room: Hong Kong -> the toko room, note 171d2e91).
  const id = (input.shopWord ?? input.chain?.shop ?? input.chain?.word ?? input.word ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const v = Math.floor(hash01(`${input.seed}:room3d`) * 4), arch = archetypeFor(input.template, id), theme = roomThemeFor(arch, v);
  const look = { wall: hexOf(theme.wall), floor: hexOf(theme.floor), ceiling: hexOf(theme.wall), lamp: hexOf(theme.light), accent: hexOf(theme.wainscot) };
  // Lane shop-glass-20261212 (`?roomClip`): a room the footprint makes shallower is drawn to that depth, its props pressed
  // to fit (note 2a6c7f00: the curved Dam room stood out into the plaza). Never collapse below ROOM_MIN_DEPTH_M or props
  // squash behind the back wall.
  const D = depthM !== undefined && depthM < ROOM.depthM ? Math.max(ROOM_MIN_DEPTH_M, depthM) : undefined, k = D !== undefined ? D / ROOM.depthM : 1;
  const wallPull = roomGlassOn() ? ROOM_3D_PULL : ROOM_PULL;
  const propPull = roomGlassOn() ? ROOM_3D_PROP_PULL : ROOM_PROP_PULL;
  b.put(roomTris(input.template, shell?.r0 ?? c0, shell?.r1 ?? c1, base, head, `${input.seed}:bay${bay}`, D, look, shell?.sides), p => [p[0], p[1], p[2]], hex => glassTone(hex, wallPull));
  // `?barSeating=0` off (barSeating.ts): a bar's back bar stands in its first room; its other windows show tables.
  const fu = roomFurnishing(arch, input.bayAt !== undefined ? (v + input.bayAt) % 4 : v, bay + (input.bayAt ?? 0));
  const mid = (c0 + c1) / 2, hw = (c1 - c0) / 2, props = interiorTris(fu.arch, hw, 0, head - base, { id, name: input.word }, fu.variant);
  // Every prop behind the glass plane (the near-room machines crossed it, note 06bc9b79).
  let front = -Infinity;
  if (shell) for (const t of props) for (const q of t.p) front = Math.max(front, q[1] * k);
  const dy = shell && front > ROOM_PROP_BACK_M ? ROOM_PROP_BACK_M - front : 0;
  b.put(props, p => [mid + p[0], p[1] * k + dy, base + p[2]], hex => glassTone(hex, propPull));
}

/** A room's depth over [r0, r1] under `input.roomDepthM` (`?roomClip`), or undefined (ROOM.depthM). */
function roomDepthOf(input: RetailFrontInput, r0: number, r1: number): number | undefined {
  // Never under ROOM_MIN_DEPTH_M, as shopRoom3d draws it: the backstop stood before the furniture (note 0e03d1c8).
  return input.roomDepthM ? Math.min(ROOM.depthM, Math.max(ROOM_MIN_DEPTH_M, input.roomDepthM(r0, r1))) : undefined;
}

/**
 * Lane shop-glass-20261212 (`?roomGlass`, shopCellRooms.ts roomGlassOn; notes de1c32da "why no glass?", d4e8e0ab): the
 * glass sheet in front of a 3D room over [c0, c1] x [z0, z1]. The chunk has no blending, so the glass is what the eye
 * reads as glass on a shopfront by day: a thin dark bead round the opening and the street's reflection as two slanted
 * pale streaks (seeded per cell), on a plane just inside the wall line, in front of the room's open face. 8 + 4 tris.
 */
export const ROOM_GLASS = { o: -0.012, beadM: 0.035, beadHex: '#24211e', streakHex: '#c4ced4', streak2Hex: '#dfe5e8', lean: 0.32 } as const;
export function roomGlazing(b: Builder, c0: number, c1: number, z0: number, z1: number, seed: string, beadHex: string = ROOM_GLASS.beadHex): void {
  const w = c1 - c0, h = z1 - z0, G = ROOM_GLASS;
  if (w < 0.25 || h < 0.3) return;
  const m = G.beadM;
  b.panel(c0, c1, G.o, z0, z0 + m, beadHex); b.panel(c0, c1, G.o, z1 - m, z1, beadHex);
  b.panel(c0, c0 + m, G.o, z0 + m, z1 - m, beadHex); b.panel(c1 - m, c1, G.o, z0 + m, z1 - m, beadHex);
  // Two streaks leaning right, the wide one first; each stays inside the bead. None with ?softGlare on (glassGlare.ts).
  if (softGlareOn()) return;
  const lean = Math.min(h * G.lean, w * 0.35), w1 = Math.max(0.05, w * 0.075), w2 = Math.max(0.025, w * 0.03), gap = Math.max(0.04, w * 0.05);
  const room = w - 2 * m - lean - w1 - gap - w2;
  if (room < 0.02) return;
  const s = c0 + m + room * (0.15 + 0.7 * hash01(`${seed}:streak`)), zb = z0 + m, zt = z1 - m, n = b.N(0, 1, 0);
  const quad = (a: number, wd: number, hex: string) => b.face([b.P(a, G.o - 0.002, zb), b.P(a + wd, G.o - 0.002, zb), b.P(a + wd + lean, G.o - 0.002, zt), b.P(a + lean, G.o - 0.002, zt)], n, hex);
  quad(s, w1, G.streakHex);
  quad(s + w1 + gap, w2, G.streak2Hex);
}

/** `?cellPaneGoods`: a far cell pane whose painted fill averages under this luma (0..255) is lit glass instead. */
const CELL_PANE_LIT_MIN = 60;

/** The near-room tier: the dark backing behind a room bay's pane in the walls chunk (closes the wall cut). */
const ROOM_BACKING_HEX = '#1c1a18';
/** How far the walls chunk's room backstop stands behind (and beside, above, below) the room it closes (m). */
export const ROOM_BACKSTOP_GAP_M = 0.04;
/**
 * See-through bays (notes 8caeed2e Kinki/Sleutelkoning, 75698eb8 L'Origine; David 2026-12-19 "look systemically";
 * `?roomBackstop=0` off): a pane whose wall cut is hidden while a room chunk draws must never open onto the hollow shell.
 * The walls chunk and the rooms / cell-rooms chunks are built from different feature sets, so the ground storey's cells
 * can be laid out differently in each (the Kinki pand's cell at 9.7-11.7 m was cut in the walls chunk and had no room in
 * its cell-rooms chunk) and the street showed through the building. The walls chunk now keeps a dark open box behind every
 * cut that waits on a room: its back, both sides, ceiling and floor, ROOM_BACKSTOP_GAP_M outside the room's own shell, so
 * a room that arrives covers it and a missing one leaves a dark shop, never a hole.
 */
export function roomBackstopOn(): boolean {
  const g = globalThis as { __canalRecallRoomBackstop?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallRoomBackstop === 'boolean') return g.__canalRecallRoomBackstop;
  return !/[?&]roomBackstop=0\b/.test(g.location?.search ?? '') && g.process?.env?.ROOM_BACKSTOP !== '0';
}
/** The backstop box over the room's shell [r0, r1] along the wall, [z0, z1] high, `depthM` deep, every face turned to the
 *  opening and painted in the shop's own room theme (an empty shop, not a black hole: David, "lots of black"); a side the
 *  shell joins to its neighbour's room (roomShell) is left open, as the room leaves it. */
function roomBackstop(b: Builder, input: RetailFrontInput, r0: number, r1: number, sides: readonly [boolean, boolean], z0: number, z1: number, depthM: number): void {
  const id = (input.shopWord ?? input.chain?.shop ?? input.chain?.word ?? input.word ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const theme = roomThemeFor(archetypeFor(input.template, id), Math.floor(hash01(`${input.seed}:room3d`) * 4));
  const pull = roomGlassOn() ? ROOM_3D_PULL : ROOM_PULL, wall = glassTone(hexOf(theme.wall), pull), floor = glassTone(hexOf(theme.floor), pull);
  const g = ROOM_BACKSTOP_GAP_M, A0 = r0 - g, A1 = r1 + g, Z0 = z0 - g, Z1 = z1 + g, O = -(depthM + g), P = b.P.bind(b), N = b.N.bind(b);
  b.panel(A0, A1, O, Z0, Z1, wall, false, 0.9);
  if (sides[0]) b.face([P(A0, 0, Z0), P(A0, O, Z0), P(A0, O, Z1), P(A0, 0, Z1)], N(1, 0, 0), wall, false, 0.82);
  if (sides[1]) b.face([P(A1, 0, Z0), P(A1, O, Z0), P(A1, O, Z1), P(A1, 0, Z1)], N(-1, 0, 0), wall, false, 0.82);
  b.face([P(A0, 0, Z1), P(A1, 0, Z1), P(A1, O, Z1), P(A0, O, Z1)], [0, 0, -1], wall, false, 0.75);
  b.face([P(A0, 0, Z0), P(A1, 0, Z0), P(A1, O, Z0), P(A0, O, Z0)], [0, 0, 1], floor, false, 0.85);
}

/**
 * De Bogen (David 2026-12-20, "now we've lost interiors"; `?archRooms=0` off): a shop set into a viaduct arch
 * (archUnits.ts) lost its storefront and so its room. Its room now stands in the arch: over the opening [c0, c1] along
 * the frame `e` (x along the bay, y out of it, z over the ground), from the glass line back `depthM`, the shop's own room
 * theme and furnishing as any shop bay's, drawn in the walls chunk with the bay itself (no room tier to wait on).
 */
export function archRoomTris(room: { template: string; word?: string }, seed: string, e: WallFrame, c0: number, c1: number, head: number, depthM: number = ROOM.depthM): FrontTri[] {
  const b = new Builder(e), input = { template: room.template, seed, ...(room.word ? { word: room.word } : {}) } as RetailFrontInput;
  shopRoom3d(b, input, c0, c1, 0, head, 0, { r0: c0, r1: c1, sides: [true, true] }, depthM);
  return b.out;
}

/** Lane shop-variety: a goods tile as drawn (its triangles in `out`, its span, bay, tile index and uv rect), for
 *  varyPanes to swap once the whole front's tiles and doors are known. */
type GoodsTileRec = { out: FrontTri[]; first: number; end: number; a0: number; a1: number; bay: number; tile: number; rect: [number, number, number, number] };

/** Lane shop-variety (default on; `?shopVariety=0` off): the front's goods tiles planned together (shopVariety.ts planPanes); a filler
 *  tile keeps its two triangles and takes the filler cell's layer and a seeded stretch of it (goodsTileRect). */
function varyPanes(recs: GoodsTileRec[], doors: ReadonlyArray<readonly [number, number]>, kind: GoodsKind, input: RetailFrontInput): void {
  if (input.variety === undefined || recs.length < 2) return;
  const sorted = recs.slice().sort((p, q) => p.a0 - q.a0), plan = planPanes(kind, sorted, doors, input.seed), family = ROOM_FAMILY_OF[kind];
  if (!family) return;
  for (const [i, r] of sorted.entries()) {
    const c = plan[i];
    if (c.signature) continue;
    // One room per shop (retailRoomTone.ts): the filler as painted on the signature's family room.
    const cell = fillerCell(family, c.filler), to = goodsTileRect(cell.rect, input.seed, r.bay, r.tile), [f0, g0, f1, g1] = r.rect;
    for (const t of r.out.slice(r.first, r.end)) {
      t.layer = input.variety + cell.page;
      t.uv = t.uv!.map(([u, v]) => [to[0] + (to[2] - to[0]) * (u - f0) / (f1 - f0), to[1] + (to[3] - to[1]) * (v - g0) / (g1 - g0)] as [number, number]);
    }
  }
}

/** The glass of one bay over [c0, c1] x [zr, head], `panes` panes `pw` wide (round 3c / lane retail-real / round 7);
 *  shared by the template front and the ground-floor inset (groundFloorFrontTris). With `recs` (lane shop-variety) its
 *  goods tiles are recorded for varyPanes. */
function fillPanes(b: Builder, look: TemplateLook, input: RetailFrontInput, c0: number, c1: number, zr: number, head: number, bay: number, panes: number, pw: number, seed: string, recs?: GoodsTileRec[], skipBacking = false): void {
  // Pass 3 Lane K (feedback 8447caf8, e778e63e): every non-redGlow retail window pane carries an opaque room backing
  // behind the glazing so host brick can never bleed through transparent/tiled panes or micro-seams.
  if (!skipBacking && look.content !== 'redGlow') {
    b.panel(c0, c1, FRONT.contentOutM - 0.004, zr, head, ROOM_BACKING_HEX, false, 0.9);
  }
  const passProps = shopPassOn() && !!shopPropsFor(input.template, input.shopWord ?? input.chain?.shop ?? input.chain?.word ?? input.word)?.inside;
  if (look.window === 'plate' && !(cellPaneGoodsOn() && input.shopRoom !== undefined)) {
    if (cellPaneGoodsOn()) {
      glass(b, { ...look, lit: false }, c0, c1, zr, head, seed);
    } else {
      b.panel(c0, c1, FRONT.contentOutM, zr, head, '#20272c', false, 0.92);
    }
  } else if (look.goods && input.goods !== undefined && (!isGoods2(look.goods) || input.goods2 !== undefined) && !(input.shopRoom !== undefined && roomOverGoods(input.template, look.goods))) {
    // Keep all shop-specific window goods (cheese wheels, rubber ducks, doner spit, gelato counter, bread, books, etc.)
    const cell = goodsCell(look.goods), layer = (cell.block === 2 ? input.goods2! : input.goods) + cell.page, [u0, v0, u1, v1] = cell.rect;
    for (let k = 0; k < panes; k++) for (const [ti, t] of goodsTiles(c0 + k * pw, c0 + (k + 1) * pw).entries()) {
      const first = b.out.length, rect = goodsTileRect([u0, v0, u1, v1], input.seed, bay, k * 16 + ti);
      b.textured(t.a0, t.a1, FRONT.contentOutM, zr, head, layer, rect);
      if (!look.lit) for (const tr of b.out.slice(first)) delete tr.lit;
      recs?.push({ out: b.out, first, end: b.out.length, a0: t.a0, a1: t.a1, bay, tile: k * 16 + ti, rect });
    }
  } else if (input.shopRoom !== undefined && look.content !== 'redGlow') {
    // Fallback to 2-triangle parallax interior room when a template has no specific goods cell (e.g. vacant)
    const family = roomFamilyForTemplate(input.template, look.goods);
    const { page, sub } = shopRoomCell(family);
    b.parallaxPane(c0, c1, FRONT.contentOutM, zr, head, input.shopRoom + page, sub, SHOP_ROOM_WARMTH[family], '#ffffff', 0.96);
  } else if (input.interior && !OWN_LIGHT.has(look.content) && look.content !== 'barGlow' && !passProps) {
    for (let k = 0; k < panes; k++) {
      const first = b.out.length;
      b.textured(c0 + k * pw, c0 + (k + 1) * pw, FRONT.contentOutM, zr, head, input.interior.layer, input.interior.rect);
      for (const t of b.out.slice(first)) delete t.lit;
    }
  } else glass(b, look, c0, c1, zr, head, seed);
}

/** Lane retail-r2-20261129: the name lettered on the glass of the front's widest window bay, `look.glassWord.at` up the glass,
 *  standing just proud of the glass's reflection and behind the mullions; its quad at most GLASS_LETTER_H tall (a face's
 *  quad is its whole row: caps about 0.27 m, the bold sans's at MIN_LETTER_H), else (a name no pane holds at the
 *  minimum) not lettered. */
export const GLASS_LETTER_H = 0.5;
export const GLASS_STRIP_M = 0.46;
/** The widest pane between two upright bars: the photo's (BayGlass), the template's, the kit's. */
const paneMax = (look: TemplateLook, input: Pick<RetailFrontInput, 'glass'>) => input.glass?.paneM ?? look.paneM ?? FRONT.paneMaxM;
function glassName(b: Builder, look: TemplateLook, input: RetailFrontInput, word: string, segs: ReadonlyArray<readonly [number, number]>, zr: number, head: number): boolean {
  // Over a furnished room the letters stand on the glass itself, without their plate.
  const g = { ...look.glassWord!, ...(kitFront(input) ? { ground: GLASS_CUT_HEX } : {}) };
  // The widest bay: fit the name cleanly inside one window pane if possible, or split multi-word names across two
  // adjacent panes so mullions never cut through letters (note 1c43a774, Mr Meat / Bank Hotel).
  let best: [number, number] | null = null;
  for (const [c0, c1] of segs) if (c1 - c0 >= 0.4 && (!best || c1 - c0 > best[1] - best[0])) best = [c0, c1];
  if (!best) return false;
  const face = look.face && input.faces !== undefined ? { face: look.face, layer: input.faces + ['serif', 'condensed', 'script'].indexOf(look.face) } : undefined;
  const text = face?.face === 'script' ? titleCase(word) : word;
  // Pale film on the glass is lost before a light room (MIDI Amsterdam, David 2026-12-26): there the name takes a dark strip
  // across the head of its bay, as the café next door letters its top light.
  const strip = kitFront(input) && head - zr > 1.2;
  const zMid = strip ? head - GLASS_STRIP_M / 2 : zr + (head - zr) * g.at, o = FRONT.contentOutM + 0.03;
  if (strip) { b.panel(best[0], best[1], FRONT.contentOutM + 0.02, head - GLASS_STRIP_M, head, look.glassWord!.ground); g.ground = look.glassWord!.ground; }
  const panes = Math.max(1, Math.ceil((best[1] - best[0]) / paneMax(look, input)));
  const pw = (best[1] - best[0]) / panes, pad = FRONT.mullionM / 2 + 0.08, paneClear = pw - 2 * pad;
  const whole = (t: string, avail: number) => { const f = fitWord(t, avail, GLASS_LETTER_H, face?.face, { keepFullMultiWord: true }); return f && f.text === t.trim().split(/\s+/).join(' ') ? f : null; };
  if (panes > 1 && paneClear >= 0.4) {
    // 1. Prefer fitting the whole name inside a single central pane.
    if (whole(text, paneClear)) {
      const k = Math.floor((panes - 1) / 2);
      b.word(text, best[0] + k * pw + pad, best[0] + (k + 1) * pw - pad, zMid, o, GLASS_LETTER_H, g.ink, g.ground, false, input.letters, face, true);
      return true;
    }
    // 2. Otherwise split multi-word names cleanly across two adjacent central panes.
    const words = text.trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      let bestSplit: [string, string] | null = null, bestMax = Infinity;
      for (let i = 1; i < words.length; i++) {
        const l = words.slice(0, i).join(' '), r = words.slice(i).join(' '), m = Math.max(l.length, r.length);
        if (m < bestMax) { bestMax = m; bestSplit = [l, r]; }
      }
      if (bestSplit) {
        const fL = whole(bestSplit[0], paneClear);
        const fR = whole(bestSplit[1], paneClear);
        if (fL && fR) {
          const h = Math.min(fL.heightM, fR.heightM), k = Math.floor((panes - 2) / 2);
          b.word(bestSplit[0], best[0] + k * pw + pad, best[0] + (k + 1) * pw - pad, zMid, o, h, g.ink, g.ground, false, input.letters, face, true);
          b.word(bestSplit[1], best[0] + (k + 1) * pw + pad, best[0] + (k + 2) * pw - pad, zMid, o, h, g.ink, g.ground, false, input.letters, face, true);
          return true;
        }
      }
    }
  }
  // A name cut short on the glass (O MY, for O MY BAG on Ceintuurbaan 117) says less than the board can: it goes there whole.
  if (!whole(text, best[1] - best[0] - 0.3)) return false;
  b.word(text, best[0] + 0.15, best[1] - 0.15, zMid, o, GLASS_LETTER_H, g.ink, g.ground, false, input.letters, face, true);
  return true;
}

/** Storefronts 2.0: mount blade signs below the cornice cap (`top - 0.15 m`) so nothing pokes above the fascia roofline. */
export const TEMPLATE_BLADE = { boardM: 0.55, bracketM: 0.05 } as const;
export function templateBladeBand(top: number, on = TPL_BLADE.on()): [number, number] {
  if (!on) return [top - 0.2, top + 0.35];
  const z1 = top - 0.15;
  return [z1 - TEMPLATE_BLADE.boardM, z1];
}

/**
 * The template's front on the wall `e` over [s0, s1] (metres along it), ground storey [base, base + groundM].
 * Returns flat triangles; nothing for a span under 1.2 m.
 *
 * Round 3 (lane retail-look-20261114; David: the shops looked "very cheap and out of place"): a pui built like the
 * photos' rather than a dark box with a sticker sheet in it. A fascia board under a projecting cornice cap and over a
 * bead; slim posts at both ends; glass from a panelled stall riser with a sill up to a transom bar at the door head,
 * divided by slim mullions at most FRONT.paneMaxM apart, with a band of transom lights (bovenlichten) over it; the door
 * always in a recess; the glass reflecting the street over its upper third.
 */
/** `?noEmptyBoard=1` (cluster R6c, note 4c8f913e, Jan Pieter Heijestraat: "why no name/sign?"): a front with nothing to
 *  letter on its board: a name template (`word: 'name'`) whose row has no name, no logo, no chain, no measured board, no
 *  red-light or frame head, and no span (a span member's board carries the run's word). Such a row drew a blank board. */
/** Blade placements city-wide (extras-census.ts): drawn as before, moved to the free end, or dropped. */
export const BLADE_STATS = { kept: 0, moved: 0, dropped: 0 };
/**
 * Where a template's blade hangs (along-wall m), or null for none. Before: 0.3 m in from the end away from the door,
 * whatever the board says; a span member's end (shopSpan.ts) is mid-run, under the run's word (note 6a5d75e4, Overtoom
 * apotheek: "perpendicular sign right in the middle of the sign words"). Now (BLADE_CLEAR): only a free end (not joined
 * to the next member) whose 0.3 m board stands clear of the lettering this front draws (`word`, with 0.15 m air); the
 * door's choice first, else the other end, else no blade.
 */
export function templateBladeAt(prefer: 'start' | 'end', s0: number, s1: number, span: RetailFrontInput['span'], word: [number, number] | null, on = BLADE_CLEAR.on()): number | null {
  const ends = { start: s0 + 0.3, end: s1 - 0.3 };
  if (!on) return ends[prefer];
  const pier = Math.min(0.14, (s1 - s0) * 0.1);
  const pierEnds = { start: s0 + pier, end: s1 - pier };
  const clear = (x: number) => !(word && x > word[0] - 0.15 && x < word[1] + 0.15);
  const freeAt = (k: 'start' | 'end', pos: Record<'start' | 'end', number>) => !(k === 'start' ? span?.joinStart : span?.joinEnd) && clear(pos[k]);
  const other: 'start' | 'end' = prefer === 'start' ? 'end' : 'start';
  const pick = freeAt(prefer, ends) ? { k: prefer, x: ends[prefer] }
    : freeAt(other, ends) ? { k: other, x: ends[other] }
    : freeAt(prefer, pierEnds) ? { k: prefer, x: pierEnds[prefer] }
    : freeAt(other, pierEnds) ? { k: other, x: pierEnds[other] }
    : null;
  BLADE_STATS[pick === null ? 'dropped' : pick.k === prefer ? 'kept' : 'moved']++;
  return pick === null ? null : pick.x;
}
export function unnamedBoard(input: RetailFrontInput, look: TemplateLook): boolean {
  return look.word === 'name' && !input.plainBoard && !input.word?.trim() && !input.logo && !input.chain && !input.board && !input.span && look.board !== 'frame' && look.mount !== 'wall';
}

/** A template front fills a storey up to this height (m); a `tall` one up to the second. */
export const FRONT_MAX_M = 4.6;
const BAY_HEAD = { backM: 0.05, upM: 0.5 };
const TALL_FRONT_MAX_M = 9, LIGHT_MAX_M = 1.6;
/** Rails across a tall front's lights: no pane is made that high. */
function lightRails(b: Builder, a0: number, a1: number, z0: number, z1: number, frame: string): void {
  const n = Math.ceil((z1 - z0) / LIGHT_MAX_M);
  for (let k = 1; k < n; k++) { const z = z0 + (z1 - z0) * k / n; b.slab(a0, a1, 0.01, FRONT.frameOutM - 0.03, z - FRONT.mullionM / 2, z + FRONT.mullionM / 2, frame, 'bottom'); }
}

/** Lane storefront-20261217 (front-fit audit): the top of the face a front must cover on its wall, the fascia's top
 *  (template fronts), the historic pui's top, or none for a board alone over a model. */
export function frontFaceTop(input: Pick<RetailFrontInput, 'host' | 'signOnly'>, base: number, groundM: number): number {
  if (input.signOnly) return base;
  if (input.host) return base + Math.min(Math.max(2.8, groundM), 4.6);
  const effGroundM = Math.min(groundM < 2.8 ? Math.max(2.2, groundM) : Math.max(2.8, groundM), 4.6);
  return base + effGroundM - FRONT.fasciaGapM;
}
/** Ink for loose letters: they lose their board, so an ink chosen against it can vanish on what is behind (Rancho's cream
 *  letters on white stucco, Spui 3). Then the board's own colour is the ink, else plain dark or pale. */
export function looseInk(hex: { board: string; ink: string }, behind: string): string {
  const far = (h: string) => { const a = hexLuma(h) + 0.05, c = hexLuma(behind) + 0.05; return Math.max(a / c, c / a) > 2.2; };
  return far(hex.ink) ? hex.ink : far(hex.board) ? hex.board : hexLuma(behind) < 0.35 ? '#f4f1ea' : '#2b2724';
}

const JOINING = /^(&|\+|-|and|en|of|by|van|von|der|den|de|het|the|la|le|el|in|op|at|met|voor|'t|we|are|i)$/i;
/** Words that name no shop by themselves. */
const COMMON = /^(amsterdam|coffeeshop|kunsthandel|kapsalon|caf[eé]|restaurant|hotel|winkel|salon|design|studio|bakkerij|slagerij|bar|bistro|schaak|sushi|pizzeria|galerie|gallery|atelier|boutique|flower|tandarts|apotheek)$/i;
/** A name, then what is left of it when the board is too short: without a common first word, then without its last words.
 *  Never a common word alone, an end on a joining word or a single letter, or half of a name that starts with an article. */
export function shorterNames(name: string): string[] {
  const words = name.trim().split(/\s+/), out = [name];
  if (words.length > 1 && COMMON.test(words[0]) && !JOINING.test(words[1])) words.shift(), out.push(words.join(' '));
  if (JOINING.test(words[0])) return out;
  for (let n = words.length - 1; n > 0; n--) {
    const cut = words.slice(0, n), last = cut[n - 1];
    if (JOINING.test(last) || last.length < 2 || n === 1 && COMMON.test(last)) continue;
    if (cut.join('').replace(/[^\p{L}\p{N}]/gu, '').length >= 4) out.push(cut.join(' '));
  }
  return out;
}

/** The tenant's signs in the building's own slots (retailBays/signBay.ts), in the look this front resolved: the logo when
 *  there is one, else the name in the template's face. */
function signBaySigns(b: Builder, input: RetailFrontInput, look: TemplateLook, slot: SignBayIn, word: string | undefined, hex: { board: string; ink: string }, s0: number, s1: number, base: number): [number, number] | null {
  const face = look.face && input.faces !== undefined ? { face: look.face, layer: input.faces + ['serif', 'condensed', 'script'].indexOf(look.face) } : undefined;
  const text = word && face?.face === 'script' && (look.word === 'name' || (input.ownWord && input.word)) ? titleCase(word) : word;
  // Loose letters on a beam carry no card: a chain's name in its letter colour goes before its logo picture there.
  // On a beam the slot itself says how tall the letters are (HEMA's 0.4 m capitals are a 0.56 m line): the fascia's cap is not theirs.
  const letters = slot.main?.mount === 'letters', capM = letters ? BEAM_LETTER_H : MAX_LETTER_H, logo = letters && text ? undefined : input.logo, aspect = logo ? Math.max(0.05, logo.aspect) : 1;
  // The slot is as high as the real building's own sign place: one word may be as small there as several (0.24 m). On a
  // slot of 0.45 m the board kept WOK TO WALK and stayed away for ARGENTINOS (Damstraat, 2026-12-22).
  const behind = slot.main?.behindHex ?? input.wallHex ?? '#cfc6b4';
  // A face's smallest legible size is taller than some slots: the bold sans, which reads smaller, takes over there.
  const setIn = (text: string, avail: number, maxH: number) => { const h = Math.min(capM, maxH), o = { keepFullMultiWord: 'oneWordToo' as const }; return face && (fitWord(text, avail, h, face.face, o) || input.letters === undefined) ? face : undefined; };
  const contentOf = (text: string | undefined): SignContent | null => logo ? {
    boardHex: hex.board, lit: look.lit,
    fit: (avail, maxH) => { const w = Math.min(avail, maxH * aspect); return { widthM: w, heightM: w / aspect }; },
    draw: (a0, a1, zMid, o, maxH) => { const w = Math.min(a1 - a0, maxH * aspect), h = w / aspect, mid = (a0 + a1) / 2; b.textured(mid - w / 2, mid + w / 2, o, zMid - h / 2, zMid + h / 2, logo.layer, logo.rect, logoTint(hex.board), look.lit); },
  } : text && (face || input.letters !== undefined) ? {
    boardHex: hex.board, lit: look.lit,
    fit: (avail, maxH) => fitWord(text, avail, Math.min(capM, maxH), setIn(text, avail, maxH)?.face, { keepFullMultiWord: 'oneWordToo' as const }),
    draw: (a0, a1, zMid, o, maxH) => { b.word(text, a0, a1, zMid, o, Math.min(capM, maxH), letters ? looseInk(hex, behind) : hex.ink, letters ? behind : hex.board, look.lit, input.letters, setIn(text, a1 - a0, maxH), 'oneWordToo'); },
    ...(input.letters !== undefined ? { small: {
      fit: (avail: number, maxH: number) => { const { width } = glyphLayout(text), h = width > 0 ? Math.min(maxH, avail / width) : 0; return h >= SIGN_BAY.smallLetterM ? { widthM: width * h, heightM: h } : null; },
      draw: (a0: number, a1: number, zMid: number, o: number, maxH: number) => b.smallWord(text, a0, a1, zMid, o, maxH, SIGN_BAY.smallLetterM * 0.99, hex.ink, hex.board, input.letters),
    } } : {}),
  } : null;
  // A name too long for the slot loses its last words before the board stays blank (Hoenson Vrijetijdskleding, Haarlemmerdijk 29).
  let drawn: [number, number] | null = null;
  if (slot.main && !b.far) for (const t of logo || !text ? [text] : shorterNames(text)) {
    const content = contentOf(t);
    if (content && (drawn = drawMainSign(b, slot.main, content, s0, s1, base))) break;
  }
  // The small sign under the canopy's edge: the name again, on a plate in the board's colours.
  const small = input.word?.trim() || text?.trim();
  if (slot.under && small && input.letters !== undefined && !b.far) {
    const u = underSign(slot.under, s0, s1, base, glyphLayout(small).width);
    if (u) {
      const o = slot.under.outM, clear = Math.abs(hexLuma(hex.ink) - hexLuma(hex.board)) > 0.2;
      b.box(u.a0, u.a1, o - SIGN_BAY.under.depthM, o, u.z0, u.z1, hex.board, look.lit, true);
      b.smallWord(small, u.a0, u.a1, (u.z0 + u.z1) / 2, o + 0.008, u.letterM, SIGN_BAY.under.letterMinM * 0.9, clear ? hex.ink : hexLuma(hex.board) < 0.35 ? '#f4f1ea' : '#2b2724', hex.board, input.letters);
    }
  }
  return drawn;
}

/** A front with no name to letter takes its trade's word, or an awning where the trade is unknown too (namelessFronts.ts).
 *  A quiet bay (another bay of the shop has its sign) and a vacant or unreadable front (neutral) are not nameless. */
export function namelessInput(input: RetailFrontInput): RetailFrontInput {
  if (!noEmptyBoardOn() || !namelessFrontsOn() || input.neutral || input.quietSign || input.signBay?.quiet || !unnamedBoard(input, chainLook(input))) return input;
  const dress = namelessDress(input.template, input.seed ?? '');
  return !dress ? input : 'word' in dress ? { ...input, word: dress.word } : input.awning ? input : { ...input, awning: dress.awning };
}
/** The name plate's height, how far under the first floor (its string course) and out from the wall it stands, its margin round the name and the letters' height (m). */
export const NAME_PLATE = { heightM: 0.37, downM: 0.17, outM: 0.05, padM: 0.24, letterM: 0.34 } as const;
/** A hotel's name over its house's own windows (hotelFront.ts): a plate as long as the name, its top under the first floor. */
function namePlate(b: Builder, input: RetailFrontInput, look: TemplateLook, s0: number, s1: number, floorZ: number): void {
  const word = input.word?.trim(), face = look.face && input.faces !== undefined ? { face: look.face, layer: input.faces + ['serif', 'condensed', 'script'].indexOf(look.face) } : undefined;
  const fit = word ? fitWord(word, s1 - s0 - NAME_PLATE.padM * 2, NAME_PLATE.letterM, face?.face, { keepFullMultiWord: 'oneWordToo' }) : null;
  if (!fit || b.far) return;
  const mid = (s0 + s1) / 2, half = fit.widthM / 2 + NAME_PLATE.padM, z1 = floorZ - NAME_PLATE.downM, z0 = z1 - NAME_PLATE.heightM, board = calibrateFasciaHex(look.fascia);
  b.slab(mid - half, mid + half, 0.005, NAME_PLATE.outM, z0, z1, board, 'bottom');
  b.word(fit.text, mid - half + 0.05, mid + half - 0.05, (z0 + z1) / 2, NAME_PLATE.outM + FRONT.letterOutM, NAME_PLATE.letterM, look.letters, board, look.lit, input.letters, face, 'oneWordToo');
}

export function retailFrontTris(input: RetailFrontInput, e: WallFrame, s0: number, s1: number, base: number, groundM: number): FrontTri[] {
  const out0 = frontTris(namelessInput(input), e, s0, s1, base, groundM);
  // Feedback dbe03a9d: parts of the front in one plane with another colour z-fought; the later one moves 4 mm out.
  const out = frontCoplanarOn() ? separateCoplanar(out0) : out0;
  // The near-room tier's rooms chunk carries the rooms and nothing else of the front.
  return input.roomTier === 'rooms' ? out.filter(t => t.tag === 'room') : out;
}

function frontTris(input: RetailFrontInput, e: WallFrame, s0: number, s1: number, base: number, groundM: number): FrontTri[] {
  if (input.signOnly && input.outM) e = { ...e, x0: e.x0 + e.nx * input.outM, y0: e.y0 + e.ny * input.outM };
  // Lane retail-real: a chain (retailChains.ts) draws its type's template under its own board and letter colours.
  const look0 = chainLook(input);
  // Round 7: the chain's measured brand style over its template (retailBrandStyles.ts).
  const brand = input.brand && retailBrandOn() && brandAccepted(input.brand) ? brandLook(input.brand) : undefined, look1: TemplateLook = brand ? { ...look0, ...brand } : look0;
  // Lane generic-refine-20261218 (glassName.ts, `?glassName=0` off): some independents letter their name on the glass.
  // A board on its own (signOnly) has no glass under it: its name stays on the board.
  const onGlass = look1.glassWord || input.signOnly ? null : glassNameFor(input.template, input.seed, { word: input.word, chain: !!(input.chain || brand || input.logo || input.board || input.span), fixed: look1.word !== 'name', spanM: s1 - s0 });
  const look: TemplateLook = onGlass ? { ...look1, glassWord: onGlass } : look1;
  if (s1 - s0 < (input.minSpanM ?? 1.2)) return [];
  const b = new Builder(e), far = !!input.far;
  b.far = far; if (input.board?.hues && !input.logo) b.hues = input.board.hues;
  // Lane retail-fit round 5: a historic pui draws its own front (or only its name) in the template's place.
  if (input.host) { historicPuiFront(b, input.host, input, s0, s1, base, base + Math.min(Math.max(2.8, groundM), 4.6), retailDoor(input, s0, s1)); return b.out; }
  // Clamp storefront top height below the 2nd-floor window sill line (groundM) so low ground storeys never cover upper sills.
  const effGroundM = Math.min(groundM < 2.8 ? Math.max(2.2, groundM) : Math.max(2.8, groundM), input.tall ? TALL_FRONT_MAX_M : FRONT_MAX_M);
  const slot = input.signBay;
  if (input.plate) { namePlate(b, input, look, s0, s1, base + effGroundM); return b.out; }
  const top = base + (slot ? groundM - SIGN_BAY.headGapM : effGroundM - FRONT.fasciaGapM), bottom = top - (slot ? SIGN_BAY.headM : FRONT.fasciaM);
  // Lane retail-real (coordinator 2026-11-15): a red-light front is lane R's window-front part (groundParts/
  // redLightFront.ts: glazed doors in a cream frame, kick panels, curtains, a lit red tube on the head), with no pui
  // fascia, riser or recessed door; `?retailReal=0` keeps round n's redGlow box.
  if (look.content === 'redGlow' && look.goods && input.goods !== undefined) {
    const n = Math.floor(hash01(input.seed + ":redLight") * 12);
    // Unaudited (no usable view): the audit's majority, no tube (21 of 27) and drawn curtains (17 of 27); one pand in
    // four gathered, so a run of windows is not uniform.
    const spec: RedLightFront = input.redLight ?? { ...(input.bays ? { doors: input.bays } : {}), tube: 'none', curtains: n % 4 === 1 ? 'gathered' : 'drawn' };
    // Not at 0: the kick panels, transom lights and dark rooms then lay in the wall's own plane and flickered with it on
    // every red-light house (notes 9a61e03a, c75f2445; 146 m2 within 120 m of Oudezijds Voorburgwal).
    drawRedLightFront(b, s0, s1, base, RED_LIGHT_LOOK.offWallM, spec);
    return b.out;
  }
  // Lane retail-bays-e (retailChainFront.ts, `?chainFronts=0` off): a chain read off its own fronts draws its frame, a
  // board flush with the posts (no cap standing out of the pier line), its riser height and its window vinyl.
  const cf = input.neutral ? undefined : chainFrontStyle(chainFrontKey(input));
  // A raised bay (input.sillM): the pui from its sill, its head under this front's own board (doorHead clamps the storey
  // to 2.8 m, so a short storey's glass ran up past the board).
  const floor = base + (input.sillM ?? 0);
  // Lane storefront-20261217 (frontTone.ts, class c): an unmeasured front whose template states no frame draws the
  // panorama-measured mix of pui paints, not one near-black timber; a chain keeps its own.
  const headAt = input.glass?.headM !== undefined ? base + input.glass.headM : undefined;
  const ownFrame = input.glass?.frame ?? input.frameHex, frame = ownFrame ?? input.paint ?? cf?.frame.hex ?? look.frame ?? (frontToneOn() && !input.chain && !brand ? measuredDefaultFrame(input.seed) : '#2b2724'), head = headAt ?? (input.sillM ? Math.max(floor + RAISED_FRONT.riserM + 0.3, Math.min(base + FRONT.doorHeadM, bottom - 0.15)) : doorHead(base, groundM)), puiTop = bottom - FRONT.beadM;
  const timber = ownFrame ?? (cf ? frame : look.surround ?? frame), riser = ownFrame ? shadeHex(ownFrame, 0.92) : cf?.glazing.riserHex ?? look.surround ?? shadeHex(frame, 1.12);
  const flush = cf?.fascia.mount === 'flush', boardOut = flush ? FRONT.frameOutM : FRONT.fasciaOutM;
  // Fascia board, a cornice cap over it (a step darker, standing further out) and a bead under it.
  // Round 3c (cost): each member draws the faces a rider sees (Builder.slab): the board and cap their front, underside
  // and the board's ends, the cap and bead their front and underside.
  // Lane retail-r2 (`board: 'frame'`): no lettered board; the head band in the pui's frame colour.
  const plainHead = look.board === 'frame';
  const own = input.board && !input.logo ? input.board : undefined;
  const rawBoard = own ? own.fascia : plainHead ? frame : input.paint && !input.logo ? input.paint : look.fascia;
  const board = calibrateFasciaHex(rawBoard);
  const cap = calibrateFasciaHex(own ? shadeHex(own.fascia, 0.85) : plainHead ? shadeHex(frame, 0.85) : input.paint && !input.logo ? shadeHex(input.paint, 0.85) : look.cap ?? shadeHex(board, 0.72));
  const ink = own ? own.letters : input.paint && !input.logo ? (hexLuma(input.paint) > 0.35 ? '#2b2724' : '#f4f1ea') : look.letters;
  const onWall = look.mount === 'wall', wallHex = input.wallHex ?? '#cfc6b4';
  // Lane r25-h (spanDoors.ts): a span member's street door: the board, cap and bead stop either side of its bay.
  const sd = input.spanDoor, pieces = frontPieces(s0, s1, sd && [sd.a0, sd.a1]);
  // A name on the glass leaves no blank board above it either (David 2026-12-22, Gymshark, Kalverstraat: "leaving space
  // for a sign when the text is now on the window").
  const unnamed = noEmptyBoardOn() && (unnamedBoard(input, look) || (!!onGlass && look.board !== 'frame' && look.mount !== 'wall'));
  for (const [pi, [p0, p1]] of pieces.entries()) {
    // Lane fb-shop-extent-20261213 (note 769be519 Wiel tot Wiel): at a span join end, suppress interior fascia end-caps
    // and cornice overhang so adjacent pands form one seamless continuous fascia run without vertical seams or z-fighting.
    const joinL = !!input.span?.joinStart && pi === 0;
    const joinR = !!input.span?.joinEnd && pi === pieces.length - 1;
    const cap0 = joinL ? p0 : p0 - 0.04, cap1 = joinR ? p1 : p1 + 0.04;
    if (slot) {
      b.slab(p0, p1, 0.01, FRONT.frameOutM, bottom, top, frame, 'bottom');
    } else if (onWall) {
      // Storefronts 2.0: architectural stone/lintel band + subtle pin-mount backing bar behind wall-mounted channel letters (FEBO, HEMA).
      // Lit as its letters are: their ground is this bar's own colour, and drew a lighter plate on it (David 2026-12-25 of HEMA).
      b.slab(p0, p1, 0.005, 0.04, bottom, top, shadeHex(wallHex, 0.94), 'bottom', false, look.lit);
      b.slab(p0, p1, 0.01, FRONT.capOutM * 0.65, top, top + FRONT.capM * 0.8, shadeHex(wallHex, 0.76), 'bottom');
    } else if (unnamed) {
      // `?noEmptyBoard=1` (note 4c8f913e): no name to letter, no board: the cap closes the pui's head instead, and the
      // band above it is plain wall, flush, so the shop cell's painted fascia behind (in the board's colour) is covered.
      b.slab(cap0, cap1, 0.01, FRONT.capOutM, bottom, bottom + FRONT.capM, cap, 'bottom');
      b.slab(cap0, cap1, 0.005, 0.02, bottom + FRONT.capM, top + FRONT.capM, input.bandInFrame ? frame : wallHex, 'bottom', false);
    } else {
      b.slab(p0, p1, 0.01, boardOut, bottom, top, board, 'bottom', { start: !joinL, end: !joinR }, look.lit);
      if (flush) b.slab(p0, p1, 0.01, boardOut, top, top + FRONT.capM, frame, 'bottom');
      else b.slab(cap0, cap1, 0.01, FRONT.capOutM, top, top + FRONT.capM, cap, 'bottom');
    }
    b.slab(p0, p1, 0.01, boardOut - 0.02, puiTop, bottom, frame, 'bottom');
  }
  if (input.bayHead) b.panel(s0, s1, -BAY_HEAD.backM, top, top + BAY_HEAD.upM, shadeHex(frame, 0.85));
  // Lane r25-d: a span member letters the board only where shopSpan.ts puts the whole run's middle.
  const word = input.span?.word === null ? undefined : input.chain ? input.chain.word : boardWord(look, input.word, input.ownWord);
  let [w0, w1] = input.span?.word ?? [s0, s1];
  // Lane r25-h: lettering that would cross the door bay keeps to the longer stretch of board beside it.
  if (sd && w0 < sd.a1 && w1 > sd.a0) [w0, w1] = ([[w0, Math.min(w1, sd.a0)], [Math.max(w0, sd.a1), w1]] as Array<[number, number]>).sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0];
  // Storefronts 2.0: enforce 0.22 m horizontal safe inset inside piers so long wordmarks never clip at the edge.
  const safeInset = Math.max(0.22, FRONT.postM);
  const availW = Math.max(0, (w1 - w0) - safeInset * 2);
  // The lettering this front draws on its board, along the wall (note 6a5d75e4: the blade keeps out of it, templateBladeAt).
  let drawnWord: [number, number] | null = null;
  // The name in the board's own letters: here, or after the glass below when no pane holds the whole name.
  const letterTheBoard = (keepWhole = !!input.ownWord) => {
    if (!word || availW <= 0.4) return;
    const face = look.face && input.faces !== undefined ? { face: look.face, layer: input.faces + ['serif', 'condensed', 'script'].indexOf(look.face) } : undefined;
    drawnWord = b.word(face?.face === 'script' && (look.word === 'name' || (input.ownWord && input.word)) ? titleCase(word) : word, w0 + safeInset, w1 - safeInset, (top + bottom) / 2, boardOut + FRONT.letterOutM, Math.min(face ? FRONT.fasciaM - 0.08 : MAX_LETTER_H, look.letterM === undefined ? Infinity : Math.max(look.letterM, minLetterH(face?.face))), ink, board, look.lit, input.letters, face, keepWhole);
  };
  if (slot) {
    // The building's own sign place shows the name even where the type would letter only its glass (books, fish).
    const named = word ?? (input.span?.word === null ? undefined : input.word?.trim() || undefined);
    if (!slot.quiet && (!unnamed || named)) drawnWord = signBaySigns(b, input, look, slot, named, { board: onWall ? '#f3f1ea' : board, ink: own || !onWall ? ink : look.letters }, s0, s1, base);
  } else if (onWall && word && availW > 0.4) {
    drawnWord = b.word(word, w0 + safeInset, w1 - safeInset, (top + bottom) / 2, 0.04 + FRONT.letterOutM, FRONT.fasciaM - 0.08, look.letters, shadeHex(wallHex, 0.94), look.lit, input.letters, undefined, !!input.ownWord);
  } else if (input.logo && input.span?.word !== null && availW > 0.3) {
    const box = (input.goods !== undefined || input.chain !== undefined) && input.logo.aspect < 1.6, chainBox = box && input.chain !== undefined;
    const hM = chainBox ? FRONT.fasciaM - 0.08 : box ? 0.85 : input.chain ? FRONT.fasciaM - 0.1 : FRONT.fasciaM - 0.12;
    // Lane shops-onesource-20261211: the quad keeps the logo's own aspect (a letterbox inside the board), as large as the
    // board allows. The old clamp to [0.45, 6.5] stretched the 31 logos wider than 6.5:1 (Cafecito 14.5, Het Zwarte
    // Fietsenplan 19.3, Burger King 7.8) up to 3x taller than drawn; between the bounds the size is as before.
    const aspect = Math.max(0.05, input.logo.aspect);
    const wM = Math.min(availW, hM * aspect), actualH = wM / aspect, mid = (w0 + w1) / 2;
    const z0 = (top + bottom) / 2 - actualH / 2;
    // `?signFlush=1` (signFlush.ts logoTint): a chain page's ground texels take the quad's tint, the board.
    b.textured(mid - wM / 2, mid + wM / 2, boardOut + FRONT.letterOutM + (box ? 0.025 : 0), z0, z0 + actualH, input.logo.layer, input.logo.rect, logoTint(board), look.lit);
    drawnWord = [mid - wM / 2, mid + wM / 2];
  } else if (word && !look.glassWord) letterTheBoard();
  if (input.signOnly) return b.out;
  const windows = look.content === 'redGlow';
  // End posts: the pui's frame against the neighbours, in the timber or the frame colour.
  // Lane r25-d: no post where a span member's front runs on into the next building's.
  if (!windows) { if (!input.span?.joinStart) b.fin(s0, s0 + FRONT.postM, 0, FRONT.frameOutM, floor, puiTop, timber); if (!input.span?.joinEnd) b.fin(s1 - FRONT.postM, s1, 0, FRONT.frameOutM, floor, puiTop, timber); }
  // Lane storefront-20261217 (note 68b4fcc9, Apotheek Overtoom; front-fit audit cover): the glass and doors keep a post's
  // width from a joined end too, so with no post there the bare wall showed between two members' glass. The join keeps
  // a post in the frame colour, a little shallower than an end post.
  if (!windows && frontFitOn()) { if (input.span?.joinStart) b.fin(s0, s0 + FRONT.postM, 0, FRONT.frameOutM - 0.02, floor, puiTop, frame); if (input.span?.joinEnd) b.fin(s1 - FRONT.postM, s1, 0, FRONT.frameOutM - 0.02, floor, puiTop, frame); }
  // Lane r25-h: the posts framing the door bay (up through the board's ends) and the house's door in it.
  if (sd && !windows) {
    b.fin(sd.a0 - FRONT.postM, sd.a0, 0, FRONT.frameOutM, base, top, timber);
    b.fin(sd.a1, sd.a1 + FRONT.postM, 0, FRONT.frameOutM, base, top, timber);
    houseDoor(b, sd, base, head, puiTop, top);
  }
  if (input.homeDoors && !windows) for (const [i, h] of input.homeDoors.entries()) {
    b.fin(h.a0 - HOME_DOOR.postM, h.a0, 0, FRONT.frameOutM - 0.02, base, puiTop, timber);
    b.fin(h.a1, h.a1 + HOME_DOOR.postM, 0, FRONT.frameOutM - 0.02, base, puiTop, timber);
    const hex = h.hex ?? homeDoorHex(`${input.seed}:home${i}`, timber), mid = (h.a0 + h.a1) / 2;
    if (h.porch) homePorch(b, h, hex, timber, base, puiTop);
    else if (h.leaves === 2) { homeDoorLeaf(b, h.a0, mid, hex, base, head, puiTop); homeDoorLeaf(b, mid, h.a1, hex, base, head, puiTop); }
    else homeDoorLeaf(b, h.a0, h.a1, hex, base, head, puiTop);
  }
  // The foot of the glass, on the riser.
  const zr = input.glass?.riserM !== undefined ? floor + input.glass.riserM : input.sillM ? floor + RAISED_FRONT.riserM : base + (cf ? Math.max(0.04, cf.glazing.riserM) : FRONT.riserM);
  const door = retailDoor(input, s0, s1), sliding = !!door && !input.sillM && chainStyleOf(input)?.door.kind === 'sliding' && door.a1 - door.a0 >= (input.door ? SLIDING_MIN_M : 0);
  if (door) {
    const d = door.depthM, { a0: d0, a1: d1 } = door;
    // The recess: reveals, soffit and a tiled step floor, the door at the back (the mesher cuts the wall over [d0, d1] x [base, head]).
    // Round 3b tone: the recess reads as a deep shadow in the photos, not a lit reveal.
    const rev = shadeHex(timber, 0.6);
    const r0 = d0 + 0.012, r1 = d1 - 0.012; // clear of the walls of the room that runs on behind the porch
    b.face([b.P(r0, -d, base), b.P(r0, 0, base), b.P(r0, 0, head), b.P(r0, -d, head)], b.N(1, 0, 0), rev, false, 0.58);
    b.face([b.P(r1, -d, base), b.P(r1, 0, base), b.P(r1, 0, head), b.P(r1, -d, head)], b.N(-1, 0, 0), rev, false, 0.58);
    // The room's floor runs out through the porch to the wall, a hand over the pavement (kitStep). The doorstep stands as high
    // and covers it; at the pavement's height that floor hung before the leaf's foot, over a gap (ride note 08727ce5).
    const step = base + 0.02 + (kitFront(input) && input.rooms?.length && shop3dInteriorsOn() ? kitStep(floor, zr) : 0);
    const open = kitDoor(input, b.e, d0, d1, step, head, d);
    // The porch's sides as the lit room beside it sees them.
    if (open && d > 0.2) for (const [a, n] of [[d0, -1], [d1, 1]] as const) b.face([b.P(a, -d, base), b.P(a, -0.02, base), b.P(a, -0.02, head), b.P(a, -d, head)], b.N(n, 0, 0), rev, false, 0.8);
    b.face([b.P(d0, -d, head), b.P(d1, -d, head), b.P(d1, 0, head), b.P(d0, 0, head)], [0, 0, -1], '#2a2622', false, 0.52);
    if (!sliding || step > base + 0.03) b.face([b.P(d0, -d, step), b.P(d1, -d, step), b.P(d1, 0, step), b.P(d0, 0, step)], [0, 0, 1], '#4a4540', false, 0.72);
    // The step's own face: its foot goes down to the pavement with the walls' (drapeRange), so no door hangs over a gap
    // where the shop's floor is higher than the street (Amsterdam Today, Damrak 88: 0.5 m).
    b.panel(d0, d1, 0, base, step, '#77736b');
    doorUnit(b, d0, d1, -d, step, head, frame, open, kitFront(input) ? DAY_GLASS : undefined, sliding);
    // Frame round the opening on the glass line, and the transom light over it.
    b.fin(d0 - FRONT.mullionM, d0, 0, FRONT.frameOutM - 0.02, base, puiTop, frame);
    b.fin(d1, d1 + FRONT.mullionM, 0, FRONT.frameOutM - 0.02, base, puiTop, frame);
  }
  // The glass either side of the door: riser, sill, glass to the transom bar, mullions, the transom lights above.
  const segs = retailWindowBays(input, s0, s1);
  // With the kit's lit rooms under them the transom lights are day glass: the street's pale sky in them, not a dark shop.
  const lightHex = input.glass?.lights ?? (kitFront(input) ? DAY_GLASS : glassTone('#424a50', 0.65));
  if (door && puiTop - head > 0.25) {
    b.panel(door.a0, door.a1, FRONT.contentOutM, head + FRONT.transomM, puiTop, lightHex, false, 0.76);
    b.slab(door.a0, door.a1, 0, FRONT.frameOutM - 0.03, head, head + FRONT.transomM, frame, 'bottom');
    if (input.tall) lightRails(b, door.a0, door.a1, head + FRONT.transomM, puiTop, frame);
  } else if (door && puiTop - head > 0.01) {
    // Close narrow header strip above the door so raw host brick never shows under the fascia bead.
    b.slab(door.a0, door.a1, 0, FRONT.frameOutM - 0.03, head, puiTop, frame, 'bottom');
  }
  const props = shopPropsFor(input.template, input.shopWord ?? input.chain?.shop ?? input.chain?.word ?? input.word);
  const recs: GoodsTileRec[] | undefined = look.goods && input.variety !== undefined && shopVarietyOn() ? [] : undefined;
  let paneAt = 0;
  // A chain's window divisions: its count of panes over all its glass, each 1.2 to 2.6 m wide.
  const glassM = segs.reduce((m, [a, c]) => m + Math.max(0, c - a), 0), ownPaneM = cf && !input.sillM ? Math.max(1.2, Math.min(2.6, glassM / cf.glazing.panes + 0.01)) : undefined;
  const doorHeadZ = head;
  for (const [bay, [c0, c1]] of segs.entries()) {
    const head = cf && !input.sillM ? Math.max(doorHeadZ, retailGlassSpan(input, base, groundM).z1) : doorHeadZ;
    if (c1 - c0 < 0.4) { if (c1 > c0) b.fin(c0, c1, 0, FRONT.frameOutM - 0.02, floor, puiTop, timber); continue; }
    // Lane shop-goods: every bay its own seed (pand and bay index), so no two windows of a front draw the same goods.
    const seed = baySeed(input.seed, bay);
    if (windows) { content(b, look, c0, c1, zr, puiTop - FRONT.headGapM, seed); continue; }
    const panes = Math.max(1, Math.ceil((c1 - c0) / (ownPaneM ?? paneMax(look, input)))), pw = (c1 - c0) / panes;
    const room3d = !!input.rooms?.includes(bay) && shop3dInteriorsOn(), room = room3d || !!input.rooms?.includes(bay) && !!props?.inside;
    const riserOut = props?.inside && !room ? INSIDE.riserOutM : 0.04;
    if (!shopUpgradesOn() || !drawTiledRiser(b, input.template, c0, c1, floor, zr, riserOut, input.seed)) {
      b.panel(c0, c1, riserOut, floor, zr, riser, false, 0.92);
    }
    b.slab(c0 - 0.02, c1 + 0.02, 0.01, FRONT.sillOutM + 0.02, zr - 0.05, zr, frame, 'top');
    const kitShell = oneRoomOn() ? roomShell(segs, k => !!input.rooms?.includes(k) && (segs[k][1] - segs[k][0]) >= 0.4, bay) : undefined;
    if (room3d && kitSlot(input, b.e, c0, c1, floor, head, kitShell, input.roomDepthM?.(kitShell?.r0 ?? c0, kitShell?.r1 ?? c1), zr)) {
      // `?roomKit=1`: the shared kit furnishes this bay (roomKit/slots.ts); neither tier draws triangles for it.
    } else if (room3d && input.roomTier === 'walls') {
      // The near-room tier: the bay keeps its pane (goods over a dark backing that closes the cut) until the rooms chunk
      // arrives and hides it.
      const from = b.out.length;
      if (paneGlassOn()) {
        // Lane storefront-20261217 (notes 417ac6d7, 0a3a94fa, ccd27292; David: "can we get rid of these flat blurry ones
        // entirely?"): a bay whose 3D room the rooms chunk draws shows glass until then, never a flat goods or parallax
        // picture; behind the room's space a dark back stays in the walls chunk, so the room dissolving in over the cut
        // (threeBuildingsBrowser.ts roomFadeOn) reads as the interior coming up behind the glass, never as a hole.
        glass(b, look.content === 'redGlow' || look.content === 'papered' ? { ...look, content: 'shelves' } : look, c0, c1, zr, head, seed);
        for (let i = from; i < b.out.length; i++) b.out[i].tag = 'pane';
        if (roomBackstopOn()) { const sh = openFrontEnds(oneRoomOn() ? roomShell(segs, k => !!input.rooms?.includes(k) && (segs[k][1] - segs[k][0]) >= 0.4, bay) : { r0: c0, r1: c1, sides: [true, true] as [boolean, boolean] }, input, bay); roomBackstop(b, input, sh.r0, sh.r1, sh.sides, floor, head, roomDepthOf(input, sh.r0, sh.r1) ?? ROOM.depthM); }
        else b.panel(c0, c1, -((roomDepthOf(input, c0, c1) ?? ROOM.depthM) + 0.03), zr, head, ROOM_BACKING_HEX, false, 0.9);
      } else {
        b.panel(c0, c1, 0.006, zr, head, ROOM_BACKING_HEX, false, 0.9);
        const paneFrom = b.out.length;
        fillPanes(b, look, input, c0, c1, zr, head, bay, panes, pw, seed, recs, true);
        if (cellPaneGoodsOn()) {
          const drawn = b.out.slice(paneFrom), luma = (hex: string) => { const n = parseInt(hex.slice(1), 16); return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255); };
          if (!drawn.some(t => t.layer !== undefined) && (!drawn.length || drawn.reduce((m, t) => m + luma(t.hex), 0) / drawn.length < CELL_PANE_LIT_MIN)) {
            b.out.length = paneFrom;
            b.panel(c0, c1, FRONT.contentOutM, zr, head, glassTone('#7d8a93', 0.42), false, 0.95);
          }
        }
        for (let i = from; i < b.out.length; i++) b.out[i].tag = 'pane';
      }
    } else if (room3d) {
      const from = b.out.length;
      const shell = oneRoomOn() ? openFrontEnds(roomShell(segs, k => !!input.rooms?.includes(k) && (segs[k][1] - segs[k][0]) >= 0.4, bay), input, bay) : undefined;
      shopRoom3d(b, input, c0, c1, floor, head, bay, shell, roomDepthOf(input, shell?.r0 ?? c0, shell?.r1 ?? c1));
      if (roomGlassOn()) roomGlazing(b, c0, c1, zr, head, `${input.seed}:bay${bay}`, frame);
      for (let i = from; i < b.out.length; i++) b.out[i].tag = 'room';
    } else if (room) {
      shopRoom(b, input.template, props!, c0, c1, floor, head, input.seed, bay);
    } else fillPanes(b, look, input, c0, c1, zr, head, bay, panes, pw, seed, recs);
    if (props?.inside && !room && !far) insideRelief(b, props, c0, c1, floor, head, input.seed, bay, look.lit);
    // The transom bar at the door head, the transom lights over it (dark warm glass with subtle AO).
    const hasLights = puiTop - head > 0.25;
    if (hasLights) {
      b.slab(c0, c1, 0.01, FRONT.frameOutM - 0.03, head, head + FRONT.transomM, frame, 'bottom');
      b.panel(c0, c1, FRONT.contentOutM, head + FRONT.transomM, puiTop, lightHex, false, 0.76);
      if (input.tall) lightRails(b, c0, c1, head + FRONT.transomM, puiTop, frame);
    } else if (puiTop - head > 0.01) {
      // Close narrow strip between window head and fascia bead so raw host brick never bleeds through.
      b.slab(c0, c1, 0.01, FRONT.frameOutM - 0.03, head, puiTop, frame, 'bottom');
    }
    // Storefronts 2.0: 3D mullions with side returns in near mode (skip in far mode for 12-tri coarse budget).
    if (!far) for (let k = 1; k < panes; k++) { const a = c0 + k * pw; b.fin(a - FRONT.mullionM / 2, a + FRONT.mullionM / 2, FRONT.contentOutM, FRONT.frameOutM - 0.03, zr, puiTop, frame); }
    // The chain's window vinyl on this bay's glass, in front of the goods and behind the mullions.
    // Panes count across the bays (vinyl `panes` index them modulo the chain's pane count).
    if (cf && !far) for (let k = 0; k < panes; k++, paneAt++) for (const v of cf.vinyl) {
      if (!v.words || !v.panes.includes(paneAt % Math.max(1, cf.glazing.panes))) continue;
      const w = pw * v.cover, mid = c0 + (k + 0.5) * pw, y0 = Math.max(zr + 0.02, floor + v.y0), y1 = Math.min(head - 0.02, floor + v.y1);
      if (y1 - y0 > 0.05) b.panel(mid - w / 2, mid + w / 2, FRONT.contentOutM + 0.03, y0, y1, v.hex);
      // `?vinylWords=0` off: the poster's words in its ink (ACTIE, 2e HALVE PRIJS), not a plain coloured sheet.
      if (y1 - y0 > 0.05 && v.words && v.text && v.ink !== v.hex && vinylWordsOn()) b.smallWord(v.text, mid - w / 2 + VINYL_WORD.padM, mid + w / 2 - VINYL_WORD.padM, (y0 + y1) / 2, FRONT.contentOutM + 0.033, Math.min(VINYL_WORD.maxM, (y1 - y0) * VINYL_WORD.share), VINYL_WORD.minM, v.ink, v.hex, input.letters);
    }
    // Generic storefront upgrades: noren / café curtains / frosted lower privacy bands behind mullions.
    if (shopUpgradesOn() && !far) drawWindowDressing(b, input.template, c0, c1, zr, head, panes, pw, seed, room3d);
    // Transom lights carry their own glazing bars (two per pane) on cafés and small-paned fronts.
    if (hasLights && look.paneM && !far) for (let k = 0; k < panes; k++) for (const t of [1 / 3, 2 / 3]) { const a = c0 + (k + t) * pw; b.panel(a - 0.02, a + 0.02, 0.055, head + FRONT.transomM, puiTop, frame); }
  }
  if (recs && look.goods) varyPanes(recs, door ? [[door.a0, door.a1]] : [], look.goods, input);
  // Lane retail-r2: the name on the glass of the widest pane (a restaurant's gilt letters, a salon's frosted film).
  // Pass 3 Lane K: never draw a duplicate glass/transom name when the main fascia already displays the shop name.
  if (look.glassWord && word && !drawnWord && !input.logo && !windows && !glassName(b, look, input, word, segs, zr, head)) letterTheBoard(true);
  const awning = slot ? undefined : input.photoAwning?.hex ?? input.awning ?? look.awning;
  if (awning && input.photoAwning) {
    // Its drop is measured; on a front lower than the photo's it is fixed higher, over the board whose name it carries.
    const A = input.photoAwning, z0 = Math.max(bottom - 0.05, base + AWNING_CLEAR_M + A.dropM + 0.18);
    if (!far) awningProbe.sink?.({ seed: input.seed, template: input.template, kind: 'photo', attachM: z0 - base, footM: z0 - A.dropM - 0.18 - base, rolled: false });
    for (const [a0, a1] of awningBays(s0, s1, A.bays)) b.letteredSlope(a0, a1, A, z0, input.letters);
  } else if (awning) {
    const round = MARKIES_TEMPLATES.has(input.template);
    for (const [p0, p1] of pieces) b.awning(round ? 'markies' : 'slope', input, p0, p1, base, bottom - (round ? 0.04 : 0.05), awning, round ? frame : undefined);
  }
  const bladeAt = look.blade && !slot ? templateBladeAt(door && door.a0 < (s0 + s1) / 2 ? 'start' : 'end', s0, s1, input.span, drawnWord) : null;
  if (shopUpgradesOn() && !far && !windows) {
    const doorPiece = door ? pieces.find(([a, c]) => door.a0 >= a && door.a1 <= c) ?? [s0, s1] : [s0, s1];
    if (MENUKAST_TEMPLATES.has(input.template)) drawMenukast(b, door, doorPiece[0], doorPiece[1], base, zr, head, frame);
    if (!onWall && !unnamed && !slot && SCONCE_TEMPLATES.has(input.template)) drawFasciaSconces(b, pieces, top, frame);
  }
  if (look.blade && bladeAt !== null) {
    const at = bladeAt;
    let [z0, z1] = templateBladeBand(top);
    // Keep perpendicular blade sign clear of the awning hood/slope below the fascia.
    if (awning && z0 < bottom + 0.02) {
      const shift = bottom + 0.02 - z0;
      z0 += shift;
      z1 = Math.min(top + FRONT.capM - TEMPLATE_BLADE.bracketM, z1 + shift);
    }
    if (z1 - z0 >= 0.3) {
      b.box(at - 0.025, at + 0.025, 0.05, 0.65, z1, z1 + TEMPLATE_BLADE.bracketM, '#2a2a2a', false, true);
      b.box(at - 0.045, at + 0.045, 0.16, 0.68, z0, z1, calibrateFasciaHex(look.blade), look.lit, true);
      if (look.bladeGlyph && input.letters !== undefined) for (const side of [1, -1] as const) b.sideGlyph(look.bladeGlyph, at + side * 0.047, side, 0.42, (z0 + z1) / 2, Math.min(0.42, (z1 - z0) * 0.76), input.letters, look.bladeInk ?? '#d0101b', calibrateFasciaHex(look.blade), look.lit);
    }
  }
  // homeDoors.ts: nothing of the shop's stands on the pavement before a home's door (De Nieuwe Boekhandel's A-board).
  const street = input.homeDoors?.length ? piecesBeside(s0, s1, input.homeDoors) : pieces;
  if (props?.outside) {
    const runs = street.flatMap(([p0, p1]) => door && door.a0 >= p0 && door.a1 <= p1 ? [[p0 + 0.1, door.a0 - 0.32], [door.a1 + 0.32, p1 - 0.1]] : [[p0 + 0.1, p1 - 0.1]] as Array<[number, number]>).filter(([r0, r1]) => r1 - r0 > 0.5) as Array<[number, number]>;
    const fleet = input.bike?.cls === 'rental' ? input.bike.fleetHex : undefined, frames = new Set<string>(BIKE_HEXES);
    const pave = paveTop(input, base);
    b.put(outsideProps(props, runs, input.seed, input.pavementM), q => [q[0], q[1], pave + q[2]], fleet ? hex => (frames.has(hex) ? fleet : hex) : undefined);
  } else if (!far) {
    const [p0, p1] = sd || input.homeDoors?.length ? [...street].sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0] : [s0, s1];
    pavement(b, look, p0, p1, paveTop(input, base), input.seed, door);
  }
  return b.out;
}

/** A raised bay's front (RetailFrontInput.sillM): the stall riser it stands on over its sill (the model's wall below the
 *  sill is the rest of the riser). */
export const RAISED_FRONT = { riserM: 0.12 } as const;

/** Lane r25-h (spanDoors.ts): how far a span member's house door stands back, and the opening the mesher cuts for it
 *  (the whole bay, up to the pui's top). */
export const HOUSE_DOOR = { recessM: 0.22, frameM: 0.08 } as const;
export function retailPuiTop(base: number, groundM: number): number {
  return base + Math.min(Math.max(2.8, groundM), 4.6) - FRONT.fasciaGapM - FRONT.fasciaM - FRONT.beadM;
}
export function houseDoorOpening(input: Pick<RetailFrontInput, 'spanDoor'>, base: number, groundM: number): { a0: number; a1: number; depthM: number; z1: number } | null {
  return input.spanDoor ? { a0: input.spanDoor.a0, a1: input.spanDoor.a1, depthM: HOUSE_DOOR.recessM, z1: retailPuiTop(base, groundM) } : null;
}
/**
 * A house's street door in a span's door bay [a0, a1]: the recess's reveals, soffit and step, an architrave and a
 * panelled leaf (the read colour) at its back up to the door head, the transom bar and a transom light over it to the
 * pui's top (Amsterdam's upstairs doors carry one: the JPH 132-144 row, Wiel tot Wiel), and the wall over the bay up to
 * the board's top where the fascia stops.
 */
function houseDoor(b: Builder, sd: NonNullable<RetailFrontInput['spanDoor']>, base: number, head: number, puiTop: number, top: number): void {
  const { a0, a1, hex } = sd, d = HOUSE_DOOR.recessM, f = HOUSE_DOOR.frameM, light = hexLuma(hex) > 0.4;
  const trim = light ? shadeHex(hex, 0.9) : '#e9e5dc', rev = shadeHex(sd.wallHex ?? '#8a6a58', 0.55);
  b.face([b.P(a0, -d, base), b.P(a0, 0, base), b.P(a0, 0, puiTop), b.P(a0, -d, puiTop)], b.N(1, 0, 0), rev);
  b.face([b.P(a1, -d, base), b.P(a1, 0, base), b.P(a1, 0, puiTop), b.P(a1, -d, puiTop)], b.N(-1, 0, 0), rev);
  b.face([b.P(a0, -d, puiTop), b.P(a1, -d, puiTop), b.P(a1, 0, puiTop), b.P(a0, 0, puiTop)], [0, 0, -1], '#2a2622');
  b.face([b.P(a0, -d, base + 0.02), b.P(a1, -d, base + 0.02), b.P(a1, 0, base + 0.02), b.P(a0, 0, base + 0.02)], [0, 0, 1], '#6d6a64');
  // The architrave round the leaf and the transom, then the leaf: a lower and an upper raised panel, a small light.
  b.panel(a0, a1, -d, base + 0.02, puiTop, trim);
  const l0 = a0 + f, l1 = a1 - f, lw = l1 - l0, lh = head - base - 0.04;
  b.panel(l0, l1, -d + 0.01, base + 0.02, head, hex);
  if (!b.far) {
    const raised = shadeHex(hex, light ? 0.93 : 1.18);
    b.panel(l0 + lw * 0.18, l1 - lw * 0.18, -d + 0.02, base + 0.02 + lh * 0.08, base + 0.02 + lh * 0.42, raised);
    b.panel(l0 + lw * 0.18, l1 - lw * 0.18, -d + 0.02, base + 0.02 + lh * 0.52, base + 0.02 + lh * 0.86, glassTone('#4a4642', 0.6));
  }
  if (puiTop - head > 0.25) {
    b.panel(l0, l1, -d + 0.01, head, head + FRONT.transomM, trim);
    b.panel(l0, l1, -d + 0.015, head + FRONT.transomM, puiTop - f, glassTone('#7f8b93', 0.5));
  }
  // The wall over the bay, where the fascia stops (the wall cut ends at the pui's top).
  b.panel(a0, a1, 0.006, puiTop, top + FRONT.capM, sd.wallHex ?? '#8a6a58');
}

/** The openings the mesher cuts for the homes' doors (the whole bay, up to the pui's top). */
export function homeDoorOpenings(input: Pick<RetailFrontInput, 'homeDoors'>, base: number, groundM: number): Array<{ a0: number; a1: number; depthM: number; z1: number }> {
  return (input.homeDoors ?? []).map(h => ({ a0: h.a0, a1: h.a1, depthM: porchForm(h.porch)?.depthM ?? HOUSE_DOOR.recessM, z1: retailPuiTop(base, groundM) }));
}
/** A home's door in the wall beside the shopfront: its top, under the ground storey's own. */
const wallDoorTop = (base: number, groundM: number) => Math.min(base + 2.95, retailPuiTop(base, groundM));
export function wallDoorOpenings(bays: readonly HomeBay[], base: number, groundM: number): Array<{ a0: number; a1: number; depthM: number; z1: number }> {
  return bays.map(h => ({ a0: h.a0, a1: h.a1, depthM: porchForm(h.porch)?.depthM ?? HOUSE_DOOR.recessM, z1: wallDoorTop(base, groundM) }));
}
/** The homes' doors beside a shopfront: the leaves in a pale stone or timber surround. */
export function wallDoorTris(bays: readonly HomeBay[], e: WallFrame, base: number, groundM: number, seed: string, far = false): FrontTri[] {
  const b = new Builder(e); b.far = far;
  const top = wallDoorTop(base, groundM), head = Math.min(base + FRONT.doorHeadM, top), stone = '#dcd6c8', p = HOME_DOOR.postM;
  for (const [i, h] of bays.entries()) {
    b.fin(h.a0 - p, h.a0, 0, 0.05, base, top, stone); b.fin(h.a1, h.a1 + p, 0, 0.05, base, top, stone);
    b.slab(h.a0 - p, h.a1 + p, 0, 0.06, top, top + 0.16, stone, 'bottom');
    const hex = h.hex ?? homeDoorHex(`${seed}:wall${i}`, '#23252a'), mid = (h.a0 + h.a1) / 2;
    if (h.porch) homePorch(b, h, hex, stone, base, top);
    else if (h.leaves === 2) { homeDoorLeaf(b, h.a0, mid, hex, base, head, top); homeDoorLeaf(b, mid, h.a1, hex, base, head, top); }
    else homeDoorLeaf(b, h.a0, h.a1, hex, base, head, top);
  }
  return b.out;
}
/** Rise and tread of a porch's stone steps (m). */
const PORCH_STEP = { riseM: 0.19, treadM: 0.24, firstM: 0.12 } as const;
/** A home's door set back in an open porch (homeDoors.ts porchForm): plastered sides, stone steps, and at the back the
 *  raised leaves or the dark of the stairwell. The sides show both ways, since a shop's room may run past them. */
function homePorch(b: Builder, h: HomeBay, hex: string, trim: string, base: number, top: number): void {
  const f = porchForm(h.porch)!, d = f.depthM, { a0, a1 } = h, { riseM, treadM, firstM } = PORCH_STEP, wall = '#b9b1a2';
  for (const [a, n] of [[a0, 1], [a1, -1]] as const) {
    const q: V3[] = [b.P(a, -d, base), b.P(a, 0, base), b.P(a, 0, top), b.P(a, -d, top)];
    b.face(q, b.N(n, 0, 0), wall, false, 0.62); b.face(q, b.N(-n, 0, 0), wall, false, 0.8);
  }
  b.face([b.P(a0, -d, base), b.P(a1, -d, base), b.P(a1, -d, top), b.P(a0, -d, top)], b.N(0, -1, 0), wall, false, 0.8);
  b.face([b.P(a0, -d, top), b.P(a1, -d, top), b.P(a1, 0, top), b.P(a0, 0, top)], [0, 0, -1], '#8f887a', false, 0.5);
  let z = base + 0.04, o = 0;
  b.panel(a0, a1, 0, base, z, '#7d7b75');
  for (let k = 0; k < f.steps && z + riseM < top - 0.2; k++) {
    const from = o; o = Math.max(-d, k ? o - treadM : -firstM);
    b.face([b.P(a0, o, z), b.P(a1, o, z), b.P(a1, from, z), b.P(a0, from, z)], [0, 0, 1], '#a5a196', false, 0.95 - 0.04 * k);
    b.panel(a0, a1, o, z, z + riseM, '#77746c', false, 0.9 - 0.05 * k);
    z += riseM;
  }
  b.face([b.P(a0, -d, z), b.P(a1, -d, z), b.P(a1, o, z), b.P(a0, o, z)], [0, 0, 1], '#8b8982', false, 0.8);
  if (!f.door) b.panel(a0, a1, -d + 0.01, z, top, '#2a2724');
  else {
    const w = (a1 - a0) / h.leaves, head = Math.min(z + 2.05, top - 0.05), light = hexLuma(hex) > 0.4;
    b.panel(a0, a1, -d + 0.01, z, top, shadeHex(hex, light ? 0.88 : 1.12));
    for (let k = 0; k < h.leaves; k++) {
      const l0 = a0 + w * k + 0.05, l1 = a0 + w * (k + 1) - 0.05, lw = l1 - l0, lh = head - z;
      b.panel(l0, l1, -d + 0.02, z + 0.02, head, hex);
      if (b.far) continue;
      b.panel(l0 + lw * 0.17, l1 - lw * 0.17, -d + 0.03, z + lh * 0.09, z + lh * 0.42, shadeHex(hex, light ? 0.93 : 1.09));
      b.panel(l0 + lw * 0.17, l1 - lw * 0.17, -d + 0.03, z + lh * 0.52, z + lh * 0.9, glassTone('#7f8b93', 0.4));
    }
    if (top - head > 0.2) b.panel(a0 + 0.05, a1 - 0.05, -d + 0.02, head + 0.05, top - 0.04, glassTone('#7f8b93', 0.5));
  }
  if (f.arch) {
    const line = archLine(a0, a1, top - Math.min(0.55, (a1 - a0) / 2), Math.min(0.55, (a1 - a0) / 2));
    for (let k = 1; k < line.length; k++) { const [x0, y0] = line[k - 1], [x1, y1] = line[k]; b.face([b.P(x0, 0.01, y0), b.P(x1, 0.01, y1), b.P(x1, 0.01, top), b.P(x0, 0.01, top)], b.N(0, 1, 0), trim); }
  }
}
/** One leaf of a home's street door over [a0, a1], as houseDoor draws a span's: set back in its reveals, on a stone
 *  threshold, two raised panels, a letterbox, and a fanlight up to the shopfront's top. The board above runs on. */
function homeDoorLeaf(b: Builder, a0: number, a1: number, hex: string, base: number, head: number, puiTop: number): void {
  const d = HOUSE_DOOR.recessM, f = 0.06, light = hexLuma(hex) > 0.4, rev = shadeHex(hex, 0.7), trim = shadeHex(hex, light ? 0.88 : 1.12);
  b.face([b.P(a0, -d, base), b.P(a0, 0, base), b.P(a0, 0, puiTop), b.P(a0, -d, puiTop)], b.N(1, 0, 0), rev, false, 0.7);
  b.face([b.P(a1, -d, base), b.P(a1, 0, base), b.P(a1, 0, puiTop), b.P(a1, -d, puiTop)], b.N(-1, 0, 0), rev, false, 0.7);
  b.face([b.P(a0, -d, puiTop), b.P(a1, -d, puiTop), b.P(a1, 0, puiTop), b.P(a0, 0, puiTop)], [0, 0, -1], '#2a2622', false, 0.6);
  b.face([b.P(a0, -d, base + 0.06), b.P(a1, -d, base + 0.06), b.P(a1, 0, base + 0.06), b.P(a0, 0, base + 0.06)], [0, 0, 1], '#8b8982');
  b.panel(a0, a1, 0, base, base + 0.06, '#7d7b75');
  b.panel(a0, a1, -d, base + 0.06, puiTop, trim);
  const l0 = a0 + f, l1 = a1 - f, lw = l1 - l0, z0 = base + 0.08, lh = head - z0;
  b.panel(l0, l1, -d + 0.01, z0, head, hex);
  if (!b.far) {
    const raised = shadeHex(hex, light ? 0.93 : 1.09);
    b.panel(l0 + lw * 0.17, l1 - lw * 0.17, -d + 0.02, z0 + lh * 0.07, z0 + lh * 0.4, raised);
    b.panel(l0 + lw * 0.17, l1 - lw * 0.17, -d + 0.02, z0 + lh * 0.5, z0 + lh * 0.92, raised);
    b.panel(l0 + lw * 0.3, l1 - lw * 0.3, -d + 0.03, z0 + lh * 0.435, z0 + lh * 0.465, '#b9b2a0');
  }
  if (puiTop - head > 0.25) b.panel(l0, l1, -d + 0.015, head + FRONT.transomM, puiTop - f, glassTone('#7f8b93', 0.5));
}

// ---------------------------------------------------------------------------------------------------------------------
// Lane ground-floor-20261116 (`?groundFloor=1`): the building draws its own ground floor from its GroundFloor record
// (groundFloor/types.ts): piers, plinth, the finish round the openings and their arched or flat heads, the reveals into
// the wall; the shop fills each `shop` opening (inset mode: glass, goods, props and door set back in the opening) and its
// sign goes where the record says (letters on the wall, a board in the opening, a fascia, a lightbox). The mesher cuts
// the wall over the whole ground storey of the front (threeBuildingMesh retailFrontOn), so this covers all of it.
// No record: retailFrontTris, unchanged.

/** The finish colours when the record states a material but no colour. */
/** The dark of a shopfront's frame, painted pui and plain fascia (blind round 1: the photos' fronts are dark). */
export const GF_DARK = '#2b2724';
export const GF_FINISH_HEX: Readonly<Record<GfFinish, string>> = { stone: '#c9c1ad', stucco: '#e6e1d4', brick: '#8a4f3c', 'painted-pui': GF_DARK };
/** How far piers stand proud of the finish, how deep openings are set in, by material (m). */
export const GF_DEPTH = { pierOutStone: 0.08, pierOutPui: 0.04, recessMasonry: 0.25, recessPui: 0.2, courseM: 0.42, channelM: 0.035, archSegments: 10 } as const;

/** The template's look under a chain's board and letter colours (lane retail-real), and (lane shopfront-feedback-
 *  20261123) the chain's own goods kind where the template shows goods: Bever's sports gear, Samsonite's cases. */
export function chainLook(input: Pick<RetailFrontInput, 'template' | 'chain'> & Partial<Pick<RetailFrontInput, 'seed' | 'neutral' | 'word' | 'shopWord' | 'brand' | 'logo' | 'paint' | 'board' | 'frameHex'>>): TemplateLook {
  const t = TEMPLATE_LOOKS[input.template];
  if (input.chain) {
    return { ...t, fascia: input.chain.fascia, letters: input.chain.letters, cap: undefined, word: undefined, face: undefined, ...(input.chain.goods && t.goods ? { goods: input.chain.goods } : {}) };
  }
  // P1 #10 (lane storefronts-boutique-20261219): vary Bestseller bookshops' palette per shop (stable by id) across
  // realistic Dutch bookshop colours; gated on frontToneOn() so the legacy template golden stays byte-identical off.
  if (input.template === 'bestseller' && !input.neutral && input.seed && frontToneOn()) {
    const p = bestsellerPaletteFor(input.seed);
    return { ...t, fascia: p.fascia, letters: p.letters, frame: p.frame };
  }
  if (!input.neutral && !input.brand && !input.logo && !input.paint && !input.board && !input.frameHex && input.seed) {
    const p = tradeScheme(input.template, input.seed, input.shopWord ?? input.word);
    if (p) return { ...t, fascia: p.fascia, letters: p.letters, frame: p.frame, ...(p.face ? { face: p.face } : {}) };
  }
  return t;
}
function frontLook(input: RetailFrontInput): TemplateLook {
  const look0 = chainLook(input);
  const brand = input.brand && retailBrandOn() && brandAccepted(input.brand) ? brandLook(input.brand) : undefined;
  return brand ? { ...look0, ...brand } : look0;
}
/** Lane shop-interiors-20261211 (shopCellRooms.ts): the store's pui colours for its painted shop cells, the same the
 *  template front draws (its timber/frame and its board), so one store reads as one front. */
export function storeCellLook(input: RetailFrontInput): { frame: string; band: string } {
  const look = frontLook(input), frame = input.frameHex ?? input.paint ?? look.frame ?? '#2b2724';
  return { frame: input.frameHex ?? look.surround ?? frame, band: input.chain?.fascia ?? input.board?.fascia ?? look.fascia };
}
/**
 * Lane shop-interiors-20261211 (shopCellRooms.ts): what fills a painted shop cell's glass [c0, c1] x [z0, z1] once its
 * wall is cut: in the walls tier plain dark shop glass on a dark backing, tagged 'pane' (hidden while the rooms chunk is
 * in); in the rooms tier (or with no tier) the store's 3D room from the storey's base, tagged 'room'.
 */
export function shopCellFillTris(input: RetailFrontInput, e: WallFrame, c0: number, c1: number, base: number, z0: number, z1: number, cell: number, shell?: { r0: number; r1: number; sides: [boolean, boolean] }, depthM?: number): FrontTri[] {
  if (kitSlot(input, e, c0, c1, base, z1, shell, depthM, z0)) return [];
  const b = new Builder(e);
  // The cell-room tier (shopCellRooms.ts): plain glass in the walls chunk ('cellpane'), the room in the cellrooms chunk
  // ('cellroom'); without the near-room tier the room stands in place ('room').
  if (input.roomTier === 'walls') {
    b.panel(c0, c1, -0.04, z0, z1, ROOM_BACKING_HEX, false, 0.9);
    // Lane storefront-20261217 (`?paneGlass`): the cell's room comes near; until then lit glass, no flat goods picture.
    if (paneGlassOn()) b.panel(c0, c1, -0.02, z0, z1, glassTone('#7d8a93', 0.42), false, 0.95);
    else if (cellPaneGoodsOn()) {
      // Lane shop-glass-20261212 (`?cellPaneGoods`, note bdf1d78b "why black?"): beyond the room tier the cell shows the
      // store's own painted goods, as its template bays do (fillPanes), on a lit glass where the store has none.
      const look = frontLook(input), from = b.out.length, panes = Math.max(1, Math.ceil((c1 - c0) / paneMax(look, input)));
      fillPanes(b, look, input, c0, c1, z0, z1, 100 + cell, panes, (c1 - c0) / panes, baySeed(input.seed, 100 + cell), undefined, true);
      // A look with no painted goods (a plate-glass chain, HEMA) fills the pane flat and dark: lit glass instead.
      const drawn = b.out.slice(from), luma = (hex: string) => { const n = parseInt(hex.slice(1), 16); return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255); };
      if (!drawn.some(t => t.layer !== undefined) && (!drawn.length || drawn.reduce((m, t) => m + luma(t.hex), 0) / drawn.length < CELL_PANE_LIT_MIN)) {
        b.out.length = from;
        b.panel(c0, c1, -0.02, z0, z1, glassTone('#7d8a93', 0.42), false, 0.95);
      }
    } else b.panel(c0, c1, -0.02, z0, z1, glassTone('#2a3036', 0.7), false, 0.95);
    for (const t of b.out) t.tag = 'cellpane';
    // The backstop stays in the walls chunk while the pane hides (roomBackstopOn): a missing cell room is a dark shop.
    if (roomBackstopOn()) roomBackstop(b, input, shell?.r0 ?? c0, shell?.r1 ?? c1, shell?.sides ?? [true, true], base, z1, depthM !== undefined && depthM < ROOM.depthM ? Math.max(ROOM_MIN_DEPTH_M, depthM) : ROOM.depthM);
  } else {
    shopRoom3d(b, input, c0, c1, base, z1, 100 + cell, shell, depthM);
    if (roomGlassOn()) roomGlazing(b, c0, c1, z0, z1, `${input.seed}:cell${cell}`, storeCellLook(input).frame);
    for (const t of b.out) t.tag = input.roomTier === 'rooms' ? 'cellroom' : 'room';
  }
  // Lane 2d-h (specRooms.ts SPEC_GLASS_TINT): a spec's pane keeps its glass colour, its room the colour's hue; painted
  // (layered) goods keep their own.
  if (input.glassTint) {
    const pane = input.roomTier === 'walls';
    for (const t of b.out) if (t.layer === undefined) t.hex = tintToward(t.hex, input.glassTint, pane ? SPEC_GLASS_TINT.pane : SPEC_GLASS_TINT.room, !pane);
  }
  return b.out;
}
/** The wall frame `d` metres further along its normal (negative: into the wall). */
function shifted(e: WallFrame, d: number): WallFrame { return { ...e, x0: e.x0 + e.nx * d, y0: e.y0 + e.ny * d }; }
/** canalhouseRecipes.archPoints (a circular arch through both springing points and the crown), right to left; copied
 *  here because that module pulls three and the landmark tools into the mesh worker. */
function archPoints(x: number, w: number, ys: number, rise: number, inset: number, segments: number): Array<[number, number]> {
  const radius = w * w / (8 * rise) + rise / 2, cy = ys + rise - radius, r = radius - inset, half = w / 2 - inset, out: Array<[number, number]> = [];
  for (let i = 0; i <= segments; i++) { const u = half - 2 * half * i / segments; out.push([x + w / 2 + u, cy + Math.sqrt(Math.max(0, r * r - u * u))]); }
  return out;
}
/** The arch over [a0, a1] springing at `spring` with `rise`, as points left to right. */
function archLine(a0: number, a1: number, spring: number, rise: number, n: number = GF_DEPTH.archSegments): Array<[number, number]> {
  if (rise <= 1e-3) return [[a0, spring], [a1, spring]];
  return archPoints(a0, a1 - a0, spring, rise, 0, n).reverse();
}

export type GroundFloorOpeningDrawn = { a0: number; a1: number; z0: number; spring: number; crown: number; head: GfHead; kind: GfOpeningKind };
/** The lowest an opening's head is pressed to (m over the sill line) to make room for the sign zone over it. */
export const GF_MIN_HEAD_M = 2.3;
/**
 * The band (m) the record's sign needs between the openings' heads and the storey top: a fascia's height, a line of wall
 * letters, a lightbox; else the 0.15 m lintel. Fix round 2 (blind round 2): the openings were scaled to fill the storey
 * to 0.15 m under its top, so where the read's heads stood near the mesher's ground storey a fascia, wall letters or a
 * lightbox had no room and the shop lost its name (De Slegte, Burger King, Manfield, Blokker).
 */
export function groundFloorSignBand(gf: GroundFloorDraw): number {
  if (gf.sign.kind === 'fascia' && !gf.fascia.inOpening) return Math.max(0.35, Math.min(gf.fascia.heightM ?? FRONT.fasciaM, 1.0)) + 0.12;
  if (gf.sign.kind === 'wall-letters') return 0.55;
  if (gf.sign.kind === 'lightbox') return 0.5;
  return 0.15;
}
/** The record's openings in wall metres: along [s0, s1], heights over `base`, scaled down to fit under `top` with the
 *  sign's band over the tallest head (never pressing a head under GF_MIN_HEAD_M). */
export function groundFloorOpenings(gf: GroundFloorDraw, s0: number, s1: number, base: number, top: number): GroundFloorOpeningDrawn[] {
  const W = s1 - s0, maxHead = Math.max(...gf.openings.map(o => o.headM)), room = top - base;
  const k = Math.min(1, Math.max(Math.min(GF_MIN_HEAD_M, room - 0.15), room - groundFloorSignBand(gf)) / Math.max(1e-3, maxHead));
  return gf.openings.map(o => {
    const a0 = s0 + o.a0 * W, a1 = s0 + o.a1 * W, z0 = base + o.sillM * k, crown = base + o.headM * k;
    const rise = Math.min(archRiseM(o.head, a1 - a0), Math.max(0, crown - z0 - 0.9));
    return { a0, a1, z0, spring: crown - rise, crown, head: rise > 1e-3 ? o.head : 'flat', kind: o.kind };
  });
}

/**
 * The ground floor of `gf` on the wall `e` over [s0, s1], ground storey [base, top], with the shop `input` in its
 * shop openings. Returns flat triangles in the sign layer, like retailFrontTris.
 */
/** Lane shop-host-fit: the least luma difference between a hosted board and its lettering (0..1). */
/** A ground-floor front's fascia overhangs its end piers by this much, so no end face shares a pier side's plane (m). */
export const GF_END_CLEAR_M = 0.006;
export const HOST_INK_CONTRAST = 0.35;

export function groundFloorFrontTris(input: RetailFrontInput, gf: GroundFloorDraw, e: WallFrame, s0: number, s1: number, base: number, top: number): FrontTri[] {
  const out = groundFloorTris(input, gf, e, s0, s1, base, top);
  return input.gfRooms && input.roomTier === 'rooms' ? out.filter(t => t.tag === 'room') : out;
}

function groundFloorTris(input: RetailFrontInput, gf: GroundFloorDraw, e: WallFrame, s0: number, s1: number, base: number, top: number): FrontTri[] {
  if (s1 - s0 < 1.2 || !gf.openings.length) return [];
  // Fix round (blind round 1, 5-5-3: bright painted fronts where the photos show dark recessed ones): the frame, a painted
  // pui and the fascia are dark unless the record (a confident read: groundFloor/read.ts), a photo-read frame colour or a
  // brand says otherwise; a template's own bright board and awning draw only for a chain or an accepted brand.
  const brandish = !input.neutral && (!!input.chain || (CHAIN_TEMPLATES as readonly string[]).includes(input.template) || !!(input.brand && retailBrandOn() && brandAccepted(input.brand)));
  // Lane shop-host-fit: a synthesised record says nothing about colour, so the dark default (made for photo reads) would
  // flatten every host front; it takes the tenant's measured paint / board / frame, else its template's look.
  const hosted = !!input.hostLook && !input.neutral, hostPaint = hosted ? input.frameHex ?? input.paint : undefined;
  const look0 = frontLook(input), look: TemplateLook = brandish || hosted ? look0 : { ...look0, awning: undefined, blade: undefined, lit: false }, b = new Builder(e);
  b.far = !!input.far; b.backs = true;
  const painted = gf.groundFinish.material === 'painted-pui';
  const finish = gf.groundFinish.hex ?? (gf.groundFinish.material === 'brick' && input.wallHex ? input.wallHex : painted ? input.frameHex ?? (hosted ? hostPaint ?? look.surround ?? look.frame : undefined) ?? GF_DARK : GF_FINISH_HEX[gf.groundFinish.material]);
  const masonry = !painted;
  const recess = masonry ? GF_DEPTH.recessMasonry : GF_DEPTH.recessPui;
  const frame = input.frameHex ?? (hosted ? hostPaint ?? look.frame : undefined) ?? (painted && gf.groundFinish.hex ? shadeHex(finish, 0.8) : GF_DARK);
  const ops = groundFloorOpenings(gf, s0, s1, base, top);
  const pierHex = (m: GfPier['material']) => m === 'iron' ? '#2b2d30' : m === 'brick' ? (gf.groundFinish.material === 'brick' ? finish : input.wallHex ?? GF_FINISH_HEX.brick) : m === 'timber' && masonry ? frame : finish;
  // Piers: proud of the finish (stone) or flush pilasters (a pui); rusticated stone in courses with channels between.
  const W = s1 - s0;
  for (const p of gf.piers) {
    const p0 = s0 + p.a0 * W, p1 = s0 + p.a1 * W, hex = pierHex(p.material), out = p.material === 'stone' || p.material === 'brick' ? GF_DEPTH.pierOutStone : GF_DEPTH.pierOutPui;
    if (p1 - p0 < 0.02) continue;
    if (p.rusticated) {
      b.panel(p0, p1, out - GF_DEPTH.channelM, base, top, shadeHex(hex, 0.78));
      for (let z = base; z < top - 0.05; z += GF_DEPTH.courseM) b.slab(p0 + 0.015, p1 - 0.015, out - GF_DEPTH.channelM, out, z + 0.03, Math.min(top, z + GF_DEPTH.courseM) - 0.01, hex, 'top');
      b.face([b.P(p0, 0, base), b.P(p0, out - GF_DEPTH.channelM, base), b.P(p0, out - GF_DEPTH.channelM, top), b.P(p0, 0, top)], b.N(-1, 0, 0), shadeHex(hex, 0.85));
      b.face([b.P(p1, 0, base), b.P(p1, out - GF_DEPTH.channelM, base), b.P(p1, out - GF_DEPTH.channelM, top), b.P(p1, 0, top)], b.N(1, 0, 0), shadeHex(hex, 0.85));
    } else {
      // Note 8d7fa6e3 round 2: a pier beside an opening runs its side back to the glass line as one face, in place of the
      // opening's reveal there, so no T-junction is left along the wall line to leak pinholes (dark dots after round 1).
      const abuts = ops.some(o => Math.abs(o.a0 - p1) < 1e-3 || Math.abs(o.a1 - p0) < 1e-3);
      b.fin(p0, p1, abuts ? -recess : 0, out, base, top, hex);
    }
  }
  // The finish over and under each opening: the spandrel to the storey top (following an arch), the stall under a sill.
  for (const o of ops) {
    const line = archLine(o.a0, o.a1, o.spring, o.crown - o.spring);
    for (let i = 1; i < line.length; i++) {
      const [x0, y0] = line[i - 1], [x1, y1] = line[i];
      b.face([b.P(x0, 0, y0), b.P(x1, 0, y1), b.P(x1, 0, top), b.P(x0, 0, top)], b.N(0, 1, 0), finish);
    }
    // Note 8d7fa6e3: the spandrel's crack-catcher (Builder.fin's back), over the head's crown to the storey top.
    if (!b.far) b.panel(o.a0, o.a1, -FIN_BACK_M, o.crown, top, shadeHex(finish, 0.6));
    if (o.z0 - base > 0.05) {
      b.panel(o.a0, o.a1, 0, base, o.z0, gf.plinth.kind !== 'none' ? shadeHex(finish, 0.82) : finish);
      b.slab(o.a0 - 0.03, o.a1 + 0.03, 0, FRONT.sillOutM + 0.02, o.z0 - 0.05, o.z0, masonry ? shadeHex(finish, 1.08) : frame, 'top');
    }
    // Reveals into the cut wall: both sides to the spring, the soffit or the arch's intrados, in the finish's shade.
    const rev = shadeHex(finish, 0.62);
    // A plain pier abutting the side draws that reveal itself (its side runs back to the glass line, above).
    const pierAt = (a: number, side: 0 | 1) => gf.piers.some(p => !p.rusticated && Math.abs(s0 + (side ? p.a0 : p.a1) * W - a) < 1e-3 && (p.a1 - p.a0) * W >= 0.02);
    if (!pierAt(o.a0, 0)) b.face([b.P(o.a0, -recess, o.z0), b.P(o.a0, 0, o.z0), b.P(o.a0, 0, o.spring), b.P(o.a0, -recess, o.spring)], b.N(1, 0, 0), rev);
    if (!pierAt(o.a1, 1)) b.face([b.P(o.a1, -recess, o.z0), b.P(o.a1, 0, o.z0), b.P(o.a1, 0, o.spring), b.P(o.a1, -recess, o.spring)], b.N(-1, 0, 0), rev);
    for (let i = 1; i < line.length; i++) {
      const [x0, y0] = line[i - 1], [x1, y1] = line[i], nx = y1 - y0, nz = -(x1 - x0), l = Math.hypot(nx, nz) || 1;
      const n = b.N(nx / l, 0, nz / l);
      b.face([b.P(x0, -recess, y0), b.P(x1, -recess, y1), b.P(x1, 0, y1), b.P(x0, 0, y0)], n, shadeHex(finish, 0.5));
    }
    // A plinth course under the opening's sill (the same course the piers carry).
  }
  if (gf.plinth.kind !== 'none' && gf.plinth.heightM > 0.05) {
    const h = Math.min(gf.plinth.heightM, top - base - 1), hex = gf.plinth.kind === 'rusticated' ? shadeHex(finish, 0.88) : shadeHex(finish, 0.8);
    for (const p of gf.piers) b.slab(s0 + p.a0 * W - 0.01, s0 + p.a1 * W + 0.01, 0, GF_DEPTH.pierOutStone + 0.03, base, base + h, hex, 'top', true);
  }
  // What fills each opening, set back in it.
  const back = shifted(e, -recess), bb = new Builder(back), props = shopPropsFor(input.template, input.shopWord ?? input.chain?.shop ?? input.chain?.word ?? input.word);
  const shops = ops.map((o, i) => ({ o, i })).filter(x => x.o.kind === 'shop');
  const signIdx = gf.sign.opening !== undefined && ops[gf.sign.opening] ? gf.sign.opening : shops.slice().sort((p, q) => (q.o.a1 - q.o.a0) - (p.o.a1 - p.o.a0))[0]?.i;
  const word = input.chain ? input.chain.word : boardWord(look, input.word, input.ownWord);
  const boardHex = gf.fascia.hex ?? (input.chain?.fascia ?? (brandish || hosted ? look.fascia : GF_DARK));
  const ink0 = input.chain?.letters ?? (hosted && input.board && !input.logo && gf.fascia.hex === input.board.fascia ? input.board.letters : brandish || hosted || gf.fascia.hex ? look.letters : '#efe9dc');
  // Lane shop-host-fit ride (Haarlemmerdijk: KOAD, Sara Beauty lettered cream on a measured pale board): a hosted board
  // keeps its name legible, near-black on a light board and cream on a dark one, when the ink would not contrast.
  const ink = hosted && Math.abs(hexLuma(ink0) - hexLuma(boardHex)) < HOST_INK_CONTRAST ? (hexLuma(boardHex) > 0.3 ? '#1d1d1b' : '#f4f1ea') : ink0;
  // A sign outside the openings that finds no room over them (a head the storey cannot press further) goes up as a board
  // in its opening instead, so the shop keeps its name (fix round 2); a read of no sign stays bare.
  const sgOut = signIdx !== undefined ? ops[signIdx] : undefined, crownMax = Math.max(...ops.map(o => o.crown));
  const outsideFits = gf.sign.kind === 'fascia' && !gf.fascia.inOpening ? top - 0.08 - Math.max(crownMax + 0.04, top - 0.08 - Math.min(gf.fascia.heightM ?? FRONT.fasciaM, 1.0)) >= 0.25
    : gf.sign.kind === 'wall-letters' ? !!sgOut && !!word && top - 0.16 - sgOut.crown >= 0.3
      : gf.sign.kind === 'lightbox' ? !!sgOut && Math.min(top - 0.06, sgOut.crown + 0.86) - (sgOut.crown + 0.06) >= 0.3 : false;
  const named = !!(word || input.logo);
  const inOpeningBoard = !outsideFits && (gf.sign.kind === 'board-in-opening' || (gf.sign.kind === 'fascia' && gf.fascia.inOpening)
    || (named && (gf.sign.kind === 'fascia' || gf.sign.kind === 'wall-letters' || gf.sign.kind === 'lightbox')));
  let drewInOpeningSign = false;
  const hasDoorOpening = ops.some(o => o.kind === 'door');
  const lightHex = input.glass?.lights ?? glassTone('#7f8b93', 0.5);
  // Lane shop-variety: the goods tiles of every shop opening, planned together with the front's doors.
  const recs: GoodsTileRec[] | undefined = look.goods && input.variety !== undefined && shopVarietyOn() ? [] : undefined;
  const doors: Array<[number, number]> = ops.filter(o => o.kind === 'door').map(o => [o.a0, o.a1]);
  for (const [i, o] of ops.entries()) {
    const w = o.a1 - o.a0;
    if (o.kind === 'door') {
      doorUnit(bb, o.a0 + 0.04, o.a1 - 0.04, 0, o.z0, Math.min(o.spring, o.z0 + FRONT.doorHeadM + 0.3), frame);
      if (o.spring - (o.z0 + FRONT.doorHeadM + 0.3) > 0.2) bb.panel(o.a0, o.a1, FRONT.contentOutM, o.z0 + FRONT.doorHeadM + 0.3, o.spring, lightHex);
    } else if (o.kind === 'passage') {
      bb.panel(o.a0, o.a1, -1.2, o.z0, o.spring, '#26272a');
      for (const [s, f] of [[o.a0, 1], [o.a1, -1]] as const) bb.face([bb.P(s, -1.2, o.z0), bb.P(s, 0, o.z0), bb.P(s, 0, o.spring), bb.P(s, -1.2, o.spring)], bb.N(f, 0, 0), '#3a3836');
    } else if (o.kind === 'blank') {
      bb.panel(o.a0, o.a1, 0, o.z0, o.spring, shadeHex(finish, 0.9));
    } else if (o.kind === 'window') {
      bb.panel(o.a0, o.a1, 0, o.z0, o.spring, glassTone('#5c6a73', 0.55));
      bb.panel(o.a0, o.a1, 0.004, o.spring - 0.06, o.spring, frame);
    } else {
      // A shop: riser, sill, panes, props behind the glass; a door at the seeded end when the record has no door of its own.
      const signHere = inOpeningBoard && i === signIdx;
      const boardH = signHere ? Math.min(gf.fascia.heightM ?? 0.55, Math.max(0.3, (o.spring - o.z0) * 0.18)) : 0;
      const glassTop = o.spring - boardH - (signHere ? 0.04 : 0);
      const zr = o.z0 + Math.min(FRONT.riserM, Math.max(0, glassTop - o.z0 - 1.2));
      const door = !hasDoorOpening && w >= 2.0 && look.content !== 'redGlow' ? retailDoor({ template: input.template, seed: `${input.seed}:${i}` }, o.a0 + 0.02, o.a1 - 0.02) : null;
      const segs: Array<[number, number]> = door ? [[o.a0 + 0.04, door.a0 - FRONT.mullionM], [door.a1 + FRONT.mullionM, o.a1 - 0.04]] : [[o.a0 + 0.04, o.a1 - 0.04]];
      if (door) {
        doors.push([door.a0, door.a1]);
        const dh = Math.min(glassTop, o.z0 + FRONT.doorHeadM);
        doorUnit(bb, door.a0, door.a1, 0, o.z0, dh, frame);
        if (glassTop - dh > 0.2) bb.panel(door.a0, door.a1, FRONT.contentOutM, dh, glassTop, lightHex);
      }
      bb.fin(o.a0, o.a0 + 0.04, 0, FRONT.frameOutM, o.z0, o.spring, frame);
      bb.fin(o.a1 - 0.04, o.a1, 0, FRONT.frameOutM, o.z0, o.spring, frame);
      for (const [bay, [c0, c1]] of segs.entries()) {
        if (c1 - c0 < 0.4) continue;
        const seed = baySeed(`${input.seed}:${i}`, bay), panes = Math.max(1, Math.ceil((c1 - c0) / paneMax(look, input))), pw = (c1 - c0) / panes;
        if (zr - o.z0 > 0.05) bb.panel(c0, c1, props?.inside ? INSIDE.riserOutM : 0.015, o.z0, zr, shadeHex(frame, 1.12));
        const room3d = !!input.gfRooms && look.content !== 'redGlow' && shop3dInteriorsOn(), from = bb.out.length;
        const kitShell = oneRoomOn() ? roomShell(segs, k => (segs[k][1] - segs[k][0]) >= 0.4, bay) : undefined;
        if (room3d && kitSlot(input, bb.e, c0, c1, o.z0, glassTop, kitShell, input.roomDepthM?.(kitShell?.r0 ?? c0, kitShell?.r1 ?? c1), zr)) { /* the shared kit's room (roomKit/slots.ts) */ }
        else if (room3d && input.roomTier !== 'walls') {
          const shell = oneRoomOn() ? roomShell(segs, k => (segs[k][1] - segs[k][0]) >= 0.4, bay) : undefined;
          shopRoom3d(bb, input, c0, c1, o.z0, glassTop, i * 4 + bay, shell, roomDepthOf(input, shell?.r0 ?? c0, shell?.r1 ?? c1));
          if (roomGlassOn()) roomGlazing(bb, c0, c1, zr, glassTop, `${seed}:gf`, frame);
          for (let k = from; k < bb.out.length; k++) bb.out[k].tag = 'room';
        } else if (look.content === 'redGlow') content(bb, look, c0, c1, zr, glassTop - FRONT.headGapM, seed);
        else if (room3d && paneGlassOn()) {
          // Lane storefront-20261217 (`?paneGlass`): glass until the room comes, before a dark back that stays.
          glass(bb, look, c0, c1, zr, glassTop, seed);
          for (let k = from; k < bb.out.length; k++) bb.out[k].tag = 'pane';
          bb.panel(c0, c1, -((roomDepthOf(input, c0, c1) ?? ROOM.depthM) + 0.03), zr, glassTop, ROOM_BACKING_HEX, false, 0.9);
        } else {
          fillPanes(bb, look, input, c0, c1, zr, glassTop, i * 4 + bay, panes, pw, seed, recs);
          if (room3d) for (let k = from; k < bb.out.length; k++) bb.out[k].tag = 'pane';
        }
        if (props?.inside && !room3d) insideRelief(bb, props, c0, c1, o.z0, glassTop, input.seed, i * 4 + bay, look.lit);
        for (let k = 1; k < panes; k++) { const a = c0 + k * pw; bb.panel(a - FRONT.mullionM / 2, a + FRONT.mullionM / 2, FRONT.frameOutM - 0.03, zr, glassTop, frame); }
      }
      if (signHere) {
        // The board inside the opening (The Sting's black board at the arch's springing; Scheltema's blue band).
        bb.slab(o.a0 + 0.04, o.a1 - 0.04, 0, FRONT.frameOutM, glassTop, o.spring, boardHex, 'bottom', false, look.lit);
        letterBoard(bb, input, look, word, o.a0 + 0.04, o.a1 - 0.04, glassTop, o.spring, FRONT.frameOutM + FRONT.letterOutM, ink, boardHex);
        drewInOpeningSign = true;
      }
      // An arched head's fanlight: dark glass under the arch, a transom bar on the springing line.
      if (o.crown - o.spring > 0.05) {
        const line = archLine(o.a0, o.a1, o.spring, o.crown - o.spring), mid = (o.a0 + o.a1) / 2;
        // Strips from the springing line up to the arch, wound like the spandrels (a fan of triangles drew half of
        // them back-facing: the red and grey quadrants of blind round 1).
        for (let k = 1; k < line.length; k++) { const [x0, y0] = line[k - 1], [x1, y1] = line[k]; bb.face([bb.P(x0, FRONT.contentOutM, o.spring), bb.P(x1, FRONT.contentOutM, o.spring), bb.P(x1, FRONT.contentOutM, y1), bb.P(x0, FRONT.contentOutM, y0)], bb.N(0, 1, 0), lightHex); }
        bb.slab(o.a0, o.a1, 0, FRONT.frameOutM - 0.03, o.spring - FRONT.transomM, o.spring, frame, 'bottom');
        for (const t of [1 / 3, 2 / 3]) { const ang = Math.PI * t, r = (o.a1 - o.a0) / 2; bb.face([bb.P(mid - 0.02, 0.05, o.spring), bb.P(mid + 0.02, 0.05, o.spring), bb.P(mid + r * Math.cos(ang) + 0.02, 0.05, o.spring + (o.crown - o.spring) * Math.sin(ang)), bb.P(mid + r * Math.cos(ang) - 0.02, 0.05, o.spring + (o.crown - o.spring) * Math.sin(ang))], bb.N(0, 1, 0), frame); }
      }
      const awning = input.awning ?? look.awning;
      if (awning && o.head === 'flat') b.awning('opening', input, o.a0, o.a1, base, o.spring + 0.05, awning);
    }
  }
  if (recs && look.goods) varyPanes(recs, doors, look.goods, input);
  // The sign outside the openings: a fascia band over them, letters on the wall, a lightbox.
  const sg = signIdx !== undefined ? ops[signIdx] : undefined;
  const crownTop = Math.max(...ops.map(o => o.crown));
  let drawnWord: [number, number] | null = null;
  if (!drewInOpeningSign && gf.sign.kind === 'fascia' && !gf.fascia.inOpening) {
    const h = Math.min(gf.fascia.heightM ?? FRONT.fasciaM, 1.0), z1 = top - 0.08, z0 = Math.max(crownTop + 0.04, z1 - h);
    if (z1 - z0 >= 0.25) {
      // Lane shops-ride-review (note 8d7fa6e3): the board's ends stand GF_END_CLEAR_M past the end piers' sides, which
      // shared their plane and flickered in dotted lines up the front's two outer posts.
      b.slab(s0 - GF_END_CLEAR_M, s1 + GF_END_CLEAR_M, 0.01, FRONT.fasciaOutM, z0, z1, boardHex, 'bottom', true, look.lit);
      drawnWord = letterBoard(b, input, look, word, s0 + 0.1, s1 - 0.1, z0, z1, FRONT.fasciaOutM + FRONT.letterOutM, ink, boardHex);
    }
  } else if (!drewInOpeningSign && gf.sign.kind === 'wall-letters' && sg && word) {
    const z0 = sg.crown + 0.08, z1 = top - 0.08;
    if (z1 - z0 >= 0.3) drawnWord = b.word(word, sg.a0, sg.a1, (z0 + z1) / 2, FRONT.letterOutM + 0.01, Math.min(0.7, z1 - z0 - 0.04), look.letters === boardHex ? ink : look.letters, finish, look.lit, input.letters);
  } else if (!drewInOpeningSign && gf.sign.kind === 'lightbox' && sg) {
    const z0 = sg.crown + 0.06, z1 = Math.min(top - 0.06, z0 + 0.8);
    if (z1 - z0 >= 0.3) {
      if (input.logo) {
        const hM = z1 - z0, wM = Math.min(sg.a1 - sg.a0, hM * input.logo.aspect), mid = (sg.a0 + sg.a1) / 2;
        b.textured(mid - wM / 2, mid + wM / 2, 0.12, z0, z0 + wM / input.logo.aspect, input.logo.layer, input.logo.rect, logoTint(boardHex), look.lit);
        drawnWord = [mid - wM / 2, mid + wM / 2];
      } else {
        const mid = (sg.a0 + sg.a1) / 2, wM = Math.min(sg.a1 - sg.a0, 3);
        b.box(mid - wM / 2, mid + wM / 2, 0, 0.12, z0, z1, boardHex, look.lit, true);
        drawnWord = letterBoard(b, input, look, word, mid - wM / 2, mid + wM / 2, z0, z1, 0.12 + FRONT.letterOutM, ink, boardHex);
      }
    }
  }
  if (gf.sign.blade || look.blade) {
    const piers = gf.piers.map(p => [s0 + p.a0 * W, s0 + p.a1 * W] as [number, number]).filter(([p0, p1]) => p1 - p0 >= 0.15);
    const clearOfWord = (a: number) => !drawnWord || a <= drawnWord[0] - 0.2 || a >= drawnWord[1] + 0.2;
    const clearPier = piers.find(([p0, p1]) => clearOfWord((p0 + p1) / 2));
    const at = clearPier ? (clearPier[0] + clearPier[1]) / 2 : templateBladeAt('start', s0, s1, input.span, drawnWord);
    if (at !== null) {
      const z = Math.min(top - 0.3, Math.max(base + 2.6, (sg?.spring ?? base + 3) - 0.2));
      const hex = look.blade ?? boardHex;
      b.box(at - 0.03, at + 0.03, 0.05, 0.85, z + 0.35, z + 0.4, '#2a2a2a', false, true);
      b.box(at - 0.05, at + 0.05, 0.25, 0.8, z - 0.25, z + 0.35, hex, look.lit, true);
      if (look.bladeGlyph && input.letters !== undefined) for (const side of [1, -1] as const) b.sideGlyph(look.bladeGlyph, at + side * 0.052, side, 0.52, z + 0.05, 0.44, input.letters, look.bladeInk ?? '#d0101b', hex, look.lit);
    }
  }
  // On the pavement: the template's props in front of each shop opening (clear of doors and sized to the pavement depth), else its pavement goods along the front.
  if (props?.outside) {
    const rawRuns = shops.map(({ o }) => [o.a0 + 0.1, o.a1 - 0.1] as [number, number]);
    const runs = clearDoorRuns(rawRuns, doors);
    const fleet = input.bike?.cls === 'rental' ? input.bike.fleetHex : undefined, frames = new Set<string>(BIKE_HEXES);
    const pave = paveTop(input, base);
    b.put(outsideProps(props, runs, input.seed, input.pavementM), q => [q[0], q[1], pave + q[2]], fleet ? hex => (frames.has(hex) ? fleet : hex) : undefined);
  } else pavement(b, look, s0, s1, paveTop(input, base), input.seed);
  return [...b.out, ...bb.out];
}

/** Subtract door clear-zones (`[d0 - padM, d1 + padM]`) from pavement prop runs so parked bikes and displays never block a doorway. */
export function clearDoorRuns(raw: readonly (readonly [number, number])[], doors: readonly (readonly [number, number])[], padM = 0.32, minRunM = 0.5): Array<[number, number]> {
  let runs: Array<[number, number]> = raw.map(([a, b]) => [a, b]);
  for (const [d0, d1] of doors) {
    const c0 = d0 - padM, c1 = d1 + padM;
    runs = runs.flatMap(([r0, r1]) => {
      if (c1 <= r0 || c0 >= r1) return [[r0, r1] as [number, number]];
      const out: Array<[number, number]> = [];
      if (c0 > r0) out.push([r0, c0]);
      if (c1 < r1) out.push([c1, r1]);
      return out;
    });
  }
  return runs.filter(([r0, r1]) => r1 - r0 > minRunM);
}

/** A logo or the name on a board over [a0, a1] x [z0, z1] at `o` out (the chain's logo when it has one). */
function letterBoard(b: Builder, input: RetailFrontInput, look: TemplateLook, word: string | undefined, a0: number, a1: number, z0: number, z1: number, o: number, ink: string, board: string): [number, number] | null {
  const h = z1 - z0;
  if (input.logo) {
    const hM = Math.min(h - 0.06, 0.9), wM = Math.min(a1 - a0 - 0.1, hM * input.logo.aspect), mid = (a0 + a1) / 2;
    if (wM > 0.1) {
      b.textured(mid - wM / 2, mid + wM / 2, o, (z0 + z1) / 2 - wM / input.logo.aspect / 2, (z0 + z1) / 2 + wM / input.logo.aspect / 2, input.logo.layer, input.logo.rect, logoTint(board), look.lit);
      return [mid - wM / 2, mid + wM / 2];
    }
  } else if (word) {
    const face = look.face && input.faces !== undefined ? { face: look.face, layer: input.faces + ['serif', 'condensed', 'script'].indexOf(look.face) } : undefined;
    return b.word(face?.face === 'script' && (look.word === 'name' || (input.ownWord && input.word)) ? titleCase(word) : word, a0 + 0.1, a1 - 0.1, (z0 + z1) / 2, o, Math.min(face ? h - 0.04 : MAX_LETTER_H, h - 0.04), ink, board, look.lit, input.letters, face);
  }
  return null;
}
