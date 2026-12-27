// Applies NoteFix entries (shopNoteFixes.ts) to a shop-templates extract in place; returns one log line per change.
import type { ShopTemplateExtract } from './shopfronts.js';
import type { NoteFix } from './shopNoteFixes.js';

type Ext = ShopTemplateExtract & { names?: Record<string, string>; refine?: Record<string, string>; trade?: Record<string, string>; units?: Record<string, Array<[number, number, number, number, number, string?]>> };

export function applyNoteFixes(ext: Ext, fixes: readonly NoteFix[]): string[] {
  const log: string[] = [];
  const idx = (t: string) => { let i = ext.templates.indexOf(t); if (i < 0) { ext.templates.push(t); i = ext.templates.length - 1; log.push(`template ${t} appended at ${i}`); } return i; };
  for (const f of fixes) {
    const p = f.pand;
    if (f.layout) (ext.units ??= {})[p] = f.layout.map(u => [idx(u.template), u.s[0], u.s[1], u.s[2], u.s[3], u.word]);
    if (f.units === 'drop') delete ext.units?.[p];
    else if (f.units) {
      const list = ext.units?.[p];
      if (!list) throw Error(`${f.note}: ${p} has no units`);
      const gone = new Set<number>();
      for (const [i, u] of Object.entries(f.units)) {
        const row = list[Number(i)]; if (!row) throw Error(`${f.note}: no unit ${i}`);
        const done = u.through !== undefined && !list[u.through]; // applied before (the merged unit is gone)
        row[0] = idx(u.template); row[5] = u.word;
        if (u.through !== undefined && !done) { const to = list[u.through]; if (!to) throw Error(`${f.note}: no unit ${u.through}`); row[3] = to[3]; row[4] = to[4]; gone.add(u.through); }
      }
      if (gone.size) ext.units![p] = list.filter((_, i) => !gone.has(i));
    }
    if (f.row) {
      const t = idx(f.row.template), old = ext.buildings[p];
      if (!old && !f.row.at) throw Error(`${f.note}: a new row needs at`);
      // A pand of several units anchors its row on its own unit (the unit whose template and word match).
      const own = ext.units?.[p]?.find(u => u[0] === t && (u[5] ?? '') === f.row!.word);
      const at: [number, number] = f.row.at ?? (own ? [(own[1] + own[3]) / 2, (own[2] + own[4]) / 2] : [old![1], old![2]]);
      ext.buildings[p] = [t, at[0], at[1], f.row.word];
      // A chain row ('@key', or a chain template with no word) is named by its chain, never by `names` (no chain pand carries one).
      if (!f.row.word || f.row.word.startsWith('@')) delete ext.names?.[p]; else (ext.names ??= {})[p] = f.row.word;
      if (!f.refine) delete ext.refine?.[p];
      delete ext.trade?.[p];
      // A pand read as an unnamed shop front (`neutral`) keeps that plain front over its row: the tenant is known now.
      if (ext.neutral) ext.neutral = ext.neutral.filter(n => n !== p);
      // A tenant read at the door (a note fix) outranks any listing: no staleness successor may swap it back (2026-12-22,
      // De Clercqstraat 36: the successor MOAK Pancakes sat on a pand David's ride had just read).
      const ex = ext as { stale?: Record<string, unknown>; staleSure?: string[]; gapSure?: string[] };
      if (ex.stale?.[p]) { delete ex.stale[p]; ex.staleSure = ex.staleSure?.filter(x => x !== p); ex.gapSure = ex.gapSure?.filter(x => x !== p); }
    }
    if (f.refine) (ext.refine ??= {})[p] = f.refine;
    if (f.board) (ext.boards ??= {})[p] = f.board;
    if (f.paint) { (ext.paint ??= {})[p] = f.paint; if (ext.dark) ext.dark = ext.dark.filter(d => d !== p); }
    log.push(`${f.note} ${f.place}: ${JSON.stringify(ext.buildings[p])} refine=${ext.refine?.[p] ?? '-'} units=${JSON.stringify(ext.units?.[p]?.map(u => [ext.templates[u[0]], u[5] ?? '']) ?? null)}`);
  }
  return log;
}
