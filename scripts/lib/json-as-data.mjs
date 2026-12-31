// esbuild plugin: a large imported .json becomes `JSON.parse('…')` instead of an object literal.
//
// As a literal the table is program code: the browser compiles it, runs it once and keeps the compiled form. In Safari's
// engine the 7.4 MB signature-placement bundle took 270 MB while it loaded and 74 MB after; parsed as data it takes 90 and
// 48 (WebKitGTK, scripts/lib/json-as-data.test.ts keeps the tables equal). The iPhone closes a page at 2 GB.
//
// Not in own-ground-worker: the ready-made ground is keyed on that bundle's bytes, and a change rebuilds the whole city.
import { readFileSync } from 'node:fs';

/** Under this many characters a literal is as good, and esbuild can still inline and drop its parts. */
export const MIN_CHARS = 2000;

/** The module text for a JSON file's contents, or null to leave it to esbuild. */
export function jsonModule(text) {
  const compact = JSON.stringify(JSON.parse(text));
  if (compact.length < MIN_CHARS) return null;
  return `export default /* @__PURE__ */ JSON.parse(${JSON.stringify(compact)});`;
}

/** `lean`: a table's shorter form for the page, or null to leave it whole (lean-catalogue.mjs). */
export const jsonAsDataWith = lean => ({
  name: 'json-as-data',
  setup(build) {
    build.onLoad({ filter: /\.json$/ }, args => {
      const text = readFileSync(args.path, 'utf8'), short = lean?.(args.path, JSON.parse(text)) ?? null;
      const contents = jsonModule(short === null ? text : JSON.stringify(short));
      return contents === null ? undefined : { contents, loader: 'js' };
    });
  },
});
export const jsonAsData = jsonAsDataWith(null);
