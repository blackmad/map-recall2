/** What `gate:land` says about the last finished builds of the ready-made files: nobody looks at GitHub after a landing. */
export interface BuildRun { status: string; conclusion: string | null; head_sha: string; html_url: string; created_at: string }

/** Null when the newest build that ended was good. `runs`: newest first, as GitHub lists them. */
export function failedBuild(what: string, runs: readonly BuildRun[]): string | null {
  const ended = runs.filter(r => r.status === 'completed' && r.conclusion !== 'cancelled' && r.conclusion !== 'skipped'), last = ended[0];
  if (!last || last.conclusion === 'success') return null;
  const good = ended.find(r => r.conclusion === 'success');
  return `ATTENTION: the last build of the ${what} failed (${last.head_sha.slice(0, 9)}, ${last.created_at}): ${last.html_url}\n`
    + `  The live files are still those of ${good ? `${good.head_sha.slice(0, 9)}, ${good.created_at}` : 'an older build'}. Re-run it, or tell the thread that owns them. It does not stop this landing.`;
}
