// The authored crossing register (lane G3): every record with its piers, walls, binds and evidence, for the scripts
// (compose, review sheets, check-ground-cells) and the tests. Never imported by the game: the runtime reads the compact
// extract `data/crossings/runtime.json` (crossings.ts `runtimeOf`, written by `scripts/crossings/compose.ts --runtime`).
import type { CrossingFile, CrossingRecord } from './crossings.js';
import NAMED from '../../../data/crossings/named.json' with { type: 'json' };
import RING_RAIL from '../../../data/crossings/ring-rail.json' with { type: 'json' };
import A10 from '../../../data/crossings/a10.json';
import TUNNELS from '../../../data/crossings/tunnels.json' with { type: 'json' };
import VIADUCTS from '../../../data/crossings/viaducts.json' with { type: 'json' };
import VIADUCTS_AUTO from '../../../data/crossings/viaducts-auto.json' with { type: 'json' };
import COVERED from '../../../data/crossings/covered.json' with { type: 'json' };

/** The authored files, in runtime order. Add a new area here and to compose's runtime list. */
// JSON imports widen tuples to number[]; validateFile (crossings.test.ts) checks the shape.
export const CROSSING_FILES: readonly CrossingFile[] = [NAMED, RING_RAIL, A10, TUNNELS, VIADUCTS, VIADUCTS_AUTO, COVERED] as unknown as CrossingFile[];
export const AUTHORED: readonly CrossingRecord[] = CROSSING_FILES.flatMap(f => f.records);
/** Areas in runtime order (compose --runtime reads data/crossings/<area>.json in this order). */
export const RUNTIME_AREAS = ['named', 'ring-rail', 'a10', 'tunnels', 'viaducts', 'viaducts-auto', 'covered'] as const;
