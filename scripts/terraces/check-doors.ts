// The gate's count of David's fault "floating tables, blocked doors" (ride note 3fee40d1): over every terrace in the city, the
// pieces that stand before a street door the game draws now, or in a placed model's steps. Shop fronts, models and house types
// move doors, so the doors are listed afresh (doors.ts) before the terraces are judged (clear.ts). The two numbers are held in
// in-the-way.json and may only fall.
//   npm run check:terrace-doors                                    # -- --list names every terrace
//   npm run terraces:doors && npm run terraces:clear               # the fix
import { collectTerraceDoors } from './doors.ts';
import { clearTerraces } from './clear.ts';

const { doors, lowTriangles } = await collectTerraceDoors({ write: false, includeAllLowParts: true });
await clearTerraces({ check: true, list: process.argv.includes('--list'), precomputed: { doors, lowTriangles } });
