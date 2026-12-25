import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { ORIGIN, type Feature } from './threeBuildingFeatures.js';
import { ThreeBuildings } from './threeBuildingsBrowser.js';
import { buildTransportedEnvelopeChunk } from './surveyedEnvelopeTransport.js';

// A chunk a worker has built waits its turn to install (`staged`). A regroup in that wait took it for missing and built it
// again: one Kalverstraat block 21 times in five minutes from the same buildings (2026-12-25).
const kx = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
const ll = (x: number, y: number): [number, number] => [ORIGIN.lng + x / kx, ORIGIN.lat + y / 110540];
const house = (id: string, x: number): Feature => ({
  type: 'Feature', geometry: { type: 'Polygon', coordinates: [[ll(x, 5), ll(x + 6, 5), ll(x + 6, 18), ll(x, 18), ll(x, 5)]] },
  properties: { id, height: 14, minHeight: 0, constructionYear: 1680 },
});

/** A layer with one worker, whose installs wait until `drainStaged` is called (here: never). */
function layer(): { city: any; posted: string[]; answer(): Promise<void> } {
  const map = { getZoom: () => 17, triggerRepaint() {}, getCanvas: () => ({}) } as never;
  const city = new ThreeBuildings(map, {} as never, 'photo', { detail: 'full' }) as any;
  city.THREE = THREE; city.scene = new THREE.Group(); city.material = new THREE.MeshBasicMaterial(); city.ready = true;
  city.regroupSliced = false;
  city.scheduleStage = () => {};
  const posted: string[] = [], jobs: any[] = [];
  const pool = { live: 1, size: 1, alive: () => true, post: (_w: number, job: any) => { posted.push(job.key); jobs.push(job); } };
  city.chunkPool = () => pool;
  const answer = async () => {
    // The layer hands its worker one job per timer tick.
    while (jobs.length || city.pending.length || city.pumping) {
      const job = jobs.shift();
      if (!job) { await new Promise(done => setTimeout(done, 0)); continue; }
      const { chunk, boundParentIds } = buildTransportedEnvelopeChunk(job.features, job);
      city.onChunk({ key: job.key, gen: job.gen, chunk, ms: 1, appearanceRevision: job.appearanceRevision, hostOpeningRevision: job.hostOpeningRevision, surveyedEnvelopeRevision: job.surveyedEnvelopeRevision, boundParentIds }, 0);
    }
  };
  return { city, posted, answer };
}

test('a chunk that waits to install is not built again by a regroup', async () => {
  const { city, posted, answer } = layer(), houses = [house('a', 0), house('b', 6)];
  city.setFeatures(houses);
  await answer();
  const built = posted.length;
  assert.ok(built > 0 && city.staged.length === built, 'built, and waiting');
  for (let i = 0; i < 5; i++) { city.setFeatures([...houses]); await answer(); }
  assert.equal(posted.length, built);
});

test('...but it is built again when its buildings changed while it waited', async () => {
  const { city, posted, answer } = layer(), houses = [house('a', 0), house('b', 6)];
  city.setFeatures(houses);
  await answer();
  const built = posted.length;
  city.setFeatures([...houses, house('c', 12)]);
  await answer();
  assert.ok(posted.length > built);
  assert.ok(city.staged.some((job: any) => job.source.length === 3));
});
