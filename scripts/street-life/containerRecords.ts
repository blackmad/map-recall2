// The city's register of household waste containers (huishoudelijkafval/container and /containertype, CSV): the underground
// ones in use for household waste, paper and glass. `id` is the game's own (street-furniture tiles: afval-<number>).
export interface ContainerRecord { rd: readonly [number, number]; id: string }
/** A line of the register's CSV: quoted fields may hold commas. */
const cells = (line: string): string[] => [...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(,|$)/g)].map(m => m[1].replace(/^"|"$/g, ''));
export function containerRecords(csv: string, typeCsv: string): ContainerRecord[] {
  const rows = (t: string) => { const [head, ...rest] = t.trim().split(/\r?\n/), names = cells(head); return rest.map(l => { const c = cells(l); return (k: string) => c[names.indexOf(k)] ?? ''; }); };
  const under = new Set(rows(typeCsv).filter(r => r('containertypeContainerType') === 'UNDERGROUND').map(r => r('id'))), seen = new Set<string>(), out: ContainerRecord[] = [];
  for (const r of rows(csv)) {
    const m = r('geometrie').match(/POINT ?\(([\d.]+) ([\d.]+)\)/);
    if (!['Rest', 'Papier', 'Glas'].includes(r('fractieOmschrijving')) || !m || r('status') !== '1' || r('verwijderdDp') !== 'False' || !under.has(r('typeId')) || /Dump|Afvalpunt/.test(r('eigenaarNaam'))) continue;
    const key = `${(+m[1]).toFixed(0)},${(+m[2]).toFixed(0)}`; if (seen.has(key)) continue;
    seen.add(key); out.push({ rd: [+m[1], +m[2]], id: `afval-${r('id')}` });
  }
  return out;
}
