// The landmark safeguard (plan 2026-12-17, David: "be careful not to ruin landmark models by shoving a generic cafe in
// the bottom"). Off by default; a model takes part only when the reviewed allow list names it with a shop-bearing kind;
// protected buildings are refused by name even if listed by mistake; landmarks take aperture mode only.
import { signSlotProblems } from './signBay.js';
import { ALLOWED_KINDS, type RetailBay, type RetailBaysAllowList, type RetailBayMode } from './types.js';

/** Names (compound-aware: Westerkerk, Rijksmuseum; never a street such as Kerkstraat) that mark a building whose ground floor must never take generic retail (Dutch and English). */
const PROTECTED_RE = /(kerk|church|kapel|chapel|synagoge|synagogue|moskee|mosque|museum|theater|theatre|schouwburg|concertgebouw|bioscoop|cinema|paradiso|melkweg|hotel|station|stadhuis|city hall|paleis|palace|rechtbank|courthouse|bibliotheek|library|school|lyceum|gymnasium|universiteit|university|ziekenhuis|hospital|gasthuis|hofje|begijnhof|waag|munttoren|monument|memorial|ambassade|embassy|consulaat|politiebureau|brandweer|beurs van berlage)\b/i;

/** A name that names a protected building (a hotel, church, museum, venue, station, civic building, monument). */
export const isProtectedName = (name: string): boolean => PROTECTED_RE.test(name.replace(/[-_]/g, ' '));

export type CatalogueEntry = { id: string; name?: string; retailBays?: boolean; buildingCategory?: string; placement?: { anchor?: [number, number] }; chunkPands?: unknown };

/**
 * The verdict on one model: its mode, or the reason it is refused. `entry` is its catalogue record (signature-landmarks
 * or the block-face install entry); landmarks never take open mode unless the open bays were cut by their own builder
 * (`builderOpen`: the builder called `retailBay()`), which is the hand-built rows' case, not a monument's.
 */
export function modelVerdict(id: string, allow: RetailBaysAllowList, entry: CatalogueEntry | undefined, builderOpen: boolean):
  { ok: true; mode: RetailBayMode } | { ok: false; why: string } {
  const a = allow.models[id];
  if (!a) return { ok: false, why: 'not on the allow list' };
  if (!(ALLOWED_KINDS as readonly string[]).includes(a.kind)) return { ok: false, why: `kind ${a.kind} is not shop-bearing` };
  if (entry?.retailBays === false) return { ok: false, why: 'retailBays: false on the catalogue entry' };
  if (!a.nameCleared && (isProtectedName(id) || (entry?.name && isProtectedName(entry.name)))) return { ok: false, why: `protected building (${entry?.name ?? id})` };
  if (a.mode === 'open' && !builderOpen) return { ok: false, why: 'open mode needs a builder that cut the void (retailBay() / retailSlot)' };
  return { ok: true, mode: a.mode };
}

/** Problems with a bay record (empty when good). */
export function bayProblems(bay: RetailBay): string[] {
  const p: string[] = [];
  const at = `${bay.model}/${bay.pandId}`;
  if (!/^\d{16}$/.test(bay.pandId)) p.push(`${at}: pandId must be the 16-digit BAG id`);
  for (const [k, v] of [['a', bay.a], ['b', bay.b]] as const) if (!Array.isArray(v) || v.length !== 2 || !(v[0] > 4.7 && v[0] < 5.1 && v[1] > 52.2 && v[1] < 52.5)) p.push(`${at}: ${k} must be [lng, lat] in Amsterdam`);
  if (!(bay.y0 >= -0.5 && bay.y1 > bay.y0 + 1.8 && bay.y1 < 9)) p.push(`${at}: y0 ${bay.y0} / y1 ${bay.y1} out of range`);
  if (bay.floorM !== undefined && !(bay.floorM > 0 && bay.y1 - bay.floorM > 1.8)) p.push(`${at}: floorM ${bay.floorM} leaves no shop under y1 ${bay.y1}`);
  if (!(bay.depthM > 0.2 && bay.depthM <= 12)) p.push(`${at}: depthM ${bay.depthM} out of range`);
  if (bay.paint !== undefined && !/^#[0-9a-f]{6}$/i.test(bay.paint)) p.push(`${at}: paint must be #rrggbb`);
  p.push(...signSlotProblems(bay.signs, at));
  if (bay.mode !== 'open' && bay.mode !== 'aperture') p.push(`${at}: mode open or aperture`);
  return p;
}
