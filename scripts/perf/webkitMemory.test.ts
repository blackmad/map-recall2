import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { HELP, heapTable, injectScript, median, pairOrder, parseArgs, parseGcLog, procRoot, rssAnonMb, safeFileName } from './webkitMemory.ts';

test('defaults, and both --opt value and --opt=value forms', () => {
  assert.deepEqual(parseArgs(['--root', '/x']), {
    root: '/x', label: 'ride', query: '', seconds: 30, visits: 1, slot: 0, finishedGround: null, inject: '',
    state: false, smaps: false, heap: false, ramMb: null, pairs: null, queryA: null, queryB: null, keep: false, help: false,
  });
  const o = parseArgs(['--root=/x', '--label=base', '--query=startHold=0', '--seconds=45', '--visits=2', '--slot=2',
    '--finished-ground=/fg', '--inject=window.x=1', '--state', '--smaps', '--heap', '--ram=2048', '--keep']);
  assert.deepEqual([o.root, o.label, o.query, o.seconds, o.visits, o.slot, o.finishedGround, o.inject, o.state, o.smaps, o.heap, o.ramMb, o.keep],
    ['/x', 'base', 'startHold=0', 45, 2, 2, '/fg', 'window.x=1', true, true, true, 2048, true]);
});

test('an unknown option or a missing value stops with a clear message', () => {
  assert.throws(() => parseArgs(['--root', '/x', '--bogus']), /unknown option --bogus/);
  assert.throws(() => parseArgs(['positional']), /unknown argument "positional"/);
  assert.throws(() => parseArgs(['--root']), /--root needs a value/);
  assert.throws(() => parseArgs(['--root', '/x', '--state=1']), /--state takes no value/);
  assert.throws(() => parseArgs([]), /missing --root/);
});

test('a bad number stops with a clear message', () => {
  assert.throws(() => parseArgs(['--root', '/x', '--seconds', 'abc']), /--seconds expects a number, got "abc"/);
  assert.throws(() => parseArgs(['--root', '/x', '--seconds', '0']), /--seconds expects a positive number/);
  assert.throws(() => parseArgs(['--root', '/x', '--visits', '1.5']), /--visits expects a whole number/);
  assert.throws(() => parseArgs(['--root', '/x', '--slot', '-1']), /--slot expects a whole number, got "-1"/);
  assert.throws(() => parseArgs(['--root', '/x', '--pairs', '0']), /--pairs expects at least 1/);
  assert.throws(() => parseArgs(['--root', '/x', '--ram', 'x']), /--ram expects a number/);
  assert.equal(parseArgs(['--root', '/x', '--slot', '0', '--seconds', '1.5']).seconds, 1.5);
});

test('--pairs needs both queries, and the queries need --pairs', () => {
  assert.throws(() => parseArgs(['--root', '/x', '--pairs', '3', '--query-a', 'a=1']), /--pairs needs both --query-a and --query-b/);
  assert.throws(() => parseArgs(['--root', '/x', '--query-a', 'a=1', '--query-b', 'b=1']), /--query-a\/--query-b need --pairs/);
  assert.throws(() => parseArgs(['--root', '/x', '--query-a', 'a=1']), /--query-a\/--query-b need --pairs/);
  assert.throws(() => parseArgs(['--root', '/x', '--query-b', 'b=1']), /--query-a\/--query-b need --pairs/);
  assert.throws(() => parseArgs(['--root', '/x', '--pairs', '2', '--query-a', 'a=1', '--query-b', 'b=1', '--visits', '2']), /--visits cannot be combined with --pairs/);
  const o = parseArgs(['--root', '/x', '--pairs', '3', '--query-a', 'a=1', '--query-b', 'b=1']);
  assert.equal(o.pairs, 3);
  assert.equal(o.queryA, 'a=1');
  assert.equal(o.queryB, 'b=1');
});

test('--help wins over everything and needs no --root', () => {
  assert.deepEqual(parseArgs(['--help']), {
    root: '', label: 'ride', query: '', seconds: 30, visits: 1, slot: 0, finishedGround: null, inject: '',
    state: false, smaps: false, heap: false, ramMb: null, pairs: null, queryA: null, queryB: null, keep: false, help: true,
  });
  assert.equal(parseArgs(['--root', '/x', '--help']).help, true);
  assert.match(HELP, /--pairs/);
  assert.match(HELP, /--ram <mb>/);
});

test('the smallest allowed numbers are accepted', () => {
  const o = parseArgs(['--root', '/x', '--seconds', '1', '--visits', '1', '--slot', '0', '--ram', '1']);
  assert.deepEqual([o.seconds, o.visits, o.slot, o.ramMb], [1, 1, 0, 1]);
  assert.equal(parseArgs(['--root', '/x', '--pairs', '1', '--query-a', 'a=1', '--query-b', 'b=1']).pairs, 1);
});

test('RssAnon of a status text, in MB; other lines ignored, absent line null', () => {
  const status = 'Name:\tWebKitWebProcess\nRssAnon:\t  2048 kB\nRssFile:\t  999 kB\nRssAnonShmem:\t  7 kB\n';
  assert.equal(rssAnonMb(status), 2);
  assert.equal(rssAnonMb('RssAnon:   12345 kB\n'), 12345 / 1024);
  assert.equal(rssAnonMb('Name:\tX\n'), null);
});

const GC_LOG = `@0.5 [GC<0xaaaa>: START Marking 20480kb
@1.5 [GC<0xaaaa>: START Marking 30720kb
@2.5 [GC<0xaaaa>: START Marking 20480kb
@3.5 [GC<0xaaaa>: START Marking 40960kb
@4.5 [GC<0xaaaa>: START Marking 51200kb
@2.0 [GC<0xdeadbeefcafe>: START Marking 10240kb
@6.5 [GC<0xdeadbeefcafe>: START Marking 20480kb
noise between the lines
`;

test('the GC lines: grouped per heap, kB floor-divided to MB, order kept', () => {
  const H = parseGcLog(GC_LOG);
  assert.deepEqual([...H.keys()], ['0xaaaa', '0xdeadbeefcafe']);
  assert.deepEqual(H.get('0xaaaa'), [{ t: 0.5, mb: 20 }, { t: 1.5, mb: 30 }, { t: 2.5, mb: 20 }, { t: 3.5, mb: 40 }, { t: 4.5, mb: 50 }]);
  assert.deepEqual(H.get('0xdeadbeefcafe'), [{ t: 2, mb: 10 }, { t: 6.5, mb: 20 }]);
  assert.equal(parseGcLog('@1.0 [GC<0x3>: START Marking 12345kb\n').get('0x3')![0].mb, 12);
  assert.equal(parseGcLog('no gc here').size, 0);
});

test("tl.py's heap table, byte for byte (checked against python3 tl.py on the same log)", () => {
  assert.equal(heapTable(GC_LOG), [
    "first sizes {'0xaaaa': [20, 30, 20, 40], 'beefcafe': [10, 20]}",
    't       0xaaaa  beefcafe',
    '0            0         0',
    '3           30        10',
    '6           50         0',
  ].join('\n'));
  assert.equal(heapTable('nothing'), 'no GC lines in the log');
});

test('the heap table keeps the bucket edges: (s-3, s] per 3 s, and runs to the last GC (checked against python3 tl.py)', () => {
  const log = '@0.0 [GC<0x1>: START Marking 61440kb\n@3.0 [GC<0x1>: START Marking 30720kb\n@20.5 [GC<0x2>: START Marking 10240kb\n';
  assert.equal(heapTable(log), [
    "first sizes {'0x1': [60, 30], '0x2': [10]}",
    't          0x1       0x2',
    '0           60         0',
    '3           30         0',
    '6            0         0',
    '9            0         0',
    '12           0         0',
    '15           0         0',
    '18           0         0',
    '21           0        10',
  ].join('\n'));
});

test('median: middle, mean of the two middle ones, null when empty', () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([1, 2, 3, 4]), 2.5);
  assert.equal(median([5]), 5);
  assert.equal(median([]), null);
});

test('the pairs run A B, then B A, then A B, ...', () => {
  assert.deepEqual(pairOrder(1), ['A', 'B']);
  assert.deepEqual(pairOrder(2), ['A', 'B', 'B', 'A']);
  assert.deepEqual(pairOrder(3), ['A', 'B', 'B', 'A', 'A', 'B']);
  assert.equal(pairOrder(4).filter(x => x === 'A').length, 4);
});

test('procRoot: /proc unless WEBKIT_MEMORY_PROC says otherwise', () => {
  assert.equal(procRoot({}), '/proc');
  assert.equal(procRoot({ WEBKIT_MEMORY_PROC: '/made/up' }), '/made/up');
});

test('safeFileName: runs of characters outside [A-Za-z0-9._-] become one _', () => {
  assert.equal(safeFileName('a/b: c'), 'a_b_c');
  assert.equal(safeFileName('run 1 A'), 'run_1_A');
  assert.equal(safeFileName('plain-1.2_3'), 'plain-1.2_3');
});

test('the injected script really behaves like a phone (run in node:vm with stand-ins, not by reading its text)', () => {
  const GL_STUBS = ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'drawBuffers', 'bufferData', 'bufferSubData', 'texImage2D', 'texImage3D', 'texSubImage2D', 'texSubImage3D', 'compressedTexImage2D', 'compressedTexImage3D', 'compressedTexSubImage2D', 'compressedTexSubImage3D', 'texStorage2D', 'texStorage3D', 'generateMipmap', 'renderbufferStorage', 'renderbufferStorageMultisample', 'blitFramebuffer', 'copyTexSubImage2D', 'copyTexSubImage3D'];
  const calls: string[] = [];
  class WebGL2RenderingContext {}
  const proto = WebGL2RenderingContext.prototype as unknown as Record<string, unknown>;
  for (const k of GL_STUBS) proto[k] = function () { calls.push(k); };
  const handlers: Record<string, ((e: unknown) => void)[]> = {};
  // window is the context global itself, so `window.__errs = []` also defines the bare __errs the listeners use
  const sandbox: Record<string, unknown> = {
    navigator, WebGL2RenderingContext,
    matchMedia: (q: string) => ({ matches: false, media: q }),
    addEventListener: (t: string, fn: (e: unknown) => void) => { (handlers[t] ??= []).push(fn); },
  };
  sandbox.window = sandbox;
  const window = sandbox;
  vm.createContext(sandbox);
  // the stand-ins work before the injection
  (proto.drawArrays as () => void)();
  assert.deepEqual(calls, ['drawArrays']);
  calls.length = 0;
  vm.runInContext(injectScript('window.__extra = 42').replace(/^<script>/, '').replace(/<\/script>$/, ''), sandbox);
  // phone answers: coarse pointer and hover:none say yes, anything else passes through
  const mm = window.matchMedia as (q: string) => { matches: boolean };
  assert.equal(mm('(pointer: coarse)').matches, true);
  assert.equal(mm('(hover: none)').matches, true);
  assert.equal(mm('(min-width: 100px)').matches, false);
  assert.equal((navigator as { maxTouchPoints: number }).maxTouchPoints, 5);
  assert.match((navigator as { userAgent: string }).userAgent, /iPhone; CPU iPhone OS 18_7/);
  // the WebGL2 calls are stubbed on the prototype (not on window) and do nothing
  for (const k of GL_STUBS) {
    assert.equal(typeof proto[k], 'function', k);
    (proto[k] as () => void).call(proto);
    assert.equal((window as Record<string, unknown>)[k], undefined, k);
  }
  assert.deepEqual(calls, []);
  // the error lists collect window errors and unhandled rejections (Array.from: __errs is a vm-realm array)
  assert.deepEqual(Array.from(window.__errs as unknown[]), []);
  handlers.error[0]({ message: 'boom' });
  handlers.unhandledrejection[0]({ reason: 42 });
  assert.deepEqual(Array.from(window.__errs as unknown[]), ['boom', '42']);
  // the extra text ran inside the same script
  assert.equal(window.__extra, 42);
});
