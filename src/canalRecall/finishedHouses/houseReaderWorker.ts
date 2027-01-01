// The small worker of `?restBuilder=1`: all that needs no building code (lightJobs.ts), in a twentieth of the building worker's size.
import { lightJobs } from './lightJobs.js';

const light = lightJobs();
self.onmessage = (event: MessageEvent<unknown>) => { light(event.data); };
