/**
 * No business baked into a block-face model (owner, 2026-12-18, Jan Pieter Heijestraat 108 "MAKELAAR BERT"): a
 * business's name, sign lettering and fabric awning belong to the live layer, never to the GLB. Exceptions: a designer
 * brand logo drawn as a graphic (buildingRecipe/signLogos.ts; P.C. Hooftstraat-type flagships, where the bespoke-slot
 * sweep keeps it only while it names the live tenant, blockFace/bespokeSlot.ts), and landmark architecture (the
 * retail-bay safeguard, retailBays/safeguard.ts).
 *
 * Ordinary shops become a `retailSlot` (retailSlotMigrate.ts). A front a slot cannot express (a measured luxury
 * `display`, a historic `groundFront` beside it, `bespoke`) keeps its architecture here and loses only the tenant:
 * `shopfront.name`, `shopfront.sign` (unless its text is a drawn logo) and a fabric awning. The fascia stays as a blank
 * board in the colour it was (the sign's background becomes `fasciaColour`), which the kit-retail variant
 * (kitRetail.ts `blankBoardText`) letters from the live record, or leaves blank: names are never invented.
 *
 * `bakedTenant` is also the compile gate (`baked-tenant`, blockFace/compile.ts): a new face that writes a tenant on a
 * shopfront does not install. Pure.
 */
import type {ShopfrontIntent} from '../buildingRecipe/intent.ts';
import {signLogoFor} from '../buildingRecipe/signLogos.ts';

/** The tenant a shopfront bakes, as reasons (empty: none). A front whose sign is a drawn logo bakes none (the exception). */
export function bakedTenant(sf: Partial<ShopfrontIntent> | undefined, logo: (text: string) => unknown = signLogoFor): string[] {
  if (!sf) return [];
  const text = sf.sign && typeof sf.sign === 'object' ? sf.sign.text : undefined;
  if (text && logo(text)) return [];
  const why: string[] = [];
  if (text) why.push(`sign text "${text}"`);
  if (sf.name) why.push(`name "${sf.name}"`);
  if (sf.awning && sf.awning.style !== 'rigid' && sf.awning.style !== 'none') why.push(`fabric awning (${sf.awning.style} ${sf.awning.colour})`);
  return why;
}

/** The shopfront without its tenant (a copy; `sf` itself when it bakes none). Key order kept; the board keeps its colour. */
export function stripTenant(sf: Partial<ShopfrontIntent>, logo: (text: string) => unknown = signLogoFor): Partial<ShopfrontIntent> {
  if (!bakedTenant(sf, logo).length) return sf;
  const sign = sf.sign && typeof sf.sign === 'object' ? sf.sign : undefined;
  const fabric = !!sf.awning && sf.awning.style !== 'rigid' && sf.awning.style !== 'none';
  const out: Partial<ShopfrontIntent> = {};
  for (const [k, v] of Object.entries(sf) as [keyof ShopfrontIntent, unknown][]) {
    if (k === 'name' || k === 'sign' || (k === 'awning' && fabric)) {
      // The board a fascia sign stood on keeps its paint: `fasciaColour` defaults to the sign's background.
      if (k === 'sign' && sign?.background && sf.fascia && !sf.fasciaColour) (out as any).fasciaColour = sign.background;
      continue;
    }
    (out as any)[k] = v;
  }
  return out;
}
