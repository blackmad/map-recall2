import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PlacePictures, pictureStyle, type PlacePictureIndex } from './placePictures.ts';

const index: PlacePictureIndex = { version: 1, sheets: [{ file: '0.webp', width: 1000, height: 800 }], places: { a: [0, 200, 100, 400, 200] } };

test('a picture is known once the index is in, and a place without one gets none', async () => {
  let asked = 0;
  const pictures = new PlacePictures('data/', async url => { asked++; assert.equal(url, 'data/index.json'); return index; });
  assert.equal(pictures.of('a'), null);
  await Promise.resolve();
  assert.equal(pictures.of('a')?.url, 'data/0.webp');
  assert.equal(pictures.of('b'), null);
  assert.equal(pictures.of(undefined), null);
  assert.equal(asked, 1);
});

test('a lost index leaves the card without a picture, and is not asked for again', async () => {
  let asked = 0;
  const pictures = new PlacePictures('', async () => { asked++; throw new Error('offline'); });
  pictures.of('a');
  await Promise.resolve();
  assert.equal(pictures.of('a'), null);
  assert.equal(asked, 1);
});

test('the picture fills its box as far as its shape allows', () => {
  const picture = { url: '0.webp', sheet: { width: 1000, height: 800 }, x: 200, y: 100, width: 400, height: 200 };
  assert.deepEqual(pictureStyle(picture, { width: 200, height: 150 }), {
    width: '200px', height: '100px', backgroundImage: 'url("0.webp")', backgroundSize: '500px 400px', backgroundPosition: '-100px -50px',
  });
});
