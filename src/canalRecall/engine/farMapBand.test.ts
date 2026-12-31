import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { bandPx, eyeOf } from './farMapBand';

function clip(height: number, pitchDeg: number, yaw: number, fov = 60): number[] {
  const cam = new THREE.PerspectiveCamera(fov, 0.5, 1, 5000);
  cam.up.set(0, 0, 1); cam.position.set(120, -340, height);
  const down = pitchDeg * Math.PI / 180;
  cam.lookAt(120 + Math.cos(yaw) * Math.cos(down), -340 + Math.sin(yaw) * Math.cos(down), height - Math.sin(down));
  cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  return cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).toArray();
}

test('the eye is read back from the matrix, whichever way it looks', () => {
  for (const [h, pitch, yaw] of [[1.7, 0, 0], [6, 10, 2], [80, 45, -1]]) {
    const eye = eyeOf(clip(h, pitch, yaw))!;
    assert.ok(Math.abs(eye.heightM - h) < 1e-6 * 1e3, `${eye.heightM} for ${h}`);
    assert.ok(Math.abs(eye.focal - 1 / Math.tan(Math.PI / 6)) < 1e-6);
  }
  assert.equal(eyeOf(new Array(16).fill(0)), null);
});

test('the strip is as high as the picture shows it', () => {
  const m = new THREE.Matrix4().fromArray(clip(1.7, 0, 0)), eye = eyeOf(m.elements)!;
  const at = new THREE.Vector4(120 + 1200, -340, 0, 1).applyMatrix4(m), px = -at.y / at.w * 874 / 2;
  assert.ok(Math.abs(bandPx(eye, 1200, 874) - px) < 1e-3, `${px}`);
  assert.ok(bandPx(eye, 1200, 874) < 2 && bandPx(eyeOf(clip(25, 20, 0))!, 1200, 874) > 10);
  assert.equal(bandPx(eye, 0, 874), Infinity);
});
