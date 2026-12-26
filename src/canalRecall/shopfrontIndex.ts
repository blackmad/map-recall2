// The shopfront browser's index (lane shopfront-browser-20261116): one entry per generic template and per chain with the
// number of pands that draw it and an example pand for the "See it in the game" link. Pure; written by
// scripts/retail-ground/shopfront-gallery.ts, its pictures by shopfront-thumbs-3d.ts.

/** shop-templates.json rows: [template index, lng, lat, word ('@<chain>' or a name), nearest flag]. */
export type ShopTemplateRow = [number, number, number, string?, number?];
export type ShopTemplateExtract = { templates: string[]; buildings: Record<string, ShopTemplateRow>; trade?: Record<string, string>; refine?: Record<string, string>; names?: Record<string, string> };
export type ShopfrontEntry = {
  id: string; kind: 'chain' | 'template'; name: string; template: string; pands: number;
  example: { pand: string; lng: number; lat: number } | null;
  /** The name lettered on a generic front in the gallery. */
  word?: string;
  /** The chain's measured brand style draws by default (ACCEPTED_BRANDS). */
  brandAccepted: boolean;
  /** Where the logo came from (Wikimedia Commons page or the chain's own site), when the chain has one. */
  logoSource?: string;
  /** False when the game draws no template for it yet (a chain type that has not won its blind): no thumbnail. */
  drawn?: boolean;
  thumb: string | null;
};
export type ShopfrontIndexInput = {
  extract: ShopTemplateExtract;
  /** Templates that are chains in themselves (CHAIN_TEMPLATES): id = the template key. */
  chainTemplates: readonly string[];
  /** Templates that draw only under a chain (CHAIN_TYPE_TEMPLATES): no generic card. */
  chainTypeTemplates: readonly string[];
  chains: Readonly<Record<string, { name: string; template: string }>>;
  names?: Readonly<Record<string, string>>;
  words?: Readonly<Record<string, string | undefined>>;
  brandAccepted: (key: string) => boolean;
  logoSource: (key: string, kind: 'chain' | 'template') => string | undefined;
  thumbBase: string;
  /** Examples are the pands nearest here, so the link lands somewhere a player rides. */
  centre?: { lng: number; lat: number };
  /** The room a listing gives a named shop of a template (roomKit/shopSlot.ts listedKind): a kind several shops share has a card of its own. */
  roomOf?: (template: string, name: string) => string | undefined;
  /** What to call a card of its own, by room. */
  roomNames?: Readonly<Record<string, string>>;
};
/** Fewer shops of one listed kind than this stay in their template's count. */
export const ROOM_CARD_MIN = 5;

/** 'brownBar' -> 'Brown bar'. */
export const humanise = (key: string): string => {
  const s = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
};
export const thumbFile = (kind: 'chain' | 'template', id: string): string => `${kind === 'chain' ? 'chain' : 'generic'}-${id}.webp`;

export function buildShopfrontIndex(inp: ShopfrontIndexInput): ShopfrontEntry[] {
  const { extract: x } = inp, c = inp.centre ?? { lng: 4.8952, lat: 52.3702 };
  const dist = (r: ShopTemplateRow) => ((r[1] - c.lng) * 0.61) ** 2 + (r[2] - c.lat) ** 2;
  type Acc = { n: number; pand: string; row: ShopTemplateRow | null };
  const acc = new Map<string, Acc>();
  const bump = (id: string, pand: string, row: ShopTemplateRow) => {
    const a = acc.get(id) ?? { n: 0, pand: '', row: null };
    a.n++;
    if (!a.row || dist(row) < dist(a.row) || (dist(row) === dist(a.row) && pand < a.pand)) { a.row = row; a.pand = pand; }
    acc.set(id, a);
  };
  const rooms = new Map<string, { template: string; room: string }>();
  const chainT = new Set(inp.chainTemplates), typeT = new Set(inp.chainTypeTemplates);
  for (const [pand, row] of Object.entries(x.buildings)) {
    const t = x.templates[row[0]], w = row[3] ?? '';
    if (!t) continue;
    if (w.startsWith('@')) { if (inp.chains[w.slice(1)]) bump(`chain:${w.slice(1)}`, pand, row); }
    else if (chainT.has(t)) bump(`template-chain:${t}`, pand, row);
    else if (!typeT.has(t)) {
      const tr = x.trade?.[pand];
      const traded = tr && !chainT.has(tr) && !typeT.has(tr) ? tr : t;
      const ref = x.refine?.[pand];
      const effective = ref && !chainT.has(ref) && !typeT.has(ref) ? ref : traded;
      const room = inp.roomOf?.(effective, x.names?.[pand] ?? w) ?? inp.roomOf?.(effective, w);
      if (!room) { bump(`generic:${effective}`, pand, row); continue; }
      const id = `${effective}-${room}`; rooms.set(id, { template: effective, room }); bump(`room:${id}`, pand, row);
    }
  }
  for (const [id, { template }] of rooms) {
    const a = acc.get(`room:${id}`)!; if (a.n >= ROOM_CARD_MIN) continue;
    rooms.delete(id); const g = acc.get(`generic:${template}`); if (g) g.n += a.n; else acc.set(`generic:${template}`, a);
  }
  const out: ShopfrontEntry[] = [];
  const entry = (kind: 'chain' | 'template', id: string, name: string, template: string, a: Acc | undefined, brandKey: string, logoKind: 'chain' | 'template'): ShopfrontEntry => ({
    id, kind, name, template, pands: a?.n ?? 0,
    example: a?.row ? { pand: a.pand, lng: a.row[1], lat: a.row[2] } : null,
    ...(kind === 'template' && inp.words?.[id] ? { word: inp.words[id] } : {}),
    brandAccepted: inp.brandAccepted(brandKey), ...(inp.logoSource(id, logoKind) ? { logoSource: inp.logoSource(id, logoKind) } : {}),
    thumb: `${inp.thumbBase}${thumbFile(kind, id)}`,
  });
  for (const t of inp.chainTemplates) out.push(entry('chain', t, inp.names?.[t] ?? humanise(t), t, acc.get(`template-chain:${t}`), t, 'template'));
  for (const [k, ch] of Object.entries(inp.chains)) out.push(entry('chain', k, ch.name, ch.template, acc.get(`chain:${k}`), k, 'chain'));
  const allTemplates = new Set([...x.templates, ...Object.values(x.trade ?? {}), ...Object.values(x.refine ?? {})]);
  for (const t of allTemplates) if (!chainT.has(t) && !typeT.has(t)) out.push(entry('template', t, inp.names?.[t] ?? humanise(t), t, acc.get(`generic:${t}`), t, 'template'));
  for (const [id, { template, room }] of rooms) {
    const a = acc.get(`room:${id}`)!, base = inp.names?.[template] ?? humanise(template);
    out.push({ ...entry('template', id, `${base}: ${inp.roomNames?.[room] ?? humanise(room).toLowerCase()}`, template, a, template, 'template'), word: x.names?.[a.pand] ?? a.row![3] ?? '' });
  }
  return out.sort((a, b) => b.pands - a.pands || a.name.localeCompare(b.name));
}
