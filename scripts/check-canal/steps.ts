/**
 * The steps of the pre-integration gate (`npm run check:canal`), run by scripts/check-canal.ts.
 *
 * Six parts; the nightly CI runs each as its own job (`check:canal -- --part=<name>`):
 *
 *   core   lint and the builds (in order, fail-fast), then the typed checks and the Storybook build;
 *   rail   the bridge-gap and rail-street ground regressions;
 *   rest   the house, landmark, look, engine and content checks (a 75-step `&&` chain in package.json until
 *          2026-11-29);
 *   joins  the city-wide rail join check.
 *   ground check:ground-spots and check:viaducts, out of rest (2026-12-18): beside them on CI's 4-core runner the
 *          look specs timed out (3 of 4 main runs, 12-17/18), and rest ran 44–56 min of a 60 min job timeout.
 *   smoke  the game boots and a route starts, in a browser, then its main rides and what a frame costs (its own CI job until 2026-12-22, when the gate moved to
 *          our own machines and one command had to cover everything a landing needs).
 *
 * Until 2026-11-29 `check:canal` ran the four one after another (~30 min on the Mac); now one runner takes every
 * step of every part, several at a time, the long poles split into shards. Nothing was dropped:
 * scripts/check-canal/coverage.ts compares the leaf commands with the old chain's (`npm run test:check-canal`).
 */
export type Part = 'core' | 'rail' | 'rest' | 'joins' | 'ground' | 'smoke';
export const PARTS: readonly Part[] = ['core', 'rail', 'rest', 'joins', 'ground', 'smoke'];

export interface Step {
  /** Label in the progress lines and the summary; unique. */
  name: string;
  /** The npm script it runs. */
  script: string;
  /** Arguments passed after `--` (a shard, a flag). */
  args?: string[];
  part: Part;
  /** A Playwright spec: run one at a time, on a private PW_PORT/PORT, through the machine's browser queue. */
  browser?: boolean;
  /** A browser step that binds its own port 0 server and uses no-draw.js (perf:quick): may overlap PW_PORT specs locally. */
  ownPort?: boolean;
  /** Processes it runs itself (check:rail-joins --jobs): it takes this many of the runner's slots. */
  slots?: number;
  /** Reads only typed sources and the extracts, never a generated bundle: may start while the builds run. */
  early?: boolean;
}

/** Generated bundles and published CSS, after lint. Order is kept from the old chain. Part core only. */
export const BUILDS = [
  'build:facade-registration-browser',
  'publish:enamel-css',
  'build:canal-orientation-pois',
  'build:canal-road-graph',
  'build:canal-ferry',
  'build:canal-road-projection',
  'build:canal-road-surface',
  'build:canal-ui',
  'build:canal-building-tiles',
  'build:canal-cards',
  'build:canal-answer-path',
  'build:canal-route-selection',
  'build:canal-boat-corridor',
  'build:canal-city-overview',
  'build:canal-preferences',
  'build:canal-transit',
  'build:canal-overlay',
  'build:canal-game-landmarks',
  'build:canal-game-recall',
  'build:canal-game-presentation',
  'build:canal-buildings',
  // Game bundles the old chain never rebuilt, so a stale one could pass the
  // gate (the signature-landmark bundle did, 2026-09-30).
  'build:canal-car',
  'build:canal-three',
  'build:canal-3d',
  'build:canal-neighborhoods',
  'build:canal-bridges',
  'build:canal-recall-store',
  // Holds the text of the room shader, so it goes stale whenever the rooms change.
  'build:room-shuffler',
];

/** Typed checks and named geographic regressions (part core). Independent of each other. */
export const CORE_CHECKS = [
  'check:facade-rebuild',
  'check:enamel-css',
  'check:bundles-fresh',
  'check:site-files',
  'check:tile-bundles',
  'check:type-packs',
  'test:orientation-pois',
  'test:cycle-tracks',
  'test:own-pois',
  // Files no step ran until 2026-12-23 (unrun-tests.txt); new tests go beside their neighbours, not here.
  'test:strays',
  'test:building-facts',
  'test:shops',
  'check:shops-directory',
  'test:street-articles',
  'test:street-art',
  'test:building-recipes', 'test:canal-elevation', 'test:large-tier', 'test:glb-quality', 'test:facade-compare', 'test:block-kit-installed', 'test:own-ground', 'test:block-face', 'test:own-map', 'test:building-taxonomy', 'test:landmark-cards', 'test:finish-blurb', 'check:bag-gaps', 'check:signature-bundle', 'test:bridge-street-name', 'test:landmark-shading', 'test:rose-gardens', 'test:prism-pick', 'audit:landmark-filler', 'test:geometry-audit', 'test:face-resolver',
  'test:canalhouse-recipes',
  'test:bridge-register',
  'test:canal-preferences',
  'test:transit-extract',
  'test:transit-routing',
  'test:canal-cities',
  'test:canal-overlay',
  'test:landmark-data',
  'check:landmark-lods',
  'test:landmark-lod',
  'test:landmark-notice',
  'test:drive-by-trigger',
  'test:postcard-pacing',
  'test:landmark-buildings',
  'test:three-buildings',
  'test:coplanar-surfaces',
  'test:landmark-fronts',
  'test:houseboats',
  'check:oneoff-boats',
  'test:facade-extras',
  'test:shopfronts',
  'test:new-build-gaps',
  'test:poi-renames',
  'test:roof-shapes',
  'test:teaching-surface',
  'test:recall-rules',
  'test:boat-navigability',
  'test:city-overview',
  'test:route-selection',
  'test:start-heading',
  'test:route-ribbon',
  'test:play-delight',
  'test:canal-game-structure',
  'test:canal-car',
  'test:street-follow',
  'test:canal-buildings',
  'test:canal-streets',
  'test:neighborhoods',
  'test:map-recall-trivia',
  'test:postcard-images',
  'test:locate-hints',
  'test:generic-facades',
  'test:bridge-crossings',
  'test:bridge-distractors',
  'test:bridge-railways',
  'test:building-tile-source',
  'test:slippy-tiles',
  'test:building-ladder',
  'test:building-composition',
  'test:pyramidal-roof',
  'test:building-paint-inherit',
  'test:rd-coordinates',
  'test:srs',
  'test:road-graph',
  'test:ferry',
  'test:route-mastery',
  'test:road-projection',
  'test:bike-access',
  'test:cycle-track',
  'test:road-surface',
  'test:road-name-heading',
  'test:bottom-hud',
  'test:mobile-hud',
  'test:notice-cards',
  'test:large-letter-postcard',
  'test:large-letter-craft',
  'test:translation',
  'test:street-name-origins',
  'test:municipality',
  'test:canal-answer-path',
  'test:reachability',
  'test:facade-coordinates',
  'test:facade-boundary',
  'test:facade-record',
  'test:facade-calibration',
  'test:facade-openings',
  'test:facade-rooflines',
  'test:facade-appearance',
  'test:facade-build-record',
  'test:facade-heritage-text',
  'test:compass',
  'test:intro-flight',
  'test:trackpad-twist',
  'test:recall-clear',
  'test:recall-practice',
  'test:recall-forget',
  'test:canal-clear-all',
  'test:facts',
  'test:facts-edit',
  'test:map-recall-facts',
  'check:extract-english',
  'check:encyclopedia-disambiguation',
  'test:street-wikipedia',
  'test:osm-buildings',
  'test:building-colors',
  'test:facade-grammar',
  'test:facade-target',
  'test:facade-point-cloud',
  'test:point-cloud-geometry',
  'test:facade-mesh-compiler',
  'test:rgb-city-demo',
  'test:wall-colour-publication',
  'test:lod1-semantic-tags',
];

/** Part rest, in the old chain's order. `script -- args` where the chain passed arguments. */
export const REST_CHECKS = [
  'check:pano-picker', 'test:lean-faces', 'block-face:shards -- --check', 'test:land-mask', 'test:glb-quality',
  'check:roof-glazing', 'test:building-taxonomy', 'test:glb-openings', 'check:building-projection-scale',
  'check:pilaster-tone', 'check:facade-faults', 'check:bay-fit', 'check:hidden-shops', 'check:shop-openings', 'test:markets', 'test:terraces', 'test:street-life', 'check:city-life-places', 'check:tunnels', 'check:bridge-ramps', 'check:flush-verges', 'check:road-tips', 'check:paths-through', 'check:pavement-gaps', 'check:front-strips', 'check:overhangs', 'check:quay-coping', 'check:kerb-contact', 'check:viaduct-pillars', 'check:red-paths', 'check:loading-ground', 'test:map-guard', 'check:route-centre',
  'test:landmark-residency', 'test:landmark-kits', 'test:landmark-release', 'check:rows', 'check:content-stats',
  'check:buurt-pages', 'check:designs-page', 'check:devlog', 'test:houseboat-kinds', 'check:whats-new-images', 'check:whats-new-ground',
  'test:hud', 'test:street-gables', 'check:stale-installs', 'test:look', 'check:bare-fronts', 'check:shop-doors', 'test:bag-tiles',
  'check:underground-buildings', 'check:osm-min-level', 'check:guessed-heights', 'check:roof-parts', 'test:low-juts', 'check:low-juts', 'check:building-passages',
  'check:mixed-gap-fills', 'check:buildings-over-roads', 'test:tile-buildings', 'check:covers', 'check:building-coverage', 'test:building-types',
  'check:osm-under-models', 'test:osm-under-models', 'check:landmark-abutters', 'check:row-steps', 'check:sign-line', 'check:awnings', 'check:home-doors', 'test:landmark-abutters',
  'check:noorderkerk-corner-houses', 'check:landmark-inventory', 'check:manual-landmarks', 'check:window-stickers', 'check:shop-signs', 'check:floating-parts', 'check:hovering-models', 'check:model-bases', 'check:model-flicker', 'check:model-slits', 'check:glb-openings', 'check:landmark-lods',
  'check:blank-walls', 'check:missing-fronts', 'test:blank-walls', 'check:blank-walls-houses', 'check:flat-doors',
  'test:landmark-lod', 'test:explorer', 'test:open-deck-stack', 'build:explorer-looks -- --check', 'test:look-e2e',
  'test:baked-fabric', 'test:landmark-triage', 'test:steer-model', 'test:engine', 'test:stamps', 'check:site-imports',
  'test:perf-gate', 'test:bundle-sizes', 'test:click-poi-placeholders', 'test:canal-i18n', 'test:trees', 'check:tree-pops',
  'test:house-spec', 'test:house-publish', 'test:shopfront-gate', 'test:glb-raster', 'test:coverage',
  'test:street-appearance', 'test:building-nesting', 'test:bgt-plazas', 'test:glass-parts', 'test:world-format',
  'test:frame-budget', 'test:walk-bridges',
  // Added with the runner (2026-11-29): the gate's own coverage proof against the last chain.
  'test:check-canal',
  // Added 2026-12-12: npm scripts whose test files no gate step ran (scripts/check-canal/unrunTests.ts). Each ran
  // green through this runner before it was added. What keeps the others out is on their lines in
  // scripts/check-canal/unrun-tests.txt.
  'test:building-context', 'test:roof-parts', 'test:design-units',
  'test:facade-eval-crop', 'test:machine-load',
  'test:map-recall-units', 'test:ordinary-backlog', 'test:panorama-file-cache', 'test:poi-collection',
  'test:poi-notability', 'test:crooked', 'test:roofs', 'test:route-history', 'test:sculptures',
  'test:site-links', 'test:tours', 'test:wall-material-library', 'test:feedback', 'test:frame', 'test:sign-reading',
  // Self-policing gates (David, 2026-12-22): each counts one kind of fault he caught by eye; the number may only fall.
  'test:self-policing', 'check:brand-looks', 'check:band-steps', 'check:cut-house-windows', 'check:empty-bays', 'check:nameless-bays', 'check:shared-outlines', 'check:torn-down', 'check:saddles', 'check:osm-pieces', 'check:street-passages', 'check:hidden-houses', 'check:fuel-stations', 'check:under-bridges', 'check:house-slits',
  'check:terrace-doors',
  // The level stays on a long deck where two of its pieces meet (2026-12-25: a wall at each of 172 joints). About a minute.
  'check:deck-joints',
];

/** Part ground: the two long city-wide ground audits (~17–25 min each on CI), apart from the browser specs in rest. */
/** The gate judges check:viaducts' registered state alone; the other one only prints today's default beside it, and
 *  measuring both ran past CI's 120 min job limit from 2026-12-20 on, so the check's verdict was never seen. */
export const GROUND_CHECKS = ['check:ground-spots', 'check:viaducts -- --registered-only', 'check:deck-cliffs', 'check:bores'];

/** Part smoke: the game boots with drawing on; then, drawing off, the rides, cards and controls of canal-recall.spec.ts
 *  (3 min) and what four pinned views cost against the recorded counts (3 min, scripts/perf/quickBudget.ts),
 *  and how early a phone ride asks for what it shows (40 s, scripts/perf/popInBudget.ts). */
export const SMOKE_CHECKS = ['test:e2e:smoke', 'test:e2e:core', 'perf:quick', 'perf:popin'];

/** Playwright specs. Run one at a time: two specs on one port share (and then kill) one dev server. */
export const BROWSER = new Set(['test:look-e2e', 'test:baked-fabric', 'test:e2e:smoke', 'test:e2e:core', 'perf:quick', 'perf:popin']);
/** Browser steps that serve themselves on an ephemeral port (port 0) with no-draw.js, so they do not conflict with PW_PORT. */
export const OWN_PORT_BROWSER = new Set(['perf:quick', 'perf:popin']);

/** Typed sources and extracts only (GroundStore checks), so they may start while lint and the builds run.
 *  test:own-ground is the gate's long pole (its city-wide crossing audit alone ran 591 s of 624 s, 2026-11-29). */
export const EARLY = new Set(['check:bridge-gaps', 'check:rail-street', 'check:rail-joins', 'check:ground-spots', 'check:tunnels', 'check:viaducts', 'check:deck-cliffs', 'check:bores', 'test:own-ground']);

/**
 * Scripts the result cache (scripts/gate/results.ts) must never answer for, whatever their trace says. The tracer
 * already refuses a unit that starts git or a browser, uses the network, or reads file times, and binds one that asks
 * for today's date to the day; this list is for a check found to depend on something it cannot see.
 */
// check:site-files counts files and reads almost none of them.
// check:bundles-fresh: esbuild is a native binary, so the tracer cannot see which sources it read.
export const NO_CACHE = new Set<string>(['check:bundles-fresh', 'check:site-files']);

/** Memory of a unit of these scripts before it was ever measured here, MB (check-canal.ts keeps the measured peaks). */
export const MEMORY_MB: Readonly<Record<string, number>> = {
  'check:viaducts': 4500, 'check:rail-joins': 11000, 'check:ground-spots': 4500, 'check:bridge-gaps': 4000, 'check:rail-street': 3000, 'check:tunnels': 3000,
  'check:terrace-doors': 3400, 'test:own-ground': 2000, 'test:look-e2e': 3000, 'test:baked-fabric': 3000, 'test:e2e:smoke': 2500, 'test:e2e:core': 2500, 'perf:quick': 7500, 'perf:popin': 2500,
};

export interface StepOptions {
  /** Runner slots. The shards of bridge-gaps and viaducts do not depend on it: a shard is a cached unit, and a pass
   *  from one machine must answer on another. */
  jobs: number;
  /** Shards of check:bridge-gaps (default 6). */
  bridgeShards?: number;
  /** Shards of check:viaducts (default 3). */
  viaductShards?: number;
  /** Shard processes of check:rail-joins (default 4; 2 on a small machine, where it leaves a slot and memory for the rest). */
  railJoinJobs?: number;
  /** The production Storybook build (part core; default on). */
  storybook?: boolean;
}

const parse = (entry: string): { script: string; args?: string[] } => {
  const [script, rest] = entry.split(' -- ');
  return rest ? { script, args: rest.split(' ') } : { script };
};

/** Every step of the given parts, in priority order within each part (callers reorder by measured durations). */
export function steps(parts: readonly Part[], options: StepOptions): Step[] {
  const out: Step[] = [];
  const seen = new Set<string>();
  const add = (part: Part, entry: string, extra: Partial<Step> = {}) => {
    const { script, args } = parse(entry);
    // Four scripts were in both core and rest (test:glb-quality, test:building-taxonomy, check:landmark-lods,
    // test:landmark-lod): one run covers both parts when they run together.
    const key = [script, ...(extra.args ?? args ?? [])].join(' ');
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ name: entry, script, ...(args ? { args } : {}), part, ...(BROWSER.has(script) ? { browser: true } : {}), ...(OWN_PORT_BROWSER.has(script) ? { ownPort: true } : {}), ...(EARLY.has(script) ? { early: true } : {}), ...extra });
  };
  const bridgeShards = options.bridgeShards ?? 6;
  const viaductShards = options.viaductShards ?? 3;
  const railJoinJobs = Math.max(1, Math.min(options.railJoinJobs ?? (options.jobs < 6 ? 2 : 4), options.jobs));
  for (const part of parts) {
    if (part === 'core') {
      for (const name of CORE_CHECKS) add('core', name);
      if (options.storybook !== false) add('core', 'build-storybook');
    }
    if (part === 'rail') {
      // 15 regressions of uneven cost, ~820 s in one process on CI: every n-th one per shard (4 shards ran 148–468 s).
      for (let i = 0; i < bridgeShards; i++) {
        add('rail', 'check:bridge-gaps', bridgeShards > 1 ? { name: `check:bridge-gaps [${i + 1}/${bridgeShards}]`, args: [`--shard=${i}/${bridgeShards}`] } : {});
      }
      add('rail', 'check:rail-street');
    }
    if (part === 'smoke') for (const entry of SMOKE_CHECKS) add('smoke', entry);
    if (part === 'rest') for (const entry of REST_CHECKS) add('rest', entry);
    if (part === 'ground') for (const entry of GROUND_CHECKS) {
      const { script, args = [] } = parse(entry);
      if (script !== 'check:viaducts' || viaductShards === 1) { add('ground', entry); continue; }
      // Every n-th record per shard; together they check all of them, each with its own report file.
      for (let i = 0; i < viaductShards; i++) add('ground', script, { name: `check:viaducts [${i + 1}/${viaductShards}]`, args: [...args, `--shard=${i}/${viaductShards}`] });
    }
    if (part === 'joins') {
      // Shards inside one process tree, merged before the pins and the ratchet are judged (check-rail-joins.ts).
      add('joins', 'check:rail-joins', railJoinJobs > 1 ? { name: `check:rail-joins [${railJoinJobs} shards]`, args: [`--jobs=${railJoinJobs}`], slots: railJoinJobs } : {});
      // The panel cells of the ground survey (~2 min on 4 cores); every cell runs nightly (nightly-driving.yml). Here and
      // not in part ground, which is near its time cap.
      add('joins', 'check:ground-counters', { args: [`--jobs=${railJoinJobs}`], slots: railJoinJobs });
    }
  }
  return out;
}
