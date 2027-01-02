import test from 'node:test';
import assert from 'node:assert/strict';
import { pausesText, restText, whyText } from './why.ts';
import { classifyHitches } from '../engine/hitchClassify.ts';
import { planTry, tryVerdict, roomVerdict, heldTo30, withoutHeldRide, startAsked, housesText, nearestBare, atRiderSpeed, type Figures, type Outcome, frameFigures, loadedCode, newTest, nextRide, parseState, planRides, rail, railAt, rideQuery, searchVerdict, settleUnfinished, trailText, TRAIL_MAX, variantOf, verdict, withOutcome } from './model.ts';
import { deviceLabel, documentId, rideFields, sendResults, sends } from './send.ts';

const figures = (over: Partial<Figures> = {}): Figures => ({ loadS: 20, rodeS: 60, fps: 58, medianMs: 16.7, p95Ms: 20, pauses: 0, longestMs: 60, dprStart: 2, dprEnd: 2, tier: 'mid', ...over });

test('a comparison rides what this site has, and the plain ride again at the end', () => {
  assert.deepEqual(planRides('quick', 'roomKit homeRooms'), ['now']);
  assert.deepEqual(planRides('compare', 'x roomKit y'), ['now', 'shops', 'now']);
  assert.deepEqual(planRides('compare', 'roomKit homeRooms city-life-v1'), ['now', 'shops', 'homes', 'birds', 'now']);
  assert.match(rideQuery('shops'), /ride=free.*phoneTest=shops.*roomKit=1/);
  for (const id of ['now', 'shops']) assert.match(rideQuery(id), /cam=fps/, 'through the rider\'s eyes');
  assert.doesNotMatch(rideQuery('short'), /cam=/, 'the view it crashed in');
  assert.doesNotMatch(rideQuery('now'), /roomKit/);
});

test('looking for a crash: the barest ride first, the ordinary one last, each id short enough to send', () => {
  const plan = planRides('search', '');
  assert.equal(plan[0], 'bare');
  assert.equal(plan.at(-1), 'short');
  for (const id of plan) { assert.ok(id.length <= 20); assert.equal(variantOf(id)?.rideS, 15); }
  for (const id of plan) assert.doesNotMatch(rideQuery(id), /texCompress/);
  assert.match(rideQuery('bare'), /phoneTest=bare.*tier=low/);
  assert.doesNotMatch(rideQuery('short'), /tier/);
});

test('looking for a crash: every ride only puts parts back, and the first crash ends it', () => {
  const flags = planRides('search', '').map(id => variantOf(id)!.flags);
  for (let i = 1; i < flags.length; i++) {
    assert.ok(Object.keys(flags[i]).length < Object.keys(flags[i - 1]).length);
    for (const [k, v] of Object.entries(flags[i])) assert.equal(flags[i - 1][k], v);
  }
  const s = withOutcome(newTest('search', planRides('search', ''), 0), { variant: 'bare', kind: 'done', figures: figures() });
  assert.equal(nextRide(s), 'add-look');
  const died = settleUnfinished({ ...s, beat: { at: 1, phase: 'loading', s: 9, trail: 'ground on' } });
  assert.equal(nextRide(died), null);
  assert.deepEqual(died.results[1], { variant: 'add-look', kind: 'crashed', phase: 'loading', s: 9, step: undefined, trail: 'ground on' });
  assert.match(searchVerdict(died), /crashed at: Wall pictures back/);
  assert.equal(searchVerdict(s), 'No ride crashed.');
});

test('the way to a crash fits in what may be sent, whatever the page held', () => {
  assert.equal(trailText('on', [['own:booted', 3120]], [{ s: 3 }, { s: 4, blocks: 12, shapes: 340, pictures: 80 }]), 'ground on | own:booted 3.1 | 3:-/-/- 4:12/340/80');
  const long = trailText('on', Array(40).fill(['a-long-name-of-a-step', 99_999]), Array.from({ length: 200 }, (_, s) => ({ s, blocks: 1234, shapes: 123456, pictures: 12345 })));
  assert.ok(long.length <= TRAIL_MAX);
  const s = withOutcome(newTest('search', ['bare'], 0), { variant: 'bare', kind: 'crashed', phase: 'loading', s: 180, step: 'a-long-name-of-a-step', trail: long });
  assert.equal(JSON.parse((rideFields(s, 0, '', '').result as { stringValue: string }).stringValue).trail, long);
});

test('a page that died without a goodbye is a crash, with where it was', () => {
  const s = { ...newTest('compare', ['now', 'shops'], 0), beat: { at: 9000, phase: 'loading' as const, step: 'own:ground', s: 9 } };
  const settled = settleUnfinished(s);
  assert.deepEqual(settled.results, [{ variant: 'now', kind: 'crashed', phase: 'loading', s: 9, step: 'own:ground' }]);
  assert.equal(nextRide(settled), 'shops');
  assert.equal(settled.beat, undefined);
});

test('a page closed by hand is no crash: the ride is made again once, then given up', () => {
  const beat = { at: 1, phase: 'riding' as const, s: 30 };
  const once = settleUnfinished({ ...newTest('quick', ['now'], 0), beat, left: true });
  assert.equal(once.results.length, 0);
  assert.equal(nextRide(once), 'now');
  assert.deepEqual(settleUnfinished({ ...once, beat, left: true }).results, [{ variant: 'now', kind: 'interrupted' }]);
});

test('nothing under way, nothing to settle; the plan runs out', () => {
  const s = newTest('quick', ['now'], 0);
  assert.equal(settleUnfinished(s), s);
  assert.equal(nextRide(withOutcome(s, { variant: 'now', kind: 'done', figures: figures() })), null);
  assert.equal(parseState('{"v":2}'), null);
  assert.equal(parseState('nonsense'), null);
  assert.deepEqual(parseState(JSON.stringify(s)), s);
});

test('frame figures count a second that drew nothing', () => {
  const f = frameFigures([...Array(99).fill(10), 1010]);
  assert.deepEqual(f, { rodeS: 2, fps: 50, medianMs: 10, p95Ms: 10, pauses: 1, hitches: 1, stoodMs: 1010, late: 1, longestMs: 1010 });
  assert.equal(frameFigures([]).fps, 0);
});

test('the sentence: smooth, held to 30 by the phone, playable, pausing, slow', () => {
  assert.equal(verdict(figures()), 'Smooth.');
  // David's second ride of 1 Jan 2027: two pauses and 26 late frames, and the page said `Smooth.`
  assert.equal(verdict(figures({ fps: 54.8, medianMs: 17, p95Ms: 27, pauses: 2, hitches: 7, late: 33, longestMs: 144 })), 'Fast, with 7 hitches you can see.');
  assert.equal(verdict(figures({ fps: 59, hitches: 1, late: 1 })), 'Fast, with 1 hitch you can see.');
  assert.equal(verdict(figures({ fps: 57, rodeS: 25, hitches: 0, late: 30 })), 'Fast, but not quite even.');
  assert.match(verdict(figures({ fps: 30, medianMs: 33.3, p95Ms: 34 })), /Low Power Mode/);
  assert.match(verdict(figures({ fps: 40, medianMs: 25, p95Ms: 40 })), /Playable/);
  assert.match(verdict(figures({ fps: 45, pauses: 20 })), /too many pauses/);
  assert.equal(verdict(figures({ fps: 15, medianMs: 60 })), 'Too slow.');
});

test('the rail is followed by distance and ends at its end', () => {
  const r = rail([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 20 }]);
  assert.deepEqual(railAt(r, 5), { x: 5, y: 0, angle: 0, done: false });
  assert.deepEqual(railAt(r, 20), { x: 10, y: 10, angle: Math.PI / 2, done: false });
  assert.deepEqual(railAt(r, 99), { x: 10, y: 20, angle: Math.PI / 2, done: true });
});

// ---- sending the results (send.ts)

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
const crashed = { variant: 'now', kind: 'crashed' as const, phase: 'riding' as const, s: 31 };
const two = () => withOutcome(withOutcome(newTest('compare', ['now', 'shops'], 1_766_690_000_000), crashed), { variant: 'shops', kind: 'interrupted' });

test('only the live site sends', () => {
  for (const h of ['rideamsterdam.nl', 'www.rideamsterdam.nl', 'rideamsterdam.pages.dev']) assert.ok(sends(h));
  for (const h of ['localhost', 'rideamsterdam.nl.example.com', 'canalrecall-blackmad.web.app']) assert.ok(!sends(h));
});

test('the device: system, version and screen, nothing else of the browser', () => {
  assert.equal(deviceLabel({ userAgent: IPHONE, width: 402, height: 874, ratio: 3 }), 'iOS 26.1 · 402 × 874 points, 3×');
  assert.equal(deviceLabel({ userAgent: 'Mozilla/5.0 (Linux; Android 16; K) Chrome/143', width: 412, height: 915, ratio: 2.625 }), 'Android 16 · 412 × 915 points, 2.63×');
});

test('each ride is sent once; a taken number is drawn again', async () => {
  const s = two(), urls: string[] = [], numbers = [0.1, 0.1, 0.2];
  const sent = await sendResults(s, 'iOS', 'abc', async url => { urls.push(url); const taken = urls.length === 2; return { ok: !taken, status: taken ? 409 : 200 }; }, () => numbers.shift()!);
  assert.equal(sent, 2);
  assert.deepEqual(urls.map(u => u.split('-').at(-1)), ['100', '100', '200']);
  assert.equal(await sendResults({ ...s, sent }, '', '', () => assert.fail('sent twice')), 2);
});

test('without a connection or with an error the ride waits for the next opening', async () => {
  assert.equal(await sendResults(two(), '', '', async () => { throw new TypeError('offline'); }), 0);
  assert.equal(await sendResults(two(), '', '', async () => ({ ok: false, status: 503 })), 0);
});

test('a test made when the page said that nothing is sent stays on the phone', async () => {
  const { tells: _, ...old } = two();
  assert.equal(await sendResults(parseState(JSON.stringify(old))!, '', '', () => assert.fail('sent')), 0);
});

test('a result names the scripts that made the ride, a crashed one too', () => {
  const scripts = ['https://rideamsterdam.nl/js/three-h3c276bcf45.bundle.js?v=3c276bcf45', 'https://rideamsterdam.nl/js/three-buildings-hb29904282e.bundle.js?v=b29904282e', 'https://rideamsterdam.nl/js/engine-h3b422dc86d.bundle.js'].map(src => ({ src }));
  const code = loadedCode(scripts), s = two();
  assert.equal(code, '3b422dc86d.b29904282e'); assert.equal(loadedCode([{ src: 'http://localhost/js/engine.bundle.js?v=1' }]), '');
  const sent = rideFields({ ...s, results: [{ ...s.results[0], code }] }, 0, 'iOS', 'bbbdf54');
  assert.deepEqual(sent.version, { stringValue: 'bbbdf54 3b422dc86d.b29904282e' }); assert.doesNotMatch(JSON.stringify(sent.result), /b29904282e/);
  const died = settleUnfinished({ v: 1, kind: 'quick', plan: ['now'], results: [], startedAt: 1, beat: { at: 1, phase: 'riding', s: 9, code } });
  assert.equal(died.results[0].code, code);
});

test('what is sent, and the id: the day and a number under 1,000', () => {
  assert.deepEqual(rideFields(two(), 0, 'iOS', 'abc'), {
    v: { integerValue: '1' }, test: { integerValue: '1766690000000' }, ride: { integerValue: '0' }, of: { integerValue: '2' }, variant: { stringValue: 'now' },
    result: { stringValue: '{"kind":"crashed","phase":"riding","s":31}' }, device: { stringValue: 'iOS' }, version: { stringValue: 'abc' },
  });
  assert.equal(documentId(86_400_000 * 20000 + 5, 0.9999), '20000-999');
});

test('the stutter test rides from above and from the saddle, with what phones leave out, then measures both views part by part, and its reason fits in a sent result', () => {
  assert.deepEqual(planRides('stutter', ''), ['above', 'saddle', 'saddle-painted', 'saddle-shadows', 'above-parts', 'saddle-parts']);
  assert.deepEqual(planRides('stutter', 'windowInset').slice(3, 5), ['saddle-shadows', 'saddle-no-inset'], 'once this site draws the windows\' depth');
  assert.match(rideQuery('above'), /view=north/);
  for (const id of ['above', 'above-parts']) assert.doesNotMatch(rideQuery(id), /cam=/);
  assert.match(rideQuery('saddle'), /cam=fps/);
  const cause = (n: number) => ({ cause: `arrival landmark-parse ${n}`.repeat(4), n, totalMs: 1234, maxMs: 567 });
  const why = whyText({ byClass: [{ class: 'arrival', n: 3, ms: 900.4, maxMs: 400 }], causes: [1, 2, 3, 4, 5, 6].map(cause), byKindAll: { upload: 0.4, 'landmark-parse': 812 } }, [{ cpu: 9, flags: 1 }, { cpu: 21, flags: 1 }, { cpu: 0, flags: 2 }]);
  assert.match(why, /^own 21\/21 \| arrival 900 \| /);
  const figuresNow = { ...figures(), loadS: 100.5, rodeS: 25.1, fps: 59.9, medianMs: 16.7, p95Ms: 133.3, pauses: 100, longestMs: 12345, dprStart: 1.5, dprEnd: 1.25, tier: 'high', why };
  assert.ok(JSON.stringify({ kind: 'done', figures: figuresNow }).length <= 600);
});

test('the view test rides four views at a rider\'s speed and ends with the first again', () => {
  assert.deepEqual(planRides('views', ''), ['view-fronts', 'view-high', 'view-low', 'view-eyes', 'view-fronts']);
  const cams = planRides('views', '').map(id => new URLSearchParams(rideQuery(id)).get('cam'));
  assert.deepEqual(cams, ['chase', 'chase', 'close', 'fps', 'chase']);
  assert.match(rideQuery('view-eyes'), /fpsFov=82/);
  assert.match(rideQuery('view-high'), /above=0/); assert.doesNotMatch(rideQuery('view-fronts'), /above=/);
  assert.deepEqual(['view-low', 'above', 'now'].map(atRiderSpeed), [true, true, false]);
});

test('slow frames without a cause: what the middle one was made of, how many follow another, how many had an upload', () => {
  // 60 a second, then three of 50 ms in a row (work 12, held 3), then one more on its own with an upload.
  const row = (t: number, slow = false, upKB = 0) => ({ t, cpu: slow ? 12 : 5, lag: slow ? 3 : 0.2, flags: 33, ph: [0, 0, 0, 0, 0, 0, 0, 0], upKB, dProg: 0 });
  const rafs = []; let t = 1000;
  for (let i = 0; i < 120; i++) { const slow = [50, 51, 52, 90].includes(i); rafs.push(row(t += slow ? 50 : 16.7, slow, i === 90 ? 900 : 0)); }
  const { hitchList, byClass } = classifyHitches({ t0: 1000, period: 16.7, rafs, marks: [] } as unknown as Parameters<typeof classifyHitches>[0]);
  assert.deepEqual(byClass.map(c => [c.class, c.n]), [['unknown', 4]]);
  assert.match(restText(hitchList, rafs), /^rest 4x 50 = work \d+, busy \d+, wait \d+, runs 2, uploads 1$/);
  assert.equal(restText([], rafs), '');
  assert.match(whyText({ byClass, causes: [{ cause: 'unknown', n: 4, totalMs: 200, maxMs: 50 }], byKindAll: {} }, rafs, 'rest 4x'), /unknown 200 \| rest 4x$/);
});

test('every pause is told in the order of the ride, before anything that may be cut off', () => {
  const at = (endT: number, ms: number, cls: string, cause: string, idle = 0) => ({ atS: endT / 1000, endT, ms, class: cls, cause, parts: { arrival: {}, submit: 5, frame: 10, unnamed: null, idle } }) as unknown as Parameters<typeof pausesText>[0][number];
  const hitches = [at(12000, 243, 'frame', 'frame beforeRender · engine-overview'), at(3400, 457, 'compile', 'compile 1 program'), at(5000, 60, 'frame', 'frame world sync'), at(20000, 421, 'gpu present', 'gpu present stamp gap 421 ms', 400)];
  const text = pausesText(hitches);
  assert.match(pausesText(hitches, 3000), /^pauses 3: 0\.4s 457 .* 17\.0s 421 waited$/);
  assert.equal(text, 'pauses 3: 3.4s 457 compile 1 program; 12.0s 243 frame engine-overview; 20.0s 421 waited');
  assert.equal(pausesText([hitches[2]]), 'pauses 0');
  assert.match(whyText({ byClass: [], causes: [], byKindAll: {} }, [], '', text), /^pauses 3: /);
});

test('the hitch test rides twice as phones get the game, and a computer can start it by its address', () => {
  assert.deepEqual(planRides('hitches', ''), ['hitches', 'hitches']);
  assert.match(rideQuery('hitches'), /cam=fps/); assert.ok(atRiderSpeed('hitches'));
  assert.deepEqual(['?start=hitches', '?start=x', ''].map(startAsked), ['hitches', null, null]);
});

test('the edges test rides both ways twice, the old way first and last', () => {
  assert.deepEqual(planRides('edges', ''), ['edges-old', 'edges-new', 'edges-new', 'edges-old']);
  assert.deepEqual(['edges-old', 'edges-new'].map(id => new URLSearchParams(rideQuery(id)).get('ownSmoothing')), ['0', '1']);
  assert.ok(atRiderSpeed('edges-new'));
});

test('the memory room test rides both ways twice, as now first and last', () => {
  assert.equal(planRides('room', '').map(id => id === 'room-with' ? 'B' : 'A').join(''), 'AABBABAAB');
  assert.deepEqual(['room-without', 'room-with'].map(id => new URLSearchParams(rideQuery(id)).get('gcRoom')), ['0', '1']);
  assert.ok(atRiderSpeed('room-with')); assert.equal(startAsked('?start=room'), 'room');
});

test('the houses test rides both ways twice, plain first and last, and says how near a bare house was', () => {
  assert.deepEqual(planRides('houses', ''), ['houses-built', 'houses-ready', 'houses-ready', 'houses-built']);
  assert.deepEqual(['houses-built', 'houses-ready'].map(id => new URLSearchParams(rideQuery(id)).get('finishedHouses')), ['0', 'all']);
  assert.ok(atRiderSpeed('houses-ready'));
  // The Westermarkt lies in 67314/43072; the square two to the east starts about 190 to 370 m away.
  const at = [52.37437, 4.88373] as const, groups = new Map(['near:67314/43072', 'extras:67314/43072', 'extras:67316/43072'].map(k => [k, 1])), tiles = new Set(['67314/43072', '67316/43072', '67317/43072']);
  const bare = (...there: string[]) => nearestBare(at, { detailTiles: tiles, sourceGroups: groups, chunks: new Map(there.map(k => [k, 1])) });
  assert.equal(bare('near:67314/43072'), 0);
  const east = bare('near:67314/43072', 'extras:67314/43072')!;
  assert.ok(east > 180 && east < 380, String(east));
  assert.equal(bare(...groups.keys()), null, 'a square without houses is not waited for');
  const stats = { used: 34, otherSign: 1, noFile: 5, failed: 0 };
  assert.equal(housesText([null, 40, 90, 150], { stats, off: null }, true), 'bare houses within 50 m 1, 100 m 2, 200 m 3 of 4 looks; 34 from files, 6 built');
  assert.match(housesText([null], { stats, off: 'made by other building code' }, true), /no files: made by other building code$/);
  assert.ok(!housesText([null], { stats, off: 'index not read' }).includes('files'));
});

test('Low Power Mode is told from a still page: an even 30 frames a second, not a few slow ones', () => {
  const even = (ms: number, n = 20) => Array.from({ length: n }, (_, i) => ms + (i % 3 - 1));
  assert.ok(heldTo30(even(33.3)));
  assert.ok(heldTo30([...even(33.3, 17), 90, 16, 120]), 'busy for a moment');
  assert.ok(!heldTo30(even(16.7)) && !heldTo30(even(8.3)));
  assert.ok(!heldTo30([...even(16.7, 8), ...even(33.3, 12)]), 'a page at full speed that misses frames');
  assert.ok(!heldTo30(even(100)) && !heldTo30(even(33.3, 5)));
});

test('a ride in Low Power Mode is made again; a sent, a fast or a crashed one stays', () => {
  const ride = (medianMs: number): Outcome => ({ variant: 'hitches', kind: 'done', figures: figures({ medianMs }) }), s = withOutcome(newTest('hitches', ['hitches', 'hitches'], 1), ride(33.3));
  assert.equal(nextRide(withoutHeldRide(s)), 'hitches');
  assert.equal(withoutHeldRide(s).results.length, 0);
  assert.equal(withoutHeldRide({ ...s, sent: 1 }).results.length, 1);
  assert.equal(withoutHeldRide(withOutcome(s, ride(17))).results.length, 2);
  assert.equal(withoutHeldRide(withOutcome(s, { variant: 'hitches', kind: 'crashed', phase: 'riding', s: 3 })).results.length, 2);
});

test('the memory room gets a yes only for a quarter less standing still and three of four pairs', () => {
  const after = (stood: (number | null)[]) => planRides('room', '').reduce((s, variant, i) => withOutcome(s, stood[i] === null ? { variant, kind: 'interrupted' } : { variant, kind: 'done', figures: figures({ stoodMs: stood[i]! }) }), newTest('room', planRides('room', ''), 1));
  assert.match(roomVerdict(after([9000, 1000, 500, 500, 1000, 500, 1000, 1000, 500])), /^Yes.* 2\.0 s with it and 4\.0 s without, less in 4 of 4/, 'the warm-up does not count');
  assert.match(roomVerdict(after([0, 1000, 900, 900, 1000, 900, 1000, 1000, 900])), /^No,/, 'a tenth less');
  assert.match(roomVerdict(after([0, 1000, 1100, 1100, 1000, 500, 4000, 1000, 900])), /^No,.*2 of 4/, 'one bad ride makes no yes');
  assert.match(roomVerdict(after([0, 1000, null, 500, 1000, 1000, 500, 1000, 500])), /^No answer: only 3/);
  assert.equal(frameFigures([16, 60, 17, 150]).stoodMs, 210);
});

test('a comparison named in the address', () => {
  const plan = planTry('?start=try&sides=|trees=0;gcRoom=768,32');
  assert.equal(plan.map(id => id === 'try:' ? 0 : 1).join(''), '001101001');
  assert.deepEqual(Object.fromEntries(new URLSearchParams(rideQuery(plan[2]))), { ride: 'free', travel: 'car', phoneTest: 'try:trees=0;gcRoom=768,32', cam: 'fps', trees: '0', gcRoom: '768,32' });
  assert.equal(planTry('?sides=|a=1|b=2').map(id => id.slice(4)).join('/'), '//a=1/b=2/b=2/a=1/');
  assert.deepEqual(planTry('?sides=|a=1&order=010'), ['try:', 'try:a=1', 'try:']);
  for (const bad of ['', '?sides=a=1', '?sides=|a', '?sides=|a=1&order=02', '?sides=|a=<b>']) assert.deepEqual(planTry(bad), [], bad);
  assert.equal(startAsked('?start=try'), 'try'); assert.ok(atRiderSpeed(plan[2]));
  const s = planTry('?sides=|a=1').slice(0, 3).reduce((t, variant, i) => withOutcome(t, { variant, kind: 'done', figures: figures({ stoodMs: 1000 * (i + 1) }) }), newTest('try', planTry('?sides=|a=1'), 1));
  assert.match(tryVerdict(s), /now: stood still 2\.0 s a ride, 58 .*1 rides.*With a=1: stood still 3\.0 s/);
});
