/**
 * Which houses are described (they carry a row front record). The page's bundles each hold their own copy of a module, so the
 * records' bundle (rowFront.ts) leaves its lookup on the global and the facts enricher (genericFacades.ts) asks it there,
 * without the row front code in the first-load bundle. No records loaded: nobody is described.
 */
type Lookup = (id: string) => boolean;
const held = globalThis as { __canalRecallStatedHouse?: Lookup };
export function offerStatedHouses(lookup: Lookup): void { held.__canalRecallStatedHouse = lookup; }
export const isStatedHouse = (id: string): boolean => held.__canalRecallStatedHouse?.(id) ?? false;
