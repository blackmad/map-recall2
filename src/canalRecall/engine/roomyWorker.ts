// A worker that keeps untouched memory and then runs another worker's script from the same folder (roomyWorkerUrl.ts).
import { keepGcRoom } from './gcRoom.js';
import { roomMb } from './roomyWorkerUrl.js';

const scope = self as unknown as { location: { search: string }; importScripts(url: string): void };
const asked = new URLSearchParams(scope.location.search), run = asked.get('run') ?? '', version = asked.get('v');
keepGcRoom(roomMb(asked.get('room')));
if (!/^[\w-]+\.bundle\.js$/.test(run)) throw new Error(`roomy worker: no script ${run}`);
scope.importScripts(version ? `${run}?v=${encodeURIComponent(version)}` : run);
