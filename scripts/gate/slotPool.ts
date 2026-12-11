/**
 * Machine-wide slots for heavy work: the gate's units and real type-checks, from every worktree, share one pool.
 *
 * Why (2026-12-11): each gate took 75 % of the cores for itself and each lint started its own tsc. Two gates and the
 * commits of 17 lanes ran at once: load average 73 on 14 cores, 10 GB of swap, and a type-check that needs 106 s of
 * CPU took 518 s. One pool sized to the machine keeps the total at what it can run.
 *
 * A slot is a directory `slot-<i>` under `.cache/gate/slots` (`.cache` is linked into every worktree), taken with
 * `mkdir`, which is atomic. Its `owner` file names the holder's pid. A slot whose holder is dead, or that has been
 * held longer than MAX_HOLD_MS, is reclaimed by the next taker, under a short `reap` lock so two takers never both
 * clear it. The same mechanism as the browser queue (scripts/browser-queue/canal-pw.sh), for processes, not browsers.
 *
 * `CANAL_SLOTS` sets the size (default: cores − 2, at least 2); 0 turns the pool off. CI has no pool.
 *
 * Erasable TypeScript only: scripts/gate/lint.ts loads this under Node's built-in type stripping.
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, rmdirSync, statSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';

/** A holder alive this long is taken for a reused pid: no unit and no type-check runs for two hours. */
export const MAX_HOLD_MS = 2 * 3600_000;
/** A slot directory with no owner file this old lost its taker between `mkdir` and the write. */
const UNOWNED_MS = 5000;
const REAP_STALE_MS = 10_000;

/** The pool's size from the environment: `CANAL_SLOTS`, else cores − 2 (at least 2). 0: no pool. */
export function poolSize(env: NodeJS.ProcessEnv = process.env): number {
  if (env.CI) return 0;
  const asked = env.CANAL_SLOTS === undefined || env.CANAL_SLOTS === '' ? NaN : Number(env.CANAL_SLOTS);
  return Number.isFinite(asked) ? Math.max(0, Math.floor(asked)) : Math.max(2, availableParallelism() - 2);
}

export interface Holder { slot: number; pid: number; since: number; what: string; alive: boolean }

const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch (error) { return (error as NodeJS.ErrnoException).code === 'EPERM'; } };

export class SlotPool {
  readonly dir: string;
  readonly size: number;
  private readonly mine = new Set<string>();

  constructor(dir: string, size: number) {
    this.dir = dir;
    this.size = size;
    mkdirSync(dir, { recursive: true });
  }

  private slot(index: number) { return join(this.dir, `slot-${index}`); }

  private owner(slot: string): { pid: number; since: number; what: string } | undefined {
    try { return JSON.parse(readFileSync(join(slot, 'owner'), 'utf8')) as { pid: number; since: number; what: string }; } catch { return undefined; }
  }

  /** Whether a held slot may be cleared: its holder is dead, it never got an owner, or it is past the longest hold. */
  private abandoned(slot: string, now: number): boolean {
    const owner = this.owner(slot);
    if (owner) return !alive(owner.pid) || now - owner.since > MAX_HOLD_MS;
    try { return now - statSync(slot).mtimeMs > UNOWNED_MS; } catch { return false; }
  }

  /** Clear an abandoned slot. Under the reap lock, looking again first: the slot may have a live taker by now. */
  private reap(slot: string, now: number): boolean {
    const lock = join(this.dir, 'reap');
    try { mkdirSync(lock); } catch {
      try { if (now - statSync(lock).mtimeMs > REAP_STALE_MS) rmdirSync(lock); } catch { /* another reaper's */ }
      return false;
    }
    try {
      if (!this.abandoned(slot, now)) return false;
      rmSync(slot, { recursive: true, force: true });
      return true;
    } finally { try { rmdirSync(lock); } catch { /* cleared as stale by someone else */ } }
  }

  /** Take up to `count` free slots now; fewer (or none) when the machine is full. Returns the tokens taken. */
  take(count: number, what: string, now = Date.now()): string[] {
    const taken: string[] = [];
    // A different starting slot per process, so two takers do not walk the same order.
    const first = process.pid % this.size;
    for (let step = 0; step < this.size && taken.length < count; step++) {
      const slot = this.slot((first + step) % this.size);
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          mkdirSync(slot);
          writeFileSync(join(slot, 'owner'), JSON.stringify({ pid: process.pid, since: now, what }));
          this.mine.add(slot);
          taken.push(slot);
          break;
        } catch {
          if (attempt || !this.abandoned(slot, now) || !this.reap(slot, now)) break;
        }
      }
    }
    return taken;
  }

  release(tokens: Iterable<string>) {
    for (const slot of tokens) {
      if (!this.mine.delete(slot)) continue;
      // Only if it is still this process's: a slot past its longest hold may belong to someone else by now.
      if (this.owner(slot)?.pid === process.pid) rmSync(slot, { recursive: true, force: true });
    }
  }

  releaseAll() { this.release([...this.mine]); }

  /** Every held slot, for a status line. */
  holders(): Holder[] {
    const out: Holder[] = [];
    let names: string[] = [];
    try { names = readdirSync(this.dir).filter(name => /^slot-\d+$/.test(name)); } catch { return out; }
    for (const name of names) {
      const owner = this.owner(join(this.dir, name));
      if (owner) out.push({ slot: Number(name.slice(5)), ...owner, alive: alive(owner.pid) });
    }
    return out.sort((a, b) => a.slot - b.slot);
  }
}
