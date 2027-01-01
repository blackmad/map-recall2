// Map labels under `?engine=own` (engine programme P1 step 4): one 2D canvas
// over the frame, placed by ownMap/labels.ts (collision, line-following
// glyphs) and screened by ownMap/labelPolicy.ts — the same spoiler rules the
// MapLibre symbol layers and labels/labelOverlay.ts apply (that DOM overlay is
// not used under the flag):
//   - a street or water name only once earned, never the one being asked;
//   - a POI whose name contains a quiz name is never drawn;
//   - during a place quiz POI and neighbourhood names go quiet.
// Plus the game's own point labels: the just-answered street name (drawn on
// the road ahead, as answeredStreetNameLayer did) and the ferry landings.

import { setDrawn, sharedLedger } from '../../game/labelDrawLedger';
import { clearCanvas2d } from '../../clearCanvas2d';
import { markerDuplicatePoiIds, type MarkedPlace } from '../../labels/labelDedupe';
import { framePhases } from '../framePhases';
import { LABEL_ROOT_CLASS } from '../../labels/labelStyle';
import { placeLabels, drawPlacedLabels, LabelPlacement, type LabelBox, type LabelCandidate, type LabelKind, type LabelPaint, type PlacedLabel } from '../../ownMap/labels';
import { OwnLabelFade, type DrawnLabel } from '../../ownMap/labelFade';
import { calmLabels, labelCalmFlag } from '../../ownMap/labelCalm';
import { neighbourhoodLabelVisible, poiLabelVisible, streetLabelVisible, type LabelContext } from '../../ownMap/labelPolicy';
import { interpolateStops, STREET_STYLE } from '../../ownMap/style';
import { toLocal, type Vec2 } from '../../ownMap/frame';
import { lineLength } from '../../ownMap/geometry';
import type { OverviewData, StreetClass } from '../../ownMap/overviewFormat';
import type { CameraFrame } from '../../ownMap/mapCamera';
import type { FpsLabelCaps } from '../fpsCamera';

const BUCKET = 500;
const cellKey = ([x, y]: readonly number[]) => `${Math.floor(x / BUCKET)},${Math.floor(y / BUCKET)}`;
/** Overview candidates kept once made (`entries`): several views' worth, so a rider turning round makes none again. */
const ENTRIES_KEPT = 4000;
const CLASS_LABEL_MINZOOM: Record<StreetClass, number> = { major: 12.5, secondary: 13.5, tertiary: 14.5, minor: 15.3, service: 16.8, cycle: 16.3, path: 17 };
const FONT = '"Helvetica Neue", Arial, sans-serif';
export const LABEL_PAINT: Record<LabelKind, LabelPaint> = {
  street: { font: s => `600 ${s}px ${FONT}`, fill: '#34424d', halo: 'rgba(255,255,255,.92)', haloWidth: 1.8 },
  water: { font: s => `italic 500 ${s}px ${FONT}`, fill: '#2f5f86', halo: 'rgba(236,244,250,.9)', haloWidth: 1.6 },
  poi: { font: s => `400 ${s}px ${FONT}`, fill: '#34424d', halo: 'rgba(255,255,255,.92)', haloWidth: 1.6 },
  hood: { font: s => `700 ${s}px ${FONT}`, fill: '#6D28D9', halo: 'rgba(255,255,255,.9)', haloWidth: 2 },
};
const fontSize = (kind: LabelKind, z: number) => Math.round(kind === 'hood' ? interpolateStops([[13, 11], [17, 16]], z)
  : kind === 'poi' ? interpolateStops([[16.5, 10], [18, 12]], z)
  : interpolateStops([[13, 10.5], [16, 12], [18, 14.5]], z));

export interface PointLabel {
  id: string; text: string; kind: LabelKind; lngLat: readonly [number, number]; priority: number; minZoom?: number;
  /** Other names of the same place (the Dutch name behind an English one): screened like `text`. */
  aliases?: readonly string[];
  /** Still named from the air (`aerialPoisOnly`): a signature landmark, not a shop or a café. */
  aerial?: boolean;
}

export class LabelLayer {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly advances = new Map<string, number>();
  /**
   * The overview's names (streets, then water, then neighbourhoods) by 500 m cell, as numbers: what `overviewEntry`
   * makes a candidate from when a draw first meets it. Holding a candidate with its points and its test for each of the
   * city's 50,000 named street pieces was 25 MB on a phone; a view meets a few hundred of them.
   */
  private readonly cells = new Map<string, number[]>();
  /** The overview candidates the last draws met; those out of view go once there are more than ENTRIES_KEPT. */
  private readonly entries = new Map<number, BucketEntry>();
  /**
   * Lazy policy (lane E5, #218; `?labelLazyPolicy=0` off): the buckets hold every named candidate with its spoiler test,
   * built once per overview/POI change; a policy change (an answer, a quiz, a learned street) only bumps `policyRev`,
   * and each candidate is tested when a draw first meets it in view, memoised per revision. The eager rebuild tested
   * all ~6,000 named streets and every POI in the frame the policy changed: 18 ms desktop, 64 ms on the iPhone
   * profile at 4x, on top of the policy itself, once per ride start and per answer.
   */
  readonly lazyPolicy: boolean;
  private policyRev = 0;
  private policyCtx: LabelContext | null = null;
  /**
   * Lazy policy: the POIs' own buckets (rebuilt alone when the POIs load mid-ride), and the overview's structure built
   * in idle slices after the overview arrives (all ~86,000 named street pieces: 246 ms in one frame on the iPhone
   * profile when it ran at the first draw), drained at once only if a draw needs it before it is done.
   */
  private readonly poiBuckets = new Map<string, BucketEntry[]>();
  private structureSteps: Generator<void, void, void> | null = null;
  private structureScheduled = false;
  /** Idle slices: `schedule(step)` runs `step` later (tests inject a manual one). */
  private readonly schedule: (step: () => void) => void;
  private data: OverviewData | null = null;
  private pois: PointLabel[] = [];
  private extra = new Map<string, PointLabel[]>();
  private ctxKey = '';
  /** Bumped on every input change (overview, POIs, game points, policy): the next draw places afresh. */
  private rev = 0;
  private drawnRev = -1;
  /** Camera pose of the last draw and of the last full placement, and the ids that won it. */
  private drawnPose: LabelPose | null = null;
  private fullPose: LabelPose | null = null;
  private fullAt = -Infinity;
  private winners = new Set<string>();
  private fullRev = -1;
  /** Full placements (all candidates) vs re-placements of the last winners; read by the perf probe. */
  readonly stats = { full: 0, winnersOnly: 0, skipped: 0, fullMs: 0, lastFullMs: 0, occluded: 0, betweenMs: 0, betweenSightlines: 0, candidates: 0, slicedFrames: 0, churn: 0, lastChurn: 0, replaceRounds: 0 };
  /** POI labels hidden behind nearer buildings (engine/labelOcclusion.ts); null tests nothing. */
  private occludedTest: ((c: LabelCandidate) => boolean) | null = null;
  /**
   * The aerial cap (lane R2-B #229, `?labelAerialCap=0`; set by the world view while rendererShared/aerialView.ts
   * isAerialView holds): candidates are collected only from the buckets within `maxDepth + distance` of the view
   * centre (a farther point lies deeper than placeLabels' maxDepth, so this drops nothing placement would keep), and
   * at most `count` of them by priority (the game's own points first) enter a full placement.
   */
  aerialCap: { count: number } | null = null;
  /**
   * The full placement's per-frame budget (lane R3-F #241, `?labelBudget=0` off; null = unbudgeted): a full placement
   * that runs past it stops with the winners so far and continues next frame (candidates in priority order, so the
   * set it settles on is the one an unbudgeted placement picks, a frame or two later); meanwhile the last winners are
   * re-placed as between full placements. Only without occlusion (the aerial view, `?labelOcclusion=0`): occlusion's
   * re-placement rounds stay in one frame.
   */
  placeBudgetMs: number | null = null;
  /**
   * From the air (lane R3-F #241, the user 2026-11-07 above Sarphatipark: "way fewer labels at this zoom, maybe almost
   * none"): map POIs are candidates only when marked `aerial` (signature landmarks); neighbourhood, water and street
   * names and the game's own points are unaffected. The world view sets it while isAerialView holds
   * (`?labelAerialPois=all` keeps every POI).
   */
  get aerialPoisOnly(): boolean { return this._aerialPoisOnly; }
  /**
   * From the air a neighbourhood name is placed once (lane R3-F #241): the overview gives Chassébuurt two anchors
   * ~560 m apart (a split polygon), and both landed in the user's frame. Of the anchors in view the last winner stays,
   * else the one nearest the view centre. Set with `aerialPoisOnly` (`?labelAerialPois=all` off).
   */
  hoodsOnce = false;
  /**
   * From the air at most this many map POIs compete (lane R3-F #241 follow-up, the user above Sarphatipark: "way fewer
   * labels at this zoom, maybe almost none"; the signature-landmark set alone still put 34 names in the far centre
   * band). Ranked by priority less AERIAL_POI_PER_M per metre from the view centre, so the landmarks near the
   * camera you would tap win over a far one with a higher score (the extract's prominence puts Boom Chicago at 344
   * over the Rijksmuseum at 309 and the Sarphatimonument at 231); the last winners rank AERIAL_POI_STICKY higher
   * when `sticky`. Neighbourhood, water and street names and the game's points are not capped. `null`: no cap.
   * The world view sets it while aerial (`?labelAerialPois=N` sets N, `?labelAerialPois=all` keeps every POI).
   */
  get aerialPoiMax(): number | null { return this._aerialPoiMax; }
  set aerialPoiMax(n: number | null) { if (n !== this._aerialPoiMax) { this._aerialPoiMax = n; this.rev++; } }
  private _aerialPoiMax: number | null = null;
  set aerialPoisOnly(on: boolean) { if (on !== this._aerialPoisOnly) { this._aerialPoisOnly = on; this.rev++; } }
  private _aerialPoisOnly = false;
  private aerialPoiIds = new Set<string>();
  /**
   * Sticky winners from the air (lane R3-F #241, the user 2026-11-07 over the Amstelkanaal: "the bouncing labels at
   * this zoom make it feel jankier"): at a full placement the last winners compete with STICKY_PRIORITY more, so a
   * label still on screen and still admitted keeps its place unless a challenger outranks it by that margin, and new
   * names fill the free room. Set by the world view while aerial (`?labelSticky=0` off).
   */
  sticky = false;
  /**
   * The first-person view's label caps (engine/fpsCamera.ts FPS_LABEL_CAPS; set by the world view while the eye is on
   * the rider, `?fpsLabels=0` off): street and water names placed only within `lineDepthM` of the eye, map POIs within
   * `poiDepthM`, at most `poiMax` of them, nearest first. Game points are exempt. null: the chase rules.
   */
  get fpsCaps(): FpsLabelCaps | null { return this._fpsCaps; }
  set fpsCaps(c: FpsLabelCaps | null) {
    const same = c === this._fpsCaps || (!!c && !!this._fpsCaps && c.lineDepthM === this._fpsCaps.lineDepthM && c.poiDepthM === this._fpsCaps.poiDepthM && c.poiMax === this._fpsCaps.poiMax);
    if (!same) { this._fpsCaps = c; this.fpsLines = new WeakMap(); this.rev++; }
  }
  private _fpsCaps: FpsLabelCaps | null = null;
  /** Street and water candidates with the first-person reach, one copy per candidate while the caps hold. */
  private fpsLines = new WeakMap<LabelCandidate, LabelCandidate>();
  /** First person: where each street/water name's centre stood (world, local metres), so it stays there (holdAt). */
  private readonly fpsHold = new Map<string, Vec2>();
  /** Calm frame (#161 lever 3, `?labelCalm=1`): at most six POI names, corridor first, none in the top third, shops within 150 m. */
  calm = labelCalmFlag();
  /** Line labels try only centres that can land on screen (ownMap/labels.ts; `?labelClipTries=0` off, lane R3-F #241). */
  clipTries = true;
  /** From the air while the camera moves (world view, with the budget): full placements at most this often, ms. */
  movingCadenceMs: number | null = null;
  /** A budgeted full placement still walking its candidates, with what it started from. */
  private pendingFull: { placement: LabelPlacement; candidates: LabelCandidate[]; rev: number; startedAt: number; frames: number } | null = null;
  /** Between full placements: sightlines per frame, and whether street and water names are re-tested (A/B knobs). */
  readonly between = { budget: OCCLUSION_PER_FRAME, lines: true };
  /** Copies of street and water names (instanceKeys) found hidden since the last full placement. */
  private readonly hiddenCopies = new Set<string>();
  /** Full placements test POI occlusion inside the placement walk (`?labelOcclusionInline=0`: re-place in rounds, as before). */
  occlusionInline = true;
  /** Next drawn POI winner to re-test between full placements. */
  private occlusionCursor = 0;
  setOcclusion(test: ((c: LabelCandidate) => boolean) | null, frontOf: ((id: string) => Vec2 | null) | null = null, lineTest: ((id: string, anchors: readonly Vec2[]) => boolean) | null = null): void {
    if (!test !== !this.occludedTest) { this.rev++; this.drawAt.clear(); }
    this.occludedTest = test; this.frontOf = test ? frontOf : null; this.lineTest = test ? lineTest : null;
  }
  /** Street and water names: hidden when a building stands between the eye and any of their anchors (start, middle, end). */
  private lineTest: ((id: string, anchors: readonly Vec2[]) => boolean) | null = null;
  /** Where a shown POI's frontage is (own-map local metres), from its last occlusion test. */
  private frontOf: ((id: string) => Vec2 | null) | null = null;
  /** POIs drawn at their visible frontage instead of the anchor (by id); refreshed whenever one is tested. */
  private readonly drawAt = new Map<string, Vec2>();
  /** Test one candidate (its own anchor); record where it is drawn. True when hidden; `moved` when the spot changed. */
  private testOcclusion(c: LabelCandidate): { hidden: boolean; moved: boolean } {
    const hidden = this.occludedTest!(c);
    const front = hidden ? null : this.frontOf?.(c.id) ?? null, prior = this.drawAt.get(c.id);
    if (front) this.drawAt.set(c.id, front); else this.drawAt.delete(c.id);
    const moved = !front !== !prior || (!!front && !!prior && Math.hypot(front[0] - prior[0], front[1] - prior[1]) > 0.5);
    return { hidden, moved };
  }
  /** The last placement's winners (hit tests, churn; the label-budget and policy tests read it). */
  placed: PlacedLabel[] = [];
  /**
   * Every label drawn in the last frame with its alpha (#288): the winners fading in or at full strength, then the
   * labels still fading out after losing their place. Specs read it (nothing under question may be among them) and the
   * label ledger records its names: a fading-out label counts as drawn until its alpha is 0.
   */
  drawn: DrawnLabel[] = [];
  /** Labels ease in and out over 300 ms (ownMap/labelFade.ts, `?labelFade=0` off: null). */
  fade: OwnLabelFade | null = new OwnLabelFade();
  /** Asks the host for another frame while a fade is under way with a still camera. */
  private readonly repaint: (() => void) | null;
  visible = true;
  zoom = 0;

  /**
   * The labels' DOM root, `.cr-map-labels` like the MapLibre overlay's (labels/labelOverlay.ts), so a check of "labels
   * hidden while paper covers the map" reads the same element under either engine. Inline geometry: the overlay's
   * stylesheet sizes its own root to zero (it positions each label), and the canvas here fills the view.
   */
  readonly root: HTMLElement;
  /** Menu, setup and loading paint paper over the map: nothing is drawn and the root is hidden (setCovered). */
  covered = false;

  constructor(container: HTMLElement, private readonly policy: () => LabelContext, options: { lazyPolicy?: boolean; schedule?: (step: () => void) => void; fade?: boolean; repaint?: () => void } = {}) {
    this.lazyPolicy = options.lazyPolicy ?? true;
    if (options.fade === false) this.fade = null;
    this.repaint = options.repaint ?? null;
    this.schedule = options.schedule ?? (step => { const g = globalThis as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }; if (g.requestIdleCallback) g.requestIdleCallback(step, { timeout: 200 }); else setTimeout(step, 0); });
    const doc = container.ownerDocument;
    this.root = doc.createElement('div');
    this.root.className = LABEL_ROOT_CLASS;
    this.root.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none';
    this.canvas = doc.createElement('canvas');
    this.canvas.className = 'engine-labels';
    this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    this.root.appendChild(this.canvas);
    container.appendChild(this.root);
    this.ctx = this.canvas.getContext('2d')!;
  }

  /** Paper over the map (labels/coveredState.ts): hide the root at once and draw nothing until uncovered. */
  setCovered(covered: boolean): boolean {
    if (covered === this.covered) return false;
    this.covered = covered;
    this.root.style.visibility = covered ? 'hidden' : '';
    this.rev++;
    return true;
  }

  setOverview(data: OverviewData): void {
    this.data = data; this.ctxKey = ''; this.rev++;
    this.cells.clear(); this.entries.clear();
    if (this.lazyPolicy) { this.structureSteps = this.indexOverview(null); this.scheduleStructure(); }
  }
  setPois(pois: PointLabel[]): void {
    this.pois = pois; this.poiById = new Map(pois.map(q => [q.id, q])); this.ctxKey = ''; this.rev++;
    this.aerialPoiIds = new Set(pois.filter(q => q.aerial).map(q => q.id));
    if (this.lazyPolicy) this.bucketPois(null);
  }
  /** One idle slice of the overview's structure (~4 ms), then the next. */
  private scheduleStructure(): void {
    if (this.structureScheduled || !this.structureSteps) return;
    this.structureScheduled = true;
    this.schedule(() => {
      this.structureScheduled = false;
      const steps = this.structureSteps;
      if (!steps) return;
      const t0 = performance.now();
      while (performance.now() - t0 < 4) if (steps.next().done) { this.structureSteps = null; this.rev++; return; }
      this.scheduleStructure();
    });
  }
  /** Overview structure finished (lazy policy); tests and the perf probe read it. */
  get structureReady(): boolean { return !this.structureSteps; }
  private poiById = new Map<string, PointLabel>();

  /**
   * The POI label drawn under a point (CSS px of the frame), as vector-map.js's label overlay answers a click: a drawn
   * label wins over the building under it, so a player who clicks a place's name gets that place's card on either
   * engine. The box is the one placement collided with (ownMap/labels.ts: text width x font size, 2 px padding).
   */
  hitTest(x: number, y: number): { id: string; landmarkId: string; name: string; lngLat: [number, number]; poi: true; featureTarget: null } | null {
    for (let i = this.placed.length - 1; i >= 0; i--) {
      const l = this.placed[i];
      if (l.kind !== 'poi' || l.glyphs || l.x === undefined || l.y === undefined) continue;
      const poi = this.poiById.get(l.id);
      if (!poi) continue;
      let w = 0;
      for (const ch of l.text) w += this.advance(ch, l.kind);
      const pad = 2;
      if (Math.abs(x - l.x) > w / 2 + pad || Math.abs(y - l.y) > l.size / 2 + pad) continue;
      return { id: poi.id, landmarkId: poi.id, name: poi.text, lngLat: [poi.lngLat[0], poi.lngLat[1]], poi: true, featureTarget: null };
    }
    return null;
  }
  /**
   * The places Free Ride has a marker pill on screen for (game/freeRideRuntime.ts): their map POI labels are not
   * drawn, so a place is named once (feedback 3d41abb5 Sexmuseum, a06617a3 The Movies; labels/labelDedupe.ts
   * markerDuplicatePoiIds). Recomputed only when the marked set changes.
   */
  setMarked(places: readonly MarkedPlace[]): void {
    const key = places.map(m => `${m.id}@${m.lng?.toFixed(5)},${m.lat?.toFixed(5)}`).sort().join('|');
    if (key === this.markedKey && this.markedPois === this.pois) return;
    this.markedKey = key; this.markedPois = this.pois;
    const next = places.length ? markerDuplicatePoiIds(this.pois, places) : new Set<string>();
    if (next.size === this.markedOut.size && [...next].every(id => this.markedOut.has(id))) return;
    this.markedOut = next; this.rev++;
  }
  private markedKey = '';
  private markedPois: PointLabel[] | null = null;
  /** Map POI ids a Free Ride marker names (setMarked). */
  markedOut: ReadonlySet<string> = new Set();
  /** Game point labels by group (answered street name, ferry landings). */
  /** The riding screen's cards, frame px (engine/hudBoxes.ts): no name is placed where one would cover it. */
  setTaken(boxes: readonly LabelBox[]): void {
    const key = boxes.join('|');
    if (key === this.takenKey) return;
    this.takenKey = key; this.taken = boxes; this.rev++;
  }
  private taken: readonly LabelBox[] = [];
  private takenKey = '';
  /** The occlusion footprints changed (labelOcclusion.ts reindexForLabels): the next draw is a full placement. */
  occlusionChanged(): void { this.rev++; }
  setPoints(group: string, points: PointLabel[]): void { this.extra.set(group, points); this.rev++; }

  /** Under the eager path (`?labelLazyPolicy=0`) only the names the policy admits now are indexed, and drawn untested. */
  private rebuild(ctx: LabelContext): void {
    this.cells.clear(); this.entries.clear();
    drain(this.indexOverview(ctx));
    this.bucketPois(ctx);
  }

  /** Number every named overview item into the cells its line passes, in slices (see `cells`). */
  private *indexOverview(ctx: LabelContext | null): Generator<void, void, void> {
    const d = this.data;
    if (!d) return;
    const index = (n: number, points: readonly Vec2[]) => {
      if (ctx && !this.overviewEntry(n, false)!.test!(ctx)) return;
      const keys: string[] = [];
      for (const p of points) { const k = cellKey(p); if (k !== keys[keys.length - 1] && !keys.includes(k)) keys.push(k); }
      for (const k of keys) { const l = this.cells.get(k); if (l) l.push(n); else this.cells.set(k, [n]); }
    };
    const streets = d.streets.length, water = d.waterLines.length;
    for (let i = 0; i < streets; i++) {
      if ((i & 255) === 255) yield;
      const s = d.streets.at(i)!;
      if (s.name) index(i, s.points);
    }
    for (let i = 0; i < water; i++) {
      if ((i & 255) === 255) yield;
      index(streets + i, d.waterLines.at(i)!.points);
    }
    d.hoods.forEach((h, i) => index(streets + water + i, [h.at]));
  }

  /**
   * Item `n` of the overview (indexOverview's numbering) as a candidate with its policy test, made when a draw first
   * meets it. Null while its class is not named at this zoom, so a view of the whole city makes only the big names.
   */
  private overviewEntry(n: number, keep = true): BucketEntry | null {
    const kept = this.entries.get(n);
    if (kept) return kept;
    const d = this.data!;
    let i = n, c: LabelCandidate, test: PolicyTest;
    if (i < d.streets.length) {
      const s = d.streets.at(i)!, minZoom = CLASS_LABEL_MINZOOM[s.cls];
      if (keep && (minZoom ?? 0) > this.zoom) return null;
      const path = s.points, mid = path[path.length >> 1], name = s.name;
      c = { id: `s${i}`, text: name, kind: 'street', priority: (STREET_STYLE[s.cls].order + 1) * 1000 + Math.min(999, lineLength(path) / 10), path, minZoom };
      test = q => streetLabelVisible(q, name, mid[0], mid[1]);
    } else if ((i -= d.streets.length) < d.waterLines.length) {
      const { name, points: path } = d.waterLines.at(i)!, mid = path[path.length >> 1], length = lineLength(path);
      c = { id: `w${i}`, text: name, kind: 'water', priority: 8000 + Math.min(999, length / 10), path, minZoom: length > 1500 ? 12.5 : 14.5 };
      test = q => streetLabelVisible(q, name, mid[0], mid[1]);
    } else {
      const h = d.hoods[i -= d.waterLines.length];
      c = { id: `h${i}`, text: h.name.toUpperCase(), kind: 'hood', priority: 9000, at: h.at, minZoom: 13, maxZoom: 18.5 };
      test = neighbourhoodLabelVisible;
    }
    // Eager: only admitted names are in the cells, so the draw has nothing left to test.
    const entry: BucketEntry = { c, test: keep && !this.lazyPolicy ? null : test, rev: -1, vis: true };
    if (keep) this.entries.set(n, entry);
    return entry;
  }

  /** The POIs by cell: with `ctx` only those the policy admits now, without it each with its test for the draw to run. */
  private bucketPois(ctx: LabelContext | null): void {
    this.poiBuckets.clear();
    for (const p of this.pois) {
      const test: PolicyTest = q => poiLabelVisible(q, p.text) && (p.aliases ?? []).every(a => poiLabelVisible(q, a));
      if (ctx && !test(ctx)) continue;
      const c: LabelCandidate = { id: p.id, text: p.text, kind: p.kind, priority: p.priority, at: toLocal(p.lngLat[0], p.lngLat[1]), minZoom: p.minZoom ?? 16.5 };
      const entry: BucketEntry = { c, test: ctx ? null : test, rev: -1, vis: true }, k = cellKey(c.at!), l = this.poiBuckets.get(k);
      if (l) l.push(entry); else this.poiBuckets.set(k, [entry]);
    }
  }

  private advance(ch: string, kind: LabelKind): number {
    const size = fontSize(kind, this.zoom);
    const key = `${kind}|${size}|${ch}`;
    let w = this.advances.get(key);
    if (w === undefined) { this.ctx.font = LABEL_PAINT[kind].font(size); w = this.ctx.measureText(ch).width + (kind === 'hood' ? size * 0.12 : 0); this.advances.set(key, w); }
    return w;
  }

  /** Sticky winners: the last full placement's winners compete with STICKY_PRIORITY more (game points excepted). */
  private stickied(list: LabelCandidate[]): LabelCandidate[] {
    if (!this.sticky || !this.winners.size) return list;
    return list.map(c => (this.winners.has(c.id) && c.priority < 1e6 ? { ...c, priority: c.priority + STICKY_PRIORITY } : c));
  }

  /**
   * Draw for this frame. `frame` is the camera in own-map local metres (cameraFrame of the local centre), `bounds`
   * the visible local box, `ratio` the canvas pixel ratio.
   */
  draw(frame: CameraFrame, bounds: readonly [number, number, number, number], zoom: number, ratio: number, project: (p: Vec2) => { x: number; y: number; depth: number }, pose?: LabelPose): void {
    const vp = frame.viewport;
    const w = Math.round(vp.width * ratio), h = Math.round(vp.height * ratio);
    let resized = false;
    if (this.canvas.width !== w) { this.canvas.width = w; resized = true; }
    if (this.canvas.height !== h) { this.canvas.height = h; resized = true; }
    const phases = framePhases();
    let pt = phases ? performance.now() : 0;
    const lap = (name: string) => { if (!phases) return; const t = performance.now(); phases.add(`labels: ${name}`, t - pt); pt = t; };
    const shows = this.visible && !this.covered;
    const policy = shows ? this.policy() : null;
    lap('policy');
    if (policy) {
      const key = `${policy.hiddenName}|${(policy.hiddenNames || []).join(',')}|${policy.quizQuiet}|${(policy as { revision?: unknown }).revision ?? ''}|${this.pois.length}|${!!this.data}`;
      if (key !== this.ctxKey) {
        this.ctxKey = key;
        // The name a question has just asked leaves at once, as before (the question is already open: no tell); every
        // other name the policy now withholds (the landmark approach's, #281) fades out like any other label.
        if (this.fade && policy.hiddenName) {
          const asked: LabelContext = { ...policy, hiddenNames: [], spoilerIndex: null, quizQuiet: false };
          this.fade.dropWhere(l => l.text === policy.hiddenName || !poiLabelVisible(asked, l.text));
        }
        if (!this.lazyPolicy) this.rebuild(policy);
        else {
          this.policyCtx = policy; this.policyRev++;
        }
        this.rev++;
      }
    }
    lap('rebuild');
    const rev = shows ? this.rev : -2;
    // A still camera and unchanged inputs: the canvas already holds this frame.
    // (A budgeted full placement still under way is finished first, still camera or not.)
    if (!resized && pose && this.drawnPose && rev === this.drawnRev && samePose(pose, this.drawnPose) && !this.pendingFull && !this.fade?.active) { this.stats.skipped++; return; }
    const priorPose = this.drawnPose;
    this.drawnRev = rev;
    this.drawnPose = pose ?? null;
    clearCanvas2d(this.ctx, w, h);
    this.placed = [];
    if (!shows) { this.drawn = []; this.fade?.clear(); setDrawn(sharedLedger(globalThis as never), 'engine', [], performance.now()); return; }
    // Which labels win only changes when the camera has moved enough (or every 400 ms while it creeps); in between
    // the last winners are re-placed at the new projection (cheap: a handful of labels, not every candidate).
    const now = performance.now();
    // From the air at pan speed (`movingCadenceMs`): every 800 ms instead of every ~24 px of travel.
    const panning = this.movingCadenceMs !== null && !!pose && !!priorPose && !samePose(pose, priorPose);
    let full = !pose || !this.fullPose || rev !== this.fullRev || (panning ? now - this.fullAt > this.movingCadenceMs! : movedEnough(pose, this.fullPose) || now - this.fullAt > 400);
    this.zoom = zoom;
    const seen = new Set<LabelCandidate>();
    // Never synchronously drain all 86,000 street pieces inside draw(): advance at most a 1.5 ms slice,
    // and let scheduleStructure() finish the rest across idle slices (bumping rev++ when done).
    if (this.structureSteps) {
      const s0 = performance.now();
      while (performance.now() - s0 < 1.5) if (this.structureSteps.next().done) { this.structureSteps = null; break; }
      if (this.structureSteps && !this.structureScheduled) this.scheduleStructure();
    }
    const cap = this.aerialCap && pose ? this.aerialCap : null;
    const reach = cap ? frame.distance * 5 : 0;
    const bx0 = cap ? Math.max(bounds[0], pose![0] - reach) : bounds[0], bx1 = cap ? Math.min(bounds[2], pose![0] + reach) : bounds[2];
    const by0 = cap ? Math.max(bounds[1], pose![1] - reach) : bounds[1], by1 = cap ? Math.min(bounds[3], pose![1] + reach) : bounds[3];
    const met = new Set<number>();
    const meet = (e: BucketEntry) => {
      const c = e.c;
      if (!((c.minZoom ?? 0) <= zoom && zoom < (c.maxZoom ?? 99))) return;
      if (this._aerialPoisOnly && c.kind === 'poi' && !this.aerialPoiIds.has(c.id)) return;
      if (c.kind === 'poi' && this.markedOut.has(c.id)) return;
      if (e.test) { if (e.rev !== this.policyRev) { e.rev = this.policyRev; e.vis = e.test(this.policyCtx!); } if (!e.vis) return; }
      seen.add(c);
    };
    for (let x = Math.floor(bx0 / BUCKET); x <= Math.floor(bx1 / BUCKET); x++)
      for (let y = Math.floor(by0 / BUCKET); y <= Math.floor(by1 / BUCKET); y++) {
        const k = `${x},${y}`;
        for (const n of this.cells.get(k) ?? []) { met.add(n); const e = this.overviewEntry(n); if (e) meet(e); }
        for (const e of this.poiBuckets.get(k) ?? []) meet(e);
      }
    if (this.entries.size > ENTRIES_KEPT) for (const n of this.entries.keys()) if (!met.has(n)) this.entries.delete(n);
    if (this.hoodsOnce && pose) {
      const keep = new Map<string, LabelCandidate>();
      const d = (c: LabelCandidate) => (c.at ? Math.hypot(c.at[0] - pose[0], c.at[1] - pose[1]) : Infinity);
      for (const c of seen) {
        if (c.kind !== 'hood') continue;
        const k = keep.get(c.text);
        if (!k || (this.winners.has(c.id) && !this.winners.has(k.id)) || (this.winners.has(c.id) === this.winners.has(k.id) && d(c) < d(k))) keep.set(c.text, c);
      }
      for (const c of [...seen]) if (c.kind === 'hood' && keep.get(c.text) !== c) seen.delete(c);
    }
    if (this._aerialPoiMax !== null && pose) {
      const pois = [...seen].filter(c => c.kind === 'poi');
      if (pois.length > this._aerialPoiMax) {
        for (const c of rankAerialPois(pois, pose, this.sticky ? this.winners : null).slice(this._aerialPoiMax)) seen.delete(c);
      }
    }
    if (this._fpsCaps) {
      // Eye level: names past the cross street ahead and POIs along the far horizon only clutter the corridor.
      const caps = this._fpsCaps, ex = frame.eye[0], ey = frame.eye[1];
      const pois: Array<{ c: LabelCandidate; d: number }> = [];
      for (const c of [...seen]) {
        if (c.kind === 'poi') {
          const d = c.at ? Math.hypot(c.at[0] - ex, c.at[1] - ey) : Infinity;
          seen.delete(c);
          if (d <= caps.poiDepthM) pois.push({ c, d });
        } else if (c.kind === 'street' || c.kind === 'water') {
          let capped = this.fpsLines.get(c);
          if (!capped) { capped = { ...c, maxDepth: caps.lineDepthM }; this.fpsLines.set(c, capped); }
          const hold = fpsHoldOn() ? this.fpsHold.get(c.id) : undefined;
          seen.delete(c); seen.add(hold ? { ...capped, holdAt: hold } : capped);
        }
      }
      pois.sort((a, b) => a.d - b.d || (a.c.id < b.c.id ? -1 : a.c.id > b.c.id ? 1 : 0));
      for (const { c } of pois.slice(0, caps.poiMax)) seen.add({ ...c, maxDepth: caps.poiDepthM });
    }
    // Game point labels always compete first (priority above every map label).
    for (const points of this.extra.values()) for (const p of points) seen.add({ id: p.id, text: p.text, kind: p.kind, priority: 1e6 + p.priority, at: toLocal(p.lngLat[0], p.lngLat[1]), minZoom: p.minZoom ?? 0 });
    const options = {
      project, width: vp.width, height: vp.height, zoom, taken: this.taken,
      advance: (ch: string, kind: LabelCandidate['kind']) => this.advance(ch, kind), fontSize, maxDepth: frame.distance * 4,
      // First person: a name once in view (feedback of 2026-12-19, Korte Prinsengracht drawn four times along one quay,
      // street and canal). 260 px apart is a map's spacing; at eye level 45 m of quay spans the whole screen.
      repeatDistance: this._fpsCaps && fpsHoldOn() ? Infinity : 260, clipTries: this.clipTries, centres: !!this._fpsCaps && fpsHoldOn(),
    };
    // Budgeted (aerial, or street-level with inline occlusion): a full placement is started, or a pending one
    // continued, in slices of `placeBudgetMs` while re-projecting previous winners smoothly in between.
    const budgeted = this.placeBudgetMs !== null && (!this.occludedTest || this.occlusionInline) && !!pose;
    if (!budgeted || (this.pendingFull && this.pendingFull.rev !== rev)) this.pendingFull = null;
    let sliced: { placement: LabelPlacement; candidates: LabelCandidate[]; startedAt: number; frames: number; tested?: Set<string>; hidden?: Set<string> } | null = null;
    const shifted = (list: LabelCandidate[]) => list.map(c => { const at = this.drawAt.get(c.id); return at && c.at ? { ...c, at } : c; });
    if (budgeted && (full || this.pendingFull)) {
      if (!this.pendingFull) {
        let all = this.stickied([...seen]);
        this.stats.candidates = all.length;
        if (cap && all.length > cap.count) all = all.sort((a, b) => b.priority - a.priority).slice(0, cap.count);
        const origMap = new Map(all.map(c => [c.id, c] as const));
        const sliceTested = new Set<string>(), sliceHidden = new Set<string>();
        const sliceOpts = this.occludedTest && this.occlusionInline
          ? { ...options, admit: (c: LabelCandidate) => {
              const o = origMap.get(c.id);
              if (!o || o.priority >= 1e6 || o.kind !== 'poi' || !o.at || sliceTested.has(o.id)) return true;
              sliceTested.add(o.id);
              if (this.testOcclusion(o).hidden) { sliceHidden.add(o.id); return false; }
              return this.drawAt.get(o.id) ?? o.at;
            } }
          : options;
        this.pendingFull = { placement: new LabelPlacement(this.occludedTest ? shifted(all) : all, sliceOpts), candidates: all, rev, startedAt: now, frames: 0, tested: sliceTested, hidden: sliceHidden } as any;
      }
      const pf = this.pendingFull as any;
      pf.frames++;
      lap('collect (full)');
      if (pf.placement.step(now + this.placeBudgetMs!)) { this.pendingFull = null; sliced = pf; full = true; }
      else { full = false; this.stats.slicedFrames++; }
      lap(full ? 'place (full)' : 'place (sliced)');
    }
    let candidates = full && !sliced ? this.stickied([...seen]) : sliced ? sliced.candidates : [...seen].filter(c => this.winners.has(c.id));
    if (!sliced && !(budgeted && !full && this.pendingFull)) this.stats.candidates = candidates.length;
    if (cap && full && !sliced && candidates.length > cap.count) candidates = candidates.sort((a, b) => b.priority - a.priority).slice(0, cap.count);
    const original = new Map(candidates.map(c => [c.id, c] as const));
    // POIs tested for occlusion in this full placement, and those found hidden.
    const tested = sliced?.tested ?? new Set<string>(), hidden = sliced?.hidden ?? new Set<string>();
    if (!sliced) lap(full ? 'collect (full)' : 'collect');
    if (sliced) {
      // Finished in its first frame: exactly the unbudgeted result. Over several frames: its winners, placed at this
      // frame's camera (the walk projected each slice at its own frame's camera).
      if (sliced.frames === 1) this.placed = sliced.placement.out;
      else { const won = new Set(sliced.placement.out.map(l => l.id)); const winList = candidates.filter(c => won.has(c.id)); this.placed = placeLabels(this.occludedTest ? shifted(winList) : winList, options); }
      lap('place (full, sliced)');
    } else if (full && this.occludedTest && this.occlusionInline) {
      // Occlusion inside the walk: a POI that has room is tested before it is placed, so a hidden one leaves its room
      // to the next candidate in the same walk instead of costing a re-placement of every candidate (up to
      // OCCLUSION_ROUNDS of them: 13-18 % of label-place in the 2026-11-30 recorder runs). The same tests (each POI that
      // would win, once per full placement) and the walk's fixed point, which the rounds approached.
      this.placed = placeLabels(shifted(candidates), { ...options, admit: c => {
        const o = original.get(c.id);
        if (!o || o.priority >= 1e6 || o.kind !== 'poi' || !o.at || tested.has(o.id)) return true;
        tested.add(o.id);
        if (this.testOcclusion(o).hidden) { hidden.add(o.id); return false; }
        return this.drawAt.get(o.id) ?? o.at;
      } });
      lap('place (full, occlusion inline)');
    } else {
      this.placed = placeLabels(this.occludedTest ? shifted(candidates) : candidates, options);
      lap(full ? 'place (full)' : 'place');
    }
    // Occlusion (full placements only): test the POIs that won, drop the hidden ones and place again, so the tests
    // cost a few dozen sightlines, not every candidate in view. Only POI points from the map are tested: the
    // game's own points (priority >= 1e6: the answered street, ferry landings, the destination) and the draped
    // street, water and neighbourhood names are exempt.
    let occluded = 0, occludedCopies = 0;
    if (full && this.occludedTest) {
      this.hiddenCopies.clear();
      for (let round = 0; ; round++) {
        let dropped = 0, moved = 0;
        // A long street or canal is placed several times under one id (repeatDistance): each copy is tested on its own
        // anchors and a hidden copy is dropped alone; the name is not withdrawn from its other, visible copies.
        const keys = instanceKeys(this.placed);
        const hiddenCopies = new Set<PlacedLabel>();
        for (const l of this.placed) {
          const c = original.get(l.id);
          if (!c || c.priority >= 1e6) continue;
          if ((c.kind === 'street' || c.kind === 'water') && l.anchors && this.lineTest) {
            if (this.lineTest(keys.get(l)!, l.anchors)) hiddenCopies.add(l);
            continue;
          }
          if (tested.has(c.id)) continue;
          if (c.kind !== 'poi' || !c.at) continue;
          tested.add(c.id);
          const r = this.testOcclusion(c);
          if (r.hidden) { hidden.add(c.id); dropped++; } else if (r.moved) moved++;
        }
        if (hiddenCopies.size) { this.placed = this.placed.filter(l => !hiddenCopies.has(l)); occludedCopies += hiddenCopies.size; }
        if (!dropped && !moved) break;
        // Out of rounds: drop the hidden newcomers without filling their places.
        if (round === OCCLUSION_ROUNDS) { this.placed = this.placed.filter(l => !hidden.has(l.id)); break; }
        candidates = candidates.filter(c => !hidden.has(c.id));
        const tr = phases ? performance.now() : 0;
        this.placed = placeLabels(shifted(candidates), options);
        if (phases) phases.add('labels: occlusion re-place (inside occlusion)', performance.now() - tr);
        this.stats.replaceRounds++;
      }
      occluded = hidden.size + occludedCopies;
    } else if (!full && this.occludedTest) {
      // Between full placements the camera still moves (up to 400 ms, or 24 px / 2°): re-test a few of the drawn
      // winners per frame, in turn, and drop one that went behind a building since (the next full pass re-tests it
      // and may place another in its room). POIs cost one sightline, street and water names one per anchor; the
      // frame spends up to OCCLUSION_PER_FRAME sightlines. The tests' own hysteresis keeps an edge label from blinking.
      const t0 = performance.now();
      const due = this.placed.filter(l => {
        const c = original.get(l.id);
        if (!c || c.priority >= 1e6) return false;
        return (c.kind === 'poi' && !!c.at) || (this.between.lines && (c.kind === 'street' || c.kind === 'water') && !!l.anchors?.length && !!this.lineTest);
      });
      const keys = instanceKeys(this.placed);
      let spent = 0, k = 0;
      for (; k < due.length && spent < this.between.budget; k++) {
        const l = due[(this.occlusionCursor + k) % due.length], c = original.get(l.id)!;
        if (c.kind === 'poi') {
          spent++;
          // Hidden: dropped now. A frontage that moved is drawn there from the next full placement (no re-place here).
          if (this.testOcclusion(c).hidden) this.winners.delete(l.id);
        } else {
          spent += l.anchors!.length;
          const key = keys.get(l)!;
          if (this.lineTest!(key, l.anchors!)) this.hiddenCopies.add(key); else this.hiddenCopies.delete(key);
        }
      }
      this.occlusionCursor = due.length ? (this.occlusionCursor + k) % due.length : 0;
      this.stats.betweenMs += performance.now() - t0; this.stats.betweenSightlines += spent;
      if (due.length) this.placed = this.placed.filter(l => this.winners.has(l.id) && !this.hiddenCopies.has(keys.get(l)!));
    }
    lap(full ? 'occlusion (full)' : 'occlusion (between)');
    // Label budget (#161 lever 3, `?labelCalm=1`): thin the POI winners before they are recorded as winners.
    // At street/chase level (not aerial), bound both the `beyond` top-up and landmarks so far-horizon buildings
    // don't keep POI labels on screen (feedback 7161d204).
    if (this.calm) {
      this.placed = calmLabels(this.placed, {
        width: vp.width, height: vp.height,
        distanceOf: l => { const at = original.get(l.id)?.at, t = frame.target; return at && t ? Math.hypot(at[0] - t[0], at[1] - t[1]) : null; },
        isLandmark: l => this.aerialPoiIds.has(l.id),
        isGamePoint: l => (original.get(l.id)?.priority ?? 0) >= 1e6,
        ...(this._aerialPoisOnly ? {} : { maxBeyondM: 250, landmarkMaxM: 320 }),
      });
    }
    if (full) {
      const ms = performance.now() - now;
      this.stats.fullMs += ms; this.stats.lastFullMs = ms; this.stats.occluded = occluded;
      this.fullPose = pose ?? null; this.fullAt = sliced ? sliced.startedAt : now; this.fullRev = rev;
      const next = new Set(this.placed.map(l => l.id));
      // Churn: names that came or went between consecutive full placements (the "bouncing" the user saw from the air).
      let churn = 0;
      for (const id of next) if (!this.winners.has(id)) churn++;
      for (const id of this.winners) if (!next.has(id)) churn++;
      this.stats.churn += churn; this.stats.lastChurn = churn;
      this.winners = next;
      this.stats.full++;
    } else this.stats.winnersOnly++;
    if (this._fpsCaps && fpsHoldOn()) {
      if (this.fpsHold.size > 400) this.fpsHold.clear();
      for (const l of this.placed) if ((l.kind === 'street' || l.kind === 'water') && l.centreAt) this.fpsHold.set(l.id, l.centreAt);
    }
    // The fade (#288): winners ease in, losers ease out where their anchors now project.
    if (this.fade) {
      const anchorOf = (l: PlacedLabel): Vec2 | null => l.anchors?.[1] ?? this.drawAt.get(l.id) ?? original.get(l.id)?.at ?? null;
      this.drawn = this.fade.update(this.placed, now, anchorOf, project);
    } else this.drawn = this.placed.map(l => ({ ...l, alpha: 1 }));
    lap('fade');
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawPlacedLabels(this.ctx, this.drawn, LABEL_PAINT);
    // The label-draw ledger (#281): the landmark question never asks about a name drawn in the last 30 s; a label still
    // fading out is drawn.
    setDrawn(sharedLedger(globalThis as never), 'engine', this.drawn.map(l => l.text), performance.now());
    lap('paint');
    if (this.fade?.active) this.repaint?.();
  }
}

/**
 * `?fpsHold=0` (or `window.__canalRecallFpsHold = false`) off: first-person street and water names are drawn once in
 * view and stay on the world point they were first placed on (feedback of 2026-12-19, Korte Prinsengracht).
 */
export function fpsHoldOn(): boolean {
  const g = globalThis as { __canalRecallFpsHold?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallFpsHold === 'boolean') return g.__canalRecallFpsHold;
  try { return new URLSearchParams(g.location?.search ?? '').get('fpsHold') !== '0'; } catch { return true; }
}

type PolicyTest = (ctx: LabelContext) => boolean;
const drain = (steps: Generator<void, void, void>): void => { while (!steps.next().done) { /* run to the end */ } };
/** A bucketed candidate; `test` (lazy policy) admits it under the policy in force, memoised as `vis` for `rev`. */
interface BucketEntry { readonly c: LabelCandidate; readonly test: PolicyTest | null; rev: number; vis: boolean }

/** The camera in own-map local metres: centre x, y, zoom, bearing and pitch (degrees). */
export type LabelPose = readonly [number, number, number, number, number];

/**
 * The margin a challenger needs to take a sticky winner's place: more than a street's length term (0-999), less than
 * a class step between a minor street and a neighbourhood name (streets 1,000-8,999, water 8,000+, hoods 9,000).
 */
export const STICKY_PRIORITY = 1500;
/** Map POIs from the air (labelLayer aerialPoiMax): the most that compete, lane R3-F #241 follow-up. */
export const AERIAL_POI_MAX = 10;
/** Priority a POI loses per metre from the view centre in the aerial cap's ranking (1 km = 100 prominence points). */
export const AERIAL_POI_PER_M = 0.1;
/** The last winners' head start in the aerial cap's ranking (as if 500 m nearer), so the capped set does not flicker. */
export const AERIAL_POI_STICKY = 50;

/** The aerial cap's ranking (labelLayer aerialPoiMax): priority less distance, winners ahead by AERIAL_POI_STICKY. */
export function rankAerialPois(pois: LabelCandidate[], pose: readonly number[], winners: ReadonlySet<string> | null): LabelCandidate[] {
  const score = new Map(pois.map(c => [c, c.priority - (c.at ? Math.hypot(c.at[0] - pose[0], c.at[1] - pose[1]) : Infinity) * AERIAL_POI_PER_M
    + (winners?.has(c.id) ? AERIAL_POI_STICKY : 0)] as const));
  return [...pois].sort((a, b) => score.get(b)! - score.get(a)! || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
/** Re-placements after dropping occluded winners; newcomers hidden after the last one are dropped, not replaced. */
const OCCLUSION_ROUNDS = 3;
/** Sightlines spent per frame re-testing drawn winners between full placements (a sightline is ~10-30 us). */
const OCCLUSION_PER_FRAME = 8;

/**
 * A key per placed copy of a name: the id, then its order among the copies of that id (`s12@0`, `s12@1`). Line
 * occlusion keeps its hysteresis per copy under this key.
 */
export function instanceKeys(placed: readonly PlacedLabel[]): Map<PlacedLabel, string> {
  const n = new Map<string, number>(), out = new Map<PlacedLabel, string>();
  for (const l of placed) { const k = n.get(l.id) ?? 0; n.set(l.id, k + 1); out.set(l, `${l.id}@${k}`); }
  return out;
}

export function samePose(a: LabelPose, b: LabelPose): boolean {
  return Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) < 0.01 && Math.abs(a[2] - b[2]) < 1e-4 && Math.abs(a[3] - b[3]) < 0.01 && Math.abs(a[4] - b[4]) < 0.01;
}

/** Far enough to re-run the full placement: ~24 px of travel at the zoom, 0.1 zoom, or 2° of bearing or pitch. */
export function movedEnough(a: LabelPose, b: LabelPose): boolean {
  const metresPerPx = 156543.03 * Math.cos(52.37 * Math.PI / 180) / 2 ** a[2];
  const bearing = Math.abs(((a[3] - b[3] + 540) % 360) - 180);
  return Math.hypot(a[0] - b[0], a[1] - b[1]) > 24 * metresPerPx || Math.abs(a[2] - b[2]) > 0.1 || bearing > 2 || Math.abs(a[4] - b[4]) > 2;
}
