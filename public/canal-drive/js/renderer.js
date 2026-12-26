// ============================================================
// RENDERER
// ============================================================
class Renderer {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.trackCanvas = null;
    this.trackBounds = null;
  }

  preRenderTrack(track) {
    if (!track) return;
    // RoadNetwork handles its own pre-rendering
    if (track.isOpenTrack) {
      this.trackCanvas = null;
      this.trackBounds = track.getBounds();
      this.renderScale = 1;
      return;
    }
    this.renderScale = 1;

    const bounds = track.getBounds();
    this.trackBounds = bounds;
    const w = bounds.maxX - bounds.minX;
    const h = bounds.maxY - bounds.minY;

    // Cap canvas size to avoid memory issues (same safeguard as road-network)
    let scale = 1;
    if (w > MAX_CANVAS_DIM || h > MAX_CANVAS_DIM) {
      scale = MAX_CANVAS_DIM / Math.max(w, h);
    }
    this.renderScale = scale;

    this.trackCanvas = document.createElement('canvas');
    this.trackCanvas.width = Math.ceil(w * scale);
    this.trackCanvas.height = Math.ceil(h * scale);
    const tc = this.trackCanvas.getContext('2d');
    tc.scale(scale, scale);
    tc.translate(-bounds.minX, -bounds.minY);

    // grass pattern
    tc.fillStyle = COLORS.grass;
    tc.fillRect(bounds.minX, bounds.minY, w, h);
    tc.fillStyle = COLORS.grassDark;
    for (let y = bounds.minY; y < bounds.maxY; y += GRASS_STRIPE_HEIGHT) {
      tc.fillRect(bounds.minX, y, w, GRASS_STRIPE_HEIGHT / 2);
    }

    // road surface
    tc.beginPath();
    const lb = track.leftBoundary, rb = track.rightBoundary;
    tc.moveTo(lb[0].x, lb[0].y);
    for (let i = 1; i < TRACK_SAMPLES; i++) tc.lineTo(lb[i].x, lb[i].y);
    for (let i = TRACK_SAMPLES - 1; i >= 0; i--) tc.lineTo(rb[i].x, rb[i].y);
    tc.closePath();
    tc.fillStyle = COLORS.road;
    tc.fill();

    // road detail - lighter center
    tc.beginPath();
    for (let i = 0; i < TRACK_SAMPLES; i++) {
      const p = track.points[i], n = track.normals[i], w2 = track.widths[i] * 0.7;
      const lx = p.x + n.x * w2, ly = p.y + n.y * w2;
      if (i === 0) tc.moveTo(lx, ly); else tc.lineTo(lx, ly);
    }
    for (let i = TRACK_SAMPLES - 1; i >= 0; i--) {
      const p = track.points[i], n = track.normals[i], w2 = track.widths[i] * 0.7;
      tc.lineTo(p.x - n.x * w2, p.y - n.y * w2);
    }
    tc.closePath();
    tc.fillStyle = COLORS.roadLight;
    tc.fill();

    // curbs (outer edge)
    for (let side = 0; side < 2; side++) {
      const boundary = side === 0 ? track.leftBoundary : track.rightBoundary;
      for (let i = 0; i < TRACK_SAMPLES; i += CURB_SEGMENT_STEP) {
        const i2 = Math.min(i + CURB_SEGMENT_STEP, TRACK_SAMPLES - 1);
        const color = (Math.floor(i / CURB_SEGMENT_STEP) % 2 === 0) ? COLORS.curb1 : COLORS.curb2;
        tc.beginPath();
        const p1 = boundary[i], p2 = boundary[i2];
        const n1 = track.normals[i], n2 = track.normals[i2];
        const sign = side === 0 ? -1 : 1;
        const cw = CURB_VISUAL_WIDTH;
        tc.moveTo(p1.x, p1.y);
        tc.lineTo(p2.x, p2.y);
        tc.lineTo(p2.x + n2.x * sign * cw, p2.y + n2.y * sign * cw);
        tc.lineTo(p1.x + n1.x * sign * cw, p1.y + n1.y * sign * cw);
        tc.closePath();
        tc.fillStyle = color;
        tc.fill();
      }
    }

    // center dashed line
    tc.strokeStyle = 'rgba(255,255,255,0.3)';
    tc.lineWidth = 2;
    tc.setLineDash([20, 20]);
    tc.beginPath();
    for (let i = 0; i < TRACK_SAMPLES; i++) {
      const p = track.points[i];
      if (i === 0) tc.moveTo(p.x, p.y); else tc.lineTo(p.x, p.y);
    }
    tc.closePath();
    tc.stroke();
    tc.setLineDash([]);

    // edge lines
    tc.strokeStyle = 'rgba(255,255,255,0.5)';
    tc.lineWidth = 2;
    for (let side = 0; side < 2; side++) {
      const boundary = side === 0 ? track.leftBoundary : track.rightBoundary;
      tc.beginPath();
      for (let i = 0; i < TRACK_SAMPLES; i++) {
        const p = boundary[i];
        if (i === 0) tc.moveTo(p.x, p.y); else tc.lineTo(p.x, p.y);
      }
      tc.closePath();
      tc.stroke();
    }

    // start/finish line
    const sfP = track.points[0], sfN = track.normals[0], sfW = track.widths[0];
    tc.save();
    tc.translate(sfP.x, sfP.y);
    tc.rotate(Math.atan2(sfN.y, sfN.x));
    const sfSize = 8;
    for (let row = -Math.floor(sfW / sfSize); row <= Math.floor(sfW / sfSize); row++) {
      for (let col = -1; col <= 1; col++) {
        tc.fillStyle = (row + col) % 2 === 0 ? '#FFF' : '#222';
        tc.fillRect(col * sfSize, row * sfSize, sfSize, sfSize);
      }
    }
    tc.restore();
  }

  drawTrack(camera, track) {
    if (!track) return;
    if (track.isOpenTrack && track.segments) {
      // The vector basemap already draws the actual water geometry. Painting
      // wide OSM centerlines here duplicated it and could never match banks.
      this._drawDestination(camera, track);
      return;
    }
    if (!this.trackCanvas || !this.trackBounds) return;
    const ctx = this.ctx;
    const b = this.trackBounds;
    const z = camera.zoom || 1;
    const sx = (b.minX - camera.x) * z + CANVAS_W/2;
    const sy = (b.minY - camera.y) * z + CANVAS_H/2;
    const dw = (b.maxX - b.minX) * z;
    const dh = (b.maxY - b.minY) * z;
    ctx.drawImage(this.trackCanvas, sx, sy, dw, dh);

    // Names stay hidden during recall play. The spatial lookup still supplies
    // the prompt when the player enters a differently named waterway.
  }

  _drawDestination(camera, track) {
    // First-person camera (engine/ownWorldView.ts sets this while racing): at eye level the pin reads as an address sign.
    if (window.__canalRecallFpsHidePin) { this.destinationPillRect = { x: -9999, y: -9999, width: 0, height: 0 }; return; }
    const ctx = this.ctx;
    const destination = camera.worldToScreen(track.finishPoint.x, track.finishPoint.y);
    // Behind the eye (first person) the projection mirrors into the view (game/offView.ts, feedback 6297869b).
    if (destination.offView && !offViewDrawn()) { this.destinationPillRect = { x: -9999, y: -9999, width: 0, height: 0 }; return; }
    // Pin and pill, in canvas px, so map labels keep clear of them.
    ctx.save();
    ctx.translate(destination.x, destination.y);
    const surface = window.CanalRecallUi.hudSurface;
    // The same paper tag as game/mapMarker.ts.
    const pinLabel = window.CanalI18n ? window.CanalI18n.t('hud.destination') : 'Destination';
    ctx.font = `600 14px ${surface.fontUi}`;
    const pillWidth = Math.ceil(ctx.measureText(pinLabel).width) + 22;
    this.destinationPillRect = { x: destination.x - pillWidth / 2, y: destination.y - 20, width: pillWidth, height: 70 };
    ctx.fillStyle = surface.cardSolid;
    roundRect(ctx, -pillWidth / 2, 20, pillWidth, 30, 6);
    ctx.fill();
    ctx.fillStyle = surface.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pinLabel, 0, 35.5);
    ctx.fillStyle = surface.arrow;
    ctx.strokeStyle = surface.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.bezierCurveTo(-4, 9, -12, 1, -12, -7);
    ctx.arc(0, -7, 12, Math.PI, 0);
    ctx.bezierCurveTo(12, 1, 4, 9, 0, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#071E2B';
    ctx.beginPath();
    ctx.arc(0, -7, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawQuestionFeature(camera, track, featureName, segmentIndex, pointIndex, time) {
    if (!featureName || !track || !track.segments) return;
    const seed = track.segments[segmentIndex];
    if (!seed || seed.name !== featureName || !seed.points || seed.points.length < 2) return;
    // One line per corridor, not one per carriageway and cycle track. This
    // draws every frame, so the collapsed corridor is kept per seed.
    const cache = this._questionFeatureCache;
    let segments = cache && cache.track === track && cache.seed === seed ? cache.segments : null;
    if (!segments) {
      const connected = track.getConnectedNamedSegments ? track.getConnectedNamedSegments(segmentIndex) : [seed];
      const collapse = window.CanalRecallStreets && window.CanalRecallStreets.collapseParallelFragments;
      segments = collapse ? collapse(connected, seed).map(points => ({ points })) : connected;
      this._questionFeatureCache = { track, seed, segments };
    }
    const ctx = this.ctx;
    const pulse = 0.5 + 0.5 * Math.sin(time * 5);
    // Highlight the full connected feature, including OSM fragments split at
    // bridges, without pulling in disconnected same-name waterways elsewhere.
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const segment of segments) {
      const points = segment.points;
      if (!points || points.length < 2) continue;
      ctx.beginPath();
      // A line breaks where it passes behind the eye (first person): a mirrored vertex streaks across the sky.
      tracePath(ctx, points.map(p => camera.worldToScreen(p.x, p.y)));
      ctx.strokeStyle = `rgba(250,204,21,${0.72 + pulse * 0.25})`;
      ctx.lineWidth = 22 + pulse * 6;
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${0.9 + pulse * 0.1})`;
      ctx.lineWidth = 11 + pulse * 2;
      ctx.stroke();
      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 6;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSkidMarks(particles, camera) {
    const ctx = this.ctx;
    const z = camera.zoom || 1;
    const sz = 2 * z;
    for (const sm of particles.skidMarks) {
      if (sm.alpha <= 0) continue; // Skip fully faded marks (circular buffer keeps them)
      const s = camera.worldToScreen(sm.x, sm.y);
      ctx.fillStyle = `rgba(30,30,30,${clamp(sm.alpha, 0, 0.6)})`;
      ctx.fillRect(s.x - sz, s.y - sz, sz * 2, sz * 2);
    }
  }

  // The two bottom-band cards. Everything measurable about them — wrapping,
  // elision, the shrink-to-fit name, the card's own height — is decided by
  // src/canalRecall/noticeCards.ts and arrives here as `card`. This half only
  // puts it on the canvas, in order.
  // Paper, like every other card. This was the last dark-and-gold surface: a
  // navy panel with yellow rules sitting under a HUD made of cream cards.
  drawLandmarkCard(ctx, card, x, y, image) {
    const surface = window.CanalRecallUi.hudSurface;
    ctx.save();
    ctx.shadowColor = surface.shadow;
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = surface.cardSolid;
    roundRect(ctx, x, y, card.width, card.height, 12);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = surface.border;
    ctx.lineWidth = 1;
    roundRect(ctx, x, y, card.width, card.height, 12);
    ctx.stroke();

    if (image) {
      const ix = x + 12, iy = y + 12; // IMAGE_INSET in noticeCards.ts
      ctx.save();
      roundRect(ctx, ix, iy, card.imageWidth, card.imageHeight, 6);
      ctx.clip();
      const crop = window.CanalRecallCards.coverCrop(
        image.naturalWidth, image.naturalHeight, card.imageWidth, card.imageHeight);
      ctx.drawImage(image, crop.sx, crop.sy, crop.sw, crop.sh, ix, iy, card.imageWidth, card.imageHeight);
      ctx.restore();
    }

    // Ink on the paper plate. The kinds stay visually distinct — the category
    // and the kind of fact are different axes and must not read as one label —
    // but only the category gets copper; the rest are ink tints. "More" is not
    // a chip at all: it is the card's action, drawn as a copper text link at
    // the header's right end (a "+ MORE" pill beside STREET read as a second
    // tag, user report 2026-10-02).
    const badgeColors = {
      category: ['rgba(180,104,44,.14)', '#8a4a18'],
      lang: ['rgba(31,28,23,.07)', '#5f584d'],
      article: ['rgba(31,28,23,.07)', '#5f584d'],
      fact: ['rgba(31,28,23,.07)', '#5f584d'],
    };
    // Every vertical position comes from `measureLandmarkCard`, so the plate
    // height and what is drawn on it cannot drift apart.
    ctx.font = `700 11px ${surface.fontMono}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    // Centre the capitals, not the em box, in the pill: the labels are all
    // caps, and a fixed baseline sat them visibly off-centre (user report
    // 2026-09-28). Measured, because the mono webfont's cap height is not a
    // fixed fraction of 11 px across fallbacks.
    // Snapped to device pixels. The HUD canvas is scaled (1.125 on a 1440 px
    // window, more on others), so a baseline on a half device pixel, which
    // WebKit rounds down and Chrome does not, put the capitals visibly low in
    // Safari (user reports 2026-09-28, 2026-10-01). The pill and the baseline
    // are placed in device space, with the air split evenly.
    const transform = ctx.getTransform();
    const scaleY = transform.d || 1;
    const toDevice = v => Math.round(v * scaleY + transform.f);
    const fromDevice = v => (v - transform.f) / scaleY;
    const pillTopDevice = toDevice(y + card.headerTop);
    const pillBottomDevice = toDevice(y + card.headerTop + card.badgeHeight);
    const capDevice = Math.round((ctx.measureText('M').actualBoundingBoxAscent || 8) * scaleY);
    const pillTop = fromDevice(pillTopDevice), pillHeight = fromDevice(pillBottomDevice) - pillTop;
    const badgeBaseline = fromDevice(pillTopDevice + Math.round((pillBottomDevice - pillTopDevice + capDevice) / 2));
    for (const badge of card.badges) {
      if (badge.kind === 'more') {
        ctx.fillStyle = '#8a4a18';
        ctx.fillText(badge.label, x + badge.x, badgeBaseline);
        continue;
      }
      const [fill, ink] = badgeColors[badge.kind];
      ctx.fillStyle = fill;
      roundRect(ctx, x + badge.x, pillTop, badge.width, pillHeight, 3);
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.fillText(badge.label, x + badge.x + 5, badgeBaseline);
    }

    ctx.fillStyle = surface.ink;
    ctx.font = `800 16px ${surface.fontPlaque}`;
    let nameBaseline = y + card.nameBaseline;
    if (card.headerInline) {
      // Beside the chips the name's capitals share the pill's centre line.
      const nameCapDevice = Math.round((ctx.measureText('M').actualBoundingBoxAscent || 12) * scaleY);
      nameBaseline = fromDevice(Math.round((pillTopDevice + pillBottomDevice + nameCapDevice) / 2));
    }
    ctx.fillText(card.displayName.toUpperCase(), x + card.nameX, nameBaseline);

    // The close "×": cards stay up until closed or replaced (user request
    // 2026-10-03), so the way to put one away is drawn on every card.
    if (card.close) {
      const c = card.close, inset = 3.5;
      ctx.save();
      ctx.strokeStyle = surface.inkMuted;
      ctx.lineWidth = 1.75;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + c.x + inset, y + c.y + inset);
      ctx.lineTo(x + c.x + c.width - inset, y + c.y + c.height - inset);
      ctx.moveTo(x + c.x + c.width - inset, y + c.y + inset);
      ctx.lineTo(x + c.x + inset, y + c.y + c.height - inset);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = surface.inkMuted;
    ctx.font = `500 11px ${surface.fontUi}`;
    let textY = y + card.bodyBaseline;
    for (const line of card.lines) {
      ctx.fillText(line, x + card.textLeft, textY);
      textY += card.lineStep;
    }
  }

  drawPostcard(ctx, card, x, y, image) {
    ctx.save();
    ctx.beginPath();
    roundRect(ctx, x, y, card.width, card.height, 8);
    ctx.clip();

    ctx.fillStyle = window.CanalRecallUi.hudSurface.cardSolid;
    ctx.fillRect(x, y, card.width, card.height);
    if (image) {
      const photoW = card.photoWidth;
      const crop = window.CanalRecallCards.coverCrop(
        image.naturalWidth, image.naturalHeight, photoW, card.height);
      ctx.drawImage(image, crop.sx, crop.sy, crop.sw, crop.sh, x, y, photoW, card.height);
      // Fade inside the photo into the cream card — never past the photo edge,
      // and never into a leftover band under the name.
      const fade = 48;
      const shade = ctx.createLinearGradient(x + photoW - fade, 0, x + photoW, 0);
      shade.addColorStop(0, 'rgba(251,248,242,0)');
      shade.addColorStop(1, window.CanalRecallUi.hudSurface.cardSolid);
      ctx.fillStyle = shade;
      ctx.fillRect(x + photoW - fade, y, fade, card.height);
    } else {
      ctx.fillStyle = window.CanalRecallUi.hudSurface.accent;
      ctx.fillRect(x, y, 5, card.height);
    }

    const surface = window.CanalRecallUi.hudSurface;
    const textX = x + card.textLeft;
    ctx.textAlign = 'left';
    ctx.fillStyle = surface.accent;
    ctx.font = `700 11px ${surface.fontPlaque}`;
    ctx.fillText(card.heading.toUpperCase(), textX, y + 27);
    ctx.fillStyle = surface.ink;
    ctx.font = `800 ${card.nameFontSize}px ${surface.fontPlaque}`;
    ctx.fillText(card.name.toUpperCase(), textX, y + (card.nameBaseline ?? 58));
    ctx.fillStyle = surface.inkMuted;
    ctx.font = `500 12px ${surface.fontUi}`;
    ctx.fillText(card.caption, textX, y + (card.captionBaseline ?? 80));
    ctx.restore();

    ctx.strokeStyle = surface.border;
    ctx.lineWidth = 1;
    roundRect(ctx, x, y, card.width, card.height, 8);
    ctx.stroke();
  }

  drawPlayerPulse(car, camera, time) {
    const ctx = this.ctx;
    const s = camera.worldToScreen(car.x, car.y);
    const z = camera.zoom || 1;
    // Pulsate between 70-110 world-pixels radius
    const pulse = 0.5 + 0.5 * Math.sin(time * 4);
    const radius = (70 + pulse * 40) * z;
    const alpha = 0.25 + pulse * 0.2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,215,0,${alpha})`;
    ctx.lineWidth = Math.max(1.5, 2.5 * z);
    ctx.stroke();
    // Inner glow
    ctx.beginPath();
    ctx.arc(s.x, s.y, radius * 0.7, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,215,0,${alpha * 0.4})`;
    ctx.lineWidth = Math.max(1, 1.5 * z);
    ctx.stroke();
  }

  drawParticles(particles, camera) {
    const ctx = this.ctx;
    const z = camera.zoom || 1;
    for (const p of particles.particles) {
      const s = camera.worldToScreen(p.x, p.y);
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      if (p.type === 'smoke') {
        ctx.fillStyle = `rgba(200,200,200,${alpha * 0.5})`;
      } else if (p.type === 'exhaust') {
        ctx.fillStyle = `rgba(80,80,80,${alpha * 0.4})`;
      } else {
        ctx.fillStyle = `rgba(139,90,43,${alpha * 0.6})`;
      }
      ctx.beginPath();
      ctx.arc(s.x, s.y, p.size * z, 0, Math.PI*2);
      ctx.fill();
    }
  }
}

// `?offViewPins=0`: points behind the eye are drawn (mirrored) as before (src/canalRecall/game/offView.ts).
function offViewDrawn() {
  try { return new URLSearchParams(location.search).get('offViewPins') === '0'; } catch (_) { return false; }
}
// moveTo/lineTo through canvas points, lifting the pen over points behind the eye (`offView`) unless offViewDrawn().
function tracePath(ctx, screens) {
  const skip = !offViewDrawn();
  let pen = false;
  for (const p of screens) {
    if (skip && p.offView) { pen = false; continue; }
    if (pen) ctx.lineTo(p.x, p.y); else { ctx.moveTo(p.x, p.y); pen = true; }
  }
}
