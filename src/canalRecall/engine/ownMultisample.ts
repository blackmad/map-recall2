// Edge smoothing in our own buffers instead of the canvas's (31 Dec 2026).
//
// Safari charges its memory accounting for the canvas's own smoothed picture again on every frame (402 x 778 x 32 bytes, 10 MB),
// though nothing new is kept. The page then cleans up its memory 32 to 41 times in 25 s, 20 to 30 ms each. The same four samples
// a pixel in buffers of our own, copied to a plain canvas at the end of the frame, are not charged.
//
// Everything that draws "to the screen" binds framebuffer null: three, the contact shade, the ground. So the redirect sits there,
// on the context itself: while it is on, null means our buffers. FrameHost turns it off after the world is drawn, so that what
// comes after (the water's copy of the frame, SMAA) works on the canvas, and on again when the frame is finished.

/** Four samples a pixel: what browsers give a smoothed canvas. */
const SAMPLES = 4;

export interface SmoothingEnv { search?: string; userAgent?: string }

/** Safari and every browser on an iPhone or iPad share the engine with the fault; the others keep the canvas's own. `?ownSmoothing=1|0`. */
export function ownSmoothingWanted(env: SmoothingEnv): boolean {
  const asked = new URLSearchParams(env.search ?? '').get('ownSmoothing');
  if (asked === '1' || asked === '0') return asked === '1';
  const agent = env.userAgent ?? '';
  return /AppleWebKit\//.test(agent) && !/Chrome\/|Chromium\/|Android/.test(agent);
}

type Bind = WebGL2RenderingContext['bindFramebuffer'];

export class OwnMultisample {
  private fbo: WebGLFramebuffer | null = null;
  private color: WebGLRenderbuffer | null = null;
  private depth: WebGLRenderbuffer | null = null;
  private width = 0;
  private height = 0;
  private on = false;
  private readBound = false;
  private readonly bind: Bind;

  constructor(private readonly gl: WebGL2RenderingContext) {
    const bind = this.bind = gl.bindFramebuffer.bind(gl);
    const drawBuffers = gl.drawBuffers.bind(gl), readBuffer = gl.readBuffer.bind(gl), readPixels = gl.readPixels.bind(gl) as (...args: unknown[]) => void;
    const attributes = gl.getContextAttributes.bind(gl);
    gl.bindFramebuffer = (target, framebuffer) => {
      const own = this.on && !framebuffer;
      if (target !== gl.DRAW_FRAMEBUFFER) this.readBound = own;
      bind(target, own ? this.fbo : framebuffer);
    };
    // Only the canvas has a BACK; in our buffers that is the one colour attachment.
    gl.drawBuffers = buffers => drawBuffers(this.on && [...buffers][0] === gl.BACK ? [gl.COLOR_ATTACHMENT0] : buffers);
    gl.readBuffer = source => readBuffer(this.on && source === gl.BACK ? gl.COLOR_ATTACHMENT0 : source);
    // Smoothed buffers can't be read; the finished frame on the canvas can.
    (gl as { readPixels: unknown }).readPixels = (...args: unknown[]) => {
      if (!this.readBound) { readPixels(...args); return; }
      bind(gl.READ_FRAMEBUFFER, null);
      readPixels(...args);
      bind(gl.READ_FRAMEBUFFER, this.fbo);
    };
    // Materials ask whether edges are smoothed (look/leafEdges.ts). They are.
    gl.getContextAttributes = () => { const a = attributes(); return a && { ...a, antialias: true }; };
  }

  /** After a lost context: the buffers went with it. */
  forget(): void {
    this.fbo = this.color = this.depth = null;
    this.width = this.height = 0;
    this.on = this.readBound = false;
  }

  /** From here, null is our buffers. The caller has three's target at null, so three's note of it stays right. */
  begin(): void {
    const gl = this.gl, width = gl.drawingBufferWidth, height = gl.drawingBufferHeight;
    if (!width || !height) return;
    if (!this.fbo || width !== this.width || height !== this.height) this.allocate(width, height);
    this.on = this.readBound = true;
    this.bind(gl.FRAMEBUFFER, this.fbo);
  }

  /** Put the drawn frame on the canvas; from here null is the canvas. The scissor test must be off. */
  present(): void {
    if (!this.on) return;
    const gl = this.gl;
    this.on = this.readBound = false;
    this.bind(gl.READ_FRAMEBUFFER, this.fbo);
    this.bind(gl.DRAW_FRAMEBUFFER, null);
    gl.blitFramebuffer(0, 0, this.width, this.height, 0, 0, this.width, this.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    // Every frame starts with a full clear: a phone need not write these out.
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_STENCIL_ATTACHMENT]);
    this.bind(gl.FRAMEBUFFER, null);
  }

  private allocate(width: number, height: number): void {
    const gl = this.gl, samples = Math.min(SAMPLES, gl.getParameter(gl.MAX_SAMPLES));
    this.fbo ??= gl.createFramebuffer();
    this.color ??= gl.createRenderbuffer();
    this.depth ??= gl.createRenderbuffer();
    this.width = width; this.height = height;
    this.bind(gl.FRAMEBUFFER, this.fbo);
    // Three keeps no note of the renderbuffer, so none has to be put back.
    for (const [buffer, format, attachment] of [[this.color, gl.RGBA8, gl.COLOR_ATTACHMENT0], [this.depth, gl.DEPTH24_STENCIL8, gl.DEPTH_STENCIL_ATTACHMENT]] as const) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, attachment, gl.RENDERBUFFER, buffer);
    }
    gl.bindRenderbuffer(gl.RENDERBUFFER, null);
  }
}
