// `esbuild` for the ride's bundles that carry large tables: the same bundle, with the tables as data (lib/json-as-data.mjs)
// and very large functions in pieces (lib/split-large-functions.mjs).
//
//   node scripts/esbuild-data.mjs <entry> --outfile=<path> [--global-name=Name]
//
// Always an IIFE, minified, with an external map (no sourceMappingURL comment) for the deploy-time Sentry upload.
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
import { jsonAsDataWith } from './lib/json-as-data.mjs';
import { leanCatalogue } from './lib/lean-catalogue.mjs';
import { splitLarge } from './lib/split-large-functions.mjs';

const [entry, ...flags] = process.argv.slice(2);
const flag = name => flags.find(f => f.startsWith(`--${name}=`))?.slice(name.length + 3);
const unknown = flags.filter(f => !/^--(outfile|global-name)=/.test(f));
const outfile = flag('outfile');
if (!entry || !outfile || unknown.length) {
  console.error(`usage: node scripts/esbuild-data.mjs <entry> --outfile=<path> [--global-name=Name]${unknown.length ? `\nunknown: ${unknown.join(' ')}` : ''}`);
  process.exit(2);
}
const result = await build({
  entryPoints: [entry], outfile, globalName: flag('global-name'),
  bundle: true, format: 'iife', minify: true, sourcemap: 'external', plugins: [jsonAsDataWith(leanCatalogue), splitLarge()], logLevel: 'info',
  write: false,
});
// Only write files whose bytes actually changed so rebuilding an up-to-date bundle does not bump its mtime inside the
// gate's `manifestOf` window ("an input changed while it ran" on check:signature-bundle).
for (const file of result.outputFiles) {
  let same = false;
  try { same = Buffer.compare(fs.readFileSync(file.path), file.contents) === 0; } catch { /* missing */ }
  if (!same) {
    fs.mkdirSync(path.dirname(file.path), { recursive: true });
    fs.writeFileSync(file.path, file.contents);
  }
}
