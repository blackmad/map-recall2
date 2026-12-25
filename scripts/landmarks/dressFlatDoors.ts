import * as T from 'three';
import {flatDarkPatches, type FlatDark, type PatchScene} from './flatDarkPatches';
import {panelRects} from './street-door-kit';

/**
 * Leaves for doorways a builder left as a flat dark patch (flatDarkPatches.ts): raised panels, a handle and the joint between
 * two leaves, or steel rails and long handles where the photo shows a glazed door; glass behind bars (`bars`) or pale bars alone (`grille`) for a basement window. Runs at export on the
 * models listed below, each of whose doorways was looked at beside a street photo first. `as` changes one patch, by its
 * position in the model (within half a metre); `leave` is for a patch that really is dark and flat (an open passage, cladding).
 */
type Look = 'panels' | 'glass' | 'bars' | 'grille' | 'leave';
export type Dress = {doors: Look; basements: Look; as?: Array<{at: [number, number]; look: Look; leaves?: number}>};
export const DRESSED_DOORS: Readonly<Record<string, Dress>> = {
  // black doors with cross rails and a letter plate, all 19 of them (panoramas of 2022 and July 2025)
  'stuyt-hilligaert-zuid': {doors: 'panels', basements: 'bars'},
  // the front doors up their stoeps on the Kloveniersburgwal and the panelled service doors on the Nieuwe Doelenstraat side
  'binnengasthuis-kloveniersburgwal': {doors: 'panels', basements: 'bars'},
  'wittenburgergracht-5-71': {doors: 'panels', basements: 'bars'},
  // the green synagogue doors have their panels already; what is found there are two of those panels
  'jewish-museum': {doors: 'panels', basements: 'leave'},
  'muiderkerk': {doors: 'panels', basements: 'leave'},
  // the open bicycle passage under the building on the Markenplein side is dark; the staff entrance has two grey leaves
  'nfta-markenplein': {doors: 'leave', basements: 'leave', as: [{at: [13.12, 33.61], look: 'panels'}]},
  'sint-nicolaaslyceum': {doors: 'glass', basements: 'leave'},
  // barred cellar windows on the Kleine-Gartmanplantsoen side; the rest are the sides of the terrace stairs
  'de-balie': {doors: 'leave', basements: 'leave', as: [[13.04, -17.98], [24.58, 6.76], [13.62, -17.02], [23.64, 4.72], [24.11, 5.76], [14.05, -15.98]].map(at => ({at: at as [number, number], look: 'grille' as const}))},
};

export type DressPiece = {g: T.BufferGeometry; kind: 'panel' | 'glass' | 'bar' | 'metal' | 'rail'};

/** A thin box without its back, `d` proud of the patch from depth `o`: 10 triangles. */
function plate(p: FlatDark, s: number, y: number, w: number, h: number, d: number, o = 0.002): T.BufferGeometry {
  const [nx, nz] = p.n, g = new T.BoxGeometry(w, h, d).toNonIndexed();
  const pos = g.getAttribute('position'), nor = g.getAttribute('normal'), P: number[] = [], N: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    if (nor.getZ(i) < -0.5) continue;
    const t = s + pos.getX(i), out = o + d / 2 + pos.getZ(i);
    P.push(p.x - nz * t + nx * out, y + h / 2 + pos.getY(i), p.z + nx * t + nz * out);
    N.push(-nz * nor.getX(i) + nx * nor.getZ(i), nor.getY(i), nx * nor.getX(i) + nz * nor.getZ(i));
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  return out;
}

/** The pieces that turn one flat patch into a door or a window. */
export function dressPatch(p: FlatDark, look: Look, count?: number): DressPiece[] {
  const out: DressPiece[] = [];
  if (look === 'leave') return out;
  if (look === 'bars' || look === 'grille') {
    if (look === 'bars') out.push({g: plate(p, 0, p.y + 0.05, p.w - 0.1, p.h - 0.1, 0.01), kind: 'glass'});
    const n = Math.max(3, Math.round(p.w / 0.13));
    for (let k = 1; k < n; k++) out.push({g: plate(p, -p.w / 2 + p.w * k / n, p.y + 0.03, 0.028, p.h - 0.06, 0.03, 0.02), kind: look === 'grille' ? 'metal' : 'bar'});
    return out;
  }
  const leaves = count ?? (p.w <= 1.45 ? 1 : p.w <= 2.6 ? 2 : Math.round(p.w / 1.05)), foot = p.y + 0.02;
  // over 2.9 m the head of the patch is a light over the door
  const door = p.h > 2.9 ? 2.25 : p.h - 0.04, light = p.h - door - 0.18;
  if (look === 'glass') {
    // steel stiles and rails: the dark patch behind them is the glass, unlit inside as the photos show it
    const lw = p.w / leaves, over = light > 0.25 ? [foot + door + 0.02] : [], rail = (s: number, y: number, w: number, h: number) => out.push({g: plate(p, s, y, w, h, 0.022), kind: 'rail'});
    for (let k = 0; k <= leaves; k++) rail(-p.w / 2 + lw * k + (k === 0 ? 0.05 : k === leaves ? -0.05 : 0), p.y + 0.01, k === 0 || k === leaves ? 0.1 : 0.16, p.h - 0.02);
    for (const y of [p.y + 0.02, p.y + 1.0, ...over, p.y + p.h - 0.12]) rail(0, y, p.w - 0.02, 0.1);
    for (let k = 1; k < leaves; k++) for (const sd of [-0.05, 0.05]) out.push({g: plate(p, -p.w / 2 + lw * k + sd, foot + 0.85, 0.035, 0.45, 0.09), kind: 'metal'});
    return out;
  }
  const shares = [0.32, 0.4, 0.28];
  for (const [s, y, w, h] of panelRects(0, foot, p.w, door, leaves, shares, 0.05)) out.push({g: plate(p, s, y, w, h, 0.03), kind: 'panel'});
  if (light > 0.25) out.push({g: plate(p, 0, foot + door + 0.05, p.w - 0.16, light, 0.012), kind: 'glass'});
  const at = leaves === 1 ? [p.w / 2 - 0.1] : leaves % 2 ? [0.1 - p.w / leaves / 2] : [-0.07, 0.07];
  for (const s of at) out.push({g: plate(p, s, foot + Math.min(0.98, door * 0.45), 0.04, 0.18, 0.06), kind: 'metal'});
  return out;
}

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
/** The panel colour: the leaf's own, lighter by a fixed step, so the panels read on a near-black door. */
export const panelHex = (hex: string) => '#' + rgb(hex).map(v => Math.round(Math.min(1, v + 0.085) * 255).toString(16).padStart(2, '0')).join('');

export type DressPart = {g: T.BufferGeometry; hex: string; name: string; slot?: string; unlit?: boolean};
/** The pieces to add to an export, with the leaf colour they stand on. */
export function dressFlatDoors(id: string, parts: readonly DressPart[], dress = DRESSED_DOORS[id]): Array<DressPiece & {leaf: string}> {
  if (!dress) return [];
  const scene: PatchScene = {
    materials: parts.map(p => ({name: p.name, baseColor: [...rgb(p.hex).map(lin), 1], unlit: p.unlit, extras: {materialSlot: p.slot}})),
    primitives: parts.map((p, material) => { const positions = p.g.getAttribute('position').array, n = positions.length / 3; return {positions, indices: p.g.index?.array ?? Uint32Array.from({length: n}, (_, i) => i), material}; }),
  };
  const darkest = parts.filter(p => p.slot === 'door' || /^(dark|bronze|green)$/.test(p.name))[0]?.hex ?? '#2c2e31';
  return flatDarkPatches(scene, true).flatMap(p => {
    if (process.env.DRESS_AT) console.log(id, p.kind, p.x, p.z, p.y, p.w, p.h, p.bearing);
    const own = dress.as?.find(a => Math.hypot(a.at[0] - p.x, a.at[1] - p.z) < 0.6);
    return dressPatch(p, own?.look ?? (p.kind === 'door' ? dress.doors : dress.basements), own?.leaves).map(piece => ({...piece, leaf: darkest}));
  });
}
