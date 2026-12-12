/**
 * Side-effect import for unit tests that pin the draw before the post-war finish rule (`?wallSurface`, on by default since
 * 2026-12-12, owner approved): sets the page global false. Import it FIRST.
 */
(globalThis as { __canalRecallWallSurface?: boolean }).__canalRecallWallSurface = false;
export {};
