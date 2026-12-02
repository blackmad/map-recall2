/**
 * Lean faces, the door read (src/canalRecall/blockFace/lean/doorRead.ts): one model call per face over the foot-read
 * ruler crops, per plot the house door's span, leaves, panels, glazing, fanlight and arch. Cached by the model-call
 * layer; subscription only.
 *
 *   node --import tsx scripts/block-face/lean/door-read.ts --face=<id> [--ledger-face=<id>]
 */
import path from 'node:path';
import type {FaceFacts} from '../../../src/canalRecall/blockFace/lean/facts.ts';
import {DOOR_READ_SCHEMA, DOOR_READ_SYSTEM, doorReadPrompt, type DoorReadPlot} from '../../../src/canalRecall/blockFace/lean/doorRead.ts';
import {modelCall, type Usage} from '../../lib/modelCall.ts';
import {LEAN_OUT} from './facts.ts';
import {footReadImages} from './foot-read.ts';

export interface DoorReadResult { plots: Map<string, DoorReadPlot>; error?: string; usage: Usage; cached: boolean }

export async function doorRead(ff: FaceFacts, o: {model?: string; ledgerFace?: string; faceCapTokens?: number} = {}): Promise<DoorReadResult> {
  const images = await footReadImages(ff, path.resolve(LEAN_OUT, ff.face, 'foot-read'));
  const r = await modelCall<{plots: DoorReadPlot[]}>({backend: 'claude', model: o.model ?? 'claude-sonnet-5-5', system: DOOR_READ_SYSTEM, schema: DOOR_READ_SCHEMA as object,
    prompt: doorReadPrompt({street: ff.street, plots: ff.plots.length, images: images.map(i => i.what)}), images: images.map(i => i.path), stage: 'door-read', face: o.ledgerFace ?? ff.face, faceCapTokens: o.faceCapTokens, timeoutMs: 600_000});
  const plots = new Map<string, DoorReadPlot>();
  if (r.ok && Array.isArray(r.value?.plots)) for (const p of r.value.plots) if (ff.plots[p.n - 1]) plots.set(ff.plots[p.n - 1].pandId, p);
  return {plots, ...(r.ok ? {} : {error: r.error ?? 'no answer'}), usage: r.usage, cached: r.cached};
}

if (process.argv[1]?.endsWith('lean/door-read.ts')) {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const {faceFacts} = await import('./facts.ts');
  const ff = await faceFacts(arg('face')!);
  const r = await doorRead(ff, {ledgerFace: arg('ledger-face')});
  if (r.error) throw Error(r.error);
  for (const [p, f] of r.plots) console.log(p.slice(-6), JSON.stringify(f));
  console.log(`tokens ${r.usage.total}${r.cached ? ' (cached)' : ''}`);
}
