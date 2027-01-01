// The mesher's side of an open bay (`?retailBays=1`): which live front draws into which piece of the bay. Pure: the
// mesher (threeBuildingMesh.ts) hands each piece to retailFrontOn with the piece as the only wall.
import { bayTenantsOn, oneShopOn, retailBaysOn } from './flag.js';
import { bayEdge, bayLengthM, clipUnitToBay, M_PER_DEG_LAT, mPerDegLng, pointOnBay, type BayEdge } from './frame.js';
import { mapSignSlots, type RetailBay, type LngLat } from './types.js';
import type { SignBayIn } from './signBay.js';
import { blankChain } from '../retailChainFront.js';
import { CHAIN_TEMPLATES } from '../retailTemplates.js';

/** The bay range's suffix in a walls chunk: drawn only while the covering model hides the pand. */
export const RETAIL_BAY_SUFFIX = ':bay';
export const retailBayBase = (id: string): string | null => id.endsWith(RETAIL_BAY_SUFFIX) ? id.slice(0, -RETAIL_BAY_SUFFIX.length) : null;
/** The live front stands this far behind the facade plane, inside the void (no z-fight with the model's piers). */
export const BAY_INSET_M = 0.02;
/** A room keeps this clear of the void's lining, which is 2 cm thick and stands up to 9 cm off its nominal depth and square
 *  (measured in the Utrechtsestraat, Kalverstraat and Bilderdijkstraat models): nearer, the black lining covered the room's walls. */
export const BAY_ROOM_CLEAR_M = 0.14;
/** The vacant front's type: plain glazing, neutral fill, the bay's paint; never a template shop. */
export const VACANT_BAY_TEMPLATE = 'clothes';

type Unit = { template: string; s: [number, number, number, number]; word?: string; logo?: unknown; chain?: { word: string }; beside?: boolean };
/** The part of a pand's live front the bay pieces use (threeBuildingMesh MeshBuilding['retailFront']). */
export type BayFrontIn = { template: string; at: [number, number]; word?: string; units?: Unit[]; paint?: string; [k: string]: unknown };

/** Fields that place a front on the pand's own footprint; on a bay the piece is the whole wall. Every piece then takes
 *  `meet: 'both'`, so it fills the bay end to end (the model's piers frame it) instead of keeping 0.3 m off each end,
 *  and a bay under 2.5 m still gets its front (Ceintuurbaan 99: TOVERSCHAAR lost its board in a 3.4 m bay). */
const FOOTPRINT_KEYS = ['groundFloor', 'span', 'spanDoor', 'homeDoors', 'homeShopDoor', 'homeWhole', 'spanGround', 'redLight', 'units', 'meet', 'modelFront', 'signOnly', 'nearest', 'besideSpec', 'far'] as const;
const strip = (f: BayFrontIn): BayFrontIn => { const o: BayFrontIn = { ...f }; for (const k of FOOTPRINT_KEYS) delete o[k]; return o; };

/**
 * A bay whose floor stands at least this high over the pavement is a raised bay (Oude Hoogstraat 6: 0.87 m, Baarsjesweg
 * 310-312: 1.0 m, in-game frames 2026-12-18). The template front draws its storey from its base: in a 2.0 m storey from
 * the sill its door head clamped to the 2.8 m storey (retailFront.ts doorHead) and ran 0.45 m up past its board, the
 * board and cap stood over the lintel behind the model's wall, and the door hung a metre over the pavement. A raised
 * bay's piece is drawn from the pavement with the whole storey (to the lintel) and the bay's floor as its sill
 * (`sillM`): the board and transom at their usual proportions, posts, a short riser, glass and the room from the sill,
 * no door. Bays from 0.35-0.6 m drew right and are unchanged.
 */
export const RAISED_BAY_SILL_M = 0.75;
/** A bay's foot less than this over the pavement is on it. */
const STEP_M = 0.02;
/** A bay piece draws its front down to this width (m): the template front's 1.2 m floor left 17 bays under it bare voids
 *  (Oude Hoogstraat 6's 1.18 m sign bay, Kinkerstraat's 0.6-1.2 m bays); a narrow one gets posts, riser and glass, no door. */
export const BAY_MIN_SPAN_M = 0.5;
/** Lane bay-tenants: a bay shorter than this no unit can reach (frame.ts clipUnitToBay: 0.3 m off each end, 1.2 m kept). */
export const SLIVER_BAY_M = 1.8;
/** ...and it joins a shop bay whose end lies this close (m). */
export const SLIVER_REACH_M = 2.5;

/** A corner shop's side this long carries the name as well (m); a shorter one is only a window. */
export const SIDE_SIGN_MIN_M = 4;

export interface BayPiece { edge: BayEdge; front: BayFrontIn; y0: number; groundM: number; pandBay: number; /** Whose piece it is: `own`, a unit `u<i>`, `vacant`, or `legacy`. */ shop: string }

/** A sub-bay from s0 to s1 metres along the bay (a -> b), inset into the void. */
function piece(bay: RetailBay, s0: number, s1: number, origin: { lng: number; lat: number }): BayEdge {
  const e = bayEdge({ a: pointOnBay(bay, s0), b: pointOnBay(bay, s1) }, origin);
  const dx = -e.nx * BAY_INSET_M, dy = -e.ny * BAY_INSET_M;
  return { ...e, x0: e.x0 + dx, y0: e.y0 + dy, x1: e.x1 + dx, y1: e.y1 + dy };
}
const along = (bay: RetailBay, p: LngLat) => { const L = bayLengthM(bay); const d = [pointOnBay(bay, 0), pointOnBay(bay, L)]; const t = ((p[0] - d[0][0]) * (d[1][0] - d[0][0]) + (p[1] - d[0][1]) * (d[1][1] - d[0][1])) / ((d[1][0] - d[0][0]) ** 2 + (d[1][1] - d[0][1]) ** 2 || 1e-18); return t * L; };

/** A business's bay other than its sign bay: its window. Before lane bay-tenants only the word and logo were dropped, so
 *  a fixed-word look lettered its trade word on every window (PHONE x19); now nothing is lettered (`span.word` null)
 *  and the window has no door of its own (`bayWindow`: threeBuildingMesh sets span.word null and windowOnly); `bayAt` varies its display. */
function quietFront(f: BayFrontIn, tenants: boolean, k: number): Partial<BayFrontIn> {
  const q: Partial<BayFrontIn> = { word: undefined, logo: undefined, ownWord: undefined, quietSign: true, ...(f.chain ? { chain: blankChain(f.chain as { word: string }, f.template) } : {}) };
  // The business is still known to the bay's room: without it a named shop's second window was another, nameless shop.
  const word = (f.chain as { word?: string } | undefined)?.word ?? f.word;
  return tenants ? { ...q, bayWindow: `w${k}`, ...(word && oneShopOn() ? { shopWord: word } : {}) } : q;
}

/**
 * Each open bay's pieces: one per live unit that reaches the bay (the pand's own row carries its chain, logo, paint and
 * board; another business its template, word and logo), else the pand's one front over the whole bay, else (no live
 * tenant) the neutral vacant front in the bay's paint. Empty with the flag off.
 */
export function bayFronts(bays: readonly RetailBay[], front: BayFrontIn | undefined, origin: { lng: number; lat: number }): BayPiece[] {
  if (!retailBaysOn()) return [];
  const out: BayPiece[] = [];
  // A pand with several bays and one business: its sign goes on the bay nearest the business's point; the other bays
  // are its windows (same front, no word or logo).
  const open = bays.filter(b => b.mode === 'open');
  // The pand's own row among its units: same template and word, or (lane bay-tenants) the unit with no word, which
  // template-units.ts writes only for the own row; its sign word may have come since from the extract's `names`
  // (GSM WEST on Kinkerstraat 227) and its template from `trade`, so it no longer matches.
  // An empty shop has no word either, but it is never the row's business (Bos en Lommerweg 357: a second bakery).
  // Nor is another chain: a chain's fixed front (Albert Heijn, HEMA) carries no word either, so beside a row that names
  // its own unit it is a neighbour (Bos en Lommerplein 2: Albert Heijn's bays drew the KFC next door's room).
  const isRow = (u: Unit) => !!front && ((u.template === front.template && (u.word ?? '') === (front.word ?? '')) || (!!u.chain && u.template === front.template && u.chain.word === (front.chain as { word?: string } | undefined)?.word));
  const rowNamed = !!front?.units?.some(isRow);
  const otherChain = (u: Unit) => rowNamed && u.template !== front!.template && (CHAIN_TEMPLATES as readonly string[]).includes(u.template);
  const isOwn = (u: Unit) => isRow(u) || (!!front && bayTenantsOn() && !u.word && u.template !== 'vacant' && !otherChain(u));
  const fronts = open.filter(b => !b.side), signBay = front && open.length > 1 && fronts.length ? fronts.reduce((best, b) => { const m = pointOnBay(b, bayLengthM(b) / 2), d = Math.hypot(m[0] - front.at[0], (m[1] - front.at[1]) * 1.6); return d < best.d ? { b, d } : best; }, { b: fronts[0], d: Infinity }).b : undefined;
  const tenants = bayTenantsOn() && !!front?.units?.length;
  const plan: Array<{ bay: RetailBay; k: number; pieces: Array<{ key: string; u?: Unit; s0: number; s1: number }> }> = [];
  bays.forEach((bay, k) => {
    if (bay.mode !== 'open') return;
    const L = bayLengthM(bay);
    if (bay.side) {
      // The shop whose own line runs along most of this side (Xenos, Bilderdijkstraat 169), else the one at the corner, below.
      const at = (front?.units ?? []).flatMap((u, i) => { const c = clipUnitToBay(bay, u.s); return c && Math.abs(along(bay, [c[2], c[3]]) - along(bay, [c[0], c[1]])) > L / 2 ? [{ key: isOwn(u) ? 'own' : `u${i}`, u, s0: 0, s1: L }] : []; });
      plan.push({ bay, k, pieces: at.length ? [at[0]] : [{ key: 'side', s0: 0, s1: L }] }); return;
    }
    const units = (front?.units ?? []).flatMap((u, i) => { const c = clipUnitToBay(bay, u.s, undefined, bay.setbackM ? 4 + bay.setbackM : undefined); return c ? [{ u, i, s0: along(bay, [c[0], c[1]]), s1: along(bay, [c[2], c[3]]) }] : []; }).sort((p, q) => p.s0 - q.s0);
    if (!tenants) {
      plan.push({ bay, k, pieces: front && units.length > (bay.setbackM && (front.units?.length ?? 0) > 1 ? 0 : 1) ? units.map(({ u, s0, s1 }) => ({ key: 'legacy', u, s0, s1 })) : [{ key: front ? 'own' : 'vacant', s0: 0, s1: L }] });
      return;
    }
    // Lane bay-tenants (`?bayTenants=0` off): a pand with units hands each bay to the units that reach it, stretched to
    // meet each other and the bay's ends; a bay no unit reaches has no known tenant and gets the vacant front, never the
    // pand's own business again (Kinkerstraat 227: 19 of 29 bays lettered PHONE, David 2026-12-21).
    plan.push({ bay, k, pieces: units.length ? units.map(({ u, i }, j) => ({ key: isOwn(u) ? 'own' : `u${i}`, u, s0: j === 0 ? 0 : (units[j - 1].s1 + units[j].s0) / 2, s1: j === units.length - 1 ? L : (units[j].s1 + units[j + 1].s0) / 2 })) : [{ key: 'vacant', s0: 0, s1: L }] });
  });
  // A sliver bay (too short for any unit to reach: clipUnitToBay keeps 0.3 m off each end and needs 1.2 m) beside a
  // shop's bay is that shop's side window, not an unknown tenant: Kinkerstraat 227's pairs of 1.4 m bays between its
  // 2.8 m shop bays. It joins the business at the nearest end of the nearest bay a unit reaches, within SLIVER_REACH_M.
  for (let changed = tenants; changed;) {
    changed = false;
    for (const e of plan) {
    if (e.pieces[0].key !== 'vacant' || bayLengthM(e.bay) >= SLIVER_BAY_M) continue;
    let best: { key: string; u?: Unit; d: number } | undefined;
    for (const o of plan) {
      if (o === e || o.pieces[0].key === 'vacant') continue;
      const L = bayLengthM(o.bay), ends = [[pointOnBay(o.bay, 0), o.pieces[0]], [pointOnBay(o.bay, L), o.pieces[o.pieces.length - 1]]] as const;
      for (const [q, p] of ends) for (const m of [e.bay.a, e.bay.b]) {
        const d = Math.hypot((q[0] - m[0]) * mPerDegLng(m[1]), (q[1] - m[1]) * M_PER_DEG_LAT);
        if (d <= SLIVER_REACH_M && (!best || d < best.d)) best = { key: p.key, u: p.u, d };
      }
    }
    if (best) { e.pieces = [{ key: best.key, u: best.u, s0: 0, s1: bayLengthM(e.bay) }]; changed = true; }
    }
  }
  // A corner shop's side street is the business at the nearest end of the front bays, unless a shop's own line runs along it.
  for (const e of plan) if (e.bay.side && e.pieces[0].key === 'side') {
    let best: { p: (typeof e.pieces)[number]; d: number } | undefined;
    for (const o of plan) if (!o.bay.side) for (const [q, p] of [[o.bay.a, o.pieces[0]], [o.bay.b, o.pieces[o.pieces.length - 1]]] as const) for (const m of [e.bay.a, e.bay.b]) {
      const d = Math.hypot((q[0] - m[0]) * mPerDegLng(m[1]), (q[1] - m[1]) * M_PER_DEG_LAT);
      if (!best || d < best.d) best = { p, d };
    }
    e.pieces = [{ ...(best?.p ?? { key: 'vacant' }), s0: 0, s1: bayLengthM(e.bay) }];
  }
  // One sign per business: the bay piece nearest its point (the pand's own business) or the longest piece (a unit;
  // one that may have a door goes first) carries the word, logo and door; its other pieces are its windows.
  const signOf = new Map<string, { k: number; j: number; d: number }>();
  for (const { bay, k, pieces } of plan) pieces.forEach((p, j) => {
    if (p.key === 'vacant' || p.key === 'legacy' || bay.side) return;
    const m = pointOnBay(bay, (p.s0 + p.s1) / 2);
    const d = p.key === 'own' && front ? Math.hypot(m[0] - front.at[0], (m[1] - front.at[1]) * 1.6) : -(p.s1 - p.s0) + (bay.door === false ? 1000 : 0);
    const best = signOf.get(p.key);
    if (!best || d < best.d) signOf.set(p.key, { k, j, d });
  });
  // Bays with a sign of their own (`signs.main.each`) letter it, but the shop still has one door on each street it stands
  // on: the piece nearest its point there. Every such bay had its own door, so a store read as a row of separate shops
  // (David 2026-12-22 on De Opgang's MediaMarkt: "the bays don't look continuous").
  const doorOf = new Map<string, Array<{ k: number; j: number; d: number; nx: number; ny: number }>>();
  if (front) for (const { bay, k, pieces } of plan) pieces.forEach((p, j) => {
    const sign = signOf.get(p.key), signs = !tenants ? signBay === bay : sign?.k === k && sign.j === j;
    if (p.key === 'vacant' || p.key === 'legacy' || bay.door === false || !(signs || bay.signs?.main?.each)) return;
    const e = piece(bay, p.s0, p.s1, origin), m = pointOnBay(bay, (p.s0 + p.s1) / 2), d = Math.hypot(m[0] - front.at[0], (m[1] - front.at[1]) * 1.6);
    const walls = doorOf.get(p.key) ?? doorOf.set(p.key, []).get(p.key)!, same = walls.find(w => w.nx * e.nx + w.ny * e.ny > 0.87);
    if (!same) walls.push({ k, j, d, nx: e.nx, ny: e.ny });
    else if (d < same.d) Object.assign(same, { k, j, d });
  });
  for (const { bay, k, pieces } of plan) {
    // A raised bay: drawn from the pavement before it (pavementM, else 0; the storey to the lintel) on its sill.
    const foot = bay.pavementM ?? 0, raised = bay.y0 - foot >= RAISED_BAY_SILL_M;
    const y0 = raised ? foot : Math.max(bay.y0, bay.floorM ?? bay.y0), dropM = y0 - (bay.pavedM ?? foot), sill = { ...(raised ? { sillM: bay.y0 - foot } : {}), ...(Math.abs(dropM) > STEP_M ? { paveDropM: dropM } : {}) };
    const groundM = bay.y1 - y0, mid = (s0: number, s1: number) => pointOnBay(bay, (s0 + s1) / 2);
    const paint = bay.paint ? { paint: bay.paint } : {};
    // The bay's sign slots, over the piece's own base; a piece whose sign hangs on another one keeps only its plain head.
    const signs = (silent: boolean, s0: number): { signBay?: SignBayIn } => bay.signs ? { signBay: { ...mapSignSlots(bay.signs, y => y - y0, s => s - s0), ...(silent ? { quiet: true as const } : {}) } } : {};
    pieces.forEach((p, j) => {
      let f: BayFrontIn, silent = !front || p.key === 'vacant';
      if (!front || p.key === 'vacant') f = { template: VACANT_BAY_TEMPLATE, at: mid(p.s0, p.s1), neutral: true, ...paint };
      else if (p.key === 'legacy' && p.u) {
        const u = p.u;
        f = isOwn(u) ? { ...strip(front), at: mid(p.s0, p.s1) } : { template: u.template, at: mid(p.s0, p.s1), ...(u.word ? { word: u.word } : {}), ...(u.logo ? { logo: u.logo } : {}), ...(u.chain ? { chain: u.chain } : {}), ...(front.letters !== undefined ? { letters: front.letters } : {}), ...(front.shopRoom !== undefined ? { shopRoom: front.shopRoom } : {}), ...paint };
      } else {
        // A corner shop letters its name on the side street too (My Corner, Cheese Company, Xenos on the photos).
        const sign = signOf.get(p.key), quiet = !(bay.side && bayLengthM(bay) >= SIDE_SIGN_MIN_M) && !bay.signs?.main?.each && !!(!tenants ? (signBay && signBay !== bay) : !(sign && sign.k === k && sign.j === j));
        const u = p.key === 'own' ? undefined : p.u!;
        const base: BayFrontIn = u
          ? { template: u.template, at: mid(p.s0, p.s1), ...(u.word ? { word: u.word } : {}), ...(u.logo ? { logo: u.logo } : {}), ...(u.chain ? { chain: u.chain } : {}), ...(front.letters !== undefined ? { letters: front.letters } : {}), ...(front.shopRoom !== undefined ? { shopRoom: front.shopRoom } : {}), ...paint }
          : { ...strip(front), at: mid(p.s0, p.s1), ...(front.paint || front.chain ? {} : paint) };
        silent = quiet;
        f = quiet ? { ...base, ...quietFront(base, bayTenantsOn(), k) } : base;
        const doorless = bay.door === false || !!bay.signs?.main?.each && p.key !== 'legacy' && !doorOf.get(p.key)?.some(w => w.k === k && w.j === j);
        if (doorless) f = { ...f, noDoor: true };
        if (bayTenantsOn()) f = { ...f, bayAt: k };
      }
      out.push({ edge: piece(bay, p.s0, p.s1, origin), front: { ...f, meet: 'both', minSpanM: BAY_MIN_SPAN_M, ...sill, ...signs(silent, p.s0), ...(bay.glass ? { glass: { ...bay.glass, ...(bay.glass.headM !== undefined ? { headM: bay.glass.headM + foot - y0 } : {}) } } : {}), ...(bay.clearM !== undefined ? { bayClearM: bay.clearM } : {}) }, y0, groundM, pandBay: k, shop: p.key });
    });
  }
  return out;
}
