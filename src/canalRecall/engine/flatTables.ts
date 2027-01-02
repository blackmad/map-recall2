/**
 * The page's large tables as plain numbers or text rather than small objects: building outlines (world/packedGeometry.ts),
 * street corners (routing/packedPoints.ts), row house records (houseLine/rowFront.ts). `?flatTables=0` keeps the objects, for a
 * comparison on a phone.
 */
export function flatTablesOn(search: string = typeof location !== 'undefined' ? location.search : ''): boolean {
  try { return new URLSearchParams(search).get('flatTables') !== '0'; } catch { return true; }
}
