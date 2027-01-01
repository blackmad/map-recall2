// What the ride's page gets of the two building catalogues: everything but the notes for people.
//
// Outlines are fetched per map square instead (src/canalRecall/landmarks/outlines.ts), and wall colours are baked into the
// model files, so neither is in the list. Both files also tell where a survey came from, what a recipe could not say and how it was reviewed. No page reads that,
// yet every visitor downloaded it and held it in memory, and it grew with every building. The files keep it; only
// signature-placement.bundle.js (scripts/esbuild-data.mjs) goes without. Credits stay: a named source always, and
// the whole text where the model shows someone else's work or carries another licence than our own.
import path from 'node:path';

const OWN = new Set([undefined, 'Map Recall', 'Canal Recall', 'Ride Amsterdam']);
const ownWork = a => a && typeof a === 'object' && OWN.has(a.author) && (a.licence === undefined || a.licence === 'CC BY 4.0');
const NOTES = ['heldReason', 'partyWallNote', 'scopeWarning', 'materialOverrides', 'buildingFootprint'];
/** What ordinaryModels.ts reads of an entry (its type `Entry`); lean-catalogue.test.ts holds the specs equal. */
const ORDINARY = ['id', 'buildingId', 'name', 'anchor', 'category', 'height', 'modelUrl', 'bounds', 'aliases', 'instance'];

/** Enough of a fingerprint to tell two versions of a model apart; the hand-made ones are already this long. */
const print = hash => hash.slice(0, 16);

const without = (o, keys) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));

export function leanManual(entries) {
  return entries.map(e => {
    const lean = without(e, NOTES);
    if (e.surveyed) lean.surveyed = without(e.surveyed, ['source']);
    if (ownWork(e.attribution)) lean.attribution = without(e.attribution, ['modifications']);
    return lean;
  });
}
export function leanOrdinary(catalogue) {
  return { ...catalogue, models: catalogue.models.map(m => ({
    ...Object.fromEntries(ORDINARY.filter(k => k in m).map(k => [k, m[k]])),
    hash: print(m.hash),
    ...(m.sourceUrls ? { sourceUrls: m.sourceUrls.slice(0, 1) } : {}),
  })) };
}

/** The levels of detail: what the ride picks a level by, without the sizes and sources the build keeps. */
export function leanLods(lods) {
  const row = r => ({ ...without(r, ['bytes', 'lod1SourceHash']), ...(r.sourceHash ? { sourceHash: print(r.sourceHash) } : {}) });
  return Object.fromEntries(Object.entries(lods).map(([id, e]) => [id,
    { ...without(row(e), ['triangles']), ...(e.lod2 ? { lod2: row(e.lod2) } : {}) }]));
}

/** The lean form of a catalogue file's contents, or null for any other file. */
export function leanCatalogue(file, value) {
  const at = file.split(path.sep).join('/');
  if (at.endsWith('/landmarks/manualCatalogue.json')) return leanManual(value);
  if (at.endsWith('/ordinary-buildings-data/catalogue.json')) return leanOrdinary(value);
  if (at.endsWith('/landmarks/modelLods.json')) return leanLods(value);
  return null;
}
