/**
 * The identity of a tree as the type-check sees it (`npm run lint`, scripts/gate/lint.ts).
 *
 * `tsc` reads `tsconfig.json`, every file under `src` (the config's `include`), the files those import from
 * outside `src` (95 of them on 2026-12-11: builders under scripts/, JSON under data/ and public/) and the packages in
 * node_modules. Two trees that agree on all of that get the same verdict, so a tree checked green once need not be
 * checked again: not by the pre-commit hook, the pre-push hook, the gate, or another worktree.
 *
 * A file's state is git's blob id of its bytes. A clean tracked file takes it from the index (no read); a modified,
 * staged or untracked one is hashed the same way, so one content has one state whether it is dirty, staged or
 * committed, and the key a lane had before `git add` is the key the hook sees after it.
 *
 * Erasable TypeScript only: this runs under Node's built-in type stripping, without tsx.
 */
import { createHash } from 'node:crypto';

/** Bump when the tsc flags or the key's shape change: every stored green is then forgotten. */
export const LINT_KEY_VERSION = 1;

/** A path that does not exist (a deleted file, or an import target that is gone). */
export const ABSENT = 'absent';

/** `git ls-files -s -z -- <paths>`: path → blob id. An unmerged path (stages 1–3) joins its stages. */
export function parseIndex(output: string): Map<string, string> {
  const states = new Map<string, string>();
  for (const entry of output.split('\0')) {
    if (!entry) continue;
    const tab = entry.indexOf('\t');
    const [, blob, stage] = entry.slice(0, tab).split(' ');
    const path = entry.slice(tab + 1);
    const before = states.get(path);
    states.set(path, stage === '0' ? blob : `${before ? `${before}+` : ''}${stage}:${blob}`);
  }
  return states;
}

/**
 * `git status --porcelain=v1 -z --no-renames --untracked-files=all -- <paths>`: the paths whose working file may
 * differ from the index entry (modified, staged, deleted, untracked). The caller re-reads each from disk.
 */
export function parseStatus(output: string): string[] {
  const paths: string[] = [];
  for (const entry of output.split('\0')) if (entry.length > 3) paths.push(entry.slice(3));
  return paths;
}

/** Git's blob id of these bytes (`git hash-object`), so it equals the index entry of the same content. */
export function blobId(bytes: Uint8Array): string {
  return createHash('sha1').update(`blob ${bytes.byteLength}\0`).update(bytes).digest('hex');
}

export interface KeyParts {
  /** The installed TypeScript's version. */
  typescript: string;
  /** Hash of the installed package tree (node_modules/.package-lock.json). */
  packages: string;
  /** State of every file under `src` and of tsconfig.json. */
  files: ReadonlyMap<string, string>;
}

/** One hex key for the tree. Order of `files` does not matter. */
export function treeKey(parts: KeyParts): string {
  const hash = createHash('sha256');
  hash.update(`lint ${LINT_KEY_VERSION}\0${parts.typescript}\0${parts.packages}\0`);
  for (const path of [...parts.files.keys()].sort()) hash.update(`${path}\0${parts.files.get(path)}\0`);
  return hash.digest('hex').slice(0, 32);
}

/** A green run: when, how long, and the state of every file the program read from outside `src`. */
export interface Green {
  at: string;
  seconds: number;
  externals: Record<string, string>;
}

/** Whether a stored green still holds: every file it read from outside `src` is as it was. */
export function holds(green: Green, stateOf: (path: string) => string): boolean {
  for (const [path, state] of Object.entries(green.externals)) if (stateOf(path) !== state) return false;
  return true;
}

/**
 * `tsc --listFiles` prints the program's files, absolute, one per line, among the diagnostics. Split them: the
 * files inside `root` that are neither under `src/` nor in node_modules (the externals), and everything else to
 * show. A diagnostic never starts with `/`: plain ones start with a relative path, pretty ones with a colour code.
 */
export function splitListing(lines: readonly string[], root: string): { externals: string[]; shown: string[] } {
  const prefix = root.endsWith('/') ? root : `${root}/`;
  const externals: string[] = [], shown: string[] = [];
  for (const line of lines) {
    if (!line.startsWith('/')) { shown.push(line); continue; }
    if (!line.startsWith(prefix)) continue;
    const path = line.slice(prefix.length);
    if (path.startsWith('src/') || path.startsWith('node_modules/') || path === 'tsconfig.json') continue;
    externals.push(path);
  }
  return { externals, shown };
}
