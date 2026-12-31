/**
 * Parallel production build (`npm run build`).
 *
 * Stage 1 runs the 55 independent pre-Vite bundle, CSS and Firebase-config steps with bounded concurrency
 * (`Math.min(os.availableParallelism(), 8)`), starting multi-bundle steps first so every asset under `public/` and
 * `src/theme/enamel-tokens.css` is ready before Vite copies `public/` into `dist/`.
 *
 * Stage 2 runs `vite build` (+ `esbuild server.ts ... --outfile=dist/server.cjs` immediately after `vite build` so
 * Vite's `emptyOutDir` on `dist/` never wipes `dist/server.cjs`) concurrently with `npm run build:quiz` (`dist-quiz/`).
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const env = {
  ...process.env,
  PATH: `${path.join(ROOT, 'node_modules', '.bin')}${path.delimiter}${process.env.PATH ?? ''}`,
};

export const PRE_VITE_SCRIPTS = [
  'build:point-cloud-facades',
  'build:facade-opening-layout',
  'build:facade-registration-browser',
  'publish:enamel-css',
  'build:canal-orientation-pois',
  'build:canal-car',
  'build:canal-preferences',
  'build:canal-transit',
  'build:canal-overlay',
  'build:canal-whats-new-toast',
  'build:canal-whats-new-landed',
  'build:canal-whats-new-lightbox',
  'build:canal-landing',
  'build:canal-stamp-art',
  'build:canal-three',
  'build:canal-engine',
  'build:canal-collection',
  'build:canal-tours',
  'build:canal-streets',
  'build:canal-landmark-outlines',
  'build:canal-signature-landmarks',
  'build:ordinary-buildings-gallery',
  'build:canal-vehicles',
  'build:canal-three-buildings',
  'build:building-gallery',
  'build:kit-viewer',
  'build:landmark-gallery',
  'build:street-surveys',
  'build:house-playground',
  'build:facade-compare',
  'build:canal-road-graph',
  'build:canal-ferry',
  'build:canal-road-projection',
  'build:canal-road-surface',
  'build:canal-ui',
  'build:canal-i18n',
  'build:canal-building-tiles',
  'build:canal-cards',
  'build:canal-answer-path',
  'build:canal-neighborhoods',
  'build:canal-bridges',
  'build:canal-buildings',
  'build:canal-route-selection',
  'build:canal-boat-corridor',
  'build:canal-city-overview',
  'build:canal-game-landmarks',
  'build:canal-game-recall',
  'build:canal-game-presentation',
  'build:canal-recall-store',
  'build:canal-route-history',
  'build:canal-feedback',
  'build:canal-explorer',
  'build:monitoring',
  'build:phone-test',
  'build:canal-analytics',
  'canal:firebase-config',
];

const SERVER_BUNDLE_CMD = 'esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs';

const active = new Set();
let aborted = false;

function abortAll() {
  aborted = true;
  for (const child of active) {
    try { child.kill('SIGTERM'); } catch { /* already gone */ }
  }
}

function runCommand(label, command) {
  return new Promise((resolve, reject) => {
    if (aborted) { reject(new Error(`cancelled: ${label}`)); return; }
    const plain = !/[;&|<>()`$!]/.test(command);
    const child = spawn(plain ? `exec ${command}` : command, {
      cwd: ROOT,
      shell: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env,
    });
    active.add(child);
    const chunks = [];
    child.stdout.on('data', chunk => chunks.push(chunk));
    child.stderr.on('data', chunk => chunks.push(chunk));
    child.on('close', code => {
      active.delete(child);
      const output = Buffer.concat(chunks).toString('utf8');
      if (code === 0) {
        resolve(output);
      } else {
        const err = new Error(`${label} failed (exit ${code}):\n${output.trim()}`);
        abortAll();
        reject(err);
      }
    });
  });
}

// Start multi-output / heavier pre-Vite steps first so none trails alone at the end of Stage 1.
const HEAVY_FIRST = new Set([
  'build:canal-vehicles',
  'build:canal-three-buildings',
  'build:canal-signature-landmarks',
  'build:canal-three',
  'build:canal-engine',
  'build:canal-road-graph',
  'build:phone-test',
  'build:canal-feedback',
]);

async function main() {
  const t0 = performance.now();
  for (const name of [...PRE_VITE_SCRIPTS, 'build:quiz']) {
    if (!pkg.scripts[name]) throw new Error(`package.json has no script "${name}"`);
  }

  const ordered = [
    ...PRE_VITE_SCRIPTS.filter(name => HEAVY_FIRST.has(name)),
    ...PRE_VITE_SCRIPTS.filter(name => !HEAVY_FIRST.has(name)),
  ];
  const concurrency = Math.min(os.availableParallelism(), 8, ordered.length);
  let cursor = 0;

  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (!aborted && cursor < ordered.length) {
      const name = ordered[cursor++];
      await runCommand(name, pkg.scripts[name]);
    }
  }));
  const t1 = performance.now();
  console.log(`pre-Vite builds: ${PRE_VITE_SCRIPTS.length} scripts finished in ${((t1 - t0) / 1000).toFixed(1)}s (${concurrency} workers)`);

  // Stage 2: Vite app build (`dist/`) + server bundle (`dist/server.cjs`, right after Vite empties and populates `dist/`)
  // concurrently with the Map Quest `/quiz/` build (`dist-quiz/`).
  const [, quizOut] = await Promise.all([
    (async () => {
      const viteOut = await runCommand('vite build', 'vite build');
      if (viteOut.trim()) process.stdout.write(`${viteOut.trim()}\n`);
      const serverOut = await runCommand('esbuild server.ts', SERVER_BUNDLE_CMD);
      if (serverOut.trim()) process.stdout.write(`${serverOut.trim()}\n`);
    })(),
    runCommand('build:quiz', pkg.scripts['build:quiz']),
  ]);
  if (quizOut.trim()) process.stdout.write(`${quizOut.trim()}\n`);
  console.log(`build complete in ${((performance.now() - t0) / 1000).toFixed(1)}s`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
