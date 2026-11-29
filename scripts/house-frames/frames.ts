/**
 * house:frames (lane H10, #358): the game's first-person camera where a street panorama was taken, its frame beside the
 * panorama cut to the same pose, the BAG wall outline drawn on both, and advisory flags. Builder lanes are accepted on
 * these pairs (docs/house-line.md §7).
 *
 * Node does the panorama side (pick, pose, cut, checks, sheets); tests/e2e/house-frames.spec.ts drives one game page
 * for the whole list through /tmp/canal-pw.sh. Why a spec and not a bare chromium script: the spec reuses helpers.ts
 * (openRoute, settleWorld, BUNDLES_DIR/WORLD_DIR) and playwright.config.ts's dev-server handling on PW_PORT, so the
 * frames are taken exactly as every other ride frame is.
 */
import './env.ts';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import sharp from 'sharp';
import { cachedJson, findPands, lngLatToRd, loadRoads, nearestOnSeg, neighbourhood, normId, pointInRing, type Footprint } from '../pand-reference/core.ts';
import { exposedWalls, FACADE_WINDOW, listPanos, pickWall, rankPanos, type PanoPick, type Wall } from '../pand-reference/select.ts';
import { recencyComparator, stalePhotoNote, yearsNewestFirst } from '../panoramas/pick.ts';
import { isLeaf } from '../../src/canalRecall/buildingRecipe/measureFacade.ts';
import { aimPose, fpsFor, frameFor, gridConvergenceDeg, hfovDeg, wallOutline, wallPoint, CROWN_EXTRA_M, FRAME_H, FRAME_W, type FramePose, type WallQuad } from './pose.ts';
import { cutPerspective, loadEquirect, type PanoSize, type Rgb8 } from './photo.ts';
import { wallChange, wallLab, WALL_SAME_PCT } from './analyse.ts';
import { bare, edgeOffsets, engineWorld, flagsFor, WORLD_LIVE_WARNING, measureHalf, openingsNote, pickSamples, relativeColour, readPicks, skyline, skylineMedian, type EdgeRead, type Hit, type PickSample } from './analyse.ts';
import { isPartFeatureId, PART_PREFIX } from '../../src/canalRecall/landmarks/pandParts.ts';
import { cameraCaption, engineOf, parseRule10, worldOf, FLAGS_ONLY, type Rule10 } from './rule10.ts';
import { asPlayedCaption, asPlayedFor, likenessCaption, likenessJobPose, pickLikeness, rule10Pins, rule10Sheets, writeLikenessPhoto, type LikenessPrep, type Rule10Job, type SheetRow } from './rule10Frames.ts';

export const HELP = `npm run house:frames -- <input> [flags]

Puts the game's first-person camera where a street panorama was taken, looking where the panorama looks, renders the
frame and sets it beside the panorama cut to the same heading, pitch and field of view. The BAG wall outline is drawn on
both halves; its distance from the photo's facade edges is the alignment check. Advisory flags go on the caption.

Input (one of)
  --pands <id,id>        BAG pand ids (16 digits, with or without NL.IMBAG.Pand.)
  --face <id>            a block face (scripts/block-face/faces/<id>/intent.json houses[].pandId)
  --buurt <code>         every pand of a CBS buurt (AB07, BU0363AB07 or the name; house-crops/buurt.ts); use --max
  --list <file.json>     ["id", ...] or [{"pandId": "id", "bearing": 90, "at": [lng, lat], "key": "name"}, ...]
                         (bearing: prefer the wall facing it; at: the wall nearest this point, facing within 40 deg
                         of bearing; key: the output folder, for several walls of one pand;
                         notPanos: ["panoId", ...] skips those captures (re-pick a pose flagged otherBuilding;
                         "MISSION_*" skips a whole mission, e.g. one whose positions are metres off);
                         maxDistM: this entry's --max-dist (a canal front from the far quay, a narrow street at 35 m);
                         chord: [[lng, lat], [lng, lat]], the wall's two end points, for a front stepped in edges under 3 m
                         that the exposed-wall rule drops: Nassaukade 146, 0363100012160704;
                         pano: "panoId", use that capture when it is in range)
                         Pinned poses: a pand in scripts/house-line/benchmark/eyeball-poses.json (the eyeball set) takes
                         its pinned pano and notPanos under --list and --pands; --no-pinned-poses ignores the file

Flags
  --year <yyyy>          only panoramas of that mission year
  --season winter|any    winter: Nov-Mar captures first (bare trees); default any
  --prefer-obliquity <deg>  after the season, captures whose pose fits the whole wall (not clipped), then those that see
                         the wall within <deg> of square, squarest first (the belt rule: winter, then under 30 deg; 45 deg
                         and more only as a second view); default off
  --square              the square slot: the lowest-obliquity capture in range, clipped crown or not; prints "no square
                         exists" (caption and console) when it is over 30 deg (or --prefer-obliquity)
  --max-dist <m>         panoramas up to <m> from the wall (default 35); 60 reaches across a canal, with --prefer-obliquity
                         a capture that fits the whole wall wins over a nearer clipped one
  --query '<q>'          game query; ?engine=own&cam=fps is added. Before/after of a spec change: '?world=live&houseSpecs=0'
                         vs '?world=live' (the baked world-v1 cells carry the specs already, so houseSpecs=0 alone
                         changes nothing), or a staged world through WORLD_DIR / BUNDLES_DIR (tests/e2e/helpers.ts)
  --label before|after   written on the caption and into pose.json
  --out <dir>            default artifacts/house-frames/<label or 'run'>
  --pano-size small|medium|full   panorama used for the cut (default medium, 4000 px)
  --bearing <deg>        prefer the wall facing this bearing (+-50 deg) for every pand
  --max <n>              at most n pands (after the input order)
  --reopen-every <n>     re-open the game page after n poses (default 40; it also re-opens after a crash)
  --before <dir>         a before/after: compare each game frame with <dir>/<key>/game.png (an earlier run of the same
                         list) on the target wall. pose.json gets compare {pct of target-wall pixels changed (OKLab
                         distance > 0.02), meanDE, wall OKLab L/C/hue before, after and photo, what the page decorated
                         the pand with in each run}; <out>/<key>/triple.jpg sets photo | before | after side by side;
                         a pair under 2 % changed is flagged sameAsBefore and printed as a WARNING: the flag compared
                         did not reach the pixels (a baked world, a flag the mesh worker never sees, a guard holding the
                         pand), and the pair proves nothing. With --lists, each list's before is <dir>/<basename of out>.
  --prep-only            pick, pose and cut, write <out>/job.json, no browser
  --post-only            redo the checks, pairs and sheets from <out> (after a browser run)
  --lists <a.json:outA,b.json:outB>
                         batch: several --list files in one browser session (one queue slot, one page, one dev
                         server); each list's pairs, sheets and summary go to its own out dir, exactly as a separate
                         --list run would write them (the page re-opens at each list, so frames match a separate
                         run). The batch job is <first out>/batch-job.json. Other flags apply
                         to every list; --out is ignored. <list.json>:<out>@<query> adds a query for that list only
                         (joined to --query with &): one batch frames a flag's settings side by side
  --reuse-photos         take the pick, pose and photo cut from the cache when this entry was framed before with the
                         same flags and the same frames/pose/photo code (a before/after re-run renders only game
                         frames). Every run writes the cache: HOUSE_FRAMES_CACHE, default the main checkout's
                         .cache/house-frames (prep/<entry hash>.json, photos/<pose hash>.jpg)
  HOUSE_FRAMES_PROJECT=iphone (env) shoots the game half on the iPhone Playwright project (default desktop).
  --help

Per pand: <out>/<pand>/{photo.jpg, game.png, pair.jpg, pose.json}; per 6 pairs: <out>/contact-N.jpg; <out>/summary.json.

Pose: the street wall is pand-reference/select.ts pickWall; the panorama rankPanos (5-35 m, obliquity <= 55 deg),
RECENCY FIRST (scripts/panoramas/pick.ts: the newest mission year with a capture within 40 deg wins; winter and low
foliage only choose between the newest two years); an older capture than the newest usable year is printed as
STALE ("photo 2019, newest 2025") on the caption, the console and pose.json years; a 2000 px pre-pass rejects sun glare (> 12 % of the frame 0-20 deg below the
horizon blown out) and a washed-out wall (> 30 % bright and colourless where another year reads 25 % less: scaffold sheeting,
overexposure; a white front is kept), then lowest foliage on the wall, then rank. The camera
stands at the panorama's position at its eye height (2.44 m over the ground, lensFor's datum), heads at the wall centre,
looks 5-30 deg down (the game camera cannot look up: MAX_PITCH_DEG 85) and opens its vertical FOV (45-120 deg) until the
wall and 1.5 m above it fit; a wall too tall for 120 deg is listed as clipped.

Browser: tests/e2e/house-frames.spec.ts through /tmp/canal-pw.sh (CANAL_PW overrides) on PW_PORT (default:
.worktree-port); never wrap house:frames in canal-pw.sh yourself (it takes its own slot). One page: open
the route once; per pose teleport, hand the engine the pose (the view's solveFps is replaced on the live instance; no
src/ change), settleWorld, hide the HUD, screenshot, pick the wall's surfaces (inspectBuilding).

Checks (pose.json)
  edges        photo and game: the facade's vertical ends and crown line against the projected outline, % of the
               width (a consistent-gradient search +-6 %); 'found' when the edge stands 1.8x over its window
  picks        the game's surfaces at 35 wall points and 14 over the crown: this pand, its cover model, another
               building, or sky/ground; 'drew' names the model or path (generic houses pick as footprint prisms)
  skyline      per column over the wall, where each half's sky ends (m on the wall plane); medians vs the crown line
  openings     photo and game counts (H2d houseLine profile), advisory only: a 'possible blank wall' note where the game
               reads <= 1 and the photo >= 3; no flag until checked against the H5h hand counts
  flags        missing (>= 50 % sky or
               ground), other building (>= 50 % another building or model), roof offset (the game's skyline > 1 m from the crown line
               where the photo's is within 1 m; or a model drawn >= 1.2 m over it on 2 of 7 columns), wall colour (the pand's wall L over its two neighbours' in the same
               half, photo vs game: an inversion across 1.0 (each side > 10 % from it) fires, else |ln ratio| > 0.35; one strip is used when only one
               reads (the caption says which), 'no ref' when none does; the picks must say the wall is this pand's).
               --post-only re-runs every check and flag on an existing frame dir (prepared.json + the frames)

Rule 10: acceptance frames at the detail a player sees (docs/house-line.md §7 "Rule 10"). Without these flags the
run is exactly the old run. With them the wide pano-lens pairs above are still made, for the flags only, and say so.
  --rule10               --likeness and --as-played
  --likeness             per pand: first person at 72 deg (the game's lens, never widened), 1440 x 900 css at --dpr,
                         pitched to hold the whole front and crown: the game cannot look up, so a front too tall for the
                         lowest look-down is held by raising the window (a shift lens: a taller frame at the same focal,
                         the top 900 rows kept; the photo is cut from the same frame). Capture: across the water first
                         (a canal-side house from the far bank: the sight line crosses a water.json centreline), else the
                         pair's own, else the nearest one farther back that holds the front, up to --likeness-max-dist.
                         <key>/likeness-photo.jpg (the panorama cut to the window) and <key>/likeness.png (the game)
  --as-played            per list: one frame on the default engine (unless --query names one) with the default chase
                         camera at --dpr, the rider --as-played-back m before the row's near end riding along it, the
                         fronts on the right: <out>/as-played.png
  --dpr <n>              pixel ratio of likeness and as-played frames (default 2, the user's Mac)
  --likeness-trees hide|show   likeness frames draw without trees (?trees3d=0; default hide): game trees stand in front of
                         fronts the winter photo shows bare. As-played frames always keep them
  --likeness-max-dist <m>  how far the likeness search reaches (default 70)
  --as-played-back <m>   default 15
  --no-far-bank          do not prefer a capture across the water
  Sheets: <out>/rule10-N.jpg, three columns (photo | today | candidate), panels 720 x 450; with --before <dir> today is
  that run's frames and candidate this run's; without, today is this run. Captions name camera, FOV, pixel ratio,
  engine and world.

Review: docs/house-line.md §7. Builders are accepted on these pairs, read by opus or a human.
`;

export type Entry = { id: string; key?: string; bearing?: number; at?: [number, number]; chord?: [[number, number], [number, number]]; notPanos?: string[]; maxDistM?: number; pano?: string;
  /** Resolved by `pieceOf`: the landmark drawing this entry's piece of a split pand (src/canalRecall/landmarks/pandParts.ts). */
  part?: string };

/** The eyeball set's pinned captures (lane PR1): one good panorama per pand, and the captures judged bad. */
export const PINNED_POSES = 'scripts/house-line/benchmark/eyeball-poses.json';
export function withPinnedPoses(pands: Entry[], file = PINNED_POSES): Entry[] {
  if (!fs.existsSync(file)) return pands;
  const pins = (JSON.parse(fs.readFileSync(file, 'utf8')).pands ?? {}) as Record<string, { pano?: string; notPanos?: string[] }>;
  return pands.map(e => {
    const pin = pins[e.id];
    if (!pin) return e;
    const notPanos = [...new Set([...(e.notPanos ?? []), ...(pin.notPanos ?? [])])];
    return { ...e, pano: e.pano ?? pin.pano, ...(notPanos.length ? { notPanos } : {}) };
  });
}
/** --square: a frame over this obliquity is not square (the belt rule's 30 deg). */
export const SQUARE_MAX_DEG = 30;
export type Args = { pands: Entry[]; year?: number; season: 'winter' | 'any'; query: string; label: string; out: string; panoSize: PanoSize; bearing?: number; preferObliquityDeg?: number; square?: boolean; maxDistM?: number; max: number; reopenEvery: number; prepOnly: boolean; postOnly: boolean; reusePhotos: boolean; before?: string; inputName: string; rule10?: Rule10 };

function arg(argv: string[], name: string): string | undefined {
  const i = argv.indexOf(`--${name}`);
  if (i >= 0) return argv[i + 1];
  const eq = argv.find(a => a.startsWith(`--${name}=`));
  return eq?.slice(name.length + 3);
}

async function parseArgs(argv: string[]): Promise<Args> {
  const label = arg(argv, 'label') ?? 'run';
  const out = path.resolve(arg(argv, 'out') ?? path.join('artifacts/house-frames', label));
  const bearing = arg(argv, 'bearing') !== undefined ? Number(arg(argv, 'bearing')) : undefined;
  let pands: Args['pands'] = [], inputName = '';
  if (arg(argv, 'pands')) { pands = arg(argv, 'pands')!.split(',').filter(Boolean).map(id => ({ id: bare(id.trim()) })); inputName = 'pands'; }
  else if (arg(argv, 'face')) {
    const face = arg(argv, 'face')!, intent = JSON.parse(fs.readFileSync(path.join('scripts/block-face/faces', face, 'intent.json'), 'utf8'));
    pands = (intent.houses ?? []).map((h: any) => ({ id: bare(String(h.pandId)) })).filter((p: { id: string }) => p.id); inputName = `face ${face}`;
  } else if (arg(argv, 'buurt')) {
    const { loadBuurt, pandsInBuurt } = await import('../house-crops/buurt.ts');
    const b = await loadBuurt(arg(argv, 'buurt')!);
    pands = (await pandsInBuurt(b)).map(f => ({ id: bare(f.id) })); inputName = `buurt ${b.code} ${b.name}`;
  } else if (arg(argv, 'list')) {
    const list = JSON.parse(fs.readFileSync(arg(argv, 'list')!, 'utf8'));
    pands = list.map((e: any) => typeof e === 'string' ? { id: bare(e) } : { id: bare(String(e.pandId ?? e.id)), key: e.key, bearing: e.bearing, at: e.at, chord: e.chord, notPanos: e.notPanos, maxDistM: e.maxDistM, pano: e.pano }); inputName = `list ${path.basename(arg(argv, 'list')!)}`;
  }
  if ((arg(argv, 'list') || arg(argv, 'pands')) && !argv.includes('--no-pinned-poses')) pands = withPinnedPoses(pands);
  const season = arg(argv, 'season') === 'winter' ? 'winter' : 'any';
  const max = Number(arg(argv, 'max') ?? Infinity);
  return { pands: pands.slice(0, max), year: arg(argv, 'year') ? Number(arg(argv, 'year')) : undefined, season, ...(arg(argv, 'prefer-obliquity') !== undefined ? { preferObliquityDeg: Number(arg(argv, 'prefer-obliquity')) } : {}), ...(arg(argv, 'max-dist') !== undefined ? { maxDistM: Number(arg(argv, 'max-dist')) } : {}), ...(argv.includes('--square') ? { square: true, preferObliquityDeg: Number(arg(argv, 'prefer-obliquity') ?? SQUARE_MAX_DEG) } : {}), query: arg(argv, 'query') ?? '', label, out, panoSize: (arg(argv, 'pano-size') as PanoSize) ?? 'medium', bearing, max, reopenEvery: Number(arg(argv, 'reopen-every') ?? 40), prepOnly: argv.includes('--prep-only'), postOnly: argv.includes('--post-only'), reusePhotos: argv.includes('--reuse-photos'), before: arg(argv, 'before') ? path.resolve(arg(argv, 'before')!) : undefined, inputName, ...(parseRule10(argv) ? { rule10: parseRule10(argv)! } : {}) };
}

// ---- what the game draws for a pand (route) -------------------------------------------------------------------------
let covers: Record<string, { p?: string[] }> | null = null;
export function coverOf(pandId: string): string | null {
  covers ??= JSON.parse(fs.readFileSync('public/canal-drive/models/covers.json', 'utf8')).models as Record<string, { p?: string[] }>;
  for (const [key, v] of Object.entries(covers)) if ((v.p ?? []).includes(bare(pandId))) return key;
  return null;
}
const tileOf = (lng: number, lat: number) => { const n = 2 ** 14, s = Math.sin(lat * Math.PI / 180); return { x: Math.floor((lng + 180) / 360 * n), y: Math.floor((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n) }; };
const specTiles = new Map<string, any>();
/** The HouseSpec extract's entry for the pand (route 'r', runtime view 'v'), or null. */
export function specOf(pandId: string, lngLat: [number, number]): { r: string; v: Record<string, unknown> } | null {
  const t = tileOf(lngLat[0], lngLat[1]), key = `${t.x}/${t.y}`;
  if (!specTiles.has(key)) {
    let json: any = null;
    try { const b = fs.readFileSync(`public/data/extracts/amsterdam/house-specs/14/${t.x}/${t.y}.json.gz`); json = JSON.parse((b[0] === 0x1f ? zlib.gunzipSync(b) : b).toString('utf8')); } catch { /* no specs here */ }
    specTiles.set(key, json);
  }
  return specTiles.get(key)?.buildings?.[normId(pandId)] ?? null;
}
export function routeOf(pandId: string, lngLat: [number, number], query: string, part?: string): string {
  if (part) return `installed ${part} (its part of the pand)`;
  const cover = coverOf(pandId);
  if (cover) return `installed ${cover}`;
  const spec = specOf(pandId, lngLat), off = /houseSpecs=0/.test(query);
  if (!spec) return 'generic';
  const fields = Object.keys(spec.v ?? {}).filter(k => k !== 'src');
  return `${spec.r === 'recipe' ? 'spec recipe' : 'generic'}${fields.length ? ` + spec (${fields.join(', ')})${off ? ' [houseSpecs=0: off]' : ''}` : ''}`;
}

/**
 * A pand a landmark stands on only partly is two tile features: `landmark-part:<model>:<pand>` (the model's share) and
 * the rest under the pand id (the rows line). The entry's piece is the one under its `at` or its chord's middle (inside
 * the ring, else the nearest ring edge); without either, the rest. Returns the piece's footprint and, for the part, its model.
 */
export async function pieceOf(entry: Entry, fp: Footprint | undefined): Promise<{ fp: Footprint | undefined; part?: string }> {
  if (!fp || !/^NL\.IMBAG\.Pand\.\d{16}$/.test(fp.id)) return { fp };
  const pand16 = fp.id.slice(-16);
  const centre = { x: fp.ring.reduce((a, p) => a + p.x, 0) / fp.ring.length, y: fp.ring.reduce((a, p) => a + p.y, 0) / fp.ring.length };
  const parts = (await neighbourhood(centre)).filter(f => isPartFeatureId(f.id) && f.id.endsWith(`:${pand16}`));
  const ref = entry.at ?? (entry.chord ? [(entry.chord[0][0] + entry.chord[1][0]) / 2, (entry.chord[0][1] + entry.chord[1][1]) / 2] as [number, number] : undefined);
  if (!parts.length || !ref) return { fp };
  const p = lngLatToRd(ref);
  const reach = (f: Footprint) => pointInRing(p, f.ring) ? 0 : Math.min(...f.ring.map((a, i) => nearestOnSeg(p, { a, b: f.ring[(i + 1) % f.ring.length] }).d));
  const best = [fp, ...parts].sort((a, b) => reach(a) - reach(b))[0];
  return best === fp ? { fp } : { fp: best, part: best.id.slice(PART_PREFIX.length).split(':')[0] };
}

// ---- prepare: wall, panorama, pose, photo cut -----------------------------------------------------------------------
type Prepared = {
  pandId: string; key: string; street: string; wall: WallQuad; wallLenM: number; pick: Omit<PanoPick, 'record'> & { url: string }; pose: FramePose; hfovDeg: number;
  samples: PickSample[]; foliage: number | null; candidates: number; route: string; why: string[];
  /** The capture's mission year against the newest year in range and the newest usable one (lane r25-e); stale: "photo 2019, newest 2025" when older. */
  years?: PhotoYears;
  /** the landmark drawing this piece of a split pand (Entry.part) */
  part?: string;
  /** rule 10 (--likeness): the likeness capture and pose; absent on an old run */
  likeness?: LikenessPrep;
};
export type Skipped = { pandId: string; key?: string; skip: string };
export type PhotoYears = { year: number; newestYear: number | null; newestUsableYear: number | null; stale: string | null };

/** The wall nearest `at` whose outward normal faces within 40 deg of `bearing` (exposed walls first, then any ring edge). */
function wallAt(fp: Footprint, others: Footprint[], at: [number, number], bearing?: number): { wall: Wall | null; note: string } {
  const p = lngLatToRd(at);
  const faces = (w: Wall) => bearing === undefined || Math.abs(((Math.atan2(w.nx, w.ny) * 180 / Math.PI - bearing + 540) % 360) - 180) < 40;
  const dist = (w: Wall) => nearestOnSeg(p, { a: w.a, b: w.b }).d;
  const exposed = exposedWalls(fp, others).filter(faces).sort((a, b) => dist(a) - dist(b));
  if (exposed[0] && dist(exposed[0]) < 3) return { wall: exposed[0], note: `the exposed wall at ${at.join(',')}` };
  const all = exposedWalls(fp, []).filter(faces).sort((a, b) => dist(a) - dist(b));
  if (all[0] && dist(all[0]) < 3) return { wall: all[0], note: `the ring edge at ${at.join(',')} (not exposed by select.ts's rule)` };
  // A front drawn as a bay or in jogs (each piece under exposedWalls' length): the chord of the longest run of consecutive
  // ring edges facing within 50 deg of `bearing`, when it passes within 3 m of `at` (Nassaukade 146, 160704).
  if (bearing !== undefined) {
    const r = fp.ring.length > 1 && fp.ring[0].x === fp.ring[fp.ring.length - 1].x && fp.ring[0].y === fp.ring[fp.ring.length - 1].y ? fp.ring.slice(0, -1) : fp.ring;
    const area = r.reduce((s, p, i) => s + p.x * r[(i + 1) % r.length].y - r[(i + 1) % r.length].x * p.y, 0), sign = area > 0 ? 1 : -1; // outward normal for either winding
    const facesB = (i: number) => { const a = r[i], b = r[(i + 1) % r.length], len = Math.hypot(b.x - a.x, b.y - a.y); if (len < 0.05) return true; const nx = sign * (b.y - a.y) / len, ny = -sign * (b.x - a.x) / len; return Math.abs(((Math.atan2(nx, ny) * 180 / Math.PI - bearing + 540) % 360) - 180) < 50; };
    let best: Wall | null = null;
    for (let i = 0; i < r.length; i++) {
      if (!facesB(i) || facesB((i - 1 + r.length) % r.length)) continue; // the start of a run
      let j = i; while (j - i < r.length - 1 && facesB((j + 1) % r.length)) j++;
      const a = r[i], b = r[(j + 1) % r.length], len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < 2) continue;
      const w: Wall = { a, b, len, nx: sign * (b.y - a.y) / len, ny: -sign * (b.x - a.x) / len, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, roadDistM: NaN, facing: NaN };
      if (dist(w) < 3 && (!best || w.len > best.len)) best = w;
    }
    if (best) return { wall: best, note: `the chord of the ring edges facing ${bearing} at ${at.join(',')} (a bay or jogged front)` };
  }
  return { wall: null, note: `no wall within 3 m of ${at.join(',')} facing ${bearing}` };
}

/**
 * A wall given as its two end points (a `--list` entry's `chord`, lng/lat, viewer's left first is not required): for a front
 * whose ring is stepped in edges under 3 m (a stoop or bay line: Nassaukade 146, 0363100012160704), which `exposedWalls`
 * drops. The outward normal is the chord's perpendicular nearer `bearing` (else the one pointing away from the pand's centre).
 */
function wallChord(fp: Footprint, chord: [[number, number], [number, number]], bearing?: number): { wall: Wall; note: string } {
  const a = lngLatToRd(chord[0]), b = lngLatToRd(chord[1]), dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
  let nx = dy / len, ny = -dx / len;
  const centre = { x: fp.ring.reduce((s, p) => s + p.x, 0) / fp.ring.length, y: fp.ring.reduce((s, p) => s + p.y, 0) / fp.ring.length };
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const away = bearing === undefined ? (mid.x - centre.x) * nx + (mid.y - centre.y) * ny > 0 : Math.cos((Math.atan2(nx, ny) * 180 / Math.PI - bearing) * Math.PI / 180) > 0;
  if (!away) { nx = -nx; ny = -ny; }
  // Keep ccw order (a to b with the outside on the right), as exposedWalls hands them out.
  const wall: Wall = Math.abs(nx * dy - ny * dx - len) < 1e-6 ? { a, b, len, nx, ny, mid, roadDistM: 0, facing: 1 } : { a: b, b: a, len, nx, ny, mid, roadDistM: 0, facing: 1 };
  return { wall, note: `the chord ${chord.map(c => c.join(',')).join(' - ')} (${len.toFixed(1)} m, outward ${((Math.atan2(nx, ny) * 180 / Math.PI + 360) % 360).toFixed(0)} deg)` };
}

const WINTER = new Set([11, 12, 1, 2, 3]);
const monthOf = (ts: string) => Number(String(ts).slice(5, 7));

/** Pose pick: a panorama is rejected when this share of its frame 0-GLARE_BAND_DEG below the horizon is blown out (sun glare, flare). */
export const GLARE_MAX = 0.12, GLARE_BAND_DEG = 20;
/** ... or when this share of the wall is bright and colourless (scaffold sheeting, overexposure) and another candidate's
 * wall reads WASHED_MARGIN less (a white front is washed out in every year and is not rejected). */
export const WASHED_MAX = 0.3, WASHED_MARGIN = 0.25;
type PanoQuality = { leaf: number | null; glare: number | null; washed: number | null };

/** A small cut (2000 px panorama, 360 px wide frame): foliage and washed-out shares on the projected wall, blown-out share below the horizon. */
async function panoQuality(p: PanoPick, wall: WallQuad): Promise<PanoQuality> {
  const img = await loadEquirect(p.record, 'small');
  if (!img) return { leaf: null, glare: null, washed: null };
  const ll: [number, number] = [p.record.geometry.coordinates[0], p.record.geometry.coordinates[1]];
  const pose = aimPose({ lngLat: ll }, wall, { width: 360, height: 225 }), f = frameFor(pose), W = pose.width, H = pose.height;
  const cut = cutPerspective(img, f, gridConvergenceDeg(ll)), len = Math.hypot(wall.b.x - wall.a.x, wall.b.y - wall.a.y);
  let n = 0, leaf = 0, wn = 0, wash = 0;
  for (let i = 1; i < 12; i++) for (let j = 1; j < 10; j++) {
    const s = wallPoint(f, pose, wall, len * i / 12, wall.heightM * j / 10);
    if (s.depth <= 0 || s.x < 0 || s.y < 0 || s.x >= W || s.y >= H) continue;
    const o = (Math.floor(s.y) * W + Math.floor(s.x)) * 3, r = cut.data[o], g = cut.data[o + 1], b = cut.data[o + 2]; n++;
    if (isLeaf(r, g, b)) leaf++;
    if (j >= 2 && j <= 8) { wn++; const hi = Math.max(r, g, b), lo = Math.min(r, g, b); if (lo > 150 && hi - lo < 55) wash++; } // rectify.ts washedOutFraction's rule, mid-wall
  }
  // 0-20 deg below the horizon: street level, clear of the recording car's bonnet (white on some captures) further down.
  const horizon = Math.max(0, Math.ceil(H / 2 - f.focal * Math.tan(pose.lookDownDeg * Math.PI / 180)));
  let below = 0, blown = 0;
  for (let y = horizon; y < H; y++) {
    if (Math.atan((y + 0.5 - H / 2) / f.focal) * 180 / Math.PI + pose.lookDownDeg > GLARE_BAND_DEG) break;
    for (let x = 0; x < W; x++) { const o = (y * W + x) * 3; below++; if (Math.min(cut.data[o], cut.data[o + 1], cut.data[o + 2]) > 225) blown++; }
  }
  return { leaf: n ? leaf / n : null, glare: below ? blown / below : null, washed: wn ? wash / wn : null };
}

/** The named street the wall faces: the nearest centreline point within 40 m that lies in front of the wall. */
async function streetName(wall: Wall): Promise<string> {
  const streets: any[] = (globalThis as any).__hfStreets ??= ['streets.json', 'streets-routing.json'].flatMap(f => JSON.parse(fs.readFileSync(path.join('public/data/extracts/amsterdam', f), 'utf8')));
  let best = { d: Infinity, name: '' };
  for (const s of streets) {
    if (!s.name) continue;
    for (const p of (s.paths ?? [s.path]) as number[][][]) {
      if (!p?.length || Math.abs(p[0][1] - 4.9) > 0.3) continue;
      const pts = p.map(q => lngLatToRd([q[1], q[0]]));
      for (let i = 0; i + 1 < pts.length; i++) {
        if (Math.abs(pts[i].x - wall.mid.x) > 200 || Math.abs(pts[i].y - wall.mid.y) > 200) continue;
        const r = nearestOnSeg(wall.mid, { a: pts[i], b: pts[i + 1] });
        const front = ((r.q.x - wall.mid.x) * wall.nx + (r.q.y - wall.mid.y) * wall.ny) / Math.max(r.d, 1e-6);
        if (r.d < 40 && front > 0.5 && r.d < best.d) best = { d: r.d, name: s.name };
      }
    }
  }
  return best.name;
}

/** The F4 pick's candidate list for an entry: the street wall, the ranked captures (sight-line filtered) and their order (season, clip, obliquity, rank). */
export type Candidates = { wall: Wall; quad: WallQuad; note: string; ranked: PanoPick[]; order: Array<{ c: PanoPick; i: number }>; seasonKey: (c: PanoPick) => number; clipKey: (c: PanoPick) => number; oblKey: (c: PanoPick) => number;
  /** Usability tier (0 best): clipped crown, over --prefer-obliquity / the --square limit, over the 40 deg recency gate. Recency orders inside a tier. */
  tierKey: (c: PanoPick) => number;
  /** Newest mission year in range (after notPanos) and newest with a capture in tier 0 (before a pin narrows the list). */
  newestYear: number | null; newestUsableYear: number | null };
export async function rankCandidates(entry: Entry, fp: Footprint | undefined, args: Args): Promise<Candidates | Skipped> {
  const pandId = entry.id, key = entry.key ?? entry.id;
  if (!fp) return { pandId, skip: 'pand not in the building tiles' };
  const { options } = await import('../pand-reference/select.ts');
  options.preferBearingDeg = entry.bearing ?? args.bearing;
  const centre = { x: fp.ring.reduce((s, p) => s + p.x, 0) / fp.ring.length, y: fp.ring.reduce((s, p) => s + p.y, 0) / fp.ring.length };
  // The piece itself is never its own neighbour.
  const near = (await neighbourhood(centre)).filter(o => o.ring !== fp.ring);
  const picked = entry.chord ? wallChord(fp, entry.chord, entry.bearing) : entry.at ? wallAt(fp, near, entry.at, entry.bearing) : await pickWall(fp, near);
  const wall = picked.wall; let note = picked.note;
  if (!wall) return { pandId, key, skip: note };
  const quad: WallQuad = { a: wall.a, b: wall.b, heightM: fp.height || 10 };
  // --max-dist widens the 35 m window (the far quay of a canal: Keizersgracht fronts fit there, not from the 5 m near quay).
  const maxD = entry.maxDistM ?? args.maxDistM ?? FACADE_WINDOW.maxD;
  let ranked = rankPanos(wall, await listPanos(wall.mid, maxD), { ...FACADE_WINDOW, maxD }).filter(c => c.surface !== 'W');
  if (args.year) ranked = ranked.filter(c => c.missionYear === args.year);
  // A notPanos entry ending in '*' is a prefix: 'TMX7316010203-001900_*' drops a whole mission (one placed metres off).
  if (entry.notPanos?.length) ranked = ranked.filter(c => !entry.notPanos!.some(n => n.endsWith('*') ? c.panoId.startsWith(n.slice(0, -1)) : n === c.panoId));
  // A pinned capture (an entry's pano; the eyeball set's eyeball-poses.json) wins when it is in range; the sight-line
  // filter below is skipped for it (it was picked by eye).
  // Before a pin narrows the list: the newest year in range and the newest within the 40 deg recency gate (stale flag).
  const gateDeg = FACADE_WINDOW.usableObliquityDeg ?? FACADE_WINDOW.maxObliquityDeg;
  const newestYear = yearsNewestFirst(ranked.map(c => c.missionYear))[0] ?? null;
  let newestUsableYear = yearsNewestFirst(ranked.filter(c => c.obliquityDeg <= gateDeg).map(c => c.missionYear))[0] ?? newestYear;
  const pinned = entry.pano ? ranked.find(c => c.panoId === entry.pano) : undefined;
  if (entry.pano) note += pinned ? `; pinned capture ${entry.pano}` : `; pinned capture ${entry.pano} not in range, picked as usual`;
  if (pinned) ranked = [pinned];
  // --prefer-obliquity / --max-dist reach squarer, farther captures, and in a narrow street those stand on the next street
  // with houses between them and the wall (lane F4, #379: 36 of 37 Jordaan poses). With either flag, a capture whose
  // sight line to the wall (to its middle and both quarter points, 1 m up) crosses another footprint is dropped.
  if (!pinned && (args.preferObliquityDeg !== undefined || maxD !== FACADE_WINDOW.maxD)) {
    const before = ranked.length, reach = Math.max(maxD, wall.len / 2 + 1) + 5, boxes = near.filter(o => o.id !== fp.id).map(o => ({ o, x0: Math.min(...o.ring.map(q => q.x)), x1: Math.max(...o.ring.map(q => q.x)), y0: Math.min(...o.ring.map(q => q.y)), y1: Math.max(...o.ring.map(q => q.y)) }))
      // Only footprints within reach of the wall can stand on a sight line (every capture is within maxD of the wall's middle).
      .filter(b => b.x1 > wall.mid.x - reach && b.x0 < wall.mid.x + reach && b.y1 > wall.mid.y - reach && b.y0 < wall.mid.y + reach);
    const blocked = (c: PanoPick) => {
      const cam = lngLatToRd([c.record.geometry.coordinates[0], c.record.geometry.coordinates[1]]);
      let hits = 0;
      for (const t of [0.25, 0.5, 0.75]) {
        const w = { x: wall.a.x + (wall.b.x - wall.a.x) * t + wall.nx * 0.6, y: wall.a.y + (wall.b.y - wall.a.y) * t + wall.ny * 0.6 };
        const len = Math.hypot(w.x - cam.x, w.y - cam.y), n = Math.ceil(len / 0.75);
        for (let i = 1; i < n; i++) {
          const q = { x: cam.x + (w.x - cam.x) * i / n, y: cam.y + (w.y - cam.y) * i / n };
          if (boxes.some(b => q.x >= b.x0 && q.x <= b.x1 && q.y >= b.y0 && q.y <= b.y1 && pointInRing(q, b.o.ring))) { hits++; break; }
        }
      }
      return hits >= 2;
    };
    ranked = ranked.filter(c => !blocked(c));
    if (ranked.length < before) note += `; ${before - ranked.length} capture(s) without a line of sight dropped`;
    newestUsableYear = yearsNewestFirst(ranked.filter(c => c.obliquityDeg <= gateDeg).map(c => c.missionYear))[0] ?? newestUsableYear;
  }
  if (!ranked.length) return { pandId, key, skip: args.year ? `no panorama of ${args.year} in 5-35 m` : 'no panorama in 5-35 m (obliquity <= 55)' };
  // Winter first; glare and washed-out walls rejected (pre-pass over the first 3, extended to 8 while fewer than 2 pass);
  // then lowest foliage on the wall, then rank.
  const seasonKey = (c: PanoPick) => args.season === 'winter' && !WINTER.has(monthOf(c.timestamp)) ? 1 : 0;
  // --prefer-obliquity: inside a season, the captures within the limit first, squarest first (absent = rank order).
  const lim = args.preferObliquityDeg, oblKey = (c: PanoPick) => lim === undefined ? 0 : c.obliquityDeg <= lim ? c.obliquityDeg : 1000 + c.obliquityDeg;
  // ... and with it, captures whose pose fits the whole wall (no 'clipped top'/'sides') before the squarest: the squarest
  // capture of a tall canal house is often 5 m in front of it, where 120 deg cannot hold the crown (lane F4, #379).
  const clipMemo = new Map<PanoPick, number>();
  const clipKey = (c: PanoPick) => {
    if (lim === undefined) return 0;
    if (!clipMemo.has(c)) { const pub = Number(c.record.geometry.coordinates[2]); clipMemo.set(c, aimPose({ lngLat: [c.record.geometry.coordinates[0], c.record.geometry.coordinates[1]], cameraNap: pub > 0 ? pub - 43.5 : null }, quad).clipped.length ? 1 : 0); }
    return clipMemo.get(c)!;
  };
  // Recency first (lane r25-e, panoramas/recency.ts): inside a usability tier the newest mission year wins; winter
  // (--season winter) only chooses between the newest two years; inside a year the old keys decide.
  // Tiers: --square: over the square limit; --prefer-obliquity: a clipped crown, then over the limit; always: over the 40 deg gate.
  const gate = (c: PanoPick) => c.obliquityDeg > gateDeg ? 1 : 0;
  const tierKey = (c: PanoPick) => args.square ? (c.obliquityDeg > (lim ?? SQUARE_MAX_DEG) ? 2 : 0) + gate(c)
    : lim === undefined ? gate(c) : clipKey(c) * 4 + (c.obliquityDeg > lim ? 2 : 0) + gate(c);
  // --square: the lowest obliquity first, a clipped crown second (lane BA: 165073 took a 41 deg unclipped capture over a 14 deg one).
  const within = (a: PanoPick, b: PanoPick) => args.square ? a.obliquityDeg - b.obliquityDeg || clipKey(a) - clipKey(b) : clipKey(a) - clipKey(b) || oblKey(a) - oblKey(b);
  const recency = recencyComparator(ranked, { year: c => c.missionYear, prefer: args.season === 'winter' ? seasonKey : undefined, quality: within });
  const order = ranked.map((c, i) => ({ c, i })).sort((a, b) => tierKey(a.c) - tierKey(b.c) || recency(a.c, b.c) || a.i - b.i);
  return { wall, quad, note, ranked, order, seasonKey, clipKey, oblKey, tierKey, newestYear, newestUsableYear };
}

/** The F4 pick (pose.ts aimPose on the chosen capture): rankCandidates, then the 2000 px glare/washed/foliage pre-pass. */
export type Picked = { pandId: string; key: string; wall: Wall; quad: WallQuad; pick: PanoPick; foliage: number | null; candidates: number; pose: FramePose; why: string[]; years?: PhotoYears };
export async function pickPose(entry: Entry, fp: Footprint | undefined, args: Args, ranked0?: Candidates | Skipped): Promise<Picked | Skipped> {
  const pandId = entry.id, key = entry.key ?? entry.id;
  const cand = ranked0 ?? await rankCandidates(entry, fp, args);
  if ('skip' in cand) return cand;
  const { wall, quad, ranked, order, seasonKey, clipKey, oblKey, tierKey } = cand, lim = args.preferObliquityDeg;
  const why: string[] = [cand.note];
  const pool: { c: PanoPick; i: number; q: PanoQuality; reject?: string }[] = [];
  const judge = () => {
    const minWash = Math.min(...pool.map(p => p.q.washed ?? 1));
    for (const p of pool) p.reject = (p.q.glare ?? 0) > GLARE_MAX ? `glare ${((p.q.glare ?? 0) * 100).toFixed(0)}%`
      : (p.q.washed ?? 0) > WASHED_MAX && (p.q.washed ?? 0) - minWash > WASHED_MARGIN ? `washed out ${((p.q.washed ?? 0) * 100).toFixed(0)}%` : undefined;
    return pool.filter(p => !p.reject).length;
  };
  for (const o of order) {
    if (pool.length >= 8 || (pool.length >= 3 && judge() >= 2)) break;
    pool.push({ ...o, q: await panoQuality(o.c, quad).catch(() => ({ leaf: null, glare: null, washed: null })) });
  }
  judge();
  const rejected = pool.filter(p => p.reject), live = pool.filter(p => !p.reject).length ? pool.filter(p => !p.reject) : [...pool].sort((a, b) => (a.q.glare ?? 0) - (b.q.glare ?? 0));
  // Recency first over the pre-pass survivors (lane r25-e): the usability tier, then the newest year; lower foliage
  // (and winter) only choose between the newest two years; inside a year the squarest (--square / --prefer-obliquity), then rank.
  const leafKey = (p: { q: PanoQuality }) => Math.round((p.q.leaf ?? 1) * 10);
  const preferKey = (p: typeof live[number]) => args.square || lim !== undefined ? seasonKey(p.c) * 100 + leafKey(p) : leafKey(p) * 10 + seasonKey(p.c);
  const liveRecency = recencyComparator(live, { year: p => p.c.missionYear, prefer: preferKey, quality: (a, b) => (args.square ? a.c.obliquityDeg - b.c.obliquityDeg : oblKey(a.c) - oblKey(b.c)) || a.i - b.i });
  live.sort((a, b) => tierKey(a.c) - tierKey(b.c) || liveRecency(a, b));
  const chosen = live[0], pick = chosen.c, foliage: number | null = chosen.q.leaf;
  if (args.square && pick.obliquityDeg > (lim ?? SQUARE_MAX_DEG)) { why.push(`no square exists: the lowest obliquity in range is ${pick.obliquityDeg.toFixed(0)} deg (> ${lim ?? SQUARE_MAX_DEG})`); console.warn(`${key}: no square exists (lowest obliquity ${pick.obliquityDeg.toFixed(0)} deg)`); }
  why.push(`panorama ${pick.panoId}: rank ${chosen.i + 1} of ${ranked.length}${args.season === 'winter' ? `, ${WINTER.has(monthOf(pick.timestamp)) ? 'winter' : 'no winter capture'}` : ''}, foliage ${foliage == null ? '?' : (foliage * 100).toFixed(0) + '%'}, glare ${chosen.q.glare == null ? '?' : (chosen.q.glare * 100).toFixed(0) + '%'} (pre-pass over ${pool.length}${rejected.length ? `; rejected ${rejected.map(p => `${p.c.timestamp.slice(0, 10)} ${p.reject}`).join(', ')}` : ''}${chosen.reject ? '; every candidate rejected, least glare kept' : ''})`);
  const ll: [number, number] = [pick.record.geometry.coordinates[0], pick.record.geometry.coordinates[1]];
  const published = Number(pick.record.geometry.coordinates[2]);
  const pose = aimPose({ lngLat: ll, cameraNap: published > 0 ? published - 43.5 : null }, quad);
  // Stale photo (lane r25-e): the capture is older than the newest usable year (a pin, glare or foliage rejection, a tier).
  const years: PhotoYears = { year: pick.missionYear, newestYear: cand.newestYear, newestUsableYear: cand.newestUsableYear, stale: stalePhotoNote(pick.missionYear, cand.newestUsableYear) };
  if (years.stale) { why.push(`STALE ${years.stale}`); console.warn(`${key}: stale photo: ${years.stale}${entry.pano && pick.panoId === entry.pano ? ' (pinned capture)' : ''}`); }
  return { pandId, key, wall, quad, pick, foliage, candidates: ranked.length, pose, why, years };
}

async function prepare(entry: Entry, fp: Footprint | undefined, args: Args): Promise<Prepared | Skipped> {
  const picked = await pickPose(entry, fp, args);
  if ('skip' in picked) return picked;
  const { pandId, key, wall, quad, pick, foliage, pose, why, years } = picked;
  const ll: [number, number] = [pick.record.geometry.coordinates[0], pick.record.geometry.coordinates[1]];
  const frame = frameFor(pose);
  const dir = path.join(args.out, key);
  fs.mkdirSync(dir, { recursive: true });
  const photoFile = path.join(cacheDir('photos'), `${hashOf({ pano: pick.record._links?.equirectangular_medium?.href ?? pick.panoId, size: args.panoSize, pose, code: codeHash() })}.jpg`);
  if (args.reusePhotos && fs.existsSync(photoFile)) fs.copyFileSync(photoFile, path.join(dir, 'photo.jpg'));
  else {
    const img = await loadEquirect(pick.record, args.panoSize);
    if (!img) return { pandId, skip: `panorama ${pick.panoId} did not load` };
    const cut = cutPerspective(img, frame, gridConvergenceDeg(ll));
    await sharp(Buffer.from(cut.data), { raw: { width: cut.width, height: cut.height, channels: 3 } }).jpeg({ quality: 85 }).toFile(path.join(dir, 'photo.jpg'));
    fs.copyFileSync(path.join(dir, 'photo.jpg'), photoFile);
  }
  const { record, ...rest } = pick;
  const likeness = args.rule10?.likeness ? await prepareLikeness(entry, fp, args, pick, quad, dir) : undefined;
  if (likeness) why.push(`likeness: ${likeness.note}`);
  return {
    pandId, key, street: await streetName(wall), wall: quad, wallLenM: +wall.len.toFixed(2), pick: { ...rest, url: record._links?.equirectangular_medium?.href ?? '' }, pose, hfovDeg: +hfovDeg(pose).toFixed(1),
    samples: pickSamples(frame, pose, quad), foliage, candidates: picked.candidates, route: routeOf(pandId, ll, args.query, entry.part), why, ...(years ? { years } : {}), ...(entry.part ? { part: entry.part } : {}), ...(likeness ? { likeness } : {}),
  };
}

/** Rule 10: the likeness capture (rule10Frames.ts pickLikeness over a wider search) and its photo window. */
async function prepareLikeness(entry: Entry, fp: Footprint | undefined, args: Args, own: PanoPick, quad: WallQuad, dir: string): Promise<LikenessPrep | undefined> {
  const r10 = args.rule10!;
  const wide = await rankCandidates(entry, fp, { ...args, maxDistM: Math.max(r10.likenessMaxDistM, args.maxDistM ?? 0), preferObliquityDeg: args.preferObliquityDeg ?? 90 });
  const chosen = pickLikeness('skip' in wide ? [] : wide.ranked, own, quad, r10);
  if (!chosen) return undefined;
  const { pick, prep } = chosen;
  const url = pick.record._links?.equirectangular_full?.href ?? pick.record._links?.equirectangular_medium?.href ?? '';
  const photo = path.join(cacheDir('photos'), `${hashOf({ likeness: url || pick.panoId, size: args.panoSize, lp: prep.lp, dpr: r10.dpr, code: codeHash() })}.jpg`);
  if (!(args.reusePhotos && fs.existsSync(photo))) {
    // The window is 2880 px wide at dpr 2: the full panorama, whatever --pano-size the pairs use.
    if (!await writeLikenessPhoto(pick, prep.lp, r10.dpr, 'full', photo)) return undefined;
  }
  fs.copyFileSync(photo, path.join(dir, 'likeness-photo.jpg'));
  return { ...prep, pano: { panoId: pick.panoId, timestamp: pick.timestamp, distM: +pick.distM.toFixed(1), obliquityDeg: +pick.obliquityDeg.toFixed(1), url } };
}

// ---- cache (--reuse-photos) ----------------------------------------------------------------------------------------
// prep/<entry hash>.json: a Prepared record (route recomputed per run: it depends on --query); photos/<pose hash>.jpg: the
// cut. Both keys include a hash of this tool's own pose/photo/pick code, so a change there misses the cache.
const CACHE = process.env.HOUSE_FRAMES_CACHE ?? path.join(os.homedir(), 'Code/map-recall2/.cache/house-frames');
function cacheDir(sub: string): string { const d = path.join(CACHE, sub); fs.mkdirSync(d, { recursive: true }); return d; }
const hashOf = (v: unknown) => crypto.createHash('sha1').update(JSON.stringify(v)).digest('hex').slice(0, 20);
let codeHashMemo = '';
function codeHash(): string {
  if (!codeHashMemo) {
    const h = crypto.createHash('sha1'), here = path.dirname(new URL(import.meta.url).pathname);
    for (const f of ['frames.ts', 'pose.ts', 'photo.ts', '../pand-reference/select.ts']) h.update(fs.readFileSync(path.join(here, f)));
    codeHashMemo = h.digest('hex').slice(0, 12);
  }
  return codeHashMemo;
}
// notPanos, --prefer-obliquity and --max-dist change the pick, so they key the cache too (absent = undefined, dropped by JSON: the same keys as before).
// rule10 (absent on an old run, so dropped by JSON) keys the likeness capture too.
const prepKey = (e: Entry, args: Args) => hashOf({ e: { id: e.id, key: e.key, bearing: e.bearing, at: e.at, chord: e.chord, notPanos: e.notPanos, maxDistM: e.maxDistM, pano: e.pano }, bearing: args.bearing, year: args.year, season: args.season, size: args.panoSize, preferObliquityDeg: args.preferObliquityDeg, maxDistM: args.maxDistM, code: codeHash(), rule10: args.rule10?.likeness ? { dpr: args.rule10.dpr, reach: args.rule10.likenessMaxDistM, farBank: args.rule10.farBank } : undefined });
/** A cached Prepared for the entry with its photo copied into <out>/<key>, or null. */
function cachedPrep(e: Entry, args: Args): Prepared | null {
  const f = path.join(cacheDir('prep'), `${prepKey(e, args)}.json`);
  if (!fs.existsSync(f)) return null;
  const c = JSON.parse(fs.readFileSync(f, 'utf8')) as Prepared & { photo: string; likenessPhoto?: string };
  if (!fs.existsSync(c.photo)) return null;
  const dir = path.join(args.out, c.key);
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(c.photo, path.join(dir, 'photo.jpg'));
  if (c.likenessPhoto) { if (!fs.existsSync(c.likenessPhoto)) return null; fs.copyFileSync(c.likenessPhoto, path.join(dir, 'likeness-photo.jpg')); }
  const { photo: _photo, likenessPhoto: _lp, ...prep } = c as typeof c & { likenessPhoto?: string };
  return { ...prep, route: routeOf(prep.pandId, prep.pose.lngLat, args.query, prep.part), why: [...prep.why.filter(w => !w.startsWith('reused')), 'reused the cached pick, pose and photo cut (--reuse-photos)'] };
}
function storePrep(e: Entry, args: Args, prep: Prepared) {
  const photo = path.join(cacheDir('photos'), `${hashOf({ pano: prep.pick.url || prep.pick.panoId, size: args.panoSize, pose: prep.pose, code: codeHash() })}.jpg`);
  if (!fs.existsSync(photo)) fs.copyFileSync(path.join(args.out, prep.key, 'photo.jpg'), photo);
  let likenessPhoto: string | undefined;
  if (prep.likeness) {
    likenessPhoto = path.join(cacheDir('photos'), `${hashOf({ likenessOf: prep.key, pano: prep.likeness.pano.panoId, lp: prep.likeness.lp, code: codeHash() })}.jpg`);
    fs.copyFileSync(path.join(args.out, prep.key, 'likeness-photo.jpg'), likenessPhoto);
  }
  fs.writeFileSync(path.join(cacheDir('prep'), `${prepKey(e, args)}.json`), JSON.stringify({ ...prep, photo, ...(likenessPhoto ? { likenessPhoto } : {}) }));
}

/** Greedy nearest-neighbour order, so the page streams neighbouring tiles from one pose to the next. */
function spatialOrder<T extends { pose: FramePose }>(items: T[]): T[] {
  const left = [...items], out: T[] = [];
  let cur = left.shift();
  while (cur) {
    out.push(cur);
    let bi = -1, bd = Infinity;
    left.forEach((c, i) => { const d = Math.hypot(c.pose.rd.x - cur!.pose.rd.x, c.pose.rd.y - cur!.pose.rd.y); if (d < bd) { bd = d; bi = i; } });
    cur = bi >= 0 ? left.splice(bi, 1)[0] : undefined;
  }
  return out;
}

// ---- pairs and sheets -----------------------------------------------------------------------------------------------
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** A frame at the pose's size (a game.png taken at another viewport is resized, as post() does for the game half). */
async function readSized(file: string, width: number, height: number): Promise<Rgb8> {
  const { data, info } = await sharp(file).removeAlpha().resize(width, height, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8Array(data) };
}

async function readRgb(file: string): Promise<Rgb8> {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8Array(data.buffer, data.byteOffset, data.byteLength) };
}

/** The crop both halves share: the outline (with the crown allowance) plus 30 % context, square where the frame allows. */
export function cropBox(pose: FramePose, wall: WallQuad): { left: number; top: number; width: number; height: number } {
  const f = frameFor(pose), pts = [...wallOutline(f, pose, wall), ...wallOutline(f, pose, { ...wall, heightM: wall.heightM + CROWN_EXTRA_M })].filter(Boolean) as Array<{ x: number; y: number }>;
  if (!pts.length) return { left: 0, top: 0, width: pose.width, height: pose.height };
  let x0 = Math.min(...pts.map(p => p.x)), x1 = Math.max(...pts.map(p => p.x)), y0 = Math.min(...pts.map(p => p.y)), y1 = Math.max(...pts.map(p => p.y));
  const pad = 0.3 * Math.max(x1 - x0, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const side = Math.max(x1 - x0, y1 - y0) + 2 * pad;
  const w = Math.min(pose.width, Math.max(side, 360)), h = Math.min(pose.height, Math.max(side, 360));
  const left = Math.max(0, Math.min(pose.width - w, cx - w / 2)), top = Math.max(0, Math.min(pose.height - h, cy - h / 2));
  return { left: Math.round(left), top: Math.round(top), width: Math.round(w), height: Math.round(h) };
}

export function outlineSvg(pose: FramePose, wall: WallQuad): string {
  const f = frameFor(pose), o = wallOutline(f, pose, wall);
  if (o.some(p => !p)) return `<svg width="${pose.width}" height="${pose.height}" xmlns="http://www.w3.org/2000/svg"></svg>`;
  const pts = o.map(p => `${p!.x.toFixed(1)},${p!.y.toFixed(1)}`).join(' ');
  return `<svg width="${pose.width}" height="${pose.height}" xmlns="http://www.w3.org/2000/svg"><polygon points="${pts}" fill="none" stroke="#00e5ff" stroke-width="2" stroke-opacity="0.9"/></svg>`;
}

async function half(file: string, pose: FramePose, wall: WallQuad, size: number): Promise<Buffer> {
  const box = cropBox(pose, wall);
  const base = await sharp(file).resize(pose.width, pose.height, { fit: 'fill' }).composite([{ input: Buffer.from(outlineSvg(pose, wall)) }]).png().toBuffer();
  return sharp(base).extract(box).resize(size, size, { fit: 'contain', background: '#1d1d1d' }).png().toBuffer();
}

function captionLines(r: any): string[] {
  const lines = captionLinesBase(r);
  // Rule 10: the wide pano-lens pair says what it is for (never on an old run: its captions stay as they were).
  if (r.rule10) lines.push(cameraCaption({ camera: 'first person', vfovDeg: r.pose.vfovDeg, dpr: 1, engine: engineOf(r.query ?? '', true), world: worldOf(r.query ?? ''), wide: true }));
  return lines;
}
function captionLinesBase(r: any): string[] {
  const e = (list: EdgeRead[]) => list.map(x => `${x.side[0].toUpperCase()}${x.found ? (x.offsetPct >= 0 ? '+' : '') + x.offsetPct.toFixed(1) + '%' : '?'}`).join(' ') || '-';
  const flags = Object.entries(r.flags ?? {}).filter(([, v]) => v).map(([k, v]) => v === true ? k : `${k}: ${v}`);
  return [
    `${r.key !== r.pandId ? r.key + ' ' : ''}${r.pandId}  ${r.street || '?'}  |  pano ${String(r.pick.timestamp).slice(0, 10)}${r.years?.stale ? ` (STALE: ${r.years.stale})` : ''}  ${r.pick.distM.toFixed(1)} m  obl ${r.pick.obliquityDeg.toFixed(0)}°  |  vfov ${r.pose.vfovDeg.toFixed(0)}°${r.pose.clipped.length ? ` clipped ${r.pose.clipped.join('+')}` : ''}`,
    `drew: ${r.route}${r.picks?.drawnBy ? ` (picked ${r.picks.drawnBy})` : ''}  |  engine ${(r.engineWorld ?? engineWorld(r.query ?? '')).engine}, world ${(r.engineWorld ?? engineWorld(r.query ?? '')).world}${r.world?.dir && r.world.dir !== 'published' ? ` (staged ${path.basename(r.world.dir)})` : ''}${r.query ? `  |  ${r.query}` : ''}${r.label && r.label !== 'run' ? `  |  ${r.label}` : ''}`,
    (flags.length ? `FLAGS ${flags.join(', ')}` : 'no flags') + ((r.why ?? []).find((w: string) => w.startsWith('no square exists')) ? `  |  ${(r.why as string[]).find(w => w.startsWith('no square exists'))!.toUpperCase()}` : '') + (r.colour && r.colour.ref === 'no ref' ? '  |  wall colour: no ref (no neighbour strip reads)' : ''),
    `edges photo ${e(r.edges.photo)}  game ${e(r.edges.game)}  |  openings (advisory) photo ${r.measure.photo.openings ?? '?'} game ${r.measure.game.openings ?? '?'}${r.advisory?.openings ? ' ' + r.advisory.openings : ''}  |  rel L photo ${r.colour?.photo?.rel ?? '?'} game ${r.colour?.game?.rel ?? '?'} (${r.colour?.ref ?? '?'})  |  skyline game ${r.skyline?.offset?.game?.medianM ?? (r.skyline?.offset?.game?.clipped ? 'clipped' : '?')} photo ${r.skyline?.offset?.photo?.medianM ?? (r.skyline?.offset?.photo?.clipped ? 'clipped' : '?')} crown ${r.wall.heightM} m`,
  ];
}

async function pairImage(dir: string, r: any, halfPx: number, fontPx: number): Promise<Buffer> {
  const pose: FramePose = r.pose, wall: WallQuad = r.wall;
  const [ph, gm] = await Promise.all([half(path.join(dir, 'photo.jpg'), pose, wall, halfPx), half(path.join(dir, 'game.png'), pose, wall, halfPx)]);
  const lines = captionLines(r), capH = Math.round(fontPx * 1.45 * lines.length + fontPx * 0.8), W = halfPx * 2 + 6;
  const flagged = Object.values(r.flags ?? {}).some(Boolean);
  const svg = `<svg width="${W}" height="${capH}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#111"/>${lines.map((l, i) => `<text x="8" y="${Math.round(fontPx * 1.2 + i * fontPx * 1.45)}" font-family="Helvetica, Arial, sans-serif" font-size="${fontPx}" fill="${i === 2 && flagged ? '#ffb347' : '#eee'}">${esc(l)}</text>`).join('')}</svg>`;
  const labels = `<svg width="${W}" height="${halfPx}" xmlns="http://www.w3.org/2000/svg"><text x="8" y="${fontPx + 6}" font-family="Helvetica, Arial, sans-serif" font-size="${fontPx}" fill="#fff" stroke="#000" stroke-width="0.6">panorama</text><text x="${halfPx + 14}" y="${fontPx + 6}" font-family="Helvetica, Arial, sans-serif" font-size="${fontPx}" fill="#fff" stroke="#000" stroke-width="0.6">game</text></svg>`;
  return sharp({ create: { width: W, height: halfPx + capH, channels: 3, background: '#111' } })
    .composite([{ input: ph, left: 0, top: 0 }, { input: gm, left: halfPx + 6, top: 0 }, { input: Buffer.from(labels), left: 0, top: 0 }, { input: Buffer.from(svg), left: 0, top: halfPx }]).jpeg({ quality: 82 }).toBuffer();
}

const labText = (l: any) => l ? `L ${l.L.toFixed(2)} C ${l.C.toFixed(3)} h ${l.h}°` : '?';
/** photo | before | after at gallery size (3 x 520 px, <= 1600 px wide), the wall outline on each, the change on the caption. */
async function tripleImage(dir: string, beforeDir: string, r: any, halfPx = 520, fontPx = 14): Promise<Buffer> {
  const pose: FramePose = r.pose, wall: WallQuad = r.wall, c = r.compare;
  const [ph, bf, af] = await Promise.all([half(path.join(dir, 'photo.jpg'), pose, wall, halfPx), half(path.join(beforeDir, 'game.png'), pose, wall, halfPx), half(path.join(dir, 'game.png'), pose, wall, halfPx)]);
  const W = halfPx * 3 + 12, d = (k: 'before' | 'after') => { const x = c.drawn?.[k]; return x ? (x.specRecipeWall ? `spec ${x.specRecipeWall}` : x.heldBrick ? 'held brick' : 'period') : '?'; };
  const lines = [
    `${r.key !== r.pandId ? r.key + ' ' : ''}${r.pandId}  ${r.street || '?'}  |  target wall ${c.pct}% of pixels changed (mean OKLab dE ${c.meanDE})${c.same ? '  SAME: the flag did not reach the pixels' : ''}`,
    `wall OKLab  photo ${labText(c.lab.photo)}  |  before ${labText(c.lab.before)} (${d('before')})  |  after ${labText(c.lab.after)} (${d('after')})`,
  ];
  const capH = Math.round(fontPx * 1.45 * lines.length + fontPx * 0.8);
  const svg = `<svg width="${W}" height="${capH}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#111"/>${lines.map((l, i) => `<text x="8" y="${Math.round(fontPx * 1.2 + i * fontPx * 1.45)}" font-family="Helvetica, Arial, sans-serif" font-size="${fontPx}" fill="${i === 0 && c.same ? '#ffb347' : '#eee'}">${esc(l)}</text>`).join('')}</svg>`;
  const label = (t: string, x: number) => `<text x="${x}" y="${fontPx + 6}" font-family="Helvetica, Arial, sans-serif" font-size="${fontPx}" fill="#fff" stroke="#000" stroke-width="0.6">${esc(t)}</text>`;
  const labels = `<svg width="${W}" height="${halfPx}" xmlns="http://www.w3.org/2000/svg">${label('panorama', 8)}${label(`before ${path.basename(path.dirname(beforeDir))}`, halfPx + 14)}${label(`after ${r.label}`, 2 * halfPx + 20)}</svg>`;
  return sharp({ create: { width: W, height: halfPx + capH, channels: 3, background: '#111' } })
    .composite([{ input: ph, left: 0, top: 0 }, { input: bf, left: halfPx + 6, top: 0 }, { input: af, left: 2 * halfPx + 12, top: 0 }, { input: Buffer.from(labels), left: 0, top: 0 }, { input: Buffer.from(svg), left: 0, top: halfPx }]).jpeg({ quality: 80 }).toBuffer();
}

async function contactSheets(out: string, results: any[], title: string): Promise<string[]> {
  const files: string[] = [], per = 6, cols = 2, halfPx = 390, fontPx = 11; // 1596 px wide: the screenshots repo takes <= 1600 px, <= 400 kB
  for (let s = 0; s * per < results.length; s++) {
    const slice = results.slice(s * per, (s + 1) * per);
    const tiles = await Promise.all(slice.map(r => pairImage(path.join(out, r.key), r, halfPx, fontPx)));
    const metas = await Promise.all(tiles.map(t => sharp(t).metadata()));
    const tw = metas[0].width!, th = Math.max(...metas.map(m => m.height!)), gap = 8, head = 34;
    const W = cols * tw + (cols + 1) * gap, H = head + Math.ceil(slice.length / cols) * (th + gap) + gap;
    const t = `<svg width="${W}" height="${head}" xmlns="http://www.w3.org/2000/svg"><text x="${gap}" y="23" font-family="Helvetica, Arial, sans-serif" font-size="15" fill="#fff">${esc(`${title} — sheet ${s + 1} of ${Math.ceil(results.length / per)}  (left: panorama cut, right: game; cyan: BAG wall outline)`)}</text></svg>`;
    const file = path.join(out, `contact-${s + 1}.jpg`);
    await sharp({ create: { width: W, height: H, channels: 3, background: '#222' } })
      .composite([{ input: Buffer.from(t), left: 0, top: 0 }, ...tiles.map((tile, i) => ({ input: tile, left: gap + (i % cols) * (tw + gap), top: head + Math.floor(i / cols) * (th + gap) }))])
      .jpeg({ quality: 70, mozjpeg: true }).toFile(file);
    files.push(file);
  }
  return files;
}

// ---- post: checks per pand ------------------------------------------------------------------------------------------
async function post(prep: Prepared, args: Args, job: any): Promise<any> {
  const dir = path.join(args.out, prep.key);
  const gamePath = path.join(dir, 'game.png'), gameJson = path.join(dir, 'game.json');
  if (!fs.existsSync(gamePath) || !fs.existsSync(gameJson)) return { ...prep, error: 'no game frame (browser run failed for this pose)' };
  const g = JSON.parse(fs.readFileSync(gameJson, 'utf8'));
  const photo = await readRgb(path.join(dir, 'photo.jpg')), gameRaw = await readRgb(gamePath);
  const game = gameRaw.width === prep.pose.width ? gameRaw : await (async () => { const { data, info } = await sharp(gamePath).removeAlpha().resize(prep.pose.width, prep.pose.height, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true }); return { width: info.width, height: info.height, data: new Uint8Array(data) }; })();
  const frame = frameFor(prep.pose);
  const edges = { photo: edgeOffsets(photo, frame, prep.pose, prep.wall), game: edgeOffsets(game, frame, prep.pose, prep.wall) };
  // A model's hit carries landmarkId (the model key; frames from before the spec returned it name it by its keys).
  // A split pand's part feature (`landmark-part:<model>:<pand>`, drawn generic while its model is not placed) is the target
  // piece when the entry targets the part: read it as the model's hit; for the rest it stays another building.
  const partHit = (h: any) => prep.part && h && isPartFeatureId(String(h.id ?? '')) && String(h.id).startsWith(`${PART_PREFIX}${prep.part}:`);
  const hits: Hit[] = (g.picks?.hits ?? []).map((h: any) => partHit(h) ? { ...h, model: prep.part } : h && !h.model && String(h.keys ?? '').includes('landmarkId') ? { ...h, model: (prep.part ?? coverOf(prep.pandId)) ?? 'model' } : h);
  const picks = readPicks(prep.samples, hits, prep.pandId, (prep.part ?? coverOf(prep.pandId)));
  const cols = new Set<number>();
  prep.samples.forEach((s, i) => { const h = hits[i]; if (s.zone === 'above' && s.v >= prep.wall.heightM + 1.2 && h && (bare(h.id) === prep.pandId || ((prep.part ?? coverOf(prep.pandId)) && (h.id === (prep.part ?? coverOf(prep.pandId)) || h.model === (prep.part ?? coverOf(prep.pandId)))))) cols.add(Math.round(s.u * 10)); });
  const measure = { photo: measureHalf(photo, frame, prep.pose, prep.wall), game: measureHalf(game, frame, prep.pose, prep.wall) };
  const sky = { photo: skyline(photo, frame, prep.pose, prep.wall), game: skyline(game, frame, prep.pose, prep.wall) };
  const skyOff = { game: skylineMedian(sky.game), photo: skylineMedian(sky.photo), crownM: prep.wall.heightM };
  const colour = relativeColour(photo, game, frame, prep.pose, prep.wall);
  const flags = flagsFor(picks, measure.game, measure.photo, { crownM: prep.wall.heightM, game: skyOff.game.medianM, photo: skyOff.photo.medianM, above: cols.size }, colour);
  const advisory = { openings: openingsNote(measure.game, measure.photo, flags.missing) };
  const fpsUsed = g.picks?.fps ?? null;
  // The pand's wall colour (OKLab) in each half, and with --before the same wall in the earlier run's frame.
  const lab = { photo: wallLab(photo, frame, prep.pose, prep.wall), game: wallLab(game, frame, prep.pose, prep.wall) };
  let compare: Record<string, unknown> | null = null;
  if (args.before) {
    const beforePng = path.join(args.before, prep.key, 'game.png'), beforeJson = path.join(args.before, prep.key, 'game.json');
    if (!fs.existsSync(beforePng)) compare = { before: args.before, error: 'no before frame' };
    else {
      const before = await readSized(beforePng, prep.pose.width, prep.pose.height), change = wallChange(before, game, frame, prep.pose, prep.wall);
      compare = { before: args.before, ...(change ?? { error: 'wall off frame' }), lab: { photo: lab.photo, before: wallLab(before, frame, prep.pose, prep.wall), after: lab.game },
        drawn: { before: fs.existsSync(beforeJson) ? JSON.parse(fs.readFileSync(beforeJson, 'utf8')).drawn ?? null : null, after: g.drawn ?? null } };
      if (change?.same) {
        (flags as Record<string, unknown>).sameAsBefore = `target wall ${change.pct}% changed vs ${path.basename(args.before)} (< ${WALL_SAME_PCT}%): the compared flag did not reach these pixels`;
        console.warn(`WARNING ${prep.pandId} ${prep.key}: before == after on the target wall (${change.pct}% of its pixels changed, mean OKLab dE ${change.meanDE}); this pair proves nothing`);
      }
    }
  }
  const r = { pandId: prep.pandId, key: prep.key, street: prep.street, label: args.label, query: job.query, engineWorld: engineWorld(job.query, process.env.WORLD_DIR), route: prep.route, why: prep.why, wall: prep.wall, wallLenM: prep.wallLenM, pick: prep.pick, ...(prep.years ? { years: prep.years } : {}), pose: prep.pose, hfovDeg: prep.hfovDeg, fps: fpsFor(prep.pose), fpsUsed, foliage: prep.foliage, candidates: prep.candidates, edges, skyline: { ...sky, offset: skyOff }, picks, measure, colour, lab, ...(compare ? { compare } : {}), drawn: g.drawn ?? null, ...(g.world ? { world: g.world } : {}), flags, advisory, settle: g.settle, ms: g.ms,
    ...(args.rule10 ? { rule10: { use: FLAGS_ONLY, likeness: prep.likeness ?? null } } : {}) };
  fs.writeFileSync(path.join(dir, 'pose.json'), JSON.stringify(r, null, 1));
  fs.writeFileSync(path.join(dir, 'pair.jpg'), await pairImage(dir, r, 720, 15));
  if (compare && !compare.error) fs.writeFileSync(path.join(dir, 'triple.jpg'), await tripleImage(dir, path.join(args.before!, prep.key), r));
  return r;
}

function quantile(xs: number[], q: number) { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : NaN; }

type Job = { out: string; query: string; width: number; height: number; reopenEvery: number; settleMs: number; poses: Array<{ key: string; pandId?: string; out?: string; query?: string; lngLat: [number, number]; headingDeg: number; fps: Record<string, unknown>; picks: Array<[number, number]>; likeness?: ReturnType<typeof likenessJobPose> }>; rule10?: Rule10Job };
export const jobFor = (args: Args, prepared: Prepared[]): Job => ({ out: args.out, query: args.query, width: FRAME_W, height: FRAME_H, reopenEvery: args.reopenEvery, settleMs: 1200, poses: prepared.map(p => ({ key: p.key, pandId: p.pandId, out: args.out, query: args.query, lngLat: p.pose.lngLat, headingDeg: p.pose.headingDeg, fps: fpsFor(p.pose) as Record<string, unknown>, picks: p.samples.map(s => [s.x, s.y] as [number, number]), ...(p.likeness ? { likeness: likenessJobPose(p.likeness) } : {}) })),
  ...(args.rule10 ? { rule10: rule10Job(args, prepared) } : {}) });
/** Rule 10's job fields: pixel ratio, the likeness pages' extra query, and the list's as-played rider. */
function rule10Job(args: Args, prepared: Prepared[]): Rule10Job {
  const r10 = args.rule10!, rider = r10.asPlayed && prepared.length ? asPlayedFor(prepared, r10.asPlayedBackM) : null;
  const pins = rule10Pins(args.query, r10.dpr);
  return { dpr: r10.dpr, likenessQuery: [pins, r10.likenessTrees === 'hide' ? 'trees3d=0' : ''].filter(Boolean).join('&'), asPlayedQuery: pins, asPlayed: rider ? [{ out: args.out, lngLat: rider.lngLat, headingDeg: rider.headingDeg }] : [] };
}

/** Pick, pose and cut every entry of one input; writes <out>/prepared.json and <out>/job.json. */
/** BAG outline (RD) and 3DBAG 70th-percentile roof height of a pand that is not in the building tiles. */
async function bagFootprint(id: string): Promise<Footprint | null> {
  const bag = normId(id).replace('NL.IMBAG.Pand.', '');
  const wfs: any = await cachedJson(`https://service.pdok.nl/lv/bag/wfs/v2_0?service=WFS&version=2.0.0&request=GetFeature&typeName=bag:pand&outputFormat=application/json&srsName=urn:ogc:def:crs:EPSG::28992&count=1&filter=${encodeURIComponent(`<Filter><PropertyIsEqualTo><PropertyName>identificatie</PropertyName><Literal>${bag}</Literal></PropertyIsEqualTo></Filter>`)}`);
  const g = wfs?.features?.[0]?.geometry;
  if (!g) return null;
  const ring = (g.type === 'Polygon' ? g.coordinates[0] : g.coordinates[0][0]).map((p: number[]) => ({ x: p[0], y: p[1] }));
  let height = 12;
  try { const d: any = await cachedJson(`https://api.3dbag.nl/collections/pand/items/NL.IMBAG.Pand.${bag}`); const a = d.feature.CityObjects[`NL.IMBAG.Pand.${bag}`].attributes; height = Math.max(3, a.b3_h_dak_70p - a.b3_h_maaiveld); } catch { /* keep 12 m */ }
  return { id: normId(bag), ring, height };
}
async function prepareAll(args: Args): Promise<{ prepared: Prepared[]; skipped: Skipped[] }> {
  const prepared: Prepared[] = [], skipped: Skipped[] = [];
  const t0 = Date.now();
  fs.mkdirSync(args.out, { recursive: true });
  const hits = new Map<Entry, Prepared>();
  if (args.reusePhotos) for (const e of args.pands) { const c = cachedPrep(e, args); if (c) hits.set(e, c); }
  const misses = args.pands.filter(e => !hits.has(e));
  if (misses.length) await loadRoads();
  const found = misses.length ? await findPands(misses.map(p => p.id)) : new Map();
  // A pand missing from the building tiles (De Mirandabad's 1979 hall, 2026-11-15) is framed from its BAG outline (PDOK WFS, CC0)
  // and its 3DBAG height (CC BY 4.0), as landmark-brief.ts does, instead of being skipped.
  for (const e of misses) if (/^\d{16}$|^NL\.IMBAG\.Pand\.\d{16}$/.test(e.id) && !found.has(normId(e.id))) { const fp = await bagFootprint(e.id).catch(() => null); if (fp) { found.set(normId(e.id), fp); console.log(`${e.id}: not in the building tiles, BAG outline from PDOK WFS (height ${fp.height.toFixed(1)} m from 3DBAG)`); } }
  for (const e of args.pands) {
    const hit = hits.get(e);
    if (hit) { prepared.push(hit); console.log(`${e.id}: cached pick, pose and photo (${hit.street} pano ${hit.pick.timestamp.slice(0, 10)}), ${hit.route}`); continue; }
    try {
      // an OSM way id (w…) names the tile feature of a pand the BAG tiles lack (Mauritskade 61): findPands keys it bare
      const piece = await pieceOf(e, found.get(normId(e.id)) ?? found.get(e.id));
      if (piece.part) e.part = piece.part;
      const r = await prepare(e, piece.fp, args);
      if ('skip' in r) { skipped.push(r); console.log(`${e.id}: skipped (${r.skip})`); }
      else { prepared.push(r); storePrep(e, args, r); console.log(`${e.id}: ${r.street} pano ${r.pick.timestamp.slice(0, 10)}${r.years?.stale ? ` (STALE: ${r.years.stale})` : ''} ${r.pick.distM.toFixed(1)} m, heading ${r.pose.headingDeg.toFixed(0)}, look-down ${r.pose.lookDownDeg.toFixed(1)}, vfov ${r.pose.vfovDeg}${r.pose.clipped.length ? ` (clipped ${r.pose.clipped})` : ''}, ${r.route}`); }
    } catch (err) { skipped.push({ pandId: e.id, skip: `error: ${(err as Error).message}` }); console.log(`${e.id}: error ${(err as Error).message}`); }
  }
  const ordered = spatialOrder(prepared);
  fs.writeFileSync(path.join(args.out, 'prepared.json'), JSON.stringify({ prepared: ordered, skipped }, null, 1));
  fs.writeFileSync(path.join(args.out, 'job.json'), JSON.stringify(jobFor(args, ordered)));
  console.log(`prepared ${ordered.length}, skipped ${skipped.length} in ${((Date.now() - t0) / 1000).toFixed(0)} s${hits.size ? ` (${hits.size} from the cache)` : ''}; job ${path.join(args.out, 'job.json')}`);
  return { prepared: ordered, skipped };
}

/** One browser session for a job file, in a queue slot (the canal-pw.sh nesting guard keeps a wrapped caller in its slot). */
function runBrowser(jobFile: string): void {
  const port = process.env.PW_PORT ?? (fs.existsSync('.worktree-port') ? fs.readFileSync('.worktree-port', 'utf8').trim() : '');
  if (!port) { console.error('set PW_PORT (a private port): Playwright reuses whatever server holds its port'); process.exit(2); }
  const res = spawnSync(process.env.CANAL_PW ?? '/tmp/canal-pw.sh', ['npx', 'playwright', 'test', 'tests/e2e/house-frames.spec.ts', `--project=${process.env.HOUSE_FRAMES_PROJECT ?? 'desktop'}`, '--reporter=line'], { stdio: 'inherit', env: { ...process.env, PW_PORT: port, HOUSE_FRAMES_JOB: path.resolve(jobFile) } });
  if (res.status !== 0) console.error(`browser run exited ${res.status}; posting whatever frames exist`);
}

/** Checks, pairs, sheets and summary for one input's out dir (after its frames exist). */
async function postAll(args: Args, prepared: Prepared[], skipped: Skipped[]): Promise<void> {
  const job = JSON.parse(fs.readFileSync(path.join(args.out, 'job.json'), 'utf8'));
  const results: any[] = [];
  for (const p of prepared) { const r = await post(p, args, job); results.push(r); if (r.error) console.log(`${p.pandId}: ${r.error}`); }
  const ok = results.filter(r => !r.error);
  const photoEdges = ok.flatMap(r => r.edges.photo.filter((e: EdgeRead) => e.found && e.side !== 'crown').map((e: EdgeRead) => Math.abs(e.offsetPct)));
  const gameEdges = ok.flatMap(r => r.edges.game.filter((e: EdgeRead) => e.found && e.side !== 'crown').map((e: EdgeRead) => Math.abs(e.offsetPct)));
  const timings = fs.existsSync(path.join(args.out, 'browser-timings.json')) ? JSON.parse(fs.readFileSync(path.join(args.out, 'browser-timings.json'), 'utf8')) : null;
  const sheets = await contactSheets(args.out, ok, `house:frames ${args.inputName || ''} ${args.label !== 'run' ? args.label : ''} ${args.query}`.trim());
  if (args.rule10) sheets.push(...await rule10SheetsFor(args, ok, job));
  const summary = {
    input: args.inputName, label: args.label, query: args.query, pands: args.pands.length, prepared: prepared.length, skipped, framed: ok.length,
    alignment: { photoEdges: photoEdges.length, medianPct: +quantile(photoEdges, 0.5).toFixed(2), p90Pct: +quantile(photoEdges, 0.9).toFixed(2), over3: ok.flatMap(r => r.edges.photo.filter((e: EdgeRead) => e.found && e.side !== 'crown' && Math.abs(e.offsetPct) > 3).map((e: EdgeRead) => `${r.pandId} ${e.side} ${e.offsetPct}%`)), gameEdges: gameEdges.length, gameMedianPct: +quantile(gameEdges, 0.5).toFixed(2) },
    flags: Object.fromEntries(['missing', 'otherBuilding', 'neighbourCovers', 'roofOffset', 'wallColour', 'sameAsBefore'].map(k => [k, ok.filter(r => r.flags[k]).map(r => r.pandId)])),
    advisory: { possibleBlankWall: ok.filter(r => r.advisory?.openings).map(r => r.pandId) },
    colourScores: ok.map(r => [r.pandId, r.colour?.score ?? null]),
    ...(args.before ? { compare: { before: args.before, pairs: ok.filter(r => r.compare && !r.compare.error).length, same: ok.filter(r => r.compare?.same).map(r => r.key), changedPct: ok.map(r => [r.key, r.compare?.pct ?? null]) } } : {}),
    throughput: timings ? { poses: timings.poses, wallS: +(timings.wallMs / 1000).toFixed(1), pairsPerMin: +(timings.poses / (timings.wallMs / 60000)).toFixed(2), opened: timings.opened, settleMedianS: +(quantile(timings.timings.map((t: any) => t.settle), 0.5) / 1000).toFixed(1), ...(timings.batch ? { batch: timings.batch } : {}) } : null,
    sheets,
  };
  fs.writeFileSync(path.join(args.out, 'summary.json'), JSON.stringify(summary, null, 1));
  console.log(JSON.stringify({ ...summary, skipped: skipped.length }, null, 1));
  const same = (summary as any).compare?.same as string[] | undefined;
  if (same?.length) console.warn(`WARNING: ${same.length} of ${(summary as any).compare.pairs} before/after pairs are the same on the target wall (${same.join(', ')}): the compared flag did not reach their pixels. Check the world (baked cells ignore runtime flags), the mesh worker's flags (engine/workerPool.ts withWorkerFlags) and the pand's guard before reading these pairs as a result.`);
}

/** Rule 10 sheets: the as-played row (today | candidate), then one likeness row per pand (photo | today | candidate). */
async function rule10SheetsFor(args: Args, ok: any[], job: any): Promise<string[]> {
  const r10 = args.rule10!, before = args.before, label = args.label !== 'run' ? args.label : 'this run';
  const dprOf = (file: string) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')).dpr ?? null; } catch { return null; } };
  const today = (f: string) => before ? path.join(before, f) : path.join(args.out, f), cand = (f: string) => before ? path.join(args.out, f) : null;
  const beforeLabel = before ? `today (${path.basename(before)})` : `today (${label})`, candLabel = before ? `candidate (${label})` : 'candidate: pass --before <today run>';
  const rows: SheetRow[] = [];
  if (r10.asPlayed) {
    const cap = (dir: string) => `${asPlayedCaption(args.query, r10.dpr, dprOf(path.join(dir, 'as-played.json')))}`;
    rows.push({ title: `as played: the row from the rider's seat (${job.rule10?.asPlayed?.[0] ? `heading ${Math.round(job.rule10.asPlayed[0].headingDeg)}°` : 'no rider'})`,
      captions: ['(no photo for the chase view)', `${beforeLabel}: ${cap(before ?? args.out)}`, before ? `${candLabel}: ${cap(args.out)}` : candLabel],
      files: [null, today('as-played.png'), cand('as-played.png')] });
  }
  if (r10.likeness) for (const r of ok) {
    const l: LikenessPrep | undefined = r.rule10?.likeness;
    if (!l) continue;
    const g = (dir: string) => likenessCaption(args.query, r10.dpr, dprOf(path.join(dir, r.key, 'likeness.json')), r10.likenessTrees === 'hide' ? 'trees3d=0' : '');
    rows.push({ title: `${r.key !== r.pandId ? r.key + ' ' : ''}${r.pandId}  ${r.street || '?'}  |  ${l.note}`,
      captions: [`panorama ${l.pano.timestamp.slice(0, 10)} ${l.pano.distM} m obl ${l.pano.obliquityDeg}°${l.farBank ? ' (far bank)' : ''}, cut to the window: 72° lens${l.lp.shiftPx ? `, raised ${l.lp.shiftPx} px` : ''}${l.lp.clipped.length ? `, clipped ${l.lp.clipped.join('+')}` : ''}`,
        `${beforeLabel}: ${g(before ?? args.out)}`, before ? `${candLabel}: ${g(args.out)}` : candLabel],
      files: [path.join(args.out, r.key, 'likeness-photo.jpg'), today(path.join(r.key, 'likeness.png')), cand(path.join(r.key, 'likeness.png'))],
      outline: { lp: l.lp, wall: r.wall } });
  }
  return rows.length ? rule10Sheets(args.out, rows, `house:frames rule 10 ${args.inputName || ''} ${args.label !== 'run' ? args.label : ''}`.trim()) : [];
}
/** Review rule 8: every caption names the engine and the world (`?world=live` is iteration only; the compiled world-v1
 *  cells are what players get, published or a staged compile served per list by HOUSE_FRAMES_WORLDS). */
export function worldCaption(query: string, world?: { dir?: string } | null): string {
  const q = (query || '').replace(/^\?/, ''), engine = /(^|&)engine=(\w+)/.exec(q)?.[2] ?? 'own';
  const w = /(^|&)world=live\b/.test(q) ? 'world=live (iteration)' : world?.dir && world.dir !== 'published' ? `world-v1 staged ${path.basename(world.dir)}` : 'world-v1 published';
  return `engine ${engine}, ${w}${q ? `  |  ?${q}` : ''}`;
}

/** `--lists a.json:outA,b.json:outB`: one argv per list (`--list a.json --out outA` plus the shared flags). */
export function splitLists(argv: string[]): string[][] {
  const spec = arg(argv, 'lists')!;
  const shared: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--lists' || a === '--out' || a === '--list') { i++; continue; }
    if (a.startsWith('--lists=') || a.startsWith('--out=') || a.startsWith('--list=')) continue;
    shared.push(a);
  }
  return spec.split(',').filter(Boolean).map(entry => {
    // `<list.json>:<out>@<query>` (lane WC): this list's own query, joined to the shared --query (one flag per list in a batch)
    const at = entry.indexOf('@'), pair = at >= 0 ? entry.slice(0, at) : entry, listQuery = at >= 0 ? entry.slice(at + 1) : '';
    const i = pair.lastIndexOf(':');
    if (i <= 0 || i === pair.length - 1) throw new Error(`--lists entry "${entry}": want <list.json>:<out dir>[@<query>]`);
    return ['--list', pair.slice(0, i), '--out', pair.slice(i + 1), ...shared, ...(listQuery ? ['--list-query', listQuery] : [])];
  });
}

/**
 * The bundles that start the shared mesh pool (engine/workerPool.ts sharedWorkerPool: threeBuildingsBrowser.ts,
 * world/worldCells.ts in engine.bundle.js, ownGround/gameGround.ts) and the worker they start. Whichever layer asks
 * first starts the pool with ITS withWorkerFlags list, so a BUNDLES_DIR holding some of them runs the pool with the
 * committed flag list or worker: the retail-ground lane's dir had three-buildings, its worker and engine but not
 * own-ground-game, the committed ground bundle started the pool, and `retailGround=1` never reached the workers
 * (2026-11-14, game.json bundlesDir.workers showed the worker URL without the flag).
 */
export const POOL_BUNDLES = ['three-buildings.bundle.js', 'engine.bundle.js', 'own-ground-game.bundle.js', 'three-buildings-worker.bundle.js'] as const;
const POOL_BUILD: Record<string, string> = {
  'three-buildings.bundle.js': 'build:canal-three-buildings (its first esbuild step, --outfile into the dir)',
  'three-buildings-worker.bundle.js': 'build:canal-three-buildings (its second esbuild step, --outfile into the dir)',
  'engine.bundle.js': 'node scripts/build-canal-engine.mjs --outdir=<dir>',
  'own-ground-game.bundle.js': 'node scripts/build-3d-bundles.mjs --only=own-ground-game --outdir=<dir>',
};
/** A warning when BUNDLES_DIR holds some of POOL_BUNDLES but not all (null when it holds none or all). */
export function bundlesDirWarning(dir: string | undefined, has: (name: string) => boolean = name => fs.existsSync(path.join(dir!, name))): string | null {
  if (!dir) return null;
  const missing = POOL_BUNDLES.filter(n => !has(n));
  if (!missing.length || missing.length === POOL_BUNDLES.length) return null;
  return `WARNING: BUNDLES_DIR ${dir} holds some of the mesh pool's bundles but not ${missing.join(', ')}: the committed copies are served for those, and whichever layer starts the pool first sets the worker script's flags (engine/workerPool.ts withWorkerFlags), so a flag or worker change may never reach the pool. Build them into the dir (${missing.map(n => POOL_BUILD[n]).join('; ')}) or add ?workerPool=0. game.json bundlesDir lists what was served and the workers' URLs.`;
}

export async function main(argv = process.argv.slice(2)) {
  if (argv.includes('--help') || !argv.length) { console.log(HELP); return; }
  const bundlesWarn = bundlesDirWarning(process.env.BUNDLES_DIR);
  if (bundlesWarn) console.warn(bundlesWarn);
  if (engineWorld(arg(argv, 'query') ?? '').live) console.warn(WORLD_LIVE_WARNING);
  if (arg(argv, 'lists')) return batch(argv);
  const args = await parseArgs(argv);
  fs.mkdirSync(args.out, { recursive: true });
  let prepared: Prepared[] = [], skipped: Skipped[] = [];
  if (args.postOnly) ({ prepared, skipped } = JSON.parse(fs.readFileSync(path.join(args.out, 'prepared.json'), 'utf8')));
  else {
    if (!args.pands.length) { console.error('no pands: give --pands, --face, --buurt or --list\n\n' + HELP); process.exit(2); }
    ({ prepared, skipped } = await prepareAll(args));
    if (args.prepOnly || !prepared.length) return;
    runBrowser(path.join(args.out, 'job.json'));
  }
  await postAll(args, prepared, skipped);
}

/** Several lists, one browser session: every pose in one job, list after list, each written to its list's out. */
async function batch(argv: string[]) {
  const runs: Array<{ args: Args; prepared: Prepared[]; skipped: Skipped[] }> = [];
  for (const one of splitLists(argv)) {
    const args = await parseArgs(one), listQuery = arg(one, 'list-query');
    if (listQuery) args.query = [args.query.replace(/^\?/, ''), listQuery.replace(/^\?/, '')].filter(Boolean).join('&').replace(/^/, '?');
    if (args.before) args.before = path.join(args.before, path.basename(args.out));
    console.log(`== ${args.inputName} -> ${args.out}`);
    if (args.postOnly) { const p = JSON.parse(fs.readFileSync(path.join(args.out, 'prepared.json'), 'utf8')); runs.push({ args, ...p }); continue; }
    if (!args.pands.length) { console.error(`${args.inputName}: no pands`); process.exit(2); }
    runs.push({ args, ...(await prepareAll(args)) });
  }
  const first = runs[0].args;
  if (!first.postOnly && !first.prepOnly) {
    // List by list, each in its own spatial order: the spec re-opens the page where the out dir changes, so a list's
    // frames start from a fresh page exactly as in a separate run (interleaving lists would re-open at every switch).
    const poses = runs.flatMap(r => jobFor(r.args, r.prepared).poses);
    if (poses.length) {
      const jobFile = path.join(first.out, 'batch-job.json');
      const r10 = runs.map(r => jobFor(r.args, r.prepared).rule10).filter(Boolean) as Rule10Job[];
      fs.writeFileSync(jobFile, JSON.stringify({ ...jobFor(first, []), poses, ...(r10.length ? { rule10: { ...r10[0], asPlayed: r10.flatMap(j => j.asPlayed) } } : {}) }));
      console.log(`batch: ${poses.length} poses from ${runs.length} lists in one browser session; job ${jobFile}`);
      runBrowser(jobFile);
    }
  }
  if (first.prepOnly) return;
  for (const r of runs) { console.log(`== post ${r.args.inputName} -> ${r.args.out}`); await postAll(r.args, r.prepared, r.skipped); }
}

if (process.argv[1] && path.resolve(process.argv[1]).endsWith(path.join('scripts', 'house-frames', 'frames.ts'))) {
  main().catch(e => { console.error(e instanceof Error ? e.stack : e); process.exit(1); });
}
