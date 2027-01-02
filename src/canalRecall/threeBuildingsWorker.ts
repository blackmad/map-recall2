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
import { SpecTileTable, packChunkRecords } from './look/facadeSpecTiles.js';
import { lightJobs, postChunk } from './finishedHouses/lightJobs.js';
import type { FacadeRecordInput, FacadeSpecInput } from './look/facadeRecord.js';
import { gcRoomAsked, keepGcRoom } from './engine/gcRoom.js';

keepGcRoom(gcRoomAsked(self.location?.search ?? '')?.worker ?? 0);

type Job = { surveyedEnvelopeData?: SurveyedBuildingEnvelope[]; surveyedEnvelopeRevision?: string; special?: 'kits' | 'boats'; boats?: Houseboat[]; /** A boat chunk's tier and the G3-G8 parts switch (the worker cannot read the page's query). */ boatOptions?: HouseboatGeometryOptions; layers: KitLayers; key: string; gen: number; look: BuildingLook; features: Feature[]; contextFeatures?: Feature[]; mode?: 'walls' | 'extras' | 'coarse' | 'shell' | 'rooms' | 'cellRooms'; streets?: Float32Array; profiles?: StreetAppearanceProfile[]; appearanceRevision?: string; hostOpenings?: ChunkHostOpeningConfig[]; hostOpeningRevision?: string; shellRoofs?: boolean; /** Facade tiles per side and the smallest chunk worth cutting: the tiles' x/y partition is cut here (cellTiles.ts planTiles). */ tiles?: number; tileMin?: number; /** F1 (#380, `?shaderFacades=1`): a record-mode chunk; `specBase` the house-specs extract (absolute URL). */ facadeRecord?: { specBase: string }; /** `?cellRoomCells` (shopCellRooms.ts): a cellRooms chunk's z20 tile. */ cellTile?: string };

const light = lightJobs();
self.onmessage = (event: MessageEvent<Job>) => {
  if (light(event.data)) return;
  const job = event.data;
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
  // `?lowFloors=0` (look/lowFloor.ts), likewise.
  if ((job as { lowFloors?: boolean }).lowFloors === false) (globalThis as { __canalRecallLowFloors?: boolean }).__canalRecallLowFloors = false;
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
function send(job: Job, t0: number, chunk: ReturnType<typeof buildTransportedEnvelopeChunk>['chunk'], boundParentIds: string[]): void {
  // F1: a record chunk ships its wall/rec/wallKind arrays and its packed records in place of the record inputs.
  const rc = (chunk as { record?: { walls: Float32Array; recs: Uint16Array; wallKinds: Uint8Array; inputs: FacadeRecordInput[] } }).record;
  const record = rc ? { walls: rc.walls, recs: rc.recs, wallKinds: rc.wallKinds, records: packChunkRecords(rc.inputs) } : null;
  postChunk(job, t0, (record ? { ...chunk, record } : chunk) as typeof chunk, boundParentIds, undefined, record ? [record.walls, record.recs, record.wallKinds, record.records.bytes] : []);
}
