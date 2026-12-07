# Canal Recall Engine, Streaming & Atmosphere Plan (For Neon)

> [!IMPORTANT]
> **Baseline & Execution Rules for Neon**
> - **Target Baseline**: Built against current `main` (`432a5b4f26`, post-MapLibre removal). `OwnWorldView` (`src/canalRecall/engine/ownWorldView.ts`), `FrameHost` (`src/canalRecall/engine/frameHost.ts`), and `SharedFrame` (`src/canalRecall/rendererShared/sharedFrame.ts`) own the WebGL2 canvas, camera, sky clear, multi-tier world streaming, and 2D label canvas directly.
> - **Hard Non-Regression Invariants (`AGENTS.md` & `LOOK.md`)**:
>   1. **Surrounding shell identity**: Ordinary building shells (`ThreeBuildings` and `BakedCoarse`) **must** retain textured windows and ground-floor doors in normal gameplay views—including when panning a detached camera away from a stationary rider on both desktop and touch.
>   2. **Exact post-load suppression**: Replacement models (`SignatureLandmarks`, `streetChunks`, `buildingTypes`) suppress underlying ordinary buildings/pyramidal roofs **only** after their mesh is ready to draw, and restore fallback immediately on failure/eviction.
>   3. **Real hitch-gate proof**: Every smoothness lane must prove its win on `npm run perf:free-ride-hitches` (interleaved A/B with `hitchRecorder` frame-time tail `>25 ms` / `>33 ms` / `>50 ms` and GPU-idle stall attribution), not just static triangle/draw-call counts (`perf:counts`).
>   4. **Bundle discipline**: Rebuild the matching runtime `.bundle.js` targets in the integrator window after any `src/canalRecall/**` or `*-source.js` edit (see §4).

---

## 1. Current `main` Pipeline & Root-Cause Diagnosis

```mermaid
flowchart TD
  subgraph Loop["Frame Loop (FrameHost + game.js)"]
    RAF["rAF -> FrameCap (60 fps credit clock)"] --> SIM["game.js _frame(rawDt)<br/>(StepClock tick/alpha UNWIRED)"]
    SIM --> SYNC["OwnWorldView.sync()<br/>Camera solve + clearance + tier updates"]
    SYNC --> PASS["SharedFrame.drive(clipFromMercator)<br/>Shadow pass + Main pass + Overlay pass"]
    PASS --> LBL["OwnWorldView.drawLabels() -> LabelLayer.draw()<br/>2D Canvas text + sync street occlusion"]
    PASS --> GOV["DetailGovernor.afterRender()<br/>4 detail notches + DPR/shadow ladder"]
  end

  subgraph Tiers["5-Tier World Cascade & Streaming"]
    OV["1. OverviewLayer<br/>(flat 2D cartography)"] --> FS["2. FarShells (SHL1)<br/>(decimetre prisms, UV=0 mean)"]
    FS --> BC["3. BakedCoarse (SHEL 1 km cells)<br/>(no extras/shadows; 10-20 MiB uploads)"]
    BC --> TB["4. ThreeBuildings (near: + extras: + __kit)<br/>(z16 ring + dormers/stoops + monolithic __kit)"]
    TB --> SL["5. SignatureLandmarks + streetChunks<br/>(pending < 2 bottleneck, main-thread GLB/pand split)"]
    OG["OwnGround (1 km cells + roadsFirst)"] -.->|"footprintBase / drapeRange"| BC
    OG -.->|"footprintBase / drapeRange"| TB
    OG -.->|"separatePands / liftPands"| SL
  end

  subgraph Look["Atmosphere & Haze (SharedFrame + Shaders)"]
    CLR["Flat gl.clearColor(SKY.horizon #a1c6e5)<br/>(No vertical sky dome / horizon scatter)"]
    DF["depthFade (180 m -> 900 m)<br/>50% desaturate + 38% grey-blue mix + mip flatten"]
    DL["drawLimitFog (900 m -> 2000 m)<br/>Linear ramp to 100% opaque flat #a1c6e5 wall"]
    OPT["Landmark opt-out (0% haze < 900 m)<br/>Clashes against washed-out houses"]
  end
```

### 1.1 Why the Haze Looks "Pretty Rough"
1. **Two stacked fog curves wash out the mid-ground, then hit an opaque flat wall**:
   - In `src/canalRecall/engine/drawLimit.ts` (lines 15–60) and `src/canalRecall/look/depthFade.ts` (lines 19–66), street-level views start fading at **`DRAW_LIMIT_STREET_NEAR_M = 180 m` from the camera eye**. Because the Chase camera eye already sits ~150–300 m behind/above the view centre, buildings only 30–100 m ahead of the bike are already past `180 m` eye-distance!
   - Between `180 m` and `900 m`, `depthFade` strips **50% of color saturation** (`DEPTH_FADE_DESATURATE = 0.5`) and mixes **38% flat `#a1c6e5`** (`DEPTH_FADE_HAZE = 0.38`). On canal-belt blocks whose unmeasured houses already draw from low-saturation priors (`docs/handoffs/grey-world-20261129.md`), stripping another 50% saturation turns warm Amsterdam brick into chalky slate-grey.
   - Simultaneously, `src/canalRecall/roofTier.ts` (lines 292–301, `far = max(far, DEPTH_FADE_DETAIL_GLSL('dist'))`) forces facade cells toward their `1x1` mean color by fog distance even when windows are still several pixels tall on screen (`?farWindows=1` already exists in code to decouple this, but is off by default).
   - Then from **`900 m` to `2000 m`** (`DRAW_LIMIT_RAMP_FROM = 0.45`), `drawLimitFogFragment` (`src/canalRecall/engine/drawLimit.ts`, lines 138–150) linearly ramps every pixel to **100% solid flat `fogColor`** with zero height (`z`) attenuation.
2. **No sky gradient—just a flat `gl.clearColor` sheet**:
   - When MapLibre was removed, `map.setSky` (`src/canalRecall/look/sunny.ts`, lines 61–65) ceased to run. `FrameHost` (`src/canalRecall/engine/frameHost.ts`, line 199) clears the entire canvas to a single flat color (`SKY.horizon = #a1c6e5`). In Cockpit (`84°`), FPS (`85°`), or tilted Chase views, both the sky dome and the `900–2000 m` draw-limit wall are the exact same flat `#a1c6e5` paint swatch—reading as a murky grey-blue wall rather than open sky + aerial perspective.
3. **Jarring landmark vs. city haze discontinuity**:
   - Catalogue landmarks opt out of the `180–900 m` haze (`DEPTH_FADE_LIMIT_ONLY` in `public/canal-drive/js/signature-landmarks-source.js`, lines 1062–1066, and `src/canalRecall/engine/drawLimit.ts`, lines 119–128): at `850 m` a landmark has **0% haze and 100% saturation** while every house, street chunk, and tree touching its base is 50% desaturated and 38% hazed—then at `900 m` the landmark abruptly hits the opaque fog ramp.

### 1.2 Why "Tons of Pop-In" Still Happen
1. **`DetailGovernor` actively pops world rings in and out mid-ride for zero GPU benefit**:
   - Flight-recorder data (`docs/handoffs/fable-cp3-hitch-ranking-answer-20261129.md`) proved that on desktop (`M4 Pro`, Retina DPR 2), main-thread/GPU-upload hitches trip `src/canalRecall/engine/detailGovernor.ts` (`stepDown` on missed-frame share), stepping `detailNotch` `0 -> 1 -> 2 -> 3 -> 4` and dropping `pixelRatio` `2.0 -> 1.0`, while GPU callback median stays virtually unchanged (`8.2 ms` vs `7.9 ms`).
   - Each notch transition in `src/canalRecall/engine/frameBudget.ts` (lines 122–149) mutates visible geometry live on screen: cutting shadows at `150 m` (notch 1), shrinking the `near:` detail ring to `220 m` and triggering an immediate `detail-regroup` (notch 2), deleting 50% of trees past `150 m` via `resetCells` (notch 3), and dropping `BakedCoarse` cells past `600 m` to flat `FarShells` prisms (notch 4).
2. **`SignatureLandmarks` + `streetChunks` serialize behind a 2-in-flight bottleneck**:
   - `public/canal-drive/js/signature-landmarks-source.js` hard-caps `_pending.size < 2` (lines 842 & 880). With curated landmarks + `chunks.json` block faces + `buildingTypes` competing in one queue—and each waiting on `GLTFLoader` + `_dress` + `compileAsync` (`10 ms` polling timer in `src/canalRecall/rendererShared/sharedFrame.ts`, lines 507–509)—block faces along a canal arrive seconds after the bike turns onto it.
3. **Visual contrast across tier seams + screen-door stipple dissolves**:
   - `BakedCoarse` (`SHEL`) has `castShadow = false` (`src/canalRecall/engine/bakedCoarse.ts`, line 599) and omits `extras:` (dormers, chimneys, balconies, stoops). When `ThreeBuildings` `near:` + `extras:` swaps in at the z16 ring (~220–350 m), roofs grow 3D dormers and cast shadows.
   - Screen-door hash dissolves (`600–700 ms` in `src/canalRecall/engine/popFade.ts` / `src/canalRecall/engine/levelDissolve.ts`) create visible noisy stipple when cross-fading high-contrast color/silhouette changes (e.g., grey prior `SHEL` -> warm photo-matched `streetChunk` GLB), and `DissolveWarmth` (`src/canalRecall/engine/levelDissolve.ts`, lines 12–13) falls back to an **instant 1-frame pop** whenever a material variant's `|lodDissolve` shader is cold!
4. **Cold-start & coarse-update lag**:
   - Cold-start settle (`src/canalRecall/engine/ownWorldView.ts`, lines 1436–1457) only preloads `revealSwapBudget` nearest landmarks, leaving visible street chunks, tree tiles (`pending.size < 2` in `public/canal-drive/js/inventory-trees-source.js`, line 271), and `orientation-pois.json` (`src/canalRecall/engine/ownWorldView.ts`, line 1208) to pop in after the curtain lifts.
   - `BakedCoarse.update` (`src/canalRecall/engine/bakedCoarse.ts`, line 421) and `FarShells.update` (`src/canalRecall/engine/farShells.ts`, line 121) wait for **`200 m` of movement** before replanning, and `nearDrawnIn` (`src/canalRecall/threeBuildingsBrowser.ts`, line 1687) polls on a `200 ms` wall timer.

### 1.3 Why "Occasional Jank" Still Happens
1. **`18–53 MiB` single-frame GPU buffer uploads stall WebGL command submission for `100–341 ms`**:
   - Ranked #1 in the flight-recorder hitch study (`docs/handoffs/fable-cp3-hitch-ranking-answer-20261129.md`).
   - `ThreeBuildings`'s `uploadBudget` (`1 MiB` in `src/canalRecall/threeBuildingsBrowser.ts`, line 427) lets the **first chunk of any frame bypass the byte cap**—and `KIT_KEY = '__kit'` merges *all* resident landmark kits across every resident z14 tile into one `15–25+ MiB` chunk!
   - Meanwhile, `BakedCoarse.installNow` (`src/canalRecall/engine/bakedCoarse.ts`, line 543) uploads an entire widened `Float32` 1 km `SHEL` cell (`10–20 MiB`) in one frame, uncoordinated with `ThreeBuildings` or `OwnGround` uploads.
2. **Street-level `LabelLayer` (`label-place`) is completely unbudgeted (`16–57 ms` in-frame spikes, `1.6–2.4 s/min`)**:
   - In `src/canalRecall/engine/ownWorldView.ts` (line 1221) and `src/canalRecall/engine/overlays/labelLayer.ts` (line 483), `placeBudgetMs` (`4 ms`) is **aerial-only** (`!this.occludedTest`). At street level, every ~24 px of travel (`movedEnough`), `drawLabels()` synchronously indexes **all ~36,000 resident building footprints** (`indexLabelOcclusion`, `ownWorldView.ts`, line 1236), runs full placement + up to 3 `OCCLUSION_ROUNDS` re-placements, and repaints every label + halo on a full-DPR 2D canvas. Worse, `labelLayer.ts` (line 427) synchronously `drain()`s all 86,000 street pieces if a draw happens before idle setup finishes!
3. **Main-thread GLB parse & per-pand vertex splitting (`landmark-parse` / `landmark-add` / `bases-baked`)**:
   - `SignatureLandmarks` runs `GLTFLoader` + `MeshoptDecoder` + `mergeSiblingsByMaterial` + `_chunkPandMeshes` (`separatePands` + `remapAttribute` + `liftPands` in `public/canal-drive/js/signature-landmarks-source.js`, lines 1270–1312) on the main thread, and `loadSlice=bases` (`LIFT_CHECK_MASK = 3` in `src/canalRecall/engine/loadSlice.ts`, line 11) was left **off** by default despite `bases-baked` hitting `90.7 ms` in Ride 7 (`public/canal-drive/TODO.md`, line 202).
4. **Unwired `StepClock` fixed-step physics & camera `dt` jitter**:
   - `FrameHost` (`src/canalRecall/engine/frameHost.ts`, lines 48–55) runs a `1/120 s` `StepClock` with `alpha` interpolation remainder, **but `public/canal-drive/js/game.js` (line 253) only passes `{ frame: dt => this._frame(dt) }`**, ignoring `tick(dtFixed)` and `alpha`. Any rAF variance or 120 Hz `FrameCap` skip feeds raw variable `dt` directly into vehicle integration and camera follow.

---

## 2. Phased Implementation Plan for Neon

Execute in six focused lanes. Each lane is independently testable, flag-guarded for A/B comparison, and paired with exact bundle rebuilds.

### Lane 0 — Reproducible Ride Baseline & First-60s Cold-Start Gate
**Goal**: Lock down automated before/after numbers for *both* settled riding and the first-60s load stretch where jank and pop-in cluster.
- **Files**:
  - `scripts/perf/free-ride-hitches.mjs`
  - `src/canalRecall/engine/hitchRecorder.ts`
- **Changes**:
  1. Add a `--cold-start` mode (or second report window `0..60 s` alongside settled `15..75 s`) to `scripts/perf/free-ride-hitches.mjs` on two canonical routes:
     - **Canal belt + block-face corridor** (`pijp-kinker` / Brouwersgracht–Prinsengracht) in **Chase** and **Cockpit/FPS** views.
     - **Detached aerial-to-street pan** (stationary rider + camera pan 1.5 km away, verifying `AGENTS.md` surrounding window/door retention).
  2. Record per-run counters: frames `>20 ms`, `>33.3 ms`, `>50 ms`, `>100 ms`, GPU-idle stall ms (`no-mark` long frames after uploads), `DetailGovernor` notch/DPR transitions, `uploadBytesMaxPerFrame`, `label-place` p99/max, and one-frame pop events.

---

### Lane 1 — Lessen Distance Haze Dramatically & Replace the Murky Fog Wall ("Gross Haze" Fix)
**Goal**: Dial back haze across the board—keep the first ~500 m 100% clear, cut mid-distance desaturation/haze by ~70%, push the horizon cutoff ramp from `900 m` out past `2,000 m`, and replace the murky steel-blue `#a1c6e5` tint with light sunlit horizon air + a clean sky gradient.
- **Files**:
  - `src/canalRecall/look/sunny.ts`
  - `src/canalRecall/look/depthFade.ts`
  - `src/canalRecall/engine/drawLimit.ts`
  - `src/canalRecall/roofTier.ts`
  - `src/canalRecall/rendererShared/sharedFrame.ts`
  - `src/canalRecall/engine/skyGradient.ts` *(new lightweight screen-space sky pass)*
- **Changes**:
  1. **Cut `depthFade` strength by ~70% and keep `0–500 m` completely haze-free**:
     - Today `drawLimitFogRange` (`src/canalRecall/engine/drawLimit.ts`, line 65) forces street-level fade to start at `DRAW_LIMIT_STREET_NEAR_M = 180 m` from the camera eye (only ~30–80 m ahead of the bike in Chase view!). Raise `DRAW_LIMIT_STREET_NEAR_M` and `DEPTH_FADE_MIN_NEAR_M` (`src/canalRecall/look/depthFade.ts`, line 36) to **`500 m`** (`DEPTH_FADE_NEAR = 1.35` × `eyeToCentreM`, `DEPTH_FADE_FAR = 5.5` × `eyeToCentreM`), leaving the entire foreground and mid-ground 100% crisp and untouched.
     - Slash `DEPTH_FADE_DESATURATE` from `0.50` -> **`0.12`** and `DEPTH_FADE_HAZE` from `0.38` -> **`0.14`** (`src/canalRecall/look/depthFade.ts`, lines 38–40) so brick, roofs, and trees keep their colour instead of turning into chalky grey-blue soup.
     - **Stop fog from blurring facade windows**: Enable screen-footprint-only window flattening by default (`farWindows = true` in `src/canalRecall/roofTier.ts`, lines 293–308 / `windowSdf.ts`, after verifying `s3-slab-user` moiré), removing `DEPTH_FADE_DETAIL_GLSL` distance-forced mip flattening so buildings 250–600 m away keep crisp openings until their screen pixel size (`cellTier`) actually warrants softening.
  2. **Push the `drawLimit` opaque horizon wall way back (`900 m` -> `2,000–2,800 m`)**:
     - Today `DRAW_LIMIT_STREET_M = 2000` with `DRAW_LIMIT_RAMP_FROM = 0.45` (`src/canalRecall/engine/drawLimit.ts`, lines 17–26) starts piling opaque fog onto the scene at just **`900 m`**, creating a thick fog bank down every long canal or avenue.
     - Raise `DRAW_LIMIT_STREET_M` on desktop to **`2800 m`** (`2200 m` on touch) and raise `DRAW_LIMIT_RAMP_FROM` from `0.45` -> **`0.72`**. That moves the start of the horizon fade-out from **`900 m` -> `~2,000 m`** (`FarShells` `SHL1` already budgets `160` cells / `3M` cheap prisms to cover that skyline), with a gentle height (`z`) falloff so tall church spires and towers stay legible even near the horizon.
  3. **Fix the murky `#a1c6e5` haze colour & add a clean 1-triangle Sky Gradient**:
     - `SKY.horizon` (`#a1c6e5`, `rgb(161, 198, 229)` in `src/canalRecall/look/sunny.ts`, line 59) was sampled ~30° up in the sky—using that mid-value steel-blue as a ground-fog colour makes distant streets look overcast and dirty.
     - Introduce a dedicated pale sunlit horizon air token (`SKY.haze = '#d8e5f0'`) for `scene.fog.color`, and draw a zero-overdraw 1-triangle screen-space sky gradient at far depth (`z = 1.0`) blending `SKY.zenith` (`#9ec3ed`) down to `SKY.haze` (`#d8e5f0`) at the roofline so the distant `2,000–2,800 m` horizon dissolves cleanly into bright air instead of a flat blue-grey wall.
  4. **Keep Catalogue Landmarks Crisp**:
     - Keep `DEPTH_FADE_LIMIT_ONLY` on catalogue landmarks (0% mid-distance haze up to the `~2,000 m` horizon ramp). Because surrounding houses are no longer washed out at `180–900 m`, landmarks stay sharp as navigation beacons without clashing against greyed-out streets. Guard all Lane 1 changes behind `?hazeV2=0` for instant A/B comparison.

---

### Lane 2 — Taming `DetailGovernor` & Eliminating Mid-Ride Pop-Out
**Goal**: Stop CPU/upload hitches from triggering destructive live geometry/DPR downgrades on capable hardware.
- **Files**:
  - `src/canalRecall/engine/detailGovernor.ts`
  - `src/canalRecall/engine/governorExcuse.ts`
  - `src/canalRecall/engine/frameBudget.ts`
  - `src/canalRecall/engine/ownWorldView.ts`
- **Changes**:
  1. **Separate transient CPU/upload stalls from sustained GPU overload**:
     - `DetailGovernor`'s feedback loop currently treats *any* un-excused missed rAF interval (`dt > 1.5 * target`) as GPU render overload—even when `SharedFrame.stats.main.ms` + `predictedMs(census)` is `6–8 ms` and the frame stalled on a GPU buffer upload, GC, or `label-place`!
     - Gate feedback `stepDown` in `src/canalRecall/engine/detailGovernor.ts` so it **only** steps down when *sustained* render load is actually high (e.g., `predictedMs(census) > 11 ms` or `EXT_disjoint_timer_query_webgl2` GPU frame time > `12 ms` median over the 2 s window, or on `low` tier devices). A desktop GPU spending 7 ms rendering must **never** drop `detailRingM` to `220 m` or halve `pixelRatio` to `1.0` because of a streaming hitch!
  2. **Excuse `uploadBytes > 2 MiB`, `label-place`, and first-10s post-reveal settle**:
     - Expand `src/canalRecall/engine/governorExcuse.ts` to excuse frames within `250 ms` of a `>2 MiB` buffer upload (the asynchronous GPU process drain window identified in `fable-cp3 §2`) and `label-place` full passes.
  3. **Make notch levers hysteresis-safe & non-destructive on `high` tier**:
     - On `high` tier desktop, cap automatic feedback notches to **Notch 1 (`shadowCasterM: 150`)** unless GPU timer / predictedMs proves genuine fill/geometry bound; never trigger `setStreetRelease(600)` (Notch 4) or `setDetailRing(220)` (Notch 2) mid-ride on `high` tier unless explicitly pinned via `?detailNotch=`.

---

### Lane 3 — Eliminating Tier/Chunk Pop-In & Cold-Start Streaming Gaps
**Goal**: Make world arrivals happen *before* the player sees them, eliminate cold-shader instant snaps, and visually align adjacent tiers so handovers are imperceptible.
- **Files**:
  - `public/canal-drive/js/signature-landmarks-source.js`
  - `src/canalRecall/engine/levelDissolve.ts`
  - `src/canalRecall/engine/bakedCoarse.ts`
  - `src/canalRecall/engine/farShells.ts`
  - `src/canalRecall/threeBuildingsBrowser.ts`
  - `src/canalRecall/engine/ownWorldView.ts`
  - `public/canal-drive/js/inventory-trees-source.js`
- **Changes**:
  1. **Decouple HTTP fetch concurrency from main-thread install pacing in `SignatureLandmarks`**:
     - In `public/canal-drive/js/signature-landmarks-source.js` (line 842), replace `_pending.size < 2` with a **two-stage pipeline**:
       - **Fetch + decode concurrency**: `8` on desktop (`4` on touch) with **heading/corridor look-ahead priority** (models/street chunks in the forward `±60°` cone within `600 m` jump ahead of behind-camera or peripheral loads).
       - **Scene-install pacing**: Admit at most `1` model/street-chunk placement (`_add` / `_swapLevel`) per frame via the shared frame-upload budget (Lane 4).
     - Likewise raise municipal tree tile fetch concurrency in `public/canal-drive/js/inventory-trees-source.js` (line 271) from `2` -> `6` on desktop (compile is already idle-sliced).
  2. **Pre-warm `|lodDissolve` shader variants at boot so first encounters never 1-frame snap**:
     - Currently `DissolveWarmth` (`src/canalRecall/engine/levelDissolve.ts`, lines 145–176) skips the dissolve and performs a **hard 1-frame swap** the first time each material variant (`recipeLook` / `cityLook` / `MeshLambertMaterial`) swaps or arrives! Pre-compile the canonical `cityLook` / `recipeLook` / Lambert `|lodDissolve` variants during the loading screen (`SharedFrame.compileAsync`), and shorten screen-door dissolve duration from `600–700 ms` to **`320–380 ms`** so stipple doesn't linger on screen for nearly a full second.
  3. **Tighten replan & handover cadences + widen desktop `detailRing` lead**:
     - Lower `BakedCoarse.update` (`src/canalRecall/engine/bakedCoarse.ts`, line 421) and `FarShells.update` (`src/canalRecall/engine/farShells.ts`, line 121) movement threshold from `200 m` -> **`80 m`** (planning is sub-millisecond over ~96 cells), and event-drive `ThreeBuildings.nearDrawnIn` (`src/canalRecall/threeBuildingsBrowser.ts`, line 1685) on chunk install/drop instead of polling every `200 ms`.
     - On desktop (`high` tier), expand `DETAIL_MAX_TILES` / `ROUTE_AHEAD_M` (`src/canalRecall/detailRing.ts` / `src/canalRecall/engine/routeAhead.ts`) by +1 ahead ring (~`450–500 m` ahead along route/heading) so `extras:` (dormers, stoops, balconies) and near shadows swap in inside the mid-distance haze band rather than right in front of the rider.
  4. **Close Cold-Start Reveal Gaps**:
     - During `startSettle` (`src/canalRecall/engine/ownWorldView.ts`, line 1208), eagerly kick off `loadPois()`, pre-fetch visible tree tiles around the start pose, and raise `revealLandmarkBudget` on desktop so all street-face chunks within `350 m` of the opening camera are already placed (with `0 ms` covered install, no post-curtain dissolve wave) before racing begins.

---

### Lane 4 — Eliminating `100–341 ms` GPU Upload Stalls (`__kit` Sharding + Shared Upload Coordinator)
**Goal**: Eliminate every `>8 MiB` single-frame buffer upload so the GPU command processor never stalls rAF for 100–340 ms.
- **Files**:
  - `src/canalRecall/threeBuildingsBrowser.ts`
  - `src/canalRecall/engine/bakedCoarse.ts`
  - `src/canalRecall/ownGround/gameGround.ts`
  - `src/canalRecall/engine/uploadCoordinator.ts` *(new shared per-frame byte budget)*
- **Changes**:
  1. **Shard monolithic `KIT_KEY = '__kit'` by z14 tile (`kit:<x>/<y>`)**:
     - In `src/canalRecall/threeBuildingsBrowser.ts` (line 253), stop merging every resident landmark kit across all 12 z14 tiles into a single `__kit` chunk (`15–25+ MiB` rebuilt and re-uploaded whole whenever any tile or street changes!). Partition kits by z14 tile (`kit:14/x/y`, `~0.5–2 MiB` each) just like `boats:14/x/y`, so only newly arrived tiles build and upload their kits.
  2. **Sub-chunk or scalar-lift large `BakedCoarse` (`SHEL`) installs**:
     - Dense inner-city 1 km `SHEL` cells widened to `Float32` inside `BAKED_LIFT_RADIUS_M` reach `10–20 MiB`. Either keep `Int16` positions on the GPU with a per-vertex `Float32` / `Int16` `baseLift` scalar attribute (`2–4 bytes/vertex` instead of widening `3 × Int16` `6 B` -> `3 × Float32` `12 B` + CPU copy!), **or** split cells exceeding `4 MiB` into `2×2` (`500 m`) sub-meshes in the worker (`worldCells.ts`) so no single mesh upload ever exceeds `4 MiB`.
     - *(Bonus of a 1-channel `zLift` attribute for `BakedCoarse`)*: Lifting buildings onto `OwnGround` only updates `1` scalar per vertex (`1/6` the CPU memory and `1/3` the `bufferSubData` upload bandwidth of rewriting `xyz` `Float32` positions!).
  3. **Introduce a single cross-layer `UploadCoordinator` (`4 MiB/frame` desktop, `2 MiB/frame` touch)**:
     - Share one per-frame GPU byte token bucket across `ThreeBuildings.drainStaged`, `BakedCoarse`, `FarShells`, `OwnGround`, and `SignatureLandmarks` (uncovered racing frames only; behind the loading screen allow unlimited hurried installs). If a single mesh exceeds `4 MiB`, it installs alone in its frame and holds the next frame's uploads for `1` vsync so back-to-back multi-megabyte uploads never queue `50 MiB` into one Chrome GPU-process flush.

---

### Lane 5 — Street-Level Label Slicing, Main-Thread Offload & Fixed-Step Motion Interpolation
**Goal**: Eliminate the remaining `16–90 ms` main-thread hitches (`label-place`, `bases-baked`, `landmark-parse`, `ground-slice`) and make 60/120 Hz camera motion glass-smooth.
- **Files**:
  - `src/canalRecall/engine/ownWorldView.ts`
  - `src/canalRecall/engine/overlays/labelLayer.ts`
  - `src/canalRecall/engine/loadSlice.ts`
  - `public/canal-drive/js/signature-landmarks-source.js`
  - `src/canalRecall/engine/frameHost.ts`
  - `public/canal-drive/js/game.js`
- **Changes**:
  1. **Slice street-level `LabelLayer` (`<= 2.5 ms/frame`) & incrementalize `LabelOcclusion`**:
     - **Never `drain(this.structureSteps)` synchronously in `draw()`** (`src/canalRecall/engine/overlays/labelLayer.ts`, line 427): if overview street bucketing is still finishing its idle slices, draw with the buckets populated so far + game/POI points, and let `scheduleStructure()` bump `this.rev++` when done (~2 frames later, zero `100+ ms` spike).
     - **Incremental / local-ring `LabelOcclusion`**: In `src/canalRecall/engine/ownWorldView.ts` (line 1236), stop indexing all `36,000` resident city footprints inside `drawLabels()`. Index only footprints within `labelMaxDepthM` (~`600 m` in Chase, `250 m` in FPS) using `city.featuresNear` / cached per-tile spatial boxes, pre-built outside `drawLabels`.
     - **Enable `placeBudgetMs = 2.5` with inline occlusion at street level**: Extend `LabelPlacement.step(deadline)` in `src/canalRecall/engine/overlays/labelLayer.ts` (lines 483–498) to support `admit` (inline occlusion) across 2–3 frames while re-projecting the previous `winners` smoothly in the meantime, and cache rasterized POI/hood text pills into an offscreen sprite atlas so `drawPlacedLabels` blits `drawImage` quads instead of calling `strokeText` + `fillText` per label every frame.
  2. **Enable `loadSlice=bases` by default**:
     - Add `'bases'` to `LOAD_SLICE_DEFAULT` in `src/canalRecall/engine/loadSlice.ts` (line 35, `LIFT_CHECK_MASK = 3`, checking the clock every 4 buildings instead of every 32 so `bases-baked` cannot overrun its slice to `90 ms`).
  3. **Move `streetChunks` pand separation offline (or to worker) & scale block faces via baked cells**:
     - Pre-bake separated per-pand vertex ranges + compact indices at `block-face:compile` / `block-face:shards` build time so `_chunkPandMeshes` (`public/canal-drive/js/signature-landmarks-source.js`, lines 1270–1312) never clones and remaps every attribute of a 30-pand GLB on the main thread!
     - Per `docs/handoffs/faces-and-smoothness-plan-20261129.md`, keep pushing ordinary block-face coverage toward world-cell / tile-building baking rather than thousands of individual `GLTFLoader` scene graphs.
  4. **Wire `FrameHost` `StepClock` (`tick` + `alpha` pose interpolation) into `game.js`**:
     - Connect `public/canal-drive/js/game.js` (line 253) to `FrameHost`'s `tick(dtFixed)` (`1/120 s`) for player steering/physics and interpolate `{ prevPose, currPose }` by `alpha` before `OwnWorldView.sync()`, eliminating subtle camera micro-judder when frame intervals fluctuate or when `FrameCap` paces 120 Hz displays to 60 fps.

---

## 3. Suggested Execution Order & Expected Impact

| Order | Lane | Primary Target | Key Win |
| :--- | :--- | :--- | :--- |
| **1st** | **Lane 0 + Lane 2** | `DetailGovernor` + Cold/Ride Harness | Stops false-positive mid-ride ring/DPR pop-out immediately; establishes A/B telemetry. |
| **2nd** | **Lane 4** | `__kit` Sharding + `UploadCoordinator` + `SHEL` `zLift`/Sub-cells | Eliminates `18–53 MiB` upload spikes and `100–341 ms` GPU stalls. |
| **3rd** | **Lane 1** | ~70% Lighter Haze + `2 km+` Horizon + Sky Gradient | Clears the `0–500 m` view, pushes the `900 m` fog wall past `2 km`, and keeps landmarks crisp. |
| **4th** | **Lane 5** | Street `LabelLayer` Slicing + `bases` Slice + Pre-separated Chunks + `StepClock` `alpha` | Eliminates `16–90 ms` main-thread spikes (`label-place`, `bases-baked`, `landmark-add`) and micro-stutter. |
| **5th** | **Lane 3** | `SignatureLandmarks` Fetch Concurrency + Pre-warmed Dissolves + Ahead Ring | Eliminates late canal block-face pop-in, cold-variant 1-frame snaps, and post-reveal pop waves. |

---

## 4. Bundle Rebuild Map & Verification Gates

### Required Bundle Rebuilds (Integrator Window)
Whenever Neon edits typed sources or `*-source.js`, rebuild the matching bundle(s) before running browser gates:
- `src/canalRecall/engine/**`, `src/canalRecall/look/**`, `src/canalRecall/ownMap/**`, `src/canalRecall/ownGround/**`, `src/canalRecall/rendererShared/**`:
  - `npm run build:canal-engine`
- `src/canalRecall/threeBuildingsBrowser.ts`, `src/canalRecall/threeBuildingsWorker.ts`, `src/canalRecall/roofTier.ts`, `src/canalRecall/detailRing.ts`:
  - `npm run build:canal-three-buildings`
- `src/canalRecall/landmarks/**`:
  - `npm run build:canal-signature-landmarks`
- `public/canal-drive/js/signature-landmarks-source.js`, `public/canal-drive/js/inventory-trees-source.js`:
  - `npm run build:canal-3d` (`node scripts/build-3d-bundles.mjs`)

### Mandatory Verification Suite
1. **Typecheck & Unit Suites**:
   - `npm run lint` (`tsc --noEmit`)
   - `npm run test:engine && npm run test:frame-budget && npm run test:look && npm run test:own-ground && npm run test:landmark-lod`
2. **Real Ride Smoothness & Hitch Gate (Primary Proof)**:
   - `npm run perf:free-ride-hitches` (interleaved quiet-machine A/B pairs; verify `>33 ms` and `>100 ms` frames drop sharply, `uploadBytesMaxPerFrame <= 4 MiB`, `label-place` max `<= 4 ms`, and `detailNotch` stays `0` at DPR 2 on desktop).
   - `npm run perf:counts` (no-growth check on static pose triangle/draw budgets).
3. **Visual, Parity & `AGENTS.md` Regression Gates**:
   - `npm run test:e2e:engine-own` (verifies `shaderErrors() === 0` and no sky clear flicker).
   - `npm run test:baked-fabric` & `npm run test:e2e:swap-zfight` (verifies seamless coarse/baked/detail handovers).
   - `npm run test:look-e2e` (captures before/after strips in Chase, Cockpit/FPS, and Aerial poses for look sign-off on Lane 1 haze/sky).
   - **Detached Camera Pan Check (`AGENTS.md`)**: Stationary rider + camera pan 1–2 km away on both desktop and touch profiles—confirm surrounding building shells retain textured windows and ground-floor doors with zero blank-wall regressions.
