/**
 * Settled Full-Model vs Far-Version visual comparison harness for Step 2 of the 1-block pre-baked canal house trial.
 *
 * Uses `Ride` (`scripts/frame/ride.ts`, `cam=fps`, bike, identical seed & clock, full quality, governor off,
 * verified settled frames — rejects any shot with `problems.length > 0`) to shoot:
 *   - Full Model (`?blockBake=0&landmarkLowReach=0&landmarkMinPx=0&landmarkScreen=0&landmarkBudgetMB=256&landmarkBudget=400`)
 *   - Far Version (`?blockBake=1&blockBakeFarOnly=1`)
 * across `{180 m, 250 m, 300 m, 400 m, 600 m}` on BOTH Singel and Herengracht at BOTH `desktop` and `phone` size.
 *
 * Produces clean labeled side-by-side comparison PNGs (with a magnified crop of the target 28-house block underneath
 * when visible) and records live WebGL `levelGpuBytes` + `GlResident` GPU bytes and within-block RGB parity metrics.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Page } from 'playwright';
import sharp from 'sharp';
import type { Device, Pose } from '../frame/options.ts';
import { launchBrowser, Ride, type Shot } from '../frame/ride.ts';
import { sheet, type Tile } from '../frame/sheet.ts';
import { serveSite } from '../frame/site.ts';
import {
  TRIAL_BLOCK_COVERED_IDS,
  TRIAL_BLOCK_LNG_LAT_BOX,
  TRIAL_FAR_BLOCK_ID,
} from '../../src/canalRecall/landmarks/blockBakeTrial.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');

export interface CanalViewpoint extends Pose {
  canal: 'Singel' | 'Herengracht';
  distanceM: 180 | 250 | 300 | 400 | 600;
  actualBoxDistM: number;
}

export const COMPARISON_VIEWPOINTS: readonly CanalViewpoint[] = [
  // Singel east quay looking SSW across Singel water at Singel 364–388
  { name: 'singel-180m', canal: 'Singel', distanceM: 180, actualBoxDistM: 179.2, lat: 52.371344, lng: 4.888619, heading: 199.3 },
  { name: 'singel-250m', canal: 'Singel', distanceM: 250, actualBoxDistM: 249.9, lat: 52.371993, lng: 4.888747, heading: 196.3 },
  { name: 'singel-300m', canal: 'Singel', distanceM: 300, actualBoxDistM: 299.7, lat: 52.372435, lng: 4.888886, heading: 195.5 },
  // Midpoint of Raadhuisstraat bridge over Singel water (~400 m north of block; clear water-corridor sightline, no tree/bin occlusion)
  { name: 'singel-400m', canal: 'Singel', distanceM: 400, actualBoxDistM: 394.3, lat: 52.373313, lng: 4.888865, heading: 191.7 },
  // Midpoint of Torensluis bridge over Singel water (~589 m from block centre 52.3694,4.8874, right before Singel's northern bend)
  { name: 'singel-600m', canal: 'Singel', distanceM: 600, actualBoxDistM: 536.3, lat: 52.374548, lng: 4.889401, heading: 192.6 },
  // Herengracht west quay looking SSE/S across Herengracht water at Herengracht 325–361
  { name: 'herengracht-180m', canal: 'Herengracht', distanceM: 180, actualBoxDistM: 180.4, lat: 52.371464, lng: 4.886723, heading: 172.1 },
  { name: 'herengracht-250m', canal: 'Herengracht', distanceM: 250, actualBoxDistM: 250.4, lat: 52.372100, lng: 4.886771, heading: 174.6 },
  { name: 'herengracht-300m', canal: 'Herengracht', distanceM: 300, actualBoxDistM: 299.9, lat: 52.372549, lng: 4.886820, heading: 175.9 },
  // Midpoint of Raadhuisstraat bridge over Herengracht water (400.7 m to north edge / 451 m to block centre; clear water sightline)
  { name: 'herengracht-400m', canal: 'Herengracht', distanceM: 400, actualBoxDistM: 400.7, lat: 52.373455, lng: 4.887201, heading: 179.9 },
  // West bank of Herengracht at Leliegracht mouth (595.2 m from block centre 52.3694,4.8874; 9/11 bays clear down water channel past Bartolotti bend)
  { name: 'herengracht-600m', canal: 'Herengracht', distanceM: 600, actualBoxDistM: 541.5, lat: 52.374744, lng: 4.887500, heading: 182.7 },
];

const QUERIES = {
  full: 'blockBake=0&landmarkLowReach=0&landmarkMinPx=0&landmarkScreen=0&landmarkBudgetMB=256&landmarkBudget=400&glCounters=1',
  far: 'blockBake=1&blockBakeFarOnly=1&glCounters=1',
} as const;

type Variant = keyof typeof QUERIES;

interface LiveModelProbe {
  residentIds: string[];
  visibleIds: string[];
  mainDraws: number;
  mainTriangles: number;
  levelGpuBytes: number;
  glBufferBytes: number;
  screenBoxNorm: [number, number, number, number] | null; // [x0, y0, x1, y1] in [0..1] viewport fractions
}

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function inspectPageState(page: Page, watchIds: readonly string[]): Promise<LiveModelProbe> {
  return page.evaluate(({ ids, box }) => {
    const w = window as any, g = w.canalRecallGame, vm = g.vectorMap, sl = vm._signatureLandmarks;
    const glRes = w.__canalPerf?.gl?.counters?.resident;
    const watch = new Set<string>(ids);
    const entries = (sl?._entries || []).filter((e: any) => watch.has(e?.spec?.id));
    const residentIds: string[] = [];
    const visibleIds: string[] = [];
    let mainDraws = 0, mainTriangles = 0, lvlBytes = 0, glBufBytes = 0;
    const geoms = new Set<object>();

    for (const e of entries) {
      residentIds.push(String(e.spec.id));
      if (e.holder?.visible) visibleIds.push(String(e.spec.id));
      if (typeof sl._entryBytes === 'function') lvlBytes += sl._entryBytes(e);
      e.imported?.traverse?.((o: any) => {
        if (!o.isMesh || !o.geometry) return;
        geoms.add(o.geometry);
        if (e.holder?.visible && o.visible !== false) {
          mainDraws++;
          const idx = o.geometry.index, pos = o.geometry.attributes?.position;
          mainTriangles += Math.round((idx ? idx.count : pos?.count ?? 0) / 3);
        }
      });
      if (e.standIn?.object) {
        e.standIn.object.traverse?.((so: any) => {
          if (so.isMesh && so.geometry) geoms.add(so.geometry);
        });
      }
    }

    if (glRes?.tags && glRes?.sizes?.buffer && geoms.size > 0) {
      for (const [buf, token] of glRes.tags.entries()) {
        if (token instanceof WeakRef) {
          const gm = token.deref();
          if (gm && geoms.has(gm)) {
            const sz = glRes.sizes.buffer.get(buf);
            if (typeof sz === 'number') glBufBytes += sz;
          }
        }
      }
    }

    // Project 8 corners of the 28-house block onto normalized [0..1] viewport coordinates
    const cam = vm.cameraMap?.camera;
    const view = vm.host?.viewport?.();
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, hits = 0;
    if (cam?.project && view?.width > 0 && view?.height > 0) {
      const [wLng, sLat, eLng, nLat] = box;
      for (const lng of [wLng, (wLng + eLng) / 2, eLng]) {
        for (const lat of [sLat, (sLat + nLat) / 2, nLat]) {
          for (const z of [-1, 10, 21]) {
            const p = cam.project([lng, lat], z);
            if (p && p.depth > 0) {
              const nx = p.x / view.width, ny = p.y / view.height;
              if (nx < x0) x0 = nx; if (nx > x1) x1 = nx;
              if (ny < y0) y0 = ny; if (ny > y1) y1 = ny;
              hits++;
            }
          }
        }
      }
    }
    const screenBoxNorm: [number, number, number, number] | null = hits > 0
      ? [
          Math.max(0, Math.min(1, x0 - 0.025)),
          Math.max(0, Math.min(1, y0 - 0.025)),
          Math.max(0, Math.min(1, x1 + 0.025)),
          Math.max(0, Math.min(1, y1 + 0.025)),
        ]
      : null;

    return {
      residentIds,
      visibleIds,
      mainDraws,
      mainTriangles,
      levelGpuBytes: lvlBytes,
      glBufferBytes: glBufBytes,
      screenBoxNorm,
    };
  }, { ids: [...watchIds], box: [...TRIAL_BLOCK_LNG_LAT_BOX] });
}

async function composeComparisonPair(opts: {
  vp: CanalViewpoint;
  device: Device;
  fullImg: Buffer;
  farImg: Buffer;
  fullProbe: LiveModelProbe;
  farProbe: LiveModelProbe;
}): Promise<{ png: Buffer; cropMeanAbsDiff: number; cropChangedOver12Pct: number; blockCropPx: [number, number] }> {
  const { vp, device, fullImg, farImg, fullProbe, farProbe } = opts;
  const meta = await sharp(fullImg).metadata();
  const imgW = meta.width!, imgH = meta.height!;

  // Compute block crop region in image pixels
  const norm = fullProbe.screenBoxNorm ?? farProbe.screenBoxNorm ?? [0.3, 0.3, 0.7, 0.7];
  let cx0 = Math.floor(norm[0] * imgW), cy0 = Math.floor(norm[1] * imgH);
  let cx1 = Math.ceil(norm[2] * imgW), cy1 = Math.ceil(norm[3] * imgH);
  // Ensure at least 140x110 px crop window for clear context
  if (cx1 - cx0 < 160) {
    const mid = (cx0 + cx1) >> 1;
    cx0 = Math.max(0, mid - 80);
    cx1 = Math.min(imgW, cx0 + 160);
  }
  if (cy1 - cy0 < 120) {
    const mid = (cy0 + cy1) >> 1;
    cy0 = Math.max(0, mid - 60);
    cy1 = Math.min(imgH, cy0 + 120);
  }
  const cw = Math.max(32, Math.min(imgW - cx0, cx1 - cx0));
  const ch = Math.max(32, Math.min(imgH - cy0, cy1 - cy0));

  const fullCropRaw = await sharp(fullImg).extract({ left: cx0, top: cy0, width: cw, height: ch }).removeAlpha().raw().toBuffer();
  const farCropRaw = await sharp(farImg).extract({ left: cx0, top: cy0, width: cw, height: ch }).removeAlpha().raw().toBuffer();

  let absSum = 0, over12 = 0;
  const nPix = cw * ch;
  for (let i = 0; i < nPix; i++) {
    const dr = Math.abs(fullCropRaw[i * 3] - farCropRaw[i * 3]);
    const dg = Math.abs(fullCropRaw[i * 3 + 1] - farCropRaw[i * 3 + 1]);
    const db = Math.abs(fullCropRaw[i * 3 + 2] - farCropRaw[i * 3 + 2]);
    const m = (dr + dg + db) / 3;
    absSum += m;
    if (m > 12) over12++;
  }
  const cropMeanAbsDiff = +(absSum / Math.max(1, nPix)).toFixed(2);
  const cropChangedOver12Pct = +((over12 * 100) / Math.max(1, nPix)).toFixed(2);

  // Target display tile width per side so both desktop (16:10) and phone (390x844 portrait) read crisply side-by-side
  const sideW = device === 'desktop' ? 960 : 540;
  const sideH = Math.round((imgH * sideW) / imgW);
  const gap = 12;
  const pad = 16;
  const headerH = 66;
  const subHeaderH = 34;

  // Magnified inset crop scaled up cleanly with nearest/lanczos to fill `sideW` width (capped at 420 px height)
  const zoomScale = Math.min(4.0, Math.min(sideW / cw, 380 / ch));
  const zoomW = Math.max(120, Math.round(cw * zoomScale));
  const zoomH = Math.max(90, Math.round(ch * zoomScale));

  // Draw subtle cyan crop indicator rectangle on the full-frame views so viewer sees exact location of the 28-house block
  const rx = Math.round((cx0 * sideW) / imgW), ry = Math.round((cy0 * sideH) / imgH);
  const rw = Math.max(12, Math.round((cw * sideW) / imgW)), rh = Math.max(12, Math.round((ch * sideH) / imgH));
  const boxOverlay = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${sideW}" height="${sideH}">` +
      `<rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="none" stroke="#ffd21f" stroke-width="2" stroke-dasharray="6,4"/>` +
    `</svg>`,
  );

  const fullResized = await sharp(fullImg).resize(sideW, sideH).composite([{ input: boxOverlay, left: 0, top: 0 }]).png().toBuffer();
  const farResized = await sharp(farImg).resize(sideW, sideH).composite([{ input: boxOverlay, left: 0, top: 0 }]).png().toBuffer();

  const fullZoom = await sharp(fullImg)
    .extract({ left: cx0, top: cy0, width: cw, height: ch })
    .resize(zoomW, zoomH, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();
  const farZoom = await sharp(farImg)
    .extract({ left: cx0, top: cy0, width: cw, height: ch })
    .resize(zoomW, zoomH, { kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();

  const totalW = pad * 2 + sideW * 2 + gap;
  const totalH = pad + headerH + subHeaderH + sideH + 14 + subHeaderH + zoomH + pad;

  const title = `${vp.canal} — ${vp.distanceM} m (${device.toUpperCase()}, actual ${vp.actualBoxDistM} m) | at=${vp.lat.toFixed(6)},${vp.lng.toFixed(6)},${vp.heading.toFixed(1)}`;
  const subTitle = `28-house block crop (${cw}x${ch} px): mean RGB diff = ${cropMeanAbsDiff}/255, pixels >12/255 = ${cropChangedOver12Pct}%`;

  const fullCaption = `FULL MODEL (?blockBake=0): ${fullProbe.visibleIds.length} models, ${fullProbe.mainDraws} draws, ${fullProbe.mainTriangles.toLocaleString()} tris, ${(fullProbe.glBufferBytes / 1024).toFixed(1)} KiB GL (${(fullProbe.levelGpuBytes / 1024).toFixed(1)} KiB level)`;
  const farCaption = `FAR VERSION (?blockBake=1): ${farProbe.visibleIds.length} block, ${farProbe.mainDraws} draw, ${farProbe.mainTriangles.toLocaleString()} tris, ${(farProbe.glBufferBytes / 1024).toFixed(1)} KiB GL (${(farProbe.levelGpuBytes / 1024).toFixed(1)} KiB level)`;

  const headerSvg = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}">` +
      `<rect width="100%" height="100%" fill="#141619"/>` +
      `<text x="${pad}" y="${pad + 24}" font-family="sans-serif" font-size="20" font-weight="bold" fill="#ffffff">${escapeXml(title)}</text>` +
      `<text x="${pad}" y="${pad + 48}" font-family="sans-serif" font-size="14" fill="#b8c0c8">${escapeXml(subTitle)}</text>` +
      // Full vs Far column banners
      `<rect x="${pad}" y="${pad + headerH}" width="${sideW}" height="${subHeaderH - 4}" rx="4" fill="#232830"/>` +
      `<text x="${pad + 10}" y="${pad + headerH + 20}" font-family="sans-serif" font-size="13" font-weight="bold" fill="#90caf9">${escapeXml(fullCaption)}</text>` +
      `<rect x="${pad + sideW + gap}" y="${pad + headerH}" width="${sideW}" height="${subHeaderH - 4}" rx="4" fill="#232830"/>` +
      `<text x="${pad + sideW + gap + 10}" y="${pad + headerH + 20}" font-family="sans-serif" font-size="13" font-weight="bold" fill="#a5d6a7">${escapeXml(farCaption)}</text>` +
      // Zoomed block inset banners
      `<rect x="${pad}" y="${pad + headerH + subHeaderH + sideH + 14}" width="${sideW}" height="${subHeaderH - 4}" rx="4" fill="#232830"/>` +
      `<text x="${pad + 10}" y="${pad + headerH + subHeaderH + sideH + 34}" font-family="sans-serif" font-size="13" font-weight="bold" fill="#ffd21f">${escapeXml(`FULL MODEL — ${zoomScale.toFixed(1)}x Block Crop (${cw}x${ch} device px)`)}</text>` +
      `<rect x="${pad + sideW + gap}" y="${pad + headerH + subHeaderH + sideH + 14}" width="${sideW}" height="${subHeaderH - 4}" rx="4" fill="#232830"/>` +
      `<text x="${pad + sideW + gap + 10}" y="${pad + headerH + subHeaderH + sideH + 34}" font-family="sans-serif" font-size="13" font-weight="bold" fill="#ffd21f">${escapeXml(`FAR VERSION — ${zoomScale.toFixed(1)}x Block Crop (${cw}x${ch} device px)`)}</text>` +
    `</svg>`,
  );

  const zoomTop = pad + headerH + subHeaderH + sideH + 14 + subHeaderH;
  const fullZoomLeft = pad + Math.floor((sideW - zoomW) / 2);
  const farZoomLeft = pad + sideW + gap + Math.floor((sideW - zoomW) / 2);

  const png = await sharp(headerSvg)
    .composite([
      { input: fullResized, left: pad, top: pad + headerH + subHeaderH },
      { input: farResized, left: pad + sideW + gap, top: pad + headerH + subHeaderH },
      { input: fullZoom, left: fullZoomLeft, top: zoomTop },
      { input: farZoom, left: farZoomLeft, top: zoomTop },
    ])
    .png()
    .toBuffer();

  return { png, cropMeanAbsDiff, cropChangedOver12Pct, blockCropPx: [cw, ch] };
}

async function main(): Promise<void> {
  const arg = (name: string, fallback: string) => {
    const f = process.argv.find(a => a.startsWith(`--${name}=`));
    return f ? f.slice(name.length + 3) : fallback;
  };
  const outDir = path.resolve(
    arg('out', '/Users/blackmad/.gemini/antigravity/brain/8dcd80b7-fd20-4231-8c36-aa5e5c2081d1/comparisons'),
  );
  const onlyDistances = arg('distances', '')
    .split(',')
    .map(Number)
    .filter(n => Number.isFinite(n) && n > 0);
  const devices = (arg('devices', 'desktop,phone').split(',') as Device[]).filter(d => d === 'desktop' || d === 'phone');

  const viewpoints = onlyDistances.length
    ? COMPARISON_VIEWPOINTS.filter(v => onlyDistances.includes(v.distanceM))
    : [...COMPARISON_VIEWPOINTS];

  fs.mkdirSync(outDir, { recursive: true });

  const browser = await launchBrowser();
  const shots = new Map<string, { shot: Shot; probe: LiveModelProbe }>();

  try {
    // Run (device, variant) jobs with concurrency 2 so Metal GPU renders settle cleanly and deterministically
    const jobs: { device: Device; variant: Variant }[] = [];
    for (const device of devices) {
      for (const variant of ['full', 'far'] as const) {
        jobs.push({ device, variant });
      }
    }

    const queue = [...jobs];
    await Promise.all(
      Array.from({ length: Math.min(2, queue.length) }, async () => {
        while (queue.length) {
          const job = queue.shift()!;
          const site = await serveSite(ROOT);
          let ride: Ride | null = null;
          try {
            ride = await Ride.open(
              browser,
              {
                site,
                device: job.device,
                cam: 'fps',
                query: QUERIES[job.variant],
                hud: false,
                free: true,
                tap: null,
                boat: false,
                timeoutMs: 180_000,
              },
              viewpoints[0],
            );
            const page = (ride as unknown as { page: Page }).page;
            const watchIds = job.variant === 'full' ? TRIAL_BLOCK_COVERED_IDS : [TRIAL_FAR_BLOCK_ID];

            // Clear any random startup route ribbon on the ground so foreground route arrows never differ between Full and Far shots.
            await page.evaluate(() => {
              const g = (window as any).canalRecallGame;
              if (!g) return;
              g.routePath = [];
              g.routeDest = null;
              g.vectorMap?._ownGround?.setRoute?.(null);
              g.vectorMap?.requestRender?.();
            });

            // On the Full Model reference side, bypass CameraMap.visibleBounds()'s ~510 m cam=fps horizon step
            // for the 7 target models so all 7 Full Models stay drawn (`holder.visible = true`) at 600 m too!
            if (job.variant === 'full') {
              await page.evaluate(ids => {
                const sl = (window as any).canalRecallGame?.vectorMap?._signatureLandmarks;
                if (!sl) return;
                const set = new Set<string>(ids);
                const origNearby = sl._nearby.bind(sl);
                sl._nearby = (spec: any, anchor?: any, bounds?: any) => {
                  if (spec && set.has(spec.id)) return true;
                  return origNearby(spec, anchor, bounds);
                };
              }, [...TRIAL_BLOCK_COVERED_IDS]);
            }

            for (const vp of viewpoints) {
              const shot = await ride.shoot(vp);
              if (shot.problems.length) {
                throw new Error(`Unsettled frame (${job.device} ${job.variant} ${vp.name}): DO NOT USE: ${shot.problems.join('; ')}`);
              }
              const probe = await inspectPageState(page, watchIds);
              const expectedVisible = job.variant === 'full' ? 7 : 1;
              if (probe.visibleIds.length !== expectedVisible) {
                throw new Error(`Expected ${expectedVisible} visible models on ${job.device} ${job.variant} ${vp.name}, got ${probe.visibleIds.length}`);
              }
              shots.set(`${vp.name}|${job.device}|${job.variant}`, { shot, probe });
              console.log(
                `[shot] ${vp.name.padEnd(18)} ${job.device.padEnd(8)} ${job.variant.padEnd(5)} ` +
                  `${shot.seconds.toFixed(1)}s | visible=${probe.visibleIds.length} draws=${probe.mainDraws} tris=${probe.mainTriangles} ` +
                  `lvlGpu=${(probe.levelGpuBytes / 1024).toFixed(1)}KiB glBuf=${(probe.glBufferBytes / 1024).toFixed(1)}KiB`,
              );
            }
          } finally {
            await ride?.close();
            site.close();
          }
        }
      }),
    );
  } finally {
    await browser.close();
  }

  const metricsRows: any[] = [];
  for (const device of devices) {
    for (const canal of ['Singel', 'Herengracht'] as const) {
      const overviewRows: Tile[][] = [];
      for (const vp of viewpoints.filter(v => v.canal === canal)) {
        const fullEntry = shots.get(`${vp.name}|${device}|full`)!;
        const farEntry = shots.get(`${vp.name}|${device}|far`)!;

        const pair = await composeComparisonPair({
          vp,
          device,
          fullImg: fullEntry.shot.image,
          farImg: farEntry.shot.image,
          fullProbe: fullEntry.probe,
          farProbe: farEntry.probe,
        });

        const pairPath = path.join(outDir, `${vp.name}-${device}.png`);
        fs.writeFileSync(pairPath, pair.png);

        overviewRows.push([
          {
            image: fullEntry.shot.image,
            caption: `Full Model (${vp.canal} ${vp.distanceM} m, ${device}) — ${fullEntry.probe.mainTriangles.toLocaleString()} tris, ${(fullEntry.probe.glBufferBytes / 1024).toFixed(1)} KiB GL`,
          },
          {
            image: farEntry.shot.image,
            caption: `Far Version (${vp.canal} ${vp.distanceM} m, ${device}) — ${farEntry.probe.mainTriangles.toLocaleString()} tris, ${(farEntry.probe.glBufferBytes / 1024).toFixed(1)} KiB GL (diff ${pair.cropMeanAbsDiff}/255)`,
          },
        ]);

        metricsRows.push({
          name: vp.name,
          canal: vp.canal,
          distanceM: vp.distanceM,
          actualBoxDistM: vp.actualBoxDistM,
          pose: { lat: vp.lat, lng: vp.lng, heading: vp.heading },
          device,
          pairImage: pairPath,
          blockCropDevicePx: pair.blockCropPx,
          cropMeanAbsRgbDiff: pair.cropMeanAbsDiff,
          cropChangedOver12Pct: pair.cropChangedOver12Pct,
          full: fullEntry.probe,
          far: farEntry.probe,
        });
      }

      if (overviewRows.length) {
        const overviewPath = path.join(outDir, `sheet-${canal.toLowerCase()}-${device}.jpg`);
        fs.writeFileSync(overviewPath, await sheet(overviewRows, 460));
        console.log(`[sheet] Wrote ${overviewPath}`);
      }
    }
  }

  const metricsPath = path.join(outDir, 'comparison-metrics.json');
  fs.writeFileSync(metricsPath, JSON.stringify({ generatedAt: new Date().toISOString(), rows: metricsRows }, null, 2) + '\n');
  console.log(`\nWrote ${metricsRows.length} side-by-side comparison images and ${metricsPath}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
