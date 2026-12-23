import assert from 'node:assert/strict';
import test from 'node:test';
import { BAY_UV, bayLinePaint, decodeBayLines, dividerStyle, edgeStyle, LINE_STYLES, PATTERN, readRidge, REACH_M, STEP, wholeMarks, type LineStyle, type P2 } from './bayLines.ts';

/** A photo strip of grey paving with one white line 0.24 m left of where it was asked, painted in `style`. */
function strip(style: LineStyle | null, length: number, paving = 130, faint = 40): number[][] {
  let seed = 7; const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 8;
  const wide = Math.floor(2 * REACH_M / STEP) + 1, [paint, period] = PATTERN[style ?? 'solid'];
  return Array.from({ length: Math.floor(length / STEP) }, (_, s) => Array.from({ length: wide }, (_, j) => paving + noise() + (style && Math.abs(j * STEP - REACH_M - 0.24) < 0.07 && (s * STEP + 0.3) % period < paint ? faint : 0)));
}

test('the reader tells dashes, solid lines, dots and points apart, and bare paving from all of them', () => {
  assert.equal(edgeStyle(readRidge(strip('dash', 12))!, 12), 'dash');
  assert.equal(edgeStyle(readRidge(strip('solid', 12))!, 12), 'solid');
  assert.equal(edgeStyle(readRidge(strip(null, 12))!, 12), 'none');
  assert.equal(dividerStyle(readRidge(strip('solid', 4.6))!), 'solid');
  assert.equal(dividerStyle(readRidge(strip('dots', 4.6))!), 'dots');
  assert.equal(dividerStyle(readRidge(strip('points', 4.6))!), 'points');
  assert.equal(dividerStyle(readRidge(strip(null, 4.6))!), 'none');
  assert.ok(Math.abs(readRidge(strip('solid', 12))!.solid.at - 0.24) <= STEP);
});
test('deep shade cannot say how a line is dashed', () => assert.equal(edgeStyle(readRidge(strip('dash', 12, 50, 14))!, 12), null));

test('a line starts and ends with a whole mark, centred on its length', () => {
  const line: P2[] = [[0, 0], [5, 0], [10, 0]];
  const [paint, period] = PATTERN.dash, d = wholeMarks(line, 'dash'), a = d[0][0], b = d[d.length - 1][0];
  assert.ok(Math.abs(a - (10 - b)) < 1e-9);
  assert.ok(Math.abs((b - a - paint) / period % 1) < 1e-9);
  assert.deepEqual(wholeMarks([[0, 0], [0.5, 0]], 'dash'), []);
  assert.deepEqual(wholeMarks(line, 'solid'), line);
});
test('the paint is one strip per line, faces up, and carries its pattern beside every other uv', () => {
  const m = bayLinePaint([{ style: 'dots', line: [[0, 0], [2.3, 0]] }, { style: 'dash', line: [[0, 5], [0, 15]] }], () => 1, () => true);
  for (let t = 0; t < m.indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map(k => m.indices[t + k] * 3), P = m.positions;
    assert.ok((P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[c] - P[a]) > 0, `triangle ${t / 3} faces up`);
  }
  assert.equal(m.uvs[1], BAY_UV + LINE_STYLES.indexOf('dots'));
  assert.equal(Math.fround(BAY_UV + 3), BAY_UV + 3);
  assert.equal(m.indices.length / 3, 2 + 2 * Math.ceil((wholeMarks([[0, 5], [0, 15]], 'dash')[1][1] - 5) / 3));
  assert.equal(bayLinePaint([{ style: 'solid', line: [[0, 0], [3, 0]] }], () => 0, () => false).indices.length, 0);
});
test('a cell decodes from its corner in decimetres', () => assert.deepEqual(decodeBayLines({ version: 1, key: '-2_1', lines: [[2, 5, 10, 55, 10]] }), [{ style: 'dots', line: [[-1999.5, 1001], [-1994.5, 1001]] }]));
