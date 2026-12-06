import assert from 'node:assert/strict';
import { coverageIndex, coveringModel } from './refresh-dominant-coverage';

const index = coverageIndex([
  { id: 'de-bazel', suppressOsmIds: ['NL.IMBAG.Pand.0363100012165077', 'w123'] },
  { id: 'other', suppressOsmIds: ['NL.IMBAG.Pand.0363100012165077'] },
]);
assert.equal(coveringModel({ id: 'NL.IMBAG.Pand.0363100012165077' }, index), 'de-bazel', 'first model wins a shared pand');
assert.equal(coveringModel({ id: 'w999', aliases: ['w123'] }, index), 'de-bazel', 'aliases count');
assert.equal(coveringModel({ id: '0363100012165077' }, index), 'de-bazel', 'bare pand number resolves');
assert.equal(coveringModel({ id: 'w5' }, index), undefined);
console.log('refresh-dominant-coverage ok');
