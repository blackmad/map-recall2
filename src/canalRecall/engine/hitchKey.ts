// The flight recorder's page side (smoothness P-A; spec docs/handoffs/fable-cp1-hitch-recorder-answer-20261129.md §2),
// installed once from the engine bundle's entry. All of it is off the frame path:
//   - the 1 Hz FinalizationRegistry GC canary, the LoAF observer and the 4 Hz heap sample, into the recorder's rings;
//   - machine pressure (dump v3): Chrome's Compute Pressure observer ('cpu', state changes; absent outside Chromium, and
//     it may reject), and a 4 Hz main-thread steal probe: a MessageChannel round trip minus the ms our own frame
//     callbacks ran meanwhile, closed into one median/max row a second. Skipped while the page is hidden;
//   - the hitch key (`H` while riding): snapshot the last 10 s, wait 500 ms for LoAF entries, a small toast, then one
//     feedback note through CanalFeedback.saveMany (category bug, `context.hitch` = the "hr1:" dump, at most 256 kB).
//     Signed out, the dump waits and is filed at ride end or on the next press after sign-in. On localhost it is also
//     POSTed to the dev server (`/api/hitch-dump`), which adds the machine's load and GPU share;
//   - the ride tally: every 20 s the new rows are classified and added to a running whole-ride count, which the
//     analytics `perf` event reads at ride end (globalThis.__canalHitchTally);
//   - `globalThis.__canalHitch` for harnesses: evidence(seconds), summary(seconds), dump(seconds).
// `?hitchRecorder=0` turns all of it off.

import { classifyHitches, evidenceOf, type HitchEvidence, type HitchSummary } from './hitchClassify';
import { DUMP_MAX_CHARS, INVOKERS, encodeSnapshot, hitchRecorder, snapshotDecoded, type HitchRecorder, type HitchSnapshot } from './hitchRecorder';

const RIDING = 4;
const KEY_SECONDS = 10;
const LOAF_WAIT_MS = 500;
const TALLY_EVERY_MS = 20_000;
/** The steal probe's period (4 Hz: one tiny task each, nothing on the frame path). */
const STEAL_PROBE_MS = 250;

type W = Window & typeof globalThis & {
  canalRecallGame?: { state?: number; cityId?: string; travelMode?: string; vectorMap?: { host?: { getPixelRatio?(): number; maxFps?: number | null }; detailNotch?: number } };
  CanalFeedback?: { saveMany(notes: unknown[]): Promise<{ saved: string[]; failed: { error: string }[] }>; userLabel(): Promise<string> };
  CanalRecallBuild?: { sha?: string } | null;
  __canalHitch?: unknown;
  __canalHitchTally?: HitchTally;
  __canalHitchInstalled?: boolean;
};

/** The whole ride's counts, built 20 s at a time (the rings hold ~68 s). */
export interface HitchTally {
  minutes: number; drawn: number; h25: number; h34: number; h50: number; h100: number; longestMs: number;
  cadenceBreaks: number; judged: number; msByClass: Record<string, number>;
}
export const emptyTally = (): HitchTally => ({ minutes: 0, drawn: 0, h25: 0, h34: 0, h50: 0, h100: 0, longestMs: 0, cadenceBreaks: 0, judged: 0, msByClass: {} });

/** Add a classified stretch to the tally. */
export function addToTally(t: HitchTally, s: HitchSummary): HitchTally {
  t.minutes += s.minutes; t.drawn += s.drawn; t.judged += s.judged;
  t.h25 += s.counts.h25; t.h34 += s.counts.h34; t.h50 += s.counts.h50; t.h100 += s.counts.h100;
  t.longestMs = Math.max(t.longestMs, s.longestMs); t.cadenceBreaks += s.cadenceBreaks;
  for (const c of s.byClass) t.msByClass[c.class] = Math.round(((t.msByClass[c.class] ?? 0) + c.ms) * 10) / 10;
  return t;
}

/** One generated line for the feedback note (so `feedback:queue` stays readable). */
export function hitchNoteText(s: HitchSummary, ctx: { notch?: number | null; dpr?: number | null; seconds: number }): string {
  const top = s.byClass[0];
  const worst = [...s.hitchList].sort((a, b) => b.ms - a.ms)[0];
  return `Hitch key: last ${ctx.seconds} s had ${s.counts.h34} frame${s.counts.h34 === 1 ? '' : 's'} ≥ 34 ms (${s.counts.h25} ≥ 25), longest ${Math.round(s.longestMs)} ms`
    + (worst ? ` (${worst.cause})` : '') + (top ? `; most ms: ${top.class} ${Math.round(top.ms)} ms` : '')
    + `; ${s.cadenceBreaks} cadence breaks; notch ${ctx.notch ?? '?'}, dpr ${ctx.dpr ?? '?'}.`;
}

function labelOfScript(x: PerformanceScriptTiming): string {
  const file = String(x.sourceURL || '').split('/').pop()!.replace(/\?.*/, '');
  return `${x.sourceFunctionName || '(anon)'} ${file}`.slice(0, 120);
}
interface PerformanceScriptTiming { duration: number; invoker?: string; invokerType?: string; sourceURL?: string; sourceFunctionName?: string }

function toast(w: W, text: string): void {
  try {
    const d = w.document;
    const el = d.createElement('div');
    el.setAttribute('role', 'status');
    el.textContent = text;
    el.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:2000;padding:6px 12px;border-radius:7px;background:#303b43;color:#f7f4ec;font:13px system-ui;pointer-events:none;opacity:.92';
    d.body.append(el);
    w.setTimeout(() => el.remove(), 2600);
  } catch { /* no DOM */ }
}

const isLocal = (w: W) => ['localhost', '127.0.0.1', '[::1]'].includes(w.location?.hostname ?? '');
const typing = (target: EventTarget | null) => {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName ?? ''));
};

type PressureRecordLike = { source?: string; state?: string; time?: number };
type PressureObserverCtor = new (cb: (records: PressureRecordLike[]) => void) => { observe(source: string, o?: { sampleInterval?: number }): Promise<void> | void };

/**
 * Machine pressure into the recorder: Compute Pressure state changes (Chromium; allowed by default for a same-origin
 * top-level document, never a prompt) and the main-thread steal probe. Both are off the frame path.
 */
export function installMachinePressure(w: W, rec: HitchRecorder): void {
  const PO = (w as unknown as { PressureObserver?: PressureObserverCtor }).PressureObserver;
  if (typeof PO !== 'function') rec.pressureStatus = 'absent';
  else {
    try {
      const obs = new PO(records => {
        for (const r of records) {
          if (r.source && r.source !== 'cpu') continue;
          const now = performance.now();
          // The record's time is a DOMHighResTimeStamp on the page's clock; distrust anything far from now.
          const t = typeof r.time === 'number' && Math.abs(r.time - now) < 10_000 ? r.time : now;
          rec.pressure(t, String(r.state ?? 'unknown'));
        }
      });
      rec.pressureStatus = 'starting';
      Promise.resolve(obs.observe('cpu', { sampleInterval: 1000 })).then(
        () => { rec.pressureStatus = 'observing'; },
        (e: unknown) => { rec.pressureStatus = `rejected: ${(e as { name?: string })?.name ?? String(e)}`.slice(0, 80); },
      );
    } catch (e) { rec.pressureStatus = `threw: ${(e as { name?: string })?.name ?? String(e)}`.slice(0, 80); }
  }
  // Steal: how long a posted message waits for the main thread, less what our own frames used of that wait.
  if (typeof MessageChannel !== 'function') return;
  const ch = new MessageChannel();
  let postAt = 0, ownAt = 0, waiting = false;
  ch.port1.onmessage = () => {
    if (!waiting) return;
    waiting = false;
    const d = performance.now() - postAt - (rec.ownFrameMs() - ownAt);
    rec.steal(d);
  };
  w.setInterval(() => {
    if (w.document?.hidden) { waiting = false; return; }
    // A probe still unanswered after a whole period is itself the reading; post the next one after it lands.
    if (waiting) return;
    postAt = performance.now(); ownAt = rec.ownFrameMs(); waiting = true;
    ch.port2.postMessage(0);
  }, STEAL_PROBE_MS);
}

/** Install the page side once. Returns false when the recorder is off. */
export function installHitchRecorder(win?: W): boolean {
  const w = (win ?? (globalThis as unknown as W));
  const rec = hitchRecorder();
  if (!rec || w.__canalHitchInstalled || typeof w.addEventListener !== 'function') return false;
  w.__canalHitchInstalled = true;

  // GC canary: one throwaway object a second; its finaliser runs after the GC that collected it.
  const FR = (w as unknown as { FinalizationRegistry?: typeof FinalizationRegistry }).FinalizationRegistry;
  if (FR) {
    const registry = new FR<number>(() => rec.mark('gc-canary', performance.now(), 0));
    w.setInterval(() => registry.register({}, 0), 1000);
  }
  // Heap at 4 Hz (bucketed and cached in ordinary Chrome; precise under --enable-precise-memory-info).
  const mem = (w.performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
  if (mem) w.setInterval(() => rec.heap(performance.now(), mem.usedJSHeapSize / 1048576), 250);
  // LoAF: start, duration, blocking, render/style starts, top three scripts.
  try {
    new PerformanceObserver(list => {
      for (const e of list.getEntries() as unknown as { startTime: number; duration: number; blockingDuration?: number; renderStart?: number; styleAndLayoutStart?: number; scripts?: PerformanceScriptTiming[] }[]) {
        const scripts = [...(e.scripts ?? [])].sort((a, b) => b.duration - a.duration).slice(0, 3).map(x => ({
          ms: x.duration, label: labelOfScript(x),
          inv: x.invoker === 'FrameRequestCallback' ? INVOKERS.indexOf('frame-callback') : Math.max(0, INVOKERS.indexOf((x.invokerType ?? 'other') as typeof INVOKERS[number])),
        }));
        rec.loaf(e.startTime, e.duration, e.blockingDuration ?? 0, e.renderStart ?? 0, e.styleAndLayoutStart ?? 0, scripts);
        rec.mark('loaf', e.startTime, 0);
      }
    }).observe({ type: 'long-animation-frame', buffered: false } as PerformanceObserverInit);
  } catch { /* no LoAF (Safari, Firefox) */ }
  installMachinePressure(w, rec);

  const header = (): Record<string, unknown> => {
    const g = w.canalRecallGame;
    return {
      build: w.CanalRecallBuild?.sha ?? null, page: `${w.location?.pathname ?? ''}${w.location?.search ?? ''}`.slice(0, 300),
      dpr: w.devicePixelRatio ?? null, pixelRatio: g?.vectorMap?.host?.getPixelRatio?.() ?? null, cap: g?.vectorMap?.host?.maxFps ?? null,
      notch: g?.vectorMap?.detailNotch ?? null, city: g?.cityId ?? null, travelMode: g?.travelMode ?? null,
      viewport: [w.innerWidth, w.innerHeight], userAgent: w.navigator?.userAgent?.slice(0, 200) ?? null,
      // The page load's wall time and the dump's (decode-hitch-dump.ts --union tells page loads apart by them).
      loadWall: typeof performance !== 'undefined' && Number.isFinite(performance.timeOrigin) ? Math.round(performance.timeOrigin) : null, wall: Date.now(),
    };
  };
  const summaryOf = (s: HitchSnapshot) => classifyHitches(evidenceOf(snapshotDecoded(s)));

  // ---- the hitch key ----
  const queued: { text: string; dump: string; summary: unknown }[] = [];
  const file = async () => {
    const fb = w.CanalFeedback;
    if (!fb || !queued.length) return;
    let signedIn = false;
    try { signedIn = !!(await fb.userLabel()); } catch { signedIn = false; }
    if (!signedIn) return;
    const batch = queued.splice(0, queued.length);
    const notes = batch.map((q, i) => ({ targetId: `hitch-${Date.now()}-${i}`, label: 'Hitch key', text: q.text, category: 'bug', context: { hitch: q.dump, hitchSummary: q.summary } }));
    try {
      const r = await fb.saveMany(notes);
      if (r.failed.length) { queued.push(...batch.slice(-r.failed.length)); toast(w, `Hitch note not saved: ${r.failed[0].error}`); }
      else toast(w, `Hitch filed (${r.saved.length} note${r.saved.length === 1 ? '' : 's'})`);
    } catch (e) { queued.push(...batch); toast(w, `Hitch note not saved: ${(e as Error).message}`); }
  };
  const press = async () => {
    const t = performance.now();
    rec.hitchKey(t);
    let snap = rec.snapshot(KEY_SECONDS, { ...header(), keyAt: t });
    toast(w, 'Hitch noted: saving the last 10 s');
    await new Promise(r => w.setTimeout(r, LOAF_WAIT_MS));
    rec.refreshLoaf(snap);
    let dump = await encodeSnapshot(snap);
    // Over the cap: the last 5 s, then 2 s.
    for (const s of [5, 2]) {
      if (dump.length <= DUMP_MAX_CHARS) break;
      snap = rec.snapshot(s + LOAF_WAIT_MS / 1000, { ...header(), keyAt: t, trimmedTo: s });
      dump = await encodeSnapshot(snap);
    }
    if (dump.length > DUMP_MAX_CHARS) { toast(w, 'Hitch dump too large; not filed'); return; }
    const s = summaryOf(snap);
    const h = header();
    const text = hitchNoteText(s, { notch: h.notch as number | null, dpr: h.pixelRatio as number | null, seconds: KEY_SECONDS });
    const summary = { perMin: s.perMin, counts: s.counts, longestMs: s.longestMs, cadenceBreaks: s.cadenceBreaks, byClass: s.byClass.slice(0, 5), chars: dump.length };
    if (isLocal(w)) {
      w.fetch('/api/hitch-dump', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ dump, text, summary, header: h }) })
        .catch(() => { /* not the dev server */ });
    }
    queued.push({ text, dump, summary });
    let signedIn = false;
    try { signedIn = !!(await w.CanalFeedback?.userLabel()); } catch { signedIn = false; }
    if (signedIn) await file();
    else toast(w, `Hitch saved locally (${queued.length} waiting); sign in to feedback to file ${queued.length === 1 ? 'it' : 'them'}`);
  };
  w.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.code !== 'KeyH' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
    if (w.canalRecallGame?.state !== RIDING) return;
    void press();
  });

  // ---- the ride tally, and filing the queue at ride end ----
  let lastT = -Infinity, wasRiding = false, lastTally = 0;
  const tallyNow = () => {
    lastTally = performance.now();
    const seconds = Math.min(60, (lastTally - lastT) / 1000 + 1);
    const ev = evidenceOf(rec.evidence(seconds));
    // From the last row already counted (it anchors the next interval, and has no interval of its own here).
    let k = ev.rafs.findIndex(r => r.t >= lastT);
    if (k < 0) return;
    if (k > 0 && ev.rafs[k].t > lastT) k--;
    const part: HitchEvidence = { ...ev, rafs: ev.rafs.slice(k) };
    if (part.rafs.length < 2) return;
    addToTally(w.__canalHitchTally ??= emptyTally(), classifyHitches(part));
    lastT = part.rafs[part.rafs.length - 1].t;
  };
  const idle = (fn: () => void) => { const ric = (w as unknown as { requestIdleCallback?: (cb: () => void, o: { timeout: number }) => void }).requestIdleCallback; if (ric) ric(fn, { timeout: 2000 }); else w.setTimeout(fn, 0); };
  // A cheap 1 s state poll; the classification (a few ms over ~2,400 rows) runs every 20 s in idle time.
  w.setInterval(() => {
    // The governor's learned display period (detailGovernor.ts Cadence), for the dump header and the classifier.
    const P = (w.canalRecallGame?.vectorMap as { _detailGovernor?: { cadence?: { periodMs?: number | null } } } | undefined)?._detailGovernor?.cadence?.periodMs;
    if (P && P > 2 && P < 100) rec.period = P;
    rec.stealSecond(performance.now());
    const riding = w.canalRecallGame?.state === RIDING;
    if (riding && !wasRiding) { w.__canalHitchTally = emptyTally(); lastT = performance.now(); lastTally = lastT; }
    if (riding && performance.now() - lastTally >= TALLY_EVERY_MS) { lastTally = performance.now(); idle(() => { try { tallyNow(); } catch (e) { console.warn('hitch tally failed', e); } }); }
    if (!riding && wasRiding && queued.length) void file();
    wasRiding = riding;
  }, 1000);
  // The analytics perf event flushes the tally at ride end (rideTracker reads it synchronously).
  (w as unknown as { __canalHitchTallyFlush?: () => HitchTally | null }).__canalHitchTallyFlush = () => { try { tallyNow(); } catch { /* keep what we have */ } return w.__canalHitchTally ?? null; };

  // ---- harness access ----
  w.__canalHitch = {
    recorder: rec as HitchRecorder,
    evidence: (seconds: number) => evidenceOf(rec.evidence(seconds)),
    summary: (seconds: number) => classifyHitches(evidenceOf(rec.evidence(seconds))),
    dump: (seconds: number) => rec.dumpLast(seconds, header()),
    queued: () => queued.length,
  };
  return true;
}
