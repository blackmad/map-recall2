/**
 * Writes `Number(x)` as `+(x)` while a bundle is made; the source stays as it is.
 *
 * Safari's optimiser expects a whole number from `Number(x)`. Given a fraction it throws the optimised code away and makes the
 * same guess again: one line of threeBuildingFeatures.ts did so 183,759 times in 400,000 calls, 41 ns each against 3 to 4 ns with
 * `+x` (jsc, 1 Jan 2027). On a ride these were at least a third of all the optimised code thrown away.
 *
 * The two differ only for a BigInt, where `+` throws: a file that names BigInt anywhere is left alone.
 */
import { readFileSync } from 'node:fs';
import ts from 'typescript';

export function plusForNumber(text, fileName = 'x.ts') {
  if (!text.includes('Number(') || /BigInt|BigUint|\b\d+n\b/.test(text)) return text;
  const file = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true), calls = [];
  let shadowed = false;
  const visit = (x, stmtStart) => {
    if (ts.isStatement(x)) stmtStart = x.getStart(file);
    if (ts.isIdentifier(x) && x.text === 'Number' && (ts.isVariableDeclaration(x.parent) || ts.isParameter(x.parent) || ts.isImportSpecifier(x.parent) || ts.isBindingElement(x.parent) || ts.isFunctionDeclaration(x.parent)) && x.parent.name === x) shadowed = true;
    // At the start of a statement a `(` could become a call of the line before it.
    if (ts.isCallExpression(x) && !x.questionDotToken && ts.isIdentifier(x.expression) && x.expression.text === 'Number' && x.arguments.length === 1 && !ts.isSpreadElement(x.arguments[0]) && x.getStart(file) !== stmtStart) calls.push(x);
    ts.forEachChild(x, c => visit(c, stmtStart));
  };
  visit(file, -1);
  if (shadowed) return text;
  // The name alone is replaced, and a bracket added after the call: calls inside one another stay right.
  const edits = calls.flatMap(c => [[c.expression.getStart(file), c.expression.end, '(+'], [c.end, c.end, ')']]).sort((a, b) => a[0] - b[0]);
  let out = '', at = 0;
  for (const [from, to, put] of edits) { out += text.slice(at, from) + put; at = to; }
  return out + text.slice(at);
}

/** The esbuild plugin, for a bundle without splitLarge (which does both): this repository's own modules only. */
export const plusNumbers = () => ({
  name: 'plus-for-number',
  setup(build) {
    build.onLoad({ filter: /[\\/]src[\\/].*\.ts$/ }, ({ path }) => {
      if (path.includes('node_modules')) return undefined;
      const text = readFileSync(path, 'utf8'), contents = plusForNumber(text, path);
      return contents === text ? undefined : { contents, loader: 'ts' };
    });
  },
});
