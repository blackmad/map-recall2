// A forced slow GPU for the detail governor's tests (perf end-game lane 2; engine/detailGovernor.ts). `?gpuBurn=<n>`
// draws one full-screen triangle per rendered frame whose fragment shader runs `n` iterations of trigonometry and
// adds zero (blend ONE, ONE with a uniform 0): the frame looks the same and costs the GPU what `n` says. `?gpuBurnAfter=<s>`
// starts it that many seconds after the page loads, `?gpuBurnFor=<s>` stops it after that long (both optional), so a
// spec sees the governor step down under the load and back up after it. Off (absent or 0) installs nothing.

export interface GpuBurnOptions { iterations: number; afterS: number; forS: number | null }

/** `?gpuBurn=<iterations>&gpuBurnAfter=<s>&gpuBurnFor=<s>`, or null (off). */
export function gpuBurnFromQuery(search: string): GpuBurnOptions | null {
  const get = (k: string) => { const m = new RegExp(`[?&]${k}=([^&]*)`).exec(search); return m ? Number(m[1]) : NaN; };
  const iterations = get('gpuBurn');
  if (!(iterations > 0)) return null;
  const after = get('gpuBurnAfter'), forS = get('gpuBurnFor');
  return { iterations: Math.min(1e6, Math.round(iterations)), afterS: after > 0 ? after : 0, forS: forS > 0 ? forS : null };
}

/** Whether the burn runs `tS` seconds after it was installed. */
export function gpuBurnActive(o: GpuBurnOptions, tS: number): boolean {
  return tS >= o.afterS && (o.forS == null || tS < o.afterS + o.forS);
}

export class GpuBurn {
  private program: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private iterLoc: WebGLUniformLocation | null = null;
  private zeroLoc: WebGLUniformLocation | null = null;
  private t0: number;
  /** Frames burned (diagnostics). */
  burned = 0;
  constructor(readonly options: GpuBurnOptions, private readonly now: () => number = () => performance.now()) { this.t0 = now(); }

  /** Count `gpuBurnAfter` / `gpuBurnFor` from now (a spec calls it when the ride starts). */
  restart(): void { this.t0 = this.now(); }

  active(): boolean { return gpuBurnActive(this.options, (this.now() - this.t0) / 1000); }

  /** Draw the burn into the current framebuffer, after the frame (three's state is reset afterwards). */
  draw(renderer: any): void {
    if (!this.active()) return;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!this.program && !this.init(gl)) return;
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    gl.uniform1i(this.iterLoc, this.options.iterations);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST);
    // Additive with a zero the compiler cannot fold (a ZERO, ONE blend let Metal skip the shader: 0.3 ms for 32).
    gl.uniform1f(this.zeroLoc, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    renderer.resetState();
    this.burned++;
  }

  private init(gl: WebGL2RenderingContext): boolean {
    const vs = `#version 300 es
      void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
    const fs = `#version 300 es
      precision highp float; uniform int uIter; uniform float uZero; out vec4 o;
      void main() { float a = gl_FragCoord.x * 0.001, b = gl_FragCoord.y * 0.001; for (int i = 0; i < uIter; i++) { a = sin(a + b) * 1.0001; b = cos(b - a); } o = vec4(a, b, a, b) * uZero; }`;
    const compile = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const p = gl.createProgram()!;
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('gpuBurn: link failed', gl.getProgramInfoLog(p)); return false; }
    this.program = p;
    this.iterLoc = gl.getUniformLocation(p, 'uIter');
    this.zeroLoc = gl.getUniformLocation(p, 'uZero');
    this.vao = gl.createVertexArray();
    return true;
  }
}
