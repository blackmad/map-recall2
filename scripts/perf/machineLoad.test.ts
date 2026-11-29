import test from 'node:test';
import assert from 'node:assert/strict';
import {gpuShares, isLoopback, parseIoregGpu, quietVerdict} from './machineLoad.ts';

const IOREG = (chromeNs: number, ollamaNs: number) => `
+-o AGXDeviceUserClient  <class AGXDeviceUserClient>
    | {
    |   "AppUsage" = ({"accumulatedGPUTime"=${chromeNs},"API"="Metal"})
    |   "IOUserClientCreator" = "pid 501, Google Chrome Helper (GPU)"
    | }
+-o AGXDeviceUserClient  <class AGXDeviceUserClient>
    | {
    |   "AppUsage" = ({"accumulatedGPUTime"=${ollamaNs},"API"="Metal"})
    |   "IOUserClientCreator" = "pid 777, ollama"
    | }
+-o AGXDeviceUserClient  <class AGXDeviceUserClient>
    | {
    |   "AppUsage" = ({"accumulatedGPUTime"=1000,"API"="Metal"},{"accumulatedGPUTime"=1000,"API"="Metal"})
    |   "IOUserClientCreator" = "pid 501, Google Chrome Helper (GPU)"
    | }`;

test('ioreg clients are charged to their creating pid when the node ends', () => {
  const m = parseIoregGpu(IOREG(5e9, 2e9));
  assert.equal(m.get(501)!.ns, 5e9 + 2000);
  assert.equal(m.get(777)!.name, 'ollama');
});

test('GPU share over the window, and the quiet verdict names the other GPU job', () => {
  const g = gpuShares(parseIoregGpu(IOREG(0, 0)), parseIoregGpu(IOREG(0.3e9, 0.6e9)), 1);
  assert.deepEqual(g.map(x => [x.name, x.pct]), [['ollama', 60], ['Google Chrome Helper (GPU)', 30]]);
  const v = quietVerdict(2, 12, g);
  assert.equal(v.quiet, false);
  assert.match(v.reasons.join(), /ollama/);
  assert.equal(quietVerdict(2, 12, g.filter(x => x.name !== 'ollama')).quiet, true);
  assert.equal(quietVerdict(21, 12, []).quiet, false);
});

test('only loopback callers get an answer', () => {
  assert.ok(isLoopback('127.0.0.1') && isLoopback('::1') && isLoopback('::ffff:127.0.0.1'));
  assert.ok(!isLoopback('192.168.1.4') && !isLoopback(undefined));
});
