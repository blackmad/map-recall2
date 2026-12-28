import assert from 'node:assert/strict';
import test from 'node:test';
import { firstVertexProvokes, wantsFirstVertex } from './provokingVertex.ts';

test('the first corner is asked for, except where a shader reads the last one', () => {
  assert.equal(wantsFirstVertex(''), true);
  assert.equal(wantsFirstVertex('?a=1&firstVertex=0'), false);
  assert.equal(wantsFirstVertex('?contactShade=1'), false);
  assert.equal(wantsFirstVertex('?wallOpenings=doors'), false);
});

test('it is set where the browser offers it, and only there', () => {
  const set: number[] = [];
  const ext = { FIRST_VERTEX_CONVENTION_WEBGL: 0x8E4D, provokingVertexWEBGL: (m: number) => { set.push(m); } };
  assert.equal(firstVertexProvokes({ getExtension: (n: string) => n === 'WEBGL_provoking_vertex' ? ext : null } as never, ''), true);
  assert.deepEqual(set, [0x8E4D]);
  assert.equal(firstVertexProvokes({ getExtension: () => null } as never, ''), false);
  assert.equal(firstVertexProvokes({ getExtension: () => ext } as never, '?firstVertex=0'), false);
  assert.equal(set.length, 1);
});
