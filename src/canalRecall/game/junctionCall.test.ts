import assert from 'node:assert/strict';
import test from 'node:test';
import { CALL_FROM_M, armsAhead, armSigns, callSigns, isRealChoice, judgeCall, junctionCallsEnabled, placeSigns, planTurns, turnToCall, type RoutePointSample } from './junctionCall.ts';

/** Samples 8 px apart: east along each name of `east`, then south along each of `south`. */
function route(east: string[], south: string[]): RoutePointSample[] {
  const out: RoutePointSample[] = east.map((name, i) => ({ x: i * 8, y: 0, name, at: 0 }));
  const x = (east.length - 1) * 8;
  south.forEach((name, i) => out.push({ x, y: (i + 1) * 8, name, at: 1 }));
  return out;
}
const run = (name: string, n: number): string[] => Array<string>(n).fill(name);

test('a corner onto another street is a turn, at the corner', () => {
  assert.deepEqual(planTurns(route(run('Prinsengracht', 6), run('Rozengracht', 6))),
    [{ from: 'Prinsengracht', to: 'Rozengracht', x: 40, y: 8, at: 1 }]);
});

test('a new name straight on is not a turn', () => {
  assert.deepEqual(planTurns(route([...run('Damstraat', 6), ...run('Oude Doelenstraat', 6)], [])), []);
});

test('junction noise between the two streets is bridged; a long unnamed stretch is not', () => {
  assert.equal(planTurns(route([...run('A', 5), 'Side'], ['', ...run('B', 5)])).length, 1);
  assert.equal(planTurns(route([...run('A', 5), ...run('', 6)], run('B', 5))).length, 0);
});

test('only the very next turn is called, inside its window, onto a street that may be asked', () => {
  const turn = (to: string, metres: number) => ({ from: 'A', to, x: 0, y: 0, at: 0, metres });
  assert.equal(turnToCall([turn('B', 60), turn('C', 85)], () => true)?.to, 'B');
  assert.equal(turnToCall([turn('B', 60), turn('C', 85)], name => name === 'C'), null);
  assert.equal(turnToCall([turn('B', CALL_FROM_M + 10)], () => true), null);
  assert.equal(turnToCall([turn('B', 10)], () => true), null);
});

test('steering answers the call', () => {
  const call = { from: 'A', to: 'B' };
  const judge = (street: string, metresFromCorner: number, reached = false, offFor = 0, metresFromRoute = 30) => judgeCall({ call, street, metresFromCorner, reached, offFor, metresFromRoute });
  assert.equal(judge('A', 60), 'open');
  assert.equal(judge('C', 60, false, 0.3), 'open', 'a side street flickers past');
  assert.equal(judge('C', 60, false, 1.2), 'wrong', 'turned off too early');
  assert.equal(judge('B', 12, true), 'right');
  assert.equal(judge('C', 20, true, 1.2), 'wrong');
  assert.equal(judge('A', 20, true), 'wrong', 'straight past it');
  assert.equal(judge('', 20, true), 'open', 'an unnamed link decides nothing');
  assert.equal(judge('A', 300), 'dropped');
  // Westeinde to the Weteringschans crosses a piece of the Frederiksplein.
  assert.equal(judge('C', 30, true, 4, 2), 'open', 'a third name on the route itself');
  assert.equal(judge('A', 20, true, 0, 2), 'open', 'the route runs on under the old name');
});

test('a call signs every side street on the way and the line stops at the first', () => {
  const arm = (name: string, x: number) => ({ name, x, y: 15 });
  const points = [
    { x: 0, y: 0, at: 1, arms: [arm('A', 0)] },
    { x: 20, y: 0, at: 2, arms: [arm('C', 18), arm('A', 20)] },
    { x: 28, y: 0, at: 2, arms: [arm('C', 20)] },
    { x: 36, y: 0, at: 3, arms: [arm('C', 22)] },
    { x: 80, y: 0, at: 5, arms: [arm('B', 80), arm('A', 95)] },
  ];
  const { signs, lineEnd } = callSigns(points, 'A', [arm('A', 95)]);
  assert.deepEqual(signs.map(sign => [sign.name, sign.x]), [['C', 20], ['B', 80], ['A', 95]]);
  assert.equal(lineEnd?.at, 2);
  assert.equal(isRealChoice(signs, 'A', 'B'), true);
  assert.equal(isRealChoice([arm('B', 80), arm('A', 95)], 'A', 'B'), false, 'the street under the wheels is no alternative');
});

test('one sign per arm, also for the arm the probe ring starts in', () => {
  const names = ['A', 'A', '', 'B', '', 'A', 'A', 'A', '', 'C', 'C', 'A'];
  const signs = armSigns(names.map((name, i) => ({ heading: i, name, x: i, y: 0 })));
  assert.deepEqual(signs.map(sign => sign.name), ['B', 'A', 'C', 'A']);
  assert.equal(signs[1].x, 6);
});

test('on for everyone; ?calls=0 turns it off', () => {
  assert.equal(junctionCallsEnabled(''), true);
  assert.equal(junctionCallsEnabled('?calls=0'), false);
});

test('the arm the rider comes along has no sign; the same street straight on has', () => {
  const signs = [{ name: 'A', x: 0, y: 15 }, { name: 'A', x: 0, y: -15 }, { name: 'B', x: 15, y: 0 }];
  assert.deepEqual(armsAhead(signs, { x: 0, y: 0 }, { x: 2, y: 80 }, 'A').map(sign => [sign.name, sign.y]), [['A', -15], ['B', 0]]);
});

test('plates never overlap on screen, and hang outward from the corner', () => {
  const posts = [{ x: 700, y: 300, width: 160 }, { x: 760, y: 310, width: 130 }, { x: 640, y: 312, width: 150 }, { x: 702, y: 330, width: 160 }];
  const at = placeSigns(posts, 700, 26, 20);
  for (let i = 0; i < at.length; i++) for (let j = 0; j < i; j++) {
    const apart = at[i].left >= at[j].left + posts[j].width || at[j].left >= at[i].left + posts[i].width || Math.abs(at[i].top - at[j].top) >= 26;
    assert.ok(apart, `${i} and ${j} overlap`);
  }
  assert.ok(placeSigns([{ x: 380, y: 300, width: 160 }], 200, 26, 20, 390)[0].left + 160 <= 390, 'whole on a phone');
  assert.ok(at[1].left >= 740 && at[2].left + 150 <= 660);
});
