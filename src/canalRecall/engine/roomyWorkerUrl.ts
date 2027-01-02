/**
 * Room between two memory clean-ups for the ground worker (`?groundRoom=1`, or `?groundRoom=<MB>`; off without it).
 *
 * Its heap is small, so Safari cleans it up about five times a second on a ride, half of them complete (WebKitGTK, 2 January
 * 2027: 116-139 clean-ups in 24 s, 41-49 with 128 MB of untouched memory; gcRoom.ts says why that helps). The room can't be
 * asked for in the ground worker itself: the ready-made ground is keyed on that script's bytes, and a change builds the whole
 * city's ground again. So a small worker takes the room and then runs the ground worker's script.
 */
import { MAX_MB } from './gcRoom';

const GROUND_ROOM_MB = 128;
const NAME = 'own-ground-worker.bundle.js';

/** A size in MB from an address; 0 for none or nonsense. */
export const roomMb = (asked: string | null): number => { const mb = Number(asked); return Number.isInteger(mb) && mb > 0 && mb <= MAX_MB ? mb : 0; };

export function groundWorkerUrl(url: string, search: string): string {
  const asked = new URLSearchParams(search).get('groundRoom');
  const mb = asked === '1' ? GROUND_ROOM_MB : roomMb(asked);
  // Beside the script it runs, so that addresses in there mean the same.
  return mb ? url.replace(NAME, `roomy-worker.bundle.js?room=${mb}&run=${NAME}`).replace(/(&run=.*)\?/, '$1&') : url;
}
