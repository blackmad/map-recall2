<!-- claude-projects-attribution: {"github_login":"blackmad"} -->
_Requested by **David Blackman** · [project thread](https://claude.ai/code/project/chan_01QnazvPXzYRZqAWcYYcbL5A?thread=cmsg_01QnazvPXzYRZqAWcYYcbL5AWQaiJ2tLqn2xVCS8ocA62b)_

## What this repairs

Behind many bridges the street fell into the hole that the height data has under a bridge, and climbed out again. Now a measured bridge that comes down to a street has a declared end: a line where the ground is sound again. The deck runs on to that line, and street and deck have the same height there.

- **Bridge ends:** 511 declared ends and 197 lines shared by two bridges side by side, in `deckEnds.json`. The road follows the surveyed edge of the bridge, also where that edge is slanted. The street below stays clear.
- **Bridges side by side:** no slot and no sky between two decks that share a line.
- **Ramps side by side:** the ramp behind one bridge no longer lies over the road of the next. It made a ridge of up to 28 cm at 52.335800, 4.941470.
- **Weesp:** the road and both cycle paths under the Stationsweg are clear, and a rider coming out of the cycle tunnel is no longer lifted onto the bridge.
- **Car park by the Johan van Hasseltweg:** the car park on its bank and its ramp are drawn on the ground.

This also holds the one commit of `claude/deck-edges-20261225`: a square loads the decks under all of its own raised roads.

## Counted

`main` (dd357fe6e) against this branch with `main` merged in (452e62961), on the same 82 squares.

| Fault | Total on `main` | Less | More |
|---|---|---|---|
| Drawn surface does not match the survey, m² | 123,985 | 3,343 | 8 |
| Bridge without a deck, m² | 82,603 | 1,467 | 12 |
| Too steep, m² | 157,467 | 2,836 | 7 |
| Layers cutting through each other, m² | 57,096 | 2,656 | 135 |
| Loose fragments, m² | 7,112 | 510 | 20 |
| Gaps, m | 1,224 | 169 | 11 |
| Hanging edges, m | 402 | 58 | 5 |
| Holes, m² | 507 | 16 | 3 |
| Something across the rider | 39 | 4 | 0 |
| Red in the wrong place, m² | 156 | 0 | 5 |

"Less" and "More" add up the squares that improved and the squares that got worse. The largest rises are layers cutting through each other in 5_-1 (79 m²) and -4_0 (53 m²), and loose fragments in -4_-4 (11 m²).

**Counters over their limit: 32, against 42 on `main`.** No limit is raised. Fifteen that fail on `main` pass here. Five fail here and not on `main`:

- -10_-3 deckless 580 (limit 576), -5_-4 deckless 862 (857), -4_-4 loose fragments 185 (179) and 4_-6 red 5 (0). PRs 907 and 935 change how the counter judges these four. They have to reach `main` first, or this PR fails on them.
- -10_-3 loose fragments 51 (46). Repaired after this count: 3 m² of footway beside a bridge's end was dropped with the steep piece behind it (52.350662, 4.766659). Counted on eight squares, it goes from 51 to 48, as on `main`. Loose fragments also fall in 1_-3 (44 to 38), 5_-8 (15 to 11), 3_-8 (77 to 74) and 2_-4 (84 to 82).

## Rules added

- A road goes onto its bridge along the bridge's surveyed edge. A street or path takes its part of a one-metre lane with it, a bank does not.
- A bridge's own footway goes on over up to 2.5 m that nobody mapped, up to its bridge.
- Between two ramps side by side the ground slopes evenly from one road to the other. A ramp meets its own bridge. One that starts more than 0.6 m below it, or has no bridge end within 5 m to check it by, does not count for its neighbour.
- Two tunnel cuts stay apart where a road lies more than 0.8 m lower between them.
- Where a steep piece of street between a deck and the ground is dropped, its small remains go too, except what lies on the ground and slopes less than 12°.
- Under a bridge, the ground for a rider is the street below, also right beside a tunnel's mouth.

## Not good yet

- 27 of the 32 counters over their limit are over it on `main` too.
- Still visible, and on `main` too: deck pieces through the road at 52.389771, 4.844047 and at the Heemstedestraat (52.351567, 4.84517), and a strip of paving across the road at 52.391885, 4.912725.
- A ragged edge of land on the pavement at the bridge's end near 52.335800, 4.941470.
- Of the 406 ramps, 11 are slightly rougher than before the ramp change and 91 are smoother.
- Older faults under bridges, such as Ringweg-West at the Overschiestraat, are in `TODO.md` under "Next after the bridge ends".
- Bridges that have no deck at all are not in here.

## Tests

On 70ef02269, before `main` was merged in, unless a line says otherwise:

- Lint is green, and the ground, embankment and rider tests pass (178 of 178).
- The 16 related test files pass, with new tests for the rules above on edges, footways, ramps and riders.
- `check:deck-joints`: 172 joints, none with a drop or with sky.
- `check:stack-ends`: 1,066 ends, none outside the 24 known ones.
- `check-under-decks` on the whole city, `main` (dd357fe6e) against this branch: places under a bridge with something across the rider go from 64 to 57. None is new, and five ways are clear now (126566437, 181745724, 32011213, 7382859, 738519235). The same 4 are reported as lifted on both: for three the check takes a bridge's own road for one below, the fourth is the Lange Stammerdijk, beside a bridge drawn 33 m wide (`TODO.md`).
- `check:viaducts --registered-only` (4c05373b7): ok, 204 of 209 records pass and the 5 that fail are on its known list. 106 records read at least 20 % under their edge limit; those limits are lowered to the reading (`check-viaducts.edges.json`).
- Load time: not measured here (the cloud runner times out on `main` as well); the landing gate's ground part runs it. Squares to watch: 4_-1, 4_-2, -4_2, -4_3, -5_2, -6_2, -7_2 and 2_3.

Bundles are rebuilt and `bundles-fresh` is green (dcd11177b).

## Before merging

- [ ] PRs 907 and 935 on `main`, `main` merged in, the bundles rebuilt, and -10_-3, -5_-4, -4_-4 and 4_-6 counted again.
- [ ] `check:viaducts --registered-only` run again after `main` is merged in (the edge limits were lowered on this branch).
- [ ] The two What's New pictures on `main` of the screenshots repository. They are on its branch `claude/bridge-ends-20261225`; without them the note shows no pictures.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
