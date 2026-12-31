// The lettering of the canal cruise landings (streetIcons/cruiseDocks.ts): one sheet a company, painted once, which every
// lettered rectangle of its landings reads from. Words, colours and layout after the 2025 street panoramas; no prices.
import type { DockOperator } from '../streetIcons/cruiseDocks';

type Paint = (c: any, w: number, h: number) => void;
interface Face { w: number; h: number; paint: Paint }
const SANS = 'Arial, Helvetica, sans-serif', NARROW = '"Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif', SERIF = 'Georgia, "Times New Roman", serif';
const WHITE = '#fbf8ef', NAVY = '#262f66', INK = '#2a2c30', YELLOW = '#f2c31c', RED = '#cf2f35', BLUE = '#1f66b0', ORANGE = '#f08a3e';

/** Words in the middle of x, y (shares of the face), at most `wide` of it across. */
const words = (c: any, w: number, h: number, t: string, x: number, y: number, size: number, wide: number, hex: string, font = `900 ${Math.round(size * h)}px ${SANS}`): void => { c.font = font; c.fillStyle = hex; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x * w, y * h, wide * w); };
const fill = (c: any, w: number, h: number, hex: string): void => { c.fillStyle = hex; c.fillRect(0, 0, w, h); };
/** The red swan of the yellow boats. */
const swan = (c: any, x: number, y: number, r: number): void => {
  c.strokeStyle = RED; c.fillStyle = RED; c.lineWidth = r * 0.34; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + r * 0.45, y - r * 0.55); c.bezierCurveTo(x - r * 0.2, y - r * 1.25, x - r * 0.75, y - r * 0.35, x - r * 0.1, y - r * 0.1); c.bezierCurveTo(x + r * 0.55, y + r * 0.1, x + r * 0.35, y + r * 0.5, x - r * 0.3, y + r * 0.45); c.stroke();
  c.beginPath(); c.ellipse(x + r * 0.05, y + r * 0.55, r * 0.72, r * 0.3, 0, 0, Math.PI * 2); c.fill();
};
/** A folded paper boat in outline. */
const paperBoat = (c: any, x: number, y: number, r: number, hex: string): void => {
  c.strokeStyle = hex; c.lineWidth = r * 0.12; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - r, y); c.lineTo(x - r * 0.55, y + r * 0.5); c.lineTo(x + r * 0.55, y + r * 0.5); c.lineTo(x + r, y); c.lineTo(x + r * 0.4, y + r * 0.12); c.lineTo(x, y - r * 0.6); c.lineTo(x - r * 0.4, y + r * 0.12); c.closePath(); c.moveTo(x, y - r * 0.6); c.lineTo(x, y + r * 0.5); c.stroke();
};
/** A small picture: sky, a row of gables, the canal and a boat. */
const scene = (c: any, x: number, y: number, w: number, h: number, boat: string): void => {
  c.fillStyle = '#bfe0ee'; c.fillRect(x, y, w, h); const hex = ['#8d4a3b', '#4b4038', '#b98a5c', '#6e3f36', '#d9c9a4', '#54463d'], n = 7;
  for (let i = 0; i < n; i++) { const a = x + i * w / n, b = w / n, t = y + h * (0.22 + (i * 7 % 5) * 0.04); c.fillStyle = hex[i % hex.length]; c.fillRect(a, t + b * 0.4, b, h * 0.7 - (t - y) - b * 0.4); c.beginPath(); c.moveTo(a, t + b * 0.42); c.lineTo(a + b / 2, t); c.lineTo(a + b, t + b * 0.42); c.fill(); c.fillStyle = '#f4efe2'; for (let k = 0; k < 3; k++) for (const d of [0.2, 0.58]) c.fillRect(a + b * d, t + b * 0.55 + k * h * 0.1, b * 0.2, h * 0.055); }
  c.fillStyle = '#4c8291'; c.fillRect(x, y + h * 0.7, w, h * 0.3); c.fillStyle = boat; c.beginPath(); c.moveTo(x + w * 0.18, y + h * 0.74); c.lineTo(x + w * 0.84, y + h * 0.74); c.lineTo(x + w * 0.76, y + h * 0.88); c.lineTo(x + w * 0.24, y + h * 0.88); c.fill(); c.fillStyle = '#e8f3f5'; c.fillRect(x + w * 0.28, y + h * 0.63, w * 0.44, h * 0.11);
};
const tall = (t: string, bg: string, ink: string, mark?: Paint): Paint => (c, w, h) => { fill(c, w, h, bg); c.save(); c.translate(w / 2, h * 0.45); c.rotate(-Math.PI / 2); c.font = `700 ${Math.round(w * 0.42)}px ${SERIF}`; c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 0, h * 0.72); c.restore(); mark?.(c, w, h); };

export const DOCK_FACES: Record<DockOperator, Record<string, Face>> = {
  plas: {
    gate: { w: 1024, h: 136, paint: (c, w, h) => { fill(c, w, h, BLUE); words(c, w, h, 'REDERIJ PLAS', 0.29, 0.53, 0, 0.52, WHITE, `900 98px ${NARROW}`); words(c, w, h, 'RONDVAARTEN', 0.78, 0.55, 0, 0.36, WHITE, `900 62px ${NARROW}`); } },
    side: { w: 1024, h: 71, paint: (c, w, h) => { fill(c, w, h, '#f3f1ea'); for (const [x, d] of [[0.24, 1], [0.76, -1]]) for (const [i, hex] of [[0, RED], [1, NAVY]] as const) { c.fillStyle = hex; const a = w * (x - 0.1), y = h * (0.22 + i * 0.32); c.beginPath(); c.moveTo(a + (d > 0 ? i * 12 : 0), y); c.lineTo(a + w * 0.2 - (d < 0 ? i * 12 : 0), y); c.lineTo(a + w * 0.2 - (d < 0 ? 12 + i * 12 : 0), y + h * 0.24); c.lineTo(a + (d > 0 ? 12 + i * 12 : 0), y + h * 0.24); c.fill(); } words(c, w, h, 'plas', 0.5, 0.46, 1, 0.24, BLUE); } },
  },
  stromma: {
    gate: { w: 1024, h: 142, paint: (c, w, h) => { fill(c, w, h, YELLOW); swan(c, 84, h * 0.5, 46); words(c, w, h, 'CANAL TOURS AMSTERDAM', 0.56, 0.54, 0, 0.8, INK, `700 70px ${SERIF}`); } },
    side: { w: 1024, h: 71, paint: (c, w, h) => { fill(c, w, h, '#f3f1ea'); c.fillStyle = YELLOW; c.fillRect(0, 0, w, h * 0.14); swan(c, w * 0.5, h * 0.55, 26); words(c, w, h, 'CANAL TOURS', 0.24, 0.6, 0, 0.42, INK, `700 46px ${SERIF}`); words(c, w, h, 'AMSTERDAM', 0.76, 0.6, 0, 0.4, INK, `700 46px ${SERIF}`); } },
    tickets: { w: 480, h: 112, paint: (c, w, h) => { fill(c, w, h, YELLOW); words(c, w, h, 'TICKETS', 0.5, 0.54, 0.74, 0.9, INK); } },
    flag: { w: 96, h: 340, paint: tall('CANAL TOURS', YELLOW, INK, (c, w, h) => swan(c, w / 2, h * 0.89, 26)) },
    billboard: { w: 520, h: 236, paint: (c, w, h) => { fill(c, w, h, YELLOW); words(c, w, h, 'CANAL CRUISE', 0.5, 0.15, 0.19, 0.9, INK); words(c, w, h, 'IN AMSTERDAM', 0.5, 0.33, 0.13, 0.9, RED); scene(c, 40, h * 0.44, w - 80, h * 0.5, WHITE); } },
  },
  kooij: {
    gate: { w: 640, h: 262, paint: (c, w, h) => { fill(c, w, h, '#7d5a3c'); c.strokeStyle = '#e8d9b0'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20); words(c, w, h, 'REEDERIJ P. KOOIJ', 0.5, 0.17, 0.13, 0.7, '#e8d9b0', `700 34px ${SERIF}`); words(c, w, h, 'THE ORIGINAL AMSTERDAM', 0.5, 0.36, 0, 0.86, WHITE, `700 34px ${SERIF}`); words(c, w, h, 'CANAL TOUR', 0.5, 0.58, 0, 0.9, WHITE, `900 78px ${SERIF}`); for (let i = 0; i < 4; i++) scene(c, 26 + i * 149, h * 0.75, 141, h * 0.18, '#f0e6c4'); } },
    fascia: { w: 1024, h: 64, paint: (c, w, h) => { fill(c, w, h, '#2c3532'); words(c, w, h, 'RONDVAART', 0.13, 0.54, 0.62, 0.22, WHITE, `700 40px ${SANS}`); words(c, w, h, 'IJ - HAVENS - GRACHTEN', 0.44, 0.54, 0.5, 0.36, WHITE, `700 32px ${SANS}`); words(c, w, h, 'REEDERIJ P. KOOIJ', 0.81, 0.54, 0.62, 0.34, WHITE, `700 38px ${SANS}`); } },
    // Loose letters: the sheet stays clear round them.
    letters: { w: 1024, h: 106, paint: (c, w, h) => { c.lineWidth = 12; c.lineJoin = 'round'; c.strokeStyle = '#b8312c'; c.font = `900 98px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('RONDVAART KOOIJ', w / 2, h * 0.55, w * 0.95); words(c, w, h, 'RONDVAART KOOIJ', 0.5, 0.55, 0, 0.95, '#f2d36a', `900 98px ${SANS}`); } },
    side: { w: 1024, h: 71, paint: (c, w, h) => { fill(c, w, h, '#f0e6c4'); words(c, w, h, 'REEDERIJ  P. KOOIJ', 0.5, 0.54, 0, 0.7, '#a83a32', `italic 700 54px ${SERIF}`); } },
  },
  blueboat: {
    band: { w: 640, h: 120, paint: (c, w, h) => { fill(c, w, h, NAVY); words(c, w, h, 'CANAL CRUISES', 0.5, 0.54, 0, 0.92, WHITE, `900 84px ${NARROW}`); } },
    logo: { w: 320, h: 110, paint: (c, w, h) => { fill(c, w, h, NAVY); c.strokeStyle = WHITE; c.lineWidth = 4; c.strokeRect(8, h * 0.3, w - 16, h * 0.64); c.fillStyle = NAVY; c.fillRect(w * 0.36, 0, w * 0.28, h * 0.4); paperBoat(c, w / 2, h * 0.24, 34, WHITE); words(c, w, h, 'BLUE BOAT', 0.5, 0.65, 0, 0.88, WHITE, `900 46px ${NARROW}`); } },
    poster: { w: 320, h: 165, paint: (c, w, h) => { fill(c, w, h, '#f6f6f2'); c.fillStyle = NAVY; c.beginPath(); c.moveTo(w * 0.2, h * 0.42); c.lineTo(w / 2, h * 0.14); c.lineTo(w * 0.8, h * 0.42); c.lineTo(w / 2, h * 0.7); c.fill(); words(c, w, h, 'TICKETS', 0.5, 0.42, 0, 0.42, WHITE, `900 32px ${SANS}`); } },
    billboard: { w: 1024, h: 352, paint: (c, w, h) => { fill(c, w, h, '#f6f6f2'); paperBoat(c, 118, 60, 42, NAVY); words(c, w, h, 'BLUE BOAT', 0.115, 0.35, 0, 0.18, NAVY, `900 34px ${NARROW}`); words(c, w, h, 'Canal cruises through', 0.55, 0.13, 0, 0.6, NAVY, `700 52px ${SANS}`); words(c, w, h, 'the heart of Amsterdam', 0.55, 0.3, 0, 0.6, NAVY, `700 52px ${SANS}`); for (let i = 0; i < 3; i++) scene(c, 30 + i * 326, h * 0.46, 312, h * 0.46, NAVY); } },
    side: { w: 1024, h: 71, paint: (c, w, h) => { fill(c, w, h, NAVY); words(c, w, h, 'BLUE BOAT', 0.42, 0.55, 0, 0.5, WHITE, `900 68px ${NARROW}`); paperBoat(c, w * 0.68, h * 0.52, 34, WHITE); } },
  },
  lovers: {
    fascia: { w: 1024, h: 82, paint: (c, w, h) => { fill(c, w, h, '#25282b'); words(c, w, h, 'LOVERS', 0.33, 0.55, 0, 0.4, WHITE, `900 72px ${SANS}`); words(c, w, h, 'canal cruises', 0.7, 0.53, 0, 0.4, ORANGE, `700 58px ${SANS}`); } },
    side: { w: 1024, h: 71, paint: (c, w, h) => { fill(c, w, h, '#23262b'); words(c, w, h, 'LOVERS', 0.3, 0.55, 0, 0.34, WHITE, `900 60px ${SANS}`); words(c, w, h, 'canal cruises', 0.68, 0.53, 0, 0.42, ORANGE, `700 52px ${SANS}`); } },
    flag: { w: 96, h: 340, paint: tall('LOVERS', '#d9512c', WHITE) },
  },
};

const GAP = 4;
/** Where each face stands on its company's sheet: one under the other. */
function layout(op: DockOperator): { w: number; h: number; at: Record<string, [x: number, y: number, w: number, h: number]> } {
  const at: Record<string, [number, number, number, number]> = {}; let y = GAP, w = 0;
  for (const [name, f] of Object.entries(DOCK_FACES[op])) { at[name] = [GAP, y, f.w, f.h]; y += f.h + GAP * 2; w = Math.max(w, f.w + GAP * 2); }
  return { w, h: y, at };
}
/** Texture coordinates of a face's corners: bottom left, bottom right, top right, top left. */
export function dockSignUv(op: DockOperator, face: string): [number, number][] {
  const s = layout(op), [x, y, w, h] = s.at[face], u0 = x / s.w, u1 = (x + w) / s.w, v0 = 1 - (y + h) / s.h, v1 = 1 - y / s.h;
  return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
}
export function paintDockSigns(doc: { createElement(tag: string): any }, op: DockOperator, scale = 1): any {
  const s = layout(op), canvas = doc.createElement('canvas');
  canvas.width = Math.max(1, Math.round(s.w * scale));
  canvas.height = Math.max(1, Math.round(s.h * scale));
  const c = canvas.getContext('2d'); if (!c) return null;
  if (scale !== 1) c.scale(scale, scale);
  for (const [name, f] of Object.entries(DOCK_FACES[op])) { const [x, y, w, h] = s.at[name]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); f.paint(c, w, h); c.restore(); }
  return canvas;
}
