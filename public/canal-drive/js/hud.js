// ============================================================
// HUD
// ============================================================
// Canvas copy follows the language toggle: read at draw time rather than
// cached, so a card already on screen changes with the next frame.
const hudText = (key, params) => (window.CanalI18n ? window.CanalI18n.t(key, params) : key);

class HUD {
  constructor() {
    // Canvas text never triggers a web-font download, so ask for the HUD faces
    // up front; until they land the fallbacks in hudSurface draw.
    if (document.fonts && document.fonts.load) {
      for (const face of ['700 12px "JetBrains Mono"', '500 12px "JetBrains Mono"', '800 16px "Barlow Condensed"']) {
        document.fonts.load(face).catch(() => {});
      }
    }
    this._minimapCache = null;
    this._minimapTrack = null;
    this._time = 0; // game time in seconds, updated each frame
    // Placed by hudLayout once per frame; see setLayout. Every card reads its
    // rectangle from here rather than carrying constants written for 1280x720.
    this.layout = null;
    // Every card drawn on this frame and the one before, in canvas px. The map
    // label overlay keeps names out of them (a park name printed across the
    // RE-CENTER button, user 2026-10-16).
    this._cards = [];
    this.frameCards = [];
  }

  setTime(t) { this._time = t; }

  /** Start a frame's card list; the finished list of the last frame stays readable. */
  beginFrame() {
    this.frameCards = this._cards;
    this._cards = [];
  }

  /** Record a card's rectangle (canvas px) for label avoidance. */
  noteCard(rect) {
    if (!rect || !(rect.width > 0) || !(rect.height > 0)) return;
    this._cards.push({ x: rect.x, y: rect.y, width: rect.width, height: rect.height });
  }

  /** Cards of the last finished frame plus the one being drawn (a card that just appeared counts at once). */
  cardRects() { return this.frameCards.concat(this._cards); }

  /** The frame's HUD geometry, from the typed layout module. */
  setLayout(layout) { this.layout = layout; }

  _rect(name, fallback) { return this.layout?.[name] ?? fallback; }

  // One paper card, drawn the same way everywhere. The HUD used to hand-roll a
  // fill, a stroke and a radius per card, which is how it ended up with four
  // slightly different creams and three different corner radii.
  paperCard(ctx, rect, { solid = false, radius = 12 } = {}) {
    const theme = window.CanalRecallUi.hudSurface;
    this.noteCard(rect);
    ctx.save();
    ctx.shadowColor = theme.shadow;
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = solid ? theme.cardSolid : theme.card;
    roundRect(ctx, rect.x, rect.y, rect.width, rect.height, radius);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1;
    roundRect(ctx, rect.x, rect.y, rect.width, rect.height, radius);
    ctx.stroke();
  }


  /** Distance travelled. Speed used to lead this line, but the toy physics
   *  put a canal boat at 200+ km/h and a bike at 62 — a false number in a game
   *  whose promise is true geography, and speed is not what it teaches. */
  tripText(_speed, distancePx) {
    const kilometres = distancePx / PIXELS_PER_METER / 1000;
    return `${kilometres < 10 ? kilometres.toFixed(2) : kilometres.toFixed(1)} km`;
  }

  /** Screen-space heading to the finish, or null when close enough that an
   *  arrow would only point at the player's own feet. The destination card
   *  draws it; there is no separate arrow box any more. */
  finishDirection(playerX, playerY, finishX, finishY, camera) {
    const dx = finishX - playerX;
    const dy = finishY - playerY;
    if (Math.hypot(dx, dy) < FINISH_RADIUS * 2) return null;
    return Math.atan2(dy, dx) - (camera.rotation || 0);
  }

  _font(weight, size, family) {
    return `${weight} ${size}px ${family}`;
  }

  /** Fit `text` into `maxWidth`, trimming with an ellipsis. Clipping cut names
   *  mid-glyph; a trimmed name still reads as a name. */
  _fit(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let cut = text;
    while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
    return `${cut.trimEnd()}…`;
  }

  /** Always-on north rose. The north half is the one copper accent on the HUD;
   *  the south half is dim so the needle has a front. */
  drawCompass(ctx, camera) {
    const ui = window.CanalRecallUi;
    const surface = ui.hudSurface;
    const size = this.layout?.mode === 'compact'
      ? (ui.COMPASS_SIZE_COMPACT || 40)
      : (ui.COMPASS_SIZE_DESKTOP || 44);
    const fallback = { x: 15, y: CANVAS_H - 215 - 8 - size, width: size, height: size };
    const rect = this._rect('compass', fallback);
    this.paperCard(ctx, rect, { radius: Math.round(size / 2) });

    const cx = rect.x + rect.width / 2;
    const cy = rect.y + rect.height / 2;
    const radius = rect.width * 0.32;
    const angle = typeof ui.northScreenAngle === 'function'
      ? ui.northScreenAngle(camera.rotation || 0)
      : (-Math.PI / 2 - (camera.rotation || 0));

    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = surface.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(angle);
    ctx.fillStyle = surface.accent;
    ctx.beginPath();
    ctx.moveTo(radius + 1, 0);
    ctx.lineTo(-radius * 0.45, -radius * 0.42);
    ctx.lineTo(-radius * 0.18, 0);
    ctx.lineTo(-radius * 0.45, radius * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = surface.controlKnob;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.18, 0);
    ctx.lineTo(-radius * 0.45, -radius * 0.42);
    ctx.lineTo(-radius - 1, 0);
    ctx.lineTo(-radius * 0.45, radius * 0.42);
    ctx.closePath();
    ctx.fill();
    // "N" sits on the needle, inside the chip so a round card does not clip it.
    ctx.fillStyle = '#fbf8f2';
    ctx.font = this._font(800, Math.max(9, Math.round(size * 0.24)), surface.fontPlaque);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', radius * 0.5, 0);
    ctx.restore();
  }

  drawRouteLine(ctx, player, finish, camera, routePath) {
    const start = camera.worldToScreen(player.x, player.y);
    const end = camera.worldToScreen(finish.x, finish.y);
    ctx.save();
    ctx.strokeStyle = 'rgba(56,189,248,0.82)';
    ctx.lineWidth = 7;
    ctx.setLineDash([18, 12]);
    ctx.beginPath();
    // Behind the eye (first person) points project mirrored: the pen lifts there (renderer.js tracePath, offViewPins=0 off).
    if (routePath && routePath.length > 1) tracePath(ctx, routePath.map(p => camera.worldToScreen(p.x, p.y)));
    else tracePath(ctx, [start, end]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (!end.offView || offViewDrawn()) {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(end.x, end.y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Where you are going: arrow, name, distance, one row. The arrow used to
   *  have a card of its own beside this one, showing the same distance twice. */
  drawDestination(ctx, name, distancePx, expectedNovelty = null, arrowAngle = null, distanceText = null) {
    const surface = window.CanalRecallUi.hudSurface;
    const distance = distanceText || this._destinationDistance(distancePx);
    const rect = this._rect('destination', { x: CANVAS_W - 350, y: 15, width: 335, height: 48 });
    this.paperCard(ctx, rect);
    const compact = rect.height < 44;
    const midY = rect.y + rect.height / 2;
    const hasArrow = Number.isFinite(arrowAngle);
    let left = rect.x + 13;
    const right = rect.x + rect.width - 13;

    if (hasArrow) {
      const r = compact ? 10 : 12;
      const acx = left + r;
      this._finishArrow(ctx, acx, midY, r, arrowAngle);
      left = acx + r + 10;
    }

    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.font = this._font(700, compact ? 12 : 13, surface.fontMono);
    ctx.fillStyle = surface.accent;
    ctx.fillText(distance, right, midY + 1);
    let distanceLeft = right - ctx.measureText(distance).width;
    // On desktop the "% new" badge is a hover detail; a phone keeps it.
    const p = this.hoverPoint;
    const hovered = !!p && p.x >= rect.x && p.x <= rect.x + rect.width && p.y >= rect.y && p.y <= rect.y + rect.height;
    if (Number.isFinite(expectedNovelty) && (compact || hovered)) {
      const novelty = `${Math.round(expectedNovelty * 100)}% new  `;
      ctx.font = this._font(500, compact ? 10 : 11, surface.fontUi);
      ctx.fillStyle = surface.inkMuted;
      ctx.fillText(novelty, distanceLeft, midY + 1);
      distanceLeft -= ctx.measureText(novelty).width;
    }
    ctx.textAlign = 'left';
    ctx.font = this._font(700, compact ? 16 : 18, surface.fontPlaque);
    ctx.fillStyle = surface.ink;
    ctx.fillText(this._fit(ctx, (name || '').toUpperCase(), distanceLeft - left - 12), left, midY + 1);
    ctx.restore();
  }

  /** The copper finish arrow, centred on (cx, cy), `r` its half-length. */
  _finishArrow(ctx, cx, cy, r, angle) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const len = r * 0.95, wid = r * 0.55;
    ctx.fillStyle = window.CanalRecallUi.hudSurface.arrow;
    ctx.beginPath();
    ctx.moveTo(len, 0);
    ctx.lineTo(-len * 0.55, -wid);
    ctx.lineTo(-len * 0.25, 0);
    ctx.lineTo(-len * 0.55, wid);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _destinationDistance(distancePx) {
    const meters = Math.max(0, distancePx / PIXELS_PER_METER);
    // One km format with the landing (rideDistance.ts formatRideDistance, set as formatKm by the presentation runtime).
    if (meters >= 1000 && this.formatKm) return this.formatKm(meters / 1000);
    return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`;
  }

  drawStreetName(ctx, name) {
    if (!name) return;
    ctx.font = `700 13px ${window.CanalRecallUi.hudSurface.fontMono}`;
    ctx.textAlign = 'center';
    const tw = ctx.measureText(name).width;
    const pw = tw + 20, ph = 24;
    const x = CANVAS_W / 2, y = CANVAS_H - 55;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    roundRect(ctx, x - pw / 2, y - ph / 2, pw, ph, 5);
    ctx.fill();
    ctx.fillStyle = '#FFF';
    ctx.fillText(name, x, y + 1);
  }

  /** The plaque's street name as a blue enamel sign (enamelSign.ts): blue
   *  enamel is a place name, and a name you may see is a sign. While the name
   *  is the question the slot stays paper ("? ? ?"), and a right answer screws
   *  the sign on (`signRevealMs`, ms since the answer). Returns false when it
   *  drew nothing, so the caller draws the paper text. */
  _drawNameSign(ctx, { answerHidden, routeName, left, top, height, maxWidth, signRevealMs }) {
    const ui = window.CanalRecallUi;
    if (answerHidden || !routeName || !ui?.drawEnamelSign) return false;
    const layout = ui.enamelSignLayout((text, font) => { ctx.font = font; return ctx.measureText(text).width; },
      { x: left, top, height, maxWidth, text: routeName });
    ui.drawEnamelSign(ctx, layout, ui.signRevealPose(signRevealMs, !!this.reducedMotion));
    return true;
  }

  /** The one plaque on the left: where you are, then how you are doing.
   *
   *  This replaces two cards ("RECALL" score + "STREET" name) that sat in a
   *  stack with a kicker label each. The street is the thing you are trying to
   *  learn, so it is the headline; the neighbourhood, speed and odometer are
   *  one quiet line under it; the score is a third. The card is sized to its
   *  text and anchored at the layout's recall slot, so it is never taller than
   *  the recall + location slots the layout reserves for it. */
  drawPlaque(ctx, {
    routeName = '', neighborhood = '', answerHidden = false,
    correct = 0, attempts = 0, points = 0, streak = 0, gamey = true,
    trip = '', feedback = '', restrictionNote = '', destination = null,
    tally = null, signRevealMs = null,
  } = {}) {
    if (this.layout?.destinationInRecall) {
      this._drawMergedPlaque(ctx, {
        routeName, neighborhood, answerHidden, correct, attempts, points, streak, gamey,
        feedback, restrictionNote, destination, tally, signRevealMs,
      });
      return;
    }
    const surface = window.CanalRecallUi.hudSurface;
    const anchor = this._rect('recall', { x: 15, y: 15, width: 310, height: 43 });
    const slot = this._rect('location', null);
    const compact = this.layout?.mode === 'compact';
    const pad = 12;
    const nameSize = compact ? 19 : 21;
    const lineH = compact ? 15 : 16;
    const extraLines = (feedback ? 1 : 0) + (restrictionNote ? 1 : 0);
    const wanted = pad + nameSize + 4 + lineH + lineH + (extraLines * lineH) + pad - 2;
    const available = slot ? (slot.y + slot.height - anchor.y) : wanted;
    const rect = { x: anchor.x, y: anchor.y, width: anchor.width, height: Math.min(wanted, available) };
    this.paperCard(ctx, rect);

    const left = rect.x + pad + 1;
    const right = rect.x + rect.width - pad - 1;
    const inner = right - left;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // The name is withheld while it is the question; the HUD must never answer
    // it. Ellipsised, so a long street cannot run off a phone screen.
    let y = rect.y + pad + nameSize - 4;
    if (!this._drawNameSign(ctx, { answerHidden, routeName, left: left - 1, top: rect.y + pad - 4, height: nameSize + 6, maxWidth: inner + 2, signRevealMs })) {
      ctx.font = this._font(800, nameSize, surface.fontPlaque);
      ctx.fillStyle = surface.ink;
      const headline = answerHidden ? '? ? ?' : (routeName || '—');
      ctx.fillText(this._fit(ctx, headline.toUpperCase(), inner), left, y);
    }

    // Where and how fast, on one line. The neighbourhood yields to the trip
    // readout rather than the other way round: the numbers never move.
    y += lineH + 3;
    ctx.font = this._font(600, 11, surface.fontMono);
    ctx.fillStyle = surface.inkMuted;
    let tripWidth = 0;
    if (trip) {
      ctx.textAlign = 'right';
      ctx.fillText(trip, right, y);
      tripWidth = ctx.measureText(trip).width + 12;
      ctx.textAlign = 'left';
    }
    if (neighborhood) {
      ctx.font = this._font(500, 12, surface.fontUi);
      ctx.fillText(this._fit(ctx, neighborhood, inner - tripWidth), left, y);
    }

    // Score line. A streak, when there is one, takes the right-hand slot in
    // gold; it is the only number on the plaque that is allowed to shout.
    y += lineH;
    ctx.font = this._font(700, 12, surface.fontMono);
    ctx.fillStyle = surface.ink;
    // Free Ride has no score; it passes its own line (`tally`).
    ctx.fillText(tally ?? window.CanalRecallUi.scoreTally({ correct, attempts, points, gamey }), left, y);
    if (tally == null && gamey && streak >= 2) {
      const mult = (1 + 0.1 * Math.min(streak - 1, 9)).toFixed(1);
      ctx.textAlign = 'right';
      ctx.fillStyle = surface.accent;
      ctx.font = this._font(700, 11, surface.fontMono);
      ctx.fillText(hudText('hud.streak', { streak, mult }), right, y);
      ctx.textAlign = 'left';
    }

    // Real-world bike ban on a still-playable corridor — never names the street.
    if (restrictionNote) {
      y += lineH;
      ctx.font = this._font(600, 11, surface.fontUi);
      ctx.fillStyle = surface.accent;
      ctx.fillText(this._fit(ctx, restrictionNote, inner), left, y);
    }

    if (feedback) {
      y += lineH;
      ctx.font = this._font(500, 12, surface.fontUi);
      ctx.fillStyle = surface.inkMuted;
      ctx.fillText(this._fit(ctx, feedback, inner), left, y);
    }
    ctx.restore();
  }

  /** Portrait phone: the whole top chrome in one card.
   *
   *    WESTERSTRAAT                          ➤ 1.2 km
   *    Jordaan · 3 / 4 · 40 pts          to Rijksmuseum
   *
   *  The destination bar used to be a second full-width row under a
   *  three-line plaque, and the odometer and "% new" were a third distance on
   *  screen. A phone keeps the arrow, the distance left, and the name; the
   *  odometer and novelty stay on the roomier layouts. */
  _drawMergedPlaque(ctx, {
    routeName, neighborhood, answerHidden, correct, attempts, points, streak, gamey,
    feedback, restrictionNote, destination, tally: tallyOverride = null, signRevealMs = null,
  }) {
    const surface = window.CanalRecallUi.hudSurface;
    const rect = this._rect('recall', { x: 12, y: 12, width: CANVAS_W - 24, height: 56 });
    this.paperCard(ctx, rect);
    const pad = 12;
    const left = rect.x + pad + 1;
    const right = rect.x + rect.width - pad - 1;
    const inner = right - left;
    ctx.save();
    ctx.textBaseline = 'alphabetic';

    // Row 1: the street (withheld while it is the question), then the finish.
    let y = rect.y + pad + 15;
    let headlineRight = right;
    if (destination) {
      const distance = destination.distanceText || this._destinationDistance(destination.distancePx);
      ctx.font = this._font(700, 13, surface.fontMono);
      ctx.fillStyle = surface.accent;
      ctx.textAlign = 'right';
      ctx.fillText(distance, right, y);
      headlineRight = right - ctx.measureText(distance).width - 6;
      if (Number.isFinite(destination.arrowAngle)) {
        this._finishArrow(ctx, headlineRight - 9, y - 5, 9, destination.arrowAngle);
        headlineRight -= 22;
      }
      headlineRight -= 10;
    }
    ctx.textAlign = 'left';
    if (!this._drawNameSign(ctx, { answerHidden, routeName, left: left - 1, top: y - 15, height: 22, maxWidth: headlineRight - left + 2, signRevealMs })) {
      ctx.font = this._font(800, 19, surface.fontPlaque);
      ctx.fillStyle = surface.ink;
      const headline = answerHidden ? '? ? ?' : (routeName || '—');
      ctx.fillText(this._fit(ctx, headline.toUpperCase(), headlineRight - left), left, y + 2);
    }
    ctx.textAlign = 'left';

    // Row 2: where and how well on the left; where to on the right. The score
    // never moves; the neighbourhood and destination name trim to fit.
    y += 20;
    const tally = tallyOverride ?? window.CanalRecallUi.scoreTally({ correct, attempts, points, gamey, compact: true });
    const streakText = tallyOverride == null && gamey && streak >= 2 ? `  ${hudText('hud.streakCompact', { streak })}` : '';
    ctx.font = this._font(700, 11, surface.fontMono);
    const tallyWidth = ctx.measureText(tally + streakText).width;
    let destWidth = 0;
    let destName = destination?.name ? hudText('hud.toDestination', { name: destination.name }) : '';
    // R2-5 (#304): drop whole items, never an ellipsis mid-word. The destination keeps what the score leaves;
    // the neighbourhood is shown only when it fits whole beside both; a destination that still does not fit
    // loses its "to" prefix before it is cut.
    ctx.font = this._font(500, 12, surface.fontUi);
    const roomForDest = Math.max(60, inner - tallyWidth - 14);
    if (destName && ctx.measureText(destName).width > roomForDest && ctx.measureText(destination.name).width <= roomForDest) destName = destination.name;
    if (destName) {
      const fitted = this._fit(ctx, destName, roomForDest);
      destWidth = ctx.measureText(fitted).width + 10;
      ctx.fillStyle = surface.inkMuted;
      ctx.textAlign = 'right';
      ctx.fillText(fitted, right, y);
      ctx.textAlign = 'left';
    }
    let x = left;
    if (neighborhood) {
      ctx.font = this._font(500, 12, surface.fontUi);
      ctx.fillStyle = surface.inkMuted;
      const hoodText = `${neighborhood} · `;
      if (ctx.measureText(hoodText).width <= inner - destWidth - tallyWidth - 14) {
        ctx.fillText(hoodText, x, y);
        x += ctx.measureText(hoodText).width;
      }
    }
    ctx.font = this._font(700, 11, surface.fontMono);
    ctx.fillStyle = surface.ink;
    ctx.fillText(tally, x, y);
    if (streakText) {
      ctx.fillStyle = surface.accent;
      ctx.fillText(streakText, x + ctx.measureText(tally).width, y);
    }

    // Optional lines, only when the layout reserved room for them.
    const lines = [];
    if (restrictionNote) lines.push([restrictionNote, 600, surface.accent]);
    if (feedback) lines.push([feedback, 500, surface.inkMuted]);
    for (const [text, weight, colour] of lines) {
      if (y + 15 > rect.y + rect.height - 6) break;
      y += 15;
      ctx.font = this._font(weight, 12, surface.fontUi);
      ctx.fillStyle = colour;
      ctx.fillText(this._fit(ctx, text, inner), left, y);
    }
    ctx.restore();
  }

  drawLapCounter(ctx, currentLap, totalLaps) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, CANVAS_W - 160, 15, 145, 40, 6);
    ctx.fill();
    ctx.fillStyle = '#FFF';
    ctx.font = `700 16px ${window.CanalRecallUi.hudSurface.fontMono}`;
    ctx.textAlign = 'right';
    ctx.fillText(hudText('hud.lap', { current: Math.min(currentLap + 1, totalLaps), total: totalLaps }), CANVAS_W - 25, 42);
  }

  // Progress bar for point-to-point mode
  drawProgressBar(ctx, raceProgress) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, CANVAS_W - 160, 15, 145, 40, 6);
    ctx.fill();

    // Bar background
    const barX = CANVAS_W - 150, barY = 25, barW = 125, barH = 8;
    ctx.fillStyle = '#333';
    roundRect(ctx, barX, barY, barW, barH, 4);
    ctx.fill();

    // Bar fill
    const pct = clamp(raceProgress, 0, 1);
    if (pct > 0) {
      ctx.fillStyle = '#FFD700';
      roundRect(ctx, barX, barY, Math.max(barW * pct, 8), barH, 4);
      ctx.fill();
    }

    // Label
    ctx.fillStyle = '#FFF';
    ctx.font = `700 12px ${window.CanalRecallUi.hudSurface.fontMono}`;
    ctx.textAlign = 'right';
    ctx.fillText(hudText('hud.complete', { percent: Math.round(pct * 100) }), CANVAS_W - 25, 50);
  }

  drawPosition(ctx, position, total) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, CANVAS_W - 160, 62, 145, 40, 6);
    ctx.fill();
    const suffixKey = position === 1 ? 'hud.ordinal.one' : position === 2 ? 'hud.ordinal.two'
      : position === 3 ? 'hud.ordinal.three' : 'hud.ordinal.other';
    const colors = { 1: '#FFD700', 2: '#C0C0C0', 3: '#CD7F32' };
    ctx.fillStyle = colors[position] || '#FFF';
    ctx.font = `700 22px ${window.CanalRecallUi.hudSurface.fontMono}`;
    ctx.textAlign = 'right';
    ctx.fillText(hudText(suffixKey, { position }), CANVAS_W - 60, 90);
    ctx.fillStyle = '#AAA';
    ctx.font = `14px ${window.CanalRecallUi.hudSurface.fontMono}`;
    ctx.fillText(`/ ${total}`, CANVAS_W - 25, 90);
  }


  formatTime(t) {
    const mins = Math.floor(t / 60);
    const secs = Math.floor(t % 60);
    const ms = Math.floor((t % 1) * 1000);
    return `${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}.${String(ms).padStart(3,'0')}`;
  }

  // A city-scale overview, not a 450 m scrap. The old minimap drew about 450 m
  // of network centred on the vehicle, with canals and streets as the same thin
  // white line; at that scale every part of Amsterdam looks like every other
  // part. The framing here is fixed to the city, so the same place sits in the
  // same spot on every trip and the map becomes something you learn rather than
  // something you re-read. Static layers are cached per route and blitted.
  //
  // It draws no names: the street or canal under question must never be
  // revealed by the map before it has been answered.
  drawCityOverview(ctx, game) {
    const overview = window.CanalRecallOverview;
    if (!overview || !game.track) return;
    const rect = this._rect('minimap', { x: MINIMAP_X, y: CANVAS_H - MINIMAP_H - 15, width: MINIMAP_W, height: MINIMAP_H });

    // The cache is keyed on the rectangle, the track, and how much of the
    // network is painted as known / due. Rotating a phone changes 260×200 → 124×96;
    // answering more streets raises mastery without changing the track.
    const mastery = game._routeMastery || {};
    const reviewDue = game._routeReviewDue || {};
    const nameKey = (name) => String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const bandOf = overview.overviewMasteryBand
      || ((value) => ((value || 0) >= 0.75 ? 'mastered' : (value || 0) >= 0.45 ? 'known' : (value || 0) >= 0.25 ? 'learning' : 'fog'));
    const isWater = overview.isWaterSegmentType || (() => false);

    let stampLearning = 0;
    let stampKnown = 0;
    let stampMastered = 0;
    let stampDue = 0;
    let stampWater = 0;
    for (const [key, value] of Object.entries(mastery)) {
      const band = bandOf(value || 0);
      if (band === 'learning') stampLearning += 1;
      else if (band === 'known') stampKnown += 1;
      else if (band === 'mastered') stampMastered += 1;
      void key;
    }
    stampDue = Object.keys(reviewDue).length;
    // Fixed for a track, so counted once per route. Counting it every frame
    // walked every segment of the network through a string test — 15% of a
    // throttled phone frame while riding.
    if (this._overviewWaterTrack !== game.track) {
      this._overviewWaterTrack = game.track;
      this._overviewWaterCount = 0;
      for (const segment of game.track.segments || []) {
        if (isWater(segment.type)) this._overviewWaterCount += 1;
      }
    }
    stampWater = this._overviewWaterCount;
    const cacheKey = `${rect.width}x${rect.height}|L${stampLearning}|K${stampKnown}|M${stampMastered}|D${stampDue}|W${stampWater}`;
    if (this._overviewTrack !== game.track || this._overviewKey !== cacheKey || !this._overviewCache) {
      const fog = [];
      const fogWater = [];
      const learning = [];
      const learningWater = [];
      const known = [];
      const knownWater = [];
      const mastered = [];
      const masteredWater = [];
      const due = [];
      const dueWater = [];
      for (const segment of game.track.segments || []) {
        const points = segment.points || [];
        if (points.length < 2) continue;
        const key = nameKey(segment.name);
        const water = isWater(segment.type);
        if (key && reviewDue[key]) {
          (water ? dueWater : due).push(points);
          continue;
        }
        const band = key ? bandOf(mastery[key] || 0) : 'fog';
        if (band === 'mastered') (water ? masteredWater : mastered).push(points);
        else if (band === 'known') (water ? knownWater : known).push(points);
        else if (band === 'learning') (water ? learningWater : learning).push(points);
        else (water ? fogWater : fog).push(points);
      }
      const built = overview.buildOverview({
        areaRings: (game.neighborhoods || []).flatMap(hood => hood.rings || []),
        networkSegments: fog,
        waterNetworkSegments: fogWater,
        learningNetworkSegments: learning,
        learningWaterSegments: learningWater,
        knownNetworkSegments: known,
        knownWaterSegments: knownWater,
        masteredNetworkSegments: mastered,
        masteredWaterSegments: masteredWater,
        reviewDueNetworkSegments: due,
        reviewDueWaterSegments: dueWater,
        route: game.routePath || [],
        start: game.track.startPoint || null,
        // Free Ride has no destination; its finish point is only plumbing.
        finish: game.freeRide ? null : (game.track.finishPoint || null),
      }, { x: 0, y: 0, width: rect.width, height: rect.height });
      if (!built) return;
      const cache = document.createElement('canvas');
      cache.width = rect.width;
      cache.height = rect.height;
      overview.drawOverviewStatic(cache.getContext('2d'), built.layers, built.projection);
      this._overviewCache = cache;
      this._overviewBuilt = built;
      this._overviewTrack = game.track;
      this._overviewKey = cacheKey;
    }

    const built = this._overviewBuilt;
    ctx.save();
    ctx.fillStyle = overview.OVERVIEW_COLORS.background;
    roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 8);
    ctx.fill();
    ctx.strokeStyle = overview.OVERVIEW_COLORS.border;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.width, rect.height);
    ctx.clip();
    ctx.drawImage(this._overviewCache, rect.x, rect.y);
    ctx.translate(rect.x, rect.y);
    overview.drawOverviewDynamic(ctx, built.layers, game.player, built.projection);
    ctx.restore();
  }

  _buildMinimapCache(track, mapW, mapH, scale, ox, oy, mx, my) {
    const cache = document.createElement('canvas');
    cache.width = mapW;
    cache.height = mapH;
    const c = cache.getContext('2d');
    // Offset so world coords map to cache-local coords
    const localOx = ox - mx;
    const localOy = oy - my;

    if (track.isOpenTrack && track.segments) {
      // Road network: draw all road segments
      c.strokeStyle = 'rgba(255,255,255,0.35)';
      c.lineWidth = 1.5;
      for (const seg of track.segments) {
        if (seg.points.length < 2) continue;
        c.beginPath();
        c.moveTo(seg.points[0].x * scale + localOx, seg.points[0].y * scale + localOy);
        for (let i = 1; i < seg.points.length; i++) {
          c.lineTo(seg.points[i].x * scale + localOx, seg.points[i].y * scale + localOy);
        }
        c.stroke();
      }

      // Start marker (green with "S" label)
      const sp = track.startPoint;
      const spx = sp.x * scale + localOx;
      const spy = sp.y * scale + localOy;
      c.fillStyle = '#4CAF50';
      c.beginPath();
      c.arc(spx, spy, 5, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#FFF';
      c.lineWidth = 1;
      c.stroke();
      c.fillStyle = '#FFF';
      c.font = `700 11px ${window.CanalRecallUi.hudSurface.fontMono}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('S', spx, spy);

      // Finish marker (gold flag with "F" label)
      const fp = track.finishPoint;
      const fpx = fp.x * scale + localOx;
      const fpy = fp.y * scale + localOy;
      // Outer glow
      c.fillStyle = 'rgba(255,215,0,0.3)';
      c.beginPath();
      c.arc(fpx, fpy, 9, 0, Math.PI * 2);
      c.fill();
      // Main circle
      c.fillStyle = '#FFD700';
      c.beginPath();
      c.arc(fpx, fpy, 6, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#FFF';
      c.lineWidth = 1.5;
      c.stroke();
      // "F" label
      c.fillStyle = '#000';
      c.font = `700 11px ${window.CanalRecallUi.hudSurface.fontMono}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('F', fpx, fpy);
      // Flag pole + pennant
      c.strokeStyle = '#FFD700';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(fpx, fpy - 6);
      c.lineTo(fpx, fpy - 16);
      c.stroke();
      c.fillStyle = '#FFD700';
      c.beginPath();
      c.moveTo(fpx, fpy - 16);
      c.lineTo(fpx + 7, fpy - 13);
      c.lineTo(fpx, fpy - 10);
      c.closePath();
      c.fill();
    } else {
      // Circuit: draw track outline
      c.strokeStyle = 'rgba(255,255,255,0.4)';
      c.lineWidth = 2;
      c.beginPath();
      for (let i = 0; i < TRACK_SAMPLES; i += 5) {
        const p = track.points[i];
        const sx = p.x * scale + localOx, sy = p.y * scale + localOy;
        if (i === 0) c.moveTo(sx, sy); else c.lineTo(sx, sy);
      }
      c.closePath();
      c.stroke();
    }

    return cache;
  }


  // The hint used to paint the whole screen in three translucent slabs
  // labelled STEER / BRAKE / GAS, because the controls were invisible and had
  // to be explained. The stick is visible now, so this is one line that fades.
  drawTouchHint(ctx, controlMode) {
    const layout = this.layout;
    if (!layout?.dpad) return;
    const theme = window.CanalRecallUi.hudSurface;
    const pad = layout.dpad;
    const text = controlMode === 'street'
      ? 'tap to ride — ◀ ▶ turn at the next corner, ↺ turns round'
      : controlMode === 'absolute'
        ? 'hold here and point where you want to go'
        : 'hold here to drive — slide to steer, pull back to brake';
    ctx.save();
    ctx.font = `500 12px ${theme.fontUi}`;
    ctx.textAlign = 'center';
    // Middle baseline on the bar's centre line: an alphabetic baseline at a
    // fixed offset sat the text low in the bar (user, 2026-11-07).
    ctx.textBaseline = 'middle';
    const width = Math.min(ctx.measureText(text).width + 22, CANVAS_W - 16);
    // Clamped on screen: in landscape the zone sits at the left edge, and a
    // hint centred on it started at x = -62.
    const x = Math.max(8, Math.min(pad.cx - width / 2, CANVAS_W - width - 8));
    const rect = { x, y: pad.bounds.y - 30, width, height: 22 };
    // Where it was drawn, for the phone-cards spec (#286): nothing may sit under it.
    this._touchHintDrawn = { x: rect.x, y: rect.y, w: rect.width, h: rect.height, at: performance.now() };
    this.paperCard(ctx, rect, { radius: 9 });
    ctx.fillStyle = theme.inkMuted;
    ctx.fillText(text, x + width / 2, rect.y + rect.height / 2);
    ctx.restore();
  }

  // The street-follow pad (streetFollow.ts): two turn buttons over a back
  // bar, in the stick's zone. A queued turn stays lit until it is taken, so
  // the player can see the bike "remembers" the choice; at a junction with no
  // way straight on, both arrows pulse to ask for one. Translucent like the
  // stick, so the corridor behind stays visible.
  drawStreetPad(ctx, view) {
    const layout = this.layout;
    if (!layout?.dpad) return;
    const ui = window.CanalRecallUi;
    const surface = ui.hudSurface;
    const rects = ui.streetPadRects(layout.dpad);
    const held = view?.buttons || { left: false, right: false, back: false };
    const queued = view?.queuedTurn || 0;
    // Parked at the start, or at a junction with no way straight on: the
    // arrows pulse to ask for a press.
    const waiting = !!view?.awaitingChoice || !!view?.parked;
    const pulse = waiting ? 0.5 + 0.5 * Math.sin(performance.now() / 180) : 0;
    const draw = (name, glyph) => {
      const rect = rects[name];
      const lit = held[name] || (name === 'left' && queued < 0) || (name === 'right' && queued > 0);
      ctx.save();
      ctx.shadowColor = surface.shadow;
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = lit ? surface.controlPressed : surface.control;
      ctx.globalAlpha = lit ? 0.92 : 1;
      roundRect(ctx, rect.x, rect.y, rect.width, rect.height, ui.hudRadius.control);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = surface.border;
      ctx.lineWidth = name !== 'back' && waiting ? 1 + 2 * pulse : 1;
      roundRect(ctx, rect.x, rect.y, rect.width, rect.height, ui.hudRadius.control);
      ctx.stroke();
      ctx.fillStyle = lit ? surface.control : surface.controlInk;
      ctx.translate(rect.x + rect.width / 2, rect.y + rect.height / 2);
      glyph(Math.min(rect.width, rect.height));
      ctx.restore();
    };
    const chevron = direction => size => {
      const r = Math.max(9, size * 0.2);
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-direction * r * 0.4, -r);
      ctx.lineTo(direction * r * 0.5, 0);
      ctx.lineTo(-direction * r * 0.4, r);
      ctx.stroke();
    };
    draw('left', chevron(-1));
    draw('right', chevron(1));
    draw('back', size => {
      // A U-turn arrow: tap turns round, holding stops.
      const r = Math.max(7, size * 0.22);
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(r, r * 0.7);
      ctx.lineTo(r, -r * 0.1);
      ctx.arc(0, -r * 0.1, r, 0, Math.PI, true);
      ctx.lineTo(-r, r * 0.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r - 4.5, r * 0.15);
      ctx.lineTo(-r, r * 0.85);
      ctx.lineTo(-r + 4.5, r * 0.15);
      ctx.closePath();
      ctx.fill();
    });
  }

  // Where a queued turn will be taken: a chevron on the street opening,
  // pointing down it, in the pad's accent. Never a label — the street may be
  // the next question.
  drawTurnMarker(ctx, point, screenAngle) {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
    if (point.x < -40 || point.y < -40 || point.x > CANVAS_W + 40 || point.y > CANVAS_H + 40) return;
    const surface = window.CanalRecallUi.hudSurface;
    const pulse = 0.75 + 0.25 * Math.sin(performance.now() / 200);
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(screenAngle);
    ctx.globalAlpha = pulse;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [offset, width, colour] of [[0, 9, surface.control], [0, 5, surface.controlPressed]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      for (const step of [-9, 5]) {
        ctx.beginPath();
        ctx.moveTo(step + offset - 7, -10);
        ctx.lineTo(step + offset + 3, 0);
        ctx.lineTo(step + offset - 7, 10);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // The thumbstick. Idle, it is a faint ring in the zone so it can be found;
  // held, the base sits under the thumb's landing point and the knob follows
  // the thumb, clamped to the rim. Translucent so the corridor stays visible.
  drawStick(ctx, view) {
    const layout = this.layout;
    if (!layout?.dpad) return;
    const ui = window.CanalRecallUi;
    const surface = ui.hudSurface;
    const pad = layout.dpad;
    const radius = view ? view.radius : ui.stickRadius(pad);
    const base = view ? view.origin : { x: pad.cx, y: pad.cy };

    ctx.save();
    ctx.shadowColor = surface.shadow;
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = surface.control;
    ctx.beginPath();
    ctx.arc(base.x, base.y, radius + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = surface.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(base.x, base.y, radius + 10, 0, Math.PI * 2);
    ctx.stroke();

    // Four quiet ticks so the idle ring still reads as "a thing you push".
    ctx.fillStyle = surface.controlInk;
    ctx.globalAlpha = view ? 0.35 : 0.6;
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2;
      ctx.save();
      ctx.translate(base.x + Math.cos(angle) * radius, base.y + Math.sin(angle) * radius);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(5, 0);
      ctx.lineTo(-3, -5);
      ctx.lineTo(-3, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    let knobX = base.x, knobY = base.y;
    if (view) {
      const dx = view.point.x - base.x;
      const dy = view.point.y - base.y;
      const distance = Math.hypot(dx, dy);
      const reach = Math.min(distance, radius);
      if (distance > 0) { knobX = base.x + dx / distance * reach; knobY = base.y + dy / distance * reach; }
    }
    ctx.fillStyle = view?.vector ? surface.controlPressed : surface.controlKnob;
    ctx.beginPath();
    ctx.arc(knobX, knobY, Math.max(18, radius * 0.42), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = surface.border;
    ctx.stroke();
  }

}
