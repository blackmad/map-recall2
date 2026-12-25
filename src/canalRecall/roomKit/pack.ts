/**
 * A trade's modules as one file (`<trade>.bin`): baked vertices at three levels, 12 bytes each, and 16-bit indices.
 *   u32 magic, u32 header bytes, header JSON (padded to 4), then each level's vertices and indices.
 * A vertex: int16 x, y, z in 1/4096 m; int8 normal x, y (z from them, its sign in the slot byte's top bit); rgb the
 * light-times-albedo as the square root of its share of LIGHT_MAX; u8 slot (palette column, 16 gloss, 32 glow, 64 a label
 * whose rgb is then its light and its u and v on the shared sheet (labels.ts), 128 the normal points down).
 */
export const PACK_MAGIC = 0x314b4d52, UNITS_PER_M = 4096, LIGHT_MAX = 1.8, VERTEX_BYTES = 12;
export type PackLevel = { /** Byte offsets into the file, and counts. */ v: number; vn: number; i: number; in: number };
export type PackModule = { id: string; w: number; d: number; h: number; at: 'wall' | 'floor' | 'window' | 'hang'; levels: PackLevel[] };
export type Pack = { modules: PackModule[]; buffer: ArrayBuffer };

export type RawLevel = { pos: ArrayLike<number>; nor: ArrayLike<number>; /** Linear light times albedo. */ lit: ArrayLike<number>; slot: ArrayLike<number>; idx: ArrayLike<number> };

export function encodePack(modules: ReadonlyArray<Omit<PackModule, 'levels'> & { levels: RawLevel[] }>): Uint8Array {
  const parts: Uint8Array[] = [], head: PackModule[] = [];
  let at = 0;
  const push = (b: Uint8Array): number => { const o = at; parts.push(b); at += b.byteLength; const pad = (4 - at % 4) % 4; if (pad) { parts.push(new Uint8Array(pad)); at += pad; } return o; };
  for (const m of modules) head.push({ id: m.id, w: m.w, d: m.d, h: m.h, at: m.at, levels: m.levels.map(l => {
    const n = l.pos.length / 3, b = new DataView(new ArrayBuffer(n * VERTEX_BYTES));
    if (n > 65535) throw new Error(`room kit: ${m.id} has ${n} vertices, more than 16-bit indices reach`);
    for (let i = 0; i < n; i++) {
      const o = i * VERTEX_BYTES;
      for (let k = 0; k < 3; k++) b.setInt16(o + k * 2, Math.max(-32768, Math.min(32767, Math.round(l.pos[i * 3 + k] * UNITS_PER_M))), true);
      b.setInt8(o + 6, Math.round(l.nor[i * 3] * 127)); b.setInt8(o + 7, Math.round(l.nor[i * 3 + 1] * 127));
      for (let k = 0; k < 3; k++) b.setUint8(o + 8 + k, Math.round(255 * Math.sqrt(Math.max(0, Math.min(1, l.lit[i * 3 + k] / LIGHT_MAX)))));
      b.setUint8(o + 11, l.slot[i] | (l.nor[i * 3 + 2] < 0 ? 128 : 0));
    }
    const v = push(new Uint8Array(b.buffer)), i = push(new Uint8Array(Uint16Array.from(l.idx).buffer));
    return { v, vn: n, i, in: l.idx.length };
  }) });
  let json = JSON.stringify(head); while (json.length % 4) json += ' ';
  const h = new TextEncoder().encode(json), out = new Uint8Array(8 + h.length + at), dv = new DataView(out.buffer);
  dv.setUint32(0, PACK_MAGIC, true); dv.setUint32(4, h.length, true); out.set(h, 8);
  let o = 8 + h.length; for (const p of parts) { out.set(p, o); o += p.byteLength; }
  return out;
}

export function decodePack(buffer: ArrayBuffer): Pack {
  const dv = new DataView(buffer);
  if (buffer.byteLength < 8 || dv.getUint32(0, true) !== PACK_MAGIC) throw new Error('room kit: not a kit file');
  const n = dv.getUint32(4, true), base = 8 + n, modules = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, n))) as PackModule[];
  for (const m of modules) for (const l of m.levels) { l.v += base; l.i += base; }
  return { modules, buffer };
}
