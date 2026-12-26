// Methods in this file are installed on Game.prototype by game.js.
// Keeping each subsystem in a class preserves private runtime state on the Game instance
// while making ownership and review boundaries explicit.

// Loading steps for the ride heartbeat (src/canalRecall/loadSteps.ts is the contract: `[name, ms since navigation]`
// on window.__canalRecallLoadSteps, then a `canal-load-step` event). Sentry CANAL-RECALL-V tabs died ~10 s into
// loading and could not say where (2026-11-27). Never throws.
function markLoadStep(name) {
  try {
    const steps = (window.__canalRecallLoadSteps = window.__canalRecallLoadSteps || []);
    steps.push([name, Math.round(performance.now())]);
    if (steps.length > 64) steps.splice(0, steps.length - 64);
    window.dispatchEvent(new Event('canal-load-step'));
  } catch (_) { /* a page half torn down */ }
}

// Dev tools the backtick debug overlay links to. Plain relative hrefs: the
// game is served from the same directory as these pages. Opened by the canvas
// click handler in game.js, which hit-tests `_debugLinkBounds`.
const DEBUG_TOOL_LINKS = [
  { label: 'Landmark models', href: 'manual-landmarks.html' },
  { label: 'Building assets', href: 'building-gallery.html' },
  { label: 'Map placement', href: 'signature-landmark-demo.html' },
];

// The interface language, for the strings this legacy runtime sets itself.
// `routeKey` marks a message that should be re-rendered when the player flips
// the language toggle while it is still on screen (route errors sit on the
// setup screen until the next action; loading lines are replaced constantly).
const routeText = (key, params) => (window.CanalI18n ? window.CanalI18n.t(key, params) : key);
const routeKey = (key) => `#${key}`;
const ROUTE_NOUN_KEYS = {
  'waterways': 'ride.network.waterways',
  'waterway': 'ride.network.waterway',
  'streets': 'ride.network.streets',
  'street': 'ride.network.street',
  'tram lines': 'ride.network.tramLines',
  'line': 'ride.network.line',
};
const routeNoun = (profile, plural) => {
  const raw = plural ? profile.networkNoun : profile.networkNounSingular;
  const key = ROUTE_NOUN_KEYS[raw];
  return key ? routeText(key) : raw;
};

// ms — how long the city-world build waits for the device cache before building alongside it (_prepareCityWorld).
const ROAD_WORLD_CACHE_HEAD_START_MS = 400;

class GameRouteRuntime {
  _overlayZoom() {
    return { min: this.camera.minZoom, max: this.camera.maxZoom, defaultZoom: CAMERA_ZOOM_INITIAL };
  }

  _prefs() {
    return this._overlay.store.getState().prefs;
  }

  _setRouteError(message) {
    this._overlay.store.setRouteError(message || '');
  }

  _setupRouteForm() {
    this._overlay = window.CanalRecallOverlay.install(document.getElementById('canal-overlay-root'));
    this._overlay.callbacks.zoom = this._overlayZoom();
    this._overlay.callbacks.onStart = () => {
      // Another light than this page was opened in: the same ride, on a fresh page (preferences.ts rideInLight).
      const next = window.CanalRecallPreferences?.rideInLight?.(this._prefs(), this._overlay.store.getState().tourId, window.__canalRecallTime, window.location.search, matchMedia('(pointer: coarse)').matches);
      if (next) { this._applyPrefsToRuntime(this._prefs(), { persist: true, applySound: false }); window.location.assign(window.location.pathname + next); return; }
      this._startConfiguredRoute();
    };
    this._overlay.callbacks.onLiveChange = () => this._readLiveSettings();
    this._overlay.callbacks.onCloseSettings = () => this._closeUtilityPanels();
    this._overlay.callbacks.onNewRoute = () => this._openRouteSetup();
    // The arrival card is the overlay's (overlay/ArrivalCard.tsx); its taps run the same actions as ENTER / M / C / E.
    this._overlay.callbacks.onArrivalAction = (id) => {
      // A delivery round's ticket is up before any ride (deliveryRuntime.ts).
      if (this._delivery && typeof this._deliveryAction === 'function' && this._deliveryAction(id)) return;
      if (this.state === GameState.FINISHED) this._runFinishTap(id);
    };
    this._overlay.callbacks.onNotice = (what) => {
      if (what === 'open') this._expandLandmarkNotice();
      else if (what === 'close') this._clearLandmarkNotice();
      else this._noticeLandmark();
    };
    this._overlay.callbacks.onPauseAction = (id) => { if (this.state === GameState.PAUSED) this._runPauseAction(id); };
    this._overlay.callbacks.onDeliveryHelp = () => { if (this._delivery) this._deliveryHelp(); };
    this._overlay.callbacks.onShopClose = () => this._clearLandmarkNotice();
    this._routeFrom = document.getElementById('route-from');
    this._routeTo = document.getElementById('route-to');
    this._settingsPanel = 'settings';
    for (const poi of this._curatedRoutePois()) {
      this._routeFrom.add(new Option(poi.name, poi.id));
      this._routeTo.add(new Option(poi.name, poi.id));
    }
    this._routeFrom.value = this.routeFrom.id;
    this._routeTo.value = this.routeTo.id;
    this._loadPreferences();
    this._loadTourCatalog();
  }

  _loadPreferences() {
    const Prefs = window.CanalRecallPreferences;
    if (!Prefs || !this._overlay) return;
    const prefs = Prefs.readPreferences(localStorage, this._overlayZoom());
    // Amsterdam-only (2026-10-22): a saved city from before the picker went
    // away is corrected here, so the stored copy agrees with the ride.
    if (prefs.cityId !== 'amsterdam') {
      prefs.cityId = 'amsterdam';
      Prefs.writePreferences(localStorage, prefs);
    }
    this._overlay.callbacks.zoom = this._overlayZoom();
    this._overlay.store.replacePrefs(prefs);
    this._pendingSkipMastered = prefs.skipMastered;
    if (this.recall) this.recall.enabled = prefs.skipMastered;
    this._applyPrefsToRuntime(prefs, { persist: false });
  }

  _savePreferences() {
    const Prefs = window.CanalRecallPreferences;
    if (!Prefs || !this._overlay) return;
    const zoom = this._overlayZoom();
    const current = this._prefs();
    const prefs = Prefs.coercePreferences({
      ...current,
      line: !!this.routeOptions.line,
      arrow: !!this.routeOptions.arrow,
      minimap: this.showMiniMap,
      gamey: this.gameyFeatures,
      sound: !this.sound.muted,
      // The player's zoom, not the start flight's overview (presentationRuntime.ts _playerZoom).
      zoom: this._playerZoom ? this._playerZoom() : this.camera.zoom,
      cameraTilt: (this.vectorMap && Number.isFinite(this.vectorMap._cameraTilt))
        ? this.vectorMap._cameraTilt
        : current.cameraTilt,
      cameraBearing: Number.isFinite(this.camera.bearingOffset)
        ? this.camera.bearingOffset * 180 / Math.PI
        : current.cameraBearing,
      reducedMotion: !!this.camera.reducedMotion,
      travelMode: this.travelMode || current.travelMode,
      cityId: this.cityId || current.cityId,
      controlMode: this.controlMode || current.controlMode,
      viewMode: this.viewMode || current.viewMode,
      themeMode: this.themeMode || current.themeMode,
      routePattern: this.routePattern || current.routePattern,
      difficulty: this.routeDifficulty || current.difficulty,
      answerMode: this.routeOptions.answerMode || current.answerMode,
    }, zoom);
    this._overlay.store.replacePrefs(prefs);
    // During a tour the player's own travel mode, city and route stand in
    // for the tour's, which are never saved (tourRoute.persistablePrefs).
    const T = window.CanalRecallTours;
    Prefs.writePreferences(localStorage, T && T.persistablePrefs ? T.persistablePrefs(prefs, this._tourPrefsRestore) : prefs);
  }

  _setupUtilityPanels() {
    this._helpPanel = document.getElementById('help-panel');
    this._landmarkPanel = document.getElementById('landmark-panel');
    document.getElementById('open-help').addEventListener('click', () => this._toggleUtilityPanel(this._helpPanel));
    document.getElementById('open-settings').addEventListener('click', () => this._toggleUtilityPanel('settings'));
    document.querySelectorAll('#help-panel .utility-close, #landmark-panel .utility-close').forEach(button => {
      button.addEventListener('click', () => this._closeUtilityPanels());
    });
    // First-run intro (src/canalRecall/onboarding): on a first visit, and
    // again from How to play. The ride stays paused while it is open.
    const ui = window.CanalRecallUi;
    const openIntro = () => {
      this._closeUtilityPanels();
      this._utilityOpen = true;
      ui.openOnboarding({ onClose: () => { this._utilityOpen = false; } });
    };
    document.getElementById('replay-intro')?.addEventListener('click', openIntro);
    if (ui && typeof ui.maybeShowOnboarding === 'function') ui.maybeShowOnboarding();
  }

  _applyPrefsToRuntime(prefs, { persist = true, applySound = persist } = {}) {
    const previousCityId = this.cityId;
    const previousTravelMode = this.travelMode;
    this.routeOptions = {
      answerMode: prefs.answerMode,
      line: prefs.line,
      arrow: prefs.arrow,
      minimap: prefs.minimap
    };
    this.gameyFeatures = prefs.gamey;
    this.camera.reducedMotion = prefs.reducedMotion;
    this.travelMode = prefs.travelMode;
    // Amsterdam-only (2026-10-22): the setup card has no city picker, and a
    // stored or shared city must not start another extract.
    this.cityId = 'amsterdam';
    // Warm the cache with this city's start files while the setup screen is up.
    if (typeof this._prefetchCityExtracts === 'function') this._prefetchCityExtracts();
    this.controlMode = prefs.controlMode;
    if (this.player) this.player.controlMode = this.controlMode;
    if (this.input.setPadMode) this.input.setPadMode(this.controlMode);
    this.viewMode = prefs.viewMode;
    this.camera.viewMode = this.viewMode;
    this.camera.northUp = this.viewMode === 'north';
    this.camera.holdHeading = this.controlMode === 'absolute';
    this.themeMode = prefs.themeMode;
    this.vectorMap.applyTheme(this.themeMode);
    const city = this._activeCity();
    if (typeof this.vectorMap.setExtractRoot === 'function') {
      this.vectorMap.setExtractRoot(city.extractPath);
    }
    // Briefing only: show the chosen city centre instead of Damrak defaults.
    if (previousCityId !== this.cityId && this.state === GameState.MENU) {
      const center = city.center;
      // Through the world view (engine/worldViewApi.ts), either engine.
      if (center) this.vectorMap.jumpToLngLat({ center: [center.lng, center.lat], zoom: 13, bearing: 0, pitch: 0 });
      this._ensureRoutePoiCatalog();
    } else if (previousTravelMode !== this.travelMode && this.state === GameState.MENU) {
      // Bike and boat share the landmark catalogue; only transit has its own.
      this._ensureRoutePoiCatalog();
      // Their streets and waterways are separate worlds.
      this._scheduleCityWorldPrep();
    }
    if (this._setPlayerZoom) this._setPlayerZoom(prefs.zoom);
    else this.camera.zoom = prefs.zoom;
    if (typeof this.vectorMap.setCameraTilt === 'function') {
      this.vectorMap.setCameraTilt(prefs.cameraTilt || 0);
    }
    this.camera.bearingOffset = (prefs.cameraBearing || 0) * Math.PI / 180;
    this.showMiniMap = prefs.minimap;
    this.routeDifficulty = prefs.difficulty;
    // A delivery round rides to a door: a saved Free Ride must not turn an order into a ride with no destination
    // (David, 2026-12-18: FREE RIDE on the tag, no route after Show me).
    this.routePattern = this._delivery && prefs.routePattern === 'free' ? 'surprise' : prefs.routePattern;
    this.vectorMap.setTreesVisible(prefs.trees);
    // "Distance haze" (look/depthFade.ts distanceHazeOn): read by the shared frame every frame, so it applies at once.
    window.__canalRecallDistanceHaze = prefs.distanceHaze !== false;
    // "Show performance" (engine/perfHud.ts): the own engine's HUD reads this once a second.
    window.__canalRecallPerfHud = prefs.perfHud === true;
    // "Full frame rate" (engine/frameCap.ts): 0 draws every display frame; otherwise the own engine caps the ride at 60.
    window.__canalRecallFpsCap = prefs.fullFrameRate === true ? 0 : 60;
    this.vectorMap.setDetailedBuildingsVisible(prefs.detailed3d && (this.viewMode === 'chase' || this.viewMode === 'cockpit'));
    this.vectorMap.setMeasuredColoursOnly(!!prefs.measuredColoursOnly);
    if (typeof this.vectorMap.setTransitNetwork === 'function') {
      this.vectorMap.setTransitNetwork(
        this.osmLoader && this.osmLoader.transitLoad,
        prefs.travelMode === 'transit' && !!(this.osmLoader && this.osmLoader.transitLoad),
      );
    }
    if (applySound) this._setSoundEnabled(prefs.sound);
    if (persist) this._savePreferences();
  }

  _syncLiveSettings() {
    const current = this._prefs();
    this._overlay.store.replacePrefs({
      ...current,
      line: !!this.routeOptions.line,
      arrow: !!this.routeOptions.arrow,
      minimap: !!this.showMiniMap,
      controlMode: this.controlMode,
      viewMode: this.viewMode,
      themeMode: this.themeMode,
      gamey: this.gameyFeatures,
      sound: !this.sound.muted,
      reducedMotion: !!this.camera.reducedMotion,
      // The player's zoom, not the start flight's overview (presentationRuntime.ts _playerZoom).
      zoom: this._playerZoom ? this._playerZoom() : this.camera.zoom,
      cameraTilt: (this.vectorMap && this.vectorMap._cameraTilt) || current.cameraTilt || 0,
      cameraBearing: Number.isFinite(this.camera.bearingOffset)
        ? this.camera.bearingOffset * 180 / Math.PI
        : current.cameraBearing,
    });
  }

  _readLiveSettings() {
    this._applyPrefsToRuntime(this._prefs());
    if (this.routePath) this.vectorMap.setRoute(this.routePath, this.osmLoader, this.routeOptions.line);
  }

  /** Nudge chase/cockpit pitch. No-op in 2D views. Step is degrees. */
  _nudgeCameraTilt(delta) {
    if (this.viewMode !== 'chase' && this.viewMode !== 'cockpit') return;
    if (!this.vectorMap || typeof this.vectorMap.setCameraTilt !== 'function') return;
    const Prefs = window.CanalRecallPreferences;
    const min = Prefs && Number.isFinite(Prefs.CAMERA_TILT_MIN) ? Prefs.CAMERA_TILT_MIN : -36;
    const max = Prefs && Number.isFinite(Prefs.CAMERA_TILT_MAX) ? Prefs.CAMERA_TILT_MAX : 36;
    const current = Number.isFinite(this.vectorMap._cameraTilt) ? this.vectorMap._cameraTilt : 0;
    const next = Math.max(min, Math.min(max, current + delta));
    if (next === current) return;
    this.vectorMap.setCameraTilt(next);
    if (this._overlay && this._overlay.store) {
      this._overlay.store.patchPrefs({ cameraTilt: next }, this._overlayZoom());
    }
    this._savePreferences();
  }

  _recenterCamera() {
    this.camera.resetPan();
    if (this.player) {
      this.camera.resetRotation(this.player);
      this._nudgeCameraBearing(0);
    }
  }

  /** Orbit chase/cockpit around the vehicle. No-op in 2D views. */
  _nudgeCameraBearing(delta) {
    if (this.viewMode !== 'chase' && this.viewMode !== 'cockpit') return;
    const current = Number.isFinite(this.camera.bearingOffset)
      ? this.camera.bearingOffset * 180 / Math.PI
      : 0;
    const next = ((current + delta + 180) % 360 + 360) % 360 - 180;
    this.camera.bearingOffset = next * Math.PI / 180;
    if (this._overlay && this._overlay.store) {
      this._overlay.store.patchPrefs({ cameraBearing: next }, this._overlayZoom());
    }
    this._savePreferences();
  }

  _setSoundEnabled() {
    this.sound.setEnabled(false);
  }

  _toggleDebug() {
    this._debugMode = !this._debugMode;
    if (!this._debugMode) this._debugLinkBounds = null;
  }

  _renderDebug() {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    const panelW = 300, panelH = CANVAS_H - 40;
    roundRect(ctx, CANVAS_W - panelW - 10, 20, panelW, panelH, 8);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    let y = 42;
    const x = CANVAS_W - panelW;
    ctx.fillText('DEBUG  (` to close)', x, y); y += 20;
    // Tool links first, so they stay on screen however long the network list
    // below runs. Hit targets are recomputed here and read by game.js.
    this._debugLinkBounds = [];
    ctx.font = '11px monospace';
    for (const link of DEBUG_TOOL_LINKS) {
      const label = `\u2197 ${link.label}`;
      const width = ctx.measureText(label).width;
      ctx.fillStyle = '#7DD3FC';
      ctx.fillText(label, x, y);
      ctx.strokeStyle = 'rgba(125,211,252,.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + 2.5);
      ctx.lineTo(x + width, y + 2.5);
      ctx.stroke();
      this._debugLinkBounds.push({ x, y: y - 11, w: width, h: 14, href: link.href });
      y += 16;
    }
    y += 4;
    ctx.fillStyle = '#E0F2FE';
    ctx.font = '11px monospace';
    if (this.player) {
      const road = this.track.getNearestRoad(this.player.x, this.player.y, this.player.angle);
      ctx.fillText(`Pos: ${Math.round(this.player.x)}, ${Math.round(this.player.y)}`, x, y); y += 14;
      ctx.fillText(`Speed: ${Math.round(this.player.speed)} px/s`, x, y); y += 14;
      ctx.fillText(`Angle: ${(this.player.angle * 180 / Math.PI).toFixed(1)}°`, x, y); y += 14;
      ctx.fillText(`Road dist: ${road ? road.dist.toFixed(0) : 'N/A'}`, x, y); y += 14;
      ctx.fillText(`Road name: ${this.track.getRoadName(this.player.x, this.player.y, this.player.angle) || '(none)'}`, x, y); y += 14;
      ctx.fillText(`Surface: ${this.track.getSurface(this.player.x, this.player.y)}`, x, y); y += 14;
      ctx.fillText(`Neighborhood: ${this.currentNeighborhood || '(none)'}`, x, y); y += 14;
      ctx.fillText(`Route path: ${this.routePath ? this.routePath.length + ' pts' : 'none'}`, x, y); y += 14;
      ctx.fillText(`Camera pan: ${Math.round(this.camera.panX)}, ${Math.round(this.camera.panY)}`, x, y); y += 14;
    }
    y += 6;
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('ROUTE', x, y); y += 16;
    ctx.fillStyle = '#E0F2FE';
    ctx.font = '11px monospace';
    if (this.routeFrom) ctx.fillText(`From: ${this.routeFrom.name || '?'}`, x, y);
    y += 14;
    if (this.routeTo) ctx.fillText(`To: ${this.routeTo.name || '?'}`, x, y);
    y += 20;
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`POI DESTINATIONS (${this.routePois.length})`, x, y); y += 14;
    ctx.fillStyle = '#E0F2FE';
    ctx.font = '10px monospace';
    const curated = this._curatedRoutePois();
    const shownPois = [...curated];
    for (const poi of [this.routeFrom, this.routeTo]) {
      if (poi && !shownPois.some(entry => entry.id === poi.id)) shownPois.push(poi);
    }
    for (const poi of shownPois) {
      const isCurrent = (this.routeFrom?.id === poi.id ? '> ' : this.routeTo?.id === poi.id ? '* ' : '  ');
      ctx.fillText(`${isCurrent}${poi.name}`, x, y); y += 12;
    }
    const hidden = this.routePois.length - curated.length;
    if (hidden > 0) {
      ctx.fillStyle = '#94A3B8';
      ctx.fillText(`  +${hidden} more from the landmark extract`, x, y); y += 12;
      ctx.fillStyle = '#E0F2FE';
    }
    y += 6;
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold 12px monospace';
    const networkNames = new Set();
    if (this.track && this.track.segments) {
      for (const seg of this.track.segments) if (seg.name) networkNames.add(seg.name);
    }
    ctx.fillText(`NETWORK (${networkNames.size} named)`, x, y); y += 14;
    ctx.fillStyle = '#E0F2FE';
    ctx.font = '10px monospace';
    const sorted = [...networkNames].sort();
    const maxShow = Math.floor((CANVAS_H - y - 30) / 12);
    for (let i = 0; i < Math.min(sorted.length, maxShow); i++) {
      ctx.fillText(sorted[i], x, y);
      y += 12;
    }
    if (sorted.length > maxShow) {
      ctx.fillText(`... +${sorted.length - maxShow} more`, x, y);
    }
    ctx.restore();
  }

  _toggleUtilityPanel(panel) {
    const isSettings = panel === 'settings' || panel === this._settingsPanel;
    const opening = isSettings
      ? !this._overlay.store.getState().settingsOpen
      : panel.style.display !== 'flex';
    this._closeUtilityPanels();
    if (opening) {
      if (isSettings) {
        this._syncLiveSettings();
        this._overlay.store.setSettingsOpen(true);
      } else {
        panel.style.display = 'flex';
      }
      this._utilityOpen = true;
    }
  }

  _closeUtilityPanels() {
    this._helpPanel.style.display = 'none';
    if (this._overlay) this._overlay.store.setSettingsOpen(false);
    this._landmarkPanel.style.display = 'none';
    this._utilityOpen = false;
  }

  _applyDifficulty(level) {
    this._overlay.store.patchPrefs({ difficulty: level }, this._overlayZoom());
  }

  _syncHomeAddressField() {}

  async _geocodeHomeAddress(address) {
    const city = this._activeCity();
    const rawAddress = address.trim();
    const query = `${rawAddress}${city.geocodeSuffix}`;
    const key = `${city.id}|${query}`.toLocaleLowerCase();
    let cache = {};
    try { cache = JSON.parse(localStorage.getItem(HOME_GEOCODE_CACHE_KEY) || '{}'); } catch (_) {}
    if (cache[key]) return cache[key];

    // PDOK searches the Dutch BAG address registry and understands unit
    // suffixes such as 13-3. Nominatim's free-form search can silently discard
    // that number and return an arbitrary point along the entire street.
    const pdokUrl = `https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?q=${encodeURIComponent(query)}&fq=type%3Aadres&rows=10`;
    let resolved = null;
    try {
      const response = await fetch(pdokUrl);
      if (response.ok) {
        const payload = await response.json();
        const docs = payload.response && payload.response.docs || [];
        const requestedUnit = (rawAddress.match(/\b\d+[a-z]?(?:[-\s][a-z0-9]+)?\b/i) || [''])[0]
          .replace(/\s+/g, '-').toLocaleLowerCase();
        const result = docs.find(doc => String(doc.huis_nlt || '').toLocaleLowerCase() === requestedUnit) || docs[0];
        const point = result && String(result.centroide_ll || '').match(/POINT\(([-\d.]+)\s+([-\d.]+)\)/);
        if (point) resolved = { lat: Number(point[2]), lng: Number(point[1]), label: result.weergavenaam };
      }
    } catch (_) { /* bounded OSM fallback below */ }

    if (!resolved) {
      const [west, north, east, south] = city.geocodeViewbox;
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=nl&limit=3&bounded=1&viewbox=${west},${north},${east},${south}&q=${encodeURIComponent(query)}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error(routeText('ride.error.addressSearch'));
      const results = await response.json();
      const result = results.find(item => item.type === 'house') || results[0];
      if (result) resolved = { lat: Number(result.lat), lng: Number(result.lon), label: result.display_name };
    }
    if (!resolved || !Number.isFinite(resolved.lat) || !Number.isFinite(resolved.lng)) {
      throw new Error(`Could not find that exact ${city.name} address`);
    }
    const home = { id: 'home', name: 'Home', address: rawAddress, label: resolved.label, lat: resolved.lat, lng: resolved.lng };
    cache[key] = home;
    localStorage.setItem(HOME_GEOCODE_CACHE_KEY, JSON.stringify(cache));
    return home;
  }

  async _startConfiguredRoute({ isReroll = false } = {}) {
    if (!isReroll) this._routeRerolls = 0;
    this._reviewRoute = null;
    this._setRouteError('');
    // A tour picked in setup rides its stops instead of a single route.
    const tourId = this._overlay.store.getState().tourId;
    const freeRide = this._prefs().routePattern === 'free';
    if (tourId && !isReroll && !freeRide) { await this._startTour(tourId); return; }
    // Setup already ended any tour and restored the player's settings; these
    // prefs are what the player just picked, so nothing is restored over them.
    this._endTour({ restorePrefs: false });
    // Free Ride rides the bike or the boat; transit has no free roaming.
    if (freeRide && this._prefs().travelMode === 'transit') this._overlay.store.patchPrefs({ travelMode: 'car' }, this._overlayZoom());
    const prefs = this._prefs();
    this._applyPrefsToRuntime(prefs, { persist: true, applySound: false });
    // City may have changed on the briefing since the last catalog fetch.
    await this._ensureRoutePoiCatalog();
    const curated = this._curatedRoutePois();
    if (this.travelMode === 'transit' && this.routePois.length >= 2) {
      this.routeFrom = this.routePois[0];
      this.routeTo = this.routePois[Math.min(1, this.routePois.length - 1)];
    } else if (curated.length) {
      this.routeFrom = curated[Math.min(1, curated.length - 1)];
      this.routeTo = curated[Math.min(2, curated.length - 1)] || curated[0];
    } else if (this.routePois.length >= 2) {
      this.routeFrom = this.routePois[0];
      this.routeTo = this.routePois[1];
    } else {
      this._setRouteError(
        this.travelMode === 'transit'
          ? routeText('ride.error.transitAnchors', { city: 'Amsterdam' })
          : routeText('ride.error.notEnoughLandmarks', { city: this._cityDisplayName() }),
      );
      return;
    }
    this.routePattern = prefs.routePattern;
    // Free Ride starts on the bike (at the rider or a rotating landmark), without the overview
    // flight (which frames start and destination). Its "destination" only
    // exists so the network has two ends; nothing shows it.
    if (freeRide) this._skipNextIntro = true;
    if (this.routePattern === 'home') {
      const address = (prefs.homeAddress || '').trim();
      if (!address) { this._setRouteError(routeKey('ride.error.homeAddress')); return; }
      try {
        this._setRouteError(routeKey('ride.status.findingHome'));
        // Learning history (signed-in cloud pull) must land before the first
        // home pick, or novelty sees an empty past. Short, bounded wait that
        // overlaps the geocode round trip.
        const historyWait = this.recall && typeof this.recall.historyReady === 'function'
          ? this.recall.historyReady(1500) : Promise.resolve();
        this.homeBase = await this._geocodeHomeAddress(address);
        await historyWait;
        this.homeLeg = 'outbound';
      } catch (error) {
        this._homeLearningRadiusKm = null;
        this._setRouteError(error.message || routeKey('ride.error.addressNotFound'));
        return;
      }
    } else {
      this.homeBase = null;
      this._homeLearningRadiusKm = null;
      try { localStorage.removeItem('canalRecall.homeLearningRadius.v1'); } catch (_) { /* ignore */ }
    }
    if (this.routePattern === 'here') {
      try {
        if (!(isReroll && this.gpsOrigin)) {
          this._setRouteError(routeKey('ride.status.findingYou'));
          const city = this._activeCity();
          const Route = window.CanalRecallRoute;
          this.gpsOrigin = await Route.resolveGpsOrigin({
            cityName: city.name,
            viewbox: city.geocodeViewbox,
            readFix: Route.browserGpsReader(navigator.geolocation, window.isSecureContext),
          });
        }
      } catch (error) {
        this.gpsOrigin = null;
        this._setRouteError(error.message || routeKey('ride.error.location'));
        return;
      }
    } else {
      this.gpsOrigin = null;
    }

    const selectedDestination = freeRide ? null : this.routePois.find(poi => poi.id === this._overlay.store.getState().destinationId);
    if (selectedDestination) {
      const from = this.routePattern === 'home' ? this.homeBase
        : this.routePattern === 'here' ? this.gpsOrigin
          : this._pickDestinationNear(selectedDestination);
      if (from) this._launchPoiRoute(from, selectedDestination, { explicitDestination: true, userPicked: true });
      else this._setRouteError(routeKey('ride.error.noStartPoint'));
      return;
    }
    if (this.travelMode === 'transit' && this.routePattern === 'surprise') {
      const pair = this._pickTeachableTransitPair();
      if (pair) {
        this._launchPoiRoute(pair.from, pair.to);
        return;
      }
    }

    // Free Ride starts where the rider is (location already shared), else at
    // the next of a rotation of the city's hand-picked landmarks, in the
    // thick of things, not at a random extract POI in an industrial park.
    const pool = freeRide && curated.length >= 2 ? curated : this.routePois;
    const choices = pool.filter(poi => poi.id !== this.routeFrom?.id || pool.length < 3);
    // Review ride: with Plan review on, pick the pair that passes due names.
    this._reviewRoute = freeRide ? null : this._pickReviewRide(choices);
    if (this._reviewRoute) {
      this._launchPoiRoute(this._reviewRoute.from, this._reviewRoute.to);
      return;
    }
    const from = this.routePattern === 'home' ? this.homeBase
      : this.routePattern === 'here' ? this.gpsOrigin
        : freeRide ? await this._freeRideStart(pool, { isReroll })
          : CanalRecallRoute.pickSurpriseStart(choices, this._masterySamples());
    const dest = this.routePattern === 'home'
      ? this._pickHomeDestination(from)
      : this._pickDestinationNear(from);
    if (!from || !dest) {
      this._setRouteError(
        this.routePattern === 'here'
          ? routeKey('ride.error.planRoute')
          : routeKey('ride.error.notEnoughLandmarks'),
      );
      return;
    }
    this._launchPoiRoute(from, dest);
  }

  /**
   * Where a Free Ride starts (game/freeRideStart.ts): the rider's position when
   * location is already shared and inside the city (no prompt), else the next
   * place in a rotation of well-known spots. A re-roll after an unreachable
   * start skips GPS, so a stranded fix cannot repeat.
   */
  async _freeRideStart(pool, { isReroll = false } = {}) {
    const Route = window.CanalRecallRoute;
    // A Cmd-K jump (_jumpToPlace) names the start once; a re-roll after it falls back to the rotation.
    const jump = this._freeRideStartOverride;
    this._freeRideStartOverride = null;
    if (jump && !isReroll) return jump;
    if (!isReroll) {
      const here = await this._tourHere();
      const gps = here && Route.freeRideGpsStart({ lat: here[1], lng: here[0] }, this._activeCity().geocodeViewbox);
      if (gps) return gps;
    }
    let store = null;
    try { store = window.localStorage; } catch (_) { /* storage unavailable */ }
    return Route.nextFreeRideStart(pool, store);
  }

  /**
   * Cmd/Ctrl-K jump (game/placeJump.ts): a Free Ride from the chosen place.
   * Switches the route pattern to Free Ride, which shows names freely, so a
   * jump during a quiz ride ends that ride rather than revealing its answer.
   */
  async _jumpToPlace(place) {
    if (!this._overlay || !place || !Number.isFinite(place.lat) || !Number.isFinite(place.lng)) return;
    if (this._prefs().routePattern !== 'free') this._overlay.store.patchPrefs({ routePattern: 'free' }, this._overlayZoom());
    this._freeRideStartOverride = { id: 'jump', name: place.name, lat: place.lat, lng: place.lng };
    await this._startConfiguredRoute();
  }

  /** Prefer two-leg transfers so surprise play teaches changing lines. */
  _pickTeachableTransitPair() {
    const Transit = window.CanalRecallTransit;
    const load = this._transitPlayLoad
      || (this.osmLoader && this.osmLoader.transitLoad);
    if (!Transit || !load || typeof Transit.pickTeachableTransitPair !== 'function') return null;
    const anchors = this.routePois && this.routePois.length
      ? this.routePois
      : Transit.transitRouteAnchors(load);
    return Transit.pickTeachableTransitPair(
      load,
      this._transitTransfersCatalog
        || (this.osmLoader && this.osmLoader.transitTransfers)
        || null,
      anchors,
      { preferTransfer: 0.7 },
    );
  }

  // A destination far enough to be a journey but inside the same fetched map
  // window as the origin. Falls back to any other POI if nothing is in range.

  // The geographic rules live in game/routeSelection.ts, where they are tested
  // without generating routes until one looks wrong.
  /**
   * Plan review (skip mastered) plus names due in this city: the landmark pair
   * whose line passes the most of them, inside the pattern's usual range.
   * Null falls through to the ordinary pickers. See routeSelection.pickReviewRoute.
   */
  /** Names due for review in this city (streets, canals, bridges; not stops). */
  _dueReviewNames() {
    if (!this.recall || typeof this.recall.dueReviews !== 'function') return null;
    const cityId = this.cityId || 'amsterdam';
    const now = Date.now();
    const names = this.recall.dueReviews()
      .filter(place => place.cityId === cityId && place.dueAt <= now && place.type !== 'stop' && place.name)
      .map(place => place.name);
    return names.length ? new Set(names) : null;
  }

  _pickReviewRide(choices, fromOverride = null) {
    const Route = window.CanalRecallRoute;
    if (!Route || !Route.pickReviewRoute || !this._prefs().skipMastered || this.travelMode === 'transit') return null;
    if (!this.recall || typeof this.recall.dueReviews !== 'function') return null;
    const cityId = this.cityId || 'amsterdam';
    const now = Date.now();
    const due = this.recall.dueReviews().filter(place => place.cityId === cityId && place.dueAt <= now && place.type !== 'stop');
    if (!due.length) return null;
    const from = fromOverride || (this.routePattern === 'home' ? this.homeBase
      : this.routePattern === 'here' ? this.gpsOrigin : null);
    if (this.routePattern !== 'surprise' && !from) return null;
    let maxKm = Route.ROUTE_POI_MAX_PAIR_KM;
    let pois = from ? this.routePois : choices;
    let recentIds = [];
    // Home rides stay inside the learning ring round home, also when the next
    // ride starts from the last arrival.
    if (this.routePattern === 'home' && this.homeBase) {
      const samples = typeof this.recall.homeMasterySamples === 'function' ? this.recall.homeMasterySamples(cityId) : [];
      this._homeLearningRadiusKm = Route.homeLearningRadiusKm(this.homeBase, samples);
      const ringKm = this._homeLearningRadiusKm * Route.HOME_RADIUS_OVERSHOOT;
      maxKm = from === this.homeBase ? ringKm : Math.min(Route.ROUTE_POI_MAX_PAIR_KM, 2 * ringKm);
      pois = this.routePois.filter(poi => Route.kmBetween(poi, this.homeBase) <= ringKm
        && (from === this.homeBase || Route.kmBetween(poi, from) >= Route.HOME_NEXT_MIN_KM));
      recentIds = this._recentHomeDestinationIds();
    }
    // Teach first: every ride ends at a named place, never on the hidden street under review.
    const allowStop = !(this._teachFirstOn && this._teachFirstOn());
    return Route.pickReviewRoute({ pois, due, from, maxKm, recentIds, samples: this._masterySamples(), allowStop });
  }

  /** Stretches of a review via's street for the planner to ride along,
   *  longest first: a long piece is more often a through street than a
   *  cul-de-sac stub, and teaches more of the name. A single point would let
   *  the ride touch it and turn back. The planner drops those ending in a
   *  dead end and tries the first three of the rest. */
  _reviewViaPoints(via, snap) {
    const centre = snap({ id: 'review-via', name: '', lat: via.center[0], lng: via.center[1] });
    if (!centre || !this.track) return [];
    const stretches = [];
    for (const segment of this.track.segments) {
      if (segment.name !== via.name || !segment.points || segment.points.length < 2) continue;
      const a = segment.points[0], b = segment.points[segment.points.length - 1];
      // The same name elsewhere in the city is another street.
      if (Math.hypot((a.x + b.x) / 2 - centre.x, (a.y + b.y) / 2 - centre.y) > REVIEW_VIA_RADIUS) continue;
      let length = 0;
      for (let i = 1; i < segment.points.length; i++) {
        length += Math.hypot(segment.points[i].x - segment.points[i - 1].x, segment.points[i].y - segment.points[i - 1].y);
      }
      stretches.push({ length, stretch: [{ x: a.x, y: a.y }, { x: b.x, y: b.y }] });
    }
    stretches.sort((p, q) => q.length - p.length);
    return stretches.slice(0, REVIEW_VIA_STRETCHES).map(entry => entry.stretch);
  }

  /** Where a review stop's ride ends: the dead end of its street near the
   *  due place, so the whole cul-de-sac is ridden and its question opens
   *  before arrival. Failing a dead end, the nearest point of the street.
   *  Null when no way of that name is near (the same name elsewhere is
   *  another street). */
  _reviewStopPoint(poi, lat, lng, segments) {
    const centre = this.osmLoader.latLngToGamePoint(poi.lat, poi.lng, lat, lng, segments, REVIEW_VIA_RADIUS);
    if (!centre || !this.track) return null;
    const ends = [];
    let nearest = null, nearestGap = Infinity;
    for (const segment of this.track.segments) {
      if (segment.name !== poi.reviewStop || !segment.points || segment.points.length < 2) continue;
      for (const point of segment.points) {
        const gap = Math.hypot(point.x - centre.x, point.y - centre.y);
        if (gap < nearestGap) { nearestGap = gap; nearest = point; }
      }
      ends.push({ end: segment.points[0], segment }, { end: segment.points[segment.points.length - 1], segment });
    }
    if (!nearest || nearestGap > REVIEW_VIA_RADIUS) return null;
    // A dead end: an end no other way's point touches.
    const touches = ({ end, segment }) => this.track.segments.some(other => other !== segment && other.points
      && other.points.some(point => Math.hypot(point.x - end.x, point.y - end.y) <= JUNCTION_STITCH_RADIUS));
    const deadEnds = ends
      .filter(entry => Math.hypot(entry.end.x - centre.x, entry.end.y - centre.y) <= REVIEW_VIA_RADIUS && !touches(entry))
      .map(entry => entry.end);
    deadEnds.sort((a, b) => Math.hypot(a.x - centre.x, a.y - centre.y) - Math.hypot(b.x - centre.x, b.y - centre.y));
    const end = deadEnds[0] || nearest;
    return { x: end.x, y: end.y };
  }

  /** Arrival at a review stop waits for its question; see
   *  routeSelection.reviewStopHoldsArrival. */
  _reviewStopHoldsArrival(dt) {
    const stop = this.routeTo && this.routeTo.reviewStop;
    const Route = window.CanalRecallRoute;
    if (!stop || !Route || !Route.reviewStopHoldsArrival) return false;
    this._reviewStopWait = (this._reviewStopWait || 0) + dt;
    return Route.reviewStopHoldsArrival({
      stop,
      promptOpen: !!this.quizPromptName,
      revealed: !!(this.revealedNames && this.revealedNames.has(stop)),
      waitedSeconds: this._reviewStopWait,
    });
  }

  /** Practised places in this city: the fame tier opens the tail where the rider knows the streets. */
  _masterySamples() {
    return this.recall && typeof this.recall.homeMasterySamples === 'function'
      ? this.recall.homeMasterySamples(this.cityId || 'amsterdam')
      : [];
  }

  _pickDestinationNear(from, alsoExcludeId = null) {
    return CanalRecallRoute.pickDestinationNear(this.routePois, from, undefined, alsoExcludeId, this._masterySamples());
  }

  /** Where recent rides from this home ended, most recent first. */
  _recentHomeDestinationsKey() {
    return CanalRecallRoute.recentDestinationsKey(
      this.cityId || 'amsterdam', (this._prefs().homeAddress || '').trim());
  }

  _recentHomeDestinationIds() {
    try {
      return CanalRecallRoute.readRecentDestinations(localStorage, this._recentHomeDestinationsKey());
    } catch (_) { return []; }
  }

  /** Remember where a home-mode ride really goes, so the next pick avoids it. */
  _rememberHomeDestination(poi) {
    if (this.routePattern !== 'home' || !this.homeBase || !poi || !poi.id || poi.id === 'home') return;
    try {
      CanalRecallRoute.recordRecentDestination(localStorage, this._recentHomeDestinationsKey(), poi.id);
    } catch (_) { /* ignore */ }
  }

  /** Home pattern: closer + novel destinations inside an expanding learning
   *  ring round home. `from` is home, or the last arrival on a next ride. */
  _pickHomeDestination(from, alsoExcludeId = null) {
    const samples = this.recall && typeof this.recall.homeMasterySamples === 'function'
      ? this.recall.homeMasterySamples(this.cityId || 'amsterdam')
      : [];
    const home = this.homeBase || from;
    const picked = CanalRecallRoute.pickHomeDestination(
      this.routePois, home, samples, undefined, alsoExcludeId, this._recentHomeDestinationIds(),
      from === home ? null : from);
    if (picked) {
      this._homeLearningRadiusKm = picked.radiusKm;
      try {
        localStorage.setItem('canalRecall.homeLearningRadius.v1', JSON.stringify({
          cityId: this.cityId || 'amsterdam',
          address: (this._prefs().homeAddress || '').trim(),
          radiusKm: picked.radiusKm,
          at: Date.now(),
        }));
      } catch (_) { /* ignore */ }
      return picked.poi;
    }
    this._homeLearningRadiusKm = null;
    return this._pickDestinationNear(from, alsoExcludeId);
  }

  // Nearest POI to `target` that actually snaps onto the mapped network.

  _nearestSnappableDestination(target, segments, centreLat, centreLng, snapLimit, excludeId = null) {
    return CanalRecallRoute.nearestSnappableDestination(this.routePois, target,
      poi => this.osmLoader.latLngToGamePoint(poi.lat, poi.lng, centreLat, centreLng, segments, snapLimit),
      excludeId);
  }

  // Closest reachable stand-in for an unroutable destination, chosen from the
  // same POI pool and scored by how near it is to the original.

  _retargetToReachableDestination(start, originalFinish, segments, centreLat, centreLng) {
    const shortlist = CanalRecallRoute.rankRetargetCandidates(
      this.routePois, start, originalFinish,
      poi => this.osmLoader.latLngToGamePoint(poi.lat, poi.lng, centreLat, centreLng, segments, MAX_SNAP_DIST),
      MIN_START_FINISH_DIST, this.routeFrom?.id ?? null);
    // One Dijkstra covers the whole graph, so there is no reason to cap how
    // many candidates are tested for reachability — only the snap-distance
    // search above is expensive per candidate.
    const hit = this.track.findRouteToFirstReachable(start, shortlist.map(entry => entry.point));
    if (!hit) return null;
    const chosen = shortlist[hit.index];
    return { poi: chosen.poi, finish: chosen.point, path: hit.path };
  }

  // A name goes on the map the moment the player has seen it.

  _updateLiveRouteLine() {
    if (!(this._routeLineShown ? this._routeLineShown() : this.routeOptions.line) || !this.routePath || this.routePath.length < 2) return;
    // While a junction call is open the line stops at the corner and is not planned round it (junctionCallRuntime.ts).
    const callEnd = this._junctionLineEnd ? this._junctionLineEnd() : null;
    const decision = CanalRecallRoute.advanceLiveRoute(
      { index: this._liveRouteIndex, rerouteTimer: this._rerouteTimer },
      this.routePath, this.player, 0);
    this._rerouteTimer = decision.state.rerouteTimer;
    let bestIndex = decision.nearestIndex;
    if (decision.shouldReroute && !callEnd) {
      const fresh = this.track.findRoute({ x: this.player.x, y: this.player.y }, this.track.finishPoint);
      if (fresh && fresh.length >= 2) {
        this.routePath = fresh;
        bestIndex = 0;
        this._liveRouteIndex = -1;
      }
    }
    if (this._liveRouteIndex === bestIndex && this._liveRoutePath) return;
    this._liveRouteIndex = bestIndex;
    this._liveRoutePath = callEnd
      ? [...this.routePath.slice(Math.min(bestIndex, callEnd.at), callEnd.at + 1), { x: callEnd.x, y: callEnd.y }]
      : CanalRecallRoute.routeAhead(this.routePath, bestIndex, this.track.finishPoint);
  }

  // Great-circle-ish distance in km; fine at city scale.
  static _kmBetween(a, b) {
    const latKm = (a.lat - b.lat) * 111.32;
    const lngKm = (a.lng - b.lng) * 111.32 * Math.cos(a.lat * Math.PI / 180);
    return Math.hypot(latKm, lngKm);
  }

  // Widen the destination pool from the 11 hand-written POIs to the whole
  // prominence-ranked landmark extract. Non-blocking: the curated list stays
  // usable if this fetch fails or is slow.

  /** Loads the destination pool; `_routePoiCatalogReady` lets a share-link boot wait for it to name its ends. */
  _routePoiCatalogKey() {
    return `${this._activeCity().id}:${this.travelMode === 'transit' ? 'transit' : 'landmarks'}`;
  }

  _loadRoutePoiCatalog() {
    const ready = this._loadRoutePoiCatalogNow();
    this._routePoiCatalogReady = ready.catch(() => {});
    // The briefing is up: build this city's streets for the ride while the player reads it.
    this._routePoiCatalogReady.then(() => this._scheduleCityWorldPrep());
    this._routePoiCatalogLoading = { key: this._routePoiCatalogKey(), ready: this._routePoiCatalogReady };
    return ready;
  }

  /**
   * The catalogue for this city and mode, loading it only if the briefing has
   * not already (or the last load fell back to the curated list). Starting a
   * ride re-downloaded and re-parsed the 0.8 MB landmark extract the menu had
   * just loaded: ~0.7 s of the time to ride at 20 Mbit/s (#136).
   */
  async _ensureRoutePoiCatalog() {
    const key = this._routePoiCatalogKey();
    if (this._routePoiCatalogLoading && this._routePoiCatalogLoading.key === key) await this._routePoiCatalogLoading.ready;
    if (this._routePoiCatalogLoadedKey === key) return;
    await this._loadRoutePoiCatalog();
  }

  async _loadRoutePoiCatalogNow() {
    const city = this._activeCity();
    if (this.travelMode === 'transit') {
      // Transit anchors replace routePois, so the landmark catalogue is no longer the one loaded.
      this._routePoiCatalogLoadedKey = null;
      await this._loadTransitRoutePois(city);
      return;
    }
    const curated = this._curatedRoutePois();
    try {
      const catalogUrl = `${city.extractPath}/landmarks.json`;
      const response = await fetch(new URL(catalogUrl, window.location.href));
      if (!response.ok) throw new Error(`landmark catalog ${response.status}`);
      const features = CanalRecallRoute.mergeManualPoiFeatures(await response.json(), city.id);
      // Stamps count the same hand-modelled destinations the picker offers (collection/browser.ts).
      if (window.CanalCollection && city.id === 'amsterdam') window.CanalCollection.setPool(features);
      // Pool rules (teachable, deduplicated, in range, most notable first)
      // live in game/routeDestinationPool.ts, shared with the audit scripts.
      const pool = CanalRecallRoute.buildRouteDestinationPool(features, curated,
        { center: city.center, maxKmFromCentre: ROUTE_POI_MAX_KM_FROM_CENTRE, cityId: city.id });
      const extras = pool.pois.slice(curated.length);
      if (pool.removed.length) console.info(`Route destinations: ${pool.removed.length} duplicates folded`, pool.removed);
      this.routePois = [...curated, ...extras];
      this._overlay.store.setRoutePois(this.routePois);
      // Rebuild destination selects from the active city's pool.
      if (this._routeFrom && this._routeTo) {
        this._routeFrom.innerHTML = '';
        this._routeTo.innerHTML = '';
        for (const poi of this.routePois) {
          this._routeFrom.add(new Option(poi.name, poi.id));
          this._routeTo.add(new Option(poi.name, poi.id));
        }
        if (this.routeFrom) this._routeFrom.value = this.routeFrom.id;
        if (this.routeTo) this._routeTo.value = this.routeTo.id;
      }
      console.info(`Route destinations (${city.name}): ${this.routePois.length} (${curated.length} curated + ${extras.length} from the extract)`);
      this._routePoiCatalogLoadedKey = `${city.id}:landmarks`;
    } catch (error) {
      this._routePoiCatalogLoadedKey = null;
      this.routePois = [...curated];
      this._overlay.store.setRoutePois(this.routePois);
      console.warn('Landmark route catalog unavailable, using the curated list:', error);
    }
  }

  async _loadTransitRoutePois(city) {
    const Transit = window.CanalRecallTransit;
    try {
      const dataUrl = new URL(`${city.extractPath}/transit-network.json`, window.location.href);
      const response = await fetch(dataUrl);
      if (!response.ok) throw new Error(`transit-network ${response.status}`);
      const network = await response.json();
      const load = Transit.adaptTransitNetwork(network, {
        playableRefs: [],
        playableModes: Transit.TRANSIT_DRIVEABLE_MODES,
        cityId: city.id,
      });
      this._transitPlayLoad = load;
      this.routePois = Transit.transitRouteAnchors(load);
      this._overlay.store.setRoutePois(this.routePois);
      try {
        const transferUrl = new URL(`${city.extractPath}/transit-transfers.json`, window.location.href);
        const transferResponse = await fetch(transferUrl);
        this._transitTransfersCatalog = transferResponse.ok ? await transferResponse.json() : null;
      } catch (_) {
        this._transitTransfersCatalog = null;
      }
      if (this._routeFrom && this._routeTo) {
        this._routeFrom.innerHTML = '';
        this._routeTo.innerHTML = '';
        for (const poi of this.routePois) {
          this._routeFrom.add(new Option(poi.name, poi.id));
          this._routeTo.add(new Option(poi.name, poi.id));
        }
      }
      console.info(`Transit destinations (${city.name}): ${this.routePois.length} stop anchors`);
    } catch (error) {
      this.routePois = [];
      this._overlay.store.setRoutePois(this.routePois);
      this._transitPlayLoad = null;
      this._transitTransfersCatalog = null;
      console.warn('Transit route anchors unavailable:', error);
    }
  }

  /** Phase E: single- or two-leg plan between the chosen stop anchors. */
  _planTransitConnection() {
    const Transit = window.CanalRecallTransit;
    const load = this.osmLoader && this.osmLoader.transitLoad;
    this._transitConnectionPlan = null;
    this._transitLegIndex = 0;
    this._transitFinalFinish = null;
    if (!Transit || !load || typeof Transit.planTransitConnection !== 'function') return;
    const fromId = Transit.resolveRouteStopId(load.stops, this.routeFrom);
    const toId = Transit.resolveRouteStopId(load.stops, this.routeTo);
    if (!fromId || !toId) return;
    const plan = Transit.planTransitConnection(
      load,
      this.osmLoader.transitTransfers || null,
      fromId,
      toId,
    );
    this._transitConnectionPlan = plan;
    if (plan && plan.legs.length > 1) {
      console.info(
        `Transit connection: ${plan.legs.map((leg) => leg.lineName).join(' → ')}`
        + (plan.transferStopId ? ` (change at ${plan.transferStopId})` : ''),
      );
    }
  }

  /** Lock the road guard onto the active leg; for leg 0 of a transfer, finish at the hub. */
  _beginTransitLeg(legIndex) {
    const Transit = window.CanalRecallTransit;
    const plan = this._transitConnectionPlan;
    const load = this.osmLoader && this.osmLoader.transitLoad;
    if (!this.track || typeof this.track.setPreferredCorridor !== 'function') return;

    this._transitLegIndex = legIndex;
    const leg = Transit && Transit.currentTransitLeg
      ? Transit.currentTransitLeg(plan, legIndex)
      : (plan && plan.legs && plan.legs[legIndex]) || null;
    if (leg) this.track.setPreferredCorridor(leg.lineName);
    else this.track.setPreferredCorridor(null);

    if (!plan || !Transit || !load) return;

    if (legIndex === 0 && Transit.canAdvanceTransitLeg && Transit.canAdvanceTransitLeg(plan, 0)) {
      const hub = load.stops.find((stop) => stop.stopId === plan.transferStopId);
      if (hub && hub.center && this.track.finishPoint) {
        this._transitFinalFinish = {
          x: this.track.finishPoint.x,
          y: this.track.finishPoint.y,
        };
        const hubWorld = this._toWorld(hub.center[0], hub.center[1]);
        if (hubWorld) {
          this.track.finishPoint = hubWorld;
          if (this.player) {
            this._routeLearningPlan = this.track.planRoute(
              { x: this.player.x, y: this.player.y },
              hubWorld,
            );
          } else if (this.track.startPoint) {
            this._routeLearningPlan = this.track.planRoute(this.track.startPoint, hubWorld);
          }
          this.routePath = this._routeLearningPlan ? this._routeLearningPlan.path : this.routePath;
          if (typeof this._idealRouteLength === 'function') {
            this._plannedRouteLengthPx = this._idealRouteLength();
          }
        }
      }
    }
  }

  /**
   * Board the second leg at the hub. Returns true when the race should continue
   * instead of finishing.
   */
  _tryAdvanceTransitLeg() {
    const Transit = window.CanalRecallTransit;
    const plan = this._transitConnectionPlan;
    if (!Transit || !plan || typeof Transit.advanceTransitLeg !== 'function') return false;
    const advanced = Transit.advanceTransitLeg(plan, this._transitLegIndex || 0);
    if (!advanced) return false;
    if (!this._transitFinalFinish || !this.track || !this.player) return false;

    this._transitLegIndex = advanced.legIndex;
    this.track.setPreferredCorridor(advanced.lineName);
    this._activeTransitLine = '';
    this.quizCurrentName = '';
    this.quizFeedback = `Change to ${advanced.lineName}`;
    this.track.finishPoint = this._transitFinalFinish;
    this._transitFinalFinish = null;
    this._routeLearningPlan = this.track.planRoute(
      { x: this.player.x, y: this.player.y },
      this.track.finishPoint,
    );
    this.routePath = this._routeLearningPlan ? this._routeLearningPlan.path : [];
    this._plannedRouteLengthPx = this._idealRouteLength ? this._idealRouteLength() : 0;
    if (this.vectorMap && this.routePath) {
      this.vectorMap.setRoute(this.routePath, this.osmLoader, this.routeOptions.line);
    }
    console.info(`Transit leg 2: riding ${advanced.lineName} to destination`);
    return true;
  }

  _resolveSharedEndpoints() {
    const R = window.CanalRecallRoute;
    if (!R || typeof R.resolveSharedEndpoint !== 'function') return;
    if (this.routeTo && this.routeTo.unresolved) {
      this.routeTo = R.resolveSharedEndpoint(this.routePois || [], this.routeTo, 'finish');
    }
    if (this.routeFrom && this.routeFrom.unresolved) {
      this.routeFrom = R.resolveSharedEndpoint(this.routePois || [], this.routeFrom, 'start', { excludeId: this.routeTo && this.routeTo.id });
    }
  }

  _isGenerousSnapOrigin(poi) {
    return !!(poi && (poi.id === 'home' || poi.id === 'here'));
  }

  _launchPoiRoute(from, to, { explicitDestination = false, userPicked = false } = {}) {
    this.routeFrom = from;
    this.routeTo = to;
    // A destination the rider chose in route setup: a run reload keeps it
    // even when the pool would not deal it (chainedRun.judgeResumedLeg).
    this._routeToUserPicked = userPicked;
    // Remember home rides so the next launch picks somewhere else. Swaps
    // made while planning (snap, review runner-up) are remembered too.
    this._rememberHomeDestination(to);
    this._applyPrefsToRuntime(this._prefs());
    document.querySelector('#canal-card p').textContent = this.travelMode === 'car' ? 'Which street are you on now?' : 'Which waterway are you on now?';
    this._setRouteError('');
    this._overlay.store.setSetupOpen(false);
    this._onLocationSelected(
      (from.lat + to.lat) / 2,
      (from.lng + to.lng) / 2,
      { lat: from.lat, lng: from.lng },
      { lat: to.lat, lng: to.lng },
      { explicitDestination }
    );
  }

  // ---- Themed tours (src/canalRecall/game/tourRoute.ts, js/tours.bundle.js) ----

  /** Tours for the setup picker; Amsterdam only. Stop names are never listed. */
  async _loadTourCatalog() {
    const T = window.CanalRecallTours;
    if (!T) return [];
    const city = this._activeCity();
    if (city.id !== 'amsterdam') {
      if (this._overlay) this._overlay.store.setTours([]);
      return [];
    }
    if (!this._tourCatalog) this._tourCatalog = T.loadTours(city.extractPath);
    const tours = await this._tourCatalog;
    if (this._overlay) {
      this._overlay.store.setTours(tours.map(tour => ({
        id: tour.id, title: tour.title, theme: tour.theme, stopCount: tour.stops.length, checked: T.tourCheckedLabel(tour),
      })));
    }
    return tours;
  }

  async _startTourFromLink(tourId) {
    const tours = await this._loadTourCatalog();
    if (!tours.some(tour => tour.id === tourId)) {
      this._setRouteError(routeKey('ride.error.tourUnavailable'));
      return;
    }
    this._overlay.store.setTourId(tourId);
    this._startConfiguredRoute();
  }

  /** Start a tour at its first stop: tours are bike rides from stop to stop. */
  async _startTour(tourId) {
    const T = window.CanalRecallTours;
    const tours = await this._loadTourCatalog();
    const tour = T && tours.find(candidate => candidate.id === tourId);
    if (!tour) { this._tour = null; this._setRouteError(routeKey('ride.error.tourUnavailableShort')); return; }
    // Tours ride by bike in Amsterdam, leading in to the first stop from the
    // rider's location (only when location is already allowed) or a hub. That is the tour's setting, not the player's:
    // snapshot what it changes, restore it when the tour ends, never save it.
    const { patch, restore } = T.tourPrefsOverride(this._prefs(), this._tourPrefsRestore);
    this._tourPrefsRestore = restore;
    if (Object.keys(patch).length) this._overlay.store.patchPrefs(patch, this._overlayZoom());
    this._applyPrefsToRuntime(this._prefs(), { persist: true, applySound: false });
    this._reviewRoute = null;
    this.homeBase = null;
    this.gpsOrigin = null;
    await this._loadRoutePoiCatalog();
    const start = T.chooseTourStart(tour, await this._tourHere());
    this._tour = { tour, state: T.startTour(tour, start), completed: false };
    T.saveTourState(this._tour.state);
    this._launchTourLeg();
  }

  /**
   * Leave the tour. With `restorePrefs`, the travel mode, city and route the
   * tour overrode go back to the player's own, in setup and in storage.
   * Returns true when that changed a setting.
   */
  _endTour({ restorePrefs = true } = {}) {
    this._tour = null;
    const restore = this._tourPrefsRestore;
    this._tourPrefsRestore = null;
    if (!restorePrefs || !restore || !Object.keys(restore).length || !this._overlay) return false;
    this._overlay.store.patchPrefs(restore, this._overlayZoom());
    this._applyPrefsToRuntime(this._prefs(), { persist: true, applySound: false });
    return true;
  }

  /** The rider's [lng, lat] when location is already granted; never prompts. */
  async _tourHere() {
    try {
      if (!navigator.geolocation || !navigator.permissions || !window.isSecureContext) return null;
      const status = await navigator.permissions.query({ name: 'geolocation' });
      if (status.state !== 'granted') return null;
      const fix = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 4000, maximumAge: 120000 }));
      return [fix.coords.longitude, fix.coords.latitude];
    } catch (_) { return null; }
  }

  /** Ride the tour's current leg. A stop whose name would answer a street
   *  question is held back until arrival (tourRoute.tourDestination). */
  _launchTourLeg() {
    const T = window.CanalRecallTours;
    if (!this._tour || !T) return;
    const { tour, state } = this._tour;
    const leg = T.nextLeg(state, tour);
    if (!leg) return;
    // The lead-in starts at the rider ('here', private) or a hub; after it the
    // start is the stop just reached, already named.
    const start = state.start;
    const from = leg.fromIndex < 0
      ? { id: start.private ? 'here' : 'tour-start', name: start.name, lat: start.lngLat[1], lng: start.lngLat[0] }
      : leg.fromIndex > 0 || state.start ? T.stopAsRoutePoi(tour, leg.fromIndex) : T.tourDestination(tour, leg.fromIndex);
    const to = T.tourDestination(tour, leg.toIndex);
    if (leg.fromIndex > 0) this._skipNextIntro = true;
    this._launchPoiRoute(from, to, { explicitDestination: true });
  }

  /**
   * Arrival bookkeeping, called by game.js once per finish. A landmark stamp
   * only for the destination the ride was going to: the finish card's
   * nearest-landmark fallback (220 px) may show a neighbour, which must not
   * stamp. Then a tour arrival advances the tour and, at its last stop,
   * stamps the tour.
   */
  _recordArrival(arrived) {
    const C = window.CanalCollection;
    const to = this.routeTo;
    this._finishStamp = null;
    this._tourArrival = null;
    if (C && arrived && to) {
      const chosen = to.landmarkId || (typeof to.id === 'string' && to.id.startsWith('lm-') ? to.id.slice(3) : '');
      if (chosen && arrived.id === chosen) {
        const result = C.record({ id: arrived.id, name: arrived.name, how: 'arrived' });
        if (result && result.isNew) {
          const progress = C.progress();
          this._finishStamp = { kind: 'poi', name: result.record.name, isNew: true, earned: progress.earned, total: progress.total };
        }
      }
    }
    const T = window.CanalRecallTours;
    if (!this._tour || !T || !to || !to.tourStop) return;
    const { tour } = this._tour;
    const leg = T.nextLeg(this._tour.state, tour);
    if (!leg) return;
    const step = T.advanceOnArrival(this._tour.state, tour);
    this._tour.state = step.state;
    T.saveTourState(step.state);
    this._tourArrival = T.tourArrival(tour, leg.toIndex, step.completed);
    if (step.completed) {
      this._tour.completed = true;
      const result = C && C.record({ kind: 'tour', id: tour.id, name: tour.title });
      if (result) this._finishStamp = { kind: 'tour', name: tour.title, isNew: result.isNew, earned: 0, total: 0 };
    }
  }

  /**
   * Enter on the finish card: ride on from where this route ended, not the
   * same route again (user report 2026-09-29). A review ride when Plan review
   * has something due near the arrival, else a destination in pairing range
   * that is not the start just left. Transit pairs are chosen for their
   * transfers, so they replay.
   */
  _startNextRouteFromArrival() {
    const from = this.routeTo;
    const replay = () => { this._setupRace(); this.state = GameState.RACING; this._beginIntro(); };
    if (!from || this.travelMode === 'transit') { replay(); return; }
    this._reviewRoute = this._pickReviewRide(this.routePois, from);
    // In a run (chainedRunRuntime.ts) the next stop is dealt 1–3 km on; null outside one.
    const runStop = !this._reviewRoute && typeof this._pickRunNextStop === 'function' ? this._pickRunNextStop(from) : null;
    const dest = this._reviewRoute ? this._reviewRoute.to : runStop || this._pickDestinationNear(from, this.routeFrom ? this.routeFrom.id : null);
    if (!dest) { replay(); return; }
    this._launchPoiRoute(from, dest);
  }

  /**
   * Next ride in home mode: no ride back home. Start where this one ended and
   * pick another landmark inside the learning ring round home, which widens
   * as nearby names are learned (user request 2026-10-10).
   */
  _startNextHomeLeg() {
    if (!this.homeBase) return;
    const from = this.routeTo && this.routeTo.id !== 'home' && !this.routeTo.reviewStop ? this.routeTo : this.homeBase;
    this.homeLeg = 'outbound';
    this._reviewRoute = this._pickReviewRide(this.routePois, from);
    const dest = this._reviewRoute ? this._reviewRoute.to
      : this._pickHomeDestination(from, from === this.homeBase ? (this.routeFrom && this.routeFrom.id) : from.id);
    if (!dest) { this._launchPoiRoute(this.homeBase, this._pickHomeDestination(this.homeBase)); return; }
    this._launchPoiRoute(from, dest);
  }

  _returnToRouteSetup(message) {
    this._setRouteError(message || '');
    this._openRouteSetup();
  }

  /** Leave the ride and show route setup (pause M, finish Esc, settings). */
  _openRouteSetup() {
    document.documentElement.classList.remove('direct-start');
    this._closeUtilityPanels();
    if (this.sound && typeof this.sound.silence === 'function') this.sound.silence();
    // Drop an in-flight quiz so it does not sit invisible under the setup rail.
    if (this.quizPromptName && this._prompt) {
      this.quizPromptName = '';
      this.quizPromptKind = null;
      this._prompt.style.display = 'none';
    }
    this.state = GameState.MENU;
    this._endFreeRide();
    // Leaving for setup ends a tour in progress, and setup shows the player's
    // own settings again; Start tour begins it again.
    this._endTour();
    if (this._overlay && this._overlay.store) this._overlay.store.setSetupOpen(true);
    history.replaceState(null, '', window.location.pathname);
  }

  /** Remove `?ride=` from the address once the landing card's ride has started, without a navigation. */
  _dropRideParam() {
    try {
      const url = new URL(window.location.href);
      if (!url.searchParams.has('ride')) return;
      url.searchParams.delete('ride');
      window.history.replaceState(window.history.state, '', url.toString());
    } catch {}
  }

  /**
   * Ride a run's stored leg after a reload, once the destination pool has
   * loaded and judged it (chainedRunRuntime `_runVetResumeLeg`): a leg dealt
   * before the fame tiers kept sending every reload to Meerpadkerk
   * (2026-11-14). A catalogue that failed to load holds only the curated
   * places, so the leg then stands unjudged.
   */
  async _launchResumedRunLeg(leg) {
    this._overlay.store.setSetupOpen(false);
    await this._ensureRoutePoiCatalog();
    // The rider started something else while the catalogue loaded.
    if (this.state !== GameState.MENU) return;
    const vetted = this._routePoiCatalogLoadedKey && typeof this._runVetResumeLeg === 'function'
      ? this._runVetResumeLeg(leg) : leg;
    if (!vetted) { this._overlay.store.setSetupOpen(true); return; }
    this._launchPoiRoute(vetted.from, vetted.to, { explicitDestination: true, userPicked: !!vetted.userPicked });
  }

  /**
   * `?at=lat,lng[,headingDeg]`: a testing aid so ride lists can link straight to a place. A street (bike)
   * ride starts at the point with a finish ~300 m ahead along the heading (degrees clockwise from north,
   * default 0); the bike faces down the route, so along the street it stands on (CanalRecallRoute.startHeading).
   * It is read before the landing cards and a run resume, so the link lands where it says on a fresh or a
   * mid-run profile, and it stays in the address (a reload replays it; route setup drops the query).
   * Returns false when the value does not parse, so the page boots as if it were absent.
   */
  _startAtLink(value) {
    const parts = String(value).split(',').map(s => Number(s.trim()));
    if (parts.length < 2 || parts.length > 3 || parts.some(n => !Number.isFinite(n))) return false;
    const [lat, lng, headingDeg = 0] = parts;
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return false;
    const AHEAD_M = 300, h = headingDeg * Math.PI / 180;
    const finishLat = lat + AHEAD_M * Math.cos(h) / 111132;
    const finishLng = lng + AHEAD_M * Math.sin(h) / (111320 * Math.cos(lat * Math.PI / 180));
    this._overlay.store.patchPrefs({ cityId: 'amsterdam', travelMode: 'car' }, this._overlayZoom());
    this._applyPrefsToRuntime(this._prefs());
    this.routeFrom = { id: 'shared-start', name: 'Shared start', lat, lng, sharedEndpoint: true, unresolved: true };
    this.routeTo = { id: 'shared-finish', name: 'Shared finish', lat: finishLat, lng: finishLng, sharedEndpoint: true, unresolved: true };
    this._overlay.store.setSetupOpen(false);
    this._onLocationSelected((lat + finishLat) / 2, (lng + finishLng) / 2, { lat, lng }, { lat: finishLat, lng: finishLng });
    return true;
  }

  /** Start riding without route setup (teachFirst.quickStartPatch); setup opens only if no ride can be made. */
  async _quickStart() {
    const Route = window.CanalRecallRoute, Prefs = window.CanalRecallPreferences;
    let saved = null;
    try { saved = localStorage.getItem(Prefs.PREFERENCES_STORAGE_KEY) ? this._prefs() : null; } catch (_) { /* storage unavailable */ }
    // "At once" also means no flight over the city first.
    this._skipNextIntro = true;
    this._overlay.store.patchPrefs({ cityId: 'amsterdam', ...Route.quickStartPatch(saved) }, this._overlayZoom());
    this._applyPrefsToRuntime(this._prefs());
    await this._startPastSetup();
  }

  /** A ride a link starts by itself shows the loading screen at once: the settings sheet used to stand there for
   *  seconds, as if it wanted an answer. It opens only if no ride can be made. */
  async _startPastSetup() {
    this._overlay.store.setSetupOpen(false);
    this.state = GameState.LOADING;
    const load = this._loadToken;
    await this._startConfiguredRoute();
    if (this._loadToken === load) this._openRouteSetup();
  }

  _checkShareLink() {
    const atParam = new URLSearchParams(window.location.search).get('at');
    if (atParam && this._startAtLink(atParam)) return;
    // `?tour=<id>` (the landing page's tour links) picks the tour and starts it.
    const tourParam = new URLSearchParams(window.location.search).get('tour');
    if (tourParam && !window.location.hash.startsWith('#race=')) {
      this._startTourFromLink(tourParam);
      return;
    }
    // `?ride=free` (the landing page's Free Ride link) starts Free Ride straight away.
    if (new URLSearchParams(window.location.search).get('ride') === 'free' && !window.location.hash.startsWith('#race=')) {
      // `&travel=` picks the mode, as for a shared route below; without one the saved choice stands.
      const travel = { bike: 'car', car: 'car', boat: 'boat', transit: 'transit' }[new URLSearchParams(window.location.search).get('travel')];
      this._overlay.store.patchPrefs({ cityId: 'amsterdam', routePattern: 'free', ...(travel ? { travelMode: travel } : {}) }, this._overlayZoom());
      if (travel) this._applyPrefsToRuntime(this._prefs());
      this._startPastSetup();
      return;
    }
    // The landing page's cards for a returning player (G2, src/canalRecall/landing/): `?ride=daily` rides
    // today's pair (routeSelection.dailyRidePair, the same for everyone on an Amsterdam date) and
    // `?ride=review` is a surprise ride with Plan review on, which passes the names due (pickReviewRoute).
    // `?delivery=1` (design rethink 2026-12-17): an oliebollen round instead of a ride; deliveryRuntime.ts.
    if (typeof this._deliveryOn === 'function' && this._deliveryOn() && !window.location.hash.startsWith('#race=')) {
      this._overlay.store.patchPrefs({ cityId: 'amsterdam', travelMode: 'car' }, this._overlayZoom());
      this._applyPrefsToRuntime(this._prefs());
      this._deliveryStart();
      return;
    }
    const landingRide = new URLSearchParams(window.location.search).get('ride');
    // A reload inside a run resumes the dealt leg before any landing card re-runs (#280: `?ride=daily`
    // stayed in the URL and restarted Today's ride, counting its stop twice); the param is dropped
    // once the ride has started, so a later reload is a plain reload.
    const openRunLeg = landingRide && typeof this._runResumeLeg === 'function' && !window.location.hash.startsWith('#race=') ? this._runResumeLeg() : null;
    if (openRunLeg) {
      this._dropRideParam();
      this._launchResumedRunLeg(openRunLeg);
      return;
    }
    // `?ride=go` ("Start a ride", design rethink change 7): ride at once with the saved settings, or on the
    // bike with the defaults; the settings stay behind the settings key.
    if (landingRide === 'go' && !window.location.hash.startsWith('#race=')) {
      this._dropRideParam();
      this._quickStart();
      return;
    }
    if ((landingRide === 'daily' || landingRide === 'review') && !window.location.hash.startsWith('#race=')) {
      this._dropRideParam();
      const session = window.__canalRecallSession = window.__canalRecallSession || {};
      session.landingCardChosen = landingRide;
      const Route = window.CanalRecallRoute;
      // The daily pair is a street ride (buurt to buurt; the default travel mode is boat and the waterways cannot reach a buurt centroid, #279).
      this._overlay.store.patchPrefs({ cityId: 'amsterdam', routePattern: 'surprise', ...(landingRide === 'review' ? { skipMastered: true } : {}), ...(landingRide === 'daily' ? { travelMode: 'car' } : {}) }, this._overlayZoom());
      this._applyPrefsToRuntime(this._prefs());
      const pair = landingRide === 'daily' && Route && Route.dailyRidePair
        ? Route.dailyRidePair(Route.dailyRideDateKey(), this._curatedRoutePois()) : null;
      if (pair) this._launchPoiRoute(pair.from, pair.to, { explicitDestination: true });
      else this._startPastSetup();
      return;
    }
    if (new URLSearchParams(window.location.search).get('ferry') === 'F3') {
      this._overlay.store.patchPrefs({ cityId: 'amsterdam', travelMode: 'car', viewMode: 'chase' }, this._overlayZoom());
      this._ferryPreviewRef = 'F3';
      this._launchPoiRoute(
        { id: 'ferry-3980940', name: 'Centraal Station ferry terminal', lat: 52.380606, lng: 4.899643 },
        { id: 'ferry-3980896', name: 'Buiksloterweg ferry terminal', lat: 52.382157, lng: 4.902990 },
        { explicitDestination: true },
      );
      return;
    }
    const hash = window.location.hash;
    // A reload inside a run (chainedRunRuntime.ts, G1) resumes the dealt leg instead of opening route setup.
    const runLeg = !hash.startsWith('#race=') && typeof this._runResumeLeg === 'function' ? this._runResumeLeg() : null;
    if (runLeg) { this._launchResumedRunLeg(runLeg); return; }
    if (!hash.startsWith('#race=')) return;
    const parts = hash.slice(6).split(',').map(Number);
    if (parts.length !== 6 || parts.some(n => !isFinite(n))) return;
    const [lat, lng, startLat, startLng, finishLat, finishLng] = parts;
    // A share link plays once; the next load starts from the menu.
    history.replaceState(null, '', window.location.pathname + window.location.search);
    // `?travel=car|boat|transit` picks the mode (the gallery's "See it in the game" asks for the street ride,
    // since a boat cannot reach most buildings; My progress's "Ride again" replays any mode); otherwise the
    // saved preference stands.
    // `travel=bike` is the street ride's name in the presentation (internally `car`); unrecognised, it left a
    // fresh profile on the default boat, and a street point then snapped to no waterway (2026-12-17).
    const travelParam = new URLSearchParams(window.location.search).get('travel');
    const travel = travelParam === 'bike' ? 'car' : travelParam;
    if (travel === 'car' || travel === 'boat' || travel === 'transit') {
      this._overlay.store.patchPrefs({ cityId: 'amsterdam', travelMode: travel }, this._overlayZoom());
      this._applyPrefsToRuntime(this._prefs());
    }
    // Bypass menu and map picker — load directly. Close route setup as a launch from it does, or the
    // ride loads hidden behind the setup rail and its hero photo (user report 2026-10-13).
    // My progress's "Ride again" marks a Home or Here replay (`&start=home|here`, routeHistory.ts), so the
    // replay records and shares as private rather than under a stale routeFrom name.
    const privateStart = new URLSearchParams(window.location.search).get('start');
    if (privateStart === 'home' || privateStart === 'here') {
      this.routeFrom = { id: privateStart, name: privateStart === 'home' ? 'Home' : 'Here', lat: startLat, lng: startLng };
    } else {
      this.routeFrom = { id: 'shared-start', name: 'Shared start', lat: startLat, lng: startLng, sharedEndpoint: true, unresolved: true };
    }
    // The hash holds points, not POIs: the setup screen's routeTo (by default the Rijksmuseum) must not
    // name a finish on the Amstel (teaser capture 2026-10-22). _onLocationSelected names both ends from
    // their coordinates once the destination pool has loaded (CanalRecallRoute.resolveSharedEndpoint).
    this.routeTo = { id: 'shared-finish', name: 'Shared finish', lat: finishLat, lng: finishLng, sharedEndpoint: true, unresolved: true };
    this._overlay.store.setSetupOpen(false);
    this._onLocationSelected(lat, lng, { lat: startLat, lng: startLng }, { lat: finishLat, lng: finishLng });
  }

  _setupRace() {
    this.cars = [];
    this.raceTime = 0;
    this._heldTime = 0;
    // The finish card's stamp line and tour card belong to the ride that earned them.
    this._finishStamp = null;
    this._tourArrival = null;
    if (window.CanalRouteHistory) window.CanalRouteHistory.beginRide(this);
    this.particles = new ParticleSystem();

    this._seenLandmarks = new Set();
    this._lastDriveByAt = null;
    this._answerStamp = null;
    this._seenStreetKnowledge = new Set();
    this._clearLandmarkNotice();

    this._lastTransitStopQuizAt = -Infinity;
    this._lastTransitLineQuizAt = -Infinity;
    this._lastTransitStreetQuizAt = -Infinity;
    this._lastTransitTransferQuizAt = -Infinity;
    this._quizzedTransitStops = new Set();
    this._quizzedTransitStreets = new Set();
    this._quizzedTransitTransfers = new Set();
    this._coldOpenDone = false;
    this._explorationRouteGain = null;
    this._finishPassportFresh = [];
    this._finishPlaceStreakLabel = null;
    this._activeTransitLine = '';
    this._transitLineStickyAt = null;
    this._transitConnectionPlan = null;
    this._transitLegIndex = 0;
    this._transitFinalFinish = null;
    this.quizPromptSubject = '';

    // Transit: plan legs and lock the corridor *before* spawn heading, so the
    // road under the vehicle is the first leg — not a crossing metro at the hub.
    if (this.travelMode === 'transit') {
      this._planTransitConnection();
      this._beginTransitLeg(0);
    } else if (this.track && typeof this.track.setPreferredCorridor === 'function') {
      this.track.setPreferredCorridor(null);
    }

    // No heading yet: this is the call that produces one. The explicit null is
    // what `check-road-name-heading.ts` accepts in place of `player.angle`.
    const startInfo = this.track.getNearestRoad(this.track.startPoint.x, this.track.startPoint.y, null);
    const startX = this.track.startPoint.x;
    const startY = this.track.startPoint.y;
    // The road's tangent points either way along it; face the way the route goes, so the
    // bike starts pointing down its line and the camera (which follows the heading) is behind it.
    const roadAngle = startInfo ? startInfo.angle : 0;
    const startAngle = window.CanalRecallRoute && window.CanalRecallRoute.startHeading
      ? window.CanalRecallRoute.startHeading(roadAngle, { x: startX, y: startY }, this.routePath, this.track.finishPoint)
      : roadAngle;

    // Player at start
    this.player = new PlayerCar(startX, startY, startAngle);
    this.player.controlMode = this.controlMode;
    // Absolute steering is screen-relative, so the player reads the camera's
    // rotation each frame.
    this.player.camera = this.camera;
    if (this.vectorMap.setSpoilerNames) {
      this.vectorMap.setSpoilerNames(this.track.segments.map(segment => segment.name).filter(Boolean), 'track');
    }
    this.player.isBoat = this.travelMode === 'boat';
    if (this.player.isBoat) {
      this.player.turnRate *= 1.18;
    } else {
      // Bike and transit both use corridor / road physics.
      this.player.turnRate *= PLAYER_CAR_TURN_MULT;
      this.player.driftFactor = PLAYER_CAR_DRIFT_FACTOR;
      this.player.maxSpeed *= PLAYER_CAR_SPEED_MULT;
      this.player.accel *= PLAYER_CAR_ACCEL_MULT;
      this.player.brakeForce *= PLAYER_CAR_BRAKE_MULT;
      this.player.liftOffBraking = PLAYER_CAR_LIFT_OFF_BRAKING;
    }
    if (this._ferryPreviewRef && this.travelMode === 'car') {
      const link = this.track.segments.find(segment => segment.ferryLink?.ref === this._ferryPreviewRef)?.ferryLink;
      if (link) {
        this.player.x = link.from.land.x;
        this.player.y = link.from.land.y;
        this.player.angle = Math.atan2(link.from.y - link.from.land.y, link.from.x - link.from.land.x);
      }
      this._ferryPreviewRef = null;
    }
    this.cars.push(this.player);
    this.learnedStopNames = new Set();

    // Canal Recall intentionally starts with a quiet network: the experiment
    // is navigation and name recall, not traffic avoidance. Transit must not
    // pre-reveal the line on the plaque — ask it after settle instead.
    // Mission punchline names the *destination*, never the start corridor.
    const brief = (typeof this._composeMissionBrief === 'function')
      ? this._composeMissionBrief()
      : null;
    if (this.travelMode === 'transit') {
      this.quizCurrentName = '';
      this.quizFeedback = (brief && brief.line) || '';
      // Replan from the player now that they exist (hub finish already set).
      if (this._transitConnectionPlan && this.track.finishPoint) {
        this._routeLearningPlan = this.track.planRoute(
          { x: this.player.x, y: this.player.y },
          this.track.finishPoint,
        );
        this.routePath = this._routeLearningPlan ? this._routeLearningPlan.path : this.routePath;
        if (typeof this._idealRouteLength === 'function') {
          this._plannedRouteLengthPx = this._idealRouteLength();
        }
      }
    } else {
      this.quizCurrentName = this.track.getRoadName(startX, startY, this.player.angle);
      this.quizFeedback = (brief && brief.line) || '';
    }
    this.quizCandidateName = '';
    this.quizCandidateTimer = 0;
    this.quizPromptName = '';
    this.quizPromptSegmentIndex = -1;
    this.quizPromptPointIndex = 0;
    this.quizCorrect = 0;
    this.quizAttempts = 0;
    this.quizPoints = 0;
    this.quizStreak = 0;
    this.quizBestStreak = 0;
    this.quizPromptKind = 'route';
    this._quizzedCrossings = new Map();
    this._learnedBridges = new Map();
    this._pendingCrossing = null;
    this._refreshMasteredLabels();

    // Ribbon scoring: aids can be toggled mid-route, so grade on whichever
    // ones were switched on at any point rather than on the final state.
    this._assistUsage = { line: false, arrow: false, minimap: false };
    this._ribbon = null;

    this.camera.northUp = this.viewMode === 'north';
    this.camera.resetForRide(this.player);
    this._nudgeCameraBearing(0);
    // Snap the basemap onto the boat before the first paint — sync only runs
    // once RACING draws, and without this the map can still show Damrak for a
    // frame (or sit off-centre until camera smoothing catches up).
    if (this.vectorMap && typeof this.vectorMap.aimAtWorld === 'function') {
      const bearing = this.camera.rotation * 180 / Math.PI;
      const pitch = typeof this.vectorMap.pitchForViewMode === 'function'
        ? this.vectorMap.pitchForViewMode(this.viewMode)
        : undefined;
      this.vectorMap.aimAtWorld(this.camera.x, this.camera.y, this.osmLoader, { bearing, pitch });
      if (typeof this.vectorMap._pitchSmoothed !== 'undefined') {
        this.vectorMap._pitchSmoothed = pitch;
      }
    }
    this._warmRouteNeighborhoodImages();
    if (this._beginTeachFirstRide) this._beginTeachFirstRide();
    // Last: Free Ride clears the route and lifts the spoiler screening set above.
    this._syncFreeRide();
  }

  // Fetch postcard images for the neighborhoods at either end of the route so
  // the first and last cards are ready; the rest load on entry. Runs from
  // _setupRace because _loadLandmarks resolves before the track is built.

  _warmRouteNeighborhoodImages() {
    if (!this.track || !this.neighborhoods.length) return;
    for (const point of [this.track.startPoint, this.track.finishPoint]) {
      if (point) this._ensureNeighborhoodImage(this._neighborhoodAt(point.x, point.y));
    }
  }

  // ---- City world, built during the briefing ----

  /**
   * The city's street network (the whole extract, projected about the city centre), its routing graph and its
   * surface index do not depend on the route: the reuse path below already rides a second route on the first
   * one's world. The first ride used to build them all after submit (~4.8 s of the emulated iPhone's 6-8 s to
   * racing, 2026-11-01). They are now built while the briefing is read, in short slices so it stays responsive;
   * a submit joins the build in flight (and lengthens its slices) instead of starting over. Only the first ride of
   * a session (no world in memory) and the current city and street/water mode; `?worldPrewarm=0` builds at submit.
   */
  /** The city and mode the next ride will use: the briefing's picks (applied to the runtime only at submit). */
  _cityWorldTarget() {
    let prefs = null;
    try { prefs = this._overlay ? this._prefs() : null; } catch (_) { prefs = null; }
    const cityId = (prefs && prefs.cityId) || this.cityId || 'amsterdam';
    const travelMode = (prefs && prefs.travelMode) || this.travelMode;
    return { cityId, travelMode, key: `${cityId}|${travelMode}` };
  }

  _cityWorldKey() {
    return this._cityWorldTarget().key;
  }

  /** Re-aim the build when the briefing's city or mode changes (once; the store outlives the briefing). */
  _watchCityWorldTarget() {
    if (this._cityWorldWatch || !this._overlay || !this._overlay.store || !this._overlay.store.subscribe) return;
    let last = this._cityWorldKey();
    this._cityWorldWatch = this._overlay.store.subscribe(() => {
      const key = this._cityWorldKey();
      if (key === last) return;
      last = key;
      this._scheduleCityWorldPrep();
    });
  }

  _cityWorldPrepEnabled() {
    if (this._cityWorldPrepFlag === undefined) {
      let off = false;
      try { off = new URLSearchParams(window.location.search).get('worldPrewarm') === '0'; } catch (_) { /* no location */ }
      this._cityWorldPrepFlag = !off;
    }
    return this._cityWorldPrepFlag;
  }

  _scheduleCityWorldPrep() {
    if (!this.osmLoader || !this._cityWorldPrepEnabled()) return;
    this._watchCityWorldTarget();
    const idle = () => !this._loadedWorld && this.state === GameState.MENU && this._cityWorldTarget().travelMode !== 'transit';
    if (!idle()) return;
    if (this._cityWorldPrep && this._cityWorldPrep.key === this._cityWorldKey()) return;
    // After the briefing's own first frames.
    setTimeout(() => { if (idle()) this._prepareCityWorld(false); }, 250);
  }

  /** The build for the current city and mode: the one in flight or done, else a new one. `urgent`: a ride waits. */
  _prepareCityWorld(urgent) {
    const { key, cityId, travelMode } = this._cityWorldTarget();
    const prep = this._cityWorldPrep;
    if (prep && prep.key === key) {
      if (urgent) prep.scheduling.budgetMs = ROAD_SETUP_SLICE_MS;
      return prep.promise;
    }
    // A build for a mode or city the briefing has since left keeps its short slices and is dropped when done.
    const city = (window.CanalRecallPreferences && window.CanalRecallPreferences.cityById) ? window.CanalRecallPreferences.cityById(cityId) : this._activeCity();
    const centre = city && city.center ? city.center : null;
    if (!centre || travelMode === 'transit') return null;
    // Briefing slices are short (the menu keeps its frame rate); a waiting ride takes the loading screen's. A build
    // the briefing has left (another mode or city picked) stops at its next slice.
    const next = { key, scheduling: null, promise: null, fetched: null };
    const cancelled = () => this._cityWorldPrep !== next;
    const scheduling = next.scheduling = { cancelled, budgetMs: urgent ? ROAD_SETUP_SLICE_MS : 24 };
    const loader = this.osmLoader;
    // fetchRoads sets the loader's squares and ferry network for its mode: one fetch at a time, in pick order.
    const previousFetch = prep && prep.fetched ? prep.fetched : Promise.resolve();
    next.fetched = previousFetch.catch(() => {}).then(() => {
      if (cancelled()) throw new DOMException('City world build superseded', 'AbortError');
      return loader.fetchRoads(centre.lat, centre.lng, OSM_FETCH_RADIUS, travelMode, cityId);
    });
    markLoadStep('world:start');
    next.promise = (async () => {
      const ways = await next.fetched;
      markLoadStep('world:fetched');
      // What this fetch set on the loader, put back when a ride takes this world (a later fetch may have run).
      const loaded = { cityId: loader.cityId, plazaFeatures: loader.plazaFeatures, ferryNetwork: loader.ferryNetwork, roadExtractVersion: loader.roadExtractVersion };
      if (!ways.length) return { key, lat: centre.lat, lng: centre.lng, ways, segments: [], loaded };
      const segments = await loader.buildRoadSegmentsAsync(ways, centre.lat, centre.lng, cancelled, scheduling);
      markLoadStep('world:segments');
      loaded.projection = {
        _lastCenterLat: loader._lastCenterLat, _lastCenterLng: loader._lastCenterLng,
        _lastOffsetX: loader._lastOffsetX, _lastOffsetY: loader._lastOffsetY,
        _roadSnapSegments: loader._roadSnapSegments, _roadSnapIndex: loader._roadSnapIndex,
      };
      if (travelMode === 'car' && loaded.ferryNetwork) {
        const at = loaded.projection;
        const project = (lat, lng) => ({
          x: at._lastOffsetX + (lng - at._lastCenterLng) * 111320 * Math.cos(at._lastCenterLat * Math.PI / 180) * PIXELS_PER_METER,
          y: at._lastOffsetY - (lat - at._lastCenterLat) * 111320 * PIXELS_PER_METER,
        });
        segments.push(...CanalRecallFerry.ferrySegments(loaded.ferryNetwork, segments, project));
        if (CanalRecallFerry.canalDockSegments && cityId === 'amsterdam') {
          segments.push(...CanalRecallFerry.canalDockSegments(segments, project));
        }
      }
      if (!segments.length) return { key, lat: centre.lat, lng: centre.lng, ways, segments, loaded };
      // A return visit restores the graph and surface index this device built last time for these exact segments.
      // The read gets a head start (uncontended it is ~10 ms plus the checks; sharing the main thread with the
      // build's slices it took ~450 ms on desktop and lost the race), then runs alongside the build, which stops at
      // its next slice if the read wins: a slow or hung store (a private window) costs at most the head start.
      const cache = RoadNetwork.worldCache(segments, { cityId, travelMode, extractVersion: loaded.roadExtractVersion });
      let restored = null;
      const restoring = RoadNetwork.restoreWorld(segments, cache).then(r => { if (r) restored = r; return r; });
      if (cache) await Promise.race([restoring, new Promise(resolve => setTimeout(resolve, ROAD_WORLD_CACHE_HEAD_START_MS))]);
      if (cancelled()) throw new DOMException('City world build superseded', 'AbortError');
      if (restored) { markLoadStep('world:restored'); return { key, lat: centre.lat, lng: centre.lng, ways, segments, ...restored, loaded, cached: true }; }
      const buildScheduling = { cancelled: () => cancelled() || !!restored, get budgetMs() { return scheduling.budgetMs; } };
      const building = (async () => {
        const inWorker = await RoadNetwork.buildWorldInWorker(segments, cache, buildScheduling.cancelled);
        if (inWorker) return inWorker;
        const routingGraph = await RoadNetwork.prepareRoutingGraph(segments, buildScheduling.cancelled, buildScheduling);
        const surfaceIndex = await RoadNetwork.prepareSurfaceIndex(segments, routingGraph, buildScheduling.cancelled, buildScheduling);
        return { routingGraph, surfaceIndex };
      })();
      building.catch(() => {});
      const won = await Promise.race([restoring.then(r => r || building), building.catch(error => (restored ? restored : Promise.reject(error)))]);
      if (cancelled()) throw new DOMException('City world build superseded', 'AbortError');
      if (restored && won === restored) { markLoadStep('world:restored'); return { key, lat: centre.lat, lng: centre.lng, ways, segments, ...restored, loaded, cached: true }; }
      markLoadStep('world:graph');
      RoadNetwork.storeWorld(cache, segments, won.routingGraph, won.surfaceIndex, won.record);
      return { key, lat: centre.lat, lng: centre.lng, ways, segments, routingGraph: won.routingGraph, surfaceIndex: won.surfaceIndex, loaded };
    })();
    // A failed build is not kept: the ride builds at submit as before.
    next.promise.catch(() => { if (this._cityWorldPrep === next) this._cityWorldPrep = null; });
    this._cityWorldPrep = next;
    return next.promise;
  }

  // ---- OSM Loading Flow ----

  /**
   * The city network already in memory, when the next ride can use it. Every
   * load reads the whole city extract, so a second ride in the same city and
   * mode would fetch, project and graph the same data again behind the loading
   * screen; Enter on the finish card felt like a reload (user report
   * 2026-10-03). Transit rewrites the track's finish per leg, so it reloads.
   */
  _reusableWorld(startLL, finishLL) {
    const world = this._loadedWorld;
    if (!world || !startLL || !finishLL || this.travelMode === 'transit') return null;
    if (world.track !== this.track || world.travelMode !== this.travelMode) return null;
    if (world.cityId !== (this.cityId || 'amsterdam')) return null;
    return world;
  }

  async _onLocationSelected(lat, lng, startLL, finishLL, { explicitDestination = false } = {}) {
    // The ride's key and share link are named by the centre it was asked
    // with, whichever projection centre the network in memory uses.
    const keyCenter = { lat, lng };
    const world = this._reusableWorld(startLL, finishLL);
    // One token per load. A shared abort flag let a second start (or Escape
    // then start) clear the first load's abort, and both loads then wrote the
    // progress bar in turn: it jumped back and forth (user report 2026-09-29).
    const load = ++this._loadToken;
    const stale = () => load !== this._loadToken;
    if (window.CanalRecallAnalytics) window.CanalRecallAnalytics.rideStart(this); // consent-free counters (src/canalRecall/analytics)
    // A failure on the reused network still shows its message before setup.
    const fail = (message, delayMs = 2500) => {
      this.loadingMessage = message;
      this.state = GameState.LOADING;
      setTimeout(() => !stale() && this._returnToRouteSetup(this.loadingMessage), delayMs);
    };
    if (!world) {
      this.state = GameState.LOADING;
      this._loadedWorld = null;
      // The start's own surroundings load while its streets do (engine/startCentre.ts).
      if (startLL && this.vectorMap && this.vectorMap.headForStart) this.vectorMap.headForStart(startLL.lat, startLL.lng);
    }
    markLoadStep(world ? 'ride:reuse' : 'ride:loading');
    this.loadingProgress = 0.03; // marks squeezed into 0-0.5: the start hold owns 0.5-0.94 (src/canalRecall/game/loadProgress.ts)
    const Prefs = window.CanalRecallPreferences;
    const profile = Prefs && Prefs.travelProfile
      ? Prefs.travelProfile(this.travelMode)
      : { networkNoun: this.travelMode === 'car' ? 'streets' : 'waterways',
          networkNounSingular: this.travelMode === 'car' ? 'street' : 'waterway' };
    const networkNoun = profile.networkNoun;
    this.loadingMessage = this.travelMode === 'transit'
      ? routeText('ride.load.city', { city: this._activeCity().name, network: routeText('ride.network.tramLines') })
      : routeText('ride.load.city', { city: this._activeCity().name, network: routeNoun(profile, true) });

    try {
      let segments, prepared = null;
      if (world) {
        // Same projection as the ride just finished: landmarks, areas and the
        // basemap stay where they were drawn.
        lat = world.lat;
        lng = world.lng;
        segments = world.segments;
      } else {
        // Step 1: Fetch from Overpass API (tries multiple servers)
        this.loadingProgress = 0.05;
        // The briefing's build of this city's world (_prepareCityWorld), joined if still in flight.
        const preparing = this._cityWorldPrepEnabled() && !this._loadedWorld ? this._prepareCityWorld(true) : null;
        if (preparing) {
          try { prepared = await preparing; } catch (error) { console.warn('City world build failed; loading at submit.', error); prepared = null; }
          markLoadStep(prepared ? 'ride:worldJoined' : 'ride:worldFailed');
          if (stale()) return;
          if (prepared && prepared.key !== this._cityWorldKey()) prepared = null;
        }
        if (prepared && prepared.segments.length && prepared.routingGraph) {
          // The world is projected about the city centre, as a ride on a reused world is about the first ride's.
          lat = prepared.lat;
          lng = prepared.lng;
          segments = prepared.segments;
          const { projection, ...loaded } = prepared.loaded;
          Object.assign(this.osmLoader, loaded, projection);
          // The raw streets (27 MB on a phone) are done with once the map has them: this function waits for the whole
          // start hold, and would keep them through the heaviest part of the load. A ride that joins again after a
          // failed start finds the map already told.
          if (prepared.ways) {
            if (this.vectorMap && this.vectorMap.setCycleTracks) this.vectorMap.setCycleTracks(this.travelMode === 'car' ? prepared.ways : []);
            if (this.vectorMap && this.vectorMap.setStreetFronts) this.vectorMap.setStreetFronts(this.travelMode === 'car' ? prepared.ways : []);
            prepared.ways = null;
            if (this._cityWorldPrep && this._cityWorldPrep.key === prepared.key) this._cityWorldPrep.fetched = null;
          }
          this.loadingProgress = 0.16;
          await this._loadLandmarks(lat, lng, segments);
          if (stale()) return;
          this.loadingMessage = routeText('ride.load.preparingMap');
          this.loadingProgress = 0.24;
        } else {
        prepared = null;
        let ways = await this.osmLoader.fetchRoads(lat, lng, OSM_FETCH_RADIUS, this.travelMode, this.cityId);
        if (stale()) return;
        if (this.vectorMap && this.vectorMap.setCycleTracks) this.vectorMap.setCycleTracks(this.travelMode === 'car' ? ways : []);
        if (this.vectorMap && this.vectorMap.setStreetFronts) this.vectorMap.setStreetFronts(this.travelMode === 'car' ? ways : []);

        if (ways.length === 0) {
          this.loadingMessage = routeText('ride.load.noNamed', { noun: routeNoun(profile, true) });
          setTimeout(() => !stale() && this._returnToRouteSetup(this.loadingMessage), 2500);
          return;
        }

        // Step 2: Build road segments
        this.loadingMessage = routeText('ride.load.buildingNetwork', { noun: routeNoun(profile, false) });
        this.loadingProgress = 0.16;
        segments = await this.osmLoader.buildRoadSegmentsAsync(ways, lat, lng, stale);
        ways = null;
        if (stale()) return;
        if (this.travelMode === 'car' && this.osmLoader.ferryNetwork) {
          const loader = this.osmLoader;
          const project = (lat, lng) => ({
            x: loader._lastOffsetX + (lng - loader._lastCenterLng) * 111320 * Math.cos(loader._lastCenterLat * Math.PI / 180) * PIXELS_PER_METER,
            y: loader._lastOffsetY - (lat - loader._lastCenterLat) * 111320 * PIXELS_PER_METER,
          });
          segments.push(...CanalRecallFerry.ferrySegments(loader.ferryNetwork, segments, project));
          if (CanalRecallFerry.canalDockSegments && this._activeCity().id === 'amsterdam') {
            segments.push(...CanalRecallFerry.canalDockSegments(segments, project));
          }
        }

        if (segments.length === 0) {
          this.loadingMessage = routeText('ride.error.network');
          setTimeout(() => !stale() && this._returnToRouteSetup(this.loadingMessage), 2500);
          return;
        }
        await this._loadLandmarks(lat, lng, segments);
        if (stale()) return;

        // Step 3: the world view (MapLibre, or the engine under ?engine=own) prepares the map; this only reports it.
        this.loadingMessage = routeText('ride.load.preparingMap');
        this.loadingProgress = 0.24;
        }
      }

      // Step 4: Find start/finish — use user-picked points or auto-find
      markLoadStep('ride:mapPrepared');
      this.loadingMessage = routeText('ride.load.choosingStart', { noun: routeNoun(profile, false) });
      this.loadingProgress = 0.33;

      // A share-link boot names its ends from their own coordinates (see _checkShareLink).
      if ((this.routeFrom && this.routeFrom.unresolved) || (this.routeTo && this.routeTo.unresolved)) {
        if (this._routePoiCatalogReady) await this._routePoiCatalogReady;
        if (stale()) return;
        this._resolveSharedEndpoints();
      }

      let start, finish;
      if (startLL && finishLL) {
        // Convert user-picked lat/lng to game coordinates
        const startSnapLimit = this._isGenerousSnapOrigin(this.routeFrom) ? HOME_MAX_SNAP_DIST : MAX_SNAP_DIST;
        const finishSnapLimit = this._isGenerousSnapOrigin(this.routeTo) ? HOME_MAX_SNAP_DIST : MAX_SNAP_DIST;
        start = this.osmLoader.latLngToGamePoint(startLL.lat, startLL.lng, lat, lng, segments, startSnapLimit);
        finish = this.osmLoader.latLngToGamePoint(finishLL.lat, finishLL.lng, lat, lng, segments, finishSnapLimit);
        // Not every landmark in the extract sits within snapping range of a
        // mapped waterway or street. Rather than bouncing the player back to
        // the setup screen, swap in the nearest destination that does snap.
        if (!start && this.routeFrom && !this._isGenerousSnapOrigin(this.routeFrom)) {
          const swap = this._nearestSnappableDestination(startLL, segments, lat, lng, startSnapLimit, this.routeTo?.id);
          if (swap) {
            start = swap.point;
            this.routeFrom = swap.poi;
            startLL = { lat: swap.poi.lat, lng: swap.poi.lng };
            console.info(`Origin swapped to ${swap.poi.name}: the original did not snap to the network`);
          }
        }
        if (!finish && !explicitDestination && this.routeTo && this.routeTo.id !== 'home') {
          const swap = this._nearestSnappableDestination(finishLL, segments, lat, lng, finishSnapLimit, this.routeFrom?.id);
          if (swap) {
            finish = swap.point;
            this.routeTo = swap.poi;
            this._rememberHomeDestination(swap.poi);
            finishLL = { lat: swap.poi.lat, lng: swap.poi.lng };
            console.info(`Destination swapped to ${swap.poi.name}: the original did not snap to the network`);
          }
        }
      } else {
        const result = this.osmLoader.findStartFinish(segments);
        start = result.start;
        finish = result.finish;
        const sfDist = result.distance;
        if (!start || !finish || sfDist < 200) {
          fail(routeText('ride.error.areaTooSmall'));
          return;
        }
      }

      if (!start || !finish) {
        if (explicitDestination && !finish) {
          fail(routeText('ride.error.unreachableDestination', { destination: this.routeTo.name, network: routeNoun(profile, true) }));
          return;
        }
        fail(this.routePattern === 'home'
          ? routeText('ride.error.addressTooFar')
          : this.routePattern === 'here'
            ? routeText('ride.error.snapFailed')
            : routeText('ride.error.placeRoute'));
        return;
      }

      // Validate minimum distance between start and finish
      const sfDist2 = Math.sqrt((start.x - finish.x) ** 2 + (start.y - finish.y) ** 2);
      if (sfDist2 < MIN_START_FINISH_DIST) {
        fail(routeText('ride.error.startFinishClose'));
        return;
      }

      // Step 5: Create the waterway network using Smokey's spatial engine.
      this.loadingMessage = this.travelMode === 'transit'
        ? routeText('ride.load.renderingTrams')
        : this.travelMode === 'car'
          ? routeText('ride.load.renderingStreets')
          : routeText('ride.load.renderingWaterways');
      this.loadingProgress = 0.43;

      if (world) {
        // The routing graph and spatial grid are cached on the track; only
        // the ends move.
        this.track.setEndpoints(start, finish);
        this.track.clearFrameCache();
      } else {
        let routingGraph = prepared && prepared.routingGraph, surfaceIndex = prepared && prepared.surfaceIndex;
        if (!routingGraph || !surfaceIndex) {
          // Use a small delay to let the loading screen render
          await new Promise(r => setTimeout(r, 50));
          if (stale()) return;
          routingGraph = await RoadNetwork.prepareRoutingGraph(segments, stale);
          if (stale()) return;
          surfaceIndex = await RoadNetwork.prepareSurfaceIndex(segments, routingGraph, stale);
          if (stale()) return;
        }
        this.track = new RoadNetwork(segments, start, finish, [], routingGraph, surfaceIndex);
        const surface = window.CanalRecallRoadSurface;
        if (this.travelMode === 'car' && this.osmLoader.plazaFeatures && surface && surface.buildPlazaIndex) {
          this.track.plazaIndex = surface.buildPlazaIndex(this.osmLoader.plazaFeatures,
            (plazaLat, plazaLon) => this.osmLoader.latLngToWorld(plazaLat, plazaLon), PIXELS_PER_METER);
        }
        this._loadedWorld = {
          cityId: this.cityId || 'amsterdam',
          travelMode: this.travelMode,
          lat,
          lng,
          segments,
          track: this.track,
        };
        // The world in memory now holds what the briefing built.
        if (prepared) this._cityWorldPrep = null;
      }
      this._routeMastery = this.recall ? this.recall.routeMastery(this.cityId || 'amsterdam') : {};
      this._routeReviewDue = this.recall && typeof this.recall.routeReviewDue === 'function'
        ? this.recall.routeReviewDue(this.cityId || 'amsterdam')
        : {};
      this.track.setRouteMastery(this._routeMastery);
      if (this.routePattern === 'home' && this.homeBase && this._homeLearningRadiusKm > 0) {
        const homePoint = this.osmLoader.latLngToGamePoint(
          this.homeBase.lat, this.homeBase.lng, lat, lng, segments, HOME_MAX_SNAP_DIST)
          || (this.routeFrom && this.routeFrom.id === 'home' ? start : null)
          || (this.routeTo && this.routeTo.id === 'home' ? finish : null);
        if (homePoint) {
          const ppm = (typeof PIXELS_PER_METER === 'number' && PIXELS_PER_METER > 0)
            ? PIXELS_PER_METER
            : 3;
          this.track.setHomeBias({
            x: homePoint.x,
            y: homePoint.y,
            radius: this._homeLearningRadiusKm * 1000 * ppm,
            outsidePenalty: 0.25,
          });
        }
      } else if (typeof this.track.setHomeBias === 'function') {
        this.track.setHomeBias(null);
      }
      if (this.travelMode === 'boat') this.track.waterTest = (x, y) => this.vectorMap.isWater(x, y, this.osmLoader);
      // A review ride's pair was picked by the straight line; plan it and its
      // runners-up and ride the one whose path passes the most due names.
      // A via (a due street off every line) is planned here too.
      this._reviewVia = null;
      if (this._reviewRoute && ((this._reviewRoute.alternatives && this._reviewRoute.alternatives.length) || this._reviewRoute.via || this._reviewRoute.stop)
        && window.CanalRecallRoute && window.CanalRecallRoute.choosePlannedReview) {
        this.track._reviewDueNames = this._dueReviewNames();
        const snap = (poi) => (poi.reviewStop ? this._reviewStopPoint(poi, lat, lng, segments)
          : poi.id === this.routeFrom?.id && poi.lat === startLL?.lat ? start
          : poi.id === this.routeTo?.id && poi.lat === finishLL?.lat ? finish
          : this.osmLoader.latLngToGamePoint(poi.lat, poi.lng, lat, lng, segments,
            this._isGenerousSnapOrigin(poi) ? HOME_MAX_SNAP_DIST : MAX_SNAP_DIST));
        const ridden = new Map();
        const chosen = window.CanalRecallRoute.choosePlannedReview(this._reviewRoute, snap,
          (from, to, via) => {
            const planned = this.track.planRoute(from, to, via);
            if (planned && planned.viaStretch) ridden.set(from, planned.viaStretch);
            return planned;
          },
          // One list: the planner tries its stretches in turn, planning the
          // direct ride once.
          (via) => {
            const stretches = this._reviewViaPoints(via, snap);
            return stretches.length ? [stretches] : [];
          });
        // Replan the stretch that was ridden, not the whole list.
        this._reviewVia = chosen && chosen.via ? ridden.get(chosen.start) || null : null;
        // A stop nothing reaches: end at the landmark nearest it instead.
        if (!chosen && this.routeTo && this.routeTo.reviewStop) {
          const near = this._nearestSnappableDestination(finishLL, segments, lat, lng, MAX_SNAP_DIST, this.routeFrom?.id);
          if (near) {
            console.info(`Review stop ${this.routeTo.reviewStop} is unreachable; ending at ${near.poi.name}`);
            finish = near.point;
            this.routeTo = near.poi;
            this._rememberHomeDestination(near.poi);
            finishLL = { lat: near.poi.lat, lng: near.poi.lng };
            this._reviewRoute = { ...this._reviewRoute, to: near.poi, stop: undefined, alternatives: [] };
            this.track.setEndpoints(start, finish);
          }
        }
        // A stop's finish is its street's end, not the generic snap of its centre.
        if (chosen && (chosen.pick.from.id !== this.routeFrom?.id || chosen.pick.to.id !== this.routeTo?.id || chosen.finish !== finish
        // The same pair offered again with a grazed name as its via.
        || (chosen.pick.via?.name ?? null) !== (this._reviewRoute.via?.name ?? null))) {
          console.info(`Review ride: ${chosen.pick.from.name} → ${chosen.pick.to.name} rides ${chosen.dueOnPath.length} due names`);
          start = chosen.start;
          finish = chosen.finish;
          this.routeFrom = chosen.pick.from;
          this.routeTo = chosen.pick.to;
          this._rememberHomeDestination(chosen.pick.to);
          startLL = { lat: chosen.pick.from.lat, lng: chosen.pick.from.lng };
          finishLL = { lat: chosen.pick.to.lat, lng: chosen.pick.to.lng };
          this._reviewRoute = { ...chosen.pick, alternatives: [] };
          this.track.setEndpoints(start, finish);
        }
      }
      // Aim the basemap at the start while the loading overlay is still up so
      // LoD1 tiles download under the spawn — not on Damrak, and not as a hitch
      // on the first racing frame.
      if (this.vectorMap && typeof this.vectorMap.aimAtWorld === 'function') {
        const pitch = typeof this.vectorMap.pitchForViewMode === 'function'
          ? this.vectorMap.pitchForViewMode(this.viewMode)
          : undefined;
        this.vectorMap.aimAtWorld(start.x, start.y, this.osmLoader, { pitch });
        if (typeof this.vectorMap._pitchSmoothed !== 'undefined') {
          this.vectorMap._pitchSmoothed = pitch;
        }
      }
      if (typeof this.vectorMap.setTransitNetwork === 'function') {
        this.vectorMap.setTransitNetwork(
          this.osmLoader.transitLoad,
          this.travelMode === 'transit',
        );
      }
      // A review ride routes along the names it was chosen for; see
      // roadGraph.planLearningRoadRoute's `dueNames`.
      this.track._reviewDueNames = this._reviewRoute ? this._dueReviewNames() : null;
      this._routeLearningPlan = this.track.planRoute(start, finish, this._reviewVia);
      this.routePath = this._routeLearningPlan ? this._routeLearningPlan.path : [];
      if (!this.routePath || this.routePath.length < 2) {
        if (explicitDestination) {
          // A chosen POI must remain the destination. Only Surprise's random
          // origin may be retried; home and live-location starts stay fixed.
          // A tour leg's start is the previous stop, so there is nothing to re-roll.
          if ((this.routePattern === 'surprise' || this.routePattern === 'free') && !this._tour && this._routeRerolls < MAX_ROUTE_REROLLS) {
            this._routeRerolls++;
            this._startConfiguredRoute({ isReroll: true });
          } else {
            fail(`Could not find a route to ${this.routeTo.name} on the mapped ${networkNoun}. Try another starting point or travel mode.`);
          }
          return;
        }
        // Widening the destination pool to the whole landmark extract means a
        // pair can straddle a gap in the navigable graph — most often the IJ,
        // which boats cannot cross because the open-water polygons are not in
        // the routing network. Retarget to the nearest destination that is
        // actually reachable rather than running a route with no path.
        const retarget = this._retargetToReachableDestination(start, finish, segments, lat, lng);
        if (retarget) {
          finish = retarget.finish;
          this.routeTo = retarget.poi;
          finishLL = { lat: retarget.poi.lat, lng: retarget.poi.lng };
          this.track.finishPoint = finish;
          this.routePath = retarget.path;
          this._routeLearningPlan = this.track.planRoute(start, finish);
          if (this._routeLearningPlan) this.routePath = this._routeLearningPlan.path;
          console.info(`Destination retargeted to ${retarget.poi.name}: the original was unreachable from the start`);
        } else if ((this.routePattern === 'surprise' || this.routePattern === 'here' || this.routePattern === 'free') && this._routeRerolls < MAX_ROUTE_REROLLS) {
          // Nothing in the pool is reachable, so the *origin* is stranded in a
          // disconnected component — most often a Noord canal cut off from the
          // centre by the IJ. Re-roll the pair rather than play a route with
          // no path.
          this._routeRerolls++;
          console.info(`Re-rolling: ${this.routeFrom.name} is not connected to the rest of the network`);
          this._startConfiguredRoute({ isReroll: true });
          return;
        } else {
          console.warn('Route not found between start and finish — route line will not display');
        }
      }
      // The briefing promises only the due names the planned path rides.
      if (this._reviewRoute) this._reviewRoute.dueOnPath = (this._routeLearningPlan && this._routeLearningPlan.dueNamesOnPath) || [];
      this._plannedRouteLengthPx = 0;
      this._plannedRouteLengthPx = this._idealRouteLength();
      this.trackMode = TRACK_MODE_POINT_TO_POINT;
      this.renderer.preRenderTrack(this.track);

      // Generate shareable URL with the route, before the race is set up: written after the
      // up-to-4 s map-settle hold, an arrival inside it found no link and no Share keycap (#282).
      if (startLL && finishLL) {
        const raceHash = `#race=${keyCenter.lat.toFixed(4)},${keyCenter.lng.toFixed(4)},${startLL.lat.toFixed(4)},${startLL.lng.toFixed(4)},${finishLL.lat.toFixed(4)},${finishLL.lng.toFixed(4)}`;
        // Only the copy/share action gets the route. Writing it into the
        // address bar made every reload, restored tab and autocompleted URL
        // replay the last route and skip the destination picker (user,
        // 2026-10-09: "the same destination EVERY time I start the game").
        this._shareUrl = `${window.location.origin}${window.location.pathname}${raceHash}`;
      } else {
        this._shareUrl = null;
      }

      // Step 5: Setup race
      this.loadingMessage = routeText('ride.load.settling');
      this.loadingProgress = 0.5;
      markLoadStep('ride:routed');
      this._setupRace();
      markLoadStep('ride:raceSetUp');

      // Hold briefly until MapLibre finishes the first idle at the spawn so
      // the handoff into racing is not a Damrak→neighbourhood jump mid-frame.
      // Riding on, the map is already there.
      // 4 s (was 2.8): under ?engine=own the facades check holds until the look's atlas is bound (#129: never race
      // without facades); in the chase-and-submit probe flow the 2.8 s cut that short (atlas unbound at racing).
      if (!world) {
        // Lane S1 (#313): one 10 s cap over this hold and the intro's, the city in the first frame (startHold.ts).
        await (this._startHoldWait ? this._startHoldWait('ride') : this._waitForMapSettle(4000));
        markLoadStep('ride:holdReleased');
        if (stale()) return;
      }

      this.loadingProgress = 0.94;

      // Generate leaderboard key from route coordinates
      this._raceKey = (startLL && finishLL)
        ? `${keyCenter.lat.toFixed(3)},${keyCenter.lng.toFixed(3)}_${startLL.lat.toFixed(3)},${startLL.lng.toFixed(3)}_${finishLL.lat.toFixed(3)},${finishLL.lng.toFixed(3)}`
        : null;

      // Load the start flight's overview tiles while the loading screen is
      // still up; see _prepareIntro. Riding on there is no loading screen to
      // hide them behind; the flight starts at once and they stream in under it.
      if (!world && this._prepareIntro()) {
        this.loadingMessage = routeText('ride.load.findingWay');
        await (this._startHoldWait ? this._startHoldWait('intro') : this._waitForMapSettle(1800));
        markLoadStep('ride:introHoldReleased');
        if (stale()) return;
      }

      // "Ready!" is the last line, a beat before the ride (user 2026-11-27: it
      // used to show before "Finding your way…").
      this.loadingMessage = routeText('ride.load.ready');
      this.loadingProgress = 1.0;
      if (!world) {
        await new Promise(r => setTimeout(r, 200));
        if (stale()) return;
      }

      this.state = GameState.RACING;
      markLoadStep('ride:racing');
      this._beginIntro();

    } catch (err) {
      if (stale()) return;
      console.error('OSM loading error:', err);
      fail('Error: ' + (err.message || routeText('ride.error.waterways')), 3000);
    }
  }

  /**
   * Wait for the world view to settle at the aimed spawn, or until maxMs — whichever comes first. Prevents racing
   * into a still-loading tile cascade. Either engine answers through the WorldView API: MapLibre's camera resolves
   * `whenIdle` on its `idle` event (tiles may still follow, hence the short breath); the own engine's resolves only
   * once its loaders have caught up with the view (engine/settle.ts), so it needs none. The outcome is kept on
   * `_lastMapSettle` ({ ms, timedOut, pending }) for the perf scripts.
   */
  _waitForMapSettle(maxMs = 2500) {
    const started = performance.now();
    const vectorMap = this.vectorMap;
    const own = !!vectorMap && vectorMap.engine === 'own';
    const report = (timedOut) => {
      this._lastMapSettle = {
        ms: Math.round(performance.now() - started), timedOut, engine: own ? 'own' : 'maplibre',
        pending: own && vectorMap.pendingWork ? vectorMap.pendingWork() : [],
      };
    };
    return new Promise((resolve) => {
      const camera = vectorMap && vectorMap.camera;
      if (!camera || !vectorMap.ready) {
        setTimeout(() => { report(true); resolve(); }, Math.min(900, maxMs));
        return;
      }
      let done = false;
      const finish = (timedOut) => {
        if (done) return;
        done = true;
        report(timedOut);
        resolve();
      };
      const timer = setTimeout(() => finish(true), maxMs);
      const onIdle = () => {
        clearTimeout(timer);
        if (own) finish(false);
        // MapLibre: one short breath after idle so follow-on tile requests can land.
        else setTimeout(() => finish(false), 450);
      };
      try {
        camera.whenIdle().then(onIdle, onIdle);
      } catch (_) {
        clearTimeout(timer);
        setTimeout(() => finish(true), Math.min(900, maxMs));
      }
    });
  }

  // ---- Main Loop ----

  /** Hand the road network the rider's level (ownGround/riderLevel.ts) and the ground his way's bridge tag. */
  _keepRiderLevel(previous) {
    const track = this.track, vm = this.vectorMap;
    if (!track || !track.isOpenTrack || !track.getGuardRoad || !vm || !vm.wayOnRiderLevel) return;
    // Only ways about him: the network is asked about far points too (quiz, pins), where his height says nothing.
    track.levelTest ??= (x, y, bridge) => Math.hypot(x - this.player.x, y - this.player.y) > 90 || vm.wayOnRiderLevel(x, y, bridge, this.osmLoader);
    const way = track.getGuardRoad(previous.x, previous.y, this.player.angle);
    track.riddenSeg = way && way.dist <= way.width ? way.segIdx : track.riddenSeg;
    const ridden = track.segments[track.riddenSeg];
    vm.setRiderOnBridge(ridden ? !!ridden.bridge : undefined);
  }
}

window.CanalRecallGameModules = window.CanalRecallGameModules || [];
window.CanalRecallGameModules.push(GameRouteRuntime);
