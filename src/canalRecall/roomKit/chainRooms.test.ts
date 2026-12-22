import assert from 'node:assert/strict';
import test from 'node:test';
import { archetypeFor } from '../shopProps/archetypes/index.ts';
import { TEMPLATE_LOOKS } from '../retailTemplates.ts';
import * as gen from '../retailChains.gen.ts';
import { CHAIN_ROOMS } from './chainRooms.ts';
import { recipeFor } from './layout.ts';
import { PLANS } from './plans.ts';
import { tradeOfArchetype } from './slots.ts';

const rows = Object.assign({}, ...Object.values(gen).filter(v => v && typeof v === 'object' && !Array.isArray(v))) as Record<string, { fascia?: string; letters?: string }>;

test('no household or department store sells the gift shop\'s printed shirts', () => {
  for (const [tpl, kind] of [['hema', 'department'], ['action', 'discount'], ['blokker', 'housewares']] as const) assert.equal(tradeOfArchetype(archetypeFor(tpl === 'blokker' ? 'variety' : tpl, tpl)), kind);
  for (const k of ['department', 'discount', 'housewares', 'variety'] as const) { const p = PLANS[k]; assert.ok(![...p.back, ...p.sides, ...p.window.ids, ...p.floor.map(f => f[0])].some(id => id === 'gifts-shirts' || id === 'gifts-spinner'), k); }
});
test('a chain looks the same in every street, in its own colours', () => {
  for (const [key, kind] of [['lidl', 'grocery'], ['kruidvat', 'drugstore'], ['jumbo', 'grocery']] as const) { const a = recipeFor(kind, key, 1), b = recipeFor(kind, key, 99); assert.deepEqual(a.palette.slice(0, 5), b.palette.slice(0, 5)); assert.equal(a.palette[3], CHAIN_ROOMS[key].accent); }
  assert.deepEqual(recipeFor('department', 'hema', 1), recipeFor('department', 'hema', 7));
  let compared = 0;
  for (const [key, r] of Object.entries(CHAIN_ROOMS)) {
    const t = (TEMPLATE_LOOKS as Record<string, { fascia: string; letters: string } | undefined>)[key] ?? rows[key]; if (!r.accent || !t || key === 'odin') continue;
    assert.ok([t.fascia, t.letters].includes(r.accent), `${key}: ${r.accent} is neither ${t.fascia} nor ${t.letters}`); compared++;
  }
  assert.ok(compared >= 15, String(compared));
});
