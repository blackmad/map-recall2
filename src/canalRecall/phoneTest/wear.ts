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
  private frames = 0; private stood = 0; private times: number[] = [];
  private readonly pieces: string[] = [];
  /** `from`: when the ride set off, clock ms. */
  constructor(private from = 0) {}
  /** One drawn frame that ended at `now` and took `ms`; `rows` is read once for every half minute. */
  drawn(now: number, ms: number, rows: Rows | undefined, city?: () => string): void {
    this.from ||= now - ms;
    this.frames++; this.times.push(ms); if (ms >= HITCH_MS) this.stood += ms;
    if (now - this.from < PIECE_MS) return;
    const s = (now - this.from) / 1000, w = rows ? workSince(rows, this.from, now) : { own: 0, busy: 0 };
    this.pieces.push(`${w.own.toFixed(1)}/${w.busy}/${Math.round(this.frames / s)}/${Math.round(this.times.sort((a, b) => a - b)[this.times.length >> 1])}/${(this.stood / s / 10).toFixed(1)}${city ? `/${city()}` : ''}`);
    // By the clock: counted from the last frame, the pieces slipped and the sixth of three minutes was never whole.
    this.from += PIECE_MS; if (now - this.from >= PIECE_MS) this.from = now; this.frames = this.stood = 0; this.times = [];
  }
  /** `each 30 s own/busy%/fps/mid ms/stood%/blocks/ktris: 5.1/28/55/17/1.2/13.13.9/950 7.4/…` (`mid`: the middle frame; an even 33 means that Safari itself holds the page back); the rest after the last whole piece is left out. */
  text(): string { return this.pieces.length ? `each 30 s own/busy%/fps/mid ms/stood%/blocks/ktris: ${this.pieces.join(' ')}` : ''; }
}

/** How much city stands there: squares with houses, with their windows and with their far shape, and thousands of triangles drawn. A phone that builds houses itself falls behind and draws a barer, cheaper city than one that gets them from files. */
export function cityText(chunks: ReadonlyMap<string, unknown> | undefined, triangles: number | undefined): string {
  const n = (kind: string) => [...chunks?.keys() ?? []].filter(k => k.startsWith(kind)).length;
  return `${n('near:')}.${n('extras:')}.${n('coarse:')}/${Math.round((triangles ?? 0) / 1000)}`;
}
