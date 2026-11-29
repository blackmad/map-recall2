/**
 * Inventory of the installed chunks for the Phase 0 audit (src/canalRecall/blockFace/lean/autoPlacedAudit.ts): every
 * chunks.json entry classed lane-authored or auto-placed with the evidence, and for the auto-placed ones whether they cover
 * a whole ring design-units segment or part of one. For the whole ones, the paths of the inputs a later judge call needs:
 * the face's strip image and a compiled-model review sheet, found in staging/block-face/ of this checkout, the strip
 * archive (map-recall2-source-data/block-face-strips), the worktrees' _pruned-sheets and the liked-faces archive. No judging.
 *
 *   node --import tsx scripts/block-face/lean/audit-auto-placed.ts [--out=artifacts/ring-ledger/auto-placed-audit.json] [--ledger=artifacts/ring-ledger/ledger.json]
 *
 * With the ledger (lean/ledger.ts) present, each chunk says whether it draws a ring pand (`inRing`).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chunkOrigin, segmentCover, segmentIndex, type Segment } from '../../../src/canalRecall/blockFace/lean/autoPlacedAudit.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const OUT = arg('out') ?? 'artifacts/ring-ledger/auto-placed-audit.json';
const FACES = 'scripts/block-face/faces';
const readJson = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
const HOME = os.homedir();
const ROOTS = [path.resolve('staging/block-face'), `${HOME}/Code/map-recall2-source-data/block-face-strips`, `${HOME}/Code/map-recall2-worktrees/_pruned-sheets`, `${HOME}/Code/map-recall2-archive/liked-faces-20261122`];

// ---- evidence index: every jpg/png under the roots
const images: string[] = [];
const walk = (d: string, depth: number) => {
  if (depth > 7 || !fs.existsSync(d)) return;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, depth + 1);
    else if (/\.(jpe?g|png)$/i.test(e.name)) images.push(p);
  }
};
for (const r of ROOTS) walk(r, 0);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function evidenceFor(face: string): { strip: string[]; sheet: string[] } {
  const inDir = new RegExp(`/${esc(face)}/(review/)?([^/]+)$`), named = new RegExp(`/(strip|sheet)-${esc(face)}\\.(jpe?g|png)$`);
  const strip: string[] = [], sheet: string[] = [];
  for (const p of images) {
    const d = inDir.exec(p), n = named.exec(p);
    if (n) (n[1] === 'strip' ? strip : sheet).push(p);
    else if (d) {
      const base = d[2];
      if (/^strip\.(jpe?g|png)$/i.test(base)) strip.push(p);
      else if (/^(strip-sheet|sheet|facade-compare|overlay|ortho)[^/]*\.(jpe?g|png)$/i.test(base)) sheet.push(p);
    }
  }
  // Prefer the sheet the batch installer and review.ts write.
  sheet.sort((a, b) => Number(!/strip-sheet/.test(a)) - Number(!/strip-sheet/.test(b)) || a.localeCompare(b));
  return { strip: strip.sort(), sheet };
}

// ---- inputs
const manifest = readJson('public/canal-drive/ordinary-buildings-data/chunks.json') as { chunks: { id: string; name: string; suppress: string[] }[] };
const segments = (readJson('public/data/extracts/amsterdam/design-units-v1/segments.json').segments as Segment[]);
const segIdx = segmentIndex(segments);
// Ring pands (the ledger, when it has run): a chunk outside the ring has no ring segment to cover.
const LEDGER = arg('ledger') ?? 'artifacts/ring-ledger/ledger.json';
const ringPands: Set<string> | null = fs.existsSync(LEDGER) ? new Set((readJson(LEDGER).rows as { pand: string }[]).map(r => r.pand)) : null;
const runOf = new Map<string, string>();
for (const face of fs.readdirSync(FACES)) {
  const f = path.join(FACES, face, 'auto-place.json');
  if (fs.existsSync(f)) for (const r of readJson(f).runs ?? []) runOf.set(r.face, face);
}

const rows = manifest.chunks.map(c => {
  const face = c.name.replace(/^face-/, '');
  const intent = fs.existsSync(path.join(FACES, face, 'intent.json')) ? readJson(path.join(FACES, face, 'intent.json')) : null;
  const disc = fs.existsSync(path.join(FACES, face, 'discovery.json')) ? readJson(path.join(FACES, face, 'discovery.json')) : null;
  const o = chunkOrigin({ author: String(intent?.authoring?.author ?? ''), runOf: runOf.get(face) });
  const pands = c.suppress.map(s => s.replace(/^NL\.IMBAG\.Pand\./, ''));
  const row: Record<string, unknown> = { chunk: c.id, face, origin: o.origin, evidence: o.evidence, pands, ...(ringPands ? { inRing: pands.some(p => ringPands.has(p)) } : {}) };
  if (o.origin === 'auto') {
    const parent = runOf.get(face) ?? disc?.runOf ?? face;
    const sc = segmentCover(pands, segments, segIdx);
    Object.assign(row, { parentFace: parent, cover: sc.cover, segments: sc.segments, ...(sc.outsideSegments.length ? { pandsOutsideSegments: sc.outsideSegments } : {}) });
    if (sc.cover !== 'partial') {
      const ev = evidenceFor(face), pev = parent !== face ? evidenceFor(parent) : { strip: [], sheet: [] };
      Object.assign(row, { strip: ev.strip[0] ?? pev.strip[0] ?? null, stripCandidates: [...ev.strip, ...pev.strip], sheet: ev.sheet[0] ?? null, sheetCandidates: ev.sheet,
        intent: path.join(FACES, face, 'intent.json'), autoPlace: path.join(FACES, parent, 'auto-place.json') });
    }
  }
  return row;
});

const count = (f: (r: any) => boolean) => rows.filter(f).length;
const auto = rows.filter(r => r.origin === 'auto');
const summary = {
  chunks: rows.length, lane: count(r => r.origin === 'lane'), auto: auto.length,
  lanePands: rows.filter(r => r.origin === 'lane').reduce((a, r: any) => a + r.pands.length, 0), autoPands: auto.reduce((a, r: any) => a + r.pands.length, 0),
  autoPartial: count(r => r.cover === 'partial'), autoWhole: count(r => r.cover === 'whole'), autoNoSegment: count(r => r.cover === 'no-segment'),
  ...(ringPands ? { autoInRing: count(r => r.origin === 'auto' && r.inRing === true), autoNoSegmentInRing: count(r => r.cover === 'no-segment' && r.inRing === true) } : {}),
  partialParentFaces: new Set(rows.filter(r => r.cover === 'partial').map(r => r.parentFace)).size,
  judgeable: { withStrip: count(r => r.cover !== 'partial' && r.origin === 'auto' && !!r.strip), withSheet: count(r => r.cover !== 'partial' && r.origin === 'auto' && !!r.sheet) },
  reviewedAfterAutoPlace: count(r => r.origin === 'auto' && (r.evidence as string[]).some(e => /mentions auto-placement/.test(e))),
  evidenceRoots: ROOTS,
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), method: 'scripts/block-face/lean/audit-auto-placed.ts', summary, chunks: rows }, null, 1) + '\n');
console.log(JSON.stringify(summary, null, 1));
