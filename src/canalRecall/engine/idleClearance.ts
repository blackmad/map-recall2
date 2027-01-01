// Zero-stall resident footprint list for camera clearance, FPS eye clearance, above-view sightlines, and isFootprint.
//
// Why this exists (physical iPhone 16 Pro 5-minute soak, 2026-12-29):
// 1. `BuildingTileStreamer.styled()` increments `styleVersion++` on every newly styled feature across 15-30 time-sliced
//    frames per arriving tile, causing `sampleFeatures(Infinity)` to allocate a fresh 45,000-element array on every
//    animation frame and miss `residentIndex`'s `WeakMap` cache inside `PH.sync` (`frame world sync`: 30.0 s / max 455 ms).
// 2. `isFootprint()` passed `city.residentFeatures()` (raw array) while `solveFps()` passed `city.sampleFeatures(Infinity)`
//    (styled array), building two separate 45,000-building spatial grids synchronously on the main thread.
//
// Clearance and `isFootprint` only read `geometry` and `properties.{id, height, roofEavesHeightM, render_height, min_height}`,
// which are identical on `residentFeatures()`. Once an initial resident grid is warm, newly arrived resident arrays have
// their footprint boxes and `residentIndex` warmed in background idle slices while in-frame queries continue reading the
// previous warm array (`O(1)` WeakMap hit, 0 ms in-frame). `?fastClearance=0` restores `clearanceResidents(city)`.

import type { FootprintFeature } from '../coveredPassage';
import { urlParams } from '../urlParams';
import { clearanceResidents, featureBox, RESIDENT_INDEX_MIN, residentIndex } from './cameraClearance';
import { idleScheduler, type IdleScheduler } from './idleBoxGrid';

const BOX_WARM_STEP = 3000;

export function fastClearanceOn(search?: string): boolean {
  try {
    const s = search ?? (globalThis as { location?: { search?: string } }).location?.search ?? '';
    return urlParams(s).get('fastClearance') !== '0';
  } catch {
    return true;
  }
}

export interface ClearanceCity<T extends FootprintFeature = FootprintFeature> {
  sampleFeatures?(limit: number): readonly T[];
  residentFeatures?(): readonly T[];
}

export class IdleClearanceList<T extends FootprintFeature = FootprintFeature> {
  private ready: readonly T[] | null = null;
  private warming: { list: readonly T[]; cursor: number; scheduled: boolean } | null = null;
  readonly stats = { swaps: 0, slices: 0 };

  constructor(private readonly schedule: IdleScheduler = idleScheduler) {}

  private rawList(city: ClearanceCity<T> | null | undefined, enabled: boolean): readonly T[] {
    if (!city) return [];
    if (enabled && typeof city.residentFeatures === 'function') return city.residentFeatures();
    if (typeof city.sampleFeatures === 'function') return clearanceResidents(city as { sampleFeatures(limit: number): readonly T[] });
    return typeof city.residentFeatures === 'function' ? city.residentFeatures() : [];
  }

  /** Prewarm `city`'s resident grid off-frame without forcing a synchronous build when a grid is already warm. */
  prewarm(city: ClearanceCity<T> | null | undefined, enabled = fastClearanceOn()): void {
    const list = this.rawList(city, enabled);
    if (!list.length || list === this.ready) return;
    if (!enabled || !this.ready || list.length < RESIDENT_INDEX_MIN) {
      residentIndex(list);
      this.ready = list;
      this.warming = null;
      return;
    }
    this.startWarm(list);
  }

  /** Returns the current warm resident list for `sightlineBlocker` / `eyeInsideBuilding` / `footprintsNear`. */
  current(city: ClearanceCity<T> | null | undefined, enabled = fastClearanceOn()): readonly T[] {
    const list = this.rawList(city, enabled);
    if (!list.length) return list;
    if (!enabled || list.length < RESIDENT_INDEX_MIN) return list;
    if (list === this.ready) return list;
    if (!this.ready) {
      residentIndex(list);
      this.ready = list;
      this.warming = null;
      return list;
    }
    this.startWarm(list);
    return this.ready;
  }

  private startWarm(list: readonly T[]): void {
    if (this.warming?.list === list) return;
    const alreadyScheduled = !!this.warming?.scheduled;
    this.warming = { list, cursor: 0, scheduled: alreadyScheduled };
    if (!alreadyScheduled) {
      this.warming.scheduled = true;
      this.schedule(() => this.step());
    }
  }

  private step(): void {
    const job = this.warming;
    if (!job) return;
    job.scheduled = false;
    this.stats.slices++;
    const end = Math.min(job.list.length, job.cursor + BOX_WARM_STEP);
    for (let i = job.cursor; i < end; i++) featureBox(job.list[i]);
    job.cursor = end;
    if (job.cursor < job.list.length) {
      job.scheduled = true;
      this.schedule(() => this.step());
      return;
    }
    residentIndex(job.list);
    this.ready = job.list;
    this.warming = null;
    this.stats.swaps++;
  }
}
