// The input tracer (scripts/gate/trace.mjs) on real processes: what a unit loads, reads, lists, probes, writes and
// starts must all reach the runner, from child processes and worker threads too, even one that is terminated.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { classify, readTrace, type Place } from './results.ts';

const TRACER = fileURLToPath(new URL('./trace.mjs', import.meta.url));
// Not under the system's scratch directory in the tracer's eyes: the fixture checkout must count as a checkout.
const base = realpathSync(mkdtempSync(join(tmpdir(), 'gate-trace-')));
after(() => rmSync(base, { recursive: true, force: true }));

function fixture(name: string, files: Record<string, string>) {
  const root = join(base, name), out = join(base, `${name}-trace`);
  mkdirSync(root, { recursive: true });
  for (const [file, body] of Object.entries(files)) { mkdirSync(join(root, file, '..'), { recursive: true }); writeFileSync(join(root, file), body); }
  const run = (entry: string) => {
    const done = spawnSync(process.execPath, [entry], { cwd: root, encoding: 'utf8', env: { ...process.env, GATE_TRACE_OUT: out, NODE_OPTIONS: `--import=${TRACER}` } });
    assert.equal(done.status, 0, done.stderr);
    return readTrace(out);
  };
  // The fixture is its own checkout; nothing is scratch, so its files are inputs.
  const where: Place = { root, packages: [join(root, 'node_modules')], scratch: [], home: '/nowhere' };
  return { root, run, where, at: (file: string) => join(root, file) };
}

test('one process: ES and CommonJS modules, reads through every fs door, probes, listings, its own output', () => {
  const unit = fixture('one', {
    'main.mjs': `
      import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, createReadStream } from 'node:fs';
      import { readFile } from 'node:fs/promises';
      import fs from 'node:fs';
      import { createRequire } from 'node:module';
      import './dep.mjs';
      createRequire(import.meta.url)('./old.cjs');
      readFileSync('data/a.txt'); await readFile('data/b.txt'); fs.readFileSync(new URL('./data/c.txt', import.meta.url));
      await new Promise(done => createReadStream('data/d.txt').on('close', done).resume());
      existsSync('data/missing.txt'); statSync('data');
      readdirSync('data');
      writeFileSync('out.json', '{}'); readFileSync('out.json');
    `,
    'dep.mjs': 'export const dep = 1;\n',
    'old.cjs': 'module.exports = 1;\n',
    'data/a.txt': 'a', 'data/b.txt': 'b', 'data/c.txt': 'c', 'data/d.txt': 'd',
  });
  const trace = unit.run('main.mjs');
  for (const file of ['main.mjs', 'dep.mjs', 'old.cjs']) assert.ok(trace.modules.has(unit.at(file)), `module ${file}`);
  for (const file of ['data/a.txt', 'data/b.txt', 'data/c.txt', 'data/d.txt', 'data/missing.txt', 'data']) assert.ok(trace.reads.has(unit.at(file)), `read ${file}`);
  assert.equal(trace.lists.get(unit.at('data')), false);
  assert.ok(trace.writes.get(unit.at('out.json'))! <= trace.reads.get(unit.at('out.json'))!, 'written before it was read');
  const reading = classify(trace, unit.where);
  assert.equal(reading.reason, undefined);
  assert.deepEqual(reading.inputs, ['data', 'data/a.txt', 'data/b.txt', 'data/c.txt', 'data/d.txt', 'data/missing.txt', 'dep.mjs', 'main.mjs', 'old.cjs']);
  assert.deepEqual(reading.lists, [['data', false]]);
  assert.deepEqual(reading.outputs, ['out.json']);
});

test('a child Node process and a worker thread are traced with their parent; a terminated worker has still reported', () => {
  const unit = fixture('tree', {
    'main.mjs': `
      import { spawnSync } from 'node:child_process';
      import { Worker } from 'node:worker_threads';
      const child = spawnSync(process.execPath, ['child.mjs']);
      if (child.status !== 0) throw new Error(String(child.stderr));
      await new Promise(done => new Worker('./worker.mjs').on('exit', done));
      const stuck = new Worker('./stuck.mjs');
      await new Promise(done => stuck.on('message', done));
      await stuck.terminate();
    `,
    'child.mjs': `import { readFileSync } from 'node:fs'; readFileSync('child-in.txt');`,
    'worker.mjs': `import { readFileSync } from 'node:fs'; readFileSync('worker-in.txt');`,
    'stuck.mjs': `import { readFileSync } from 'node:fs'; import { parentPort } from 'node:worker_threads'; readFileSync('stuck-in.txt'); parentPort.postMessage('read'); setInterval(() => {}, 1000);`,
    'child-in.txt': '1', 'worker-in.txt': '2', 'stuck-in.txt': '3',
  });
  const trace = unit.run('main.mjs');
  assert.ok(trace.processes >= 4, `${trace.processes} processes and threads reported`);
  for (const file of ['child-in.txt', 'worker-in.txt', 'stuck-in.txt']) assert.ok(trace.reads.has(unit.at(file)), `read ${file}`);
  for (const file of ['child.mjs', 'worker.mjs', 'stuck.mjs']) assert.ok(trace.modules.has(unit.at(file)), `module ${file}`);
  const reading = classify(trace, unit.where);
  assert.equal(reading.reason, undefined, 'a Node child with the inherited environment can be followed');
  assert.deepEqual(reading.inputs, ['child-in.txt', 'child.mjs', 'main.mjs', 'stuck-in.txt', 'stuck.mjs', 'worker-in.txt', 'worker.mjs']);
});

test('what cannot be followed is said: another program, a child with its own environment, the network, a rewrite', () => {
  const reason = (name: string, body: string) => {
    const unit = fixture(name, { 'main.mjs': body, 'in.txt': 'x', 'child.mjs': '' });
    return classify(unit.run('main.mjs'), unit.where).reason;
  };
  assert.equal(reason('git', `import { execFileSync } from 'node:child_process'; execFileSync('git', ['--version']);`), 'starts git');
  assert.match(reason('shell', `import { execSync } from 'node:child_process'; execSync('true');`) ?? '', /^starts a shell: true/);
  assert.equal(reason('env', `import { spawnSync } from 'node:child_process'; spawnSync(process.execPath, ['child.mjs'], { env: { PATH: process.env.PATH } });`), 'starts node with an environment of its own');
  assert.match(reason('net', `import net from 'node:net'; await new Promise(done => net.connect({ host: '127.0.0.1', port: 9 }).on('error', done).on('connect', done));`) ?? '', /^network: 127\.0\.0\.1:9/);
  assert.equal(reason('rewrite', `import { readFileSync, writeFileSync } from 'node:fs'; writeFileSync('in.txt', readFileSync('in.txt', 'utf8') + 'y');`), 'rewrites a file it read: in.txt');
});

test('sharp: the files it reads and writes in native code are recorded; another addon, or an SVG file, is refused', () => {
  const sharpAt = JSON.stringify(fileURLToPath(new URL('../../node_modules/sharp', import.meta.url)));
  const lead = `import { createRequire } from 'node:module'; const sharp = createRequire(import.meta.url)(${sharpAt});`;
  const pixels = `{ create: { width: 4, height: 4, channels: 3, background: '#804020' } }`;
  const unit = fixture('sharp', {
    'make.mjs': `${lead} await sharp(${pixels}).png().toFile('in.png'); await sharp(${pixels}).png().toFile('over.png');`,
    'main.mjs': `${lead}
      const meta = await sharp('in.png').metadata();
      await sharp('in.png').composite([{ input: 'over.png' }]).toFile('out.png');
      await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4"/></svg>')).png().toBuffer();
      await sharp('in.png').stats();
      if (meta.width !== 4) throw new Error('not read');`,
    'svg.mjs': `${lead} await sharp('drawing.svg').png().toBuffer();`,
    'drawing.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4"/></svg>',
  });
  // The inputs are made by an untraced run, as committed fixtures would be.
  assert.equal(spawnSync(process.execPath, ['make.mjs'], { cwd: unit.root, env: { ...process.env, GATE_TRACE_OUT: '', NODE_OPTIONS: '' } }).status, 0);
  const trace = unit.run('main.mjs');
  assert.deepEqual([...trace.flags], [], 'the addon is followed, not refused');
  for (const file of ['in.png', 'over.png']) assert.ok(trace.reads.has(unit.at(file)), `read ${file}`);
  assert.ok(trace.writes.has(unit.at('out.png')));
  const reading = classify(trace, unit.where);
  assert.equal(reading.reason, undefined);
  assert.deepEqual(reading.inputs.filter(input => input.endsWith('.png')), ['in.png', 'over.png']);
  assert.deepEqual(reading.outputs, ['out.png']);

  const svg = fixture('sharp-svg', { 'svg.mjs': `${lead} await sharp('drawing.svg').png().toBuffer();`, 'drawing.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4"/></svg>' });
  assert.match(classify(svg.run('svg.mjs'), svg.where).reason ?? '', /^sharp reads an SVG file/);
});

test('@napi-rs/canvas: createCanvas, fonts, Image paths and savePng are recorded; SVG files and remote URLs are refused', () => {
  const canvasAt = JSON.stringify(fileURLToPath(new URL('../../node_modules/@napi-rs/canvas', import.meta.url)));
  const lead = `import { createRequire } from 'node:module'; const { createCanvas, GlobalFonts, Image, loadImage } = createRequire(import.meta.url)(${canvasAt});`;
  const unit = fixture('skia-canvas', {
    'make.mjs': `${lead}
      const c = createCanvas(4, 4);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#336699';
      ctx.fillRect(0, 0, 4, 4);
      c.savePng('in.png');
      c.savePng('direct.png');`,
    'main.mjs': `${lead}
      GlobalFonts.registerFromPath('fonts/custom.ttf', 'Custom');
      GlobalFonts.loadFontsFromDir('fonts');
      const loaded = await loadImage('in.png');
      const direct = new Image();
      direct.src = 'direct.png';
      await direct.decode();
      const inlineSvg = new Image();
      inlineSvg.src = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4" fill="#123456"/></svg>');
      const c = createCanvas(8, 8);
      const ctx = c.getContext('2d');
      ctx.drawImage(loaded, 0, 0);
      ctx.drawImage(direct, 4, 0);
      ctx.drawImage(inlineSvg, 0, 4);
      c.savePng('out.png');`,
    'fonts/custom.ttf': 'not-a-real-font',
  });
  assert.equal(spawnSync(process.execPath, ['make.mjs'], { cwd: unit.root, env: { ...process.env, GATE_TRACE_OUT: '', NODE_OPTIONS: '' } }).status, 0);
  const trace = unit.run('main.mjs');
  assert.deepEqual([...trace.flags], [], 'skia.*.node is followed, not refused');
  for (const file of ['fonts/custom.ttf', 'fonts', 'in.png', 'direct.png']) assert.ok(trace.reads.has(unit.at(file)), `read ${file}`);
  assert.equal(trace.lists.get(unit.at('fonts')), true);
  assert.ok(trace.writes.has(unit.at('out.png')));
  // Real place() sets home: homedir() so @napi-rs/canvas's startup ~/Library/Fonts or ~/.fonts scan is ignored.
  const reading = classify(trace, { ...unit.where, home: homedir() });
  assert.equal(reading.reason, undefined);
  for (const input of ['direct.png', 'fonts', 'fonts/custom.ttf', 'in.png']) assert.ok(reading.inputs.includes(input), `input ${input}`);
  assert.deepEqual(reading.outputs, ['out.png']);

  const svgFile = fixture('skia-svg-file', {
    'main.mjs': `${lead} const img = new Image(); img.src = 'drawing.svg';`,
    'drawing.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4"/></svg>',
  });
  assert.match(classify(svgFile.run('main.mjs'), { ...svgFile.where, home: homedir() }).reason ?? '', /^canvas Image reads an SVG file/);

  const extSvg = fixture('skia-svg-href', {
    'main.mjs': `${lead} const img = new Image(); try { img.src = '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><image href="other.png" width="4" height="4"/></svg>'; } catch {}`,
  });
  assert.equal(classify(extSvg.run('main.mjs'), { ...extSvg.where, home: homedir() }).reason, 'canvas Image renders an SVG that refers to other files');

  const remote = fixture('skia-remote', {
    'main.mjs': `${lead} const img = new Image(); img.onerror = () => {}; try { img.src = 'https://example.invalid/a.png'; } catch {}`,
  });
  assert.match(classify(remote.run('main.mjs'), { ...remote.where, home: homedir() }).reason ?? '', /^network: https:\/\/example\.invalid\/a\.png/);

  const lottie = fixture('skia-lottie', {
    'main.mjs': `import { createRequire } from 'node:module'; const { LottieAnimation } = createRequire(import.meta.url)(${canvasAt}); try { LottieAnimation.loadFromFile('anim.json'); } catch {}`,
    'anim.json': '{}',
  });
  const lottieTrace = lottie.run('main.mjs');
  assert.ok(lottieTrace.reads.has(lottie.at('anim.json')));
  assert.match(classify(lottieTrace, { ...lottie.where, home: homedir() }).reason ?? '', /^canvas LottieAnimation\.loadFromFile/);
});

test('without GATE_TRACE_OUT the tracer does nothing', () => {
  const root = join(base, 'off');
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, 'main.mjs'), `import fs from 'node:fs'; console.log(fs.readFileSync.name, fs.readFileSync.length);`);
  const plain = spawnSync(process.execPath, ['main.mjs'], { cwd: root, encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '', GATE_TRACE_OUT: '' } });
  const loaded = spawnSync(process.execPath, ['main.mjs'], { cwd: root, encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: `--import=${TRACER}`, GATE_TRACE_OUT: '' } });
  assert.equal(loaded.status, 0, loaded.stderr);
  assert.equal(loaded.stdout, plain.stdout);
});
