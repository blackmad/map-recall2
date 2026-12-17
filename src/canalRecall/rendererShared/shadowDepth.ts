// Shadow depth (`?shadowDepth=0.5`, absent = the rig's 0.85 since 2026-12-17): how much of the sun a cast shadow removes,
// with nothing else moved. `?shadowDepth=0.5` restores the 2026-10-14 look. Before 2026-12-17 a shadow removed half the sun (1 - SHADOW_FILL) and the sky fill (intensity 3.03 against the sun's 2.32) is
// untouched by shadow, so a cast shadow on level paving keeps 83 % of the sunlit luminance (linear).
// At 0.7 it keeps 76 %, the same contrast `?lightHier=1` gives (77 %), without its 10 % dimmer sunlit side.
// `?lightHier=1` deepens it too, but by also quietening the fill, which dims the sunlit side; the owner's rule
// (2026-12-17) is "the shaded side may get darker, the sunlit side stays as bright as today". This flag changes only
// `shadowIntensity`, which three applies only where the shadow map darkens a pixel, so every sunlit pixel and every
// shade-side wall (facing away from the sun, no cast shadow) draws byte for byte as before.

import type { LightRigOptions } from './lightRig';

/** Parse `?shadowDepth=` (or `globalThis.__canalRecallShadowDepth`): a share of the sun in [0, 1], or null when absent or unreadable. */
export function shadowDepthFlag(search?: string): number | null {
  const g = globalThis as { __canalRecallShadowDepth?: number | string; location?: { search?: string } };
  const asked = g.__canalRecallShadowDepth ?? new URLSearchParams(search ?? g.location?.search ?? '').get('shadowDepth');
  if (asked === null || asked === undefined || asked === '') return null;
  const v = typeof asked === 'number' ? asked : Number(asked);
  return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : null;
}

/** The rig with a cast shadow removing `depth` of the sun; sun, sky and exposure untouched. */
export function withShadowDepth<T extends Required<LightRigOptions>>(rig: T, depth: number): T {
  return { ...rig, shadowIntensity: depth };
}
