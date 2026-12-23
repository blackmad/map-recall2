/**
 * The two glass blocks on the Zeeburgerdijk at the Panamalaan: four storeys along the dyke with an eight-storey head, pale slab edges with
 * strips of glass between them. West: pand 0363100012112106 (BAG 2004), dark posts and white slab edges, dentist and shops
 * below. East: pand 0363100012129788 (BAG 2006), light frames, yellow-green panels with three oval lights, balconies round the head.
 *
 * Plan and roof heights: BAG and 3DBAG. Fronts laid flat with front-photo.ts on city panoramas (CC BY 4.0). East:
 * TMX7316010203-001617_pano_0009_000004 and _000017 (street and west end), TMX7316010203-001670_pano_0000_003947 (east end),
 * TMX7316010203-001984_pano_0000_000040 (water). West: TMX7316010203-001524_pano_0000_001550, _001984_pano_0000_000052
 * (water), recording_2025-09-26_13-53-26_00253, _00265, _00271, recording_2025-06-16_08-26-12_00905.
 */
import type {BuildingTools} from './cultural-builders';
import {planFrame, slab, type P2} from './modern-front-kit';
import {balustrade, insetRing, plate, storey, type Field, type Strip} from './gallery-block-kit';
import {solid} from './timber-front-kit';

const post = (w: number, c?: Field['c']): Field => ({k: 'post', w, ...(c ? {c} : {})}), pane = (w: number, cols = 1, o: Partial<Field> = {}): Field => ({k: 'glass', w, cols, ...o});
const panel = (w: number, c: Field['c']): Field => ({k: 'panel', w, c}), oval = (w: number): Field => ({k: 'oval', w, c: 'green'}), door = (w: number, o: Partial<Field> = {}): Field => ({k: 'door', w, ...o});
const TH = 0.34;

function east(b: BuildingTools) {
  const l = Math.hypot(60.644, 0.587), U: P2 = [60.644 / l, 0.587 / l], G = planFrame([-27.885, 12.045], U, [U[1], -U[0]]);
  const F1 = 3.9, H = 2.829, ys = [F1, ...[1, 2, 3, 4, 5, 6, 7].map(k => F1 + k * H)], lowRoof = 12.5;
  const headSlab: P2[] = [[0, 0], [20.3, 0], [20.3, 22.9], [-1.6, 22.9], [-1.6, 9.15], [0, 9.15]], lowSlab: P2[] = [[20.32, 0], [60.64, 0], [60.64, 16.7], [20.32, 16.7]];
  const head = insetRing(headSlab, [1.9, 0.45, 2, 0.45, 0.45, 0.45]), low = insetRing(lowSlab, [0.5, 0.5, 0.5, -0.4]);
  const street: Strip = {fields: [post(0.45), pane(1.65), oval(1.3), pane(1.65)]}, water: Strip = {fields: [post(0.4), pane(1.35), oval(1), post(0.12), oval(1), pane(1.35)]};
  const end: Strip = {fields: [post(0.2), panel(1.9, 'sandstone'), oval(1.3), panel(1.75, 'sandstone')]}, gable: Strip = {fields: [post(0.4), panel(1.1, 'sandstone'), oval(1.3), pane(1.4), post(0.35), panel(1.45, 'sandstone'), pane(1.3), panel(1.2, 'sandstone')]};
  // the head's side over the low wing: the same fields, no two panels side by side (TMX7316010203-001984_pano_0000_000036)
  const over: Strip = {fields: [post(0.4), panel(1.1, 'sandstone'), pane(1.4), oval(1.3), post(0.35), panel(1.45, 'sandstone'), pane(1.3), panel(1.2, 'sandstone')]};
  // ground floor: glazed towards street and water, grey panels at the ends
  const doors: Strip = {fields: [post(0.3, 'concrete'), pane(1.5), panel(1.2, 'concrete'), pane(1.5), post(0.35, 'concrete'), pane(4.5, 3), post(0.35, 'concrete'), pane(4.7, 3), post(0.35, 'concrete'), pane(4.7, 3), post(1.2, 'concrete'), pane(1.6), post(0.4, 'concrete'), pane(1.9), panel(10.6, 'greyBrick'), post(0.9, 'concrete'), pane(1.4), post(0.3, 'concrete')], repeat: false};
  const closed: Strip = {fields: [panel(1.65, 'concrete')]}, wet: Strip = {fields: [post(0.4), pane(4.6, 3)]}, under: Strip = {fields: [post(0.35, 'concrete'), pane(1.5), panel(1.3, 'concrete'), pane(1.5)]};
  storey(b, G, head, 0, F1 - TH, 'concrete', [under, undefined, wet, closed, undefined, closed], {glassTop: 0.45});
  storey(b, G, low, 0, F1 - TH, 'concrete', [doors, closed, wet, undefined], {glassTop: 0.45});
  plate(b, G, headSlab, F1, TH, 'stone'); plate(b, G, lowSlab, F1, TH, 'stone');
  for (let k = 0; k < 7; k++) {
    const y0 = ys[k], y1 = ys[k + 1] - TH, shut = k < 3;
    storey(b, G, head, y0, y1, 'stone', [street, shut ? undefined : over, water, gable, undefined, gable]);
    plate(b, G, headSlab, ys[k + 1], TH, 'stone', k === 6 ? 'slate' : 'stone');
    // balconies towards the street and the water
    balustrade(b, G, [0.05, 0.12], [20.2, 0.12], y0, 1.05, 'sandstone', 'stone');
    balustrade(b, G, [20.2, 22.78], [-1.5, 22.78], y0, 1.05, 'sandstone', 'stone');
    for (const [p, q] of [[[20.18, 0.2], [20.18, 1.8]], [[20.18, 21], [20.18, 22.7]], [[0.12, 1.8], [0.12, 0.2]], [[-1.48, 22.7], [-1.48, 21]]] as [P2, P2][]) balustrade(b, G, p, q, y0, 1.05, 'sandstone', 'stone');
    if (k > 2) continue;
    const top = k === 2 ? lowRoof : ys[k + 1];
    storey(b, G, low, y0, top - TH, 'stone', [street, end, water, undefined]);
    plate(b, G, lowSlab, top, TH, 'stone', k === 2 ? 'slate' : 'stone');
  }
  // lift housing on the head (3DBAG), escape stair and roof ladder on the east end
  G.prism(b, [[6.2, 13.4], [8.3, 13.4], [8.3, 16.8], [6.2, 16.8]], ys[7] - 0.02, ys[7] + 1.15, 'concrete', 'slate');
  const E = G.fr([60.64, 0], [60.64, 16.7]), at = (t: number, y: number, o: number): [number, number, number] => [E.f.origin[0] + E.f.tangent[0] * t + E.f.n[0] * o, y, E.f.origin[1] + E.f.tangent[1] * t + E.f.n[1] * o];
  for (const o of [0.12, 1.12]) {
    solid(b, [at(0.6, 0, o), at(0.9, 0, o), at(7, 6.85, o), at(6.7, 6.85, o)], [at(0.6, 0, o + 0.06), at(0.9, 0, o + 0.06), at(7, 6.85, o + 0.06), at(6.7, 6.85, o + 0.06)], 'concrete');
    solid(b, [at(0.6, 1.0, o), at(0.6, 1.08, o), at(6.8, 8.05, o), at(6.8, 7.97, o)], [at(0.6, 1.0, o + 0.05), at(0.6, 1.08, o + 0.05), at(6.8, 8.05, o + 0.05), at(6.8, 7.97, o + 0.05)], 'greyBrick');
  }
  for (let i = 0; i < 20; i++) slab(b, E.f, 0.9 + i * 0.3, 0.3 + i * 0.335, 0.3, 0.05, 0.94, 'greyBrick', 0.18);
  slab(b, E.f, 7.7, 6.8, 1.7, 0.12, 1.2, 'concrete', 0);
  slab(b, E.f, 7.7, 7.85, 1.7, 0.06, 0.06, 'greyBrick', 1.12);
  for (const t of [6.9, 7.7, 8.5]) slab(b, E.f, t, 6.9, 0.05, 1.0, 0.05, 'greyBrick', 1.12);
  for (const t of [10.4, 10.9]) slab(b, E.f, t, F1 + 0.3, 0.06, lowRoof + 1.4 - F1, 0.06, 'greyBrick', 0.01);
  for (let y = F1 + 0.6; y < lowRoof + 1.1; y += 0.5) slab(b, E.f, 10.65, y, 0.5, 0.05, 0.05, 'greyBrick', 0.01);
}

function west(b: BuildingTools) {
  const G = planFrame([-40.74, 13.62], [1, 0], [0, -1]), F1 = 3.7, H = 2.771, ys = [F1, ...[1, 2, 3, 4, 5, 6, 7].map(k => F1 + k * H)];
  const headSlab: P2[] = [[36.64, 1.32], [43.31, 1.32], [43.31, 2.65], [54.52, 2.65], [54.52, 3.99], [60.07, 3.99], [60.07, 9.17], [61.62, 9.17], [61.62, 15.77], [60.07, 15.77], [60.07, 26.94], [42.88, 26.94], [42.88, 26.38], [37.18, 26.38], [37.18, 19.3], [36.64, 19.3]];
  const lowSlab: P2[] = [[0, 0], [30.11, 0], [30.11, 1.32], [36.62, 1.32], [36.62, 19.3], [0, 19.3]];
  const head = insetRing(headSlab, 0.5), low = insetRing(lowSlab, [0.5, 0.5, 0.5, -0.4, 0.5, 0.5]);
  const strip: Strip = {fields: [panel(0.85, 'sandstone'), post(0.16, 'greyBrick'), pane(2.25, 2), post(0.2, 'greyBrick'), pane(2.25, 2), post(0.16, 'greyBrick')]};
  const short: Strip = {fields: [post(0.16, 'greyBrick'), pane(2.3, 2), post(0.16, 'greyBrick')]};
  const shop: Strip = {fields: [panel(0.5, 'bronze'), panel(4.4, 'white'), panel(3.6, 'bronze'), door(1.1), pane(5.4, 3), panel(1.7, 'bronze'), door(1), pane(6, 3), panel(2.4, 'bronze'), pane(3, 2)], repeat: false};
  const shop2: Strip = {fields: [panel(1.9, 'bronze'), door(0.9), pane(3.2, 2)], repeat: false}, corner: Strip = {fields: [pane(3, 2), post(0.3, 'bronze'), pane(2.6, 2)]}, front: Strip = {fields: [pane(3.4, 2), panel(1.6, 'bronze')]};
  // the west end is a blind pale wall but for one window at the water corner (TMX7316010203-001984_pano_0000_000054)
  const blind: Strip = {fields: [pane(1.5), panel(5.6, 'stone'), panel(5.6, 'stone'), panel(5.6, 'stone')], repeat: false};
  const quay: Strip = {fields: [panel(1.4, 'concrete')]};
  storey(b, G, head, 0, F1 - TH, 'bronze', [corner, short, corner, short, corner, front, undefined, front, undefined, front, quay, undefined, quay, quay, undefined, undefined], {glassTop: 0.1});
  storey(b, G, low, 0, F1 - TH, 'bronze', [shop, undefined, shop2, undefined, quay, quay], {glassTop: 0.1});
  plate(b, G, headSlab, F1, 0.3, 'stone'); plate(b, G, lowSlab, F1, 0.3, 'stone');
  const sides = (hidden: boolean) => insetRing(headSlab, 0.5).map((p, i, r) => { const q = r[(i + 1) % r.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]); return hidden && i === 15 ? undefined : len < 1 ? undefined : len < 4 ? short : strip; });
  for (let k = 0; k < 7; k++) {
    storey(b, G, head, ys[k], ys[k + 1] - 0.3, 'greyBrick', sides(k < 3));
    plate(b, G, headSlab, ys[k + 1], 0.3, 'stone', k === 6 ? 'slate' : 'stone');
    if (k > 2) continue;
    const lowTop = k === 2 ? 12.05 : ys[k + 1];
    storey(b, G, low, ys[k], lowTop - 0.3, 'greyBrick', [strip, undefined, strip, undefined, strip, blind]);
    plate(b, G, lowSlab, lowTop, 0.3, 'stone', k === 2 ? 'slate' : 'stone');
  }
  // roof housings (3DBAG)
  const box = (u0: number, u1: number, v0: number, v1: number, y: number, h: number) => { const F: P2[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; G.prism(b, F, y - 0.02, y + h, 'greyBrick', 'slate'); };
  box(47.3, 49.5, 22.4 - 10.7, 25.8 - 10.7, ys[7], 1.3); box(5.2, 7.4, 11, 14.3, 12.05, 1.25); box(17.3, 20, 11.2, 14.3, 12.05, 1.25); box(29.5, 32.6, 11.2, 14.3, 12.05, 1.3);
}

export const buildZeeburgerdijkGlasblok = (id: string, b: BuildingTools) => (id === 'zeeburgerdijk-glasblok-oost' ? east(b) : west(b));
