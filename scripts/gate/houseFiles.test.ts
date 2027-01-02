import assert from 'node:assert/strict';
import { test } from 'node:test';
import { failedBuild, type BuildRun } from './houseFiles.ts';

const run = (conclusion: string | null, sha: string): BuildRun => ({ status: conclusion ? 'completed' : 'in_progress', conclusion, head_sha: sha.repeat(40), html_url: `https://x/${sha}`, created_at: '2027-01-02' });

test('a failed build of the ready-made files is told at the next landing, until one is good again', () => {
  assert.equal(failedBuild('houses', []), null);
  assert.equal(failedBuild('houses', [run(null, 'd'), run('success', 'c'), run('failure', 'b')]), null);
  const text = failedBuild('houses', [run(null, 'e'), run('cancelled', 'd'), run('failure', 'c'), run('success', 'a')])!;
  assert.match(text, /ccccccccc.*https:\/\/x\/c/); assert.match(text, /still those of aaaaaaaaa/);
  assert.match(failedBuild('houses', [run('timed_out', 'b')])!, /an older build/);
});
