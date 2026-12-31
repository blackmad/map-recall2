import assert from 'node:assert/strict';
import test from 'node:test';
import { fromModelHost, modelAddress, projectOf } from './modelHost.js';

const site = (search = '') => ({ hostname: 'rideamsterdam.nl', search });
const model = 'https://rideamsterdam.nl/models/valley.lod1.glb?asset=ab12';

test('a model is asked of its own project, with its version', () => {
  assert.equal(modelAddress(model, site(), 'use'), 'https://rideamsterdam-models.pages.dev/models/valley.lod1.glb?asset=ab12');
  assert.equal(modelAddress('./models/borrowed/duck.glb', site(), 'only'), 'https://rideamsterdam-models.pages.dev/models/borrowed/duck.glb');
});
test('until the stage is `use` only ?modelHost=1 does so, and =0 always stops it', () => {
  assert.equal(modelAddress(model, site(), 'publish'), null);
  assert.ok(modelAddress(model, site('?free=1&modelHost=1'), 'publish'));
  assert.equal(modelAddress(model, site('?modelHost=0'), 'use'), null);
});
test('other files, other sites and local pages keep their address', () => {
  assert.equal(modelAddress('https://rideamsterdam.nl/models/covers.json', site(), 'use'), null);
  assert.equal(modelAddress('https://rideamsterdam.nl/omafiets-runtime.glb', site(), 'use'), null);
  assert.equal(modelAddress('https://elsewhere.org/models/a.glb', site(), 'use'), null);
  assert.equal(modelAddress('http://localhost:3000/canal-drive/models/a.glb', { hostname: 'localhost', search: '?modelHost=1' }, 'use'), null);
});
test('the first project whose folder fits holds the file', () => {
  const projects = [{ name: 'b', folder: 'models/ordinary-buildings/' }, { name: 'a', folder: 'models/' }];
  assert.equal(projectOf('models/ordinary-buildings/chunks/x.glb', projects)?.name, 'b');
  assert.equal(projectOf('models/x.glb', projects)?.name, 'a');
});
test('a loader falls back to the page itself, and reports only the last failure', () => {
  const asked: string[] = [], got: string[] = [];
  const make = (works: (u: string) => boolean) => fromModelHost({ load(url: string, ok: (d: string) => void, _p?: unknown, no?: (e: unknown) => void) { asked.push(url); if (works(url)) ok(url); else no?.(url); } }, u => `there:${u}`);
  make(u => !u.startsWith('there:')).load('x', d => got.push(d));
  assert.deepEqual([asked, got], [['there:x', 'x'], ['x']]);
  let failed = 0; make(() => false).load('y', () => assert.fail(), undefined, () => failed++);
  assert.equal(failed, 1);
});
