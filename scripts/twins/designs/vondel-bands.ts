/** Courses of pale stones that alternate with brick, level with the wall. */
import {rect, type Col, type House, type Pt} from '../house.ts';

export type At = (h: House, ts: number[], w: number, dark: boolean, two: boolean) => void;
/** Stones `w` wide with as much brick between them, left out where an opening or its frame is. */
export const deepBands = (h: House, y: number, H: number, w: number, c: Col) => { const n = Math.round(h.W / (2 * w)), s = h.W / n, inside = (x: number, q: Pt[]) => { const xs = q.map(v => v[0]), ys = q.map(v => v[1]); return x > Math.min(...xs) - w * 0.7 && x < Math.max(...xs) + w * 0.7 && y < Math.max(...ys) && y + H > Math.min(...ys); }; for (let i = 0; i < n; i++) { const x = h.l + (i + 0.5) * s; if (!h.holes.some(q => inside(x, q))) h.p.face(rect(x - w / 2, x + w / 2, y, y + H), [], 0.012, c); } };
