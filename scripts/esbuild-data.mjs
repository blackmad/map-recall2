// `esbuild` for the ride's bundles that carry large tables: the same bundle, with the tables as data (lib/json-as-data.mjs).
//
//   node scripts/esbuild-data.mjs <entry> --outfile=<path> [--global-name=Name]
//
// Always an IIFE, minified, with an external map (no sourceMappingURL comment) for the deploy-time Sentry upload.
import { build } from 'esbuild';
import { jsonAsData } from './lib/json-as-data.mjs';

const [entry, ...flags] = process.argv.slice(2);
const flag = name => flags.find(f => f.startsWith(`--${name}=`))?.slice(name.length + 3);
const unknown = flags.filter(f => !/^--(outfile|global-name)=/.test(f));
const outfile = flag('outfile');
if (!entry || !outfile || unknown.length) {
  console.error(`usage: node scripts/esbuild-data.mjs <entry> --outfile=<path> [--global-name=Name]${unknown.length ? `\nunknown: ${unknown.join(' ')}` : ''}`);
  process.exit(2);
}
await build({
  entryPoints: [entry], outfile, globalName: flag('global-name'),
  bundle: true, format: 'iife', minify: true, sourcemap: 'external', plugins: [jsonAsData], logLevel: 'info',
});
