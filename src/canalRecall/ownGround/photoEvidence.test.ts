import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPTY_EVIDENCE,
  PHOTO_EVIDENCE_VERSION,
  ZEBRA_DROP,
  ZEBRA_MATCH_M,
  decodePhotoEvidence,
  encodeRuns,
  flagRuns,
  inRuns,
  isPhotoEvidence,
  stationOf,
  zebraEvidenceAt,
  type PhotoEvidenceFile,
} from './photoEvidence';

assert.equal(PHOTO_EVIDENCE_VERSION, 1);
assert.equal(ZEBRA_DROP, -32768);
assert.equal(ZEBRA_MATCH_M, 0.5);

const file = (over: Partial<PhotoEvidenceFile> = {}): PhotoEvidenceFile => ({
  version: PHOTO_EVIDENCE_VERSION,
  source: 'PDOK orthophoto',
  built: '2026-10-23',
  lanes: {},
  centre: {},
  greyFiets: [],
  ...over,
});

test('isPhotoEvidence: a version-1 file with lanes, centre and a greyFiets array; anything else is not', () => {
  assert.equal(isPhotoEvidence(file()), true);
  assert.equal(isPhotoEvidence(file({ version: 2 as never })), false, 'wrong version');
  assert.equal(isPhotoEvidence(file({ greyFiets: 'x' as never })), false, 'greyFiets not an array');
  assert.equal(isPhotoEvidence(file({ lanes: 5 as never })), false, 'lanes not an object');
  assert.equal(isPhotoEvidence(file({ centre: undefined as never })), false, 'centre missing');
  assert.equal(isPhotoEvidence(file({ centre: 5 as never })), false, 'centre not an object');
  assert.equal(isPhotoEvidence(null), false);
  assert.equal(isPhotoEvidence(undefined), false);
  assert.equal(isPhotoEvidence('photo-evidence'), false);
});

test('decodePhotoEvidence: null and undefined give the shared EMPTY_EVIDENCE', () => {
  assert.equal(decodePhotoEvidence(null), EMPTY_EVIDENCE);
  assert.equal(decodePhotoEvidence(undefined), EMPTY_EVIDENCE);
});

test('decodePhotoEvidence: decimetre lane triples become metre runs; an incomplete trailing triple is dropped', () => {
  // 8 entries: triples start at i = 0 and i = 3 only (i + 2 < 8), the trailing pair is dropped.
  const ev = decodePhotoEvidence(file({ lanes: { '123': [1, 10, 25, -1, 30, 44, 99, 88] } }));
  assert.deepEqual(ev.lanes.get(123), [
    { side: 1, s0: 1, s1: 2.5 },   // 10 dm = 1 m, 25 dm = 2.5 m
    { side: -1, s0: 3, s1: 4.4 },  // 30 dm = 3 m, 44 dm = 4.4 m
  ]);
  assert.deepEqual(decodePhotoEvidence(file({ lanes: { '9': [] } })).lanes.get(9), []);
});

test('decodePhotoEvidence: side is left only when strictly > 0, so 0 reads as right', () => {
  const ev = decodePhotoEvidence(file({ lanes: { '5': [0, 10, 20] } }));
  assert.deepEqual(ev.lanes.get(5), [{ side: -1, s0: 1, s1: 2 }]);
});

test('decodePhotoEvidence: centre pairs, greyFiets points and zebras (ZEBRA_DROP means du null); odd tails dropped', () => {
  const ev = decodePhotoEvidence(file({
    centre: { '7': [10, 50, 100, 150] },                 // pairs at i = 0 and 2 (i + 1 < 4)
    greyFiets: [10, -20, 30, 40],                        // points at i = 0 and 2 (i + 1 < 4)
    zebras: [100, 200, 50, 0, 0, ZEBRA_DROP, 0, 30, 20],  // triples at i = 0, 3 and 6 (i + 2 < 9)
  }));
  assert.deepEqual(ev.centre.get(7), [[1, 5], [10, 15]]);
  assert.deepEqual(ev.greyFiets, [[1, -2], [3, 4]]);
  assert.deepEqual(ev.zebras, [{ p: [10, 20], du: 5 }, { p: [0, 0], du: null }, { p: [0, 3], du: 2 }]);
  assert.deepEqual(decodePhotoEvidence(file({ centre: { '7': [0, 50, 99] } })).centre.get(7), [[0, 5]], 'a trailing odd value is dropped');
  assert.deepEqual(decodePhotoEvidence(file()).zebras, [], 'zebras optional');
});

test('decodePhotoEvidence: a zebra shift of 0 dm is du 0, not a drop', () => {
  assert.deepEqual(decodePhotoEvidence(file({ zebras: [50, 60, 0] })).zebras, [{ p: [5, 6], du: 0 }]);
});

test('encodeRuns: metres to decimetres, rounded to the nearest dm', () => {
  assert.deepEqual(encodeRuns([[1.06, 2.06], [3, 4]]), [11, 21, 30, 40]); // round(10.6) = 11, round(20.6) = 21
  assert.deepEqual(encodeRuns([]), []);
});

test('flagRuns: one run spans [first − 0.5, last + 0.5]; empty input gives no runs', () => {
  assert.deepEqual(flagRuns([true, true, true], 1, 2), [[-0.5, 2.5]]);
  assert.deepEqual(flagRuns([], 1, 2), []);
});

test('flagRuns: a gap of up to `bridge` stations is closed; one station more splits the run', () => {
  const flags = [true, true, false, true, true];
  assert.deepEqual(flagRuns(flags, 1, 2), [[-0.5, 4.5]], 'gap of 1 closed at bridge 1');
  assert.deepEqual(flagRuns(flags, 0, 2), [[-0.5, 1.5], [2.5, 4.5]], 'gap of 1 splits at bridge 0');
  assert.deepEqual(flagRuns([true, true, false, false, true], 1, 2), [[-0.5, 1.5]], 'gap of 2 splits; the length-1 tail is under min');
  assert.deepEqual(flagRuns([true, true, false, false, true], 2, 2), [[-0.5, 4.5]], 'gap of 2 closed at bridge 2');
});

test('flagRuns: a run of exactly `min` stations is kept, min − 1 is dropped', () => {
  assert.deepEqual(flagRuns([true, true, true], 1, 3), [[-0.5, 2.5]]);
  assert.deepEqual(flagRuns([true, true, true], 1, 4), []);
  assert.deepEqual(flagRuns([true, true, true], 1, 2), [[-0.5, 2.5]]);
});

test('flagRuns: null flags count as off, not on', () => {
  assert.deepEqual(flagRuns([true, null, true], 0, 1), [[-0.5, 0.5], [1.5, 2.5]]);
});

test('flagRuns: a gap-flush of a run shorter than `min` pushes nothing', () => {
  // At i = 3 the gap 2 > bridge 1 flushes, but the run [0, 0] has length 1 < min 3; the tail is dropped too.
  assert.deepEqual(flagRuns([true, false, false, true], 1, 3), []);
  // Same shape with the first run long enough to count: only it survives.
  assert.deepEqual(flagRuns([false, false, true, true, false, false, true], 1, 3), []);
  assert.deepEqual(flagRuns([true, true, true, false, false, true], 1, 3), [[-0.5, 2.5]]);
});

test('stationOf: the foot of p along the polyline, clamped at the ends', () => {
  const line = [[0, 0], [10, 0]] as [number, number][];
  assert.equal(stationOf(line, [3, 4]), 3);   // foot at (3, 0), 4 m off
  assert.equal(stationOf(line, [-5, 0]), 0);  // clamped to the start
  assert.equal(stationOf(line, [15, 0]), 10); // clamped to the end
});

test('stationOf: the closest segment wins; a tie keeps the earlier segment', () => {
  const corner = [[0, 0], [10, 0], [10, 10]] as [number, number][];
  assert.equal(stationOf(corner, [10, 5]), 15); // on the second segment: 10 + 5
  assert.equal(stationOf(corner, [5, 5]), 5);   // both segments 5 m away; the first keeps it
});

test('stationOf: a zero-length segment projects to its own start', () => {
  assert.equal(stationOf([[0, 0], [0, 0], [5, 0]] as [number, number][], [3, 0]), 3);
});

test('stationOf: a segment away from the origin, and an empty polyline', () => {
  assert.equal(stationOf([[10, 5], [20, 5]] as [number, number][], [13, 9]), 3); // foot at (13, 5), 4 m off
  assert.equal(stationOf([], [0, 0]), 0);
});

test('inRuns: both ends are inclusive; undefined and empty run lists are false', () => {
  const runs: [number, number][] = [[1, 2]];
  assert.equal(inRuns(runs, 1), true);
  assert.equal(inRuns(runs, 2), true);
  assert.equal(inRuns(runs, 0.99), false);
  assert.equal(inRuns(runs, 2.01), false);
  assert.equal(inRuns(undefined, 1), false);
  assert.equal(inRuns([], 1), false);
});

test('zebraEvidenceAt: nearest entry within ZEBRA_MATCH_M; exactly on matches, just over does not', () => {
  const ev = decodePhotoEvidence(file({ zebras: [0, 0, 10, 30, 0, 20, 0, 30, 30] })); // p [0,0] du 1, p [3,0] du 2, p [0,3] du 3
  assert.deepEqual(zebraEvidenceAt(ev, [0.4, 0]), { p: [0, 0], du: 1 });
  assert.deepEqual(zebraEvidenceAt(ev, [2.6, 0]), { p: [3, 0], du: 2 });
  assert.deepEqual(zebraEvidenceAt(ev, [0, 2.6]), { p: [0, 3], du: 3 });
  assert.deepEqual(zebraEvidenceAt(ev, [0.5, 0]), { p: [0, 0], du: 1 }, 'd = 0.5 = ZEBRA_MATCH_M still matches');
  assert.equal(zebraEvidenceAt(ev, [0.6, 0]), undefined, 'just over the match distance');
  assert.equal(zebraEvidenceAt(ev, [1.5, 0]), undefined, 'all entries farther than 0.5 m');
  assert.equal(zebraEvidenceAt(EMPTY_EVIDENCE, [0, 0]), undefined);
});

test('zebraEvidenceAt: two entries within range — the nearest wins, whichever is listed first', () => {
  // [0, 0] (du 1) is listed first, [0.4, 0] (du 2) second; at c = [0.1, 0] the first is nearer (0.1 < 0.3).
  const ev = decodePhotoEvidence(file({ zebras: [0, 0, 10, 4, 0, 20] }));
  assert.deepEqual(zebraEvidenceAt(ev, [0.1, 0]), { p: [0, 0], du: 1 });
  // At c = [0.3, 0] the second is nearer (0.1 < 0.3): being listed first must not decide.
  assert.deepEqual(zebraEvidenceAt(ev, [0.3, 0]), { p: [0.4, 0], du: 2 });
});
