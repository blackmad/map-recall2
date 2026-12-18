// The own-ground cells inside the A10 ring (levels step 1, lane levels-step1-20261218): every own-ground-osm-v1 cell
// whose rectangle meets the ring polygon (coverage-v1/a10-ring.json). The extract fixes regenerate only these.
import { readFileSync } from 'node:fs';
import { cellBounds, elevationIndex } from '../game-cells.ts';

const ROOT = 'public/data/extracts/amsterdam';
type LngLat = [number, number];

export function a10Ring(): LngLat[] {
  return (JSON.parse(readFileSync(`${ROOT}/coverage-v1/a10-ring.json`, 'utf8')) as { geometry: { coordinates: LngLat[][] } }).geometry.coordinates[0];
}

export function inRingLL(p: LngLat, ring: readonly LngLat[]): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

/** Cell keys (elevation-v1 storage frame) of own-ground cells meeting the A10 ring, sorted. */
export function ringCells(): string[] {
  const index = elevationIndex(), ring = a10Ring();
  const cells = (JSON.parse(readFileSync(`${ROOT}/own-ground-osm-v1/cells.json`, 'utf8')) as { cells: string[] }).cells;
  return cells.filter(k => {
    const [x0, y0, x1, y1] = cellBounds(index, k);
    // A ring vertex in the cell, or a 5×5 sample of the cell in the ring.
    if (ring.some(p => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1)) return true;
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) if (inRingLL([x0 + (x1 - x0) * i / 4, y0 + (y1 - y0) * j / 4], ring)) return true;
    return false;
  }).sort();
}

if (process.argv[1]?.endsWith('ringCells.ts')) { const c = ringCells(); console.log(c.length, c.join(',')); }
