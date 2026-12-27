// What lies behind an open door in a solid house: the hall, the door swung in, someone on their way out. The wall is
// drawn there already, so these are drawn as if painted on the opening: each keeps its place on screen and takes the
// opening's own depth, a hair nearer the closer it is, and nothing shows outside the opening. What stands in the street
// before the door still covers it.

export interface Opening { /** Half the opening's width, its foot and head, and how far it stands out from the wall. */ half: number; foot: number; head: number; out: number }

const VERTEX_HEAD = `varying vec3 vDoor; uniform mat4 doorFromWorld; uniform mat4 worldFromDoor; uniform vec3 doorEye; uniform float doorOut;
`;
const VERTEX = `#include <project_vertex>
  vDoor = (doorFromWorld * modelMatrix * vec4(transformed, 1.0)).xyz;
  if (vDoor.y < doorOut) {
    vec3 ray = vDoor - doorEye;
    vec3 onDoor = doorEye + ray * ((doorOut - doorEye.y) / ray.y);
    onDoor -= normalize(ray) * 0.03 * (1.0 - clamp((doorOut - vDoor.y) / 4.0, 0.0, 1.0));
    vec4 there = projectionMatrix * viewMatrix * worldFromDoor * vec4(onDoor, 1.0);
    if (there.w > 0.0) gl_Position.z = there.z / there.w * gl_Position.w;
  }`;
const FRAGMENT_HEAD = `varying vec3 vDoor; uniform vec3 doorEye; uniform float doorOut; uniform vec3 doorSize;
`;
const FRAGMENT = `#include <clipping_planes_fragment>
  if (vDoor.y < doorOut) {
    vec3 onDoor = doorEye + (vDoor - doorEye) * ((doorOut - doorEye.y) / (vDoor.y - doorEye.y));
    if (abs(onDoor.x) > doorSize.x || onDoor.z < doorSize.y || onDoor.z > doorSize.z) discard;
  }`;

/** One doorway: `through` turns a material into one seen through it, `look` follows the camera each frame. */
export class Doorway {
  private readonly uniforms: Record<string, { value: any }>;
  constructor(private readonly THREE: any, opening: Opening) {
    this.uniforms = {
      doorFromWorld: { value: new THREE.Matrix4() }, worldFromDoor: { value: new THREE.Matrix4() }, doorEye: { value: new THREE.Vector3(0, 9, 1.6) },
      doorOut: { value: opening.out }, doorSize: { value: new THREE.Vector3(opening.half, opening.foot, opening.head) },
    };
  }
  through(material: any): any {
    material.onBeforeCompile = (shader: any) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace('#include <project_vertex>', VERTEX);
      shader.fragmentShader = FRAGMENT_HEAD + shader.fragmentShader.replace('#include <clipping_planes_fragment>', FRAGMENT);
    };
    material.customProgramCacheKey = () => 'through-door';
    return material;
  }
  /** `door`: the doorway's group, its world matrix up to date; `clipFromWorld`: the camera. */
  look(door: any, clipFromWorld: any): void {
    const u = this.uniforms, e = u.worldFromDoor.value.copy(clipFromWorld).invert().elements;
    // The eye is the one point a perspective sends to the middle of nowhere: clip (0, 0, 1, 0).
    const eye = new this.THREE.Vector3(e[8] / e[11], e[9] / e[11], e[10] / e[11]);
    u.worldFromDoor.value.copy(door.matrixWorld);
    u.doorFromWorld.value.copy(door.matrixWorld).invert();
    u.doorEye.value.copy(eye).applyMatrix4(u.doorFromWorld.value);
  }
}
