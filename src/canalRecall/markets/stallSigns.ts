/**
 * Lettered boards on the markets (lane markets-always-20261222): trade names over the stalls, the poffertjes stand and
 * the De Hallen entrance on the Ten Katestraat. Pure except paintSigns, which draws on the 2D context it is given.
 *
 * All words share one texture (ATLAS_W x ATLAS_H). A stall board's mesh points at the first cell; the instance colour's red
 * and green carry the offset to its own cell (marketLayer.ts signMaterial), so all boards are one draw per shape. The
 * words are trades, not firms: no register says who stands where.
 */
import { Soup, STALL, type GoodsKind, type MarketMesh } from './stallKit.js';

export const ATLAS_W = 1024, ATLAS_H = 2656;
const CELL_W = 512, CELL_H = 80;
export type SignCell = { text: string; bg: string; ink: string; font: string };
export const SIGN_CELLS: readonly SignCell[] = [
  { text: 'GROENTE & FRUIT', bg: '#2f7a3f', ink: '#fff6da', font: '700 50px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Vers fruit', bg: '#f4c93a', ink: '#24452b', font: 'italic 700 58px Georgia, serif' },
  { text: 'VERSE VIS', bg: '#1f5a94', ink: '#ffffff', font: '700 56px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Hollandse Nieuwe', bg: '#ffffff', ink: '#c5302b', font: 'italic 700 52px Georgia, serif' },
  { text: 'KAAS', bg: '#f2bf36', ink: '#6b2a18', font: '700 62px Georgia, serif' },
  { text: 'Boerenkaas', bg: '#24365c', ink: '#f6d36a', font: 'italic 700 56px Georgia, serif' },
  { text: 'BLOEMEN', bg: '#d8417a', ink: '#ffffff', font: '700 56px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Tulpen', bg: '#fff3e2', ink: '#c9304f', font: 'italic 700 60px Georgia, serif' },
  { text: 'KLEDING', bg: '#26282c', ink: '#f6efe0', font: '700 54px "Trebuchet MS", Arial, sans-serif' },
  { text: 'STOFFEN', bg: '#7a3f8f', ink: '#ffeecb', font: '700 54px "Trebuchet MS", Arial, sans-serif' },
  { text: 'TASSEN & HOEDEN', bg: '#d1552d', ink: '#fff4df', font: '700 46px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Poffertjes', bg: '#c22a30', ink: '#ffffff', font: 'italic 700 62px Georgia, serif' },
  { text: 'Curiosa', bg: '#3f3226', ink: '#f0d9a0', font: 'italic 700 60px Georgia, serif' },
  { text: 'VINTAGE', bg: '#e6b83c', ink: '#3a2430', font: '700 58px "Trebuchet MS", Arial, sans-serif' },
  { text: 'BOEKEN', bg: '#1f3a33', ink: '#f3e6c2', font: '700 58px Georgia, serif' },
  { text: 'PLANTEN', bg: '#3d7f45', ink: '#fdf6dc', font: '700 56px "Trebuchet MS", Arial, sans-serif' },
  { text: 'KIP VAN \'T SPIT', bg: '#f2c531', ink: '#b3201f', font: '700 52px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Loempia\'s', bg: '#c8322b', ink: '#ffe9a0', font: 'italic 700 60px Georgia, serif' },
  // The Cuyp's other trades (lane stall-variety-20261223), and a second board for a trade's second look.
  { text: 'VERS BROOD', bg: '#8a5a2c', ink: '#fff1d6', font: '700 54px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Boerenbrood', bg: '#f3e2c0', ink: '#6b3a1c', font: 'italic 700 56px Georgia, serif' },
  { text: 'NOTEN', bg: '#2b2724', ink: '#f0b84a', font: '700 60px Georgia, serif' },
  { text: 'Vers gebrande noten', bg: '#b8322a', ink: '#ffeecb', font: 'italic 700 46px Georgia, serif' },
  { text: 'OLIJVEN & TAPAS', bg: '#2f4a35', ink: '#f1ead0', font: '700 48px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Delicatessen', bg: '#23262a', ink: '#e3bf6a', font: 'italic 700 56px Georgia, serif' },
  { text: 'Verse stroopwafels', bg: '#c22a30', ink: '#fff3da', font: 'italic 700 48px Georgia, serif' },
  { text: 'STROOPWAFELS', bg: '#f4d9a0', ink: '#8a3a1c', font: '700 52px "Trebuchet MS", Arial, sans-serif' },
  { text: 'VERSE JUS', bg: '#f08a24', ink: '#ffffff', font: '700 58px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Smoothies', bg: '#4f9a45', ink: '#fff6c8', font: 'italic 700 58px Georgia, serif' },
  { text: 'KRUIDEN & THEE', bg: '#e8d3a0', ink: '#7a3a1c', font: '700 48px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Specerijen', bg: '#a83a24', ink: '#ffe2a0', font: 'italic 700 58px Georgia, serif' },
  { text: 'DROGISTERIJ', bg: '#dcebf2', ink: '#1f5a94', font: '700 54px "Trebuchet MS", Arial, sans-serif' },
  { text: 'SOKKEN', bg: '#25304a', ink: '#f6efe0', font: '700 58px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Ondergoed & sokken', bg: '#f4e3e6', ink: '#a83250', font: 'italic 700 46px Georgia, serif' },
  { text: 'TELEFOONHOESJES', bg: '#d84a86', ink: '#ffffff', font: '700 44px "Trebuchet MS", Arial, sans-serif' },
  { text: 'WORST', bg: '#7a2a24', ink: '#ffe9c8', font: '700 60px Georgia, serif' },
  { text: 'CURRY & NOEDELS', bg: '#26282c', ink: '#f4c531', font: '700 46px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Fournituren', bg: '#efc33a', ink: '#3a2430', font: 'italic 700 58px Georgia, serif' },
  { text: 'KOFFERS', bg: '#2f6f8a', ink: '#fdf6dc', font: '700 58px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Sieraden', bg: '#3a2a50', ink: '#e9cf9a', font: 'italic 700 60px Georgia, serif' },
  { text: 'KOFFIE', bg: '#5a3a24', ink: '#f6ead0', font: '700 60px Georgia, serif' },
  { text: 'HUISHOUD', bg: '#d9a433', ink: '#26282c', font: '700 58px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Speelgoed', bg: '#2f7fd0', ink: '#ffe45a', font: 'italic 700 60px Georgia, serif' },
  { text: 'VERSE FRIET', bg: '#f4c531', ink: '#b3201f', font: '700 56px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Tafellakens', bg: '#f1ead8', ink: '#2f5e4a', font: 'italic 700 58px Georgia, serif' },
  { text: 'JEANS', bg: '#2a3f66', ink: '#f4e6c0', font: '700 62px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Oude prenten', bg: '#efe3c6', ink: '#5a1f28', font: 'italic 700 56px Georgia, serif' },
  // Trades the city's layout decisions name (pitchPlan.ts SIGNS).
  { text: 'POELIER', bg: '#f1ead8', ink: '#a8322c', font: '700 60px Georgia, serif' },
  { text: 'Gebakken vis', bg: '#2c86a8', ink: '#ffffff', font: 'italic 700 58px Georgia, serif' },
  { text: 'SOUVENIRS', bg: '#e07a2c', ink: '#ffffff', font: '700 58px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Churros & oliebollen', bg: '#d8437a', ink: '#fff3da', font: 'italic 700 46px Georgia, serif' },
  { text: 'SURINAAMSE SNACKS', bg: '#2f7a45', ink: '#ffe45a', font: '700 42px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Hotellinnen', bg: '#ffffff', ink: '#24365c', font: 'italic 700 58px Georgia, serif' },
  { text: 'BEDDENGOED', bg: '#6d86b8', ink: '#ffffff', font: '700 56px "Trebuchet MS", Arial, sans-serif' },
  { text: 'Honing', bg: '#e9a52a', ink: '#4a2a14', font: 'italic 700 62px Georgia, serif' },
  { text: 'BIOLOGISCH', bg: '#4f7f3a', ink: '#fdf6dc', font: '700 56px "Trebuchet MS", Arial, sans-serif' },
];
export const POFFERTJES_CELL = 11;
export const SIGN_OF_GOODS: Readonly<Record<GoodsKind, readonly number[]>> = {
  produce: [0, 1], fish: [2, 3], cheese: [4, 5], flowers: [6, 7], fabric: [8], rack: [8], bolts: [9], general: [10],
  flea: [12], rails: [13], books: [14], plants: [15], snacks: [16],
  bread: [18, 19], nuts: [20, 21], olives: [22, 23], waffles: [24, 25], juice: [26, 27], spices: [28, 29], care: [30], socks: [31, 32], phones: [33],
  sausage: [34], hotfood: [35, 17], wool: [36], bags: [37], jewels: [38], coffee: [39],
};
/** Looks that sell something else than their trade's first look, by look number (stallLooks.ts). */
const SIGN_OF_LOOK: Readonly<Partial<Record<GoodsKind, Readonly<Record<number, readonly number[]>>>>> = {
  general: { 1: [40], 2: [41], 3: [48] }, fish: { 2: [47] }, waffles: { 1: [49] }, snacks: { 1: [42] }, bolts: { 1: [43] }, fabric: { 1: [44] }, books: { 1: [45] },
};
export const signsFor = (goods: GoodsKind, look: number): readonly number[] => SIGN_OF_LOOK[goods]?.[look] ?? SIGN_OF_GOODS[goods];
/** Texture offset of a cell from the first one (u to the right, v down). */
export const signOffset = (cell: number): [number, number] => [(cell % 2) * CELL_W / ATLAS_W, Math.floor(cell / 2) * CELL_H / ATLAS_H];

/** The De Hallen board and the yellow bicycle-parking sign beside it (2018-07-29 panorama), below the stall boards. */
const HALLEN = { x: 0, y: 2240, w: 640, h: 400 }, BIKES = { x: 672, y: 2240, w: 320, h: 320 };

export type SignMesh = MarketMesh & { uvs: Float32Array };
/** Upright rectangle facing +y (its left edge, seen from the front, at the larger x) with an atlas rectangle on it. */
function board(faces: { x0: number; x1: number; y: number; z0: number; z1: number; px: { x: number; y: number; w: number; h: number } }[], id: SignMesh['id']): SignMesh {
  const b = new Soup(), uv: number[] = [];
  for (const { x0, x1, y, z0, z1, px } of faces) {
    b.quad([x1, y, z0], [x0, y, z0], [x0, y, z1], [x1, y, z1], '#ffffff');
    const u0 = px.x / ATLAS_W, u1 = (px.x + px.w) / ATLAS_W, v0 = 1 - (px.y + px.h) / ATLAS_H, v1 = 1 - px.y / ATLAS_H;
    uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }
  return { ...b.done(id), uvs: Float32Array.from(uv) };
}
const inset = (r: { x: number; y: number; w: number; h: number }, d = 2) => ({ x: r.x + d, y: r.y + d, w: r.w - 2 * d, h: r.h - 2 * d });
const FIRST = inset({ x: 0, y: 0, w: CELL_W, h: CELL_H });
export const BOARD = { w: 2.3, h: 0.36 } as const;
/** On the canvas edge, over the aisle. */
export const signTopModel = (): SignMesh => board([{ x0: -BOARD.w / 2, x1: BOARD.w / 2, y: STALL.overhang + 0.03, z0: 2.28, z1: 2.28 + BOARD.h, px: FIRST }], 'sign-top');
/** On the counter's front, under a parasol. */
export const signSkirtModel = (): SignMesh => board([{ x0: -BOARD.w / 2, x1: BOARD.w / 2, y: 0.075, z0: 0.34, z1: 0.34 + BOARD.h, px: FIRST }], 'sign-skirt');
/** Fits the frame hallenEntrance.ts builds. */
export const hallenSignModel = (): SignMesh => board([
  { x0: -1.38, x1: 1.38, y: 0.47, z0: 3.42, z1: 5.145, px: HALLEN },
  { x0: 2.42, x1: 3.42, y: 0.2, z0: 3.15, z1: 4.15, px: BIKES },
], 'hallen-sign');

/** The part of a 2D context the painter uses. */
export type Painter = Pick<CanvasRenderingContext2D, 'fillStyle' | 'strokeStyle' | 'lineWidth' | 'font' | 'textAlign' | 'textBaseline' | 'fillRect' | 'strokeRect' | 'fillText' | 'beginPath' | 'moveTo' | 'lineTo' | 'closePath' | 'fill' | 'stroke'>;
export function paintSigns(g: Painter): void {
  g.textAlign = 'center'; g.textBaseline = 'middle';
  SIGN_CELLS.forEach((c, i) => {
    const x = (i % 2) * CELL_W, y = Math.floor(i / 2) * CELL_H;
    g.fillStyle = c.bg; g.fillRect(x, y, CELL_W, CELL_H);
    g.strokeStyle = c.ink; g.lineWidth = 3; g.strokeRect(x + 8, y + 8, CELL_W - 16, CELL_H - 16);
    g.fillStyle = c.ink; g.font = c.font; g.fillText(c.text, x + CELL_W / 2, y + CELL_H / 2 + 3, CELL_W - 48);
  });
  const H = HALLEN, cx = H.x + H.w / 2;
  g.fillStyle = '#d9dcde'; g.fillRect(H.x, H.y, H.w, H.h);
  g.fillStyle = '#26282a';
  g.font = '500 108px Futura, "Century Gothic", "Trebuchet MS", Arial, sans-serif'; g.fillText('DE HALLEN', cx, H.y + 118, H.w - 70);
  g.font = '400 54px Futura, "Century Gothic", "Trebuchet MS", Arial, sans-serif'; g.fillText('A M S T E R D A M', cx, H.y + 200, H.w - 78);
  g.font = '500 56px Futura, "Century Gothic", "Trebuchet MS", Arial, sans-serif'; g.fillText('ENTREE', cx, H.y + 312, 240);
  for (const s of [-1, 1]) { const x = cx + s * 218; g.beginPath(); g.moveTo(x - 56, H.y + 290); g.lineTo(x + 56, H.y + 290); g.lineTo(x, H.y + 338); g.closePath(); g.fill(); }
  const B = BIKES;
  g.fillStyle = '#f5b90f'; g.fillRect(B.x, B.y, B.w, B.h);
  g.fillStyle = '#26282a'; g.font = '700 42px "Arial Narrow", Arial, sans-serif';
  g.fillText('Fietsenstalling', B.x + 136, B.y + 96, 232); g.fillText('Gratis parkeren', B.x + 136, B.y + 214, 232);
  g.fillRect(B.x + 281, B.y + 60, 7, 220); g.beginPath(); g.moveTo(B.x + 266, B.y + 74); g.lineTo(B.x + 303, B.y + 74); g.lineTo(B.x + 284.5, B.y + 36); g.closePath(); g.fill();
}
