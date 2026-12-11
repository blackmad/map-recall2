# Depth and row colour lanes: rules every lane follows (2026-12-11)

Plan: `docs/handoffs/depth-and-row-colour-plan-20261211.md` (same folder). Read it first, then your own
brief. The integrator is the session "FPS view building depth"; it merges your branch and owns the board.

## Your checkout

- Work only in the worktree and branch your brief names. Every shell command starts with `cd <that worktree>`;
  the shell's directory resets between commands.
- Use `/usr/bin/git`, never plain `git` (the wrapper on PATH is broken). Commit on your lane branch. Do not
  push, do not merge, do not touch `main`.
- `node_modules` and `.cache` are links into the shared checkout. Never run `npm install`.
- Do not edit: `public/canal-drive/js/game.js`, `public/canal-drive/index.html`, `package.json`, lockfiles,
  `public/canal-drive/TODO.md`, `HISTORY.md`, `whats-new-notes.json`, published extracts under
  `public/data/extracts/amsterdam/` (stage under `staging/`), or any other lane's files (your brief lists
  yours). Build browser bundles locally when a browser run needs them, but commit source only and list the
  bundle scripts you ran in your hand-back.
- Never run `world:compile`. Never publish an extract.

## The machine is shared and busy

- Another session is running lanes and a `check:canal` gate. Before any heavy job (bundle build, Playwright,
  a whole-project type check) read `sysctl -n vm.loadavg`. If the 1-minute figure is above 30, wait in the
  foreground with an until-loop, up to 30 minutes, then run only that one job.
- Browser runs go through the queue: `PW_PORT=<your port> bash /tmp/canal-pw.sh <command>`, with
  `--workers=1` and the spec's file path (`tests/e2e/<file>.spec.ts`, never a bare name). Never wrap
  `npm run house:frames` in the queue. One heavy node job at a time.
- If `/tmp/canal-ride-hold` exists, David is riding: start no browser run, render or model run until it is gone.
- Start any dev server with `nohup`, and stop it by the PID on your port when you finish. Stop only what
  you started.
- Under 15 GB free disk (`df -g /Users/blackmad`), stop and say so.

## How the work is judged

- **Measure before you change.** Step 1 of every brief is a measurement that confirms the brief's premise.
  If it does not hold, stop and report what you measured; do not build on a premise you could not confirm.
- **Flags.** New behaviour sits behind a URL flag with a `globalThis` override and an env override, in the
  shape of `glassReflectEnabled` in `src/canalRecall/look/glassReflect.ts`. In your lane the default is
  **off**; the integrator flips it after David's page. If the flag is read in code a building worker runs,
  forward it (`src/canalRecall/engine/workerPool.ts` `withWorkerFlags`); a flag that never reached the
  worker has measured as "no effect" before.
- **Off means byte-identical.** With your flag off, geometry, shader text and program keys are unchanged.
  Prove it with the checks your brief names.
- **Evidence is a pair.** Before and after at the pinned poses, world settled (`settleWorld` in
  `tests/e2e/helpers`), device scale factor 2, the pair diffed. A change that does not show in the diff is
  reported as invisible, not as done. Do not call your own result better: the integrator runs a blind A/B.
- **Open data only.** No Google or Apple imagery, ever. Reference photos are city panoramas
  (data.amsterdam.nl). A client's User-Agent names the repo URL, never an email address.
- **Sheets survive the sweep.** Anything untracked you want kept is copied to
  `/Users/blackmad/Code/map-recall2-worktrees/_pruned-sheets/depth-20261211/<your lane>/`. Screenshots are
  never added to this repository.

## Hand-back (your final message)

1. Commit SHA(s) on your branch, and whether the tree is clean.
2. What changed, in plain words, file by file.
3. The numbers your brief asks for, as a table, with the command that produced each.
4. Checks run and their results; a failure is quoted, not summarised.
5. What is not done, and what the brief got wrong.
6. Paths of the sheets you copied out.
