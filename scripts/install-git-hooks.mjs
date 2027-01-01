#!/usr/bin/env node
/**
 * Install lightweight git hooks without husky.
 * pre-commit: typecheck. pre-push: typecheck + boot smoke e2e, and to main only what the gate passed.
 * Skip with --no-verify when you must.
 */
import { chmodSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';

if (!existsSync(join(process.cwd(), '.git'))) {
  console.log('install-git-hooks: no Git checkout metadata; skipping');
  process.exit(0);
}
// Linked worktrees have a .git file. Let Git resolve their shared hooks
// directory, including any configured core.hooksPath override.
const hooksDir = resolve(process.cwd(), execFileSync('git', ['rev-parse', '--git-path', 'hooks'], {
  encoding: 'utf8',
}).trim());
mkdirSync(hooksDir, { recursive: true });

const hooks = {
  'pre-commit': `#!/bin/sh
# Canal Recall — fast local gate (typecheck only).
npm run lint
`,
  'pre-push': `#!/bin/sh
# Canal Recall — catch blank-boot regressions before they leave the machine.
# main takes only a commit the local gate has judged (scripts/gate/land.ts).
head_sha=$(git rev-parse HEAD 2>/dev/null || true)
saw_push=0
all_judged_head=1
while read -r _ sha ref _; do
  [ -n "$ref" ] || continue
  saw_push=1
  if [ "$ref" = refs/heads/main ]; then
    npm run --silent gate:land -- "--commit=$sha" </dev/null || exit 1
    [ "$sha" = "$head_sha" ] || all_judged_head=0
  else
    all_judged_head=0
  fi
done
npm run lint || exit 1
if [ "$saw_push" = 1 ] && [ "$all_judged_head" = 1 ] && [ -n "$head_sha" ] && [ -z "$(git status --porcelain 2>/dev/null)" ]; then
  echo "pre-push: gate:land passed for clean HEAD; skipping redundant test:e2e:smoke"
  exit 0
fi
npm run test:e2e:smoke || exit 1
`,
};

for (const [name, body] of Object.entries(hooks)) {
  const path = join(hooksDir, name);
  writeFileSync(path, body, { mode: 0o755 });
  chmodSync(path, 0o755);
  console.log(`installed ${path}`);
}
