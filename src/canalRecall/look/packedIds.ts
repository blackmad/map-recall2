/** Amsterdam building ids as sorted base-36 differences: 2-4 characters an id instead of 16. */
const CITY = '0363';
export function packIds(ids: readonly string[]): string {
  let last = 0;
  return ids.map(id => { if (!id.startsWith(CITY) || id.length !== 16) throw new Error(`not an Amsterdam building: ${id}`); return Number(id.slice(4)); })
    .sort((a, b) => a - b).map(n => { const d = n - last; last = n; return d.toString(36); }).join(' ');
}
export function unpackIds(packed: string): string[] {
  let last = 0;
  return packed ? packed.split(' ').map(d => CITY + String(last += parseInt(d, 36)).padStart(12, '0')) : [];
}
/** The 16 digits of a building: of its full `NL.IMBAG.Pand.` id, of a drawn piece (`passage:NL.IMBAG.Pand.…:1`), or as given. */
export const pandDigits = (id: string): string => /NL\.IMBAG\.Pand\.(\d{16})/.exec(id)?.[1] ?? id;
