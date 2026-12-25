/**
 * The two sites a before/after pair is shot from, without a second checkout: this checkout's public/ as it is, and the
 * same files with the ones that differ from a git revision swapped for that revision's. Plain file servers on free
 * ports: no Vite, so no file watchers to run out of and no other lane's server to talk to by mistake.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
  '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.gz': 'application/gzip',
};

const git = (root: string, args: string[]): Buffer => execFileSync('git', args, { cwd: root, maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'pipe'] });

/** The commit a `--before` names; `auto` is where this branch left origin/main. */
export function resolveRef(root: string, ref: string): string {
  if (ref !== 'auto') return git(root, ['rev-parse', '--verify', `${ref}^{commit}`]).toString().trim();
  try { return git(root, ['merge-base', 'origin/main', 'HEAD']).toString().trim(); }
  catch { throw new Error('cannot find where this branch left origin/main (a shallow clone?): run `git fetch origin main`, or name a revision with --before <ref>'); }
}

/** Files that differ between `sha` and this working tree (uncommitted and untracked ones too), under `dirs`. */
export function changedFiles(root: string, sha: string, dirs: string[]): string[] {
  const list = (args: string[]): string[] => git(root, args).toString().split('\0').filter(Boolean);
  return [...new Set([...list(['diff', '--name-only', '--no-renames', '-z', sha, '--', ...dirs]), ...list(['ls-files', '--others', '--exclude-standard', '-z', '--', ...dirs])])].sort();
}

/** The files' bytes at a revision; null for one that was not there yet. One git call for all: a data change touches thousands. */
export function filesAt(root: string, sha: string, files: readonly string[]): Map<string, Buffer | null> {
  const out = new Map<string, Buffer | null>(); if (!files.length) return out;
  const all = execFileSync('git', ['cat-file', '--batch'], { cwd: root, maxBuffer: 2 ** 31 - 1, input: files.map(f => `${sha}:${f}\n`).join('') }); let at = 0;
  for (const f of files) {
    // "<oid> blob <size>", then the bytes and a line feed; "<name> missing" when it is not there.
    const end = all.indexOf(10, at), head = all.toString('utf8', at, end).match(/^[0-9a-f]+ blob (\d+)$/); at = end + 1;
    if (!head) { out.set(f, null); continue; }
    const size = Number(head[1]); out.set(f, Buffer.from(all.subarray(at, at + size))); at += size + 1;
  }
  return out;
}

export interface Site {
  url: string;
  /** Requests being answered and when the last one ended. Counted here because the browser's own request events never
   *  finish for some worker and streamed requests. Serve one site a page, so a page waits only for its own. */
  traffic(): { open: number; idleMs: number };
  close(): void;
}

/** Serve `public/` under `root`, with `swapped` (repo path -> bytes, null = 404) in place of the files on disk. */
export async function serveSite(root: string, swapped: Map<string, Buffer | null> = new Map()): Promise<Site> {
  const base = path.join(root, 'public');
  let open = 0, last = Date.now();
  const server = http.createServer((req, res) => {
    open++;
    res.once('close', () => { open--; last = Date.now(); });
    let rel: string;
    try { rel = path.posix.normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname)); } catch { res.writeHead(400).end(); return; }
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.join(base, rel);
    if (!file.startsWith(base + path.sep)) { res.writeHead(403).end(); return; }
    const headers = { 'content-type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store' };
    const key = `public${rel}`;
    if (swapped.has(key)) {
      const bytes = swapped.get(key);
      if (bytes) res.writeHead(200, headers).end(bytes); else res.writeHead(404).end();
      return;
    }
    fs.stat(file, (error, stat) => {
      if (error || !stat.isFile()) { res.writeHead(404).end(); return; }
      res.writeHead(200, { ...headers, 'content-length': stat.size });
      fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
    });
  });
  await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, traffic: () => ({ open, idleMs: open ? 0 : Date.now() - last }), close: () => { server.closeAllConnections(); server.close(); } };
}

