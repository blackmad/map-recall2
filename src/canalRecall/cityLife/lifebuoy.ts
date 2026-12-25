// Our own lifebuoy for the houseboat walls: a red ring with four white bands, in two flat colours. Origin in its middle, flat
// against a wall behind it (x), z up. Metres. The borrowed one had grime and torn tape in its picture (David, 2026-12-25).
export interface LifeMesh { positions: number[]; normals: number[]; colours: number[] }
const RING = 0.3, TUBE = 0.08, AROUND = 24, ACROSS = 7;
/** Linear light, as vertex colours are read. */
const RED = [0.76, 0.075, 0.045], WHITE = [0.93, 0.92, 0.88];

export function lifebuoy(): LifeMesh {
  const out: LifeMesh = { positions: [], normals: [], colours: [] };
  const put = (i: number, j: number, c: number[]) => {
    const a = (i - 1) / AROUND * 2 * Math.PI, b = j / ACROSS * 2 * Math.PI, r = RING + TUBE * Math.cos(b);
    out.positions.push(TUBE * Math.sin(b), Math.cos(a) * r, Math.sin(a) * r);
    out.normals.push(Math.sin(b), Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b)); out.colours.push(...c);
  };
  // Two of every six steps round are a white band, on the four diagonals.
  for (let i = 0; i < AROUND; i++) for (let j = 0; j < ACROSS; j++) {
    const c = (i + 3) % 6 < 2 ? WHITE : RED;
    for (const [u, v] of [[0, 0], [1, 1], [0, 1], [0, 0], [1, 0], [1, 1]]) put(i + u, j + v, c);
  }
  return out;
}
