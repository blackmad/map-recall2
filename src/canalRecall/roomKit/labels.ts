/**
 * The labels on the shelves (David 2026-12-25 of the Albert Heijn: "I think because the boxes don't have labels? looks a
 * little too chaotic"). One picture sheet is shared by every room: a pack's front is one square with its place on the sheet
 * in the vertex's colour bytes (mesh.ts `label`), so labels cost no draw call and fewer triangles than the plain boxes had.
 * Where the sheet is clear the shop's own palette colour shows, so one design is blue at Albert Heijn and red at Dirk.
 */
export const LABEL_COLS = 8, LABEL_ROWS = 4, CELL_W = 128, CELL_H = 256;

type Art = 'box' | 'bag' | 'carton' | 'bottle' | 'can' | 'tube';
/** `white`: a pale pack with a coloured band; else a coloured pack with a pale panel. `dot`: what is pictured on it. */
export type Label = { cell: number; word: string; art: Art; white: boolean; dot: string };
const L: Label[] = [];
const label = (word: string, art: Art, white: boolean, dot: string): Label => { const l = { cell: L.length, word, art, white, dot }; L.push(l); return l; };
/** Dutch words, as on the shelf; no real brands. */
export const LABEL = {
  haver: label('HAVER', 'box', true, '#d8a24a'), pasta: label('PASTA', 'bag', false, '#f0cf6a'), koffie: label('KOFFIE', 'bag', false, '#5a3520'), thee: label('THEE', 'box', true, '#7aa04a'),
  rijst: label('RIJST', 'box', true, '#e9dfc4'), koekjes: label('KOEKJES', 'box', false, '#c98a45'), chips: label('CHIPS', 'bag', false, '#f2c23a'), muesli: label('MUESLI', 'box', true, '#a8562f'),
  melk: label('MELK', 'carton', true, '#8fc0e0'), sap: label('SAP', 'carton', false, '#f08a24'), yoghurt: label('YOGHURT', 'carton', true, '#e86a8a'), water: label('WATER', 'bottle', true, '#6ab0dc'),
  olie: label('OLIE', 'bottle', false, '#8a9a2c'), saus: label('SAUS', 'bottle', false, '#c8352c'), siroop: label('SIROOP', 'bottle', true, '#b8283a'), fris: label('FRIS', 'bottle', false, '#f4f1ea'),
  soep: label('SOEP', 'can', false, '#e0642c'), bonen: label('BONEN', 'can', true, '#a85a32'), tomaat: label('TOMAAT', 'can', true, '#d2352b'), mais: label('MAIS', 'can', false, '#f4cf3a'),
  was: label('WAS', 'box', false, '#f4f1ea'), afwas: label('AFWAS', 'bottle', false, '#f4f1ea'), zeep: label('ZEEP', 'box', true, '#8ac0b0'), kat: label('KAT', 'bag', true, '#6a5a4a'),
  shampoo: label('SHAMPOO', 'bottle', true, '#c9a0d0'), douche: label('DOUCHE', 'bottle', false, '#e4f2f4'), creme: label('CRÈME', 'box', true, '#f0b8b0'), vitamine: label('VITAMINE', 'box', true, '#f0a030'),
  pleister: label('PLEISTER', 'box', false, '#e8c8a8'), tand: label('TANDPASTA', 'tube', true, '#4ab0b0'), luiers: label('LUIERS', 'bag', false, '#f7d9c8'), parfum: label('PARFUM', 'box', true, '#d8b060'),
} as const;
export const LABELS: readonly Label[] = L;

/** A cell's corners as the two bytes a vertex holds, a texel or two in from its edge so that neighbours do not bleed. */
export function labelBytes(cell: number): [u0: number, u1: number, v0: number, v1: number] {
  const c = cell % LABEL_COLS, r = Math.floor(cell / LABEL_COLS), w = 256 / LABEL_COLS, h = 256 / LABEL_ROWS;
  return [c * w + 1, c * w + w - 1, r * h + 1, r * h + h - 1];
}

const INK = '#2c2f33', PAPER = '#f8f5ec';
/** Paint the whole sheet: clear means "the palette's colour". */
export function paintLabels(x: CanvasRenderingContext2D): void {
  x.clearRect(0, 0, CELL_W * LABEL_COLS, CELL_H * LABEL_ROWS);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const l of L) {
    const X = (l.cell % LABEL_COLS) * CELL_W, Y = Math.floor(l.cell / LABEL_COLS) * CELL_H, W = CELL_W, H = CELL_H, cx = X + W / 2;
    x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip();
    const word = (y: number, px: number, ink: string): void => { x.fillStyle = ink; x.font = `800 ${px}px "Arial Narrow", Arial, sans-serif`; x.fillText(l.word, cx, y, W * (l.white ? 0.84 : 0.72)); };
    const lines = (y: number, n: number, ink: string): void => { x.fillStyle = ink; for (let i = 0; i < n; i++) x.fillRect(cx - W * (0.3 - 0.06 * i), y + i * 11, W * (0.6 - 0.12 * i), 4); };
    const picture = (y: number, r: number): void => {
      x.fillStyle = l.dot; x.beginPath(); x.ellipse(cx, y, r, r * 0.86, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.5)'; x.beginPath(); x.ellipse(cx - r * 0.3, y - r * 0.3, r * 0.34, r * 0.24, -0.5, 0, Math.PI * 2); x.fill();
      x.fillStyle = 'rgba(40,30,20,0.22)'; x.beginPath(); x.ellipse(cx, y + r * 0.5, r * 0.72, r * 0.24, 0, 0, Math.PI * 2); x.fill();
    };
    if (l.white) {
      // A pale pack: the shop's colour is one band with the name on it, the picture under it.
      x.fillStyle = PAPER; x.fillRect(X, Y, W, H); x.clearRect(X, Y + H * 0.16, W, H * 0.24);
      word(Y + H * 0.285, 34, '#ffffff'); picture(Y + H * 0.62, W * 0.3); lines(Y + H * 0.86, 2, '#9a988f');
    } else {
      // A coloured pack: a pale panel with the name and the picture.
      x.fillStyle = PAPER; x.beginPath(); x.roundRect(X + W * 0.09, Y + H * 0.2, W * 0.82, H * 0.52, 14); x.fill();
      word(Y + H * 0.31, 32, INK); picture(Y + H * 0.53, W * 0.24); lines(Y + H * 0.83, 2, 'rgba(255,255,255,0.75)');
    }
    // The gap to the next pack, and what tells a bag, a carton and a box apart.
    x.fillStyle = 'rgba(20,18,16,0.34)'; x.fillRect(X, Y, 3, H); x.fillRect(X + W - 3, Y, 3, H);
    if (l.art === 'bag') { x.fillStyle = 'rgba(20,18,16,0.2)'; x.fillRect(X, Y + H * 0.07, W, 3); x.fillStyle = 'rgba(255,255,255,0.28)'; x.fillRect(X, Y, W, H * 0.07); }
    if (l.art === 'carton') { x.fillStyle = 'rgba(20,18,16,0.14)'; x.fillRect(X, Y, W, H * 0.1); }
    x.restore();
  }
}
