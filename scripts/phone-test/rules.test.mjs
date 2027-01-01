/** The phone test's rules (phoneTests/{day-number}). Firestore emulator only: `npx firebase-tools@15 emulators:exec --only firestore --project demo-canal-feedback --config firebase.feedback.json 'node scripts/phone-test/rules.test.mjs'`. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { encode } from '../feedback/queue.mjs';
const host = process.env.FIRESTORE_EMULATOR_HOST;
if (!host) throw new Error('FIRESTORE_EMULATOR_HOST is required');
const project = 'demo-canal-feedback', base = `http://${host}/v1/projects/${project}/databases/(default)/documents/phoneTests`;
const rules = await fetch(`http://${host}/emulator/v1/projects/${project}:securityRules`, {
  method: 'PUT', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: await readFile('firestore.rules', 'utf8') }] } }),
});
assert.equal(rules.status, 200, await rules.text());
const day = Math.floor(Date.now() / 86_400_000);
const ride = (change = {}) => ({ v: 1, test: Date.now(), ride: 0, of: 1, variant: 'now', result: '{"kind":"interrupted"}', device: 'iOS 26.1', version: 'abc1234', ...change });
const add = async (id, doc) => (await fetch(`${base}?documentId=${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(doc).map(([k, v]) => [k, encode(v)])) }) })).status;

assert.equal(await add(`${day}-7`, ride()), 200, 'a phone without sign-in adds a ride');
assert.ok([403, 409].includes(await add(`${day}-7`, ride({ variant: 'shops' }))), 'a ride there is not replaced');
assert.equal(await add(`${day - 1}-7`, ride()), 403, 'not for another day');
for (const id of [`${day}-1000`, `${day}`, 'x', `${day}-7-7`]) assert.equal(await add(id, ride()), 403, `id ${id}`);
for (const change of [{ extra: 1 }, { v: 2 }, { ride: 1 }, { of: 21 }, { test: 'x' }, { result: 'x'.repeat(601) }, { device: 'x'.repeat(121) }, { version: 5 }]) assert.equal(await add(`${day}-8`, ride(change)), 403, JSON.stringify(change).slice(0, 60));
const { device: _, ...without } = ride();
assert.equal(await add(`${day}-8`, without), 403, 'every field is there');
assert.equal((await fetch(`${base}/${day}-7`)).status, 403, 'nobody reads one');
assert.equal((await fetch(base)).status, 403, 'nobody lists them');
assert.equal((await fetch(`${base}/${day}-7`, { method: 'DELETE' })).status, 403, 'nobody deletes one');
console.log('phone test rules: all hold');
