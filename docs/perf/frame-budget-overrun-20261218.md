# Desktop frame budget: why main is over, and what David can decide (2026-12-18)

The desktop frame-count gate (`.github/workflows/frame-counts.yml`, ceilings in `tests/perf/frame-budget.json`)
has not been green on main since **8 December** (last green run 48030223328 at 2ddbbf87b). It was not a
17 December regression. Every pose is over on resident GPU MB, by 56 to 132 MB, and most are a few programs over.
The rise is almost all features that were deliberately turned on. No ceiling was changed here.

## Where the numbers stand

Main's last completed desktop gate (run 50084715709, 99c3f24b7, 17 Dec 15:10 UTC) against the last green run:

| Pose | GPU MB 8 Dec (green) | GPU MB 17 Dec | Ceiling | Over by | Programs now / ceiling |
|---|---|---|---|---|---|
| aerial-marineterrein-user | 472.0 | 558.2 | 492.0 | +66 | 35 / 34 |
| aerial-nieuwmarkt-user | 524.0 | 619.7 | 534.0 | +86 | 47 / 42 |
| aerial-science-park-user | 545.8 | 659.7 | 576.0 | +84 | 38 / 40 |
| aerial-singelgracht-user | 586.2 | 680.8 | 605.0 | +76 | 48 / 44 |
| belt-24s | 576.4 | 704.8 (17 Dec 13:13) | 604.0 | +101 | 53 / 49 |
| belt-36s | 652.8 | 784.9 | 683.0 | +102 | 51 / 49 |
| belt-48s | 619.3 | 745.0 | 644.0 | +101 | 47 / 45 |
| bloemgracht-80 | 545.0 | 636.8 | 564.0 | +73 | 46 / 45 |
| ijburg-edge | 336.9 | 408.9 | 353.0 | +56 | 26 / 26 |
| nassaukade | 508.4 | 611.5 | 530.0 | +82 | 37 / 35 |
| s1-hoftuin | 442.5 | 529.5 | 457.0 | +72 | 43 / 41 |
| westerkerk | 574.9 | 680.5 | 583.0 | +98 | 48 / 46 |

Triangles are also over at most street poses (by 2 to 17 %), and draws at westerkerk and belt-24s.

### The 17 December "dip" was a broken bundle, not a fix

From 14 Dec 18:04 (merge 473117a72) to 17 Dec 13:12 (d05da7443), `public/canal-drive/js/signature-landmarks.bundle.js`
on main held 44 unresolved merge-conflict markers, so the landmark bundle did not parse and no landmark drew. The
gate runs in that window (e.g. 50050341131 at 97a773147) read about 70 MB and 20 programs lower. d05da7443 rebuilt the
bundle and the landmarks (and their cost) came back. The window recess in that commit is shader-only.

## What grew (aerial-nieuwmarkt-user, desktop, 524 → 620 MB)

Steps read from consecutive main runs; the per-owner split is a local run of the same spec at 2a9071bc6
(software GL, 618.7 MB, matching CI's 619.7).

| When | Change | GPU MB | Notes |
|---|---|---|---|
| 12 Dec | crisp letters level 1 on desktop (5 pages at 512 px) | about +14 | David's call (`crispLetters.ts`) |
| 13 Dec 21:44 | crisp letters level 2 on desktop, d41f8bae9 (13 chain-logo pages) | +35 at every pose | David's commit |
| 13 Dec 22:25 | retailFit ApertureBatch for landmark storefronts (6ead1e9d6), nearbar kit sign quads (c425afaec) | +7, programs +5 | |
| 14 Dec 11:46 | houseboats wired in (eab83ba5b, live once fbea317ed rebuilt the engine bundle) | +17 (0 at IJburg) | 3,083 boats, ~21 KB of vertex data each |
| 13 Dec 16:28 | one change in the squashed 13 Dec history | +10 (+17 at IJburg) | not recoverable from main's history |
| 8 to 13 Dec | many small steps | about +12 | many runs in this window did not measure |

The crisp lettering arrays count 18 pages × 512² × 4/3 (mips) × 4 bytes × 2 arrays ≈ 50 MB in the gate's metric
(the local owner split shows 48 MB). The gate counts every texel as 4 bytes, so the R8 mask array counts four times
its real size.

### Resident MB by owner (local, aerial-nieuwmarkt-user, 618.7 MB)

| Owner | MB (gate metric) |
|---|---|
| Facade atlas, 251 layers at 256 px, colour + mask | 167 |
| Crisp letter pages, 18 at 512 px, colour + mask | 48 |
| Facade buffers (baked coarse 88, detail chunks 37) | 126 |
| Own-ground buffers | 93 |
| Own-ground textures | 34 |
| Overview map buffers | 34 |
| Landmark buffers + textures | 49 |
| Render targets | 32 |
| Cycle tracks, bike, other | 9 |

At the format's real size (`totalDecodedMB`) the same pose is about 520 MB, under its 534 MB ceiling.

## What was tried as a cut

- **Kit and houseboat chunks** are unindexed triangle soup (`buildKitChunk`). Welding identical corners saves 22 %
  of their vertices, about 3 to 4 MB at a city pose. Real, but it closes none of the gaps.
- **`?atlasAerial=1`** (R4-J, built and off) drops the atlas's level 0 from the air, but HISTORY (2026-11-08) found it
  never triggers with the eye under 175 m, which is where the aerial gate poses sit.
- **Turning crisp letters back to level 1** saves 35 MB at every pose; **off** saves about 49 MB. Neither alone makes
  any pose green, and both undo a visible fix David asked for (blurry Swapfiets and chain lettering).
- Even crisp letters off plus houseboats off leaves aerial-nieuwmarkt at about 555 MB against 534.

There is no content-only cut that makes this gate green without removing features that were turned on on purpose.

## Open PRs that add GPU cost (as of 18 Dec 02:00 UTC; their own frame-count runs were still queued)

- **418** (houseboats: VOC ship, Pollux, De Ceuvel, Slurink) and **415** / **422** (custom shop and landmark GLBs,
  live retail in custom buildings citywide, chunks about 2× the bytes on 8 faces): more landmark buffers and draws.
- **424** (door reveal, roof depth) and **429** (far rows round 2): shader paint only, no new textures; the defines are
  the same for every chunk material, so no new programs are expected.
- **426**, **423**, **428**: UI and CI only.

## Options for David

1. **Re-pin the desktop ceilings** at today's main + 5 % (the rule used on 28 Nov) after this week's PR wave lands,
   recording the features above as the accepted cost. The gate goes back to catching new growth.
2. **Count real bytes**: gate on `totalDecodedMB` (R8 at 1 byte) with today's ceilings. Most aerial poses would pass
   as they are; street poses still need checking. This is a change to what the gate measures, so it is David's call.
3. **Cut features**: crisp letters to level 1 (−35 MB everywhere) or off (−49 MB), houseboats off (−17 MB in the
   centre). Not enough on its own at any pose.
4. **A perf lane**: crisp pages only while near street level, kit-chunk welding, the R4-J trigger for the
   116–175 m band, the baked-coarse buffer layout. Weeks, not a fix for this week.

## Reading this from CI next time

`tests/e2e/frame-counts.spec.ts` now prints each pose's resident owners and decoded total in the counts job log
(`frame-counts <profile> <pose> resident (decoded N MB): …`), and writes them to the pose JSON (`residentByOwner`,
`gpuDecodedMB`). The job log can be read with `gh api repos/blackmad/map-recall2/actions/jobs/<id>/logs` from a cloud
session, which cannot download the artifacts.
