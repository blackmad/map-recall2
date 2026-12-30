// Shared per-frame GPU upload byte budget across all world streaming layers (Lane 4).
//
// Coordinates ThreeBuildings.drainStaged, BakedCoarse, FarShells, OwnGround, and SignatureLandmarks
// through one per-page token bucket (`globalThis.__canalUploadCoordinator`) so back-to-back multi-megabyte
// uploads never queue 18-53 MiB into a single Chrome GPU-process flush.
//
// Rules:
// - Desktop default: 4 MiB/frame; touch default: 2 MiB/frame. `?uploadCoordinator=0` disables gating.
// - Behind the loading screen (`covered = true`) or hurried installs (`hurry = true`), unlimited installs pass.
// - The first upload of a non-cooldown frame is always admitted so an oversized (> limit) mesh can never deadlock;
//   when an oversized mesh installs, `cooldownFrames` holds subsequent frames' uploads for 1 vsync so the GPU
//   command processor drains before the next large buffer arrives.

export const UPLOAD_LIMIT_DESKTOP_BYTES = 4 * 1024 * 1024;
export const UPLOAD_LIMIT_TOUCH_BYTES = 2 * 1024 * 1024;

export interface UploadCoordinatorStats {
  enabled: boolean;
  limitBytes: number;
  usedThisFrame: number;
  maxFrameBytes: number;
  frames: number;
  admitted: number;
  deferred: number;
  oversized: number;
  cooldownFrames: number;
}

export class UploadCoordinator {
  enabled: boolean;
  limitBytes: number;
  private covered = false;
  private usedThisFrame = 0;
  private maxFrameBytes = 0;
  private frames = 0;
  private admitted = 0;
  private deferred = 0;
  private oversized = 0;
  private cooldownFrames = 0;
  private frameOpen = false;

  constructor(options: { enabled?: boolean; limitBytes?: number } = {}) {
    this.enabled = options.enabled ?? true;
    this.limitBytes = options.limitBytes ?? UPLOAD_LIMIT_DESKTOP_BYTES;
  }

  /** Start a new frame's budget window (called once per rAF in FrameHost). */
  beginFrame(covered?: boolean): void {
    if (covered !== undefined) this.covered = covered;
    if (this.cooldownFrames > 0) this.cooldownFrames--;
    this.usedThisFrame = 0;
    this.frames++;
    this.frameOpen = true;
  }

  setCovered(covered: boolean): void {
    this.covered = covered;
  }

  /** Nobody is riding yet: behind the loading screen, or before the first frame. Work need not be spread over frames. */
  hurried(): boolean { return this.covered || this.frames === 0; }

  setLimitBytes(bytes: number): void {
    if (Number.isFinite(bytes) && bytes > 0) this.limitBytes = bytes;
  }

  /**
   * Attempt to consume `bytes` of this frame's GPU upload budget.
   * Returns true if the caller may upload now, false if it should defer to a later frame.
   */
  tryConsume(bytes: number, hurry = false): boolean {
    const b = Math.max(0, bytes || 0);
    if (!this.enabled || this.covered || hurry || this.frames === 0) {
      this.admitted++;
      this.usedThisFrame += b;
      if (this.usedThisFrame > this.maxFrameBytes) this.maxFrameBytes = this.usedThisFrame;
      return true;
    }
    // If beginFrame hasn't been wired yet (e.g. standalone unit tests), treat first call as frame 0.
    if (!this.frameOpen) this.frameOpen = true;
    if (this.cooldownFrames > 0) {
      this.deferred++;
      return false;
    }
    if (this.usedThisFrame === 0) {
      // First upload of the frame always succeeds so oversized meshes cannot deadlock.
      this.usedThisFrame = b;
      this.admitted++;
      if (b > this.limitBytes) {
        this.oversized++;
        // Hold subsequent frames proportionally to the burst (1 vsync at 1.5x limit, up to 3 vsyncs for >= 3x bursts)
        // so Metal / ANGLE command queues drain multi-megabyte uploads before another large upload lands.
        this.cooldownFrames = Math.min(4, Math.max(2, Math.floor(b / this.limitBytes) + 1));
      }
      if (this.usedThisFrame > this.maxFrameBytes) this.maxFrameBytes = this.usedThisFrame;
      return true;
    }
    if (this.usedThisFrame + b <= this.limitBytes) {
      this.usedThisFrame += b;
      this.admitted++;
      if (this.usedThisFrame > this.maxFrameBytes) this.maxFrameBytes = this.usedThisFrame;
      return true;
    }
    this.deferred++;
    return false;
  }

  stats(): UploadCoordinatorStats {
    return {
      enabled: this.enabled,
      limitBytes: this.limitBytes,
      usedThisFrame: this.usedThisFrame,
      maxFrameBytes: this.maxFrameBytes,
      frames: this.frames,
      admitted: this.admitted,
      deferred: this.deferred,
      oversized: this.oversized,
      cooldownFrames: this.cooldownFrames,
    };
  }
}

type CoordinatorGlobal = { __canalUploadCoordinator?: UploadCoordinator; location?: { search?: string } };

/** The page's shared UploadCoordinator singleton (shared across all bundles). */
export function uploadCoordinator(): UploadCoordinator {
  const g = globalThis as CoordinatorGlobal;
  if (g.__canalUploadCoordinator) return g.__canalUploadCoordinator;
  let enabled = true;
  let limitBytes = UPLOAD_LIMIT_DESKTOP_BYTES;
  try {
    const qs = g.location?.search ?? '';
    if (/[?&]uploadCoordinator=0\b/.test(qs)) enabled = false;
    const m = /[?&]uploadLimitMB=([0-9.]+)/.exec(qs);
    if (m && Number.isFinite(Number(m[1])) && Number(m[1]) > 0) limitBytes = Math.round(Number(m[1]) * 1024 * 1024);
  } catch { /* no location */ }
  const c = new UploadCoordinator({ enabled, limitBytes });
  g.__canalUploadCoordinator = c;
  return c;
}

/** For tests: replace or clear the page singleton. */
export function resetUploadCoordinatorForTests(c?: UploadCoordinator): void {
  const g = globalThis as CoordinatorGlobal;
  if (c) g.__canalUploadCoordinator = c;
  else delete g.__canalUploadCoordinator;
}
