/**
 * Worker threads for world:compile. Each unit module (bakeUnit.ts, tileUnit.ts) is bundled with esbuild and the bundle is
 * what the workers run, so the bundle's text is exactly the code a result depends on (units.ts keys).
 * The bake bundle never loads the decorator chain: a mesher that read one of the chain's tables (shop templates, bays)
 * instead of the building it is given would bake without it, and a full compile would show the difference.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { build } from 'esbuild';

export type UnitBundle = { file: string; code: string; hash: string };

/** Bundle a unit module. File-relative reads keep working (`import.meta.url` stays each source file's own), without the
 *  checkout's path in the text: the same source gives the same hash in every checkout. */
export async function bundleUnit(root: string, entry: string): Promise<UnitBundle> {
  const result = await build({
    entryPoints: [path.join(root, entry)], bundle: true, write: false, platform: 'node', format: 'esm', target: 'node22', absWorkingDir: root,
    minifyWhitespace: true, minifySyntax: true, legalComments: 'none', logLevel: 'error',
    banner: { js: "import{createRequire as __cr}from'node:module';import{pathToFileURL as __pu}from'node:url';import{workerData as __wd}from'node:worker_threads';const require=__cr(__wd.root+'/package.json');" },
    plugins: [{ name: 'own-url', setup(b) {
      b.onLoad({ filter: /\.[cm]?tsx?$/ }, args => {
        const text = fs.readFileSync(args.path, 'utf8');
        if (!text.includes('import.meta.')) return undefined;
        const rel = JSON.stringify(path.relative(root, args.path).split(path.sep).join('/'));
        return { loader: 'ts', contents: text.replaceAll('import.meta.url', `__pu(__wd.root+'/'+${rel}).href`).replaceAll('import.meta.dirname', `(__wd.root+'/'+${JSON.stringify(path.posix.dirname(JSON.parse(rel)))})`) };
      });
    } }],
  });
  const code = result.outputFiles[0].text;
  // Beside the other caches, named by content: two compiles of one checkout never overwrite each other's code.
  const hash = crypto.createHash('sha256').update(code).digest('hex'), dir = path.join(root, '.cache/world-units'), file = path.join(dir, `${path.basename(entry, '.ts')}-${hash.slice(0, 16)}.mjs`);
  fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(file)) { const tmp = `${file}.${process.pid}.tmp`; fs.writeFileSync(tmp, code); fs.renameSync(tmp, file); }
  return { file, code, hash };
}

/** Workers to start: WORLD_JOBS, else one a core, fewer when the memory now free does not hold them (`gbEach` a worker). */
export function jobCount(gbEach: number, reserveGb = 2): number {
  const asked = Number(process.env.WORLD_JOBS);
  if (asked >= 1) return Math.floor(asked);
  let free = os.freemem();
  // Linux counts the page cache as used; MemAvailable does not.
  try { free = Number(/MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8'))![1]) * 1024; } catch { free = Math.max(free, os.totalmem() / 2); }
  return Math.max(1, Math.min(os.availableParallelism(), Math.floor((free / 2 ** 30 - reserveGb) / gbEach)));
}

type Job = { task: unknown; transfer: ArrayBuffer[]; done: (r: any) => void; fail: (e: Error) => void };
export class Pool {
  private readonly workers: Worker[] = [];
  private readonly idle: Worker[] = [];
  private readonly running = new Map<Worker, Job>();
  private readonly queue: Job[] = [];
  private broken: Error | null = null;
  constructor(bundle: UnitBundle, readonly size: number, data: Record<string, unknown>, heapMb: number) {
    for (let n = 0; n < size; n++) {
      const w = new Worker(bundle.file, { workerData: data, execArgv: [], resourceLimits: { maxOldGenerationSizeMb: heapMb, maxYoungGenerationSizeMb: 128 } });
      w.on('message', (m: { ok: true; result: unknown } | { ok: false; error: string }) => {
        const job = this.running.get(w)!;
        this.running.delete(w); this.idle.push(w);
        if (m.ok) job.done(m.result); else job.fail(Error(m.error));
        this.next();
      });
      // A worker that dies (out of memory) takes its task with it: every waiting task fails and the compile stops.
      w.on('error', e => this.fail(e instanceof Error ? e : Error(String(e))));
      this.workers.push(w); this.idle.push(w);
    }
  }
  /** `first`: before the tasks already waiting. */
  run<T>(task: unknown, transfer: ArrayBuffer[] = [], first = false): Promise<T> {
    return new Promise<T>((done, fail) => {
      if (this.broken) return fail(this.broken);
      const job: Job = { task, transfer, done, fail };
      if (first) this.queue.unshift(job); else this.queue.push(job);
      this.next();
    });
  }
  private next(): void {
    while (this.idle.length && this.queue.length) { const w = this.idle.pop()!, job = this.queue.shift()!; this.running.set(w, job); w.postMessage(job.task, job.transfer); }
  }
  private fail(e: Error): void {
    this.broken = e;
    for (const job of [...this.running.values(), ...this.queue.splice(0)]) job.fail(e);
    this.running.clear();
  }
  async close(): Promise<void> { await Promise.all(this.workers.map(w => w.terminate())); }
}
