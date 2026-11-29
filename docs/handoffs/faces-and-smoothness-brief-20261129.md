# Executor brief: ring houses as block faces, and a ride that feels smooth

Written 2026-11-29 by the planning session for the Opus session that executes the plan David approved
that day. Read the plan in full first: `/Users/blackmad/.claude/plans/sigh-we-have-tried-glowing-balloon.md`.
This brief holds what the plan does not: set-up, traps already found, what is unverified, and where to start.

## What David asked for

- **Buildings.** Four plans for "generic" buildings "still suck", while "modeling an individual run of
  generic houses … works great. Why can't that just be an intermediate step with reusable components?"
  The goal: "quickly and cheaply model common-ish buildings in the city with relatively high fidelity to
  the colors, styles, window/doors, roof/gable and basic ornamentation", for every ordinary building in the
  ring.
- **His examples of good:** Cornelis Schuytstraat 30–34 (face `schuyt-18-34`, 7 houses), P.C. Hooftstraat 13
  (face `hooft-13-27`, 8 houses), and Hajenius at Rokin 92–96. The first two are block-face chunks. Hajenius
  is a hand-written landmark builder (`scripts/landmarks/hajenius-rokin-builder.ts`): it sets the look he
  wants from a grouped run, not the method.
- **His example of bad:** the Ruyschstraat design-units gate sheet, a run of near-identical 1900 houses
  drawn as different houses. "How was our modeler still doing such a bad job understanding this run of
  buildings is basically identical?"
- **Smoothness.** "We've wasted a zillion tokens on optimizing it and I still find it's hitching janky."
  It happens entering new streets, all the time, on camera moves and at ride start. It feels like single
  freezes, constant micro-stutter and pop-in. He rides in Chrome on the laptop screen and does not know
  what else was running.
- **How to run it.** "Hand everything off to an opus executor that only calls fable for short runs when
  needed. Also, we cannot spend $2-3k on api tokens on this, we're trying to do it with cheap or
  open/local/free models, and with claude ultra budget."

## Your role

You own both parts of the plan: the lanes, integration, the board and pushes. The plan's "Order of work" is
the sequence. Use your own judgement for everything the plan does not reserve for David or for a Fable
checkpoint.

**Fable checkpoints.** Five are named in the plan's "Execution and hand-off" section. For each one, write
the question and the file pointers down first, spawn one subagent with `model: "fable"`, cap it at about 30
tool calls, and save its answer under `docs/handoffs/`. Whether an Opus session may spawn a Fable subagent
has not been tried. If the Agent tool refuses, run the same written question through
`claude -p --model claude-fable-5-2` on the subscription with read-only tools. The last resort is a message
to the planning session (your parent), which is Fable and holds the survey, but its context is long and
each answer there costs more.

## Set-up

1. **Your worktree must be at `origin/main`** (`a4a7109017` or later). The local `main` branch is stale
   (`c3899d0106`), so a fresh worktree is probably behind: run `/usr/bin/git fetch origin` and
   `/usr/bin/git merge --ff-only origin/main` before anything else. `~/Code/map-recall2` itself is a
   detached October checkout. Never build, install or integrate there.
2. **Read `CLAUDE.md` and the memory index**
   (`/Users/blackmad/.claude/projects/-Users-blackmad-Code-map-recall2/memory/MEMORY.md`). Those rules stand.
   The ones that bite first in this work:
   - use `/usr/bin/git` everywhere, including in every subagent brief (the wrapper is broken);
   - link `node_modules` into a fresh worktree; never `npm install` in `~/Code/map-recall2`;
   - integrate only from your own worktree of main; push only after the gate, never chained after `;`;
     check main's CI after each push;
   - one browser run at a time through the queue script; stop dev servers by the PID on their port;
   - during a gate the machine belongs to the gate: no world compiles, at most one browser lane;
   - Haiku for mechanical lanes, Opus by default, the model set on every spawn;
   - open data only (no Google or Apple imagery); never an email address in a User-Agent, use the repo URL;
   - David's name, email and project details never go into a request to an outside service;
   - the Jev key is read from the login environment only and never printed or logged.
3. **Commit the plan and this brief** under `docs/handoffs/` as
   `faces-and-smoothness-plan-20261129.md` and `faces-and-smoothness-brief-20261129.md`.
4. **Bring the board up to date** in the same change. `public/canal-drive/TODO.md` still says the Ring gate
   (#399) is waiting on David; the plan retires that route.

## The other sessions

- **"Start from here"** (`local_a90da28a-fe86-4bc4-84a9-b1ba649e66f8`, Opus) was the integrator until today.
  It keeps landmarks and shopfronts. It has been told to stop perf end-game lanes 3–5 and any further
  count or governor work, and to leave ordinary houses and smoothness to you. It still pushes to main, so
  fetch and merge before every gate. You both edit `TODO.md` and `HISTORY.md`; keep your edits inside your
  own sections.
- **Shared files.** Your arrival work needs `public/canal-drive/js/signature-landmarks-source.js`, which
  its landmark lanes also touch. Message it before you change that file, the retail-ground scripts or the
  landmark catalogue.
- The other worktrees under `~/Code/map-recall2-worktrees/` (25 of them) belong to other lanes. Read them;
  do not write in them.

## Model calls: no API dollars

- Do not use the `ant` CLI or any call billed to an API key. `scripts/design-units/roof-read.ts` and the
  belt `read-house.ts` use `ant`; do not copy that pattern.
- **Claude on the subscription:** `claude -p` (version 2.1.332 here). Confirmed flags: `--model`, `--tools`
  (`""`, `"default"` or names such as `"Read"`), `--system-prompt`, `--append-system-prompt`,
  `--json-schema`, `--output-format`, `--effort`, `--no-session-persistence`, `--setting-sources`,
  `--settings`. Never pass `--bare`: it reads only an API key and ignores the subscription login.
- `ANTHROPIC_API_KEY` is not set in this shell today. The call module should still remove it from the child
  environment, so a key that appears later cannot turn the pipeline into an API bill without anyone noticing.
- Run print-mode calls from a neutral working directory with an explicit system prompt, so each call does
  not load this repo's `CLAUDE.md` and memory. Give images by path and let the model read them with the
  `Read` tool; never put base64 on the command line. Take token usage from the JSON output and write it to
  the ledger.
- **Local:** `ollama` has `qwen3-vl:8b-instruct`, `qwen3-vl:8b` and `qwen3.5:9b`. They share the GPU with
  the game, so their batches run only when no ride or gate is running.
- **Jev:** `scripts/jev/run.mjs`, within its existing caps. It has been reliable for finish, dormer, balcony,
  stoop, colour family and "same building?", and unreliable for white accents and likeness.
- **Budget:** the pilot stays under 20 M tokens including building the pipeline. A face stops at 150k
  tokens and is logged, not retried. No batch runs before David has seen the measured tokens per face and
  the per-stage model table.

## Design corrections already made (do not rediscover them)

1. Sharing one design across plots pays only on residential rows. On his liked shopping streets every house
   has its own design; there the saving is the lean loop, not reuse.
2. The opening check at `scripts/block-face/review.ts:115` compares the drawing against rows the author
   wrote (`rhythm.photoRows`). It is circular. The self-check needs an opening count taken from the strip
   independently of the author.
3. Colour cannot be judged on the ortho sheet, because the game lifts walls by a measured exposure the
   sheet does not show. The sheet judge covers structure only. Colour is checked by numbers
   (`measureWallColour`, strip-over-drawn between 0.8 and 1.25) and in game.
4. A chunk replaces the building, so the retail-template shopfront on it disappears. 960 pands on 323
   un-authored faces carry one. Hold those faces as `retail-conflict` until David rules at the pilot.
5. Express shared designs as inline face-local `types` with per-plot overrides. `sameAs` has no mirror, and
   `continuity.identical` only accepts `sameAs` members.
6. Workers stop at a staged `manifest-entry.json`. One serial installer writes `chunks.json`; a lane has
   already lost three chunks to a concurrent write. Never `--force-install`.

## What is not verified

- **Token cost per face.** No transcript of the shopping-streets lanes survives on this machine, so their
  real cost is unknown. The 0.1 M-a-face figure is an estimate. The first live call and the pilot measure it.
- **The weekly allowance.** "About 4 B tokens" is inferred from one remark (556 M was 14% on 10-29).
- **Every hitch source in the plan's table** comes from reading the code. None is confirmed on David's Mac.
  That is why the recorder comes first.
- **Room on the current chunk path** (about 1,500 more houses) and **the face-tier sizes** (17.5 kB a house,
  650 MB) are estimates.
- **Sentry** was not read (its connector needs sign-in). `sentry-cli --org whizziwig` may still work.
- An earlier explore pass claimed `designUnits/plotPlan.ts` is on main. It is not; design-units rounds 2–3
  are unmerged.

## Where the evidence is

- **Liked faces, as built:** `scripts/block-face/faces/schuyt-18-34/intent.json` and
  `faces/hooft-13-27/intent.json` on main. Their review sheets (strip, labelled strip, ortho render,
  overlay, facade-compare) are copied to `~/Code/map-recall2-archive/liked-faces-20261122/`, because the
  `_pruned-sheets` copies are due for the 7-day cleanup. These are the judge's calibration set and the
  visual definition of good.
- **The bad install:** `scripts/block-face/faces/ruysch-307-393-r1/intent.json` (auto-placed, a type from
  another street, brick overridden to `#4a4645`, `identical: []`).
- **Design-units data and sheets:** worktree `~/Code/map-recall2-worktrees/integrator-design-units-20261119`
  (branch `integrate/design-units-20261119`, 10 ahead and about 730 behind main): `scripts/design-units/`,
  `artifacts/design-units/{gate,r2,r3,roof-read}`. On main:
  `public/data/extracts/amsterdam/design-units-v1/segments.json`.
- **Belt review data and David's per-block verdicts:** worktree `~/Code/map-recall2-worktrees/belt-review-serve`
  (branch `integrate/belt-review-20261120`): `review-data/belt-review/rounds/ring-r2/verdicts.json`.
- **Per-hitch captures:** copied today to `~/Code/map-recall2-archive/perf-captures-20261127/` (`gpu/hitch1.json`,
  `gpu/plain1.json`, `gpu/plain2.json`, `runs/*.cpuprofile`, 50 MB). They came from the other session's
  temp folder. Commit only the small JSON files, if any.
- **The hitch classifier** to start from is on the unmerged branch `lane/desktop-gpu-20261128`.
- **The ring** is the seven gebieden in `RIDE_PRIORITY_GEBIEDEN` (`src/canalRecall/ridePriority.ts:6`):
  198 buurten, 59,564 pands, about 37,400 non-minor pands still on dice.

## First steps

1. Set-up above, then commit the plan and brief and fix the board.
2. **Smoothness P-A:** the Fable checkpoint on recorder classification and the arrival scheduler design,
   then the recorder (`engine/hitchRecorder.ts`), the hitch key, the localhost machine-load endpoint and
   the headed ride gate. Ship the recorder to main as soon as it is safe, then ask David for his
   three-minute ride. Everything in Part 2 after that waits for his dump.
3. **Buildings Phase 0, in parallel:** the ring ledger, the audit of the 159 auto-placed chunks and the
   sharded manifest.
4. **Buildings Phase 1:** `scripts/lib/modelCall.ts` with one live call proven, the kit digest, calibration
   against the authored faces, then the 12-face pilot and David's page.

## Reaching David

- Questions go to him as `needs-david` issues assigned to `blackmad`, not as questions left in a transcript.
- Review pages are real local tools in the repo with large rectified photos, not issues or artifacts.
  Compare each render to its photo yourself and fix the obvious misses before he sees a page.
- Send a push notification when a page is ready, when something he will see reaches main and when a new
  `needs-david` issue opens. Post readable progress on the pinned dev-log issue #68 after each round.
- Before any ride he judges, pause the lanes. Report what he will feel, not counts.

## What done looks like

- **Part 1:** the ring ledger shows every ordinary ring pand either on an authored face that passed the
  judge and David's sampling, or on the fallback with a stated reason. The measured tokens per face stay
  inside the cap. No API-billed call was made.
- **Part 2:** David rides with the recorder and says the ride is smooth. The headed gate shows at most one
  frame over 34 ms a minute and none over 100 ms on a quiet machine, on cold and warm caches.
- **Both:** the face tier is live, and a fully authored street passes the smoothness gate.

The first milestones David is waiting for are the pilot page of 12 faces and his instrumented ride.
