/** One place's picture, drawn from the game's own city by the Node frame (src/canalRecall/nodeFrame). */
import fs from 'node:fs';
import path from 'node:path';
import type { CameraFrame } from '../../src/canalRecall/ownMap/mapCamera.ts';
import type { ViewPart } from '../../src/canalRecall/nodeFrame/scene.ts';
import type { LngLat, Place } from './places.ts';

export interface Drawing { rgba: Buffer; width: number; height: number; /** A tile's four corners on the picture, at street level and at its underside. */ corners?: { top: [number, number][]; bottom: [number, number][] } }

const SIZE = 560, DPR = 2, PITCH = 62, TURN = 25;
const M_LAT = 111_320;
const mLng = (lat: number) => M_LAT * Math.cos(lat * Math.PI / 180);

interface Model { id: string; landmarkId?: string; suppressOsmIds?: string[]; surveyed?: { anchor: LngLat }; instance?: { anchor: LngLat }; footprint?: { centre: LngLat } }
const anchorOf = (m: Model): LngLat | undefined => m.surveyed?.anchor ?? m.instance?.anchor ?? m.footprint?.centre;

interface Road { name?: string; highway?: string; path?: [number, number][]; paths?: [number, number][][] }

/** A sliced house: between the two shades of a tile's sides (sheet.ts). */
const SLICE = [150, 80, 55];
const WATER = /water/i, WATER_BLUE = [62, 128, 190];

/** Half a tile's side, metres. */
const TILE_M = { bridge: 34, water: 48, street: 34, park: 70, square: 48, building: 30, landmark: 30 } as const;
/** How far a tile's brick sides reach down. */
const TILE_DEPTH = 0.22;

export async function placeDrawer(root: string) {
  const { installCanvasShims } = await import('../../src/canalRecall/nodeFrame/shims.ts');
  installCanvasShims(root);
  const { renderNodeFrame } = await import('../../src/canalRecall/nodeFrame/scene.ts');
  const { gameModels, modelFile } = await import('../../src/canalRecall/nodeFrame/models.ts');
  const { cameraFrame } = await import('../../src/canalRecall/ownMap/mapCamera.ts');
  const { WorldCellReader } = await import('../../src/canalRecall/world/worldCells.ts');
  const { cellOf } = await import('../../src/canalRecall/world/cellGrid.ts');
  const { loadRoadExtract } = await import('../../src/canalRecall/routing/roadExtract.ts');
  const { FRONT_HIGHWAYS } = await import('../../src/canalRecall/streetFronts.ts');
  const { ORIGIN } = await import('../../src/canalRecall/threeBuildingFeatures.ts');
  const readFile = (async (url: string) => {
    try { return new Response(fs.readFileSync(url)); } catch { return new Response(null, { status: 404 }); }
  }) as unknown as typeof fetch;
  const cells = new WorldCellReader(path.join(root, 'public/data/extracts/amsterdam'), readFile, 32);
  const models = (await gameModels(root, [ORIGIN.lng, ORIGIN.lat], 1)).specs as Model[];
  const standing = models.filter(m => fs.existsSync(modelFile(root, (m as unknown as { modelUrl: string }).modelUrl)));

  /** The ground plans of a place's buildings, with their heights. */
  async function plans(place: Place): Promise<{ id: string; ring: LngLat[]; height: number }[]> {
    const wanted = new Set(place.buildings), found: { id: string; ring: LngLat[]; height: number }[] = [];
    const [ci, cj] = cellOf(place.at[0], place.at[1]);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      let cell;
      try { cell = await cells.cell(`${ci + i}_${cj + j}`); } catch { continue; }
      for (const b of cell.buildings as unknown as { id: string; geometry: { coordinates: unknown }; height?: number; properties?: { height?: number } }[]) {
        if (!wanted.has(b.id)) continue;
        let ring = b.geometry.coordinates as unknown[];
        while (Array.isArray((ring[0] as unknown[])[0])) ring = ring[0] as unknown[];
        found.push({ id: b.id, ring: ring as LngLat[], height: b.height ?? b.properties?.height ?? 14 });
      }
    }
    return found;
  }

  const roads = (await loadRoadExtract(new Uint8Array(fs.readFileSync(path.join(root, 'public/data/extracts/amsterdam/roads-v2/streets-routing.bin.gz'))))).features as unknown as Road[];

  /** The way a building faces: out of the wall that looks onto the nearest street, or onto the street it is named after. */
  function facing(place: Place, at: LngLat, rings: [number, number][][]): number | null {
    const k = mLng(at[1]), near: { a: [number, number]; b: [number, number]; own: boolean }[] = [];
    const named = place.name.replace(/[\d(,].*$/, '').trim().toLowerCase();
    for (const road of roads) {
      if (!FRONT_HIGHWAYS.has(road.highway ?? '')) continue;
      for (const line of road.paths ?? [road.path ?? []]) for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1], line[i]].map(([lat, lng]) => [(lng - at[0]) * k, (lat - at[1]) * M_LAT] as [number, number]);
        if (Math.min(Math.hypot(...a), Math.hypot(...b)) < 160) near.push({ a, b, own: !!named && road.name?.toLowerCase() === named });
      }
    }
    const nearest = (x: number, y: number, list: typeof near) => {
      let best = { d: Infinity, x: 0, y: 0 };
      for (const { a, b } of list) {
        const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
        const px = a[0] + dx * t - x, py = a[1] + dy * t - y, d = Math.hypot(px, py);
        if (d < best.d) best = { d, x: px, y: py };
      }
      return best;
    };
    const own = near.filter(r => r.own), onto = own.length ? own : near;
    if (!onto.length) return null;
    let best = Infinity, bearing: number | null = null;
    for (const ring of rings) for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1], [bx, by] = ring[i], length = Math.hypot(bx - ax, by - ay);
      if (length < 2.5) continue;
      const mx = (ax + bx) / 2, my = (ay + by) / 2, to = nearest(mx, my, onto);
      let nx = (by - ay) / length, ny = (ax - bx) / length;
      if (insideOf([...ring], mx + nx * 0.4, my + ny * 0.4, 0)) { nx = -nx; ny = -ny; }
      const looks = (to.x * nx + to.y * ny) / (to.d || 1);
      const cost = to.d + (1 - looks) * 12 - Math.min(length, 12) * 0.25;
      if (cost < best) { best = cost; bearing = Math.atan2(nx, ny) * 180 / Math.PI; }
    }
    if (bearing !== null) return bearing;
    const to = nearest(0, 0, onto);
    return Math.atan2(to.x, to.y) * 180 / Math.PI;
  }

  async function shoot(at: LngLat, bearing: number, radiusM: number, raiseM: number, part: ViewPart) {
    const mpp = radiusM / (SIZE * 0.46), zoom = Math.log2(40_075_016 * Math.cos(at[1] * Math.PI / 180) / 512 / mpp);
    const frame: CameraFrame = cameraFrame({ center: [0, 0], zoom, pitch: PITCH, bearing, elevation: 0 } as never, { width: SIZE, height: SIZE }, at[1]);
    frame.eye = [frame.eye[0], frame.eye[1], frame.eye[2] + raiseM] as never;
    const result = await renderNodeFrame({ lngLat: at, frame, width: SIZE, height: SIZE, dpr: DPR, center: at, zoom, aerial: true, part },
      { root, cacheDir: path.join(root, '.cache/node-frame'), furniture: false, shells: false });
    const { width, height, rgba, ids } = result.image;
    const data = Buffer.from(rgba);
    for (let i = 0; i < ids.length; i++) {
      const k = i * 4;
      if (ids[i] < 0) data[k + 3] = 0;
      // A house the tile's edge goes through is solid, in the brick of the tile's own sides.
      else if (part.ground && result.sliced(i)) SLICE.forEach((v, c) => { data[k + c] = v; });
      // Seen from this high the game's canals are nearly black; on a picture this small water has to read as water.
      else if (WATER.test(result.drawnAt(i) ?? '')) WATER_BLUE.forEach((v, c) => { data[k + c] = Math.min(255, v + (data[k + c] - 40) * 0.5); });
    }
    return { data, width, height, frame, names: result };
  }

  async function alone(place: Place): Promise<Drawing | string> {
    const ground = await plans(place), own = new Set(place.buildings);
    const near = (m: Model, metres: number) => { const a = anchorOf(m); return !!a && Math.hypot((a[0] - place.at[0]) * mLng(a[1]), (a[1] - place.at[1]) * M_LAT) < metres; };
    // Its own model, or the model it is one house of; a statue has no building, so it goes by where it stands.
    const named = standing.filter(m => m.landmarkId === place.id);
    const drawn = named.length ? named : place.buildings.length ? standing.filter(m => m.suppressOsmIds?.some(id => own.has(String(id)))) : standing.filter(m => near(m, 14) && !(m.suppressOsmIds?.length));
    if (!ground.length && !drawn.length) return 'nothing of it stands in the game';
    const points = (named.length ? [] : ground).flatMap(g => g.ring);
    const shared = !named.length && drawn.some(m => (m.suppressOsmIds ?? []).some(id => !own.has(String(id))));
    const at: LngLat = points.length ? [(Math.min(...points.map(p => p[0])) + Math.max(...points.map(p => p[0]))) / 2, (Math.min(...points.map(p => p[1])) + Math.max(...points.map(p => p[1]))) / 2] : anchorOf(drawn[0]) ?? place.at;
    const flat = ground.map(g => g.ring.map(p => [(p[0] - at[0]) * mLng(at[1]), (p[1] - at[1]) * M_LAT] as [number, number]));
    const reach = Math.max(3, ...flat.flat().map(p => Math.hypot(p[0], p[1])));
    const tall = Math.max(points.length ? 6 : 3, ...ground.map(g => g.height));
    const ids = new Set(drawn.map(m => m.id));
    const inside = (x: number, y: number) => flat.some(ring => insideOf(ring, x, y, 1.1));
    const front = facing(place, at, flat) ?? 180;
    const part: ViewPart = {
      pands: own, models: id => ids.has(id), radiusM: Math.max(60, reach + 60), ground: false,
      draws: name => name === 'detail' || /^(model|retail-fit)\//.test(name) || [...own].some(id => name === `type/${id}`),
      // One house of a row's model: the row is cut at its walls.
      ...(shared && flat.length ? { cut: (name: string, x: number, y: number) => /^(model|retail-fit)\//.test(name) && !inside(x, y) } : {}),
    };
    // The camera stands on the street and looks at the front, a little from the side. Too far out is drawn again closer.
    let radius = Math.hypot(reach, tall), raise = tall * 0.42, shot = await shoot(at, (front + 180 + TURN) % 360, radius, raise, part);
    for (let tries = 0; tries < 9; tries++) {
      const box = boxOf(shot.data, shot.width, shot.height);
      if (!box) return 'drawn empty';
      const clipped = box.x0 === 0 || box.y0 === 0 || box.x1 === shot.width - 1 || box.y1 === shot.height - 1;
      const fill = Math.max(box.x1 - box.x0, box.y1 - box.y0) / shot.width;
      if (!clipped && fill > 0.55) break;
      const mpp = radius / (SIZE * 0.46) / DPR;
      if (clipped) radius *= 1.6; else { raise += (shot.height / 2 - (box.y0 + box.y1) / 2) * mpp; radius *= fill / 0.8; }
      shot = await shoot(at, (front + 180 + TURN) % 360, radius, raise, part);
    }
    return { rgba: shot.data, width: shot.width, height: shot.height };
  }

  async function tile(place: Place): Promise<Drawing | string> {
    const half = TILE_M[place.kind], k = mLng(place.at[1]);
    // Along the line at its middle: a bridge crosses the picture, a street runs into it.
    let along = 0;
    if (place.line) {
      const near = place.line.map(p => ({ p, d: Math.hypot((p[0] - place.at[0]) * k, (p[1] - place.at[1]) * M_LAT) })).filter(q => q.d < half * 1.5).map(q => q.p);
      const [a, b] = near.length > 1 ? [near[0], near[near.length - 1]] : [place.line[0], place.line[place.line.length - 1]];
      along = Math.atan2((b[0] - a[0]) * k, (b[1] - a[1]) * M_LAT) * 180 / Math.PI;
    }
    const turn = along * Math.PI / 180, c = Math.cos(turn), s = Math.sin(turn);
    const off = (x: number, y: number) => Math.abs(x * c - y * s) > half || Math.abs(x * s + y * c) > half;
    const houses = place.kind !== 'bridge' && place.kind !== 'water';
    const part: ViewPart = {
      radiusM: half * 1.6 + 60, ground: true, pands: houses ? undefined : new Set(),
      models: id => !houses ? /bridge|brug|sluis/i.test(id) : true,
      draws: name => !/^shell\//.test(name),
      cut: (_name, x, y) => off(x, y),
    };
    const shot = await shoot(place.at, (along + 45) % 360, half * 1.5, 0, part);
    if (!boxOf(shot.data, shot.width, shot.height)) return 'drawn empty';
    const { eye, right, up, forward, focal } = shot.frame, dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const project = (x: number, y: number, z: number): [number, number] => {
      const q = [x - eye[0], y - eye[1], z - eye[2]], f = focal * DPR / dot(q, forward);
      return [shot.width / 2 + dot(q, right) * f, shot.height / 2 - dot(q, up) * f];
    };
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [(u * c + v * s) * half, (-u * s + v * c) * half] as const);
    return { rgba: shot.data, width: shot.width, height: shot.height, corners: {
      top: corners.map(([x, y]) => project(x, y, -1.4)), bottom: corners.map(([x, y]) => project(x, y, -1.4 - half * TILE_DEPTH)) } };
  }

  return (place: Place) => (place.shows === 'alone' ? alone(place) : tile(place));
}

/** In the ring, or within `margin` metres of it. */
export function insideOf(ring: [number, number][], x: number, y: number, margin: number): boolean {
  let inside = false, near = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[j], [bx, by] = ring[i], dx = bx - ax, dy = by - ay;
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    near ||= Math.hypot(ax + dx * t - x, ay + dy * t - y) <= margin;
  }
  return inside || near;
}

export function boxOf(rgba: Uint8Array, width: number, height: number) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (rgba[(y * width + x) * 4 + 3] > 90) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y;
  }
  return x1 < 0 ? null : { x0, y0, x1, y1 };
}
