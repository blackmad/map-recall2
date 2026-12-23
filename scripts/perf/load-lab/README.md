# Load lab: how long a cold start takes, and why

A local HTTP/2 server with a set bandwidth and delay serves this checkout as the live site does (brotli, `/ride`, `/data`), and a
browser opens a share link and reports when each step was reached.

    node scripts/perf/load-lab/server.mjs --port 4871 [--mbps 50] [--rtt 30] [--root <checkout>]
    node scripts/perf/load-lab/run.mjs --port 4871 --null-gpu --after 24 [--device phone --mbps 20 --rtt 60] --label a --out <dir>
    node scripts/perf/load-lab/profile.mjs <dir>/a-0.trace.json [fromMs] [toMs]        # after a run with --profile

- For a before and after, run one server per checkout (`git worktree add <dir> origin/main`, a link to `node_modules`) and take turns.
- `marks.racing` is when the ride starts. The hold gives up after 10 s, so read `lab.ground.firstInstallAt` (first ground cell drawn) and
  `partDone` (when each part was last waited for) beside it.
- `--null-gpu` costs nothing to draw, so the pictures are blank; without it the CPU draws. Add `--shots` for pictures.
- Run nothing else on the machine: one test run beside it doubled every number.
- profile.mjs needs source maps next to the bundles: run the `build:canal-*` scripts first.
