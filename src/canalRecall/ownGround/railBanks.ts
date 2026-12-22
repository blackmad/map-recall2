// The bank under a railway where it reaches a bridge, held up to the track (stage-rail-banks.ts; embankment.ts draws the strips).
import FILE from './railBanks.json' with { type: 'json' };
import type { Embankment } from './embankment.js';
export const RAIL_BANKS = FILE as unknown as readonly Embankment[];
