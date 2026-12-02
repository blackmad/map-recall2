import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CITY_GLASS_MEDIAN_WALL, CITY_GLASS_RULE, CITY_GLASS_STOPS, DARK_GLASS_STOPS, PHOTO_GLASS_LIFT, cityGlassEnabled, cityGlassGlsl, cityGlassLuma, glassStops, paneMeanLuma } from './cityGlass.ts';
import { LOOK_VARIANTS } from './palette.ts';

test('the calm lift the pane mean is taken under is the photo look\'s', () => {
  assert.equal(PHOTO_GLASS_LIFT, LOOK_VARIANTS.photo.glassLift);
});

test('the rule: the measured fit, lighter than dark brick, under a light wall, clamped', () => {
  // 1,921 fronts: glass L = 43.7 + 0.80 x wall L (0..255); bin medians 1.44 (wall L 35-70) .. 0.97 (L 170-230).
  assert.ok(Math.abs(cityGlassLuma(88 / 255) * 255 - 114.1) < 0.1);
  assert.ok(cityGlassLuma(55 / 255) / (55 / 255) > 1.4);
  // Capped at L 158: a light wall (L 200) keeps its glass under it (photo bin 0.97, the game's walls draw lighter).
  assert.ok(cityGlassLuma(200 / 255) / (200 / 255) < 0.85);
  assert.equal(cityGlassLuma(0), CITY_GLASS_RULE.min);
  assert.equal(cityGlassLuma(1), CITY_GLASS_RULE.max);
});

test('the painted stops sit at the rule for the median wall, within a luma step; the navy sat 27 under it', () => {
  const painted = paneMeanLuma(CITY_GLASS_STOPS, PHOTO_GLASS_LIFT) * 255, rule = cityGlassLuma(CITY_GLASS_MEDIAN_WALL) * 255;
  assert.ok(Math.abs(painted - rule) < 1, `painted ${painted.toFixed(1)} vs rule ${rule.toFixed(1)}`);
  assert.ok(rule - paneMeanLuma(DARK_GLASS_STOPS, PHOTO_GLASS_LIFT) * 255 > 25);
});

test('the stops are a low-chroma cool grey, lighter at the head (sky) than at the sill', () => {
  const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const [head, mid, sill] = CITY_GLASS_STOPS.map(rgb);
  for (const c of [head, mid, sill]) {
    assert.ok(c[2] - c[0] >= 13 && c[2] - c[0] <= 18, `blue over red ${c[2] - c[0]}`);
    assert.ok(Math.max(...c) - Math.min(...c) <= 18);
  }
  assert.ok(head[1] > mid[1] && mid[1] > sill[1]);
});

test('?cityGlass=0 draws the navy stops and an analytic gain of 1, byte for byte the old glass', () => {
  assert.equal(cityGlassEnabled('?cityGlass=0'), false);
  assert.equal(cityGlassEnabled('?look=photo'), true);
  assert.equal(cityGlassEnabled(''), true);
  assert.deepEqual(glassStops(false), DARK_GLASS_STOPS);
  assert.deepEqual(glassStops(true), CITY_GLASS_STOPS);
  assert.equal(cityGlassGlsl(false), 'float wsGlassGain(vec3 wall) { return 1.0; }');
  assert.match(cityGlassGlsl(true), /float wsGlassGain\(vec3 wall\)/);
});

test('the analytic gain lands the pane mean on the rule for the wall it is drawn on', () => {
  const src = cityGlassGlsl(true), nums = [...src.matchAll(/-?\d+\.\d+/g)].map(m => Number(m[0]));
  // [0.2126, 0.7152, 0.0722, base, slope, min, max, mean]
  const [, , , base, slope, min, max, mean] = nums;
  for (const wall of [0.2, 0.35, 0.5, 0.75]) {
    const gain = Math.min(max, Math.max(min, base + slope * wall)) / mean;
    assert.ok(Math.abs(gain * paneMeanLuma(CITY_GLASS_STOPS, PHOTO_GLASS_LIFT) - cityGlassLuma(wall)) < 1e-4);
  }
});
