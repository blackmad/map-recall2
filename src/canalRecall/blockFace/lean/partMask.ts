/**
 * Lean faces, part-tone round (Fable consult 2026-12-02: the rows miss the photo's tonal pattern, which parts read lighter or
 * darker than the wall, more than its geometry). A per-part-class ID mask of the compiled face: every mesh of the kit's
 * house group is put in one part class by its component name (canalhouseRecipes / fit.ts / oudWest.ts ids such as
 * `ornament/arch-s1-b0/field`, `timber-balcony/timber-s2/platform`, `dormer/dormer-0/left-wall`) and repainted in that
 * class's code colour before the chunk is baked. The painted chunk drawn unlit from the strip's panorama poses
 * (scripts/block-face/lean/pano-view.ts `--mask`) is the mask, aligned pixel for pixel with the model render.
 *
 * Only the mask compile paints (blockFace/compile.ts `paintParts`): absent, every face compiles byte-identical. Pure.
 */
import * as T from 'three';

/** The part classes, in mask id order (0 = nothing drawn / not classed). */
export const PART_CLASSES = ['wall', 'arch', 'tympanum', 'band', 'sill', 'balcony', 'cornice', 'dormer', 'coping', 'roof', 'glass', 'frame', 'door'] as const;
export type PartClass = typeof PART_CLASSES[number];
/** Mask id of a class (1-based); 14 = drawn but in no class (reveals, shop fronts, erkers, steps). */
export const PART_ID = Object.fromEntries(PART_CLASSES.map((c, i) => [c, i + 1])) as Record<PartClass, number>;
export const OTHER_ID = PART_CLASSES.length + 1;
/** Code value of an id in the mask's red channel (unlit, supersample 1: the byte comes back exact or within rounding). */
export const MASK_STEP = 16;
export const idOfByte = (r: number): number => { const id = Math.round(r / MASK_STEP); return id >= 0 && id <= OTHER_ID ? id : 0; };
export const classOfId = (id: number): PartClass | null => (id >= 1 && id <= PART_CLASSES.length ? PART_CLASSES[id - 1] : null);
/** The code colour (sRGB hex, unique per id) the painted chunk carries for an id. */
export const codeHex = (id: number) => '#' + [id * MASK_STEP, 0x20, 0x40].map(v => v.toString(16).padStart(2, '0')).join('');
export const idOfCodeHex = (hex: string): number => {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex);
  return m && Math.abs(parseInt(m[2], 16) - 0x20) <= 2 && Math.abs(parseInt(m[3], 16) - 0x40) <= 2 ? idOfByte(parseInt(m[1], 16)) : 0;
};

/**
 * The part class of one kit mesh, from its component name and surface. Null: drawn but in no class (door and window
 * reveals and their shade strips, shopfront members, erker bodies, steps, signs, wall anchors): those pixels are left out.
 */
export function partClassOf(name: string, surface: string | undefined): PartClass | null {
  const n = name;
  if (surface === 'glass') return 'glass';
  if (/^(sign|stoop|entrance|canopy|ground-canopy|dressing\/awning|wall-anchors)\b/.test(n) || /(^|\/)(shop|gf-pier|gf-beam|gf-b\d+-(riser|door-panel)|shop-(riser|pier)|fascia)/.test(n)) return null;
  if (/\/recess\//.test(n)) return n.endsWith('/sill') ? 'sill' : null;
  if (/^opening\//.test(n)) {
    if (surface === 'door' || surface === 'shop') return /\/(gf-|shop)/.test(n) && surface === 'shop' ? null : 'door';
    return 'frame';
  }
  if (/^(erker|h\d+-erker|bay-s\d+|erker-cap)/.test(n)) return surface === 'trim' && /\/frame\//.test(n) ? 'frame' : null;
  if (/^ornament\/tympanum/.test(n)) return 'tympanum';
  if (/^ornament\/arch/.test(n) || /^dressing\/(keystone|springer|key|jack|lintel)/.test(n) || /^box-hoods\//.test(n)) return 'arch';
  if (/^ornament\/(claw|finial|bargeboard)/.test(n) || /^crown\/edge/.test(n) || /^roof\/verge/.test(n)) return 'coping';
  if (/^dressing\/(sill|jamb|dentil)/.test(n) || /^facadeDetail\/bands\/painted-sill/.test(n)) return 'sill';
  // The shadow strip under a cornice is drawn wall in shade: neither the cornice's paint nor the lit wall.
  if (/^facadeDetail\/bands\/cornice-shadow/.test(n)) return null;
  if (/^cornice\//.test(n)) return 'cornice';
  // The plinth stands behind bicycles, cars and steps at street level: no part tone reads it (TODO: a dark plinth surface).
  if (/^facadeDetail\/bands\/plinth\//.test(n)) return null;
  if (/^facadeDetail\/(bands|blocks)\//.test(n) || /^jamb-blocks\//.test(n)) return 'band';
  if (/^(balcony|balcony-run|timber-balcony)\//.test(n)) return 'balcony';
  if (/^dormer\//.test(n)) {
    // A zinc dormer's cheeks are on the roof surface: the body by name, the roof only its lid.
    if (/\/(roof|roof-slab)$/.test(n)) return 'roof';
    if (/\/(bar|frame-(top|bottom|left|right))$/.test(n)) return 'frame';
    return 'dormer';
  }
  if (surface === 'roof') return 'roof';
  if (surface === 'door') return 'door';
  if (surface === 'wall' || surface === 'shade' || surface === 'accent') return 'wall';
  if (surface === 'trim' || surface === 'joinery' || surface === 'paint') return 'frame';
  if (surface === 'stone') return 'band';
  return null;
}

/**
 * Repaint every mesh of a compiled house group in its part class's code colour (mutates `group`; the mask compile only).
 * The material's measured tint and white point are dropped so the chunk buckets by class alone.
 */
export function paintParts(group: T.Object3D): Map<PartClass | 'other', number> {
  const counts = new Map<PartClass | 'other', number>(), mats = new Map<number, T.MeshStandardMaterial>();
  group.traverse(o => {
    if (!(o instanceof T.Mesh)) return;
    const c = partClassOf(o.name, o.userData.surface as string | undefined), id = c ? PART_ID[c] : OTHER_ID;
    counts.set(c ?? 'other', (counts.get(c ?? 'other') ?? 0) + 1);
    let m = mats.get(id);
    if (!m) { m = new T.MeshStandardMaterial({color: new T.Color(codeHex(id)), roughness: 1}); m.userData = {}; mats.set(id, m); }
    o.material = m;
  });
  return counts;
}
