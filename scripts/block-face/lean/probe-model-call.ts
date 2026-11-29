/**
 * Proves the model-call module end to end (faces-and-smoothness plan, Phase 1 verification): one live `claude -p` call
 * on a face strip returns schema-valid JSON and its usage; the identical second call is served from the cache.
 *
 *   node --import tsx scripts/block-face/lean/probe-model-call.ts [--face=nassau-145-152] [--model=claude-haiku-5-5] [--backend=claude|ollama]
 * The strip is read from ~/Code/map-recall2-source-data/block-face-strips/<face>/strip.jpg (or staging/block-face/<face>/).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ledgerSummary, modelCall, type Backend} from '../../lib/modelCall.ts';

const arg = (n: string, d: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const face = arg('face', 'nassau-145-152'), backend = arg('backend', 'claude') as Backend, model = arg('model', backend === 'claude' ? 'claude-haiku-5-5' : 'qwen3-vl:8b-instruct');
const strip = [path.join(os.homedir(), 'Code/map-recall2-source-data/block-face-strips', face, 'strip.jpg'), path.resolve('staging/block-face', face, 'strip.jpg')].find(p => fs.existsSync(p));
if (!strip) throw Error(`no strip for ${face}`);
const schema = {type: 'object', additionalProperties: false, required: ['houses', 'wallFamily'],
  properties: {houses: {type: 'integer', minimum: 1}, wallFamily: {type: 'string', enum: ['red-brown brick', 'dark brown brick', 'yellow brick', 'grey brick', 'painted white', 'painted other', 'stone', 'mixed']}}};
const req = {backend, model, stage: 'probe', face: `probe:${face}`, images: [strip], schema,
  system: 'You read rectified street photos of Amsterdam block faces. Answer only with JSON matching the schema.',
  prompt: 'How many separate house fronts are in this strip, and what is the dominant wall material family?'};
for (const pass of [1, 2]) {
  const r = await modelCall(req);
  console.log(JSON.stringify({pass, ok: r.ok, cached: r.cached, ms: r.ms, value: r.value, usage: r.usage, error: r.error}));
}
console.table(ledgerSummary().filter(s => s.stage === 'probe'));
