/** The build half of roadWorldClient.ts, run by its worker (roadWorldWorker.ts) and its test. */
import { connectFerryGraph } from '../ferry/network.ts';
import { buildRoadGraph } from './roadGraph.ts';
import { buildRoadSpatialIndex, type RoadPoint } from './roadSurface.ts';
import type { RoadWorldJob } from './roadWorldClient.ts';
import { packRoadWorld, type PackedRoadWorld } from './roadWorldCache.ts';

/** What road-network.js prepareRoutingGraph and prepareSurfaceIndex build, as the packed record. */
export function buildRoadWorld(job: RoadWorldJob): PackedRoadWorld {
  const { offsets, coords, widths, options } = job;
  const points: RoadPoint[][] = [];
  for (let i = 0; i < widths.length; i++) {
    const own: RoadPoint[] = [];
    for (let k = offsets[i]; k < offsets[i + 1]; k++) own.push({ x: coords[2 * k], y: coords[2 * k + 1] });
    points.push(own);
  }
  const ferries = new Set(job.ferries), ids = new Map(job.ferryLinks), costs = new Map(job.walkCosts);
  const land = points.map((own, i) => ({ points: ferries.has(i) ? [] : own, width: widths[i] }));
  const street = buildRoadGraph<unknown>(
    land.map((s, i) => ({ ...s, ...(costs.has(i) ? { costScale: costs.get(i) } : {}) })),
    { mergeSize: options.mergeSize, junctionStitchRadius: options.junctionStitchRadius },
  );
  const graph = connectFerryGraph(street, points.map((own, i) => ({ points: own, ferryLink: ids.has(i) ? { id: ids.get(i)! } : undefined })));
  return packRoadWorld(graph, buildRoadSpatialIndex(land, options.cellSize, graph.connectors), job.fingerprint, land);
}

/** Every array buffer of a record once, to hand over instead of copying. */
export function recordBuffers(record: PackedRoadWorld): ArrayBuffer[] {
  const buffers = new Set<ArrayBuffer>();
  for (const part of [record.graph, record.surface]) {
    for (const v of Object.values(part)) if (ArrayBuffer.isView(v)) buffers.add(v.buffer as ArrayBuffer);
  }
  return [...buffers];
}
