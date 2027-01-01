// Runs in the page: keeps the house chunks the worker made for signed jobs (`?finishedHouses=record`), for packHouses.ts.
import type { Page } from 'playwright';
import type { Recorded } from './packHouses';

/** Before the game's own scripts. */
export const record = () => {
  const w = window as any, jobs: unknown[] = w.__jobs = [], signs = new Map<string, { sign: string; houses?: number[]; neighbours?: number[]; ids?: string[] }>(), kept: Map<string, any> = w.__kept = new Map();
  const keep = (d: any) => {
    const arrays: any = {}, rest: any = {};
    for (const [k, v] of Object.entries<any>(d.chunk)) if (ArrayBuffer.isView(v)) arrays[k] = [v.constructor.name, new Uint8Array(v.buffer as ArrayBuffer, v.byteOffset, v.byteLength).slice()]; else rest[k] = v;
    kept.set(d.key, { ...signs.get(`${d.key}#${d.gen}`), ms: d.ms, rest: JSON.stringify(rest), arrays });
  };
  w.Worker = class extends Worker {
    constructor(...a: any[]) {
      super(...(a as [any]));
      this.addEventListener('message', (e: any) => {
        const d = e.data;
        if (typeof d?.key === 'string' && d.chunk && d.ms != null) jobs.push({ key: d.key, ms: Math.round(d.ms), vertices: d.chunk.vertexCount ?? 0 });
        if (signs.has(`${d?.key}#${d?.gen}`) && d.chunk) keep(d);
      });
    }
    postMessage(m: any, ...r: any[]) { if (m?.sign) signs.set(`${m.key}#${m.gen}`, { sign: m.sign, houses: m.houses, neighbours: m.neighbours, ids: m.houses && m.features.map((f: any) => String(f.properties.id)) }); return (super.postMessage as any)(m, ...r); }
  };
};

/** The chunks kept so far that hold anything, taken out of the page. */
export async function takeRecorded(page: Page): Promise<Recorded[]> {
  const out: Recorded[] = [];
  for (const key of await page.evaluate(() => [...(window as any).__kept].filter(([, d]) => d.arrays.positions[1].length).map(([k]) => k as string))) out.push(await page.evaluate(key => {
    const kept = (window as any).__kept, d = kept.get(key), b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
    kept.delete(key);
    return { ...d, key, arrays: Object.fromEntries(Object.entries<any>(d.arrays).map(([k, [t, u]]) => [k, [t, b64(u)]])) };
  }, key));
  await page.evaluate(() => (window as any).__kept.clear());
  return out;
}
