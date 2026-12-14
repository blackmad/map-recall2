// Storefronts 2.0: Universal Custom-Geometry Window Fitting (ShopAperture -> Parallax Interior + Aperture-Safe Signage).
//
// Builds arch/polygon-clipped 2-triangle (flat) or 8-12-triangle (round/segmental/pointed/polygon) parallax interior
// geometry inset `-0.012 m` BEHIND custom 3D host mullions & stone archivolts so custom architecture always sits proud
// in front of the 3D interior. Outputs CityLook-compatible vertex arrays so every custom window shares the exact same
// ShopRoomAtlas + shopInteriorGlsl.ts shader as extruded buildings.
import { encodeShopRoomAccent, roomFamilyForTemplate, SHOP_ROOM_WARMTH, shopRoomCell, type ShopRoomFamily } from '../look/shopRoomAtlas.js';
import { BAY_LAYER_COUNT } from '../bayLook.js';
import { glyphLayout, logoFor } from '../retailLogos.js';
import type { RetailTemplate } from '../retailTemplates.js';
import { logoTint, wordColours } from '../signFlush.js';
import type { FitHead, ShopAperture } from './types.js';

/** Offset proud of opaque host glass (metres): +12 mm sits cleanly in front of opaque GLB glass while staying well behind 50–90 mm 3D mullions/archivolts. */
export const APERTURE_INSET_M = 0.012;
const FLAT_LAYER = BAY_LAYER_COUNT + 3;

export type ApertureGeometryData = {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  layers: Uint8Array;
  tints: Uint8Array;
  accents: Uint8Array;
  hidden: Uint8Array;
  indices: Uint32Array;
  triangles: number;
};

export type ApertureSignChoice =
  | { kind: 'none' }
  | { kind: 'tympanum'; text: string; ink: string; bg: string; vM: number }
  | { kind: 'glass-letters'; text: string; ink: string; vM: number; heightM: number }
  | { kind: 'interior-hung'; text: string; ink: string; bg: string; vM: number; depthM: number };

/**
 * Choose aperture-safe signage strictly from the opening's geometry (never pastes an exterior slab fascia onto a GLB).
 * Only the primary/widest bay of a tenant run receives signage (`isPrimary = true`); neighbouring bays stay unlettered.
 */
export function chooseApertureSign(
  op: ShopAperture,
  tenant: { name?: string; ink?: string; bg?: string; isPrimary?: boolean },
): ApertureSignChoice {
  if (!tenant.isPrimary || !tenant.name || !tenant.name.trim()) return { kind: 'none' };
  const text = tenant.name.trim();
  const ink = tenant.ink ?? '#f2ede2';
  const bg = tenant.bg ?? '#222428';
  const h = op.crownM - op.sillM;
  const springH = Math.max(0.6, op.springM - op.sillM);
  if (op.head === 'round' || op.head === 'segmental' || op.head === 'pointed') {
    if (op.crownM - op.springM >= 0.35 && op.widthM >= 1.4) {
      return { kind: 'tympanum', text, ink, bg, vM: springH };
    }
    return { kind: 'glass-letters', text, ink, vM: springH * 0.62, heightM: Math.min(0.32, op.widthM * 0.14) };
  }
  if (h >= 2.4 && op.widthM >= 1.8) {
    return { kind: 'interior-hung', text, ink, bg, vM: Math.min(h - 0.30, h * 0.88), depthM: -0.15 };
  }
  return { kind: 'glass-letters', text, ink, vM: h * 0.68, heightM: Math.min(0.28, op.widthM * 0.14) };
}

/** Compute the 2D outline polygon (in local u in [-w/2, w/2], v in [0, h]) for any ShopAperture head shape. */
export function apertureOutline2D(op: ShopAperture, archSegs = 8): [number, number][] {
  if (op.head === 'polygon' && op.outline2D && op.outline2D.length >= 3) {
    return op.outline2D.map(([u, v]) => [u, v]);
  }
  const hw = op.widthM / 2;
  const h = Math.max(0.2, op.crownM - op.sillM);
  const sp = Math.max(0.1, Math.min(h, op.springM - op.sillM));
  const rise = Math.max(0, h - sp);

  if (op.head === 'flat' || rise < 0.04) {
    return [[-hw, 0], [hw, 0], [hw, h], [-hw, h]];
  }

  const pts: [number, number][] = [[-hw, 0], [hw, 0]];
  if (sp > 0.02) pts.push([hw, sp]);
  const n = Math.max(4, archSegs);
  for (let i = 1; i < n; i++) {
    const t = i / n; // 0 (right) -> 1 (left)
    const ang = t * Math.PI;
    const u = Math.cos(ang) * hw;
    let v: number;
    if (op.head === 'pointed') {
      // Gothic / pointed arch: sharper apex at u = 0
      const s = 1 - Math.abs(u / hw);
      v = sp + rise * Math.pow(Math.max(0, s), 0.65);
    } else {
      // Round or segmental elliptical arc
      v = sp + rise * Math.sin(ang);
    }
    pts.push([u, v]);
  }
  if (sp > 0.02) pts.push([-hw, sp]);
  return pts;
}

function parseHexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export type ApertureItem = {
  op: ShopAperture;
  template?: string;
  family?: ShopRoomFamily;
  tintHex?: string;
  /** Optional aperture-safe signage (only emitted when `isPrimary` is true). */
  sign?: { name?: string; ink?: string; bg?: string; isPrimary?: boolean };
};

/**
 * Build CityLook-compatible parallax interior + aperture-safe signage geometry for custom-window apertures in model space (Y-up).
 * Both parallax interiors (ShopRoomAtlas) and glyph signage (retailLogoLayer) share the exact same DataArrayTexture -> 1 batched draw call!
 */
export function buildApertureGeometry(
  items: ReadonlyArray<ApertureItem>,
  shopRoomLayerBase: number,
  insetM: number = APERTURE_INSET_M,
  letterLayer?: number,
): ApertureGeometryData {
  const pos: number[] = [];
  const nrm: number[] = [];
  const uv: number[] = [];
  const lay: number[] = [];
  const tnt: number[] = [];
  const acc: number[] = [];
  const idx: number[] = [];

  const pushQuad = (
    op: ShopAperture,
    u0: number, u1: number, v0: number, v1: number, outM: number,
    layer: number, rect: readonly [number, number, number, number],
    tintRgb: [number, number, number], accRgb: [number, number, number], ao = 248,
  ) => {
    const [bx, by, bz] = op.base;
    const [nx, nz] = op.n;
    const [tx, tz] = op.t;
    const baseVert = pos.length / 3;
    const pts: Array<[number, number, number, number]> = [
      [u0, v0, rect[0], rect[1]],
      [u1, v0, rect[2], rect[1]],
      [u1, v1, rect[2], rect[3]],
      [u0, v1, rect[0], rect[3]],
    ];
    for (const [uM, vM, su, sv] of pts) {
      pos.push(bx + tx * uM + nx * outM, by + vM, bz + tz * uM + nz * outM);
      nrm.push(nx, 0, nz);
      uv.push(su, sv);
      lay.push(layer);
      tnt.push(tintRgb[0], tintRgb[1], tintRgb[2], ao);
      acc.push(accRgb[0], accRgb[1], accRgb[2], 255);
    }
    const ux = (u1 - u0) * tx, uz = (u1 - u0) * tz;
    const wy = v1 - v0;
    // cross((ux, 0, uz), (0, wy, 0)) = (-uz * wy, 0, ux * wy)
    const flip = (-uz * wy) * nx + (ux * wy) * nz < 0;
    if (flip) idx.push(baseVert, baseVert + 2, baseVert + 1, baseVert, baseVert + 3, baseVert + 2);
    else idx.push(baseVert, baseVert + 1, baseVert + 2, baseVert, baseVert + 2, baseVert + 3);
  };

  for (const item of items) {
    const { op } = item;
    const poly = apertureOutline2D(op, op.head === 'flat' ? 1 : 8);
    if (poly.length < 3) continue;

    const fam = item.family ?? roomFamilyForTemplate(item.template ?? 'boutique');
    const { page, sub } = shopRoomCell(fam);
    const layer = shopRoomLayerBase + page;
    const h = Math.max(0.2, op.crownM - op.sillM);
    const hw = Math.max(0.1, op.widthM / 2);
    const aspect = op.widthM / h;
    const encHex = encodeShopRoomAccent(sub, aspect, SHOP_ROOM_WARMTH[fam]);
    const [ar, ag, ab] = parseHexRgb(encHex);
    const [tr, tg, tb] = parseHexRgb(item.tintHex ?? '#ffffff');

    const [bx, by, bz] = op.base;
    const [nx, nz] = op.n;
    const [tx, tz] = op.t;
    const baseVert = pos.length / 3;

    // Emit vertices along the exact clipped aperture boundary (flat = 4 verts / 2 tris; arch = 10-12 verts / 8-10 tris)
    for (const [uM, vM] of poly) {
      const px = bx + tx * uM + nx * insetM;
      const py = by + vM;
      const pz = bz + tz * uM + nz * insetM;
      pos.push(px, py, pz);
      nrm.push(nx, 0, nz);
      uv.push(Math.max(0, Math.min(1, (uM + hw) / (2 * hw))), Math.max(0, Math.min(1, vM / h)));
      lay.push(layer);
      const ao = vM > h * 0.85 ? 210 : 248;
      tnt.push(tr, tg, tb, ao);
      acc.push(ar, ag, ab, 255);
    }

    const p0x = pos[baseVert * 3], p0y = pos[baseVert * 3 + 1], p0z = pos[baseVert * 3 + 2];
    const p1x = pos[(baseVert + 1) * 3], p1y = pos[(baseVert + 1) * 3 + 1], p1z = pos[(baseVert + 1) * 3 + 2];
    const p2x = pos[(baseVert + 2) * 3], p2y = pos[(baseVert + 2) * 3 + 1], p2z = pos[(baseVert + 2) * 3 + 2];
    const ux = p1x - p0x, uy = p1y - p0y, uz = p1z - p0z;
    const wx = p2x - p0x, wy = p2y - p0y, wz = p2z - p0z;
    const cx = uy * wz - uz * wy, cz = ux * wy - uy * wx;
    const flip = cx * nx + cz * nz < 0;

    for (let i = 1; i < poly.length - 1; i++) {
      if (flip) idx.push(baseVert, baseVert + i + 1, baseVert + i);
      else idx.push(baseVert, baseVert + i, baseVert + i + 1);
    }

    // Aperture-safe signage (tympanum, glass-letters, or interior-hung) using the shared lettering/logo cells
    if (letterLayer !== undefined && item.sign) {
      const choice = chooseApertureSign(op, item.sign);
      if (choice.kind !== 'none') {
        const cleanText = choice.text.toUpperCase().replace(/[^A-Z0-9 &' ]+/g, '').trim();
        const layout = glyphLayout(cleanText);
        const logo = item.template ? logoFor(item.template as RetailTemplate) : null;
        const maxW = Math.max(0.4, op.widthM - 0.36);
        const bgHex = choice.kind === 'glass-letters' ? '#242628' : choice.bg;
        const outM = insetM + 0.014;
        const bandOutM = insetM + 0.008;

        if (logo && logo.aspect >= 1.4) {
          // Wide horizontal chain logo (HEMA, Dirk, Jumbo, Action, Bruna, Kruidvat, ...): logo alone on a clean fascia band.
          const logoH = Math.min(0.44, maxW / logo.aspect);
          const logoW = logoH * logo.aspect;
          if (choice.kind !== 'glass-letters') {
            const bandH = Math.min(0.48, logoH + 0.14);
            const bandW = Math.min(op.widthM - 0.16, Math.max(logoW + 0.3, op.widthM * 0.86));
            pushQuad(op, -bandW / 2, bandW / 2, choice.vM - bandH / 2, choice.vM + bandH / 2, bandOutM, FLAT_LAYER, [0, 0, 1, 1], parseHexRgb(bgHex), [255, 255, 255], 255);
          }
          pushQuad(op, -logoW / 2, logoW / 2, choice.vM - logoH / 2, choice.vM + logoH / 2, outM, letterLayer + logo.page, logo.rect, parseHexRgb(logoTint(bgHex)), [255, 255, 255], 255);
        } else if (layout.quads.length && layout.width > 0) {
          // Compact/square chain logo (AH, Etos, McDonald's) pairs with the chain wordmark when space allows.
          const showCompactLogo = !!logo && op.widthM >= 1.6;
          const logoH = showCompactLogo ? 0.36 : 0;
          const logoW = showCompactLogo && logo ? logoH * logo.aspect : 0;
          const gap = showCompactLogo ? 0.12 : 0;
          const textAvailW = Math.max(0.4, maxW - (showCompactLogo ? logoW + gap : 0));
          const targetH = choice.kind === 'glass-letters' ? choice.heightM : 0.25;
          const letterH = Math.min(targetH, textAvailW / layout.width);
          if (letterH >= 0.14) {
            const textW = layout.width * letterH;
            const totalW = (showCompactLogo ? logoW + gap : 0) + textW;
            if (choice.kind !== 'glass-letters') {
              const bandH = Math.min(0.48, Math.max(logoH, letterH) + 0.14);
              const bandW = Math.min(op.widthM - 0.16, Math.max(totalW + 0.3, op.widthM * 0.86));
              pushQuad(op, -bandW / 2, bandW / 2, choice.vM - bandH / 2, choice.vM + bandH / 2, bandOutM, FLAT_LAYER, [0, 0, 1, 1], parseHexRgb(bgHex), [255, 255, 255], 255);
            }
            const leftEdge = -totalW / 2;
            if (showCompactLogo && logo) {
              pushQuad(op, leftEdge, leftEdge + logoW, choice.vM - logoH / 2, choice.vM + logoH / 2, outM, letterLayer + logo.page, logo.rect, parseHexRgb(logoTint(bgHex)), [255, 255, 255], 255);
            }
            const uStart = leftEdge + (showCompactLogo ? logoW + gap : 0);
            const wc = wordColours(choice.ink, bgHex);
            const tintRgb = parseHexRgb(wc.hex);
            const accRgb = parseHexRgb(wc.accentHex);
            for (const q of layout.quads) {
              pushQuad(
                op,
                uStart + q.a0 * letterH, uStart + q.a1 * letterH,
                choice.vM - letterH / 2, choice.vM + letterH / 2,
                outM, letterLayer, q.rect, tintRgb, accRgb, 255,
              );
            }
          } else if (showCompactLogo && logo) {
            const bandH = Math.min(0.62, logoH + 0.16);
            const bandW = Math.min(op.widthM - 0.16, Math.max(logoW + 0.3, op.widthM * 0.86));
            if (choice.kind !== 'glass-letters') {
              pushQuad(op, -bandW / 2, bandW / 2, choice.vM - bandH / 2, choice.vM + bandH / 2, bandOutM, FLAT_LAYER, [0, 0, 1, 1], parseHexRgb(bgHex), [255, 255, 255], 255);
            }
            pushQuad(op, -logoW / 2, logoW / 2, choice.vM - logoH / 2, choice.vM + logoH / 2, outM, letterLayer + logo.page, logo.rect, parseHexRgb(logoTint(bgHex)), [255, 255, 255], 255);
          }
        }
      }
    }
  }

  const vCount = pos.length / 3;
  return {
    positions: Float32Array.from(pos),
    normals: Float32Array.from(nrm),
    uvs: Float32Array.from(uv),
    layers: Uint8Array.from(lay),
    tints: Uint8Array.from(tnt),
    accents: Uint8Array.from(acc),
    hidden: new Uint8Array(vCount),
    indices: Uint32Array.from(idx),
    triangles: idx.length / 3,
  };
}
