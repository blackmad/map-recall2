import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aspect, auditCell, STREET_OVER_TOP_M } from './groundAudit.ts';
import { COVERED_DEEP_M } from './decks.ts';
import { SIDEWALK_TOP } from './roadSurfaces.ts';
import { buildCell, type BuiltCell, type PackedMesh } from './groundCell.ts';
import { encodeLine } from './parks.ts';

const quad = (x0: number, y0: number, x1: number, y1: number, z: number): PackedMesh => ({
  positions: new Float32Array([x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z]), normals: new Float32Array(12), uvs: new Float32Array(8), indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
});
const cell = (layers: BuiltCell['layers']): BuiltCell => ({ key: 't', lod: 0, detail: 'full', rect: [0, 0, 20, 20], layers, mask: null, stats: {} as never });
const run = (layers: BuiltCell['layers'], dtm = 0) => auditCell({ cell: cell(layers), dtm: () => dtm, resM: 0.5, noTJunctions: true }).total.d;

test('aspect: a long thin triangle is a sliver, an equilateral one is not', () => {
  assert.ok(aspect(0, 0, 40, 0, 20, 1).aspect > 20);
  assert.ok(aspect(0, 0, 1, 0, 0.5, 0.866).aspect < 1.2);
});

test('a lower-precedence layer above a higher one is poke-through; below it is fine', () => {
  const bad = run({ land: quad(0, 0, 20, 20, 0.03), asphalt: quad(0, 0, 20, 20, 0) });
  assert.ok(bad.pokeM2 > 390 && bad.pokeM2 <= 400, `poke ${bad.pokeM2}`);
  const ok = run({ land: quad(0, 0, 20, 20, 0), asphalt: quad(0, 0, 20, 20, 0.03) });
  assert.equal(ok.pokeM2, 0);
});

test('coplanar layers z-fight; an uncovered patch is a crack when narrow and a void when wide', () => {
  assert.ok(run({ land: quad(0, 0, 20, 20, 0), asphalt: quad(0, 0, 20, 20, 0.002) }).zfightM2 > 390);
  const holes = run({ land: quad(0, 0, 10, 20, 0), asphalt: quad(12, 0, 20, 20, 0) });
  assert.ok(holes.crackM2 > 35 && holes.crackM2 < 45, `crack ${holes.crackM2}`);
  assert.equal(run({ land: quad(0, 0, 5, 20, 0), asphalt: quad(15, 0, 20, 20, 0) }).crackM2, 0);
});

test('natural ground more than 10 cm over the DTM floats', () => {
  assert.ok(run({ lawn: quad(0, 0, 20, 20, 0.5) }).floatM2 > 390);
  assert.equal(run({ lawn: quad(0, 0, 20, 20, 0.05) }).floatM2, 0);
});

test('a rail bed on a deck top is the bed on its viaduct, not poke (railOnDeck); off counts it', () => {
  const layers = { ballast: quad(0, 0, 20, 20, 0.6), deckTop: quad(0, 0, 20, 20, 0) };
  assert.equal(run(layers).pokeM2, 0);
  const before = auditCell({ cell: cell(layers), dtm: () => 0, resM: 0.5, noTJunctions: true, railOnDeck: false }).total.d;
  assert.ok(before.pokeSevereM2 > 390, `poke ${before.pokeSevereM2}`);
});

test('a street just over a deck top hides it, with the land under that street; one off its deck, or bare land over the top, still pokes', () => {
  assert.equal(run({ paving: quad(0, 0, 20, 20, 0.1), deckTop: quad(0, 0, 20, 20, 0) }).pokeM2, 0);
  assert.equal(run({ paving: quad(0, 0, 20, 20, 0.1), land: quad(0, 0, 20, 20, 0.06), deckTop: quad(0, 0, 20, 20, 0) }).pokeM2, 0);
  assert.ok(run({ paving: quad(0, 0, 20, 20, 0.4), deckTop: quad(0, 0, 20, 20, 0) }).pokeM2 > 390);
  assert.ok(run({ land: quad(0, 0, 20, 20, 0.1), deckTop: quad(0, 0, 20, 20, 0) }).pokeM2 > 390);
});

test('a pavement on a deck is over the hidden top, not torn (Hoogoorddreef 3_-7: 320 m2 counted at 0.26 m)', () => {
  const over = SIDEWALK_TOP + COVERED_DEEP_M;
  assert.ok(over < STREET_OVER_TOP_M && STREET_OVER_TOP_M - over < 0.02, `${over} m drawn, ${STREET_OVER_TOP_M} m allowed`);
  assert.equal(run({ paving: quad(0, 0, 20, 20, over), deckTop: quad(0, 0, 20, 20, 0) }).pokeM2, 0);
});
test('open ground on a curved bank culls land across adjacent polygons and stays clear of z-fighting', () => {
  const relief = (x: number, y: number) => 2 * Math.exp(-((y - 15) ** 2) / 30) + 0.02 * Math.sin(x / 5);
  const built = buildCell({
    key: '0_0',
    lod: 0,
    rect: [0, 0, 30, 30],
    project: ([lng, lat]) => [lng, lat],
    osm: null,
    osmAround: [],
    water: null,
    waterAround: [],
    deckRingsAround: [],
    decks: [],
    flatDecks: [],
    openGround: {
      version: 1,
      key: '0_0',
      areas: [
        { id: 'a1', k: 'meadow', r: [encodeLine([[2, 4], [15, 4], [15, 26], [2, 26], [2, 4]])] },
        { id: 'a2', k: 'meadow', r: [encodeLine([[15, 4], [28, 4], [28, 26], [15, 26], [15, 4]])] },
      ],
    },
    surface: {
      relief,
      ground: relief,
      height: relief,
      streetHeight: relief,
      decks: [],
      deckWeight: () => 0,
      streetDeckWeight: () => 0,
      gridWeight: () => 0,
      onRamp: () => false,
      streetGridWeight: () => 0,
      decksIn: () => false,
      cutFloor: () => NaN,
      dataStepAt: () => 2,
    } as never,
  });
  const res = auditCell({ cell: built, dtm: relief, resM: 0.5, noTJunctions: true, pairs: true }).total;
  assert.ok((res.pairs?.['zfight:land<garden'] ?? 0) <= 2, `zfight ${res.pairs?.['zfight:land<garden']}`);
  assert.equal(res.pairs?.['poke:land<garden'] ?? 0, 0);
});

test('what the next cell draws here is no crack', () => {
  const layers = { land: quad(0, 0, 10, 20, 0), asphalt: quad(12, 0, 20, 20, 0) };
  const at = (neighbour: (x: number, y: number) => boolean) => auditCell({ cell: cell(layers), neighbour, dtm: () => 0, resM: 0.5, noTJunctions: true }).total.d.crackM2;
  assert.equal(at(() => true), 0);
  const half = at((_x, y) => y < 10);
  assert.ok(half > 15 && half < 25, `${half}`);
});
