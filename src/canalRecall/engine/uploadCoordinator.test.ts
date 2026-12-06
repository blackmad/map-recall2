import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UploadCoordinator, UPLOAD_LIMIT_DESKTOP_BYTES } from './uploadCoordinator';

const MB = 1024 * 1024;

test('UploadCoordinator enforces per-frame byte budget across callers', () => {
  const c = new UploadCoordinator({ limitBytes: 4 * MB });
  c.beginFrame(false);
  assert.equal(c.tryConsume(2 * MB), true);
  assert.equal(c.tryConsume(1.5 * MB), true);
  assert.equal(c.tryConsume(1 * MB), false);
  assert.equal(c.stats().deferred, 1);

  c.beginFrame(false);
  assert.equal(c.tryConsume(1 * MB), true);
  assert.equal(c.stats().maxFrameBytes, 3.5 * MB);
});

test('oversized mesh installs alone and triggers a 1-frame cooldown', () => {
  const c = new UploadCoordinator({ limitBytes: UPLOAD_LIMIT_DESKTOP_BYTES });
  c.beginFrame(false);
  // First upload of frame always passes, even if > 4 MiB, and sets 1-frame cooldown.
  assert.equal(c.tryConsume(6 * MB), true);
  assert.equal(c.stats().oversized, 1);
  // Anything else in the same frame is rejected.
  assert.equal(c.tryConsume(0.1 * MB), false);
  // Next frame holds uploads for 1 vsync (cooldown decrements at beginFrame from 1 -> 0? Wait: check!).
  // Note: cooldownFrames was 1 at end of frame 0; frame 1 should hold uploads, frame 2 should allow!
  c.beginFrame(false);
  assert.equal(c.tryConsume(1 * MB), false);
  c.beginFrame(false);
  assert.equal(c.tryConsume(1 * MB), true);
});

test('covered or hurried frames bypass limits', () => {
  const c = new UploadCoordinator({ limitBytes: 2 * MB });
  c.beginFrame(true);
  assert.equal(c.tryConsume(10 * MB), true);
  assert.equal(c.tryConsume(10 * MB), true);
  c.beginFrame(false);
  assert.equal(c.tryConsume(5 * MB, true), true);
  assert.equal(c.tryConsume(5 * MB, true), true);
});
