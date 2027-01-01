import {buildTransportedEnvelopeChunk} from './surveyedEnvelopeTransport.js';
import type {SurveyedBuildingEnvelope} from './surveyedBuildingEnvelope.js';
// Chunk worker for the three.js building layer: turns a group of streamed features into
// the typed arrays of one chunk off the main thread, so a tile arriving mid-ride no longer
// stalls a frame for the ~40 ms a chunk takes to lay out (user report "janky", 2026-10-02).
import { buildFeatureChunk, type BuildingLook, type Feature } from './threeBuildingFeatures.js';

import { buildSpecialKits, buildSpecialBoats, type KitLayers } from './buildingSpecialChunks.js';
import type { Houseboat, HouseboatGeometryOptions } from './houseboats.js';
import type { ChunkHostOpeningConfig } from './hostWallOpenings.js';
import type { StreetAppearanceProfile } from './streetAppearance.js';
import { WorldCellWorkerHost, isWorldRequest, type WorldRequest } from './world/worldCells.js';
import { answerRelief, isReliefRequest, type ReliefRequest } from './ownGround/reliefDecode.js';
import { answerStandIn, isStandInRequest, type StandInRequest } from './rendererShared/shadowStandIns.js';
import { planTiles, plannedTransferables } from './ownGround/cellTiles.js';
import { answerOverview, isOverviewRequest, type OverviewRequest } from './ownMap/overviewPool.js';
import { SpecTileTable, packChunkRecords } from './look/facadeSpecTiles.js';
import { MeshoptDecoder } from 'meshoptimizer';
import { readChunk } from './finishedHouses/finishedChunk.js';
import { isFar, onlyThese, readFar } from './finishedHouses/farChunk.js';
import { maybeGunzip } from './ownGround/groundStore.js';
import type { FacadeRecordInput, FacadeSpecInput } from './look/facadeRecord.js';
import { gcRoomAsked, keepGcRoom } from './engine/gcRoom.js';

keepGcRoom(gcRoomAsked(self.location?.search ?? '')?.worker ?? 0);

type Job = { /** A ready-made chunk (finishedHouses/), gzipped: read, not built. */ finished?: Uint8Array; /** A far shell's: the marks of the houses the page has (farChunk.ts). */ houses?: number[]; surveyedEnvelopeData?: SurveyedBuildingEnvelope[]; surveyedEnvelopeRevision?: string; special?: 'kits' | 'boats'; boats?: Houseboat[]; /** A boat chunk's tier and the G3-G8 parts switch (the worker cannot read the page's query). */ boatOptions?: HouseboatGeometryOptions; layers: KitLayers; key: string; gen: number; look: BuildingLook; features: Feature[]; contextFeatures?: Feature[]; mode?: 'walls' | 'extras' | 'coarse' | 'shell' | 'rooms' | 'cellRooms'; streets?: Float32Array; profiles?: StreetAppearanceProfile[]; appearanceRevision?: string; hostOpenings?: ChunkHostOpeningConfig[]; hostOpeningRevision?: string; shellRoofs?: boolean; /** Facade tiles per side and the smallest chunk worth cutting: the tiles' x/y partition is cut here (cellTiles.ts planTiles). */ tiles?: number; tileMin?: number; /** F1 (#380, `?shaderFacades=1`): a record-mode chunk; `specBase` the house-specs extract (absolute URL). */ facadeRecord?: { specBase: string }; /** `?cellRoomCells` (shopCellRooms.ts): a cellRooms chunk's z20 tile. */ cellTile?: string };

// world-v1 (`?world=v1`): the streamer's cell reads (fetch, inflate, decode, decoded-cell cache) run here, off the
// main thread, and come back as batches of styled features (world/worldCells.ts).
const world = new WorldCellWorkerHost((reply, transfer) => (self as unknown as Worker).postMessage(reply, transfer ?? []));

// The pool (engine/workerPool.ts) also decodes the own ground's relief tiles here (ownGround/reliefDecode.ts) and
// welds landmark shadow stand-ins (rendererShared/shadowStandIns.ts, #129) and builds the engine's overview geometry.
self.onmessage = (event: MessageEvent<Job | WorldRequest | ReliefRequest | StandInRequest | OverviewRequest>) => {
  if (isWorldRequest(event.data)) { world.handle(event.data); return; }
  if (isReliefRequest(event.data)) { answerRelief(event.data, (reply, transfer) => (self as unknown as Worker).postMessage(reply, transfer)); return; }
  if (isStandInRequest(event.data)) { answerStandIn(event.data, (reply, transfer) => (self as unknown as Worker).postMessage(reply, transfer)); return; }
  // The engine's overview geometry (ownMap/overviewPool.ts, #129: 184 ms of the own boot on the main thread).
  if (isOverviewRequest(event.data)) { void answerOverview(event.data, (reply, transfer) => (self as unknown as Worker).postMessage(reply, transfer)); return; }
  const job = event.data;
  if (job.finished) { const t0 = performance.now(); void Promise.all([maybeGunzip(job.finished), MeshoptDecoder.ready]).then(([bytes]) => {
    if (!isFar(bytes)) { send(job, t0, readChunk(bytes, MeshoptDecoder), []); return; }
    const { from, ...whole } = readFar(bytes), chunk = from && onlyThese(whole, from, job.houses ?? []);
    if (!chunk) throw new Error('a house the file does not know');
    send(job, t0, chunk, [], from.neighbours);
  }).catch(() => (self as unknown as Worker).postMessage({ key: job.key, gen: job.gen, unread: true })); return; }
  // `?terraceRows=1` (terraceRows.ts): the page's flag rides on the job; absent, the worker's own default (off).
  if ((job as { terraceRows?: boolean }).terraceRows === true) (globalThis as { __canalRecallTerraceRows?: boolean }).__canalRecallTerraceRows = true;
  if ((job as { roofEdge?: boolean }).roofEdge === true) (globalThis as { __canalRecallRoofEdge?: boolean }).__canalRecallRoofEdge = true;
  // `?stoopDoor=0` (stoopDoorStep.ts): the page's off switch rides on the job; absent, the worker's default (on).
  if ((job as { stoopDoor?: boolean }).stoopDoor === false) (globalThis as { __canalRecallStoopDoor?: boolean }).__canalRecallStoopDoor = false;
  // `?dressFit=0` (wallDressFit.ts), likewise.
  if ((job as { dressFit?: boolean }).dressFit === false) (globalThis as { __canalRecallDressFit?: boolean }).__canalRecallDressFit = false;
  // `?kitMerge=0` (landmarkKits.ts kitMergeOn), likewise.
  if ((job as { kitMerge?: boolean }).kitMerge === false) (globalThis as { __canalRecallKitMerge?: boolean }).__canalRecallKitMerge = false;
  // `?pavilions=0` (pavilionFronts.ts), likewise.
  if ((job as { pavilions?: boolean }).pavilions === false) (globalThis as { __canalRecallPavilions?: boolean }).__canalRecallPavilions = false;
  // `?alignedShellRows=0` (threeBuildingMesh.ts alignedShellRowsOn), likewise.
  if ((job as { alignedShellRows?: boolean }).alignedShellRows === false) (globalThis as { __canalRecallAlignedShellRows?: boolean }).__canalRecallAlignedShellRows = false;
  if (job.facadeRecord && !job.special) {
    // The resolved specs first (fetched once per tile and kept); a failed read packs priors, as for an unspec'd pand.
    const t0 = performance.now(), base = job.facadeRecord.specBase;
    const table = specTables.get(base) ?? new SpecTileTable(base);
    specTables.set(base, table);
    void table.specFor(job.features).then(specFor => answer(job, t0, specFor));
    return;
  }
  answer(job, performance.now());
};

const specTables = new Map<string, SpecTileTable>();
function answer(job: Job, t0: number, specFor?: (id: string) => FacadeSpecInput | undefined): void {
  const { look, features } = job;
  const event = { data: specFor ? { ...job, facadeRecord: true, specFor } : { ...job, facadeRecord: undefined } };
  const {chunk,boundParentIds} = event.data.special === 'kits' ? {chunk:buildSpecialKits(features, look, event.data.layers),boundParentIds:[]}
    : event.data.special === 'boats' ? {chunk:buildSpecialBoats(event.data.boats ?? [], look, event.data.layers, event.data.boatOptions),boundParentIds:[]}
    : buildTransportedEnvelopeChunk(features,event.data);
  send(job, t0, chunk, boundParentIds);
}
function send(job: Job, t0: number, chunk: ReturnType<typeof buildTransportedEnvelopeChunk>['chunk'], boundParentIds: string[], neighbours?: number[]): void {
  const { key, gen, appearanceRevision, hostOpeningRevision, surveyedEnvelopeRevision } = job, event = { data: job };
  // The partition reads x/y only, which the main thread's ground lift leaves alone (threeBuildingsBrowser.ts install).
  const n = event.data.tiles ?? 0;
  const tiles = n > 1 ? { n, plan: planTiles(chunk.positions, chunk.indices, n, event.data.tileMin ?? 0, 3, chunk.ranges) } : undefined;
  // F1: a record chunk ships its wall/rec/wallKind arrays and its packed records in place of the record inputs.
  const rc = (chunk as { record?: { walls: Float32Array; recs: Uint16Array; wallKinds: Uint8Array; inputs: FacadeRecordInput[] } }).record;
  const record = rc ? { walls: rc.walls, recs: rc.recs, wallKinds: rc.wallKinds, records: packChunkRecords(rc.inputs) } : null;
  const sent = record ? { ...chunk, record } : chunk;
  const buffers = [chunk.positions, chunk.uvs, chunk.layers, chunk.tints, chunk.accents, chunk.indices, ...(chunk.thin ? [chunk.thin] : []), ...(record ? [record.walls, record.recs, record.wallKinds, record.records.bytes] : [])].map(a => a.buffer as ArrayBuffer);
  (self as unknown as Worker).postMessage({ key, gen, appearanceRevision, hostOpeningRevision, surveyedEnvelopeRevision, boundParentIds, chunk: sent, ms: performance.now() - t0, tiles, neighbours }, [...buffers, ...plannedTransferables(tiles?.plan)]);
}
