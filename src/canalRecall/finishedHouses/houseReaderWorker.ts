// The small worker of `?restBuilder=1`: all that needs no building code (lightJobs.ts), in a twentieth of the building worker's size.
import { gcRoomAsked, keepGcRoom } from '../engine/gcRoom.js';
import { lightJobs } from './lightJobs.js';

// This worker holds 10 MB of its own, and Safari lets so small a heap grow by only a few MB: it cleaned up ten times a second
// on a ride, with the page's own clean-up threads (WebKitGTK, 2 January 2027). Memory that nobody touches costs nothing (gcRoom.ts).
// `?gcRoom=0,0` rides without it.
const ROOM_MB = 64;
keepGcRoom(gcRoomAsked(self.location?.search ?? '')?.worker ?? ROOM_MB);

const light = lightJobs();
self.onmessage = (event: MessageEvent<unknown>) => { light(event.data); };
