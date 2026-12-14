import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  escapeHtml,
  extractBuildSha,
  extractCoordinates,
  buildRideUrl,
  summarizeCounts,
  renderDashboardHtml,
  loadCachedQueues,
  generateDashboard,
} from './dashboard.mjs';

const sampleNotes = [
  {
    id: '11111111-aaaa-bbbb-cccc-000000000001',
    status: 'open',
    category: 'building',
    createdAt: '2026-12-10T09:15:00Z',
    updatedAt: '2026-12-10T09:15:00Z',
    text: 'Corner gable looks too tall on Herengracht',
    resolution: '',
    target: { label: 'Herengracht 12', anchor: { x: 0.42, y: 0.61 } },
    context: { mapCenter: { lat: 52.37125, lng: 4.88765 }, travelMode: 'boat' },
    environment: { host: 'rideamsterdam.nl', origin: 'https://rideamsterdam.nl', build: { sha: 'abc1234567890' } },
    screenshotPath: '/tmp/cache/11111111-aaaa-bbbb-cccc-000000000001.jpg',
  },
  {
    id: '22222222-aaaa-bbbb-cccc-000000000002',
    status: 'in-progress',
    category: 'bug',
    createdAt: '2026-12-12T14:30:00Z',
    updatedAt: '2026-12-13T10:00:00Z',
    text: 'Tram track clips curb near Dam',
    resolution: 'Claimed by Lane B; adjusting curb offset.',
    target: { label: 'Damrak' },
    context: { mapCenter: { lat: 52.3731, lng: 4.8926 }, travelMode: 'car' },
    environment: { host: 'rideamsterdam.nl', origin: 'https://rideamsterdam.nl', build: { sha: 'def9876543210' } },
  },
  {
    id: '33333333-aaaa-bbbb-cccc-000000000003',
    status: 'resolved',
    category: 'data',
    createdAt: '2026-12-14T08:00:00Z',
    updatedAt: '2026-12-14T08:45:00Z',
    text: 'Street name typo fixed',
    resolution: 'Fixed in commit e3c2ef0e06.',
    subject: { kind: 'point', lngLat: [4.9001, 52.3682] },
    environment: { host: 'localhost:4173', origin: 'http://localhost:4173', feedbackBuild: { sha: 'abc1234567890' } },
  },
  {
    id: '44444444-aaaa-bbbb-cccc-000000000004',
    status: 'deferred',
    category: 'request',
    createdAt: '2026-12-09T18:00:00Z',
    text: 'Add seasonal snow toggle',
    resolution: 'Deferred until winter lighting pass.',
    environment: {},
  },
];

test('summarizeCounts tallies all 4 statuses and total accurately', () => {
  assert.deepEqual(summarizeCounts(sampleNotes), {
    total: 4,
    open: 1,
    'in-progress': 1,
    resolved: 1,
    deferred: 1,
  });
  assert.deepEqual(summarizeCounts([]), {
    total: 0,
    open: 0,
    'in-progress': 0,
    resolved: 0,
    deferred: 0,
  });
});

test('renderDashboardHtml renders counts, filter metadata, newest-first order, coordinates, and lightbox', () => {
  const html = renderDashboardHtml(sampleNotes, {
    generatedAt: '2026-12-14T09:00:00Z',
    pulledMeta: { open: { pulledAt: '2026-12-14T08:55:00Z', atLimit: false } },
  });

  // Summary bar counts
  assert.match(html, /data-status-count="total"[^>]*>.*?<span class="stat-value">4<\/span>/);
  assert.match(html, /data-status-count="open"[^>]*>.*?<span class="stat-value">1<\/span>/);
  assert.match(html, /data-status-count="in-progress"[^>]*>.*?<span class="stat-value">1<\/span>/);
  assert.match(html, /data-status-count="resolved"[^>]*>.*?<span class="stat-value">1<\/span>/);
  assert.match(html, /data-status-count="deferred"[^>]*>.*?<span class="stat-value">1<\/span>/);

  // Filter pills for statuses and builds
  assert.match(html, /data-status-pill="open"/);
  assert.match(html, /data-status-pill="in-progress"/);
  assert.match(html, /data-status-pill="resolved"/);
  assert.match(html, /data-status-pill="deferred"/);
  assert.match(html, /data-build-pill="abc12345"[^>]*>abc12345 \(2\)<\/button>/);
  assert.match(html, /data-build-pill="def98765"[^>]*>def98765 \(1\)<\/button>/);

  // Newest-first row ordering: 33333333 (Dec 14) -> 22222222 (Dec 12) -> 11111111 (Dec 10) -> 44444444 (Dec 09)
  const idx3 = html.indexOf('data-id="33333333-aaaa-bbbb-cccc-000000000003"');
  const idx2 = html.indexOf('data-id="22222222-aaaa-bbbb-cccc-000000000002"');
  const idx1 = html.indexOf('data-id="11111111-aaaa-bbbb-cccc-000000000001"');
  const idx4 = html.indexOf('data-id="44444444-aaaa-bbbb-cccc-000000000004"');
  assert.ok(idx3 > 0 && idx3 < idx2 && idx2 < idx1 && idx1 < idx4, 'rows must be sorted newest-first');

  // Ride link with travelMode and coordinates
  assert.match(html, /https:\/\/rideamsterdam\.nl\/canal-drive\/\?travel=boat#race=52\.37125,4\.88765,52\.37125,4\.88765,52\.37525,4\.88765/);
  assert.match(html, /http:\/\/localhost:4173\/canal-drive\/\?travel=car#race=52\.36820,4\.90010/);

  // Thumbnail + lightbox attributes including anchor coordinates
  assert.match(html, /data-lightbox-src="11111111-aaaa-bbbb-cccc-000000000001\.jpg"/);
  assert.match(html, /data-anchor-x="0\.4200" data-anchor-y="0\.6100"/);

  // Resolution / work note rendered
  assert.match(html, /Claimed by Lane B; adjusting curb offset\./);
});

test('renderDashboardHtml escapes all untrusted HTML and blocks unsafe URLs/filenames', () => {
  const xssNote = {
    id: '<script>alert(1)</script>',
    status: 'open',
    createdAt: '2026-12-14T09:00:00Z',
    text: '<img src=x onerror="alert(1)"> & "quotes" \'single\'',
    resolution: '<svg onload=alert(2)>fixed</svg>',
    target: { label: '<b>Injected</b>' },
    context: { mapCenter: { lat: 52.37, lng: 4.89 } },
    environment: {
      origin: 'javascript:alert(3)',
      host: '"><script>bad()</script>',
      build: { sha: '<script>sha</script>' },
    },
    screenshotPath: '../../etc/passwd',
  };

  assert.equal(escapeHtml(`<&>"'`), '&lt;&amp;&gt;&quot;&#39;');
  const html = renderDashboardHtml([xssNote]);

  assert.ok(!html.includes('<script>alert(1)</script>'), 'raw script tag in id must be escaped');
  assert.ok(!html.includes('<img src=x onerror='), 'raw img onerror in text must be escaped');
  assert.ok(!html.includes('<svg onload=alert(2)>'), 'raw svg onload in resolution must be escaped');
  assert.ok(!html.includes('<b>Injected</b>'), 'raw html in target label must be escaped');
  assert.ok(!html.includes('javascript:alert(3)'), 'javascript: origin must never become an href');
  assert.ok(!html.includes('etc/passwd'), 'non-image traversal screenshotPath must be ignored');
  assert.match(html, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt; &amp; &quot;quotes&quot; &#39;single&#39;/);
  assert.match(html, /https:\/\/rideamsterdam\.nl\/canal-drive\/\?travel=car#race=52\.37000,4\.89000/);
});

test('renderDashboardHtml handles empty state cleanly', () => {
  const html = renderDashboardHtml([]);
  assert.match(html, /data-empty-state="no-notes"/);
  assert.match(html, /No cached feedback notes found/);
  assert.match(html, /Showing 0 of 0 notes/);
});

test('extractBuildSha and extractCoordinates handle varied note shapes', () => {
  assert.equal(extractBuildSha({ environment: { build: 'deadbeef' } }), 'deadbeef');
  assert.equal(extractBuildSha({ environment: { build: { commit: 'cafebabe' } } }), 'cafebabe');
  assert.equal(extractBuildSha({ environment: { feedbackBuild: { sha: '1234567' } } }), '1234567');
  assert.equal(extractBuildSha({}), '');

  assert.deepEqual(extractCoordinates({ context: { mapCenter: { lat: 52.37, lng: 4.89 } } }), { lat: 52.37, lng: 4.89 });
  assert.deepEqual(extractCoordinates({ subject: { kind: 'point', lngLat: [4.88, 52.36] } }), { lat: 52.36, lng: 4.88 });
  assert.equal(extractCoordinates({}), null);
  assert.equal(buildRideUrl({}), null);
});

test('loadCachedQueues and generateDashboard read cached files, dedupe by id, find local jpgs, and refuse public/', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'canal-fb-dash-'));
  try {
    await writeFile(join(dir, 'queue-open.json'), JSON.stringify({
      pulledAt: '2026-12-14T08:00:00Z',
      atLimit: false,
      notes: [
        { id: 'note-a', status: 'open', createdAt: '2026-12-13T10:00:00Z', updateTime: '2026-12-13T10:00:00Z', text: 'First version' },
        { id: 'note-b', status: 'open', createdAt: '2026-12-14T07:00:00Z', text: 'Has local jpg' },
      ],
    }));
    await writeFile(join(dir, 'queue-resolved.json'), JSON.stringify({
      pulledAt: '2026-12-14T08:05:00Z',
      atLimit: true,
      notes: [
        { id: 'note-a', status: 'resolved', createdAt: '2026-12-13T10:00:00Z', updateTime: '2026-12-14T08:01:00Z', text: 'First version', resolution: 'Done!' },
      ],
    }));
    await writeFile(join(dir, 'note-b.jpg'), Buffer.from([0xff, 0xd8, 0xff, 0xd9]));

    const { notes, pulledMeta } = await loadCachedQueues(dir);
    assert.equal(notes.length, 2, 'duplicate id across queue files should be deduplicated');
    const noteA = notes.find(n => n.id === 'note-a');
    const noteB = notes.find(n => n.id === 'note-b');
    assert.equal(noteA.status, 'resolved', 'newer updateTime should win');
    assert.ok(noteB.screenshotPath?.endsWith('note-b.jpg'), 'local jpg beside queue file should be detected');
    assert.equal(pulledMeta.resolved.atLimit, true);

    const res = await generateDashboard({ dir });
    assert.equal(res.output, join(dir, 'dashboard.html'));
    assert.deepEqual(res.counts, { total: 2, open: 1, 'in-progress': 0, resolved: 1, deferred: 0 });
    const written = await readFile(res.output, 'utf8');
    assert.match(written, /note-b\.jpg/);
    assert.match(written, /Re-run with <code>--pull<\/code>/);

    await assert.rejects(
      () => generateDashboard({ dir, output: join(dir, 'public', 'dashboard.html') }),
      /Refusing to write private feedback dashboard into public\//,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
