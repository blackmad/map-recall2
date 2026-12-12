# Lane: walls that draw no windows (2026-12-12)

Read `lane-depth-common-20261211.md` first; its rules apply. The integrator is the session
"fix-building-depth-and-colour".

- Worktree `/Users/blackmad/Code/map-recall2-worktrees/blank-walls-20261212`, branch
  `lane/blank-walls-20261212`, base `integrate/depth-20261211`, port 4741. Create it with
  `BASE=integrate/depth-20261211 scripts/worktrees/new.sh lane/blank-walls-20261212 /Users/blackmad/Code/map-recall2-worktrees/blank-walls-20261212 4741`
  from the integration worktree.
- Model: Opus. Sheets: `_pruned-sheets/depth-20261211/blank-walls/`.

## Why

David left four notes on 2026-12-11 that are one complaint: walls with nothing on them. The notes, with the
screenshot he saw and the game state, are in `_pruned-sheets/depth-20261211/blank-walls/notes/`
(`notes.json` holds each note's player and camera position in game metres, the map centre in lng/lat, and the
anchor: where on the screenshot he clicked, as fractions of its width and height).

| Note | His words | Where | What the screenshot shows at the anchor |
|---|---|---|---|
| 14061b55 | "does this building really have no windows on this side?" | Overtoom, [4.856696, 52.358037] | a tall pale tower in the distance, blank on both visible sides |
| 426e6067 | "what are these weird windowless blocks everywhere?" | Reyer Anslostraat, [4.860838, 52.358036] | a low plain brown box between two brick houses |
| eb79eb08 | "no windows" | Bilderdijkstraat, [4.872281, 52.367422] | the side wall of an orange-brick corner building: windows on its front, none on the side |
| 57364199 | "no windows" | same spot | a dark brown upper wall above the Xenos shopfront, blank for its whole length |

Two more notes are about parts that hang on windows; the window lane changed how those fit
(`facadeExtras.ts` `windowPartPlan`), but only on the generic route:

| Note | His words | Where |
|---|---|---|
| 3589e9d3 | "bad bars on windows" | [4.872430, 52.362221] |
| 31ab9a46 | "grates offset from windows" | [4.870758, 52.370263] |

## Step 1: find the buildings and the cause (no code changes)

For each of the six notes:

1. The pand under the anchor: id, BAG year and use, footprint area, height, and which wall (its bearing and
   length). Work out the anchor ray from the note's player, camera and angle; say how you did it.
2. What draws it in the game: the generic route, the bare route, a kit, a HouseSpec, a block face, a building
   type, a bespoke model, a far or shell stand-in. `scripts/look/modelCovered.ts` says which pands a model
   hides. A Node mesh of the generic route is not proof of what the game draws; this programme has been wrong
   about that once already (HISTORY 2026-12-12).
3. Why that wall has no windows, or why the bars sit wrong: the rule, with file and line.
4. What the real wall looks like: the city panorama nearest that wall (`scripts/house-specs` and
   `scripts/look` have the fetchers; the cache is on the external drive, attach it with
   `bash /Users/blackmad/Code/map-recall2-worktrees/_integrator-tools/pano-cache-attach.sh`). Does it have
   windows? How many storeys of them, how wide against the wall?

## Step 2: how common is each cause (light census)

On the map tiles that hold the notes, one tile at a time, count the walls the game draws on the generic and
bare routes that carry no window, by cause. Give length in metres as well as count, and split each cause
into walls that face a street or path within 30 m and walls that do not. Leave out walls the game never
shows: party walls between two buildings, and pands a model hides.

## Step 3: is blank right?

For the three causes with the most street-facing length, read ten walls each against the panorama, picked
by a seeded draw, not by eye: does the real wall have windows? Report it as "n of 10 have windows", with
the pand ids and the panorama ids, and a contact sheet per cause.

## Then stop

Send the three steps to the integrator by SendMessage: a table per step, the causes ranked, and what you
would change for each with what it would cost in triangles. Do not write the fix. The integrator rules on
which causes to fix and under which flag, and you continue from that ruling.

## Limits while the gate runs

The session that pushes `main` is building round 47 and has the machine until the integrator says
otherwise. Until then: no browser runs, no bundle builds, no whole-city jobs; one Node job at a time with
`NODE_OPTIONS=--max-old-space-size=2048`; panorama fetches one at a time. Everything in steps 1 to 3 fits
inside that.
