// Lightweight 1-triangle screen-space sky gradient (Lane 1).
//
// Drawn at far depth (z = 1.0, depthFunc = LessEqualDepth, depthWrite = false) after opaque world
// geometry so it has zero overdraw on buildings/ground and seamlessly blends the distant horizon
// haze (SKY.haze) upward into the clear zenith sky (SKY.zenith).
//
// Uses SharedFrame's inverse clipFromWorld matrix to reconstruct each pixel's world ray elevation
// (+z is up in eye-relative world metres).

import { SKY } from '../look/sunny.js';
import { sunDirection } from '../rendererShared/lightRig.js';
import type { TimeLook } from '../look/timeOfDay.js';

const n = (v: number): string => { const s = String(v); return /[.e]/.test(s) ? s : `${s}.0`; };

export interface SkyGradientHandle {
  mesh: any;
  update(invProj: any): void;
  dispose(): void;
}

const SKY_VERT = /* glsl */`
varying vec2 vNdc;
void main() {
  vNdc = position.xy;
  gl_Position = vec4(position.xy, 1.0, 1.0);
}
`;

/** Evening and night: a glow round the sun or moon, its disc, and a few stars. By day the text is the plain gradient's. */
const skyFragment = (time: TimeLook | null) => /* glsl */`
uniform mat4 uInvProj;
uniform vec3 uZenith;
uniform vec3 uHorizon;
${time ? 'uniform vec3 uSun; uniform vec3 uGlow; uniform vec3 uGround;\n' : ''}varying vec2 vNdc;
void main() {
  vec4 nearP = uInvProj * vec4(vNdc, -1.0, 1.0);
  vec4 farP = uInvProj * vec4(vNdc, 1.0, 1.0);
  vec3 dir = normalize(farP.xyz / farP.w - nearP.xyz / nearP.w);
  float elev = clamp(dir.z, 0.0, 1.0);
  float t = smoothstep(0.0, 0.52, elev);
  vec3 col = mix(uHorizon, uZenith, pow(t, 0.85));
${time ? `  // Under the horizon the far ground, not the glowing haze: a hair crack between two pavings must not shine.
  col = mix(col, uGround, smoothstep(0.02, 0.12, -dir.z));
  float s = max(0.0, dot(dir, uSun));
  col = mix(col, uGlow, ${n(time.glow.strength)} * pow(s, ${n(time.glow.power)}));
  col = mix(col, mix(uGlow, vec3(1.0), 0.75), smoothstep(${n(time.glow.disc)}, ${n(time.glow.disc + (1 - time.glow.disc) * 0.12)}, s));
${time.glow.stars ? `  vec2 sky = vec2(atan(dir.y, dir.x) * 34.0, dir.z * 40.0), cell = floor(sky), at = fract(sky) - 0.5;
  float dice = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
  vec2 off = vec2(fract(dice * 57.0), fract(dice * 91.0)) - 0.5;
  col += vec3(0.75, 0.8, 1.0) * step(0.86, dice) * (1.0 - smoothstep(0.02, 0.055, length(at - off * 0.7))) * smoothstep(0.1, 0.4, elev) * (0.4 + 0.6 * fract(dice * 33.0));
` : ''}` : ''}  gl_FragColor = vec4(col, 1.0);
}
`;

/** Create a 1-triangle full-screen sky gradient mesh for SharedFrame's main scene. */
export function createSkyGradient(THREE: any, zenithHex: string = SKY.zenith, horizonHex: string = SKY.haze, time: TimeLook | null = null): SkyGradientHandle | null {
  if (!THREE?.BufferGeometry || !THREE?.ShaderMaterial || !THREE?.Mesh || !THREE?.Matrix4) return null;
  const geom = new THREE.BufferGeometry();
  // Single clip-space triangle covering [-1, 1] x [-1, 1].
  geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
    -1, -1, 0,
     3, -1, 0,
    -1,  3, 0,
  ]), 3));
  const invProj = new THREE.Matrix4();
  const mat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: skyFragment(time),
    uniforms: {
      uInvProj: { value: invProj },
      uZenith: { value: new THREE.Color(zenithHex) },
      uHorizon: { value: new THREE.Color(horizonHex) },
      ...(time ? { uSun: { value: new THREE.Vector3(...sunDirection(time.rig.sunAzimuthDeg, time.rig.sunElevationDeg)) }, uGlow: { value: new THREE.Color(time.glow.colour) }, uGround: { value: new THREE.Color(time.mirrored.street) } } : {}),
    },
    depthTest: true,
    depthWrite: false,
    depthFunc: THREE.LessEqualDepth,
    fog: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.name = 'sky-gradient';
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 10000;
  return {
    mesh,
    update(cameraInvProj: any) {
      if (cameraInvProj) invProj.copy(cameraInvProj);
    },
    dispose() {
      geom.dispose?.();
      mat.dispose?.();
    },
  };
}
