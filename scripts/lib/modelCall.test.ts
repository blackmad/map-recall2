import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {BILLING_ENV, callKey, claudeArgs, faceTokens, ledgerSummary, parseClaudeOutput, subscriptionEnv, usageOf, type LedgerRow, type ModelCallRequest} from './modelCall.ts';

const req: ModelCallRequest = {backend: 'claude', model: 'claude-haiku-5-5', system: 'sys', prompt: 'how many houses?', stage: 'partition', face: 'f'};

test('the child environment drops every API-billing variable', () => {
  const env = subscriptionEnv({ANTHROPIC_API_KEY: 'x', ANTHROPIC_AUTH_TOKEN: 'y', CLAUDE_CODE_USE_BEDROCK: '1', HOME: '/h', PATH: '/p'});
  for (const k of BILLING_ENV) assert.equal(env[k], undefined);
  assert.equal(env.HOME, '/h');
});

test('claude argv: print mode, json output, no --bare, Read only with images', () => {
  const a = claudeArgs(req);
  assert.equal(a[0], '-p');
  assert.ok(!a.includes('--bare'));
  assert.equal(a[a.indexOf('--tools') + 1], '');
  assert.equal(a[a.indexOf('--output-format') + 1], 'json');
  const b = claudeArgs({...req, images: ['/tmp/a.jpg'], schema: {type: 'object'}});
  assert.equal(b[b.indexOf('--tools') + 1], 'Read');
  assert.match(b[1], /\/tmp\/a\.jpg/);
  assert.equal(b[b.indexOf('--json-schema') + 1], '{"type":"object"}');
});

test('cache key follows image content, not path', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mc-'));
  const a = path.join(d, 'a.jpg'), b = path.join(d, 'b.jpg'), c = path.join(d, 'c.jpg');
  fs.writeFileSync(a, 'one'); fs.writeFileSync(b, 'one'); fs.writeFileSync(c, 'two');
  assert.equal(callKey({...req, images: [a]}), callKey({...req, images: [b]}));
  assert.notEqual(callKey({...req, images: [a]}), callKey({...req, images: [c]}));
  assert.notEqual(callKey(req), callKey({...req, model: 'claude-sonnet-5-5'}));
});

test('parses the CLI result: structured output and all four token counts', () => {
  const out = JSON.stringify({subtype: 'success', is_error: false, result: '{"houses":8}', structured_output: {houses: 8},
    usage: {input_tokens: 4, cache_creation_input_tokens: 8216, cache_read_input_tokens: 2392, output_tokens: 797}});
  const p = parseClaudeOutput(out);
  assert.deepEqual(p.value, {houses: 8});
  assert.equal(p.usage.total, 4 + 8216 + 2392 + 797);
  assert.ok(parseClaudeOutput('not json').error);
  assert.ok(parseClaudeOutput(JSON.stringify({subtype: 'error_max_turns', is_error: true, usage: {}})).error);
});

test('face tokens exclude cache hits; summary per stage and model', () => {
  const row = (face: string, total: number, cached = false): LedgerRow => ({at: '', key: 'k', backend: 'claude', model: 'm', stage: 's', face, ok: true, cached, ms: 1, usage: usageOf({output: total})});
  const rows = [row('f', 100), row('f', 50, true), row('g', 7)];
  assert.equal(faceTokens('f', rows), 100);
  assert.deepEqual(ledgerSummary(rows), [{stage: 's', model: 'claude:m', calls: 3, cached: 1, failed: 0, tokens: 107, ms: 2}]);
});
