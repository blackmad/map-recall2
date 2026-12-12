export {};
import { worldSnapshot } from '../engine/feedbackWorldSnapshot';
import { buildBatch, buildEnvironment, buildNote, type BatchNote, type Category, type Context, type Subject } from './note';
/** Shared static-page feedback. Firebase loads only when a user opens the form. */
declare const __FEEDBACK_BUILD__: { builtAt: string; sha: string; workspaceDirty: boolean };
type Target = { id: string; label: string; canvas?: HTMLCanvasElement; image?: HTMLImageElement; context?: () => Context; map?: any };
/** open() accepts either a card target or a pre-filled report/request. */
type OpenOptions = { category?: Category; subject?: Subject; id?: string; label?: string; canvas?: HTMLCanvasElement; image?: HTMLImageElement; context?: () => Context; map?: any };
declare global {
  interface Window {
    CanalFeedback: { attach: (container: HTMLElement, target: Target) => void; open: (options?: OpenOptions) => void; saveMany: (notes: BatchNote[]) => Promise<{ saved: string[]; failed: { targetId: string; error: string }[] }>; signIn: () => Promise<string>; userLabel: () => Promise<string> };
  }
}
const w = window as any;
let cloudPromise: Promise<typeof import('./cloud')> | undefined;
function cloud() { return cloudPromise ??= import('./cloud').catch(e => { cloudPromise = undefined; throw e; }); }
const style = document.createElement('style');
style.textContent = `
.cf-launch{position:fixed;right:12px;bottom:calc(56px + env(safe-area-inset-bottom));z-index:90}
.cf-button{font:13px system-ui;padding:8px 12px;border:1px solid #8b887f;border-radius:7px;background:#f7f4ec;color:#303b43;cursor:pointer;min-height:44px}
.cf-note{margin:6px 14px 12px;align-self:flex-start}
.cf-dialog{margin:auto;box-sizing:border-box;width:min(520px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;padding:20px;border:1px solid #8b887f;border-radius:12px;background:#f7f4ec;color:#303b43;font:14px/1.5 system-ui;z-index:1000}
.cf-dialog::backdrop{background:#0008}.cf-dialog h2{margin:0 0 8px;font-size:18px;padding:0}.cf-dialog textarea{box-sizing:border-box;width:100%;min-height:100px;font:inherit;padding:8px;margin:8px 0}.cf-actions{display:flex;gap:8px;flex-wrap:wrap}.cf-preview{max-width:100%;max-height:220px;display:block;cursor:crosshair}.cf-dialog small{display:block}.cf-history{max-height:180px;overflow:auto}.cf-history p{border-top:1px solid #d4cfc3;padding-top:6px}.cf-dialog [role=status]{white-space:pre-wrap}.cf-dialog select{box-sizing:border-box;width:100%;font:inherit;padding:7px 8px;margin:4px 0 8px;border:1px solid #8b887f;border-radius:7px;background:#fff;color:#303b43}
.cf-toast{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:calc(100vw - 32px);padding:10px 14px;border-radius:8px;background:#303b43;color:#f7f4ec;font:14px/1.4 system-ui;z-index:1001}`;
document.head.append(style);
const dialog = document.createElement('dialog');
dialog.className = 'cf-dialog';
dialog.setAttribute('aria-label', 'Leave feedback');
dialog.innerHTML = `<h2>Leave feedback</h2><small class="cf-target"></small><img class="cf-preview" alt="Captured view for this feedback" hidden><small class="cf-anchor"></small><label for="cf-category">Category</label><select id="cf-category"><option value="bug">Bug</option><option value="building">Building</option><option value="data">Data</option><option value="request">Request</option><option value="other">Other</option></select><label for="cf-text">What should change?</label><textarea id="cf-text" maxlength="12000" placeholder="Describe what you see and what you expected…"></textarea><div class="cf-actions"><button type="button" class="cf-button cf-save">Save feedback</button><button type="button" class="cf-button cf-login">Sign in with Google</button><button type="button" class="cf-button cf-history-button">My feedback</button><button type="button" class="cf-button cf-close">Close</button></div><p role="status" aria-live="polite"></p><div class="cf-history"></div>`;
document.body.append(dialog);
const text = dialog.querySelector('textarea')!;
const status = dialog.querySelector('[role=status]')!;
const preview = dialog.querySelector('img')!;
const saveButton = dialog.querySelector('.cf-save') as HTMLButtonElement;
saveButton.setAttribute('aria-keyshortcuts', 'Meta+Enter Control+Enter');
saveButton.title = 'Save feedback (⌘/Ctrl+Enter)';
let current: Target;
let payload: Context;
let category: Category = 'bug';
let subject: Subject | undefined;
let anchor: { x: number; y: number } | null = null;
let noteId = '';
let captured = '';
let draftKey = '';
let previousFocus: HTMLElement | null;
let frozenGame: any;
let buildPromise: Promise<unknown>;
let capturePromise: Promise<string>;
let readyCloud: typeof import('./cloud') | undefined;
/** A WebGL canvas read outside its frame is fully transparent; JPEG makes it black. */
function blank(c: HTMLCanvasElement) {
  const probe = document.createElement('canvas'); probe.width = probe.height = 24;
  const p = probe.getContext('2d', { willReadFrequently: true })!; p.drawImage(c, 0, 0, 24, 24);
  const d = p.getImageData(0, 0, 24, 24).data;
  for (let i = 3; i < d.length; i += 4) if (d[i]) return false;
  return true;
}
/** The game's world canvas through the world view (engine/worldViewApi.ts): either engine (`?engine=own` has no MapLibre map). */
function worldCanvas(): HTMLCanvasElement | null {
  return w.canalRecallGame?.vectorMap?.frameCanvas?.() ?? null;
}
function worldCapture(): Promise<HTMLCanvasElement | null> | null {
  return w.canalRecallGame?.vectorMap?.captureFrame?.() ?? null;
}
function snapshot(target: Target) {
  try {
    const gameCanvas = worldCanvas();
    // The map canvas alone is captured through the HUD path, which composites both.
    const source = target.canvas && target.canvas === gameCanvas ? (document.getElementById('gameCanvas') as HTMLCanvasElement || target.canvas) : target.canvas || target.image;
    if (!source) return '';
    const width = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
    const height = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
    if (!width || !height) return '';
    const c = document.createElement('canvas');
    const ratio = Math.min(1, 960 / width, 640 / height);
    c.width = Math.round(width * ratio); c.height = Math.round(height * ratio);
    const ctx = c.getContext('2d')!;
    if (source.id === 'gameCanvas') {
      const mapCanvas = gameCanvas;
      if (mapCanvas) {
        const gameRect = source.getBoundingClientRect(), mapRect = mapCanvas.getBoundingClientRect();
        ctx.drawImage(mapCanvas, (mapRect.left - gameRect.left) / gameRect.width * c.width,
          (mapRect.top - gameRect.top) / gameRect.height * c.height,
          mapRect.width / gameRect.width * c.width, mapRect.height / gameRect.height * c.height);
      }
    }
    ctx.drawImage(source, 0, 0, c.width, c.height);
    if (blank(c)) return '';
    const data = c.toDataURL('image/jpeg', .72);
    return data.length <= 240000 ? data : '';
  } catch { return ''; }
}
function gameContext(): Context {
  const g = w.canalRecallGame;
  if (!g) return {};
  const center = g.vectorMap?.camera?.center?.();
  return {
    city: g.cityId, travelMode: g.travelMode, viewMode: g.viewMode, themeMode: g.themeMode,
    buildingLook: g.vectorMap?.buildingLook?.(), state: g.state,
    player: g.player ? { x: g.player.x, y: g.player.y, angle: g.player.angle } : null,
    camera: g.camera ? { x: g.camera.x, y: g.camera.y, zoom: g.camera.zoom } : null,
    mapCenter: center ? { lng: center.lng, lat: center.lat } : null,
    destination: g.routeTo && g.routeTo.id !== 'home' ? { id: g.routeTo.id, name: g.routeTo.name } : null,
    landmark: g._landmarkNotice?.id || null,
    // Streaming state, pitch/tilt and context losses (feedback faa46795: a "nothing loaded" frame could not be
    // reproduced from the camera fields alone).
    world: worldSnapshot(g, w),
  };
}
function environment(build: unknown) {
  return buildEnvironment({ location, userAgent: navigator.userAgent, viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio }, feedbackBuild: __FEEDBACK_BUILD__, build: build || w.CanalRecallBuild || null, capturedAt: new Date().toISOString() });
}
/** Batch save for pages with many notes at once: one canalFeedback doc per note, no dialog, no screenshot. */
async function saveMany(notes: BatchNote[]) {
  const api = await cloud();
  const build = await fetch(new URL('deployment.json', location.href), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null);
  const env = environment(build);
  const saved: string[] = [], failed: { targetId: string; error: string }[] = [];
  const queue = buildBatch(notes, env);
  const worker = async () => {
    for (let item = queue.shift(); item; item = queue.shift()) {
      try { await api.save(crypto.randomUUID(), item.note); saved.push(item.targetId); }
      catch (e) { failed.push({ targetId: item.targetId, error: (e as Error).message }); }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return { saved, failed };
}
async function signInBatch() { const api = await cloud(); await api.signIn(); return api.userLabel(); }
async function userLabelBatch() { return (await cloud()).userLabel(); }
function open(options?: OpenOptions) {
  if (dialog.open) return;
  // `querySelector('#gameCanvas, main canvas, canvas')` returns the first match in
  // document order, which in the game is MapLibre's canvas (it precedes the HUD).
  // That skipped the render-callback capture below and read a cleared WebGL
  // buffer: a transparent frame, encoded as a black JPEG. Prefer the HUD canvas.
  const pageCanvas = (document.getElementById('gameCanvas') || document.querySelector('main canvas, canvas')) as HTMLCanvasElement | null;
  const pageTarget: Target = (w.CanalFeedbackPage?.() as Target | undefined) || { id: 'page', label: document.title, canvas: pageCanvas || undefined, context: gameContext };
  current = {
    id: options?.id || pageTarget.id,
    label: options?.label || pageTarget.label,
    canvas: options?.canvas ?? pageTarget.canvas,
    image: options?.image ?? pageTarget.image,
    context: options?.context ?? pageTarget.context,
    map: options?.map ?? pageTarget.map,
  };
  category = options?.category ?? 'bug';
  subject = options?.subject;
  anchor = null; noteId = crypto.randomUUID(); captured = ''; readyCloud = undefined;
  payload = JSON.parse(JSON.stringify(current.context?.() || {}));
  draftKey = `canalFeedback.draft:${location.pathname}:${current.id}`;
  previousFocus = document.activeElement as HTMLElement;
  // Freeze the frame while typing, without invoking the game's pause-menu rendering.
  frozenGame = w.canalRecallGame;
  if (frozenGame) { frozenGame._feedbackOpen = true; frozenGame.input.keys = {}; frozenGame.input.justPressed = {}; frozenGame.sound?.silence?.(); }
  dialog.querySelector('.cf-target')!.textContent = current.label;
  (dialog.querySelector('#cf-category') as HTMLSelectElement).value = category;
  preview.hidden = true;
  dialog.querySelector('.cf-anchor')!.textContent = captured ? 'Tap the image to mark the spot you mean (optional).' : 'Page and view context will be included.';
  try { text.value = localStorage.getItem(draftKey) || ''; } catch { text.value = ''; }
  status.textContent = ''; dialog.querySelector('.cf-history')!.replaceChildren();
  saveButton.disabled = false;
  buildPromise = fetch(new URL('deployment.json', location.href), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null);
  dialog.showModal(); text.focus();
  const login = dialog.querySelector('.cf-login') as HTMLButtonElement;
  login.disabled = true;
  void cloud().then(api => { readyCloud = api; login.disabled = false; if (api.userLabel()) status.textContent = `Signed in as ${api.userLabel()}.`; }).catch(e => { login.disabled = false; status.textContent = (e as Error).message; });
  // Capture a fresh WebGL render in its render callback; no permanent drawing
  // buffer and no continuous screenshot cost during normal gameplay.
  capturePromise = new Promise<string>(resolve => {
    const gameFrame = !current.map && current.canvas && (current.canvas.id === 'gameCanvas' || current.canvas === worldCanvas());
    const map = current.map || null;
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      captured = snapshot(current); preview.src = captured; preview.hidden = !captured;
      dialog.querySelector('.cf-anchor')!.textContent = captured ? 'Tap the image to mark the spot you mean (optional).' : 'Page and view context will be included.';
      resolve(captured);
    };
    // 'render' fires after every painted frame, styled or still streaming, and
    // the drawing buffer is readable until the frame is composited.
    const fresh = gameFrame ? worldCapture() : null;
    if (fresh) { void fresh.then(finish, finish); setTimeout(finish, 2000); }
    else if (map?.once && map.triggerRepaint) { map.once('render', finish); map.triggerRepaint(); setTimeout(finish, 2000); }
    else finish();
  });
}
function close() {
  dialog.close();
}
dialog.addEventListener('close', () => {
  if (frozenGame) { frozenGame._feedbackOpen = false; frozenGame.input.keys = {}; frozenGame.input.justPressed = {}; frozenGame = null; }
  previousFocus?.focus();
});
// Keep shortcuts on modal buttons out of the game's window listeners.
for (const event of ['keydown', 'keyup']) dialog.addEventListener(event, e => e.stopPropagation());
dialog.addEventListener('keydown', event => {
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && !event.isComposing) {
    event.preventDefault();
    if (!event.repeat) saveButton.click();
  }
});
dialog.querySelector('.cf-close')!.addEventListener('click', close);
text.addEventListener('input', () => { try { localStorage.setItem(draftKey, text.value); } catch { /* local storage unavailable */ } });
const categorySelect = dialog.querySelector('#cf-category') as HTMLSelectElement;
categorySelect.addEventListener('change', () => { category = categorySelect.value as Category; });
preview.addEventListener('click', e => {
  const r = preview.getBoundingClientRect();
  anchor = { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) };
  dialog.querySelector('.cf-anchor')!.textContent = `Marked spot: ${Math.round(anchor.x * 100)}% across, ${Math.round(anchor.y * 100)}% down.`;
});
dialog.querySelector('.cf-login')!.addEventListener('click', async () => {
  try { const api = readyCloud; if (!api) throw new Error('Connection is not ready. Try again.'); await api.signIn(); status.textContent = `Signed in as ${api.userLabel()}.`; }
  catch (e) { status.textContent = `Sign-in failed: ${(e as Error).message}`; }
});
/** A one-line notice outside the dialog, for a background save that failed. */
function toast(message: string) {
  const el = document.createElement('div');
  el.setAttribute('role', 'status');
  el.className = 'cf-toast';
  el.textContent = message;
  document.body.append(el);
  setTimeout(() => el.remove(), 6000);
}
// Fire and forget (2026-12-12): the dialog closes on Save and the note goes up in the background. Everything the
// note needs is taken now, so reopening the dialog for another note cannot change it; the draft stays in local
// storage until the save lands, so a failed save is still there next time the dialog opens.
saveButton.addEventListener('click', () => {
  if (!text.value.trim()) { status.textContent = 'Write a note first.'; return; }
  const sent = {
    text: text.value, category, targetId: current.id, label: current.label, imageUrl: current.image?.currentSrc, anchor,
    context: payload, subject,
  };
  const id = noteId, key = draftKey, builds = buildPromise, capture = capturePromise;
  text.value = ''; noteId = crypto.randomUUID();
  dialog.close();
  void (async () => {
    const api = await cloud();
    const note = buildNote({ ...sent, screenshot: await capture, environment: environment(await builds) });
    await api.save(id, note);
    try { if (localStorage.getItem(key) === sent.text) localStorage.removeItem(key); } catch { /* optional local storage */ }
  })().catch(e => {
    console.warn('[feedback] save failed', e);
    try { if (!localStorage.getItem(key)) localStorage.setItem(key, sent.text); } catch { /* optional local storage */ }
    toast(`Feedback not saved: ${(e as Error).message}. Your note is kept; open feedback to retry.`);
  });
});
dialog.querySelector('.cf-history-button')!.addEventListener('click', async () => {
  try {
    const api = await cloud();
    if (!api.userLabel()) throw new Error('Sign in to see your feedback.');
    const notes = await api.list() as any[];
    const root = dialog.querySelector('.cf-history')!; root.replaceChildren();
    notes.sort((a,b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    for (const n of notes) { const p = document.createElement('p'); p.textContent = `[${n.status}] ${n.target.label}: ${n.text}${n.resolution ? ` — ${n.resolution}` : ''}`; root.append(p); }
    status.textContent = `${notes.length} saved notes${notes.length === 100 ? ' (showing up to 100)' : ''}.`;
  } catch (e) { status.textContent = (e as Error).message; }
});
function attach(container: HTMLElement, target: Target) {
  if (container.querySelector(':scope > .cf-note')) return;
  const button = document.createElement('button'); button.type = 'button'; button.className = 'cf-button cf-note'; button.textContent = 'Add note';
  button.addEventListener('click', () => open(target)); container.append(button);
}
window.CanalFeedback = { attach, open, saveMany, signIn: signInBatch, userLabel: userLabelBatch };
const launch = document.createElement('button'); launch.type = 'button'; launch.className = 'cf-button cf-launch'; launch.textContent = 'Report a problem'; launch.addEventListener('click', () => open()); (document.getElementById('utility-buttons') || document.body).append(launch);
// Other gallery pages opt in simply by loading this module. Dynamic cards are supported.
function discover() {
  for (const card of document.querySelectorAll<HTMLElement>('article, .card, [data-feedback-id]')) {
    const source = card.querySelector<HTMLCanvasElement | HTMLImageElement>('canvas, img');
    if (!source || card.hasAttribute('data-no-note') || card.querySelector(':scope > .cf-note')) continue;
    const label = card.querySelector('h2, h3, b')?.textContent?.trim() || source.getAttribute('alt') || document.title;
    attach(card, { id: card.dataset.feedbackId || card.dataset.kit || source.id || (source instanceof HTMLImageElement ? source.currentSrc : label), label, ...(source instanceof HTMLCanvasElement ? { canvas: source } : { image: source }) });
  }
}
new MutationObserver(records => { if (records.some(r => [...r.addedNodes].some(n => n instanceof HTMLElement))) discover(); }).observe(document.querySelector('main') || document.body, { childList: true, subtree: true }); discover();
