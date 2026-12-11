# Lane B1: glass with a view

- Worktree `/Users/blackmad/Code/map-recall2-worktrees/glass-view-20261211`, branch
  `lane/glass-view-20261211`, port 4733. Model: Opus.
- Rules: `lane-depth-common-20261211.md` in this folder. Plan: `depth-and-row-colour-plan-20261211.md`, B1.
- Your files: `src/canalRecall/look/windowSdf.ts`, `look/cityGlass.ts`, `look/glassReflect.ts`,
  `look/cityLook.ts` (the glass slot and uniform plumbing only),
  `rendererShared/litFacadeMaterial.ts` (plumbing only), `nodeFrame/slotMaterial.ts` (the Node twin),
  their tests. Not `bayTextures.ts`: the painted atlas stays as it is.

## Why

Ordinary windows read as pale grey stickers. The glass is one gradient (`CITY_GLASS_STOPS`) set at the
mean luma measured over 1,921 fronts (`CITY_GLASS_RULE`). The mean is right and the picture is wrong:
real glass is dark where it shows a room or mirrors the row opposite, and bright where it mirrors the
sky, and it changes as you move. The frame has no darks in its windows, which is a large part of why
the street looks flat.

`look/glassReflect.ts` already has an analytic environment (sky above the skyline, the facades opposite
at it, the street below, a Fresnel term, no texture) used for landmark glass tagged reflective. It
measured no frame or GPU cost on 2026-11-16. This lane gives ordinary glass the same view.

## Step 1: measure

At a street pose (use `brederode-25-wsw`, 52.36180, 4.86645, heading 254°, first person; the poses
lane's spec `tests/e2e/street-depth.spec.ts` on `lane/depth-poses-20261211` when its SHA is announced,
until then a held pose as in `tests/e2e/baked-fabric.spec.ts`):

- Paint each glass path a flat debug colour behind a temporary flag and count pixels: analytic windows
  (`windowSdf`), painted-cell glass (small or far windows, and where the analytic windows are off), the
  kit and recipe glass slot in `cityLook.ts`, tagged reflective glass. Report the shares. This says
  where the colour has to change to be seen.
- Record today's glass luma histogram over those pixels (mean, standard deviation).
- Find out whether the cell masks carry a glass channel the shader can read on the painted-cell path.

If analytic windows cover under half the glass pixels at the pose, say so before building: the painted
path then matters more than this brief assumes.

## The shading (integrator's design; change it only with a measured reason)

World frame east, north, up, as in `glassReflect.ts`.

```
v        = normalize(eye - point)                 to the eye
n        = the wall's normal                      the flat-shaded normal, taken to world
r        = reflect(-v, n)
F        = F0 + (1 - F0) * (1 - max(dot(n, v), 0))^5,   F0 = 0.06
R        = min(F * G, 1),                         G about 3.5
interior = I0 * (1 + 0.15 * (2 * hash(window) - 1))     I0 a dark warm-neutral, about sRGB luma 0.18
glass    = interior * (1 - R) + env(r) * R
```

- `G` stands in for dynamic range: the sky is many times brighter than a room, so a few per cent of it
  still beats the room. With `G` near 3.5 a window seen square-on mirrors at about 0.2 and a window
  seen at a glancing angle is a mirror. What it mirrors is `env(r)`: for a rider at eye height, a
  ground-floor window reflects the row opposite (dark), an upper window reflects sky. That is the
  pattern in the panoramas.
- `hash(window)` is constant over one window (bay index and window index in the cell), so curtains and
  rooms differ from window to window without noise inside a pane.
- The reflection varies slowly across the screen, so it adds no fine detail to alias. Keep every
  existing fade (the small-window fade, band mode) exactly as it is; only the glass colour changes.
- Under the flag the glass is no longer scaled to the wall's luma (`glassGain`). Check a light wall
  with white frames: the window must still read against the frame.
- One GLSL function for the analytic windows and for the kit glass slot, so a kit house beside a
  generic house has the same glass. If the masks carry a glass channel, the painted-cell path takes it
  too; if they do not, leave that path alone and report its share from step 1.
- Tune `I0` and `G` so the mean glass luma over the glass pixels at both poses stays within 10 % of
  today's mean. The spread is what changes; report the histogram before and after.

Flag `?glassView=1`, default off in this lane. Tagged reflective glass and landmarks are unchanged.

## Node twin

`nodeFrame/slotMaterial.ts` holds a TypeScript copy of the reflective glass (`glassReflectInto`) so Node
sheets match the game. Give the new glass the same twin, sharing constants, or report why not.

## Checks

`npm run test:look`, `npm run test:engine`; `cityLook.test.ts` pins the program text, so assert the
shader strings are identical with the flag off and pin the flagged variant separately. `npm run lint` on
the files you touched.

## Hand back

- The step 1 table.
- Frames at `brederode-25-wsw` and `brederode-67-wsw`, flag off and on, and five frames 8 m apart along
  the street with the flag on, to show the glass changing with the view.
- Glass luma mean and standard deviation, off and on.
- What the change adds per glass pixel (texture samples: expected none; arithmetic only), and whether
  any program was added (`renderer.info.programs.length` at the pose, off and on). Frame-time and GPU
  figures are the integrator's, on a quiet machine.
