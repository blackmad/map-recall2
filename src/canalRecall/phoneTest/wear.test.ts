import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HR_FLAG } from '../engine/hitchRecorder.ts';
import { Wear, cityText } from './wear.ts';

test('a long ride says for every half minute how much work a frame was', () => {
  const t = new Float64Array(8192), cpu = new Uint16Array(8192), flags = new Uint8Array(8192), w = new Wear();
  let now = 1000, i = 0;
  // 20 ms a frame; a phone that gets warm after half a minute; one stop of 320 ms in the second half minute.
  while (now < 62_500) {
    const ms = i === 2000 ? 320 : 20; t[i] = now; cpu[i] = (now < 31_000 ? 5 : 10) * 50; flags[i] = HR_FLAG.drawn; i++;
    now += ms; w.drawn(now, ms, { t, cpu, flags });
  }
  assert.equal(w.text(), 'each 30 s own/busy%/fps/mid ms/stood%/blocks/ktris: 5.0/25/50/20/0.0 10.0/50/50/20/1.1');
});
test('frames that a cap leaves out count as work, not as frames', () => {
  const t = new Float64Array(8192), cpu = new Uint16Array(8192), flags = new Uint8Array(8192), w = new Wear();
  for (let i = 0; i < 1900; i++) { t[i] = 1000 + i * 16.5; const on = i % 2 === 0; cpu[i] = (on ? 6 : 0.1) * 50; flags[i] = on ? HR_FLAG.drawn : 0; if (on) w.drawn(t[i] + 33, 33, { t, cpu, flags }); }
  assert.match(w.text(), /: 6\.0\/1[89]\/30\/33\/0\.0$/);
  assert.equal(new Wear().text(), '');
});
test('three minutes are six pieces, the last one too', () => {
  const w = new Wear(1000);
  for (let now = 1000; now <= 181_000 + 23; now += 23) w.drawn(now, 23, undefined);
  assert.equal(w.text().split(': ')[1].split(' ').length, 6);
});
test('a piece says how much city stood there', () => {
  const city = () => cityText(new Map([['near:1/2', 0], ['near:1/3', 0], ['coarse:1/1', 0], ['rooms:1/2', 0]]), 950_400), w = new Wear();
  for (let now = 1000; now < 32_000; now += 20) w.drawn(now, 20, undefined, city);
  assert.match(w.text(), /: 0\.0\/0\/50\/20\/0\.0\/2\.0\.1\/950$/);
  assert.equal(cityText(undefined, undefined), '0.0.0/0');
});
