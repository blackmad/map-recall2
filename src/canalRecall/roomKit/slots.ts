/**
 * Where a shop's room goes. The mesh worker finds a shop's window bays while it builds the street wall; with the kit on
 * it records each bay here in place of building the room's triangles, and the slots travel back with the wall's chunk.
 * So a room needs no job of its own: it is there when its wall is (roomKit/layer.ts).
 */
import { fitRoom, type DepthSpan } from './fit.js';
import type { Kind } from './plans.js';
import { oneShopOn } from '../retailBays/flag.js';

export type RoomSlot = {
  /** The pand (its ground lift moves the room), and the shop: its name's key, or its template. */
  id: string; key: string; trade: Kind; seed: string;
  /** Wall frame: a point of the wall line, along it, out of it (chunk metres). */
  e: { x0: number; y0: number; ux: number; uy: number; nx: number; ny: number };
  /** The bay's glass and its share of the room along the wall, floor and window head, depth behind the glass. */
  c0: number; c1: number; r0: number; r1: number; z0: number; z1: number; depth: number; /** How deep the building is along [r0, r1], where that varies. */ spans?: DepthSpan[]; /** Glass foot over the floor. */ sill: number;
  /** The shop's door: its leaf's distance behind the front, and the slant of the building's walls beside it (fit.ts). */ door?: { recess: number; tl: number; tr: number };
};

type G = { location?: { search?: string } };
/**
 * `?roomKit=all` (measuring, scripts/room-kit/cost.mjs): every shop takes one of the kit's trades, whatever it sells, and no
 * rooms chunk is built: the load and the drawing of a city whose trades are all in the kit, before they are made.
 */
export const roomKitAll = (): boolean => /[?&]roomKit=all\b/.test((globalThis as G).location?.search ?? '');
/** How deep a kit room may be where the building has the space (m); the triangle rooms stop at 2.4. */
export const KIT_DEPTH_M = 4.5;
/** A supermarket is a hall: its aisles run this far back where the building does, less what a shop on its other side needs (m). */
export const HALL_DEPTH_M = 11;
/** The building's own depth is asked for this far behind the glass. */
export const PLOT_DEPTH_M = HALL_DEPTH_M + KIT_DEPTH_M;
const HALLS = new Set<Kind>(['albertHeijn', 'supermarket', 'discounter', 'organicShop']);
export const isHall = (trade: Kind): boolean => HALLS.has(trade);
export const maxDepthOf = (trade: Kind): number => (isHall(trade) ? HALL_DEPTH_M : KIT_DEPTH_M);
/** How deep a trade's room goes where the building leaves `plot` metres. */
export const roomDepthOf = (trade: Kind, plot: number): number => (isHall(trade) ? Math.max(Math.min(plot, KIT_DEPTH_M), Math.min(HALL_DEPTH_M, plot - KIT_DEPTH_M)) : Math.min(plot, KIT_DEPTH_M));

/** Which room archetypes (shopProps/archetypes/theme.ts) the kit furnishes. */
const TRADE_OF: Readonly<Record<string, Kind>> = { shoes: 'shoes', sports: 'sports', candy: 'candy', coffeeBar: 'cafe', cafe: 'cafe', bagels: 'cafe', starbucks: 'cafe', 
  bistro: 'restaurant', loetje: 'restaurant', mexican: 'tapas', pizzeria: 'pizzeria', pizzabakkers: 'pizzeria', japanese: 'japanese', asian: 'asian', indian: 'indian', steakhouse: 'grill',
  brownBar: 'brownBar', cocktailBar: 'cocktailBar', queerBar: 'queerBar',
  boutique: 'boutique', clothes: 'boutique', thrift: 'secondHand', lingerie: 'lingerie', kidsClothes: 'kids', bestseller: 'boutique', zeeman: 'discount', episode: 'boutique', simonMeijssen: 'bakery', leather: 'boutique',
  hairdresser: 'hairdresser', kinki: 'hairdresser', beautySalon: 'beautySalon', cosmetics: 'beautySalon', rituals: 'beautySalon',
  office: 'office', telecom: 'telecom', practice: 'practice', famHealth: 'practice', dentalClinic: 'dental', hotel: 'hotel',
  bakery: 'bakery', bbrood: 'bakery', vlaamschBrood: 'bakery', simonLevelt: 'deli', turkishBakery: 'pastryShop', chocolatier: 'pastryShop', donuts: 'pastryShop', cheese: 'cheeseShop', henriWillig: 'cheeseShop', amsterdamCheese: 'cheeseShop', zuivelhoeve: 'cheeseShop',
  butcher: 'butcher', fishmonger: 'fishmonger', deli: 'deli', nuts: 'nutShop', stach: 'deli', wineShop: 'wineShop', liquor: 'wineShop', gallgall: 'wineShop', grapedistrict: 'wineShop',
  minimarket: 'grocery', ah: 'albertHeijn', jumbo: 'supermarket', dirk: 'supermarket', lidl: 'discounter', aldi: 'discounter', vomar: 'supermarket', spar: 'supermarket', supermarket: 'supermarket', organic: 'grocery', toko: 'toko', greengrocer: 'greengrocer',
  fastCasual: 'takeaway', subway: 'takeaway', burgerKing: 'takeaway', mcdonalds: 'takeaway', salsaShop: 'takeaway', wokToWalk: 'takeaway', saladBar: 'takeaway', nyp: 'takeaway', dominos: 'takeaway', snackbar: 'takeaway', frites: 'takeaway',
  doner: 'doner', febo: 'snackWall', gelato: 'iceCream', ijscuypje: 'iceCream', waffle: 'iceCream', wakuli: 'cafe', cafecito: 'cafe', anneMax: 'cafe', joeJuice: 'cafe', breakfastClub: 'cafe', pancake: 'restaurant', duck: 'souvenir',
  souvenir: 'souvenir', toyShop: 'toys', toys: 'toys', daycare: 'daycare', books: 'books', stationery: 'cards', bruna: 'cards', primera: 'cards', recordShop: 'records', musicStore: 'records',
  famGoods: 'variety', variety: 'variety', hema: 'department', action: 'discount', blokker: 'housewares',
  furnishing: 'furniture', homeShop: 'furniture', leenBakker: 'furniture', jysk: 'furniture', kwantum: 'furniture', carpet: 'furniture', bedroom: 'bedroom', lighting: 'lighting', hardware: 'hardware', locksmith: 'hardware', heating: 'hardware', laundry: 'laundry',
  jeweller: 'jeweller', luggage: 'bags', opticien: 'optician', optician: 'optician', phone: 'phone', kpn: 'telecom', odido: 'telecom', electronics: 'electronics', appliance: 'electronics', gallery: 'gallery', casino: 'arcade',
  bike: 'bikes', garage: 'garage', fitness: 'gym', yoga: 'gym', florist: 'florist', petShop: 'petShop', petshop: 'petShop', veterinary: 'practice', exchange: 'office', moneyTransfer: 'office',
  apotheek: 'pharmacy', benu: 'pharmacy', serviceApotheek: 'pharmacy', drugstore: 'drugstore', kruidvat: 'drugstore', etos: 'drugstore', hb: 'drugstore', vanharen: 'shoes', tailor: 'tailor', tattoo: 'tattoo',
  coffeeshop: 'coffeeshop', smartshop: 'smartshop', tobacco: 'tobacco', cigo: 'tobacco', vape: 'tobacco', redLight: 'redLight', erotic: 'boutique', vacant: 'vacant',
};
export const tradeOfArchetype = (arch: string): Kind | null => TRADE_OF[arch] ?? null;

let sink: RoomSlot[] | null = null;
/** Collect the slots of one chunk build. */
export function collectSlots<T>(run: () => T): { value: T; slots: RoomSlot[] } {
  const before = sink, slots: RoomSlot[] = []; sink = slots;
  try { return { value: run(), slots }; } finally { sink = before; }
}
export const collecting = (): boolean => sink !== null;
export function recordSlot(s: RoomSlot): void { sink?.push(s); }

/** An open bay of a hand-made building (retailBays/): its front draws once, in the walls chunk, and shows with the model. */
export type BayScope = { /** The range its front draws into (`<pand>:bay`). */ id: string; /** What the building leaves for a room behind [r0, r1] of a front's frame: its ends along the wall and its depth (m). */ limits: (e: RoomSlot['e'], r0: number, r1: number) => { a0: number; a1: number; depthM: number } };
let bay: BayScope | null = null;
export function inBay<T>(scope: BayScope, run: () => T): T { const before = bay; bay = scope; try { return run(); } finally { bay = before; } }
export const bayScope = (): BayScope | null => bay;

/** One room of a shop: the bays of one front that share a wall line, floor and depth. */
/**
 * The building a room's id stands for. A building of two heights is drawn as pieces (`<pand>:part1`, roofPartsMesh.ts), and a shop in the second
 * piece is named after it, but hiding and lifting go by the pand: Van Aemstel's stools stood through the model of Hobbemakade 122 (2026-12-25).
 */
export const roomOwnerId = (id: string): string => id.replace(/:part\d+$/, '');
export type KitRoom = { id: string; key: string; trade: Kind; seed: string; /** The back-left corner's wall point is `at`; x runs along `ax`, y along `ay` (out to the street). */ at: [number, number]; ax: [number, number]; ay: [number, number]; z0: number; W: number; D: number; H: number; sill: number; bays: Array<[number, number]>; /** How far in the side walls stand at the back (fit.ts). */ tl?: number; tr?: number; /** Seen through a door only: a back wall and a lamp. */ aisle?: boolean; /** Where a hall's own doors stand along x: the floor before them is a way in. */ doors?: Array<[number, number]> };
/** Bays of one shop closer than this along the wall look into one room (a door or a pier between them). */
export const ROOM_MERGE_GAP_M = 2.2;
/** ...in a hand-made building, whose bays are one shop's where no other shop stands between them, however wide its piers (18: the brick
 *  between the two groups of windows of the Lidl on Nobelweg 27 is 17.4 m). */
export const BAY_MERGE_GAP_M = 18;
/** Window bays of such a shop that stand forward of its entrances by up to this much still look into its one room. */
export const BAY_STEP_M = 1;

export function roomsOfSlots(slots: readonly RoomSlot[]): KitRoom[] {
  const groups = new Map<string, RoomSlot[]>(), f = (v: number, k = 10): string => (Math.round(v * k) / k).toFixed(1);
  const off = (s: RoomSlot): number => s.e.x0 * s.e.nx + s.e.y0 * s.e.ny;
  for (const s of slots) {
    if (s.door) continue;
    // A shop's bays in a hand-made building may step (a window bay, a set-back entrance, a window bay): one wall to its room.
    const step = s.id.endsWith(':bay') && oneShopOn(), wall = [s.id, s.key, f(s.e.nx), f(s.e.ny)].join('|');
    const near = step ? [...groups].find(([k, l]) => k.startsWith(`${wall}|`) && k.endsWith(`|${f(s.z0)}`) && l.every(o => Math.abs(off(o) - off(s)) <= BAY_STEP_M)) : undefined;
    const k = near?.[0] ?? [wall, f(off(s), 4), f(s.z0)].join('|'), l = groups.get(k);
    if (l) l.push(s); else groups.set(k, [s]);
  }
  // A hall runs on behind its own doors, so that you look down it as you would walk in.
  for (const s of slots) if (s.door && isHall(s.trade) && !s.door.tl && !s.door.tr) for (const l of groups.values()) { const o = l[0]; if (o.id === s.id && o.key === s.key && o.e.nx * s.e.nx + o.e.ny * s.e.ny > 0.999 && Math.abs(off(o) - off(s)) < 0.3 && Math.abs(o.z0 - s.z0) < 0.4) { l.push(s); break; } }
  const out: KitRoom[] = [];
  for (const list of groups.values()) {
    // The room starts at the wall line furthest in; a bay standing before it loses that step from its depth. Along-wall
    // positions on that line.
    const inmost = list.reduce((a, b) => (off(b) < off(a) - 0.05 ? b : a)), e = inmost.e, lost = (s: RoomSlot): number => { const d = off(s) - off(inmost); return d > 0.05 ? d : 0; }, along = (s: RoomSlot, a: number): number => (s.e.x0 + s.e.ux * a - e.x0) * e.ux + (s.e.y0 + s.e.uy * a - e.y0) * e.uy;
    const bays = list.map(s => ({ s, c: [along(s, s.c0), along(s, s.c1)].sort((a, b) => a - b), r: [along(s, s.r0), along(s, s.r1)].sort((a, b) => a - b) })).sort((a, b) => a.c[0] - b.c[0]);
    let run: typeof bays = [];
    const flush = (): void => {
      if (!run.length) return;
      const seen = run.filter(b => !b.s.door); if (!seen.length) { run = []; return; }
      const lo = Math.min(...run.map(b => b.r[0])), hi = Math.max(...run.map(b => b.r[1]));
      const fit = fitRoom(run.flatMap(b => (b.s.spans ?? [[b.s.r0, b.s.r1, b.s.depth] as DepthSpan]).map(([p, q, d]): DepthSpan => { const u = along(b.s, p), v = along(b.s, q); return [Math.min(u, v), Math.max(u, v), d - lost(b.s)]; })), lo, hi, maxDepthOf(run[0].s.trade));
      // Bays that each have a room but none together (a corner cut between them) keep their own.
      if (!fit && run.length > 1) { const all = run; for (const b of all) { run = [b]; flush(); } return; }
      const r0 = lo, r1 = hi, mid = (r0 + r1) / 2, D = fit?.depth ?? Math.min(...run.map(b => b.s.depth - lost(b.s))), z0 = Math.min(...seen.map(b => b.s.z0)), H = Math.max(...seen.map(b => b.s.z1)) - z0;
      // Kit x is y (out) crossed with z (up); it may run against the wall's own direction.
      const ax: [number, number] = [e.ny, -e.nx], s = ax[0] * e.ux + ax[1] * e.uy < 0 ? -1 : 1;
      const place = (b: (typeof run)[number]): [number, number] => [(b.c[0] - mid) * s, (b.c[1] - mid) * s].sort((p, q) => p - q) as [number, number];
      out.push({ id: run[0].s.id, key: run[0].s.key, trade: run[0].s.trade, seed: run[0].s.seed, at: [e.x0 + e.ux * mid - e.nx * D, e.y0 + e.uy * mid - e.ny * D], ax, ay: [e.nx, e.ny], z0, W: r1 - r0, D, H, ...(fit && (fit.tl || fit.tr) ? { tl: s > 0 ? fit.tl : fit.tr, tr: s > 0 ? fit.tr : fit.tl } : {}), sill: Math.max(...seen.map(b => b.s.sill)), bays: seen.map(place).sort((p, q) => p[0] - q[0]), ...(seen.length < run.length ? { doors: run.filter(b => b.s.door).map(place).sort((p, q) => p[0] - q[0]) } : {}) });
      run = [];
    };
    for (const b of bays) {
      const last = run[run.length - 1];
      if (last && Math.abs(b.c[0] - last.c[0]) < 0.02 && Math.abs(b.c[1] - last.c[1]) < 0.02) continue; // one bay met twice
      const from = last ? Math.max(...run.map(q => q.c[1])) : 0, gap = last ? b.c[0] - from : 0;
      if (gap > ROOM_MERGE_GAP_M && !(gap <= BAY_MERGE_GAP_M && b.s.id.endsWith(':bay') && oneShopOn() && !slots.some(o => {
        // Another shop's bay between the two: the room can't run past it.
        if (o.id !== b.s.id || o.e.nx * e.nx + o.e.ny * e.ny < 0.9) return false;
        // ...nor through its own entrances where they stand further back than a step (HEMA, Ferdinand Bolstraat 93: 1.5 m).
        const out = (o.e.x0 - e.x0) * e.nx + (o.e.y0 - e.y0) * e.ny;
        if (o.key === b.s.key ? out >= -BAY_STEP_M : Math.abs(out) > 1) return false;
        const m = along(o, (o.c0 + o.c1) / 2); return m > from && m < b.c[0];
      }))) flush();
      run.push(b);
    }
    flush();
  }
  // A hall gives way to another room of its building that it would run through, as at a corner with windows on both streets.
  for (const r of out) if (r.D > KIT_DEPTH_M) {
    const box = (q: KitRoom, D: number): number[][] => [[-q.W / 2, q.D - D], [q.W / 2, q.D - D], [q.W / 2, q.D], [-q.W / 2, q.D]].map(([x, y]) => [q.at[0] + q.ax[0] * x + q.ay[0] * y, q.at[1] + q.ax[1] * x + q.ay[1] * y]);
    const apart = (a: number[][], c: number[][], q: KitRoom): boolean => [q.ax, q.ay].some(n => { const on = (p: number[][]): number[] => p.map(v => v[0] * n[0] + v[1] * n[1]), u = on(a), v = on(c); return Math.max(...u) < Math.min(...v) + 0.05 || Math.max(...v) < Math.min(...u) + 0.05; });
    const others = out.filter(q => q !== r && q.id === r.id), clear = (D: number): boolean => others.every(q => { const a = box(r, D), c = box(q, Math.min(q.D, KIT_DEPTH_M)); return apart(a, c, r) || apart(a, c, q); });
    let D = r.D; while (D > KIT_DEPTH_M && !clear(D)) D = Math.max(KIT_DEPTH_M, D - 1);
    if (D < r.D) { const by = r.D - D, k = D / r.D; r.at = [r.at[0] + r.ay[0] * by, r.at[1] + r.ay[1] * by]; r.D = D; if (r.tl) r.tl *= k; if (r.tr) r.tr *= k; }
  }
  // What a door's glass shows: the room behind it where one reaches that far, else an aisle of its own behind the leaf.
  const doors = new Set<string>();
  for (const s of slots) {
    if (!s.door) continue;
    const { e } = s, mid = (s.c0 + s.c1) / 2, px = e.x0 + e.ux * mid, py = e.y0 + e.uy * mid, at = [s.id, f(px), f(py)].join('|'); if (doors.has(at)) continue; doors.add(at);
    if (out.some(r => { const dx = px - r.at[0], dy = py - r.at[1]; return r.id === s.id && !r.aisle && Math.abs(dx * r.ax[0] + dy * r.ax[1]) < r.W / 2 && Math.abs(dx * r.ay[0] + dy * r.ay[1] - r.D) < 0.3 && dx * r.ay[0] + dy * r.ay[1] > 0 && r.ay[0] * e.nx + r.ay[1] * e.ny > 0.99; })) continue;
    const ax: [number, number] = [e.ny, -e.nx], same = ax[0] * e.ux + ax[1] * e.uy > 0, { recess, tl, tr } = s.door, W = s.c1 - s.c0, D = s.depth - recess, k = D / s.depth;
    out.push({ id: s.id, key: s.key, trade: s.trade, seed: s.seed, at: [px - e.nx * s.depth, py - e.ny * s.depth], ax, ay: [e.nx, e.ny], z0: s.z0, W, D, H: s.z1 - s.z0, sill: 0, bays: [[-W / 2, W / 2]], aisle: true, ...(tl || tr ? { tl: (same ? tl : tr) * k, tr: (same ? tr : tl) * k } : {}) });
  }
  return out;
}
