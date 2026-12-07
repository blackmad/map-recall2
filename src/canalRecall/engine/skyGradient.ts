// Lightweight 1-triangle screen-space sky gradient (Lane 1).
//
// Drawn at far depth (z = 1.0, depthFunc = LessEqualDepth, depthWrite = false) after opaque world
// geometry so it has zero overdraw on buildings/ground and seamlessly blends the distant horizon
// haze (SKY.haze) upward into the clear zenith sky (SKY.zenith).
//
// Uses SharedFrame's inverse clipFromWorld matrix to reconstruct each pixel's world ray elevation
// (+z is up in eye-relative world metres).

import { SKY } from '../look/sunny.js';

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

const SKY_FRAG = /* glsl */`
uniform mat4 uInvProj;
uniform vec3 uZenith;
uniform vec3 uHorizon;
varying vec2 vNdc;
void main() {
  vec4 nearP = uInvProj * vec4(vNdc, -1.0, 1.0);
  vec4 farP = uInvProj * vec4(vNdc, 1.0, 1.0);
  vec3 dir = normalize(farP.xyz / farP.w - nearP.xyz / nearP.w);
  float elev = clamp(dir.z, 0.0, 1.0);
  float t = smoothstep(0.0, 0.52, elev);
  vec3 col = mix(uHorizon, uZenith, pow(t, 0.85));
  gl_FragColor = vec4(col, 1.0);
}
`;

/** Create a 1-triangle full-screen sky gradient mesh for SharedFrame's main scene. */
export function createSkyGradient(THREE: any, zenithHex: string = SKY.zenith, horizonHex: string = SKY.haze): SkyGradientHandle | null {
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
    fragmentShader: SKY_FRAG,
    uniforms: {
      uInvProj: { value: invProj },
      uZenith: { value: new THREE.Color(zenithHex) },
      uHorizon: { value: new THREE.Color(horizonHex) },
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
