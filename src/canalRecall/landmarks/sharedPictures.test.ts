import assert from 'node:assert/strict';
import test from 'node:test';
import { SHARED_PICTURE, sharedPictures } from './sharedPictures';

const parser = (name: string, bytes: number[], wrap = 1) => {
  const p = {
    made: 0, json: { images: [{ name, bufferView: 0 }], textures: [{ sampler: 0 }], samplers: [{ wrap }] },
    getDependency: async () => Uint8Array.from(bytes).buffer,
    loadTextureImage: async (): Promise<any> => { p.made++; return { userData: {} }; },
  };
  return p;
};

test('models with the same letters share one texture; other pictures, other bytes and other samplers do not', async () => {
  const plugin = sharedPictures(), get = async (p: ReturnType<typeof parser>) => { plugin(p); return (p.loadTextureImage as any)(0, 0, null); };
  const first = parser('sign-font-atlas', [1, 2, 3, 4, 5]), again = parser('sign-font-atlas', [1, 2, 3, 4, 5]);
  const [a, b] = await Promise.all([get(first), get(again)]);
  assert.equal(a, b);
  assert.deepEqual([first.made, again.made, a.userData[SHARED_PICTURE]], [1, 0, true]);
  assert.notEqual(await get(parser('sign-font-atlas', [1, 2, 3, 4, 6])), a);
  assert.notEqual(await get(parser('sign-font-atlas', [1, 2, 3, 4, 5], 2)), a);
  const own = await get(parser('mural', [1, 2, 3, 4, 5]));
  assert.notEqual(own, a);
  assert.equal(own.userData[SHARED_PICTURE], undefined);
});

test('a picture that could not be read is tried again by the next model', async () => {
  const plugin = sharedPictures(), bad = parser('sign-font-atlas', [7]), good = parser('sign-font-atlas', [7]);
  bad.loadTextureImage = async () => { throw new Error('no'); };
  plugin(bad); await assert.rejects((bad.loadTextureImage as any)(0, 0, null));
  plugin(good); assert.ok(await (good.loadTextureImage as any)(0, 0, null));
});
