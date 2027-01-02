/**
 * How a long ride changes while the phone warms up. David's iPhone slowed down within the first or second ride of 25 s
 * (2 Jan 2027): the same street took 5 ms of our work a frame, then 7 to 10. One figure for three minutes would hide that,
 * so a long ride (`rideS=` of WEAR_FROM_S or more) also gets one for every half minute.
 */
import { HR_FLAG, type HitchRecorder } from '../engine/hitchRecorder.ts';
import { HITCH_MS } from './watch.ts';

export const PIECE_MS = 30_000, WEAR_FROM_S = 90;

type Rows = Pick<HitchRecorder, 't' | 'cpu' | 'flags'>;
/** Our work in half of the drawn frames since `from` (clock ms), and all of it as a part of the time, %. */
export function workSince(rows: Rows, from: number, to: number): { own: number; busy: number } {
  const own: number[] = []; let all = 0;
  for (let i = 0; i < rows.t.length; i++) if (rows.t[i] >= from && rows.t[i] < to) { const ms = rows.cpu[i] / 50; all += ms; if (rows.flags[i] & HR_FLAG.drawn) own.push(ms); }
  own.sort((a, b) => a - b);
  return { own: own[own.length >> 1] ?? 0, busy: Math.round(all / Math.max(1, to - from) * 100) };
}

export class Wear {
  private from = 0; private frames = 0; private stood = 0;
  private readonly pieces: string[] = [];
  /** One drawn frame that ended at `now` and took `ms`; `rows` is read once for every half minute. */
  drawn(now: number, ms: number, rows: Rows | undefined): void {
    this.from ||= now - ms;
    this.frames++; if (ms >= HITCH_MS) this.stood += ms;
    if (now - this.from < PIECE_MS) return;
    const s = (now - this.from) / 1000, w = rows ? workSince(rows, this.from, now) : { own: 0, busy: 0 };
    this.pieces.push(`${w.own.toFixed(1)}/${w.busy}/${Math.round(this.frames / s)}/${(this.stood / s / 10).toFixed(1)}`);
    this.from = now; this.frames = this.stood = 0;
  }
  /** `each 30 s own/busy%/fps/stood%: 5.1/28/55/1.2 7.4/…`; the rest after the last whole piece is left out. */
  text(): string { return this.pieces.length ? `each 30 s own/busy%/fps/stood%: ${this.pieces.join(' ')}` : ''; }
}
