/** The kit without the game (scripts/room-kit/sheet.mjs): rooms from `window.__rooms`, one still per camera. */
import * as THREE from 'three';
import { RoomKitLayer } from '../../src/canalRecall/roomKit/layer.js';
import type { KitRoom } from '../../src/canalRecall/roomKit/slots.js';

const w = window as unknown as { shoot: (rooms: KitRoom[], cam: { eye: number[]; at: number[]; fov: number }, size: [number, number]) => Promise<string>; stats: () => unknown };
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
const scene = new THREE.Scene(); scene.background = new THREE.Color('#8d6f5c');
const layer = new RoomKitLayer(THREE, { base: '/kit', liftOf: () => 0, repaint: () => {} });
scene.add(layer.root);
w.shoot = async (rooms, cam, size) => {
  layer.setChunk('a', rooms);
  while (layer.loading) await new Promise(r => setTimeout(r, 20));
  const c = new THREE.PerspectiveCamera(cam.fov, size[0] / size[1], 0.05, 300); c.up.set(0, 0, 1); c.position.set(cam.eye[0], cam.eye[1], cam.eye[2]); c.lookAt(cam.at[0], cam.at[1], cam.at[2]); c.updateMatrixWorld(); c.updateProjectionMatrix();
  layer.update(c.position, new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
  renderer.setSize(size[0], size[1], false); renderer.render(scene, c);
  return renderer.domElement.toDataURL('image/jpeg', 0.92);
};
w.stats = () => ({ ...layer.stats });
