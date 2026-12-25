// The city's register of waste bins (objectenopenbareruimte/afvalbakken, CSV), the ones in use.
export interface BinRecord { rd: readonly [number, number]; make: string }
export function binRecords(csv: string): BinRecord[] {
  return csv.split('\n').slice(1).flatMap(l => { const [, make, active] = l.split(','), m = l.match(/POINT ?\(([\d.]+) ([\d.]+)\)/); return m && active === '1' ? [{ rd: [+m[1], +m[2]] as const, make: make.trim() }] : []; });
}
