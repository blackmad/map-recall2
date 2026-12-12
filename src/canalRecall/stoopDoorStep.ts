/**
 * Stoops that meet their door (feedback 94a6ec37 "these stoops look wrong (they cover the door)" and 6b3aa469 "bad
 * stoops", Plantage/Entrepotdok, build eb7e2b0).
 *
 * The generic wall's door is painted in its cell (facadeOpenings.ts BAY_DOOR: its sill 24/340 of the ground storey, about
 * 0.24 m over the pavement). Two stoop paths stood in front of it as if it were a bel-etage door:
 *  - the dice 'stoop' (three 0.18 m slabs to 0.54 m, 1.2 m deep) and 'double-stoop' (a 0.75 m landing with side
 *    flights) of facadeExtras.ts hid the lower third of the door behind a stone block;
 *  - a spec-stated stoop (stoopExtra.ts, K-stoep #360) laid its landing at a bel-etage sill (0.9 m) in front of the
 *    painted door's lower part.
 * With the flag on (default), the dice stoops become the doorstep the painted door stands on (its own sill height, a
 * tread or two, no railing), and a stated stoop raises the door: a leaf in a white frame stands on the landing, over the
 * painted door, as the house rows' row-stoop draws it (facadeOrnaments.ts).
 *
 * Off switch: `?stoopDoor=0` (or STOOP_DOOR=0 in Node) draws both as before.
 */
import type { ExtraContext, ExtraSink } from './facadeExtraCore.js';
import { doorSpan, openingsOf, shadeHex } from './facadeOrnaments.js';

export const STOOP_DOOR_DEFAULT = true;

export function stoopDoorEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]stoopDoor=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? STOOP_DOOR_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page or process (a test may set `__canalRecallStoopDoor`). */
export function stoopDoorOn(): boolean {
  const g = globalThis as { __canalRecallStoopDoor?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallStoopDoor === 'boolean') return g.__canalRecallStoopDoor;
  return (cached ??= stoopDoorEnabled(g.location?.search ?? null, g.process?.env?.STOOP_DOOR ?? null));
}

export const DOOR_STEP = {
  /** One riser at most this tall; a painted sill under it draws no step (the paint already has one). */
  riseM: 0.18, minM: 0.08,
  /** The top tread's depth, and each lower tread's extra depth (m). */
  topM: 0.42, treadM: 0.28,
  /** Past the door leaf on each side (m). */
  sideM: 0.15,
  stone: '#cfc6b4',
} as const;

/**
 * The doorstep the painted door stands on: its top at the painted door's sill, so the whole leaf shows above it. A painted
 * sill under `DOOR_STEP.minM` gets none. True when drawn.
 */
export function doorStep(c: ExtraContext, s: ExtraSink): boolean {
  const d = doorSpan(c);
  if (!d || !c.groundLevel || c.shopfront) return false;
  const h = d.z0 - c.base;
  if (h < DOOR_STEP.minM) return false;
  const n = Math.max(1, Math.round(h / DOOR_STEP.riseM)), rise = h / n;
  const a0 = Math.max(0, d.x - d.hw - DOOR_STEP.sideM), a1 = Math.min(c.f.len, d.x + d.hw + DOOR_STEP.sideM);
  s.begin();
  for (let k = 0; k < n; k++) s.box(c.f, a0, a1, 0, DOOR_STEP.topM + (n - 1 - k) * DOOR_STEP.treadM, c.base + k * rise, c.base + (k + 1) * rise, DOOR_STEP.stone);
  return s.commit();
}

export const RAISED_DOOR = {
  /** The leaf and its frame stand this far proud of the wall, over the painted door (m). */
  out: 0.04, frameOut: 0.06, frameM: 0.1,
  /** Head room kept under the first floor (m). */
  headroomM: 0.3, minLeafM: 1.8,
  leaf: '#3b2f27', frame: '#f2efe6',
} as const;

/**
 * A stated stoop's door, raised onto its landing (top `landingZ`, absolute): a leaf the painted door's width and height
 * (kept under the first floor) in a white frame, over the painted door. False when the ground storey has no room for
 * a leaf of `RAISED_DOOR.minLeafM` above the landing.
 */
export function raisedDoor(c: ExtraContext, s: ExtraSink, landingZ: number): boolean {
  const d = doorSpan(c);
  if (!d) return false;
  const top = Math.min(landingZ + (d.z1 - d.z0), c.base + c.layout.groundM - RAISED_DOOR.headroomM);
  if (top - landingZ < RAISED_DOOR.minLeafM) return false;
  const F = RAISED_DOOR.frameM, l = d.x - d.hw, r = d.x + d.hw;
  s.begin();
  s.strip(c.f, l, r, RAISED_DOOR.out, landingZ, top, RAISED_DOOR.leaf);
  s.strip(c.f, l - F, l, RAISED_DOOR.frameOut, landingZ, top + F, RAISED_DOOR.frame);
  s.strip(c.f, r, r + F, RAISED_DOOR.frameOut, landingZ, top + F, RAISED_DOOR.frame);
  s.strip(c.f, l - F, r + F, RAISED_DOOR.frameOut, top, top + F, RAISED_DOOR.frame);
  // The painted door's head above the raised one would read as a second door: the wall closes it.
  if (d.z1 > top + F + 0.02) s.strip(c.f, l - F, r + F, RAISED_DOOR.out, top + F, d.z1 + 0.05, c.wallHex);
  return s.commit();
}

/**
 * `?stoops=1` (canalStoops.ts, round 3): the raised door is the door the house draws at the pavement, lifted onto the
 * landing. The blind read of round 2 saw a blank dark slab where the house without a stoop has a panelled leaf under a
 * fanlight. The painted door (bayTextures.ts `doorAt`, a 118 x 226 px leaf; `quietDoorAt` where the opening has no
 * fanlight) is redrawn in geometry at the same proportions:
 *  - its stone surround (14 px each side, 40 px over the head; 5 px for the quiet door);
 *  - the leaf in the wall's accent colour (the channel the painted leaf is tinted with);
 *  - the fanlight: a dark arch with three white glazing bars over the top 66 px (the quiet door: a glass light 9-45 px);
 *  - two raised panels (one on the quiet door) and the knob.
 * A ground storey too low for the whole door over the landing gives way at the fanlight first: the leaf under it keeps
 * `leafKeep` (0.9) of the painted leaf (or `RAISED_DOOR.minLeafM`), the fanlight shrinks into what is left, and below
 * `fanKeep` (0.6) of its painted height it is dropped and the leaf takes the whole height. The painted door's head and surround left above the raised one are closed in the wall colour.
 */
export const RAISED_DOOR_DESIGN = {
  /** The painted door in px (bayTextures doorAt): leaf, fanlight band, panels, surround; the quiet door's light. */
  w: 118, h: 226, fan: 66, fanCentre: 52, fanR: 38, panels: [[86, 142], [152, 208]] as const, panelInset: 16,
  surround: 14, surroundTop: 40, quietSurround: 5, quietLight: [9, 45] as const, quietPanel: [66, 16] as const,
  /** The fanlight shrinks to `fanKeep` of its painted height before it goes; the leaf under it keeps `leafKeep` of the
   *  painted leaf (or RAISED_DOOR.minLeafM). */
  fanKeep: 0.6, leafKeep: 0.9, panelShade: 0.7,
  surroundHex: '#d9d4c7', quietSurroundHex: '#c9c7be', glass: '#3b4a51', bar: '#e9e3d4', barM: 0.022, knob: '#ffd166',
  /** Triangles it can take (a fanlit door ~70), granted on top of the stoop's allowance. */
  tris: 96,
} as const;

/** The raised door's span over a landing (absolute z): the painted door's height, kept under the first floor, and no
 *  wider than the painted door's proportions allow at that height (`hw`; round 4: Keizersgracht 640's 1.26 m painted
 *  door over a 1.8 m leaf read garage-scale); null when no `RAISED_DOOR.minLeafM` leaf fits. */
export function raisedDoorSpan(c: ExtraContext, landingZ: number): { z0: number; z1: number; hw: number } | null {
  const d = doorSpan({ ...c, doorAt: undefined });
  if (!d) return null;
  const top = Math.min(landingZ + d.z1 - d.z0, c.base + c.layout.groundM - RAISED_DOOR.headroomM);
  const H = top - landingZ, K = RAISED_DOOR_DESIGN;
  return H < RAISED_DOOR.minLeafM ? null : { z0: landingZ, z1: top, hw: Math.min(d.hw, (H * K.w / K.h) / 2) };
}

export function raisedDoorDesigned(c: ExtraContext, s: ExtraSink, landingZ: number): boolean {
  const d = doorSpan({ ...c, doorAt: undefined }), span = raisedDoorSpan(c, landingZ);
  if (!d || !span) return false;
  const K = RAISED_DOOR_DESIGN, doorH = d.z1 - d.z0, W = 2 * span.hw, l = d.x - span.hw, r = d.x + span.hw;
  const top = span.z1, H = top - landingZ;
  const fanlit = openingsOf(c).door.fanlight;
  // The fanlight at its painted size; it goes first when the leaf under it would be shorter than the painted leaf under
  // the painted fanlight (or RAISED_DOOR.minLeafM, if that is less).
  const psz = doorH / K.h, paintedFan = K.fan * psz, leafMin = Math.min(RAISED_DOOR.minLeafM, K.leafKeep * (doorH - paintedFan));
  const fanH = Math.min(paintedFan, H - leafMin), fan = fanlit && fanH >= K.fanKeep * paintedFan - 1e-9;
  const sx = W / K.w, x = (px: number) => l + px * sx;
  // Leaf px (from the painted door's top) onto the leaf: under the fanlight's band when there is one, else the whole.
  const p0 = fanlit ? K.fan : 0, leafTop = fan ? top - fanH : top;
  const lz = (px: number) => leafTop - ((px - p0) / (K.h - p0)) * (leafTop - landingZ);
  const leaf = c.accentHex || '#ffffff', panel = shadeHex(leaf, K.panelShade);
  // The painted door's own surround and head as painted at the pavement, closed in the wall colour above the raised one.
  const sur = (fanlit ? K.surround : K.quietSurround) * sx, surTop = (fanlit ? K.surroundTop : K.quietSurround) * psz;
  s.begin();
  // The raised surround at the raised door's own scale; the painted door and its surround closed in the wall colour from
  // the landing up behind it (the raised door can be narrower and lower).
  const rTop = top + (fanlit ? K.surroundTop : K.quietSurround) * sx, psur = (fanlit ? K.surround : K.quietSurround) * (2 * d.hw / K.w);
  s.strip(c.f, d.x - d.hw - psur, d.x + d.hw + psur, 0.03, landingZ, Math.max(rTop, d.z1 + surTop) + 0.02, c.wallHex);
  s.strip(c.f, l - sur, r + sur, 0.07, landingZ, rTop, fanlit ? K.surroundHex : K.quietSurroundHex);
  s.strip(c.f, l, r, 0.08, landingZ, top, leaf);
  if (fan) {
    // The arch over its band: a fan of quads from the centre, the band below it, three bars from the band's middle.
    const fz = fanH / K.fan, cx = (l + r) / 2, cz = top - K.fanCentre * fz, R = K.fanR * sx, Rz = K.fanR * fz, n = 8, zb = top - fanH;
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n;
      s.wallQuad(c.f, [[cx, cz], [cx + R * Math.cos(a0), cz + Rz * Math.sin(a0)], [cx + R * Math.cos(a1), cz + Rz * Math.sin(a1)], [cx, cz]], 0.09, K.glass);
    }
    s.strip(c.f, cx - R, cx + R, 0.09, zb, cz, K.glass);
    for (let i = 1; i < 4; i++) {
      const ang = Math.PI * i / 4, tx = cx + 0.9 * R * Math.cos(ang), tz = zb + 0.9 * (cz + Rz * Math.sin(ang) - zb), dx = tx - cx, dz = tz - zb, L = Math.hypot(dx, dz) || 1, w = K.barM / 2;
      s.wallQuad(c.f, [[cx - dz / L * w, zb + dx / L * w], [tx - dz / L * w, tz + dx / L * w], [tx + dz / L * w, tz - dx / L * w], [cx + dz / L * w, zb - dx / L * w]], 0.095, K.bar);
    }
  }
  const panels: ReadonlyArray<readonly [number, number]> = fanlit ? K.panels : [[K.quietPanel[0], K.h - K.quietPanel[1]]];
  const k = (leafTop - landingZ) / (K.h - p0);
  for (const [q0, q1] of panels) {
    s.strip(c.f, x(K.panelInset), x(K.w - K.panelInset), 0.085, lz(q1), lz(q0), panel);
    s.strip(c.f, x(K.panelInset + 4), x(K.w - K.panelInset - 4), 0.09, lz(q1) + 4 * k, lz(q0) - 4 * k, leaf);
  }
  if (!fanlit) s.strip(c.f, x(8), x(K.w - 8), 0.09, lz(K.quietLight[1]), lz(K.quietLight[0]), K.glass);
  s.strip(c.f, x(K.w - 26), x(K.w - 18), 0.1, lz(K.h * 0.55) - 0.04, lz(K.h * 0.55) + 0.04, K.knob);
  return s.commit();
}
