// node --import tsx --test src/canalRecall/buildingRecipe/paneBars.test.ts
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {countedBars, MEETING_RAIL_M, PANE_BAR_M} from './paneBars.ts';

test('as many bars as the photo shows, all thin', () => {
  for (const [across, rows] of [[1, 2], [2, 2], [2, 3], [3, 3], [3, 5], [4, 6]] as const) {
    const b = countedBars(across, rows);
    assert.equal(b.verticalBars?.length ?? 0, across - 1);
    assert.equal(b.horizontalBars?.length ?? 0, rows - 1);
    assert.equal(b.mullionWidthM, PANE_BAR_M);
    assert.ok((b.horizontalBarWidthsM ?? []).every(w => w <= MEETING_RAIL_M));
  }
  assert.deepEqual(countedBars(2, 3).horizontalBarWidthsM, [PANE_BAR_M, PANE_BAR_M]);
  assert.deepEqual(countedBars(3, 4).horizontalBarWidthsM, [PANE_BAR_M, MEETING_RAIL_M, PANE_BAR_M]);
  assert.deepEqual(countedBars(1, 1), {mullionWidthM: PANE_BAR_M});
});
