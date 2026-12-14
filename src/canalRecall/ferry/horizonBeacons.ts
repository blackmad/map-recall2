import { connectedTerminals, type FerryLink, type Point, type Terminal, type VesselKind } from './network';

export const PIXELS_PER_METER = 3;

/** Furthest pier/dock shown on the horizon when aboard a ferry or canalboat (2,200 m). */
export const WATER_BEACON_MAX_PX = 2200 * PIXELS_PER_METER;
/** Within this range (150 m) a dock beacon pulses/highlights as an immediate landing zone. */
export const WATER_BEACON_CLOSE_PX = 150 * PIXELS_PER_METER;
/** Furthest canalboat dock beacon shown while cycling (260 m). */
export const BIKE_DOCK_MAX_PX = 260 * PIXELS_PER_METER;
/** Within this range (50 m) a canalboat dock highlights as ready to board. */
export const BIKE_DOCK_CLOSE_PX = 50 * PIXELS_PER_METER;
/** Maximum on-screen horizon beacons drawn at once so the shoreline stays clean. */
export const MAX_HORIZON_BEACONS = 5;

export interface ScreenProjection {
  x: number;
  y: number;
  offView?: boolean;
}

export interface BeaconViewport {
  width: number;
  height: number;
  /** Minimum y for beacon pills (keeps clear of top HUD/banner). */
  topMargin?: number;
  /** Horizontal inset from viewport edges. */
  sideMargin?: number;
  /** Preferred horizon ceiling for far piers so they sit clearly above the waterline. */
  horizonBandY?: number;
}

export interface HorizonBeacon {
  id: string;
  name: string;
  distanceM: number;
  kind: VesselKind;
  /** `'disembark'` when aboard a ferry/boat heading for a bike landing; `'board-boat'` when cycling near a canal dock. */
  action: 'disembark' | 'board-boat';
  /** True for the connected destination pier of the current ferry route. */
  primary: boolean;
  /** True when close enough to begin docking / boarding. */
  close: boolean;
  /** Projected shoreline point in canvas coordinates. */
  anchorX: number;
  anchorY: number;
  /** Badge centre Y (elevated above the shoreline with a vertical stem). */
  badgeY: number;
}

export interface OffscreenDockHint {
  side: 'left' | 'right';
  name: string;
  distanceM: number;
  kind: VesselKind;
  primary: boolean;
}

export interface HorizonBeaconLayout {
  beacons: HorizonBeacon[];
  edgeHint: OffscreenDockHint | null;
}

export interface BeaconPlayer extends Point {
  angle: number;
  ferryOrigin?: Terminal | null;
  ferryVessel?: VesselKind;
  ferryUnarmed?: readonly string[];
}

function normalizeAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function clusterAnchor(cluster: readonly Terminal[]): { x: number; y: number; name: string; id: string; kind: VesselKind } {
  let sx = 0, sy = 0;
  for (const t of cluster) { sx += t.x; sy += t.y; }
  const first = cluster[0];
  return {
    x: sx / cluster.length,
    y: sy / cluster.length,
    name: first.name,
    id: first.id,
    kind: first.kind === 'boat' ? 'boat' : 'ferry',
  };
}

/**
 * Compute horizon docking beacons while aboard a ferry or canalboat:
 * every armed pier/dock cluster ahead of the vessel gets a shoreline beacon
 * showing where the rider can turn back into a bike. When no dockable pier
 * is in view (or the primary connected pier is off-axis), `edgeHint` points
 * left or right toward the best landing.
 */
export function waterDockBeacons(
  player: BeaconPlayer,
  piers: readonly (readonly Terminal[])[],
  links: readonly FerryLink[],
  project: (x: number, y: number) => ScreenProjection | null,
  viewport: BeaconViewport,
  maxDistancePx = WATER_BEACON_MAX_PX,
): HorizonBeaconLayout {
  const origin = player.ferryOrigin;
  if (!origin || !piers.length) return { beacons: [], edgeHint: null };

  const unarmed = new Set(player.ferryUnarmed || []);
  const connected = player.ferryVessel === 'boat'
    ? new Set<string>()
    : new Set(connectedTerminals(origin.id, links).map(t => t.id));

  const topMargin = viewport.topMargin ?? 92;
  const sideMargin = viewport.sideMargin ?? 52;
  const maxAnchorY = viewport.height - 64;

  type Candidate = {
    id: string;
    name: string;
    x: number;
    y: number;
    kind: VesselKind;
    distancePx: number;
    distanceM: number;
    primary: boolean;
    screen: ScreenProjection | null;
    inView: boolean;
  };

  const candidates: Candidate[] = [];
  for (const cluster of piers) {
    const armed = cluster.filter(t => !unarmed.has(t.id));
    if (!armed.length) continue;
    const anchor = clusterAnchor(armed);
    const distancePx = Math.hypot(anchor.x - player.x, anchor.y - player.y);
    const primary = armed.some(t => connected.has(t.id));
    if (!primary && distancePx > maxDistancePx) continue;
    const screen = project(anchor.x, anchor.y);
    const inView = !!screen
      && !screen.offView
      && Number.isFinite(screen.x)
      && Number.isFinite(screen.y)
      && screen.x >= sideMargin
      && screen.x <= viewport.width - sideMargin
      && screen.y >= topMargin - 40
      && screen.y <= maxAnchorY + 40;
    candidates.push({
      id: anchor.id,
      name: anchor.name,
      x: anchor.x,
      y: anchor.y,
      kind: anchor.kind,
      distancePx,
      distanceM: Math.max(1, Math.round(distancePx / PIXELS_PER_METER)),
      primary,
      screen,
      inView,
    });
  }

  // Primary destinations first, then nearest.
  candidates.sort((a, b) => Number(b.primary) - Number(a.primary) || a.distancePx - b.distancePx);

  const beacons: HorizonBeacon[] = [];
  const minGapX = 96;
  const horizonBandY = viewport.horizonBandY ?? Math.round(viewport.height * 0.34);

  for (const c of candidates) {
    if (!c.inView || !c.screen) continue;
    if (beacons.length >= MAX_HORIZON_BEACONS) break;
    if (beacons.some(b => Math.abs(b.anchorX - c.screen!.x) < minGapX)) continue;
    const anchorY = Math.max(topMargin + 28, Math.min(maxAnchorY, c.screen.y));
    const stem = c.primary ? 44 : 34;
    const rawBadgeY = anchorY - stem;
    // Far piers across the IJ project near the horizon; keep the badge above
    // the top HUD margin and cleanly anchored above the shoreline.
    const badgeY = Math.max(topMargin, Math.min(rawBadgeY, Math.max(horizonBandY, anchorY - 24)));
    beacons.push({
      id: c.id,
      name: c.name,
      distanceM: c.distanceM,
      kind: c.kind,
      action: 'disembark',
      primary: c.primary,
      close: c.distancePx <= WATER_BEACON_CLOSE_PX,
      anchorX: c.screen.x,
      anchorY,
      badgeY,
    });
  }

  // Off-screen pointer: show when no armed pier is visible ahead, or when a
  // connected primary destination pier is currently off-screen.
  let edgeHint: OffscreenDockHint | null = null;
  const offscreenTarget = (!beacons.length
    ? candidates[0]
    : candidates.find(c => c.primary && !c.inView)) ?? null;
  if (offscreenTarget && !offscreenTarget.inView) {
    const bearing = Math.atan2(offscreenTarget.y - player.y, offscreenTarget.x - player.x);
    const delta = normalizeAngle(bearing - player.angle);
    // Screen coordinates: +x east, +y south, so positive delta is clockwise (right).
    edgeHint = {
      side: delta >= 0 ? 'right' : 'left',
      name: offscreenTarget.name,
      distanceM: offscreenTarget.distanceM,
      kind: offscreenTarget.kind,
      primary: offscreenTarget.primary,
    };
  }

  return { beacons, edgeHint };
}

/**
 * Nearby canalboat dock beacons while riding a bike so cyclists can spot
 * where to turn toward the water and switch into a canalboat.
 */
export function bikeDockBeacons(
  player: Point,
  piers: readonly (readonly Terminal[])[],
  project: (x: number, y: number) => ScreenProjection | null,
  viewport: BeaconViewport,
  maxDistancePx = BIKE_DOCK_MAX_PX,
): HorizonBeacon[] {
  const topMargin = viewport.topMargin ?? 84;
  const sideMargin = viewport.sideMargin ?? 48;
  const maxAnchorY = viewport.height - 64;

  const hits: { beacon: HorizonBeacon; distancePx: number }[] = [];
  for (const cluster of piers) {
    const boatStops = cluster.filter(t => t.kind === 'boat');
    if (!boatStops.length) continue;
    const anchor = clusterAnchor(boatStops);
    const distancePx = Math.hypot(anchor.x - player.x, anchor.y - player.y);
    if (distancePx > maxDistancePx) continue;
    const screen = project(anchor.x, anchor.y);
    if (!screen || screen.offView || !Number.isFinite(screen.x) || !Number.isFinite(screen.y)) continue;
    if (screen.x < sideMargin || screen.x > viewport.width - sideMargin) continue;
    if (screen.y < topMargin - 20 || screen.y > maxAnchorY + 20) continue;
    const anchorY = Math.max(topMargin + 24, Math.min(maxAnchorY, screen.y));
    hits.push({
      distancePx,
      beacon: {
        id: anchor.id,
        name: anchor.name,
        distanceM: Math.max(1, Math.round(distancePx / PIXELS_PER_METER)),
        kind: 'boat',
        action: 'board-boat',
        primary: false,
        close: distancePx <= BIKE_DOCK_CLOSE_PX,
        anchorX: screen.x,
        anchorY,
        badgeY: Math.max(topMargin, anchorY - 32),
      },
    });
  }

  hits.sort((a, b) => a.distancePx - b.distancePx);
  const out: HorizonBeacon[] = [];
  for (const h of hits) {
    if (out.length >= 3) break;
    if (out.some(b => Math.abs(b.anchorX - h.beacon.anchorX) < 92)) continue;
    out.push(h.beacon);
  }
  return out;
}
