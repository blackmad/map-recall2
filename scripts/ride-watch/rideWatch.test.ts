// node --import tsx --test scripts/ride-watch/rideWatch.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  classify, holdCoverage, holdLogLine, isAutomatedChrome, parseBundle, parseChromeRead, parseHoldLog, parseIdleS, parsePid, step,
  CHROME_BUNDLE, CLASSIFY_TEST_SCRIPT, DEFAULT_OPTIONS, FRONT_TAB_SCRIPT, IDLE_STATE, type HoldState, type Observation, type Probe,
} from './rideWatch.ts';

const real = 'Google Chrome --no-startup-window';
const probe = (o: Partial<Probe>): Probe => ({ frontBundle: CHROME_BUNDLE, frontCmd: real, idleS: 2, chrome: { ok: true, tab: 'ride-deployed' }, ...o });

test('riding only when real Chrome is in front on the ride tab and he is not idle', () => {
  assert.deepEqual(classify(probe({})), { riding: true, reason: 'ride-deployed' });
  assert.deepEqual(classify(probe({ chrome: { ok: true, tab: 'ride-local' } })), { riding: true, reason: 'ride-local' });
  assert.equal(classify(probe({ chrome: { ok: true, tab: 'ride-local' } }), { ...DEFAULT_OPTIONS, local: false }).riding, false);
  assert.deepEqual(classify(probe({ frontBundle: 'com.apple.Terminal' })), { riding: false, reason: 'chrome-not-front' });
  assert.equal(classify(probe({ frontCmd: 'Google Chrome --headless --remote-debugging-pipe' })).reason, 'automation-chrome');
  assert.equal(classify(probe({ frontCmd: 'Google Chrome --enable-automation' })).reason, 'automation-chrome');
  assert.equal(classify(probe({ idleS: 900 })).reason, 'idle');
  assert.equal(classify(probe({ chrome: { ok: true, tab: 'other' } })).reason, 'not-ride-tab');
  assert.equal(classify(probe({ chrome: { ok: true, tab: 'minimized' } })).riding, false);
  assert.equal(classify(probe({ chrome: { ok: true, tab: 'nowindow' } })).reason, 'no-window');
});

test('osascript denied, timed out or garbled is unknown, never riding', () => {
  assert.deepEqual(parseChromeRead('', 'execution error: Not authorized to send Apple events to Google Chrome. (-1743)', 1), { ok: false, error: 'denied' });
  assert.deepEqual(parseChromeRead('', '', null), { ok: false, error: 'timeout' });
  assert.deepEqual(parseChromeRead('https://example.com/\n', '', 0), { ok: false, error: 'failed' });   // a URL is never a token
  assert.deepEqual(parseChromeRead('ride-deployed\n', '', 0), { ok: true, tab: 'ride-deployed' });
  for (const error of ['denied', 'timeout', 'failed'] as const) {
    const o = classify(probe({ chrome: { ok: false, error } }));
    assert.equal(o.riding, null);
    assert.equal(o.reason, `osascript-${error}`);
  }
  assert.equal(classify(probe({ chrome: undefined })).riding, null);
});

test('automation detection', () => {
  assert.equal(isAutomatedChrome('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome --no-startup-window'), false);
  assert.equal(isAutomatedChrome('Google Chrome --user-data-dir=/var/folders/x/T/playwright_chromiumdev_profile-2TSJin'), true);
});

test('hold starts at once, survives a short look away, ends after the grace', () => {
  const ride: Observation = { riding: true, reason: 'ride-deployed' };
  const away: Observation = { riding: false, reason: 'chrome-not-front' };
  const unknown: Observation = { riding: null, reason: 'osascript-denied' };
  let s: HoldState = { ...IDLE_STATE };
  const seq: [Observation, number][] = [[away, 0], [ride, 4_000], [ride, 8_000], [away, 12_000], [unknown, 40_000], [ride, 60_000], [away, 64_000], [away, 119_000], [away, 124_000]];
  const actions = seq.map(([o, t]) => { const r = step(s, o, t); s = r.state; return r.action; });
  assert.deepEqual(actions, ['none', 'start', 'refresh', 'refresh', 'refresh', 'refresh', 'refresh', 'refresh', 'end']);
  assert.equal(s.holding, false);
  // Unknown alone never starts a hold.
  assert.equal(step({ ...IDLE_STATE }, unknown, 0).action, 'none');
});

test('hold log lines carry only the event, ISO times and an enum reason', () => {
  const at = '2026-11-30T20:01:02.000Z';
  assert.equal(holdLogLine({ event: 'start', at, reason: 'ride-deployed' }), '{"event":"start","at":"2026-11-30T20:01:02.000Z","reason":"ride-deployed"}\n');
  assert.throws(() => holdLogLine({ event: 'start', at, reason: 'https://rideamsterdam.nl/ride?x' as any }));
  assert.throws(() => holdLogLine({ event: 'start', at: 'https://example.com', reason: 'ride-local' }));
  assert.throws(() => holdLogLine({ event: 'end', at, start: 'yesterday', reason: 'idle' }));
  assert.throws(() => holdLogLine({ event: 'url' as any, at, reason: 'idle' }));
  // Extra fields are dropped, not written.
  assert.equal(holdLogLine({ event: 'end', at, start: at, reason: 'idle', url: 'https://x' } as any).includes('https'), false);
});

test('hold log intervals and window coverage', () => {
  const t = (s: number) => new Date(Date.UTC(2026, 10, 30, 20, 0, s)).toISOString();
  const text = [
    holdLogLine({ event: 'start', at: t(0), reason: 'ride-deployed' }),
    holdLogLine({ event: 'end', at: t(30), start: t(0), reason: 'chrome-not-front' }),
    'not json\n',
    holdLogLine({ event: 'start', at: t(40), reason: 'ride-local' }),          // killed -9: no end
    holdLogLine({ event: 'start', at: t(50), reason: 'ride-deployed' }),       // still open
  ].join('');
  const now = Date.parse(t(59));
  const iv = parseHoldLog(text, now);
  assert.deepEqual(iv.map(i => [i.from, i.to, i.open]), [[Date.parse(t(0)), Date.parse(t(30)), false], [Date.parse(t(40)), Date.parse(t(50)), false], [Date.parse(t(50)), now, true]]);
  const ms = (s: number) => Date.parse(t(s));
  assert.equal(holdCoverage(iv, ms(5), ms(15)).verdict, 'covered');
  const p = holdCoverage(iv, ms(25), ms(35));
  assert.equal(p.verdict, 'partly'); assert.equal(p.coveredMs, 5000);
  assert.equal(holdCoverage(iv, ms(31), ms(39)).verdict, 'not covered');
  assert.equal(holdCoverage(iv, ms(42), ms(58)).verdict, 'covered');       // spans two back-to-back intervals
});

test('ioreg / lsappinfo parsing', () => {
  assert.equal(parseIdleS('    | |     "HIDIdleTime" = 1274931500\n'), 1.2749315);
  assert.equal(parseIdleS(''), null);
  assert.equal(parseBundle('"CFBundleIdentifier"="com.google.Chrome"\n"pid"=77045'), CHROME_BUNDLE);
  assert.equal(parsePid('"CFBundleIdentifier"="com.google.Chrome"\n"pid"=77045'), 77045);
});

test('the AppleScript asks for the front window\'s active tab only, and never activates Chrome', () => {
  assert.match(FRONT_TAB_SCRIPT, /URL of active tab of w/);
  assert.doesNotMatch(FRONT_TAB_SCRIPT, /\btabs\b|every window|every tab|activate|reopen|launch|title|execute|set URL/);
  assert.match(FRONT_TAB_SCRIPT, /if not \(application id "com\.google\.Chrome" is running\) then return "notrunning"\n  set allowLocal[\s\S]*tell application id/);
});

// The URL match runs inside AppleScript; check it with osascript on given URLs (no Chrome involved). macOS only.
test('AppleScript URL classifier', { skip: process.platform !== 'darwin' }, () => {
  const cases: [string, '1' | '0', string][] = [
    ['https://rideamsterdam.nl/ride', '1', 'ride-deployed'],
    ['https://rideamsterdam.nl/ride?travel=bike#x', '1', 'ride-deployed'],
    ['https://www.rideamsterdam.nl/ride.html', '1', 'ride-deployed'],
    ['https://rideamsterdam.nl/', '1', 'other'],
    ['https://rideamsterdam.nl/rides', '1', 'other'],
    ['https://rideamsterdam.nl.evil.com/ride', '1', 'other'],
    ['http://localhost:4492/canal-drive/?engine=own', '1', 'ride-local'],
    ['http://127.0.0.1:4490/canal-drive/index.html', '1', 'ride-local'],
    ['http://127.0.0.1:4490/canal-drive/explore.html', '1', 'other'],
    ['http://localhost:5173/ride', '1', 'ride-local'],
    ['http://localhost:5173/ride', '0', 'other'],
    ['http://localhost:', '1', 'other'],
    ['http://localhost:5173', '1', 'other'],
    ['https://example.com/ride', '1', 'other'],
  ];
  for (const [url, local, want] of cases) {
    const r = spawnSync('osascript', ['-e', CLASSIFY_TEST_SCRIPT, url, local], { encoding: 'utf8', timeout: 10_000 });
    assert.equal(r.stdout.trim(), want, `${url} (local ${local}): ${r.stderr}`);
  }
});
