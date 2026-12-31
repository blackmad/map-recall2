// What the ride's page gets of the two building catalogues: everything but the notes for people.
//
// Both files also tell where a survey came from, what a recipe could not say and how it was reviewed. No page reads that,
// yet every visitor downloaded it and held it in memory, and it grew with every building. The files keep it; only
// signature-placement.bundle.js (scripts/esbuild-data.mjs) goes without. Credits stay: a named source always, and
// the whole text where the model shows someone else's work or carries another licence than our own.
import path from 'node:path';

const OWN = new Set([undefined, 'Map Recall', 'Canal Recall', 'Ride Amsterdam']);
const ownWork = a => a && typeof a === 'object' && OWN.has(a.author) && (a.licence === undefined || a.licence === 'CC BY 4.0');
const NOTES = ['heldReason', 'partyWallNote', 'scopeWarning'];
/** What ordinaryModels.ts reads of an entry (its type `Entry`); lean-catalogue.test.ts holds the specs equal. */
const ORDINARY = ['id', 'buildingId', 'name', 'anchor', 'category', 'footprint', 'height', 'modelUrl', 'hash', 'bounds', 'aliases', 'instance'];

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
    ...(m.sourceUrls ? { sourceUrls: m.sourceUrls.slice(0, 1) } : {}),
  })) };
}

/** The lean form of a catalogue file's contents, or null for any other file. */
export function leanCatalogue(file, value) {
  const at = file.split(path.sep).join('/');
  if (at.endsWith('/landmarks/manualCatalogue.json')) return leanManual(value);
  if (at.endsWith('/ordinary-buildings-data/catalogue.json')) return leanOrdinary(value);
  return null;
}
