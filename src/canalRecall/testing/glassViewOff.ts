/**
 * Side-effect import for unit tests that pin the draw before glass with a view (`?glassView`, on by default since
 * 2026-12-12, owner approved): sets the page global false. Import it FIRST. The view's own pins (look/glassView.test.ts,
 * look/glassCoherent.test.ts) set the flag per case instead.
 */
(globalThis as { __canalRecallGlassView?: boolean }).__canalRecallGlassView = false;
export {};
