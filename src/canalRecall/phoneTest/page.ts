/** phone-test.html: starts the phone test, sends the browser from ride to ride and shows the figures (model.ts, ride.ts). */
import { type Outcome, STATE_KEY, type TestState, VARIANTS, newTest, nextRide, parseState, planRides, rideQuery, settleUnfinished, verdict } from './model.ts';

const $ = (id: string) => document.getElementById(id)!;
const read = () => parseState(localStorage.getItem(STATE_KEY));
const write = (s: TestState) => localStorage.setItem(STATE_KEY, JSON.stringify(s));
const nameOf = (id: string) => VARIANTS.find(v => v.id === id)?.name ?? id;
/** Between two rides, so the last page's memory is really gone. */
const BREAK_S = 5;

const rideUrl = (id: string) => `${location.pathname.includes('/canal-drive/') ? './' : '/ride'}?${rideQuery(id)}`;

async function start(kind: TestState['kind']): Promise<void> {
  const buttons = [...document.querySelectorAll('button')];
  for (const b of buttons) b.disabled = true;
  let engine = '';
  if (kind === 'compare') {
    $('status').textContent = 'Looking which parts this site has…';
    try { engine = (await Promise.all(['js/engine.bundle.js', 'js/three-buildings.bundle.js'].map(async u => (await fetch(u)).text()))).join('\n'); } catch { /* then only the plain ride */ }
  }
  const s = newTest(kind, planRides(kind, engine), Date.now());
  write(s);
  location.href = rideUrl(s.plan[0]);
}

function el(tag: string, cls: string, text = ''): HTMLElement { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; }

function card(o: Outcome, n: number, again: boolean): HTMLElement {
  const box = el('section', 'ride');
  box.append(el('h2', '', `${n}. ${nameOf(o.variant)}${again ? ', once more' : ''}`));
  if (o.kind === 'done') {
    const f = o.figures, dl = el('dl', '');
    box.append(el('p', 'verdict', verdict(f)));
    const row = (k: string, v: string) => { const d = el('div', ''); d.append(el('dt', '', k), el('dd', '', v)); dl.append(d); };
    row('Frames a second', String(Math.round(f.fps)));
    row('Slowest 5 %', `${Math.round(f.p95Ms)} ms`);
    row('Pauses over 0.1 s', String(f.pauses));
    row('Longest pause', `${(f.longestMs / 1000).toFixed(1)} s`);
    row('Loading', `${Math.round(f.loadS)} s`);
    if (f.dprStart != null && f.dprEnd != null) row('Sharpness', f.dprStart === f.dprEnd ? `${f.dprEnd.toFixed(1)}×` : `${f.dprStart.toFixed(1)}× to ${f.dprEnd.toFixed(1)}×`);
    box.append(dl);
  } else {
    box.append(el('p', 'verdict bad', o.kind === 'crashed' ? `The page crashed ${o.phase === 'loading' ? 'while loading' : 'during the ride'}, after ${o.s} s${o.step ? ` (${o.step})` : ''}.`
      : o.kind === 'interrupted' ? 'Not measured: the page was left or the screen went off.' : `Did not start: ${o.why}.`));
  }
  return box;
}

async function show(s: TestState): Promise<void> {
  const next = nextRide(s);
  $('intro').hidden = true;
  $('results').replaceChildren(...s.results.map((o, i) => card(o, i + 1, s.results.findIndex(x => x.variant === o.variant) < i)));
  if (next) {
    let left = BREAK_S;
    const tick = () => { $('status').textContent = `Next: ${nameOf(next).toLowerCase()} (ride ${s.results.length + 1} of ${s.plan.length}), in ${left} s`; if (left-- <= 0) location.href = rideUrl(next); else setTimeout(tick, 1000); };
    tick();
    return;
  }
  $('status').textContent = 'Done. Please send a screenshot of this page.';
  $('again').hidden = false;
  const about = [`${screen.width} × ${screen.height} points, ${devicePixelRatio}×`];
  const os = /(?:iPhone )?OS (\d+[_.]\d+)|Android (\d+)|Mac OS X/.exec(navigator.userAgent);
  // Safari freezes the number after `OS` at an old one; its own version is the phone's.
  const safari = /Version\/(\d+\.\d+)/.exec(navigator.userAgent)?.[1];
  if (os) about.unshift(os[2] ? `Android ${os[2]}` : os[1] ? `iOS ${safari ?? os[1].replace('_', '.')}` : 'Mac or iPad');
  try { const d = await (await fetch('deployment.json')).json() as { short?: string }; if (d.short) about.push(`version ${d.short}`); } catch { /* a local page has none */ }
  about.push(new Date(s.startedAt).toLocaleString());
  $('about').textContent = about.join(' · ');
}

$('quick').addEventListener('click', () => void start('quick'));
$('compare').addEventListener('click', () => void start('compare'));
$('again').addEventListener('click', () => { localStorage.removeItem(STATE_KEY); location.reload(); });

const found = read();
if (found) {
  // Opened with a ride still under way (the browser gave up reloading a page that crashed): count it and go on.
  const s = settleUnfinished(found);
  write(s);
  void show(s);
}
// Back from the ride page through the browser's own memory of this one: read the state afresh.
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
