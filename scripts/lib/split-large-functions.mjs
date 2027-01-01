/**
 * Splits very large functions while a bundle is made; the source stays as it is.
 *
 * Safari optimises a hot function as a whole, on one thread, and can neither stop half-way nor do it in parts. `buildChunk`
 * (threeBuildingMesh.ts) had 158 KB of bytecode: 0.25 to 0.5 s each time on a fast Mac, started again 25 times in a ride of 90 s because it
 * never held, and while such a step runs, a clean-up of memory on the page seems to wait for it (David's iPhone, 1 Jan 2027).
 *
 * A run of statements of a block becomes a function that is called at once, its declarations handed back:
 *   `const a = f(); let n = 0; …; use(a)`  ->  `const{a}=(()=>{ const a = f(); let n = 0; …;return{a}})(); use(a)`
 * It is only done where that cannot change what the code does; every other statement stays where it is:
 *   - a `return`, `break`, `continue`, `await` or `yield` that leaves the run, a `var` or a function declaration;
 *   - a name that is used before its declaration, or that is assigned again and used outside of the run.
 */
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { plusForNumber } from './plus-for-number.mjs';

/** Nodes of the syntax tree in one piece; buildChunk has some 31,000. One node is about five bytes of bytecode. */
export const PIECE_NODES = 2000;

const isFn = n => ts.isFunctionLike(n) && !!n.body;
const isLoop = n => ts.isIterationStatement(n, false);

/** The size of what runs in the function that holds `node`: functions inside it are compiled by themselves. Types count for nothing. */
function sizeOf(node, saved) {
  let n = 0;
  const walk = x => {
    if (ts.isTypeNode(x) || ts.isInterfaceDeclaration(x) || ts.isTypeAliasDeclaration(x)) return;
    const s = saved.get(x);
    if (s !== undefined) { n += s; return; }
    n++;
    if (x !== node && isFn(x)) return;
    ts.forEachChild(x, walk);
  };
  walk(node);
  return n;
}

/** Whether something in `stmt` leaves it: then it cannot move into a function of its own. */
function leaves(stmt) {
  let out = false;
  const labels = [];
  const walk = (x, loop, sw) => {
    if (out) return;
    if (isFn(x)) return;
    if (ts.isReturnStatement(x) || ts.isAwaitExpression(x) || ts.isYieldExpression(x) || (ts.isForOfStatement(x) && x.awaitModifier)) { out = true; return; }
    if (ts.isBreakStatement(x)) { if (x.label ? !labels.includes(x.label.text) : !loop && !sw) out = true; return; }
    if (ts.isContinueStatement(x)) { if (x.label ? !labels.includes(x.label.text) : !loop) out = true; return; }
    if (ts.isVariableDeclarationList(x) && !(x.flags & ts.NodeFlags.BlockScoped)) { out = true; return; }
    if (ts.isIdentifier(x) && x.text === 'arguments') { out = true; return; }
    if (ts.isLabeledStatement(x)) { labels.push(x.label.text); ts.forEachChild(x, c => walk(c, loop, sw)); labels.pop(); return; }
    if (isLoop(x)) { ts.forEachChild(x, c => walk(c, true, sw)); return; }
    if (ts.isSwitchStatement(x)) { ts.forEachChild(x, c => walk(c, loop, true)); return; }
    ts.forEachChild(x, c => walk(c, loop, sw));
  };
  walk(stmt, false, false);
  return out;
}

const namesOfPattern = (name, out) => { if (ts.isIdentifier(name)) out.push(name.text); else for (const e of name.elements) if (!ts.isOmittedExpression(e)) namesOfPattern(e.name, out); return out; };
function declared(stmt) {
  if (ts.isVariableStatement(stmt)) return stmt.declarationList.declarations.flatMap(d => namesOfPattern(d.name, []));
  return ts.isClassDeclaration(stmt) && stmt.name ? [stmt.name.text] : [];
}

/** Names read anywhere in `node`, and those assigned again. By text: a name of an inner scope only makes this more careful. */
function namesIn(node) {
  const used = new Set(), assigned = new Set();
  const targets = x => {
    if (ts.isIdentifier(x)) assigned.add(x.text);
    else if (ts.isParenthesizedExpression(x) || ts.isNonNullExpression(x) || ts.isAsExpression(x)) targets(x.expression);
    else if (ts.isArrayLiteralExpression(x)) x.elements.forEach(targets);
    else if (ts.isSpreadElement(x)) targets(x.expression);
    else if (ts.isObjectLiteralExpression(x)) for (const p of x.properties) { if (ts.isShorthandPropertyAssignment(p)) assigned.add(p.name.text); else if (ts.isPropertyAssignment(p)) targets(p.initializer); else if (ts.isSpreadAssignment(p)) targets(p.expression); }
    else if (ts.isBinaryExpression(x)) targets(x.left);
  };
  const walk = x => {
    if (ts.isTypeNode(x) && !ts.isExpressionWithTypeArguments(x)) return;
    if (ts.isIdentifier(x)) { used.add(x.text); return; }
    if (ts.isPropertyAccessExpression(x)) { walk(x.expression); return; }
    if (ts.isPropertyAssignment(x)) { if (ts.isComputedPropertyName(x.name)) walk(x.name); walk(x.initializer); return; }
    if (ts.isBinaryExpression(x) && x.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && x.operatorToken.kind <= ts.SyntaxKind.LastAssignment) targets(x.left);
    if ((ts.isPrefixUnaryExpression(x) || ts.isPostfixUnaryExpression(x)) && (x.operator === ts.SyntaxKind.PlusPlusToken || x.operator === ts.SyntaxKind.MinusMinusToken)) targets(x.operand);
    if ((ts.isForInStatement(x) || ts.isForOfStatement(x)) && !ts.isVariableDeclarationList(x.initializer)) targets(x.initializer);
    ts.forEachChild(x, walk);
  };
  walk(node);
  return { used, assigned };
}

/** `text` with its large functions split; the same text when there are none. `report` is told of each: its name, size before and after, pieces. */
export function splitLargeFunctions(text, fileName = 'source.ts', { piece = PIECE_NODES, report } = {}) {
  const file = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  const edits = [], saved = new Map();
  const splitBlock = block => {
    let made = 0;
    for (const s of block.statements) if (sizeOf(s, saved) > piece) made += splitInside(s);
    if (sizeOf(block, saved) <= piece) return made;
    const stmts = [...block.statements], info = stmts.map(s => ({ ...namesIn(s), names: declared(s), size: sizeOf(s, saved) }));
    const assigned = new Set(info.flatMap(i => [...i.assigned])), firstUse = new Map();
    info.forEach((i, k) => { for (const n of i.used) if (!firstUse.has(n)) firstUse.set(n, k); });
    const lastUse = new Map(); info.forEach((i, k) => { for (const n of i.used) lastUse.set(n, k); });
    const stays = stmts.map((s, k) => leaves(s) || ts.isFunctionDeclaration(s) || ts.isEnumDeclaration(s) || ts.isModuleDeclaration(s) || (ts.isExpressionStatement(s) && ts.isStringLiteral(s.expression))
      || info[k].names.some(n => firstUse.get(n) < k || (assigned.has(n) && lastUse.get(n) > k)));
    let from = -1, size = 0;
    const close = to => {
      if (from >= 0 && size >= piece / 5) {
        const out = [...new Set(info.slice(from, to).flatMap(i => i.names))].filter(n => lastUse.get(n) >= to);
        edits.push({ at: stmts[from].getStart(file), text: `;${out.length ? `const{${out.join(',')}}=` : ''}(()=>{`, order: -block.pos }, { at: stmts[to - 1].getEnd(), text: `;${out.length ? `return{${out.join(',')}}` : ''}})();`, order: block.pos });
        stmts.slice(from, to).forEach((s, i) => saved.set(s, i ? 0 : 8 + 3 * out.length));
        made++;
      }
      from = -1; size = 0;
    };
    stmts.forEach((_, k) => {
      if (stays[k] || (from >= 0 && size + info[k].size > piece)) close(k);
      if (!stays[k]) { if (from < 0) from = k; size += info[k].size; }
    });
    close(stmts.length);
    return made;
  };
  /** The blocks of one statement, outermost first: a loop's body, the arms of an `if`, a `try`, a `switch` case is left alone. */
  const splitInside = stmt => {
    if (ts.isBlock(stmt)) return splitBlock(stmt);
    if (ts.isLabeledStatement(stmt) || isLoop(stmt)) return splitInside(stmt.statement);
    if (ts.isIfStatement(stmt)) return splitInside(stmt.thenStatement) + (stmt.elseStatement ? splitInside(stmt.elseStatement) : 0);
    if (ts.isTryStatement(stmt)) return splitBlock(stmt.tryBlock);
    return 0;
  };
  const visit = x => {
    ts.forEachChild(x, visit); // functions inside first
    if (!isFn(x) || !ts.isBlock(x.body) || ts.isConstructorDeclaration(x)) return;
    const before = sizeOf(x.body, saved);
    if (before <= piece) return;
    const pieces = splitBlock(x.body);
    const line = file.getLineAndCharacterOfPosition(x.getStart(file)).line + 1;
    report?.({ file: fileName, line, name: x.name?.getText(file) ?? (ts.isVariableDeclaration(x.parent) ? x.parent.name.getText(file) : '(arrow)'), before, after: sizeOf(x.body, saved), pieces });
  };
  visit(file);
  if (!edits.length) return text;
  // At one place: what closes comes before what opens, the inner close before the outer, the outer open before the inner.
  edits.sort((a, b) => a.at - b.at || Number(b.text.startsWith(';return') || b.text.startsWith(';})')) - Number(a.text.startsWith(';return') || a.text.startsWith(';})')) || b.order - a.order);
  let out = '', at = 0;
  for (const e of edits) { out += text.slice(at, e.at) + e.text; at = e.at; }
  return out + text.slice(at);
}

/** The esbuild plugin, with plus-for-number.mjs: this repository's own modules only. */
export const splitLarge = ({ piece, report } = {}) => ({
  name: 'split-large-functions',
  setup(build) {
    build.onLoad({ filter: /[\\/]src[\\/].*\.ts$/ }, ({ path }) => {
      if (path.includes('node_modules')) return undefined;
      const text = readFileSync(path, 'utf8'), contents = splitLargeFunctions(plusForNumber(text, path), path, { piece, report });
      return contents === text ? undefined : { contents, loader: 'ts' };
    });
  },
});
