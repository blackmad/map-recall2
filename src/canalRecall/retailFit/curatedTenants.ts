// Curated tenants behind a landmark's own shop glass (Stedelijk pilot, 2026-12-25; David: "maybe you want to put a
// generic restaurant into the left side of it"). A protected building's pand carries no live shop in shop-templates.json,
// so `matchLiveTenants` would find nobody behind its builder-tagged glass. The reviewed allow list
// (scripts/retail-bays/allow.json, `tenants`) may name the tenant of a stretch of that glass by hand: its name, the
// room-kit template (the standard restaurant, cafe, shop room) and where the stretch runs. The extractor stamps it on
// every aperture standing on that stretch; the runtime then draws the template's live room, as for a live tenant.
//
// A model without `tenants` is unchanged: no aperture carries `tenant`, and matchLiveTenants runs as before.
//
// `pilot`: an aperture of a model whose allow entry has no `approved` date. The runtime leaves it as the model's glass
// unless the page asks for pilots (`?retailPilot=1`, RETAIL_PILOT=1 in Node), so a pilot reaches the game only after
// David passes its frame pair.
import type { LngLat } from '../retailBays/types.js';
import type { ShopAperture } from './types.js';

/** One hand-named tenant on a landmark's glass (allow.json `tenants`). */
export interface CuratedApertureTenant {
  /** The tenant's real name (drawn only where the allow entry has no `hostSigns`). */
  name: string;
  /** A shop-templates.json template key: the room kit's room for its trade (`restaurant`, `cafe`, `eatery` ...). */
  template: string;
  /** The stretch of glass, viewer's left to right facing the wall from outside ([lng, lat]). */
  a: LngLat;
  b: LngLat;
  /** Where the tenant and its place were read. */
  source: string;
}

/** An aperture whose centre stands this close to a tenant's stretch (m, in plan) takes that tenant. */
export const CURATED_REACH_M = 1.0;

function distToSegment(px: number, pz: number, a: readonly [number, number], b: readonly [number, number]): number {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  const t = l2 <= 1e-9 ? 0 : Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2));
  return Math.hypot(px - (a[0] + t * dx), pz - (a[1] + t * dz));
}

/**
 * The apertures with each one's curated tenant stamped (`tenant: {name, template}`), nearest stretch within
 * CURATED_REACH_M; `toNative` maps [lng, lat] to the model's plan (x, z). Apertures off every stretch come back unchanged.
 */
export function stampCuratedTenants<T extends ShopAperture>(ops: readonly T[], tenants: readonly CuratedApertureTenant[] | undefined, toNative: (lng: number, lat: number) => [number, number]): T[] {
  if (!tenants?.length) return [...ops];
  const segs = tenants.map(t => ({ t, a: toNative(t.a[0], t.a[1]), b: toNative(t.b[0], t.b[1]) }));
  return ops.map(op => {
    let best: (typeof segs)[number] | undefined, bd = CURATED_REACH_M;
    for (const s of segs) { const d = distToSegment(op.base[0], op.base[2], s.a, s.b); if (d <= bd) { bd = d; best = s; } }
    return best ? { ...op, tenant: { name: best.t.name, template: best.t.template } } : op;
  });
}

/** Problems with an allow entry's tenants (empty when sound). */
export function curatedTenantProblems(model: string, tenants: readonly CuratedApertureTenant[] | undefined, templates: readonly string[]): string[] {
  const out: string[] = [];
  for (const [i, t] of (tenants ?? []).entries()) {
    const at = `${model}.tenants[${i}]`;
    if (!t.name?.trim()) out.push(`${at}: no name`);
    if (!templates.includes(t.template)) out.push(`${at}: template ${t.template} is not a shop-templates.json template`);
    for (const [k, p] of [['a', t.a], ['b', t.b]] as const) if (!(Array.isArray(p) && p[0] > 4.7 && p[0] < 5.1 && p[1] > 52.2 && p[1] < 52.5)) out.push(`${at}: ${k} must be [lng, lat] in Amsterdam`);
    if (!t.source?.trim()) out.push(`${at}: no source`);
  }
  return out;
}

/** Does this page or process draw pilot apertures (`?retailPilot=1`, RETAIL_PILOT=1; a test sets `__canalRecallRetailPilot`)? */
export function retailPilotOn(): boolean {
  const g = globalThis as { __canalRecallRetailPilot?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallRetailPilot === 'boolean') return g.__canalRecallRetailPilot;
  return /[?&]retailPilot=1\b/.test(g.location?.search ?? '') || g.process?.env?.RETAIL_PILOT === '1';
}
