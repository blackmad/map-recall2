/** phone-test.html: starts the phone test, sends the browser from ride to ride and shows the figures (model.ts, ride.ts). */
import { type Outcome, STATE_KEY, heldTo30, roomVerdict, tryVerdict, withoutHeldRide, type TestState, newTest, nextRide, parseState, startAsked, planRides, rideQuery, searchVerdict, settleUnfinished, variantOf, verdict } from './model.ts';
import { deviceLabel, sendResults, sends } from './send.ts';

const $ = (id: string) => document.getElementById(id)!;
const read = () => parseState(localStorage.getItem(STATE_KEY));
const write = (s: TestState) => localStorage.setItem(STATE_KEY, JSON.stringify(s));
const nameOf = (id: string) => variantOf(id)?.name ?? id;
/** Between two rides, so the last page's memory is really gone. */
const BREAK_S = 5;
/** After a crash: Safari gives up on a tab that dies twice in a short time. */
const BREAK_AFTER_CRASH_S = 30;

const rideUrl = (id: string) => `${location.pathname.includes('/canal-drive/') ? './' : '/ride'}?${rideQuery(id)}`;

/** Whether this page, which draws nothing, is held to 30 frames a second now. A hidden page gets no frames, so this waits for it to be seen. */
function slowed(): Promise<boolean> {
  if (!navigator.maxTouchPoints) return Promise.resolve(false); // a computer's screen may have 30 of its own
  return new Promise(tell => {
    const between: number[] = []; let last = 0, seen = 0;
    const frame = (now: number) => {
      // The first ones are the page still being laid out.
      if (++seen > 8) between.push(now - last);
      last = now;
      if (between.length < 20) requestAnimationFrame(frame); else tell(heldTo30(between));
    };
    requestAnimationFrame(frame);
  });
}
/** No ride in Low Power Mode: it holds every page to 30 frames a second, so the figures say nothing (David, 2 Jan 2027). Goes on once it is off. */
async function fullSpeed(): Promise<void> {
  while (await slowed()) {
    $('status').textContent = 'No test in Low Power Mode: it holds every page to 30 frames a second. Switch it off in Settings, under Battery, and come back; the test then goes on by itself. Is it off already? Then the phone may be too hot: let it cool down.';
    $('status').classList.add('bad');
    $('status').scrollIntoView({ block: 'nearest' });
    await new Promise(r => setTimeout(r, 1000));
  }
  $('status').classList.remove('bad');
}

/** A comparison named in the address starts over from its own plan: the address of a ride no longer names it. */
function again(s: TestState): void { write(newTest(s.kind, s.plan, Date.now())); void show(read()!); }

async function start(kind: TestState['kind']): Promise<void> {
  const buttons = [...document.querySelectorAll('button')];
  for (const b of buttons) b.disabled = true;
  await fullSpeed();
  let engine = '';
  if (kind === 'compare' || kind === 'stutter') {
    $('status').textContent = 'Looking which parts this site has…';
    try { engine = (await Promise.all(['js/engine.bundle.js', 'js/three-buildings.bundle.js'].map(async u => (await fetch(u)).text()))).join('\n'); } catch { /* then only the plain ride */ }
  }
  const s = newTest(kind, planRides(kind, engine, location.search), Date.now());
  if (!s.plan.length) { $('status').textContent = 'This address names no comparison.'; return; }
  write(s);
  location.href = rideUrl(s.plan[0]);
}

function el(tag: string, cls: string, text = ''): HTMLElement { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; }

function card(o: Outcome, n: number, again: boolean, kind: TestState['kind']): HTMLElement {
  const box = el('section', 'ride');
  box.append(el('h2', '', `${n}. ${nameOf(o.variant)}${(kind === 'room' || kind === 'try') && n === 1 ? ', to warm up: not counted' : again ? ', once more' : ''}`));
  if (o.kind === 'done') {
    const f = o.figures, dl = el('dl', '');
    box.append(el('p', 'verdict', verdict(f)));
    const row = (k: string, v: string) => { const d = el('div', ''); d.append(el('dt', '', k), el('dd', '', v)); dl.append(d); };
    row('Frames a second', String(Math.round(f.fps)));
    row('Slowest 5 %', `${Math.round(f.p95Ms)} ms`);
    if (f.hitches !== undefined) row('Hitches over 0.05 s', String(f.hitches));
    if (f.stoodMs !== undefined) row('Stood still', `${(f.stoodMs / 1000).toFixed(1)} s`);
    row('Pauses over 0.1 s', String(f.pauses));
    if (f.late !== undefined) row('Late frames', String(f.late));
    row('Longest pause', `${(f.longestMs / 1000).toFixed(1)} s`);
    row('Loading', `${Math.round(f.loadS)} s`);
    if (f.dprStart != null && f.dprEnd != null) row('Sharpness', f.dprStart === f.dprEnd ? `${f.dprEnd.toFixed(1)}×` : `${f.dprStart.toFixed(1)}× to ${f.dprEnd.toFixed(1)}×`);
    box.append(dl);
    if (f.each) box.append(el('p', 'why', f.each));
    if (f.why) box.append(el('p', 'why', f.why));
  } else {
    box.append(el('p', 'verdict bad', o.kind === 'crashed' ? `The page stopped ${o.phase === 'loading' ? 'while loading' : 'during the ride'}, after ${o.s} s${o.step ? ` (${o.step})` : ''}: a crash, unless you reloaded it.`
      : o.kind === 'interrupted' ? 'Not measured: the page was left or the screen went off.' : `Did not start: ${o.why}.`));
  }
  return box;
}

const device = () => deviceLabel({ userAgent: navigator.userAgent, width: screen.width, height: screen.height, ratio: devicePixelRatio });
const version = async (): Promise<string> => { try { return (await (await fetch('deployment.json')).json() as { short?: string }).short ?? ''; } catch { return ''; /* a local page has none */ } };

/** Sends the rides not sent yet; true once all are. A ride page may have opened meanwhile, so only the count is written. */
async function send(s: TestState): Promise<boolean> {
  if (!sends(location.hostname)) return false;
  const sent = await sendResults(s, device(), await version()), now = read();
  if (now?.startedAt === s.startedAt) write({ ...now, sent });
  return sent === s.results.length;
}

async function show(s: TestState): Promise<void> {
  $('intro').hidden = true;
  // Before anything is sent: a ride that Low Power Mode held back is made again.
  if (await slowed()) write(s = withoutHeldRide(s));
  const next = nextRide(s), sending = send(s);
  $('results').replaceChildren(...s.results.map((o, i) => card(o, i + 1, s.results.findIndex(x => x.variant === o.variant) < i, s.kind)));
  if (next) {
    const crashed = s.results.at(-1)?.kind === 'crashed', go = () => { void fullSpeed().then(() => { location.href = rideUrl(next); }); };
    // By the clock: a page behind another app counts no seconds, and came back standing still ("Stuck here", 1 Jan 2027).
    const until = Date.now() + 1000 * (crashed ? BREAK_AFTER_CRASH_S : BREAK_S);
    const tick = () => {
      const left = Math.ceil((until - Date.now()) / 1000);
      $('status').textContent = `Next: ${nameOf(next).toLowerCase()} (ride ${s.results.length + 1} of ${s.plan.length}), in ${Math.max(0, left)} s`;
      if (left <= 0) go(); else setTimeout(tick, 500);
    };
    if (crashed) {
      const now = el('button', 'quiet', 'Go on now'), over = el('button', 'quiet', 'Start over');
      now.addEventListener('click', go); over.addEventListener('click', () => s.kind === 'try' ? again(s) : void start(s.kind));
      $('results').append(now, over);
    }
    tick();
    return;
  }
  const done = s.kind === 'search' ? searchVerdict(s) : s.kind === 'room' ? roomVerdict(s) : s.kind === 'try' ? tryVerdict(s) : 'Done.';
  $('status').textContent = done;
  $('again').hidden = false;
  const about = [device()], v = await version();
  if (v) about.push(`version ${v}`);
  about.push(new Date(s.startedAt).toLocaleString());
  $('about').textContent = about.join(' · ');
  if (!s.tells || !sends(location.hostname)) return;
  $('status').textContent = `${done} Sending the result…`;
  $('status').textContent = `${done} ${await sending ? 'The result is sent.' : 'The result could not be sent. It tries again when you open this page. A screenshot works too.'}`;
}

$('quick').addEventListener('click', () => void start('quick'));
$('compare').addEventListener('click', () => void start('compare'));
$('stutter').addEventListener('click', () => void start('stutter'));
$('views').addEventListener('click', () => void start('views'));
$('edges').addEventListener('click', () => void start('edges'));
$('hitches').addEventListener('click', () => void start('hitches'));
$('room').addEventListener('click', () => void start('room'));
$('houses').addEventListener('click', () => void start('houses'));
$('search').addEventListener('click', () => void start('search'));
$('again').addEventListener('click', () => { localStorage.removeItem(STATE_KEY); location.replace(location.pathname); });

const found = read(), kindAsked = startAsked(location.search);
// An address that names a test starts it, whatever was ridden before (2 Jan 2027: a computer opens it and can't tap `Start over`).
// The rides come back without that name, so it does not start twice.
if (kindAsked) void start(kindAsked);
else if (found) {
  // Opened with a ride still under way (the browser gave up reloading a page that crashed): count it and go on.
  const s = settleUnfinished(found);
  write(s);
  void show(s);
}
// Back from the ride page through the browser's own memory of this one: read the state afresh.
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
