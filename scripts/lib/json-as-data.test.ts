import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { build } from 'esbuild';
import { jsonAsData, jsonModule } from './json-as-data.mjs';

// The tables the ride carries come out exactly as written, whatever they hold (quotes, accents, line separators).
const bundle = async (file: string, plugins: typeof jsonAsData[]) => {
  const r = await build({ stdin: { contents: `import t from ${JSON.stringify(file)}; globalThis.table = t;`, resolveDir: process.cwd() }, bundle: true, minify: true, format: 'iife', write: false, plugins });
  const box: { table?: unknown } = {};
  vm.runInNewContext(r.outputFiles[0].text, box);
  return { text: r.outputFiles[0].text, table: JSON.stringify(box.table) };
};
for (const file of ['./src/canalRecall/landmarks/manualCatalogue.json', './public/canal-drive/ordinary-buildings-data/catalogue.json', './data/crossings/runtime.json', './src/canalRecall/buurtProfiles/buurt-profiles.json']) {
  const asData = await bundle(file, [jsonAsData]), asCode = await bundle(file, []);
  assert.ok(asData.table === asCode.table, `${file} differs`);
  assert.ok(asData.table === JSON.stringify(JSON.parse(fs.readFileSync(file, 'utf8'))), `${file} is not the file`);
  assert.ok(asData.text.includes('JSON.parse('), `${file} is still code`);
}
const odd = { a: 'it\'s "quoted" `x` ${y} \\ \u2028 é 橋', pad: 'x'.repeat(3000) };
assert.deepEqual(JSON.parse(JSON.stringify(vm.runInNewContext(jsonModule(JSON.stringify(odd))!.replace('export default', '')))), odd);
assert.equal(jsonModule('{"a":1}'), null, 'a small file stays code');

// The committed bundles carry their catalogue as data.
for (const name of ['signature-placement', 'signature-landmarks', 'three-buildings', 'three-buildings-worker', 'look-atlas-worker', 'own-ground-game'])
  assert.ok(fs.readFileSync(`public/canal-drive/js/${name}.bundle.js`, 'utf8').includes('JSON.parse('), `${name} carries its tables as code`);
console.log('json-as-data ok');
