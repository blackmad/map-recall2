// The lettering of a canal cruise mooring: the booth's board and window poster, the hull's side and the feather flag,
// painted once into one sheet that every lettered rectangle of the mooring reads from.
import type { Lettering } from '../streetIcons/cruiseMooring';

const W = 1024, H = 640;
/** Where each face stands on the sheet, in pixels from the top left. */
const AT: Record<Lettering['face'], [x: number, y: number, w: number, h: number]> = {
  board: [0, 0, 600, 352], poster: [608, 0, 288, 134], side: [0, 360, 1024, 71], banner: [904, 0, 88, 346],
};

/** Texture coordinates of a face's corners: bottom left, bottom right, top right, top left. */
export function signUv(face: Lettering['face']): [number, number][] {
  const [x, y, w, h] = AT[face], u0 = x / W, u1 = (x + w) / W, v1 = 1 - y / H, v0 = 1 - (y + h) / H;
  return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
}

export function paintMooringSigns(doc: { createElement(tag: string): any }, operator: string, scale = 1): any {
  const canvas = doc.createElement('canvas');
  canvas.width = Math.max(1, Math.round(W * scale));
  canvas.height = Math.max(1, Math.round(H * scale));
  const c = canvas.getContext('2d'); if (!c) return null;
  if (scale !== 1) c.scale(scale, scale);
  const slate = '#2f3a41', orange = '#f08a3e', white = '#fbf8ef', sans = 'Arial, Helvetica, sans-serif';
  const text = (t: string, x: number, y: number, font: string, colour: string, wide: number) => { c.font = font; c.fillStyle = colour; c.fillText(t, x, y, wide); };
  c.textBaseline = 'middle'; c.textAlign = 'center';
  c.fillStyle = slate; c.fillRect(...AT.board);
  text(operator, 300, 78, `900 112px ${sans}`, white, 540); text('canal cruises', 300, 172, `700 62px ${sans}`, orange, 520);
  // The boat on the board: a hull under a ribbed roof.
  c.fillStyle = orange; c.beginPath(); c.moveTo(70, 286); c.lineTo(540, 270); c.lineTo(490, 326); c.lineTo(110, 326); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(120, 272); c.lineTo(150, 226); c.lineTo(430, 222); c.lineTo(470, 262); c.closePath(); c.fill();
  c.strokeStyle = slate; c.lineWidth = 7; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(168 + i * 48, 262); c.lineTo(178 + i * 45, 232); c.stroke(); }
  c.fillStyle = '#20272b'; c.fillRect(...AT.poster);
  text('1hr Canal', 752, 42, `italic 700 50px Georgia, serif`, white, 268); text('Cruise', 752, 96, `italic 700 50px Georgia, serif`, white, 268);
  c.fillStyle = '#23262b'; c.fillRect(...AT.side);
  c.textAlign = 'left'; text(operator, 120, 398, `900 60px ${sans}`, white, 330); text('canal cruises', 480, 398, `700 52px ${sans}`, orange, 420);
  const [bx, by, bw, bh] = AT.banner;
  c.fillStyle = '#d9512c'; c.fillRect(bx, by, bw, bh);
  c.save(); c.translate(bx + bw / 2, by + bh / 2); c.rotate(-Math.PI / 2); c.textAlign = 'center'; text(operator, 0, 3, `900 62px ${sans}`, white, bh - 30); c.restore();
  return canvas;
}
