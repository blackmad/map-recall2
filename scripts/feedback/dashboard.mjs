#!/usr/bin/env node
/**
 * Local-only feedback status dashboard generator.
 * Reads cached queue JSON files from `.cache/canal-feedback/` (never publishes to `public/`)
 * and writes a self-contained HTML dashboard to `.cache/canal-feedback/dashboard.html`.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const STATUSES = ['open', 'in-progress', 'resolved', 'deferred'];
const DEFAULT_DIR = '.cache/canal-feedback';
const DEFAULT_RIDE_BASE = 'https://rideamsterdam.nl/canal-drive/';

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, ch => HTML_ESCAPE_MAP[ch]);
}

function safeHttpUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.href;
  } catch {
    return null;
  }
}

export function normalizeStatus(status) {
  return STATUSES.includes(status) ? status : 'open';
}

export function extractBuildSha(note) {
  const env = note?.environment;
  if (!env || typeof env !== 'object') return '';
  const build = env.build;
  if (typeof build === 'string' && build.trim()) return build.trim();
  if (build && typeof build === 'object') {
    for (const key of ['sha', 'commit', 'revision', 'gitSha']) {
      if (typeof build[key] === 'string' && build[key].trim()) return build[key].trim();
    }
  }
  const fbBuild = env.feedbackBuild;
  if (fbBuild && typeof fbBuild === 'object' && typeof fbBuild.sha === 'string' && fbBuild.sha.trim()) {
    return fbBuild.sha.trim();
  }
  return '';
}

export function shortBuildSha(sha) {
  if (!sha) return '';
  return sha.length > 10 ? sha.slice(0, 8) : sha;
}

export function extractCoordinates(note) {
  const mc = note?.context?.mapCenter;
  if (mc && Number.isFinite(Number(mc.lat)) && Number.isFinite(Number(mc.lng))) {
    return { lat: Number(mc.lat), lng: Number(mc.lng) };
  }
  const lngLat = note?.subject?.lngLat;
  if (Array.isArray(lngLat) && lngLat.length >= 2 && Number.isFinite(Number(lngLat[0])) && Number.isFinite(Number(lngLat[1]))) {
    return { lat: Number(lngLat[1]), lng: Number(lngLat[0]) };
  }
  return null;
}

export function buildRideUrl(note, rideBase) {
  const coords = extractCoordinates(note);
  if (!coords) return null;
  let base = safeHttpUrl(rideBase);
  if (!base) {
    const envOrigin = safeHttpUrl(note?.environment?.origin);
    if (envOrigin) {
      base = new URL('/canal-drive/', envOrigin).href;
    } else {
      base = DEFAULT_RIDE_BASE;
    }
  }
  const mode = note?.context?.travelMode;
  const travel = mode === 'boat' || mode === 'transit' ? mode : 'car';
  const latStr = coords.lat.toFixed(5);
  const lngStr = coords.lng.toFixed(5);
  const finishLatStr = (coords.lat + 0.004).toFixed(5);
  const url = new URL(base);
  url.searchParams.set('travel', travel);
  url.hash = `race=${latStr},${lngStr},${latStr},${lngStr},${finishLatStr},${lngStr}`;
  return url.href;
}

function safeScreenshotFilename(note) {
  if (typeof note?.screenshotPath === 'string' && note.screenshotPath.trim()) {
    const file = basename(note.screenshotPath.trim());
    if (/^[a-zA-Z0-9._-]+\.(jpe?g|png|webp)$/i.test(file)) return file;
  }
  if (typeof note?.screenshotFile === 'string' && note.screenshotFile.trim()) {
    const file = basename(note.screenshotFile.trim());
    if (/^[a-zA-Z0-9._-]+\.(jpe?g|png|webp)$/i.test(file)) return file;
  }
  return '';
}

function noteTimestamp(note) {
  return String(note?.createdAt || note?.updatedAt || note?.updateTime || '');
}

function formatDateCell(iso) {
  if (!iso) return { display: '—', title: '' };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { display: String(iso).slice(0, 16), title: String(iso) };
  const pad = n => String(n).padStart(2, '0');
  const display = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
  return { display, title: d.toISOString() };
}

export function summarizeCounts(notes) {
  const counts = { total: 0, open: 0, 'in-progress': 0, resolved: 0, deferred: 0 };
  for (const note of notes) {
    const st = normalizeStatus(note?.status);
    counts[st] += 1;
    counts.total += 1;
  }
  return counts;
}

export function renderDashboardHtml(notes = [], options = {}) {
  const list = Array.isArray(notes) ? [...notes] : [];
  list.sort((a, b) => noteTimestamp(b).localeCompare(noteTimestamp(a)));

  const counts = summarizeCounts(list);
  const generatedAt = options.generatedAt || new Date().toISOString();
  const rideBase = options.rideBase || '';
  const pulledMeta = options.pulledMeta && typeof options.pulledMeta === 'object' ? options.pulledMeta : {};
  const atLimitStatuses = STATUSES.filter(st => pulledMeta[st]?.atLimit);

  const buildCounts = new Map();
  for (const note of list) {
    const sha = shortBuildSha(extractBuildSha(note));
    if (sha) buildCounts.set(sha, (buildCounts.get(sha) || 0) + 1);
  }
  const uniqueBuilds = [...buildCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  const statusLabels = {
    open: 'Open',
    'in-progress': 'In progress',
    resolved: 'Resolved',
    deferred: 'Deferred',
  };

  const summaryHtml = [
    `<button type="button" class="stat-card active" data-filter-status="all" data-status-count="total" aria-pressed="true"><span class="stat-label">Total</span><span class="stat-value">${counts.total}</span></button>`,
    ...STATUSES.map(st =>
      `<button type="button" class="stat-card stat-${st}" data-filter-status="${st}" data-status-count="${st}" aria-pressed="false"><span class="stat-label">${escapeHtml(statusLabels[st])}</span><span class="stat-value">${counts[st]}</span></button>`
    ),
  ].join('\n        ');

  const statusPillsHtml = [
    `<button type="button" class="pill active" data-status-pill="all" aria-pressed="true">All (${counts.total})</button>`,
    ...STATUSES.map(st =>
      `<button type="button" class="pill pill-${st}" data-status-pill="${st}" aria-pressed="false">${escapeHtml(statusLabels[st])} (${counts[st]})</button>`
    ),
  ].join('\n          ');

  const buildPillsHtml = [
    `<button type="button" class="pill active" data-build-pill="all" aria-pressed="true">All builds</button>`,
    ...uniqueBuilds.map(([sha, count]) =>
      `<button type="button" class="pill pill-mono" data-build-pill="${escapeHtml(sha)}" aria-pressed="false">${escapeHtml(sha)} (${count})</button>`
    ),
  ].join('\n          ');

  const pulledInfoParts = STATUSES
    .filter(st => pulledMeta[st]?.pulledAt)
    .map(st => `${st}: ${formatDateCell(pulledMeta[st].pulledAt).display} UTC`);

  const warningBanner = atLimitStatuses.length > 0
    ? `<div class="banner-warn" role="alert">Some cached pulls hit <code>--limit</code> (${escapeHtml(atLimitStatuses.join(', '))}). Re-run with <code>--pull</code> to fetch all notes.</div>`
    : '';

  const rowsHtml = list.map(note => {
    const id = String(note?.id || '');
    const shortId = id ? id.slice(0, 8) : '—';
    const status = normalizeStatus(note?.status);
    const createdIso = noteTimestamp(note);
    const updatedIso = String(note?.updatedAt || note?.updateTime || createdIso);
    const createdCell = formatDateCell(createdIso);
    const fullSha = extractBuildSha(note);
    const shortSha = shortBuildSha(fullSha);
    const category = typeof note?.category === 'string' && note.category.trim() ? note.category.trim() : '';
    const targetLabel = typeof note?.target?.label === 'string' ? note.target.label.trim() : '';
    const host = typeof note?.environment?.host === 'string' ? note.environment.host.trim() : '';
    const text = typeof note?.text === 'string' ? note.text : '';
    const resolution = typeof note?.resolution === 'string' ? note.resolution.trim() : '';
    const coords = extractCoordinates(note);
    const rideUrl = buildRideUrl(note, rideBase);
    const screenshotFile = safeScreenshotFilename(note);
    const anchor = note?.target?.anchor && Number.isFinite(Number(note.target.anchor.x)) && Number.isFinite(Number(note.target.anchor.y))
      ? { x: Number(note.target.anchor.x), y: Number(note.target.anchor.y) }
      : null;

    const searchBlob = [
      id,
      shortId,
      status,
      category,
      shortSha,
      fullSha,
      targetLabel,
      host,
      text,
      resolution,
      coords ? `${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}` : '',
    ].join(' ').toLowerCase();

    const coordHtml = coords && rideUrl
      ? `<a class="coord-link" href="${escapeHtml(rideUrl)}" target="_blank" rel="noopener noreferrer" title="Open Ride Amsterdam at these coordinates">${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}</a>`
      : coords
        ? `<span class="mono">${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}</span>`
        : '<span class="muted">—</span>';

    const metaBits = [
      category ? `<span class="tag">${escapeHtml(category)}</span>` : '',
      targetLabel ? `<span class="target-label">${escapeHtml(targetLabel)}</span>` : '',
      host ? `<span class="host-label">${escapeHtml(host)}</span>` : '',
    ].filter(Boolean).join(' ');

    const resolutionHtml = resolution
      ? `<div class="resolution-box"><span class="resolution-label">Work note</span><div class="resolution-text">${escapeHtml(resolution)}</div></div>`
      : '';

    const thumbHtml = screenshotFile
      ? `<button type="button" class="thumb-btn" data-lightbox-src="${escapeHtml(encodeURIComponent(screenshotFile))}" data-lightbox-title="${escapeHtml(`${shortId} · ${statusLabels[status]} · ${createdCell.display}`)}" data-lightbox-caption="${escapeHtml(text.slice(0, 280))}"${anchor ? ` data-anchor-x="${anchor.x.toFixed(4)}" data-anchor-y="${anchor.y.toFixed(4)}"` : ''} aria-label="Inspect screenshot for ${escapeHtml(shortId)}"><img class="thumb-img" src="${escapeHtml(encodeURIComponent(screenshotFile))}" alt="Screenshot for feedback ${escapeHtml(shortId)}" loading="lazy"></button>`
      : '<span class="muted no-shot">No image</span>';

    return `<tr class="note-row" data-id="${escapeHtml(id)}" data-status="${escapeHtml(status)}" data-build="${escapeHtml(shortSha)}" data-created="${escapeHtml(createdIso)}" data-updated="${escapeHtml(updatedIso)}" data-search="${escapeHtml(searchBlob)}">
          <td class="col-date" data-label="Date"><time datetime="${escapeHtml(createdIso)}" title="${escapeHtml(createdCell.title)}">${escapeHtml(createdCell.display)}</time></td>
          <td class="col-status" data-label="Status"><span class="badge badge-${escapeHtml(status)}">${escapeHtml(statusLabels[status])}</span></td>
          <td class="col-id" data-label="ID / Build">
            <div class="id-line"><code class="short-id" title="${escapeHtml(id)}">${escapeHtml(shortId)}</code></div>
            ${shortSha ? `<div class="build-line"><code class="build-sha" title="${escapeHtml(fullSha)}">${escapeHtml(shortSha)}</code></div>` : '<div class="build-line muted">no build</div>'}
          </td>
          <td class="col-coords" data-label="Location">${coordHtml}</td>
          <td class="col-note" data-label="Feedback">
            ${metaBits ? `<div class="note-meta">${metaBits}</div>` : ''}
            <div class="note-text">${escapeHtml(text || '(empty note)')}</div>
            ${resolutionHtml}
          </td>
          <td class="col-shot" data-label="Screenshot">${thumbHtml}</td>
        </tr>`;
  }).join('\n        ');

  const bodySection = list.length === 0
    ? `<section class="empty-state" data-empty-state="no-notes">
      <h2>No cached feedback notes found</h2>
      <p>Run <code>node scripts/feedback/dashboard.mjs --pull</code> (or <code>npm run feedback:queue -- pull</code>) to pull private feedback from Firestore into <code>.cache/canal-feedback/</code>.</p>
    </section>`
    : `<div class="table-wrap">
      <table class="notes-table">
        <thead>
          <tr>
            <th scope="col">Date (UTC)</th>
            <th scope="col">Status</th>
            <th scope="col">ID / Build</th>
            <th scope="col">Location</th>
            <th scope="col">Note &amp; Resolution</th>
            <th scope="col">Screenshot</th>
          </tr>
        </thead>
        <tbody id="notes-body">
        ${rowsHtml}
        </tbody>
      </table>
      <div id="no-matches" class="empty-state" hidden>
        <h2>No matching feedback notes</h2>
        <p>Try clearing a filter pill or broadening your search.</p>
        <button type="button" id="reset-filters" class="btn-secondary">Reset filters</button>
      </div>
    </div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Canal Recall — Local Feedback Dashboard</title>
  <style>
    :root {
      --bg: #f6f3eb;
      --surface: #fffdf8;
      --surface-alt: #f0ebe0;
      --border: #d8d1c2;
      --ink: #243038;
      --muted: #626e75;
      --accent: #2c5f7c;
      --open-bg: #fff1db;
      --open-fg: #9a4a00;
      --open-bd: #e7be82;
      --prog-bg: #dff0fb;
      --prog-fg: #14537c;
      --prog-bd: #98c7e6;
      --res-bg: #e1f3e5;
      --res-fg: #1f6435;
      --res-bd: #9cd1a8;
      --def-bg: #ebe9e4;
      --def-fg: #545b61;
      --def-bd: #c8c4bc;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font: 14px/1.48 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--ink);
    }
    .wrap { max-width: 1420px; margin: 0 auto; padding: 20px 20px 48px; }
    header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px 20px;
      margin-bottom: 16px;
    }
    h1 { margin: 0; font-size: 22px; letter-spacing: -0.01em; }
    .subhead { color: var(--muted); font-size: 12px; }
    .banner-warn {
      background: var(--open-bg);
      color: var(--open-fg);
      border: 1px solid var(--open-bd);
      border-radius: 8px;
      padding: 10px 14px;
      margin-bottom: 14px;
      font-size: 13px;
    }
    .summary-bar {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
      gap: 10px;
      margin-bottom: 16px;
    }
    .stat-card {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      padding: 12px 14px;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: inherit;
      cursor: pointer;
      text-align: left;
      transition: border-color .15s, box-shadow .15s;
    }
    .stat-card:hover { border-color: var(--accent); }
    .stat-card.active { border-color: var(--accent); box-shadow: 0 0 0 2px rgba(44, 95, 124, .18); }
    .stat-label { font-size: 12px; color: var(--muted); font-weight: 600; text-transform: uppercase; letter-spacing: .04em; }
    .stat-value { font-size: 24px; font-weight: 700; line-height: 1.15; }
    .stat-open .stat-value { color: var(--open-fg); }
    .stat-in-progress .stat-value { color: var(--prog-fg); }
    .stat-resolved .stat-value { color: var(--res-fg); }
    .stat-deferred .stat-value { color: var(--def-fg); }

    .controls {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 12px 14px;
      margin-bottom: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .control-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .control-label {
      font-size: 12px;
      font-weight: 600;
      color: var(--muted);
      min-width: 52px;
    }
    .pills { display: flex; flex-wrap: wrap; gap: 6px; }
    .pill {
      appearance: none;
      border: 1px solid var(--border);
      background: var(--surface-alt);
      color: var(--ink);
      border-radius: 999px;
      padding: 4px 11px;
      font: 12px/1.3 inherit;
      cursor: pointer;
    }
    .pill-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .pill.active {
      background: var(--ink);
      color: #fff;
      border-color: var(--ink);
    }
    .search-row { justify-content: space-between; }
    .search-input {
      flex: 1 1 260px;
      max-width: 460px;
      padding: 7px 11px;
      border: 1px solid var(--border);
      border-radius: 7px;
      background: #fff;
      font: 13px inherit;
      color: var(--ink);
    }
    .sort-wrap { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--muted); }
    .sort-select {
      padding: 6px 9px;
      border: 1px solid var(--border);
      border-radius: 7px;
      background: #fff;
      font: 13px inherit;
      color: var(--ink);
    }
    .visible-count { font-size: 12px; color: var(--muted); font-weight: 600; }

    .table-wrap {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow-x: auto;
    }
    .notes-table { width: 100%; border-collapse: collapse; }
    .notes-table th {
      text-align: left;
      padding: 10px 12px;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: .05em;
      color: var(--muted);
      background: var(--surface-alt);
      border-bottom: 1px solid var(--border);
      white-space: nowrap;
    }
    .notes-table td {
      padding: 12px;
      border-bottom: 1px solid #ece6d9;
      vertical-align: top;
    }
    .notes-table tbody tr:last-child td { border-bottom: 0; }
    .notes-table tbody tr:hover { background: #fbf8f0; }

    .col-date { white-space: nowrap; font-variant-numeric: tabular-nums; font-size: 12px; color: var(--muted); }
    .col-status { white-space: nowrap; }
    .col-id { white-space: nowrap; }
    .col-coords { white-space: nowrap; font-size: 12px; }
    .col-note { min-width: 280px; max-width: 620px; }
    .col-shot { width: 132px; text-align: center; }

    .badge {
      display: inline-block;
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      border: 1px solid transparent;
    }
    .badge-open { background: var(--open-bg); color: var(--open-fg); border-color: var(--open-bd); }
    .badge-in-progress { background: var(--prog-bg); color: var(--prog-fg); border-color: var(--prog-bd); }
    .badge-resolved { background: var(--res-bg); color: var(--res-fg); border-color: var(--res-bd); }
    .badge-deferred { background: var(--def-bg); color: var(--def-fg); border-color: var(--def-bd); }

    code, .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
    .short-id { font-weight: 700; color: var(--ink); }
    .build-line { margin-top: 4px; }
    .build-sha { background: var(--surface-alt); padding: 1px 5px; border-radius: 4px; color: var(--muted); }
    .coord-link { color: var(--accent); text-decoration: none; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .coord-link:hover { text-decoration: underline; }

    .note-meta { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 6px; font-size: 12px; }
    .tag {
      background: var(--surface-alt);
      border: 1px solid var(--border);
      border-radius: 4px;
      padding: 1px 6px;
      font-weight: 600;
      font-size: 11px;
    }
    .target-label { font-weight: 600; color: var(--ink); }
    .host-label { color: var(--muted); font-size: 11px; }
    .note-text { white-space: pre-wrap; word-break: break-word; }
    .resolution-box {
      margin-top: 8px;
      padding: 8px 10px;
      border-left: 3px solid var(--accent);
      background: var(--surface-alt);
      border-radius: 0 6px 6px 0;
      font-size: 13px;
    }
    .resolution-label {
      display: block;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: .04em;
      color: var(--accent);
      margin-bottom: 2px;
    }
    .resolution-text { white-space: pre-wrap; word-break: break-word; }

    .thumb-btn {
      padding: 0;
      border: 1px solid var(--border);
      border-radius: 6px;
      background: #111;
      cursor: zoom-in;
      overflow: hidden;
      display: inline-block;
      line-height: 0;
    }
    .thumb-img { width: 112px; height: 74px; object-fit: cover; display: block; }
    .muted { color: var(--muted); }
    .no-shot { font-size: 12px; }

    .empty-state {
      text-align: center;
      padding: 40px 20px;
      color: var(--muted);
    }
    .empty-state h2 { margin: 0 0 8px; font-size: 17px; color: var(--ink); }
    .btn-secondary {
      margin-top: 10px;
      padding: 7px 14px;
      border: 1px solid var(--border);
      border-radius: 7px;
      background: var(--surface-alt);
      color: var(--ink);
      font: 13px inherit;
      cursor: pointer;
    }

    dialog.lightbox {
      padding: 0;
      border: 1px solid #444;
      border-radius: 10px;
      background: #171b1e;
      color: #f4f1e8;
      max-width: min(94vw, 1100px);
      max-height: 92vh;
      overflow: hidden;
    }
    dialog.lightbox::backdrop { background: rgba(12, 16, 20, .78); }
    .lightbox-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 10px 14px;
      border-bottom: 1px solid #2f383f;
      font-size: 13px;
    }
    .lightbox-close {
      background: transparent;
      border: 1px solid #59656e;
      color: #f4f1e8;
      border-radius: 6px;
      padding: 4px 10px;
      cursor: pointer;
      font: 12px inherit;
    }
    .lightbox-stage {
      position: relative;
      display: flex;
      justify-content: center;
      align-items: center;
      background: #0d1012;
      max-height: calc(92vh - 110px);
      overflow: auto;
    }
    .lightbox-img-wrap { position: relative; display: inline-block; line-height: 0; }
    .lightbox-img { max-width: 90vw; max-height: calc(92vh - 120px); display: block; }
    .lightbox-anchor {
      position: absolute;
      width: 22px;
      height: 22px;
      margin: -11px 0 0 -11px;
      border: 2px solid #ff4d4d;
      border-radius: 50%;
      box-shadow: 0 0 0 2px rgba(255, 255, 255, .85);
      pointer-events: none;
    }
    .lightbox-caption {
      padding: 10px 14px;
      font-size: 13px;
      color: #d6d1c6;
      border-top: 1px solid #2f383f;
      white-space: pre-wrap;
    }

    @media (max-width: 820px) {
      .notes-table thead { display: none; }
      .notes-table, .notes-table tbody, .notes-table tr, .notes-table td { display: block; width: 100%; }
      .notes-table tr { border-bottom: 2px solid var(--border); padding: 10px 0; }
      .notes-table td { border: 0; padding: 4px 12px; text-align: left; }
      .col-note { min-width: 0; max-width: none; }
      .col-shot { width: auto; text-align: left; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <h1>Canal Recall — Local Feedback Dashboard</h1>
        <div class="subhead">Private local view · Generated ${escapeHtml(formatDateCell(generatedAt).display)} UTC${pulledInfoParts.length ? ` · Cached pulls: ${escapeHtml(pulledInfoParts.join(' · '))}` : ''}</div>
      </div>
      <div class="visible-count" id="visible-count">Showing ${counts.total} of ${counts.total} notes</div>
    </header>

    ${warningBanner}

    <section class="summary-bar" aria-label="Status summary">
        ${summaryHtml}
    </section>

    <section class="controls" aria-label="Filters">
      <div class="control-row">
        <span class="control-label">Status</span>
        <div class="pills">
          ${statusPillsHtml}
        </div>
      </div>
      ${uniqueBuilds.length > 0 ? `<div class="control-row">
        <span class="control-label">Build</span>
        <div class="pills">
          ${buildPillsHtml}
        </div>
      </div>` : ''}
      <div class="control-row search-row">
        <input type="search" id="search-input" class="search-input" placeholder="Search notes, IDs, resolutions, builds, targets…" aria-label="Search feedback">
        <div class="sort-wrap">
          <label for="sort-select">Sort</label>
          <select id="sort-select" class="sort-select">
            <option value="newest" selected>Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="updated">Recently updated</option>
            <option value="status">Status</option>
          </select>
        </div>
      </div>
    </section>

    ${bodySection}
  </div>

  <dialog id="lightbox" class="lightbox" aria-label="Screenshot preview">
    <div class="lightbox-head">
      <strong id="lightbox-title"></strong>
      <button type="button" id="lightbox-close" class="lightbox-close">Close (Esc)</button>
    </div>
    <div class="lightbox-stage">
      <div class="lightbox-img-wrap">
        <img id="lightbox-img" class="lightbox-img" alt="Feedback screenshot">
        <span id="lightbox-anchor" class="lightbox-anchor" hidden></span>
      </div>
    </div>
    <div id="lightbox-caption" class="lightbox-caption"></div>
  </dialog>

  <script>
    (() => {
      const tbody = document.getElementById('notes-body');
      const noMatches = document.getElementById('no-matches');
      const visibleCount = document.getElementById('visible-count');
      const searchInput = document.getElementById('search-input');
      const sortSelect = document.getElementById('sort-select');
      const resetBtn = document.getElementById('reset-filters');
      const lightbox = document.getElementById('lightbox');
      const lightboxImg = document.getElementById('lightbox-img');
      const lightboxTitle = document.getElementById('lightbox-title');
      const lightboxCaption = document.getElementById('lightbox-caption');
      const lightboxAnchor = document.getElementById('lightbox-anchor');
      const lightboxClose = document.getElementById('lightbox-close');

      const statusOrder = { open: 0, 'in-progress': 1, deferred: 2, resolved: 3 };
      const state = { status: 'all', build: 'all', query: '', sort: 'newest' };
      const rows = tbody ? Array.from(tbody.querySelectorAll('tr.note-row')) : [];

      function syncActiveButtons() {
        document.querySelectorAll('[data-status-pill]').forEach(btn => {
          const active = btn.dataset.statusPill === state.status;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
        document.querySelectorAll('[data-filter-status]').forEach(btn => {
          const active = btn.dataset.filterStatus === state.status;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
        document.querySelectorAll('[data-build-pill]').forEach(btn => {
          const active = btn.dataset.buildPill === state.build;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
      }

      function apply() {
        syncActiveButtons();
        if (!tbody) return;
        const terms = state.query.trim().toLowerCase().split(/\\s+/).filter(Boolean);
        const sorted = [...rows].sort((a, b) => {
          if (state.sort === 'oldest') return (a.dataset.created || '').localeCompare(b.dataset.created || '');
          if (state.sort === 'updated') return (b.dataset.updated || '').localeCompare(a.dataset.updated || '');
          if (state.sort === 'status') {
            const diff = (statusOrder[a.dataset.status] ?? 9) - (statusOrder[b.dataset.status] ?? 9);
            if (diff !== 0) return diff;
          }
          return (b.dataset.created || '').localeCompare(a.dataset.created || '');
        });

        let shown = 0;
        for (const row of sorted) {
          const statusOk = state.status === 'all' || row.dataset.status === state.status;
          const buildOk = state.build === 'all' || row.dataset.build === state.build;
          const hay = row.dataset.search || '';
          const queryOk = terms.every(t => hay.includes(t));
          const match = statusOk && buildOk && queryOk;
          row.hidden = !match;
          if (match) shown += 1;
          tbody.appendChild(row);
        }

        if (visibleCount) visibleCount.textContent = 'Showing ' + shown + ' of ' + rows.length + ' notes';
        if (noMatches) noMatches.hidden = shown > 0 || rows.length === 0;
      }

      document.addEventListener('click', ev => {
        const statusBtn = ev.target.closest('[data-status-pill], [data-filter-status]');
        if (statusBtn) {
          state.status = statusBtn.dataset.statusPill || statusBtn.dataset.filterStatus || 'all';
          apply();
          return;
        }
        const buildBtn = ev.target.closest('[data-build-pill]');
        if (buildBtn) {
          state.build = buildBtn.dataset.buildPill || 'all';
          apply();
          return;
        }
        const thumbBtn = ev.target.closest('[data-lightbox-src]');
        if (thumbBtn && lightbox) {
          lightboxImg.src = thumbBtn.dataset.lightboxSrc || '';
          lightboxTitle.textContent = thumbBtn.dataset.lightboxTitle || '';
          lightboxCaption.textContent = thumbBtn.dataset.lightboxCaption || '';
          const ax = Number(thumbBtn.dataset.anchorX);
          const ay = Number(thumbBtn.dataset.anchorY);
          if (Number.isFinite(ax) && Number.isFinite(ay)) {
            lightboxAnchor.style.left = (ax * 100) + '%';
            lightboxAnchor.style.top = (ay * 100) + '%';
            lightboxAnchor.hidden = false;
          } else {
            lightboxAnchor.hidden = true;
          }
          lightbox.showModal();
        }
      });

      if (searchInput) searchInput.addEventListener('input', () => { state.query = searchInput.value; apply(); });
      if (sortSelect) sortSelect.addEventListener('change', () => { state.sort = sortSelect.value; apply(); });
      if (resetBtn) resetBtn.addEventListener('click', () => {
        state.status = 'all';
        state.build = 'all';
        state.query = '';
        if (searchInput) searchInput.value = '';
        apply();
      });
      if (lightboxClose && lightbox) lightboxClose.addEventListener('click', () => lightbox.close());
      if (lightbox) lightbox.addEventListener('click', ev => { if (ev.target === lightbox) lightbox.close(); });
    })();
  </script>
</body>
</html>
`;
}

export async function loadCachedQueues(dir = DEFAULT_DIR) {
  const resolvedDir = resolve(dir);
  const byId = new Map();
  const pulledMeta = {};

  for (const status of STATUSES) {
    const file = join(resolvedDir, `queue-${status}.json`);
    if (!existsSync(file)) continue;
    const raw = await readFile(file, 'utf8');
    const data = JSON.parse(raw);
    pulledMeta[status] = {
      file,
      pulledAt: data.pulledAt || null,
      atLimit: Boolean(data.atLimit),
      count: Array.isArray(data.notes) ? data.notes.length : 0,
    };
    const notes = Array.isArray(data.notes) ? data.notes : [];
    for (const note of notes) {
      if (!note || typeof note !== 'object') continue;
      const id = String(note.id || '');
      const normalized = { ...note, status: normalizeStatus(note.status || status) };
      if (!normalized.screenshotPath && id) {
        const candidate = join(resolvedDir, `${id}.jpg`);
        if (existsSync(candidate)) normalized.screenshotPath = candidate;
      }
      if (!id) {
        byId.set(`__anon_${byId.size}`, normalized);
        continue;
      }
      const prev = byId.get(id);
      if (!prev || String(normalized.updateTime || normalized.updatedAt || '') >= String(prev.updateTime || prev.updatedAt || '')) {
        byId.set(id, normalized);
      }
    }
  }

  return { notes: [...byId.values()], pulledMeta };
}

export function pullAllStatuses(dir = DEFAULT_DIR, { project, queueScript } = {}) {
  const scriptPath = queueScript || join(dirname(fileURLToPath(import.meta.url)), 'queue.mjs');
  const resolvedDir = resolve(dir);
  for (const status of STATUSES) {
    const cliArgs = [scriptPath, 'pull', '--status', status, '--out', resolvedDir];
    if (project) cliArgs.push('--project', project);
    execFileSync(process.execPath, cliArgs, { stdio: 'inherit' });
  }
}

export async function generateDashboard(options = {}) {
  const dir = resolve(options.dir || DEFAULT_DIR);
  const output = resolve(options.output || join(dir, 'dashboard.html'));
  if (output.split(/[\\/]/).includes('public')) {
    throw new Error('Refusing to write private feedback dashboard into public/.');
  }
  if (options.pull) {
    pullAllStatuses(dir, { project: options.project, queueScript: options.queueScript });
  }
  const { notes, pulledMeta } = await loadCachedQueues(dir);
  const html = renderDashboardHtml(notes, {
    generatedAt: options.generatedAt,
    rideBase: options.rideBase,
    pulledMeta,
  });
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, html, 'utf8');
  return { output, counts: summarizeCounts(notes), pulledMeta };
}

export async function main(args = process.argv.slice(2)) {
  const option = (key, fallback) => {
    const i = args.indexOf(key);
    return i < 0 ? fallback : args[i + 1];
  };
  const pull = args.includes('--pull');
  const dir = option('--dir', option('--out', DEFAULT_DIR));
  const output = option('--output', '');
  const project = option('--project', '');
  const rideBase = option('--ride-base', '');
  const result = await generateDashboard({
    dir,
    output: output || undefined,
    pull,
    project: project || undefined,
    rideBase: rideBase || undefined,
  });
  console.log(JSON.stringify({ output: result.output, counts: result.counts }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(err => {
    console.error(err.message);
    process.exitCode = 1;
  });
}
