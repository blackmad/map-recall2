// Contact darkening (`?light=soft|bright`, livelyLight.ts): soft shade where walls meet the ground, under ledges and in
// corners, read from the depth of the frame just drawn.
//
// Written in plain WebGL2 so the scene keeps drawing straight into the canvas: no HDR target, no colour copy.
//   1. The canvas's (multisampled) depth is resolved into one depth texture (blitFramebuffer needs the same format;
//      the canvas does not say which it has, so the first draw tries the usual ones and keeps the one that works).
//   2. Half size: how closed-in each pixel is, from SAMPLES depths on a spiral of `reachM` metres.
//   3. Full size: blurred along the surface and multiplied onto the canvas. Nothing else is written.
// A browser that can resolve none of the formats draws the frame without it.

const SAMPLES = 10;
const NEAR_SAMPLES = 8;
const FADE_M: readonly [number, number] = [70, 140];

const VERTEX = `#version 300 es
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

/** World metres (eye at the origin, z up) from the depth texture. */
const COMMON = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uDepth;
uniform mat4 uInv;
uniform vec2 uSize;
vec3 worldAt(ivec2 at) {
  ivec2 p = clamp(at, ivec2(0), ivec2(uSize) - 1);
  float d = texelFetch(uDepth, p, 0).r;
  vec4 w = uInv * vec4((vec2(p) + 0.5) / uSize * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
  return w.xyz / w.w;
}
/** The surface's normal toward the eye, from the nearer neighbour on each axis, so that it never spans a silhouette. */
vec3 facing(ivec2 p, vec3 c) {
  vec3 r = worldAt(p + ivec2(2, 0)) - c, l = c - worldAt(p - ivec2(2, 0)), u = worldAt(p + ivec2(0, 2)) - c, b = c - worldAt(p - ivec2(0, 2));
  // At the screen's edge one neighbour is the pixel itself.
  float rr = dot(r, r), ll = dot(l, l), uu = dot(u, u), bb = dot(b, b);
  vec3 n = normalize(cross(ll == 0.0 || (rr > 0.0 && rr < ll) ? r : l, bb == 0.0 || (uu > 0.0 && uu < bb) ? u : b));
  return dot(n, c) > 0.0 ? -n : n;
}`;

const OCCLUSION = `${COMMON}
#define NEAR ${NEAR_SAMPLES}
uniform float uReach;
uniform float uPxPerM;
uniform float uNear;
uniform float uNearReach;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) * 2;
  if (texelFetch(uDepth, p, 0).r >= 1.0) { o = vec4(1.0, 0.0, 0.0, 0.0); return; }
  vec3 c = worldAt(p);
  float dist = length(c);
  if (dist > ${FADE_M[1].toFixed(1)}) { o = vec4(1.0, 0.0, 0.0, 0.0); return; }
  vec3 n = facing(p, c);
  float px = min(uPxPerM * uReach / dist, uSize.y * 0.25);
  if (px < 2.0) { o = vec4(1.0, 0.0, 0.0, 0.0); return; }
  float turn = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) * 6.2831853;
  float sum = 0.0, reach2 = uReach * uReach;
  for (int i = 0; i < ${SAMPLES}; i++) {
    float a = (float(i) + 0.5) / ${SAMPLES}.0, t = turn + float(i) * 2.3999632;
    vec3 v = worldAt(p + ivec2(vec2(cos(t), sin(t)) * max(2.0, px * a))) - c;
    float vv = dot(v, v), k = max(0.0, 1.0 - vv / reach2);
    // The sine of the angle over the surface, less a floor: a road's gentle dips and depth rounding are not corners.
    // Nor is a fold of a few centimetres in the paving: it would draw a dark line across open ground.
    k *= smoothstep(0.05, 0.14, dot(v, n));
    sum += k * max(0.0, dot(v, n) / sqrt(vv + 1e-4) - 0.22 - (0.004 + 0.0004 * dist) / sqrt(vv + 1e-4));
  }
  float open = 1.0 - clamp(sum / ${SAMPLES}.0 * 1.8, 0.0, 1.0);
  // The last hand's breadth before a corner (uNear), and the way out of one (y): a corner that stands proud.
  float line = 0.0, proud = 0.0;
  float npx = uPxPerM * uNearReach / dist, near2 = uNearReach * uNearReach;
  if (uNear > 0.0 && npx >= 3.0) {
    for (int i = 0; i < NEAR; i++) {
      float a = (float(i) + 0.5) / float(NEAR), t = turn + float(i) * 2.3999632;
      vec3 v = worldAt(p + ivec2(vec2(cos(t), sin(t)) * max(2.0, min(npx, uSize.y * 0.12) * a))) - c;
      float vv = dot(v, v), k = vv < 1e-6 ? 0.0 : max(0.0, 1.0 - vv / near2), s = dot(v, n) / sqrt(vv + 1e-6), slack = 0.35 + (0.002 + 0.0004 * dist) / sqrt(vv + 1e-6);
      line += k * smoothstep(0.22, 0.42, dot(v, n)) * max(0.0, s - slack); proud += k * max(0.0, -s - slack);
    }
    float fade = smoothstep(3.0, 8.0, npx) / float(NEAR);
    // An upright face that ends within a foot both up and down is a kerb or a sill, not a wall: no line, it only flickers.
    if (abs(n.z) < 0.5) {
      ivec2 up = ivec2(0, int(max(2.0, uPxPerM * 0.3 / dist)));
      if (min(abs(dot(worldAt(p + up) - c, n)), abs(dot(worldAt(p - up) - c, n))) > 0.03 + 0.002 * dist) line = 0.0;
    }
    line *= fade; proud *= fade;
  }
  open *= 1.0 - clamp(line * uNear, 0.0, 0.75);
  o = vec4(mix(vec2(open, clamp(proud * 3.0, 0.0, 1.0) * (1.0 - smoothstep(12.0, 40.0, dist))).xyxy, vec4(1.0, 0.0, 1.0, 0.0), smoothstep(${FADE_M[0].toFixed(1)}, ${FADE_M[1].toFixed(1)}, dist)));
}`;

const APPLY = `${COMMON}
uniform sampler2D uOpen;
uniform float uStrength;
uniform float uProud;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  if (texelFetch(uDepth, p, 0).r >= 1.0) discard;
  vec3 c = worldAt(p);
  float dist = length(c);
  if (dist > ${FADE_M[1].toFixed(1)}) discard;
  vec3 n = facing(p, c);
  ivec2 h = p / 2, last = textureSize(uOpen, 0) - 1;
  vec2 sum = vec2(0.0); float w = 0.0;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    ivec2 q = clamp(h + ivec2(x, y), ivec2(0), last);
    // By distance off this pixel's own plane, not from the eye: on a road seen at a slant the next row is metres away.
    float k = exp(-abs(dot(worldAt(q * 2) - c, n)) / (0.02 + 0.003 * dist));
    sum += texelFetch(uOpen, q, 0).rg * k; w += k;
  }
  vec2 got = w > 0.001 ? sum / w : vec2(1.0, 0.0);
  // Shade is never black: a corner keeps its colour, only deeper and a touch cooler than the wall.
  float k = pow(got.x, uStrength);
  // Drawn doubled (2 x source x canvas), so that an edge can also catch a little light.
  o = vec4(0.5 * mix(vec3(0.5, 0.49, 0.53), vec3(1.0), k) * (1.0 + uProud * got.y), 1.0);
}`;

export interface ContactAoOptions {
  strength: number; reachM: number;
  /** The line where two surfaces meet: strength (0 none) and reach in metres. */
  near?: number; nearM?: number;
  /** Light on corners that stand proud, a share of the colour under it (0 none). */
  proud?: number;
}

interface Resources {
  occlusion: WebGLProgram; apply: WebGLProgram; vao: WebGLVertexArrayObject;
  depth: WebGLTexture; depthFbo: WebGLFramebuffer; open: WebGLTexture; openFbo: WebGLFramebuffer;
  width: number; height: number;
}

/** Bytes the pass holds at a drawing-buffer size: the depth copy (4 a pixel) and the half-size result (2 a pixel). */
export const contactAoBytes = (width: number, height: number): number => width * height * 4 + Math.ceil(width / 2) * Math.ceil(height / 2) * 2;

export class ContactAo {
  /** null until the first draw; 0 when no depth format could be resolved here. */
  depthFormat: number | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private res: Resources | null = null;

  private program(gl: WebGL2RenderingContext, fragment: string): WebGLProgram {
    const program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader); gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`contact shade: ${gl.getProgramInfoLog(program)}`);
    return program;
  }

  private target(gl: WebGL2RenderingContext, format: number, width: number, height: number, attachment: number): [WebGLTexture, WebGLFramebuffer] {
    const texture = gl.createTexture()!, fbo = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, attachment, gl.TEXTURE_2D, texture, 0);
    return [texture, fbo];
  }

  private depthTarget(gl: WebGL2RenderingContext, format: number, width: number, height: number): [WebGLTexture, WebGLFramebuffer] {
    const stencil = format === gl.DEPTH24_STENCIL8 || format === gl.DEPTH32F_STENCIL8;
    const out = this.target(gl, format, width, height, stencil ? gl.DEPTH_STENCIL_ATTACHMENT : gl.DEPTH_ATTACHMENT);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    return out;
  }

  private resolve(gl: WebGL2RenderingContext, fbo: WebGLFramebuffer, width: number, height: number): void {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fbo);
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
  }

  private setUp(gl: WebGL2RenderingContext, width: number, height: number): Resources | null {
    if (gl !== this.gl) { this.gl = gl; this.res = null; this.depthFormat = null; }
    if (this.depthFormat === 0) return null;
    if (this.res && this.res.width === width && this.res.height === height) return this.res;
    if (this.res) this.release(gl, this.res);
    // texStorage binds need a neutral unpack state; textures go on unit 0 (three's cache is reset after the pass).
    gl.activeTexture(gl.TEXTURE0);
    let depth: [WebGLTexture, WebGLFramebuffer] | null = null;
    if (this.depthFormat) depth = this.depthTarget(gl, this.depthFormat, width, height);
    else {
      for (let i = 0; i < 8 && gl.getError() !== gl.NO_ERROR; i++); // errors that are not this pass's
      for (const format of [gl.DEPTH24_STENCIL8, gl.DEPTH_COMPONENT24, gl.DEPTH32F_STENCIL8, gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT16]) {
        const made = this.depthTarget(gl, format, width, height);
        this.resolve(gl, made[1], width, height);
        if (gl.getError() === gl.NO_ERROR) { depth = made; this.depthFormat = format; break; }
        gl.deleteTexture(made[0]); gl.deleteFramebuffer(made[1]);
      }
      if (!depth) { this.depthFormat = 0; this.res = null; return null; }
    }
    const [open, openFbo] = this.target(gl, gl.RG8, Math.ceil(width / 2), Math.ceil(height / 2), gl.COLOR_ATTACHMENT0);
    return this.res = {
      occlusion: this.res?.occlusion ?? this.program(gl, OCCLUSION), apply: this.res?.apply ?? this.program(gl, APPLY),
      vao: this.res?.vao ?? gl.createVertexArray()!, depth: depth[0], depthFbo: depth[1], open, openFbo, width, height,
    };
  }

  private release(gl: WebGL2RenderingContext, r: Resources): void {
    gl.deleteTexture(r.depth); gl.deleteTexture(r.open); gl.deleteFramebuffer(r.depthFbo); gl.deleteFramebuffer(r.openFbo);
  }

  /**
   * Darken the canvas in place. `clipFromWorld` and its inverse are the frame's (eye-relative metres). Leaves GL state
   * dirty: the caller resets three's (`renderer.resetState()`).
   */
  draw(gl: WebGL2RenderingContext, clipFromWorld: ArrayLike<number>, worldFromClip: Float32List, options: ContactAoOptions): boolean {
    const width = gl.drawingBufferWidth, height = gl.drawingBufferHeight;
    if (!width || !height || gl.isContextLost()) return false;
    gl.disable(gl.SCISSOR_TEST);
    const r = this.setUp(gl, width, height);
    if (!r) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); return false; }
    this.resolve(gl, r.depthFbo, width, height);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.depthMask(false); gl.colorMask(true, true, true, true);
    gl.bindVertexArray(r.vao);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, r.depth); gl.bindSampler(0, null);
    const pass = (program: WebGLProgram, fbo: WebGLFramebuffer | null, w: number, h: number) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w, h); gl.useProgram(program);
      gl.uniform1i(gl.getUniformLocation(program, 'uDepth'), 0);
      gl.uniformMatrix4fv(gl.getUniformLocation(program, 'uInv'), false, worldFromClip);
      gl.uniform2f(gl.getUniformLocation(program, 'uSize'), width, height);
    };
    pass(r.occlusion, r.openFbo, Math.ceil(width / 2), Math.ceil(height / 2));
    // Clip y per metre at unit depth: the length of the projection's y row.
    const pxPerM = Math.hypot(clipFromWorld[1], clipFromWorld[5], clipFromWorld[9]) / Math.hypot(clipFromWorld[3], clipFromWorld[7], clipFromWorld[11]) * height / 2;
    gl.uniform1f(gl.getUniformLocation(r.occlusion, 'uReach'), options.reachM);
    gl.uniform1f(gl.getUniformLocation(r.occlusion, 'uPxPerM'), pxPerM);
    gl.uniform1f(gl.getUniformLocation(r.occlusion, 'uNear'), options.near || options.proud ? Math.max(options.near ?? 0, 1e-4) : 0);
    gl.uniform1f(gl.getUniformLocation(r.occlusion, 'uNearReach'), options.nearM ?? 0.4);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    pass(r.apply, null, width, height);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, r.open); gl.bindSampler(1, null);
    gl.uniform1i(gl.getUniformLocation(r.apply, 'uOpen'), 1);
    gl.uniform1f(gl.getUniformLocation(r.apply, 'uStrength'), options.strength);
    gl.uniform1f(gl.getUniformLocation(r.apply, 'uProud'), options.proud ?? 0);
    gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFuncSeparate(gl.DST_COLOR, gl.SRC_COLOR, gl.ZERO, gl.ONE);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    return true;
  }
}
