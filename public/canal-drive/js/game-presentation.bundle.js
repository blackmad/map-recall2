"use strict";
(() => {
  // src/canalRecall/engine/worldViewApi.ts
  function hasWorldCamera(view) {
    const c = view?.camera;
    return !!c && typeof c.project === "function" && typeof c.center === "function";
  }

  // src/canalRecall/game/loadProgress.ts
  var HOLD_FROM = 0.5;
  var HOLD_TO = 0.94;
  var INTRO_TO = 0.99;
  var HOLD_TAU_MS = 2500;
  function holdProgress(kind, elapsedMs) {
    const from = kind === "ride" ? HOLD_FROM : HOLD_TO;
    const to = kind === "ride" ? HOLD_TO : INTRO_TO;
    const t2 = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
    return from + (to - from) * (1 - Math.exp(-t2 / HOLD_TAU_MS));
  }

  // src/canalRecall/clearCanvas2d.ts
  function isWebKitBrowser(nav = typeof navigator !== "undefined" ? navigator : void 0) {
    const ua = nav?.userAgent ?? "";
    if (!ua) return false;
    if (/iPad|iPhone|iPod/i.test(ua)) return true;
    if (/Macintosh/i.test(ua) && (nav?.maxTouchPoints ?? 0) > 1) return true;
    return /AppleWebKit\//i.test(ua) && !/Chrome|CriOS|FxiOS|Edg|OPR/i.test(ua);
  }
  function clearCanvas2d(ctx, pixelWidth, pixelHeight, restoreScale = 1, forceCopyClear = isWebKitBrowser()) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, pixelWidth, pixelHeight);
    if (forceCopyClear && pixelWidth > 0 && pixelHeight > 0) {
      ctx.globalCompositeOperation = "copy";
      ctx.fillStyle = "rgba(0, 0, 0, 0)";
      ctx.fillRect(0, 0, pixelWidth, pixelHeight);
      ctx.globalCompositeOperation = "source-over";
    }
    if (restoreScale !== 1) ctx.setTransform(restoreScale, 0, 0, restoreScale, 0, 0);
  }

  // src/canalRecall/ownMap/frame.ts
  var ORIGIN = { lng: 4.9, lat: 52.37 };
  var KX = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
  var KY = 110540;
  function gameWorldToLngLat(worldX, worldY, loader, pixelsPerMetre = 3) {
    const mLat = 111320, mLng = 111320 * Math.cos(loader._lastCenterLat * Math.PI / 180);
    return [
      loader._lastCenterLng + (worldX - loader._lastOffsetX) / (mLng * pixelsPerMetre),
      loader._lastCenterLat - (worldY - loader._lastOffsetY) / (mLat * pixelsPerMetre)
    ];
  }

  // src/canalRecall/urlParams.ts
  var parsedFrom = null;
  var parsed = null;
  function urlParams(search) {
    if (parsed === null || search !== parsedFrom) {
      parsed = new URLSearchParams(search);
      parsedFrom = search;
    }
    return parsed;
  }

  // src/canalRecall/engine/fpsCamera.ts
  function boundedParam(v, lo, hi) {
    if (v == null || v.trim() === "") return null;
    const n = Number(v);
    return Number.isFinite(n) && n >= lo && n <= hi ? n : null;
  }
  var FPS_LABEL_CAPS = { lineDepthM: 45, poiDepthM: 60, poiMax: 3 };
  function fpsLabelCapsFromQuery(search) {
    const q = new URLSearchParams(search);
    if (q.get("fpsLabels") === "0") return null;
    return {
      lineDepthM: boundedParam(q.get("fpsLineM"), 1, 1e3) ?? FPS_LABEL_CAPS.lineDepthM,
      poiDepthM: boundedParam(q.get("fpsPoiM"), 1, 1e3) ?? FPS_LABEL_CAPS.poiDepthM,
      poiMax: Math.round(boundedParam(q.get("fpsPoiMax"), 0, 100) ?? FPS_LABEL_CAPS.poiMax)
    };
  }

  // src/canalRecall/game/offView.ts
  var cached = null;
  function hidesOffView(p, search) {
    if (!p?.offView) return false;
    if (search !== void 0) return new URLSearchParams(search).get("offViewPins") !== "0";
    if (cached === null) {
      try {
        cached = new URLSearchParams(globalThis.location?.search ?? "").get("offViewPins") !== "0";
      } catch {
        cached = true;
      }
    }
    return cached;
  }

  // src/canalRecall/touchControls.ts
  var ROAD_ASSIST_TOLERANCE = 55 * Math.PI / 180;
  var TURN_AROUND_MAX_SPEED = 30;
  function alignmentSpeedScale(headingError) {
    const error = Math.abs(normalizeAngle(headingError));
    const from = 45 * Math.PI / 180;
    const to = 100 * Math.PI / 180;
    if (error <= from) return 1;
    if (error >= to) return 0.15;
    return 1 - 0.85 * ((error - from) / (to - from));
  }
  function normalizeAngle(angle) {
    return Math.atan2(Math.sin(angle), Math.cos(angle));
  }

  // src/canalRecall/streetFollow.ts
  var STREET_CRUISE_FRACTION = 0.62;
  var STREET_TURN_RATE = 2.6;
  var QUEUE_HOLD_SECONDS = 4;
  var BACK_TAP_SECONDS = 0.25;
  var STRAIGHT_TOLERANCE = 50 * Math.PI / 180;
  var MIN_TURN = 25 * Math.PI / 180;
  var QUEUE_MIN_TURN = 40 * Math.PI / 180;
  var FORK_SPLIT = 15 * Math.PI / 180;
  var MAX_TURN = 150 * Math.PI / 180;
  var BACKTRACK_TURN = 110 * Math.PI / 180;
  var CANDIDATE_SLACK = 4;
  var TURN_DONE = 6 * Math.PI / 180;
  var SPAN_END_LEAD = 6;
  var COMMIT_MIN = 4;
  var APPROACH_REACH = 60;
  var CORNER_FRACTION = 0.28;
  var STUCK_PIVOT_SECONDS = 0.6;
  var LOOK_AHEAD = 75;
  var LOOK_STEP = 15;
  var LOOK_MAX_BEND = 50 * Math.PI / 180;
  var LOOK_CHORD_FRACTION = 0.5;
  var LOOK_MAX_CORRECTION = 30 * Math.PI / 180;
  var LOOK_MIN_CORRECTION = 0.25 * Math.PI / 180;
  var AIM_SECONDS = 0.2;
  function lookAheadHeading(probe, from) {
    const walked = [];
    let x = from.x, y = from.y, direction = from.heading, way = from.segIdx;
    let best = null;
    for (let travelled = LOOK_STEP; travelled <= LOOK_AHEAD + 0.5; travelled += LOOK_STEP) {
      const qx = x + Math.cos(direction) * LOOK_STEP;
      const qy = y + Math.sin(direction) * LOOK_STEP;
      let pick3 = null;
      for (const contact of probe(qx, qy)) {
        if (contact.x == null || contact.y == null || contact.dist > contact.width) continue;
        if ((contact.x - x) * Math.cos(direction) + (contact.y - y) * Math.sin(direction) < LOOK_STEP / 2) continue;
        const along = Math.abs(normalizeAngle(contact.angle - direction)) <= Math.PI / 2 ? contact.angle : contact.angle + Math.PI;
        const bend = Math.abs(normalizeAngle(along - direction));
        if (bend > LOOK_MAX_BEND) continue;
        const score = contact.dist + bend * 20 + (from.name && contact.name !== from.name ? 40 : 0) + (sameWay(contact.segIdx, way) ? 0 : 15);
        if (!pick3 || score < pick3.score) pick3 = { contact, heading: along, score };
      }
      if (!pick3) break;
      const point = { x: pick3.contact.x, y: pick3.contact.y, width: pick3.contact.width };
      const cx = point.x - from.x, cy = point.y - from.y;
      const chord = Math.hypot(cx, cy);
      if (chord < 1) break;
      const strays = walked.some((p) => Math.abs((p.x - from.x) * cy - (p.y - from.y) * cx) / chord > p.width * LOOK_CHORD_FRACTION);
      if (strays) break;
      walked.push(point);
      best = point;
      x = point.x;
      y = point.y;
      direction = normalizeAngle(pick3.heading);
      way = pick3.contact.segIdx;
    }
    if (!best) return null;
    const chordHeading = Math.atan2(best.y - from.y, best.x - from.x);
    const correction = Math.abs(normalizeAngle(chordHeading - from.heading));
    if (correction > LOOK_MAX_CORRECTION || correction < LOOK_MIN_CORRECTION) return null;
    return chordHeading;
  }
  function initialStreetFollowState() {
    return { queuedTurn: 0, queueAge: 0, backHeld: -1, uTurnPending: false, turning: null, stuckHeld: 0, spentSide: 0, parked: true, aim: null };
  }
  function streetChoices(contacts, heading, reach = CANDIDATE_SLACK) {
    const choices = [];
    for (const contact of contacts) {
      if (!(contact.dist <= contact.width + reach)) continue;
      const known = contact.length != null && contact.along != null;
      const ahead = known ? contact.length - contact.along : Infinity;
      const behind = known ? contact.along : Infinity;
      for (let way = 0; way < 2; way++) {
        const direction = way ? contact.angle + Math.PI : contact.angle;
        if ((way ? behind : ahead) < SPAN_END_LEAD) continue;
        const turn = normalizeAngle(direction - heading);
        if (Math.abs(turn) > MAX_TURN) continue;
        choices.push({ heading: normalizeAngle(direction), turn, dist: contact.dist, width: contact.width, segIdx: contact.segIdx, name: contact.name, x: contact.x, y: contact.y });
      }
    }
    return choices;
  }
  function sameWay(a, b) {
    return a != null && a === b;
  }
  function backtracks(choice, currentName) {
    return !!currentName && choice.name === currentName && Math.abs(choice.turn) > BACKTRACK_TURN;
  }
  function straightest(choices) {
    let best = null;
    for (const choice of choices) if (!best || Math.abs(choice.turn) < Math.abs(best.turn)) best = choice;
    return best;
  }
  function queuedTurnChoice(choices, side, speed = 0, currentSeg, currentName = "", atStop = false) {
    const radius = Math.abs(speed) / STREET_TURN_RATE;
    let best = null;
    for (const choice of choices) {
      if (Math.sign(choice.turn) !== side || Math.abs(choice.turn) < MIN_TURN) continue;
      if (backtracks(choice, currentName)) continue;
      if (!atStop && sameWay(choice.segIdx, currentSeg)) continue;
      if (Math.abs(choice.turn) < QUEUE_MIN_TURN && !choices.some((other) => Math.abs(other.turn) <= STRAIGHT_TOLERANCE && !sameWay(other.segIdx, choice.segIdx) && !(choice.name && choice.name === other.name) && (choice.turn - other.turn) * side > FORK_SPLIT)) continue;
      const commitAt = atStop ? Infinity : Math.max(COMMIT_MIN, radius * Math.sin(Math.min(Math.PI / 2, Math.abs(choice.turn))));
      if (choice.dist > commitAt) continue;
      const score = Math.abs(Math.abs(choice.turn) - Math.PI / 2);
      if (!best || score < Math.abs(Math.abs(best.turn) - Math.PI / 2)) best = choice;
    }
    return best;
  }
  function turnAhead(contacts, heading, side, currentSeg, currentName = "") {
    if (!side) return null;
    let best = null;
    for (const choice of streetChoices(contacts, heading, APPROACH_REACH)) {
      if (Math.sign(choice.turn) !== side || Math.abs(choice.turn) < MIN_TURN || sameWay(choice.segIdx, currentSeg) || backtracks(choice, currentName)) continue;
      if (!best || choice.dist < best.dist) best = choice;
    }
    return best;
  }
  function updateButtons(state, buttons, dt) {
    const next = { ...state };
    if (buttons.left || buttons.right || buttons.back || buttons.forward) next.parked = false;
    const side = (buttons.right ? 1 : 0) - (buttons.left ? 1 : 0);
    if (side !== next.spentSide) next.spentSide = 0;
    if (side && side !== next.spentSide) {
      next.queuedTurn = side;
      next.queueAge = 0;
    } else if (next.queuedTurn) {
      next.queueAge += dt;
      if (next.queueAge > QUEUE_HOLD_SECONDS) next.queuedTurn = 0;
    }
    if (buttons.back) {
      next.backHeld = next.backHeld < 0 ? 0 : next.backHeld + dt;
    } else {
      if (next.backHeld >= 0 && next.backHeld < BACK_TAP_SECONDS) {
        next.uTurnPending = true;
        next.queuedTurn = 0;
        next.turning = null;
      }
      next.backHeld = -1;
    }
    return next;
  }
  function stepStreetFollow(previous, buttons, context) {
    const state = updateButtons(previous, buttons, context.dt);
    const previousAim = state.aim ?? null;
    state.aim = null;
    const { heading, speed } = context;
    const command = {
      targetHeading: null,
      speedFraction: STREET_CRUISE_FRACTION,
      brake: 0,
      turnAround: false,
      steer: 0,
      pivot: 0,
      awaitingChoice: false,
      turnMarker: null
    };
    const slow = Math.abs(speed) < TURN_AROUND_MAX_SPEED;
    if (state.parked) {
      command.speedFraction = 0;
      return { state, command };
    }
    if (state.uTurnPending) {
      command.speedFraction = 0;
      if (slow) {
        command.turnAround = true;
        state.uTurnPending = false;
      } else {
        command.brake = 1;
      }
      return { state, command };
    }
    if (state.backHeld >= BACK_TAP_SECONDS) {
      command.speedFraction = 0;
      command.brake = 1;
      return { state, command };
    }
    const choices = streetChoices(context.contacts, heading);
    let currentSeg;
    let currentName = "";
    let nearestDist = Infinity;
    for (const contact of context.contacts) {
      if (contact.dist < nearestDist) {
        nearestDist = contact.dist;
        currentSeg = contact.segIdx;
        currentName = contact.name ?? "";
      }
    }
    const held = (buttons.right ? 1 : 0) - (buttons.left ? 1 : 0);
    if (!choices.length) {
      state.turning = null;
      const onStreet = context.contacts.some((contact) => contact.dist <= contact.width + CANDIDATE_SLACK);
      if (onStreet) {
        command.speedFraction = 0;
        command.brake = slow ? 0 : 0.6;
        if (held && slow) {
          state.stuckHeld += context.dt;
          if (state.stuckHeld > STUCK_PIVOT_SECONDS) command.pivot = held;
        } else {
          state.stuckHeld = 0;
        }
        return { state, command };
      }
      command.steer = held * 0.7;
      return { state, command };
    }
    if (state.turning != null) {
      let snapped = state.turning;
      let bestDelta = Infinity;
      for (const choice of choices) {
        const delta = Math.abs(normalizeAngle(choice.heading - state.turning));
        if (delta < bestDelta && delta < MIN_TURN) {
          bestDelta = delta;
          snapped = choice.heading;
        }
      }
      state.turning = snapped;
      if (Math.abs(normalizeAngle(snapped - heading)) < TURN_DONE) state.turning = null;
      command.targetHeading = snapped;
      command.speedFraction = CORNER_FRACTION;
      state.stuckHeld = 0;
      return { state, command };
    }
    const straightOn = choices.some((choice) => Math.abs(choice.turn) <= STRAIGHT_TOLERANCE);
    const atStop = slow && !straightOn;
    if (state.queuedTurn) {
      const turn = queuedTurnChoice(choices, state.queuedTurn, speed, currentSeg, currentName) ?? (atStop ? queuedTurnChoice(choices, state.queuedTurn, speed, currentSeg, currentName, true) : null);
      if (turn) {
        state.turning = turn.heading;
        if (held === state.queuedTurn) state.spentSide = held;
        state.queuedTurn = 0;
        state.queueAge = 0;
        state.stuckHeld = 0;
        command.targetHeading = turn.heading;
        command.speedFraction = CORNER_FRACTION;
        return { state, command };
      }
      const opening = turnAhead(context.contacts, heading, state.queuedTurn, currentSeg, currentName);
      if (opening) {
        command.speedFraction = CORNER_FRACTION;
        if (opening.x != null && opening.y != null) {
          command.turnMarker = { x: opening.x, y: opening.y, heading: opening.heading, side: state.queuedTurn };
        }
      }
    }
    const ahead = straightest(choices);
    const smoothed = (choice) => {
      if (!context.probe) return choice.heading;
      const underfoot = choices.find((other) => sameWay(other.segIdx, currentSeg) && Math.abs(normalizeAngle(other.heading - choice.heading)) < MIN_TURN);
      const start = underfoot ?? choice;
      if (start.x == null || start.y == null) return choice.heading;
      const chord = lookAheadHeading(context.probe, { x: start.x, y: start.y, heading: start.heading, name: start.name, segIdx: start.segIdx });
      return chord ?? choice.heading;
    };
    const aimAlong = (choice) => {
      const target = smoothed(choice);
      state.aim = previousAim != null && Math.abs(normalizeAngle(target - previousAim)) < MIN_TURN ? normalizeAngle(previousAim + normalizeAngle(target - previousAim) * (1 - Math.exp(-context.dt / AIM_SECONDS))) : target;
      return state.aim;
    };
    if (ahead && Math.abs(ahead.turn) <= STRAIGHT_TOLERANCE) {
      command.targetHeading = aimAlong(ahead);
    } else {
      const sides = new Set(choices.filter((choice) => Math.abs(choice.turn) >= MIN_TURN).map((choice) => Math.sign(choice.turn)));
      if (sides.size === 1 && ahead) {
        command.targetHeading = aimAlong(ahead);
      } else {
        command.speedFraction = 0;
        command.brake = slow ? 0 : 0.6;
        command.awaitingChoice = !state.queuedTurn;
      }
    }
    if (held && slow && !queuedTurnChoice(choices, held, speed, currentSeg, currentName)) {
      state.stuckHeld += context.dt;
      if (state.stuckHeld > STUCK_PIVOT_SECONDS && command.speedFraction === 0) command.pivot = held;
    } else {
      state.stuckHeld = 0;
    }
    return { state, command };
  }

  // src/canalRecall/roadArrow.ts
  function roadArrowOn(search = typeof location === "undefined" ? "" : location.search) {
    return new URLSearchParams(search).get("roadArrow") !== "0";
  }
  var ARROW_SIGHT = 135;
  var ARROW_TURN_SIGHT = 210;
  var ARROW_BEFORE = 48;
  var ARROW_PAST = 24;
  var ARROW_CLEAR = 10;
  var ON_CROSSING = 7;
  var SIDE_TURN = 40 * Math.PI / 180;
  var STEP_SECONDS = 0.05;
  var MAX_STEPS = 150;
  var STANDS = 4;
  var ROLL = 30;
  function bikeSpeed(speed, wanted, brake, dt) {
    const drag = 24e-4 * speed * speed;
    if (brake > 0) return Math.max(0, speed - (412 * brake + drag) * dt);
    if (wanted <= 0) return Math.max(0, speed - (6.5 * speed + drag) * dt);
    return speed < wanted ? Math.min(wanted, speed + 168 * dt) : Math.max(wanted, speed - drag * dt);
  }
  var offRoad = (contacts) => contacts.every((contact) => contact.dist > contact.width);
  function keptOnRoad(contacts, x, y) {
    if (!contacts.length || !offRoad(contacts)) return { x, y };
    const way = contacts.reduce((best, contact) => contact.dist - contact.width < best.dist - best.width ? contact : best);
    if (way.x == null || way.y == null) return { x, y };
    const back = (way.dist - way.width) / way.dist;
    return { x: x + (way.x - x) * back, y: y + (way.y - y) * back };
  }
  function opensAside(contacts, heading) {
    let segIdx, name = "", nearest = Infinity;
    for (const contact of contacts) if (contact.dist < nearest) {
      nearest = contact.dist;
      segIdx = contact.segIdx;
      name = contact.name ?? "";
    }
    for (const side of [-1, 1]) {
      const way = turnAhead(contacts, heading, side, segIdx, name);
      if (way && way.dist <= ON_CROSSING && Math.abs(way.turn) >= SIDE_TURN) return true;
    }
    return false;
  }
  function rideOn(rider, start, probe) {
    let state = { ...start, parked: false, backHeld: -1, uTurnPending: false, spentSide: 0 };
    let { x, y, heading } = rider;
    let speed = Math.max(Math.abs(rider.speed), rider.maxSpeed * CORNER_FRACTION);
    const points = [{ x, y }];
    let turned = start.turning != null, crossing = turned ? 0 : null, travelled = 0, end = Infinity, stopping = false, chooses = false, atEdge = false;
    let contacts = probe(x, y), leaving = opensAside(contacts, heading);
    for (let i = 0; i < MAX_STEPS && (travelled < end || stopping); i++) {
      const wasTurning = state.turning != null;
      const step = stepStreetFollow(state, { left: false, right: false, back: false }, { heading, speed, contacts, dt: STEP_SECONDS });
      state = step.state;
      const { targetHeading, speedFraction, awaitingChoice, brake } = step.command;
      stopping = awaitingChoice || speedFraction === 0 && targetHeading == null;
      const held = chooses && atEdge;
      stopping ||= held;
      chooses = stopping && (chooses || awaitingChoice);
      if (stopping && (speed < STANDS || held)) {
        const waits = chooses && !turned;
        return { points, crossing: waits && (crossing == null || travelled - end > ROLL) ? points.length - 1 : crossing, turned, waits };
      }
      if (!wasTurning && state.turning != null && Math.abs(normalizeAngle(state.turning - heading)) >= SIDE_TURN) {
        turned = true;
        crossing = points.length - 1;
        end = Infinity;
      }
      const align = targetHeading == null ? 1 : alignmentSpeedScale(targetHeading - heading);
      speed = bikeSpeed(speed, rider.maxSpeed * speedFraction * align, brake, STEP_SECONDS);
      if (targetHeading != null) {
        const turn = normalizeAngle(targetHeading - heading), limit = STREET_TURN_RATE * STEP_SECONDS;
        heading = normalizeAngle(heading + Math.max(-limit, Math.min(limit, turn)));
      }
      const move = speed * STEP_SECONDS;
      x += Math.cos(heading) * move;
      y += Math.sin(heading) * move;
      travelled += move;
      contacts = probe(x, y);
      atEdge = offRoad(contacts);
      if (atEdge) {
        ({ x, y } = keptOnRoad(contacts, x, y));
        contacts = probe(x, y);
      }
      points.push({ x, y });
      const aside = opensAside(contacts, heading);
      if (leaving && !aside) leaving = false;
      else if (!leaving && aside && crossing == null) {
        crossing = points.length - 1;
        if (!state.queuedTurn) end = travelled + ARROW_PAST;
      }
      if (turned && state.turning == null && end === Infinity) end = travelled + ARROW_PAST;
      if (travelled > (state.queuedTurn || turned ? ARROW_TURN_SIGHT : ARROW_SIGHT) + ARROW_PAST) break;
    }
    return { points, crossing, turned, waits: false };
  }
  function lengths(points) {
    const out = [0];
    for (let i = 1; i < points.length; i++) out.push(out[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
    return out;
  }
  function sliceLine(points, from, to) {
    const at = lengths(points), total = at[at.length - 1];
    const place = (d) => {
      let i = 1;
      while (i < at.length - 1 && at[i] < d) i++;
      const span = at[i] - at[i - 1] || 1, t2 = (d - at[i - 1]) / span;
      return { x: points[i - 1].x + (points[i].x - points[i - 1].x) * t2, y: points[i - 1].y + (points[i].y - points[i - 1].y) * t2 };
    };
    const a = Math.max(0, Math.min(total, from)), b = Math.max(a, Math.min(total, to));
    return [place(a), ...points.filter((_, i) => at[i] > a && at[i] < b), place(b)];
  }
  function evenLine(points, count) {
    const at = lengths(points), total = at[at.length - 1], out = [];
    let i = 1;
    for (let k = 0; k < count; k++) {
      const d = total * k / (count - 1);
      while (i < at.length - 1 && at[i] < d) i++;
      const t2 = (d - at[i - 1]) / (at[i] - at[i - 1] || 1);
      out.push({ x: points[i - 1].x + (points[i].x - points[i - 1].x) * t2, y: points[i - 1].y + (points[i].y - points[i - 1].y) * t2 });
    }
    return out;
  }
  function planRoadArrow(rider, follow, probe) {
    const state = follow ?? initialStreetFollowState();
    const main = rideOn(rider, state, probe);
    let runs = [main];
    if (main.waits) {
      const to = main.points.slice(0, main.crossing + 1), stop = to[to.length - 1], before = to[Math.max(0, to.length - 2)];
      const heading = to.length > 1 ? Math.atan2(stop.y - before.y, stop.x - before.x) : rider.heading;
      runs = [-1, 1].map((side) => {
        const run = rideOn({ ...rider, ...stop, heading, speed: 0 }, { ...initialStreetFollowState(), queuedTurn: side }, probe);
        return { ...run, points: [...to, ...run.points.slice(1)], crossing: to.length - 1 };
      }).filter((run) => run.turned);
      if (!runs.length) return null;
    }
    const { crossing } = runs[0];
    if (crossing == null) return null;
    const at = lengths(runs[0].points)[crossing];
    if (at > (main.turned ? ARROW_TURN_SIGHT : ARROW_SIGHT)) return null;
    const paths = runs.map((run) => {
      const along = lengths(run.points), total = along[along.length - 1];
      return sliceLine(run.points, Math.max(ARROW_CLEAR, at - ARROW_BEFORE), total);
    }).filter((path) => lengths(path)[path.length - 1] > ARROW_CLEAR);
    return paths.length ? { paths, crossing: runs[0].points[crossing], distance: at } : null;
  }
  var ARROW_POINTS = 26;
  var ARROW_BEND_SECONDS = 0.22;
  var ARROW_FADE_SECONDS = 0.25;
  var REPLAN_SECONDS = 0.3;
  var SAME_CROSSING = 30;
  var ON_IT = 28;
  var BESIDE = 40;
  var RoadArrow = class {
    plan = null;
    lines = [];
    from = [];
    bend = 1;
    opacity = 0;
    wait = 0;
    side = 0;
    turning = false;
    version = 0;
    shown = [];
    step(rider, follow, probe, dt) {
      this.wait -= dt;
      const side = follow?.queuedTurn ?? 0;
      if (this.plan && this.lines.some((line2) => riddenOver(line2, rider))) {
        this.clear();
      }
      const turning = follow?.turning != null, corner = turning && !this.turning;
      this.turning = turning;
      if (this.wait <= 0 || side !== this.side || corner) {
        const { plan } = this, pressed = corner || side !== this.side && side !== 0;
        const onIt = !!plan && Math.hypot(plan.crossing.x - rider.x, plan.crossing.y - rider.y) < ON_IT;
        if (!plan || corner || !turning && (!onIt || pressed)) this.take(planRoadArrow(rider, follow, probe));
        this.wait = REPLAN_SECONDS;
        this.side = side;
      }
      if (!this.plan) return null;
      this.opacity = Math.min(1, this.opacity + dt / ARROW_FADE_SECONDS);
      if (this.bend < 1) {
        this.bend = Math.min(1, this.bend + dt / ARROW_BEND_SECONDS);
        const t2 = this.bend * this.bend * (3 - 2 * this.bend);
        this.shown = this.lines.map((line2, k) => {
          const old = this.from[Math.min(k, this.from.length - 1)];
          return line2.map((p, i) => ({ x: old[i].x + (p.x - old[i].x) * t2, y: old[i].y + (p.y - old[i].y) * t2 }));
        });
        this.version++;
      }
      return { paths: this.shown, opacity: this.opacity, version: this.version };
    }
    take(plan) {
      const old = this.plan;
      const same = !!plan && !!old && Math.hypot(plan.crossing.x - old.crossing.x, plan.crossing.y - old.crossing.y) < SAME_CROSSING;
      if (same && sameWay2(plan, old)) return;
      this.plan = plan;
      if (!plan) return;
      this.lines = plan.paths.map((path) => evenLine(path, ARROW_POINTS));
      this.from = this.shown;
      this.bend = same ? 0 : 1;
      if (!same) {
        this.shown = this.lines;
        this.version++;
      }
      if (!same) this.opacity = 0;
    }
    /** Off the road, e.g. while a turn-round is under way. */
    clear() {
      this.plan = null;
      this.lines = [];
      this.opacity = 0;
      this.wait = 0;
    }
  };
  function sameWay2(a, b) {
    return a.paths.length === b.paths.length && a.paths.every((path, i) => {
      const p = path[path.length - 1], q = b.paths[i][b.paths[i].length - 1];
      return Math.hypot(p.x - q.x, p.y - q.y) < 15;
    });
  }
  function riddenOver(line2, rider) {
    const end = line2[line2.length - 1], before = line2[line2.length - 3], length = Math.hypot(end.x - before.x, end.y - before.y) || 1;
    const ux = (end.x - before.x) / length, uy = (end.y - before.y) / length, dx = rider.x - end.x, dy = rider.y - end.y;
    return dx * ux + dy * uy > -ARROW_CLEAR && Math.abs(dy * ux - dx * uy) < BESIDE && Math.cos(rider.heading) * ux + Math.sin(rider.heading) * uy > 0.5;
  }

  // src/canalRecall/game/routeRibbon.ts
  var RIBBON_AID_COST = { line: 0.5, arrow: 0.25, minimap: 0.25 };
  var ROUTE_RIBBON_TIERS = [
    { id: "gold", label: "GOLD RIBBON", min: 0.85, minRecall: 0.8, color: "#7a5d0f", dim: "rgba(196,150,30,.16)" },
    { id: "silver", label: "SILVER RIBBON", min: 0.68, minRecall: 0.55, color: "#4f5864", dim: "rgba(79,88,100,.12)" },
    { id: "bronze", label: "BRONZE RIBBON", min: 0.5, minRecall: 0.25, color: "#8a4a18", dim: "rgba(180,104,44,.14)" },
    { id: "none", label: "ROUTE COMPLETE", min: -Infinity, minRecall: -Infinity, color: "#3a5a86", dim: "rgba(58,90,134,.1)" }
  ];
  var TYPING_SELF_RELIANCE_BONUS = 0.15;
  var EFFICIENCY_FULL = 0.9;
  var EFFICIENCY_NONE = 0.55;
  function clamp01(value) {
    return value < 0 ? 0 : value > 1 ? 1 : value;
  }
  function idealRouteLength(plannedPx, routePath) {
    if (plannedPx > 0) return plannedPx;
    if (!routePath || routePath.length < 2) return 0;
    let total = 0;
    for (let i = 1; i < routePath.length; i++) {
      total += Math.hypot(routePath[i].x - routePath[i - 1].x, routePath[i].y - routePath[i - 1].y);
    }
    return total;
  }
  function computeRouteRibbon(input2) {
    const axes = [];
    const recall = input2.attempts > 0 ? input2.correct / input2.attempts : 0;
    axes.push({ id: "recall", label: "Recall", weight: 0.5, score: recall });
    let aidCost = 0;
    for (const [aid, cost] of Object.entries(RIBBON_AID_COST)) {
      if (input2.aidsUsed[aid]) aidCost += cost;
    }
    const selfReliance = 1 - aidCost + (input2.typedAnswers ? TYPING_SELF_RELIANCE_BONUS : 0);
    axes.push({ id: "aids", label: "Unaided", weight: 0.25, score: clamp01(selfReliance) });
    if (input2.idealPx > 0 && input2.actualPx > 0) {
      const ratio = Math.min(1, input2.idealPx / input2.actualPx);
      axes.push({
        id: "efficiency",
        label: "Efficiency",
        weight: 0.25,
        score: clamp01((ratio - EFFICIENCY_NONE) / (EFFICIENCY_FULL - EFFICIENCY_NONE))
      });
    }
    const totalWeight = axes.reduce((sum, axis) => sum + axis.weight, 0);
    const score = totalWeight > 0 ? axes.reduce((sum, axis) => sum + axis.weight * axis.score, 0) / totalWeight : 0;
    const tier = ROUTE_RIBBON_TIERS.find((entry) => score >= entry.min && recall >= entry.minRecall) ?? ROUTE_RIBBON_TIERS[ROUTE_RIBBON_TIERS.length - 1];
    return { ...tier, score, axes };
  }

  // src/canalRecall/game/progressStore.ts
  var LEADERBOARD_STORAGE_KEY = "satb_bestTimes";
  var EXPLORATION_STORAGE_KEY = "canalRecall.exploration.v1";
  var LEADERBOARD_MAX_ENTRIES = 50;
  function readJson(store, key, fallback) {
    try {
      const raw = store.getItem(key);
      if (!raw) return fallback;
      const parsed2 = JSON.parse(raw);
      return parsed2 ?? fallback;
    } catch {
      return fallback;
    }
  }
  function readBestTimes(store) {
    return readJson(store, LEADERBOARD_STORAGE_KEY, {});
  }
  function getBestTime(store, key) {
    if (!key) return null;
    return readBestTimes(store)[key] ?? null;
  }
  function recordBestTime(store, key, run, maxEntries = LEADERBOARD_MAX_ENTRIES) {
    if (!key) return false;
    const data = readBestTimes(store);
    const existing = data[key];
    if (existing && run.time >= existing.time) return false;
    data[key] = run;
    const keys = Object.keys(data);
    if (keys.length > maxEntries) {
      keys.sort((a, b) => (data[a].date || "").localeCompare(data[b].date || ""));
      while (Object.keys(data).length > maxEntries) {
        const oldest = keys.shift();
        if (oldest === void 0) break;
        delete data[oldest];
      }
    }
    store.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(data));
    return true;
  }
  function pixelsToMiles(distancePx, pixelsPerMeter) {
    const meters = distancePx / pixelsPerMeter;
    return parseFloat((meters / 1609.344).toFixed(2));
  }
  function emptyExploration() {
    return {
      learnedWaterways: [],
      learnedStreets: [],
      learnedTransitLines: [],
      learnedTransitStops: [],
      visitedNeighborhoods: [],
      seenLandmarks: [],
      totalRoutes: 0,
      totalCorrect: 0,
      totalAttempts: 0
    };
  }
  function readExploration(store) {
    const stored = readJson(store, EXPLORATION_STORAGE_KEY, {});
    const base = emptyExploration();
    return {
      learnedWaterways: stored.learnedWaterways ?? base.learnedWaterways,
      learnedStreets: stored.learnedStreets ?? base.learnedStreets,
      learnedTransitLines: stored.learnedTransitLines ?? base.learnedTransitLines,
      learnedTransitStops: stored.learnedTransitStops ?? base.learnedTransitStops,
      visitedNeighborhoods: stored.visitedNeighborhoods ?? base.visitedNeighborhoods,
      seenLandmarks: stored.seenLandmarks ?? base.seenLandmarks,
      totalRoutes: stored.totalRoutes ?? base.totalRoutes,
      totalCorrect: stored.totalCorrect ?? base.totalCorrect,
      totalAttempts: stored.totalAttempts ?? base.totalAttempts
    };
  }
  function addUnique(existing, items) {
    const set = new Set(existing);
    for (const item of items) set.add(item);
    return [...set];
  }
  function mergeExploration(current2, contribution) {
    const kind = contribution.learnedKind;
    return {
      learnedWaterways: kind === "water" ? addUnique(current2.learnedWaterways, contribution.learnedNames) : current2.learnedWaterways,
      learnedStreets: kind === "street" ? addUnique(current2.learnedStreets, contribution.learnedNames) : current2.learnedStreets,
      learnedTransitLines: kind === "transit" ? addUnique(current2.learnedTransitLines, contribution.learnedNames) : current2.learnedTransitLines,
      learnedTransitStops: kind === "transit" ? addUnique(current2.learnedTransitStops, contribution.learnedStopNames || []) : current2.learnedTransitStops,
      visitedNeighborhoods: addUnique(current2.visitedNeighborhoods, contribution.visitedNeighborhoods),
      seenLandmarks: addUnique(current2.seenLandmarks, contribution.seenLandmarkNames),
      totalRoutes: current2.totalRoutes + 1,
      totalCorrect: current2.totalCorrect + contribution.correct,
      totalAttempts: current2.totalAttempts + contribution.attempts
    };
  }
  function saveExploration(store, exploration) {
    store.setItem(EXPLORATION_STORAGE_KEY, JSON.stringify(exploration));
  }
  function explorationGain(before, after) {
    const beforeNames = before.learnedWaterways.length + before.learnedStreets.length + before.learnedTransitLines.length + before.learnedTransitStops.length;
    const afterNames = after.learnedWaterways.length + after.learnedStreets.length + after.learnedTransitLines.length + after.learnedTransitStops.length;
    return {
      newNames: afterNames - beforeNames,
      newNeighborhoods: after.visitedNeighborhoods.length - before.visitedNeighborhoods.length,
      newLandmarks: after.seenLandmarks.length - before.seenLandmarks.length
    };
  }

  // src/i18n/messages/en.ts
  var en = {
    // --- Language switch ------------------------------------------------------
    "language.label": "Language",
    "language.en": "English",
    "language.nl": "Nederlands",
    "language.enShort": "EN",
    "language.nlShort": "NL",
    "language.switchedTo": "Language: {language}",
    // --- Shared words ---------------------------------------------------------
    "common.more": "More",
    "common.done": "Done",
    "common.off": "Off",
    "common.back": "Back",
    // --- Route setup ----------------------------------------------------------
    "setup.city": "City",
    "setup.travel": "Travel",
    "setup.travel.boat": "Boat",
    "setup.travel.bike": "Bike",
    "setup.travel.transit": "Transit",
    "setup.view": "View",
    "setup.view.north": "North up",
    "setup.view.northHint": "Flat map, north at top",
    "setup.view.heading": "Heading up",
    "setup.view.headingHint": "Flat map, turns with you",
    "setup.view.chase": "Chase",
    "setup.view.chaseHint": "3D, high behind you",
    "setup.view.above": "From above",
    "setup.view.aboveHint": "3D, tilted, shows the house fronts",
    "setup.view.close": "Close behind",
    "setup.view.closeHint": "3D, low behind you",
    "setup.view.saddle": "First person",
    "setup.view.saddleHint": "3D, from the saddle",
    "setup.view.cockpit": "Cockpit",
    "setup.view.cockpitHint": "Low 3D, over the bumper",
    "setup.route": "Route",
    "setup.route.surprise": "Surprise",
    "setup.route.surpriseHint": "Landmark to landmark",
    "setup.route.home": "Home",
    "setup.route.homeHint": "Nearby first, expands as you learn",
    "setup.route.here": "Here",
    "setup.route.hereHint": "Start from where you are now",
    "setup.route.free": "Free ride",
    "setup.route.freeHint": "No route, no questions: ride anywhere and tap what you pass",
    "setup.freeRideLandmarkQuiz": "Quiz me on landmarks",
    "setup.freeRideLandmarkQuizHint": "A modelled building in view, four names, one right",
    "freeRide.badge": "Free ride",
    "freeRide.wayCyclePath": "Cycle path",
    "freeRide.wayFootbridge": "Footbridge",
    "freeRide.wayPath": "Path",
    "freeRide.tallyNone": "Tap a marker or a building",
    "freeRide.tallyOne": "1 place opened",
    "freeRide.tallyMany": "{count} places opened",
    "freeRide.checklist": "{opened} of {total} places",
    "freeRide.checklistDone": "all {total} places",
    "freeRide.stamped": "Stamped in your passport",
    "setup.difficulty": "Difficulty",
    "setup.difficulty.easy": "Easy",
    "setup.difficulty.medium": "Medium",
    "setup.difficulty.hard": "Hard",
    "setup.difficulty.expert": "Expert",
    "setup.difficulty.custom": "Custom",
    "setup.difficulty.harder": "Harder difficulties",
    "setup.difficulty.harderGloss": "Expert hides assists. Custom appears when you tweak assists below.",
    "setup.difficulty.customGloss": "Your own mix of help, set under More options.",
    "setup.difficulty.chooseName": "Pick the name from a list.",
    "setup.difficulty.typeName": "Type each name.",
    "setup.difficulty.assistsOff": "No {assists}.",
    "setup.difficulty.assistsOffList": "{list} or {last}",
    "setup.difficulty.lineOn": "Route line shown.",
    "setup.assist.routeLine": "route line",
    "setup.assist.arrow": "arrow",
    "setup.assist.minimap": "minimap",
    "setup.destination": "Destination",
    "setup.destination.surprise": "Surprise me",
    "setup.destination.tourStops": "Tour stops",
    "setup.tours": "Tours",
    "setup.tours.none": "No tour",
    "setup.tours.stops": "{count} stops by bike, one leg at a time",
    "setup.tours.cardStops": "{count} stops by bike",
    "setup.tours.checked": " \xB7 {checked}, shops change",
    "setup.tours.brief": "Ride the {tour} tour stop by stop. Each arrival tells you why it is on the list.",
    "setup.homeAddress": "Home address",
    "setup.homeAddress.placeholder": "Street and number, {city}",
    "setup.homeAddress.saved": "Saved \xB7 starts nearby, expands as you learn \xB7 boats use nearby water",
    "setup.homeAddress.learning": "Learning near home \xB7 ~{km} km \xB7 expands as you learn",
    "setup.liveLocation": "Live location",
    "setup.liveLocation.note": "Starts from where you are now \u2014 not a saved home address. Allow location when asked.",
    "setup.moreOptions": "More options",
    "setup.review": "Review",
    "setup.review.dueOnly": "Due names only",
    "setup.review.dueOnlyHint": "Ask only names due for review",
    "setup.review.measuredColours": "Reviewed colours",
    "setup.review.measuredColoursHint": "Only buildings with checked wall colours",
    "setup.review.measuredColoursHidden": "Buildings without reviewed wall colours are hidden. Coverage may be empty.",
    "setup.savedData": "Your saved data",
    "setup.resetKnowledge": "Reset knowledge\u2026",
    "setup.clearAll": "Clear all data\u2026",
    "setup.startRoute": "Start route",
    "setup.startFreeRide": "Start free ride",
    "setup.startTour": "Start tour",
    "setup.scrollMoreOptions": "Scroll for more options",
    // --- Ride options (setup + live settings) ---------------------------------
    "options.tilt": "3D tilt",
    "options.spin": "3D spin",
    "options.zoom": "Zoom",
    "options.controls": "Controls",
    "options.controls.follow": "Follow",
    "options.controls.followHint": "Rides along the street; choose each turn",
    "options.controls.steer": "Steer",
    "options.controls.steerHint": "Left and right turn the vehicle",
    "options.controls.point": "Point",
    "options.controls.pointHint": "Push the way you want to go",
    "options.light": "Light",
    "options.light.day": "Bright",
    "options.light.golden": "Golden hour",
    "options.light.night": "Night",
    "options.lightGloss": "Golden hour has a low sun and warm rooms; at night the street lamps are lit",
    "options.lightGlossLive": "Another light starts with your next ride",
    "options.answers": "Answers",
    "options.answers.choose": "Choose",
    "options.answers.chooseHint": "Pick from a few names",
    "options.answers.type": "Type",
    "options.answers.typeHint": "Spell the name yourself",
    "options.asksPerMinute": "Questions a minute",
    "options.asksPerMinuteGloss": "Route questions asked per minute while you ride. Off still shows each street name after you pass it.",
    "options.onTheMap": "On the map",
    "options.routeLine": "Route line",
    "options.arrow": "Arrow",
    "options.arrowHint": "Points at the destination",
    "options.minimap": "Minimap",
    "options.scores": "Scores",
    "options.scoresHint": "Points, streaks and ribbons",
    "options.comfort": "Comfort & detail",
    "options.lessMotion": "Less motion",
    "options.trees": "Trees",
    "options.distanceHaze": "Distance haze",
    "options.distanceHazeHint": "Far streets fade softly toward the sky",
    "options.perfHud": "Show performance",
    "options.perfHudHint": "Memory and frame-time numbers in the corner",
    "options.fullFrameRate": "Full frame rate",
    "options.fullFrameRateHint": "Smoother on 120 Hz screens; uses more power",
    // --- Ride settings panel --------------------------------------------------
    "settings.title": "Ride settings",
    "settings.progress": "My progress",
    "settings.knowledge": "Your knowledge",
    "settings.routeSetup": "Route setup",
    "settings.scrollMore": "Scroll for more settings",
    "settings.signedInAs": "Signed in as {name}",
    // --- Knowledge screen -----------------------------------------------------
    "knowledge.title": "Your city knowledge",
    "knowledge.subtitle": "What is sticking, what is fading, and what to ride next.",
    "knowledge.plan": "Plan review \xB7 {count} due",
    "knowledge.nothingDue": "Nothing due now",
    "knowledge.emptyTitle": "Your map starts with one answer",
    "knowledge.emptyBody": "Complete a route and recall a canal, street, bridge, stop, or line. It will appear here with its next review time.",
    "knowledge.firstRoute": "Choose a first route",
    "knowledge.summary": "Knowledge summary",
    "knowledge.dueNow": "due now",
    "knowledge.dueNowBody": "These names have reached their review window.",
    "knowledge.caughtUp": "You are caught up. New reviews will appear here.",
    "knowledge.tracked": "Names tracked",
    "knowledge.mastered": "Mastered",
    "knowledge.recallRate": "Recall rate",
    "knowledge.reviewsLogged": "Reviews logged",
    "knowledge.mapKey": "Map key",
    // --- Knowledge map and passport stamps (G5) ---
    "kmap.title": "Knowledge map",
    "kmap.tapHint": "Tap a buurt to filter",
    "kmap.loading": "Map loading",
    "kmap.legendUnit": "Buurts",
    "kmap.mastered": "Mastered",
    "kmap.known": "Known",
    "kmap.learning": "Learning",
    "kmap.fog": "Not yet ridden",
    "kmap.due": "Names due",
    "kmap.aria": "Map of Amsterdam by buurt: {mastered} mastered, {known} known, {learning} learning",
    "kmap.filter.one": "{name} \xB7 {count} name",
    "kmap.filter.other": "{name} \xB7 {count} names",
    "kmap.wholeCity": "Whole city",
    "stamps.title": "Passport",
    "stamps.bodyEarned": "One stamp per buurt, earned on a quiz ride by naming it. Stamps from Free Ride stay",
    "stamps.bodyEmpty": "Know eight names, then ride into a buurt on a quiz ride to earn its stamp",
    "stamps.countAria": "{earned} of {total} stamps",
    "stamps.all": "All {total} buurts",
    "stamps.new": "New stamp",
    "stamps.stamped": "Stamped",
    "stamps.notYet": "Not yet",
    "stamps.cardLabel": "New passport stamp",
    "stamps.cardLabelAgain": "Passport stamp",
    "stamps.more": "+{count} more",
    "stamps.held.one": "{count} stamp in the passport",
    "stamps.held.other": "{count} stamps in the passport",
    "knowledge.status.due": "Due for review",
    "knowledge.status.learning": "Learning",
    "knowledge.status.known": "Known",
    "knowledge.status.mastered": "Mastered",
    "knowledge.queue": "Review queue",
    "knowledge.search": "Search knowledge",
    "knowledge.searchPlaceholder": "Search names or cities",
    "knowledge.statusLabel": "Knowledge status",
    "knowledge.filter.due": "Due",
    "knowledge.filter.learning": "Learning",
    "knowledge.filter.known": "Known",
    "knowledge.filter.mastered": "Mastered",
    "knowledge.filter.all": "All",
    "knowledge.queued": "Queued",
    "knowledge.practiceAgain": "Practice again",
    "knowledge.noNames": "No names here",
    "knowledge.noNamesSearch": "Try another search or status.",
    "knowledge.noNamesBody": "Your answers will move names into this group.",
    "knowledge.activity": "Past 7 days",
    "knowledge.activityLabel": "Reviews in the past seven days",
    "knowledge.byCity": "By city",
    "knowledge.explainer": "Mastery rises across successful reviews. A name turns copper when its spaced-review interval expires.",
    "knowledge.backToSetup": "Route setup",
    "knowledge.backToRide": "Back to ride",
    "knowledge.count.one": "{count} name in this view",
    "knowledge.count.other": "{count} names in this view",
    "knowledge.masteryPercent": "{percent} percent mastery",
    "knowledge.successful": "{count} successful",
    "knowledge.lapse.one": "{count} lapse",
    "knowledge.lapse.other": "{count} lapses",
    "knowledge.forget": "Forget",
    "knowledge.places.one": "{count} place",
    "knowledge.places.other": "{count} places",
    "knowledge.reviews.one": "{count} review",
    "knowledge.reviews.other": "{count} reviews",
    "knowledge.weekTotal.one": "{count} review this week",
    "knowledge.weekTotal.other": "{count} reviews this week",
    "knowledge.cityTracked": "{count} tracked",
    "knowledge.cityDue": "{due} due \xB7 {mastered} mastered",
    "knowledge.unit.min": "min",
    "knowledge.unit.hour": "hr",
    "knowledge.unit.day": "day",
    "knowledge.overdue": "{amount} {unit} overdue",
    "knowledge.inFuture": "in {amount} {unit}",
    // --- HUD (canvas) ---------------------------------------------------------
    "hud.tally": "{correct} / {attempts} named",
    "hud.tallyCompact": "{correct}/{attempts} named",
    "hud.points": "{points} pts",
    "hud.zoom": "Zoom {percent}%",
    "hud.streak": "{streak} streak \xB7 {mult}\xD7",
    "hud.streakCompact": "{streak}\xD7streak",
    "hud.rideTo": "Ride to",
    "hud.toDestination": "to {name}",
    "hud.lap": "Lap {current} / {total}",
    "hud.complete": "{percent}% complete",
    "hud.ordinal.one": "{position}st",
    "hud.ordinal.two": "{position}nd",
    "hud.ordinal.three": "{position}rd",
    "hud.ordinal.other": "{position}th",
    "hud.recall": "Recall",
    "hud.street": "Street",
    // --- Quiz card ------------------------------------------------------------
    "card.noIdea": "No idea",
    "card.submit": "Check",
    "card.correct": "Correct",
    "card.wrong": "Not quite",
    "card.answerWas": "It was {name}",
    "card.continue": "Continue",
    // --- Ride errors and status ----------------------------------------------
    "ride.question.waterway": "Which waterway are you on now?",
    "ride.question.street": "Which street are you on now?",
    "ride.question.line": "Which line are you on now?",
    "ride.question.bridge": "Which bridge are you on?",
    "ride.context.bridge": "Crossing a waterway",
    "ride.context.transit": "Riding the corridor",
    "ride.context.start": "Where you set off",
    "ride.context.turn": "You made a turn",
    "ride.context.nameChanged": "The street name changed",
    "ride.noun.canals": "Canals",
    "ride.noun.streets": "Streets",
    "ride.noun.lines": "Lines",
    "ride.noun.linesAndStops": "lines and stops",
    "ride.network.waterways": "waterways",
    "ride.network.waterway": "waterway",
    "ride.network.streets": "streets",
    "ride.network.street": "street",
    "ride.network.tramLines": "tram lines",
    "ride.network.line": "line",
    "ride.load.city": "Loading {city} {network}\u2026",
    "ride.load.noNamed": "No named {noun} found here.",
    "ride.load.buildingNetwork": "Building the {noun} network\u2026",
    "ride.load.preparingMap": "Preparing the vector map\u2026",
    "ride.load.choosingStart": "Choosing a starting {noun}\u2026",
    "ride.load.renderingStreets": "Rendering streets\u2026",
    "ride.load.renderingTrams": "Rendering tram lines\u2026",
    "ride.load.renderingWaterways": "Rendering waterways\u2026",
    "ride.load.settling": "Settling the map\u2026",
    "ride.load.buildingCity": "Building the city\u2026",
    "ride.load.line.dredging": "Dredging the canals\u2026",
    "ride.load.line.polders": "Aligning the polders\u2026",
    "ride.load.line.narrowing": "Narrowing the canal houses\u2026",
    "ride.load.line.piles": "Driving piles into the mud\u2026",
    "ride.load.line.gables": "Tilting the gables forward\u2026",
    "ride.load.line.pumping": "Pumping out the polder\u2026",
    "ride.load.line.bridges": "Raising the bridges\u2026",
    "ride.load.line.fishing": "Fishing bikes out of the canal\u2026",
    "ride.load.line.houseboats": "Mooring the houseboats\u2026",
    "ride.load.line.damming": "Damming the Amstel\u2026",
    "ride.load.line.canalRing": "Laying out the canal ring\u2026",
    "ride.load.line.dikes": "Raising the dikes\u2026",
    "ride.load.line.reclaiming": "Reclaiming the IJ\u2026",
    "ride.load.line.foundations": "Settling the foundations\u2026",
    "ride.load.line.sluices": "Opening the sluices\u2026",
    "ride.load.line.windmills": "Building windmills\u2026",
    "ride.load.ready": "Ready!",
    "ride.load.didYouKnow": "Did you know?",
    "ride.load.credit": "Map data \xA9 OpenStreetMap contributors",
    "ride.load.findingWay": "Finding your way\u2026",
    "ride.error.noStartPoint": "No reachable starting point is available for this destination.",
    "ride.error.transitAnchors": "Transit stop anchors failed to load for {city}.",
    "ride.error.notEnoughLandmarks": "Not enough landmarks loaded for {city}.",
    "ride.error.tourUnavailable": "That tour is unavailable. Pick another below.",
    "ride.error.tourUnavailableShort": "That tour is unavailable.",
    "ride.error.snapFailed": "Could not snap your location to a mapped street or waterway. Move closer to the network, or try Surprise.",
    "ride.error.addressTooFar": "That address is too far from a connected mapped waterway. Try a nearby bridge or canal-side address.",
    "ride.error.startFinishClose": "Start and finish are too close. Try different points.",
    "ride.error.routeNotFound": "Route not found between start and finish \u2014 the route line will not display",
    "ride.error.exactAddress": "Could not find that exact {city} address",
    "ride.error.unreachableDestination": "Could not reach {destination} on the mapped {network}. Try another travel mode or destination.",
    "ride.error.addressSearch": "Address search is unavailable right now",
    "ride.error.areaTooSmall": "Area too small. Try a different area.",
    "ride.error.network": "Could not build the canal network.",
    "ride.error.addressNotFound": "Could not find that address.",
    "ride.error.placeRoute": "Could not place start/finish. Try different points.",
    "ride.error.planRoute": "Could not plan a ride from your location. Try Surprise or Home.",
    "ride.error.location": "Could not read your location.",
    "ride.error.homeAddress": "Enter a home address first.",
    "ride.error.waterways": "Failed to load waterways",
    "ride.status.findingYou": "Finding where you are\u2026",
    "ride.status.findingHome": "Finding your home base\u2026",
    "ride.holdSteer": "hold here to drive \u2014 slide to steer, pull back to brake",
    "ride.holdPoint": "hold here and point where you want to go",
    // --- Help panel -----------------------------------------------------------
    "help.keyboard": "Keyboard",
    "help.rideSection": "Ride",
    "help.answerSection": "Answer",
    "help.viewSection": "View",
    "help.arrows": "Steer and accelerate / brake",
    "help.space": "Handbrake",
    "help.pause": "Pause",
    "help.routeSetup": "Route setup",
    "help.settings": "Settings",
    "help.sound": "Sound",
    "help.multipleChoice": "Multiple-choice answer",
    "help.noIdeaTellMe": "No idea, tell me",
    "help.wikipediaLandmark": "Wikipedia for the on-screen landmark",
    "help.fullArticle": "Full landmark article",
    "help.minimap": "Minimap",
    "help.routeLine": "Route line",
    "help.destinationArrow": "Destination arrow",
    "help.northUpToggle": "North-up / heading-up",
    "help.zoom": "Zoom (or pinch)",
    "help.panCamera": "Pan camera",
    "help.recenter": "Recenter",
    "help.tilt3d": "3D tilt (Chase view)",
    "help.camView": "Camera: chase, close chase, first person",
    "help.spin3d": "Spin 3D camera around vehicle",
    "help.spinTrackpad": "Spin 3D camera (trackpad twist in Safari)",
    "help.developerKeys": "Developer keys",
    "help.roadNames": "Road name labels",
    "help.panCameraKeys": "Pan camera",
    "help.debugOverlay": "Debug overlay",
    "help.close": "Close",
    "prompt.label.street": "Street",
    "prompt.label.waterway": "Waterway",
    "prompt.label.water": "Water",
    "prompt.label.bridge": "Bridge",
    "prompt.label.line": "Line",
    "prompt.label.stop": "Stop",
    "prompt.placeholder.street": "Street name",
    "prompt.placeholder.waterway": "Waterway name",
    "prompt.placeholder.water": "Canal or river name",
    "prompt.placeholder.bridge": "Bridge name",
    "prompt.placeholder.line": "Line name",
    "prompt.placeholder.stop": "Stop name",
    "prompt.label.landmark": "Landmark",
    "prompt.placeholder.landmark": "Building name",
    "prompt.waterway": "Waterway",
    "prompt.turn": "You made a turn",
    "prompt.submit": "Submit answer",
    "prompt.noIdea": "No idea, tell me",
    "prompt.ridingOn": "Riding on",
    "utility.settings": "Settings",
    "utility.help": "How to play",
    "building.unnamed": "This building",
    "building.noStory": "No story here yet.",
    "landmark.readArticle": "Read the full article on Wikipedia",
    "help.title": "How to play",
    "help.replayIntro": "Show the 3-step intro",
    "help.rideTitle": "Ride",
    "help.rideTouch": "Hold the ring at the bottom of the screen and slide. Sideways steers, up goes faster, back brakes. In compass mode, point where you want to go.",
    "help.ridePointer": "Arrow keys or WASD steer. In compass mode they point the way instead: \u2192 rides east on a north-up map.",
    "help.nameTitle": "Name it",
    "help.nameBody": "Turn onto a new canal or street and the ride stops to ask its name. Pick it, type it, or choose No idea \u2014 either way the answer is shown, and the right one lights up on the map. Nothing on screen names it before you answer.",
    "help.rememberTitle": "Remember it",
    "help.rememberBody": "Names you get right come back later, just before you would forget them (spaced review). Knowledge on the setup screen shows what is due.",
    // --- Mission briefing -----------------------------------------------------
    "mission.destination": "your destination",
    "mission.city": "the city",
    "mission.home": "home",
    "mission.boat.1": "Find your way to {destination} by water",
    "mission.boat.2": "Canal hop to {destination}",
    "mission.boat.3": "Drift toward {destination} \u2014 name what you ride",
    "mission.bike.1": "Ride toward {destination}",
    "mission.bike.2": "Pedal to {destination} \u2014 learn the turns",
    "mission.bike.3": "Learn the way to {destination}",
    "mission.transit.1": "Ride the line toward {destination}",
    "mission.transit.2": "One hop to {destination} \u2014 own the corridor",
    "mission.transit.3": "Transfer-ready: get to {destination}",
    "mission.home.1": "Learn the streets within ~{km} km of home",
    "mission.home.2": "Rides from home reach further as you learn",
    "mission.home.3": "Errand mode: leave knowing the way back",
    "mission.here.1": "From here toward {destination}",
    "mission.here.2": "Start from where you are",
    "mission.here.3": "Start from where you are \u2014 not a saved address",
    "mission.reviewOne": "Review ride: 1 overdue name on the way",
    "mission.reviewMany": "Review ride: {count} overdue names on the way",
    "mission.reviewFirstMinute": "A review waits in the first minute",
    "mission.warmUp": "Warm up with one overdue name",
    // --- Teach first (gameplay pass 3, 2026-12-22): where to, and what the way holds ---
    "mission.teach.first": "Every street shows you its sign",
    "mission.teach.new": "Every street on the way is new to you",
    "mission.teach.metOne": "You have met one street on the way",
    "mission.teach.metMany": "You have met {count} streets on the way",
    "hud.met.one": "{count} street met",
    "hud.met.other": "{count} streets met",
    "hud.namedAndMet": "{named} named  \xB7  {count} new",
    "ride.call.next": "Which way to {name}?",
    "ride.call.plaque": "Next: {name}",
    "ride.call.tally": "Your next turn",
    "ride.call.right": "Yes, {name}",
    "ride.call.wrong": "This is {street}. {name} is the lit sign.",
    "ride.call.passed": "You rode past it. {name} is the lit sign.",
    "ride.teach.bridge": "This bridge is {name}",
    "ride.teach.waterCrossed": "You are crossing {name}",
    "ride.teach.waterUnder": "You are on {name}",
    "mission.arrive": "Arrive knowing more of {city}",
    // --- Map Quest quiz ------------------------------------------------------
    // Answer feedback (R2-2, #303): answerPath.ts composes these.
    "answer.passed": "Passed \u2014 that was {name}",
    "answer.silentPass": "That was {name}",
    "answer.reveal": "This is {name}",
    "answer.wrong": "Not quite \u2014 this is {name}",
    "answer.correct": "Correct \u2014 {name}",
    "answer.correctPoints": "Correct \u2014 {name}  (+{points} pts)",
    "answer.correctNewCycle": "Correct \u2014 {name}  (+{points} pts \xB7 new name + cycle track bonus)",
    "answer.correctNew": "Correct \u2014 {name}  (+{points} pts \xB7 new name bonus)",
    "answer.correctCycle": "Correct \u2014 {name}  (+{points} pts \xB7 cycle track bonus)",
    "answer.correctStreak": "Correct \u2014 {name}  (+{points} pts \xB7 {streak} in a row)",
    "quiz.pinpoint": "Pinpoint",
    "quiz.pinpointHint": "Place the named feature on the map",
    "quiz.guessName": "Guess Name",
    "quiz.guessNameHint": "Name the feature highlighted on the map",
    "quiz.highlighted": "Highlighted on the map",
    "quiz.which": "Which {kind} is this?",
    "quiz.inContext": "In {context}",
    "quiz.noIdeaReveal": "No idea, reveal the answer",
    "quiz.skipped": "Skipped",
    "quiz.correct": "Correct",
    "quiz.notQuite": "Not quite",
    "quiz.answerWas": "It is {name}",
    "quiz.pts": "PTS",
    "quiz.points": "pts",
    "quiz.seeScore": "See score",
    "quiz.next": "Next",
    "quiz.nextNearby": "Next \xB7 nearby",
    "quiz.hint": "Hint",
    "quiz.hintWithCeiling": "Hint \xB7 up to {points}",
    "quiz.hideHint": "Hide hint",
    "quiz.showHint": "Show hint",
    "quiz.pinPlaced": "Pin placed",
    "quiz.tapToPlace": "Tap the map to place a pin",
    "quiz.tapToMove": "Tap again to move it",
    "quiz.anywhere": "Anywhere you think it is",
    "quiz.confirmPin": "Confirm pin location",
    "quiz.placeFirst": "Place a pin on the map first",
    "quiz.confirm": "Confirm",
    "quiz.placePinFirst": "Place a pin first",
    "quiz.distanceLine": "Dashed line shows distance on map",
    "quiz.sessionComplete": "Session complete",
    "quiz.accuracy": "Accuracy",
    "quiz.finalScore": "Final Score",
    "quiz.missed": "Missed",
    "quiz.overall": "Overall",
    "quiz.playAgain": "Play Again",
    "quiz.reviewOnMap": "Review on map",
    "quiz.showResults": "Show Results Summary",
    "quiz.mapReview": "Map Review: Explore your pins & correct street lines",
    "quiz.greetingsFrom": "Greetings from",
    "quiz.nameLabel": "Name:",
    "quiz.nothingDue": "Nothing due \xB7 0 known yet \u2014 start with canals",
    "quiz.dailyFive": "Daily five",
    "quiz.twoPlaces": "Two places",
    "quiz.bothHighlighted": "Both highlighted",
    "quiz.bonus": "Bonus",
    "quiz.skip": "Skip",
    "quiz.tapMap": "Tap the map",
    "quiz.loadingOsm": "OpenStreetMap data",
    "quiz.cancelAnytime": "You can cancel at any time",
    "quiz.cancelLoading": "Cancel Loading",
    "quiz.startWith": "Start with",
    "quiz.also": "Also",
    "quiz.mode": "Mode",
    "quiz.startNearHome": "Start near home",
    "quiz.started": "Quiz started",
    "quiz.couldNotLoad": "Couldn\u2019t load map features",
    "quiz.loadingLocation": "Finding location\u2026",
    "quiz.loadingBoundaries": "Discovering local boundaries\u2026",
    "quiz.geolocation": "Requesting device geolocation...",
    "quiz.geolocationCoords": "Pinpointing coordinates...",
    "quiz.reverseGeocode": "Reverse geocoding local district...",
    "quiz.couldNotLoadFeatures": "Could not load OpenStreetMap features.",
    "quiz.couldNotLoadLocation": "Could not load this location",
    "quiz.couldNotFindLocation": "Could not find that location",
    "quiz.seenBefore": "Seen before",
    "quiz.currentLocation": "Current Location: {city}",
    "quiz.adjustRadius": "Adjust search radius or administrative boundary",
    "quiz.cycleScope": "Cycle administrative scope",
    "quiz.radiusKm": "{km} km radius",
    "quiz.hood": "Hood",
    "quiz.region": "Region",
    "quiz.city": "City",
    "quiz.featureFilter": "Feature Type Filter: {label}",
    "quiz.encyclopedia": "Encyclopedia",
    "quiz.encyclopediaOnlyTitle": "Only quiz features that have an encyclopedia page",
    "quiz.roundOf": "Round {round} of {total}",
    "quiz.blindMapOn": "Blind Map Mode active (labels hidden). Click to toggle.",
    "quiz.noLabels": "No Labels",
    "quiz.menu": "Open Menu & Settings",
    "quiz.searchArea": "Search area",
    "quiz.searchPlaceholder": "City, address, or postcode",
    "quiz.searchLocation": "Search location",
    "quiz.findThisLocation": "Find this location using the selected radius",
    "quiz.customRadius": "Custom radius circle",
    "quiz.showBoundary": "Show boundary on map",
    "quiz.optionsTitle": "Map Quest Options",
    "quiz.guestProgress": "Guest progress",
    "quiz.syncActive": "Progress sync is active",
    "quiz.savedHere": "Reviews are saved on this device",
    "quiz.myProgress": "My progress",
    "quiz.signOut": "Sign out",
    "quiz.signInToSync": "Sign in to sync",
    "quiz.cloudNotConfigured": "Cloud sync not configured",
    "quiz.signInToSyncTitle": "Sign in to sync progress",
    "quiz.addFirebase": "Add Firebase environment variables to enable cloud sync",
    "quiz.questionPool": "Question pool",
    "quiz.featureCount": "{count} features",
    "quiz.encyclopediaOnlyHint": "Only quiz places with an encyclopedia page",
    "quiz.gameMode": "Game mode",
    "quiz.modeExplainer": "Pinpoint places a named spot on the map. Guess Name names what the map highlights. Neighborhood places area boundaries.",
    "quiz.locateOnMap": "Locate on map",
    "quiz.nameTheHighlight": "Name the highlight",
    "quiz.cityLocation": "City / Location",
    "quiz.useMyLocation": "Use My Location",
    "quiz.locating": "Locating...",
    "quiz.blankBaseMap": "Label-less Base Map",
    "quiz.blankBaseMapHint": "Hides text labels on map tiles (Default: Active)",
    "quiz.mapStyle": "Map Style",
    "quiz.units": "Units",
    "quiz.quizAndMapSettings": "Quiz and map settings",
    "quiz.on": "On",
    "quiz.off": "Off",
    "quiz.kind.water": "Canal / Waterway",
    "quiz.kind.bridge": "Bridge",
    "quiz.kind.square": "Square / Plaza",
    "quiz.kind.park": "Park / Greenway",
    "quiz.kind.landmark": "Landmark",
    "quiz.kind.neighborhood": "Neighborhood",
    "quiz.kind.street": "Street",
    "quiz.known": "Known",
    "quiz.knownHint": "answered well again",
    "quiz.shaky": "Still shaky",
    "quiz.shakyHint": "back soon",
    "quiz.mixed": "Mixed",
    "quiz.rankFirst": "A useful first pass",
    "quiz.rankKnowMap": "You know this map",
    "quiz.rankStrong": "Strong sense of place",
    "quiz.rankBearings": "Getting your bearings",
    "quiz.avgError": "Avg. Error",
    "quiz.averageDistance": "Average distance",
    "quiz.guessMode": "Guess mode",
    "quiz.tryOther": "Try {mode}",
    "quiz.moreAbout": "More about {name}",
    "quiz.nothingDueShort": "Nothing due",
    "quiz.currentLocationLabel": "Current Location",
    "quiz.bonusWhere": "where is {place}?",
    "quiz.bonusTapWhere": "where {place} is",
    "quiz.new": "New",
    "quiz.newHint": "first time right",
    "quiz.roundWord": "Round {round}",
    "quiz.postcardOpen": "Greetings from {name}: open the postcard",
    "quiz.dueTodayLabel": "Due today",
    "account.guest": "Playing as guest",
    "account.guestNote": "Sign in to keep your progress on every device",
    "account.signIn": "Sign in",
    "account.signOut": "Sign out",
    "account.signingIn": "Signing in\u2026",
    "account.syncNote": "Progress syncs to every device",
    "account.signInTitle": "Sign in with Google to keep your progress on every device",
    "account.unavailable": "Sign-in is not configured on this build",
    "account.fallback": "Account",
    "account.masteredSynced": "{count} synced",
    "onb.close": "Close the intro",
    "onb.skip": "Skip",
    "onb.back": "Back",
    "onb.gotIt": "Got it",
    "onb.next": "Next",
    "onb.step": "Step {current} of {total}",
    "onb.rideTitle": "Ride the real city",
    "onb.rideBody": "Pick Boat or Bike and press Start route. Ride to the destination named in the top-right corner; the orange arrow points the way.",
    "onb.ringCaption": "Hold the ring at the bottom and slide: sideways steers, up speeds up, back brakes.",
    "onb.keysCaption": "Arrow keys or WASD steer. Space brakes.",
    "onb.nameTitle": "Name it",
    "onb.nameBody": "When you turn onto a new canal or street, the ride stops and asks its name. The card in the top-left shows ? ? ? until you answer. Not sure? Choose No idea. You see the answer either way.",
    "onb.tapCaption": "Tap a name to answer. On Hard you type it.",
    "onb.pressCaption": "Press 1\u20134 to pick a name, 0 for No idea. On Hard you type it.",
    "onb.scoreTitle": "Points and names learned",
    "onb.scoreBody": "A right answer earns points: more on harder settings, in a streak, and for a name that is new to you. Names you get right come back later for review, so they stick.",
    "onb.tally": "3/4 named \xB7 290 pts",
    "onb.scoreCaption": "3 named out of 4 asked. Knowledge, on the start screen, lists every name you have learned.",
    "site.home": "Home",
    "site.ride": "Ride",
    "site.quiz": "Quiz",
    "site.progress": "Progress",
    "site.buildings": "Buildings",
    "site.label": "Ride Amsterdam",
    "settings.quizTitle": "Quiz & Map Configuration",
    "settings.locationScope": "Location Quiz Scope",
    "settings.neighborhoodScope": "Neighbourhood (~2.2 km)",
    "settings.neighborhoodScopeBody": "A walkable set of streets, canals and landmarks around you.",
    "settings.regionScope": "Region (~15 km)",
    "settings.regionScopeBody": "Uses the county or province returned for your position.",
    "settings.cityScope": "Whole City (~4.5 km)",
    "settings.cityScopeBody": "Encompasses major city canals, bridges, plazas, and citywide landmarks.",
    "settings.boundary": "Administrative Boundary",
    "settings.boundaryBody": "Use an exact OpenStreetMap political boundary, or switch back to the custom radius.",
    "settings.boundaryAdminLevel": "{name} \u2014 admin level {level}",
    "settings.radius": "Search Radius",
    "settings.radiusBody": "Administrative scope chooses the place name; radius controls the actual circular OSM query independently.",
    "settings.importantWaters": "Important canals & waters first",
    "settings.blankMap": "Label-less Base Map (Default)",
    "settings.blankMapBody": "Hides text labels on map tiles; the quiz is about names, not reading them off the map.",
    "settings.mapTheme": "Map Style Theme",
    "settings.units": "Distance Units",
    "settings.unitsBody": "Metric (m / km) or Imperial (ft / mi)",
    "settings.difficulty": "Difficulty",
    "settings.difficultyBody": "Hard hides the landmark and shop clues inside a neighbourhood",
    "settings.rounds": "Rounds per Quiz",
    "settings.roundsBody": "Number of street features per session",
    "settings.cache": "Offline Feature Cache",
    "settings.cacheBody": "Caches queried neighbourhoods, street geometry, and clues locally to provide instant load times and reduce network requests.",
    "settings.cacheCount": "{features} cached places across {entries} area queries",
    "settings.clearCache": "Clear Cache",
    "settings.clearCacheConfirm": "Clear all cached map features? Locations will be re-fetched on demand.",
    "settings.apply": "Apply & Continue",
    "auth.createAccount": "Create account",
    "auth.signIn": "Sign in",
    "auth.email": "Email",
    "auth.password": "Password",
    "auth.pleaseWait": "Please wait\u2026",
    "auth.haveAccount": "Already have an account? Sign in",
    "auth.newHere": "New here? Create an account",
    "auth.couldNotSignIn": "Could not sign in.",
    "postcard.saving": "Saving\u2026",
    "postcard.saveError": "Could not save, try again",
    "postcard.save": "Save postcard",
    "feedback.reportProblem": "Report a problem",
    "ride.introTransit": "Ride real tram corridors and name the lines and stops",
    "ride.nextRoute": "Next route",
    "ride.nextStop": "Next stop",
    "ride.routeSetup": "Route setup",
    "ride.shareRoute": "Share this route",
    "ride.distance.about": "about",
    "ride.shareRun": "Share run",
    "ride.linkCopied": "Link copied",
    // --- Arrival and run cards (#283) ---
    "stamps.heldOf": "{count} of {total} buurt stamps",
    "ride.arrival.placeNew": "First visit",
    "ride.arrival.placeAgain": "Visited again",
    "ride.arrival.placeTally": "{earned} of {total} places",
    "ride.arrival.tourDone": "Tour complete",
    "ride.arrival.tourAgain": "Tour again",
    "ride.arrival.tourStop": "{title}  \xB7  Stop {stop} of {count}",
    "ride.arrival.run": "Run",
    "ride.arrival.cityKnowledge": "City knowledge",
    "ride.arrival.firstTime": "+{bits} first-time",
    "ride.endRun": "End run",
    "ride.endRunShort": "End run",
    "ride.newRun": "New run",
    "ride.stat.time": "Time",
    "ride.stat.distance": "Distance",
    "ride.stat.points": "Points",
    "ride.stat.stops": "Stops",
    "ride.stat.names": "Names",
    "ride.stat.bestStreak": "Best streak",
    "ride.bestStreak": "Best streak {count}",
    "count.names.one": "{count} name",
    "count.names.other": "{count} names",
    "count.neighborhoods.one": "{count} neighbourhood",
    "count.neighborhoods.other": "{count} neighbourhoods",
    "count.landmarks.one": "{count} landmark",
    "count.landmarks.other": "{count} landmarks",
    "count.stops.one": "{count} stop",
    "count.stops.other": "{count} stops",
    "count.points": "{points} points",
    "run.chain": "chain +{percent} %",
    "run.complete": "Run complete",
    "run.stops": "Stops",
    "run.stopsLast": "Stops  \xB7  Last {shown} of {count}",
    "run.story": "{count} {stops}{from}{to}{names}.",
    "run.storyFrom": " from {name}",
    "run.storyTo": " to {name}",
    "run.storyNames": ", {names} on the map",
    "run.storyStop.one": "stop",
    "run.storyStop.other": "stops",
    "run.numberWords": "No,One,Two,Three,Four,Five,Six,Seven,Eight,Nine,Ten,Eleven,Twelve",
    "shareCard.destination": "DESTINATION",
    "shareCard.ride": "RIDE",
    "shareCard.distance": "DISTANCE",
    "shareCard.time": "TIME",
    "shareCard.byBike": "By bike",
    "shareCard.byBoat": "By boat",
    "shareCard.byTransit": "By tram and metro",
    "shareCard.saved": "Picture saved",
    "shareCard.savedAndCopied": "Picture saved \xB7 link copied",
    "shareCard.savedPublicStart": "Picture saved \xB7 the copied link starts at a nearby landmark, not your own start",
    "shareCard.runStop": "Stop {n}",
    "shareCard.runEarlier": "+{count} earlier",
    "ride.startExploring": "Start exploring",
    "ride.noCycling": "No cycling in real life",
    "ride.walkBike": "Footbridge: walk your bike",
    "ride.carryBike": "Steps: carry your bike",
    "ride.walkBikePark": "No cycling here: walk your bike",
    "ride.wikipediaLink": "Wikipedia \u2197",
    "ride.landmarkQuestion.heading": "Which building is this?",
    "ride.landmarkQuestion.ahead": "Ahead",
    "ride.landmarkQuestion.left": "On the left",
    "ride.landmarkQuestion.right": "On the right",
    "ride.landmarkNoticed.action": "Noticed",
    "ride.landmarkNoticed.done": "Noted",
    "ride.researchSource": "Research source \u2197",
    "poi.chip.art": "Artwork",
    "poi.chip.food": "Food and drink",
    "poi.chip.shop": "Shop",
    "poi.chip.lodging": "Lodging",
    "poi.chip.culture": "Culture",
    "poi.chip.education": "Education",
    "poi.chip.civic": "Public service",
    "poi.chip.bike": "Cycling",
    "poi.chip.worship": "Place of worship",
    "poi.chip.leisure": "Leisure",
    "poi.chip.health": "Health",
    "poi.chip.market": "Market",
    "poi.chip.place": "Place",
    "poi.seriesPart": "Part {n} of {m} of {series}.",
    "finish.destination": "your destination",
    "finish.newNames.one": "{count} new name",
    "finish.newNames.other": "{count} new names",
    "finish.newNeighborhoods.one": "{count} new neighbourhood",
    "finish.newNeighborhoods.other": "{count} new neighbourhoods",
    "finish.newLandmarks.one": "{count} landmark",
    "finish.newLandmarks.other": "{count} landmarks",
    "finish.arrivedWith": "You made it to {destination} \xB7 {bits}",
    "finish.arrived": "Arrived at {destination}",
    "finish.sticks": "That knowledge sticks on your {city} map.",
    "finish.cleanRide": "A clean ride \u2014 review something overdue next time.",
    "finish.passport": "Passport: {stamps}",
    "finish.youKnow": "You know {name}",
    "finish.streakFirst": "First new place today",
    "finish.streakDays": "{count}-day place streak",
    // --- Arrival ribbon, pause card, pins and cards (#290) ---------------------
    "ribbon.gold": "Gold ribbon",
    "ribbon.silver": "Silver ribbon",
    "ribbon.bronze": "Bronze ribbon",
    "ribbon.none": "Route complete",
    "ribbon.axis.recall": "Recall",
    "ribbon.axis.aids": "Unaided",
    "ribbon.axis.efficiency": "Efficiency",
    "ride.arrival.header": "Arrived",
    "ride.personalBest.new": "\u2605  New personal best",
    "ride.personalBest.old": "Personal best  {time}",
    "ride.arrival.neighborhoodWiki": "Neighbourhood  \xB7  Wikipedia",
    "ride.paused": "Paused",
    "ride.pause": "Pause",
    "ride.version": "Version {build}",
    "ride.reportProblem": "Report a problem",
    "ferry.docked": "Docked",
    "ferry.boatFrom": "Canal boat from {name}",
    "ferry.ferryFrom": "Ferry from {name}",
    "ferry.pier": "the pier",
    "ferry.boatDock": "dock",
    "ferry.otherSide": "the other side",
    "ferry.steerIn": "{name}, {metres} m: steer in to get back on your bike",
    "ferry.anyDock": "Steer to any canal dock or ferry pier to get back on your bike",
    "ferry.dockAt": "Dock at {name} or any ferry pier",
    "ferry.boat": "Boat",
    "ferry.bike": "Bike",
    "ride.recenter": "Re-center",
    "ride.you": "You",
    "ride.tapToStart": "Tap to start riding",
    "ride.hintSetOff": "Tap an arrow to set off",
    "ride.hintTurns": "The arrows choose your next turn",
    "ride.hintPoint": "Hold here and point where you want to go",
    "ride.hintStick": "Hold here to ride, slide to steer",
    "ride.keyToStart": "Press any key to start",
    "ride.startTag": "Start",
    "ride.resume": "Resume",
    "ride.pauseSummary": "{time}  \xB7  {km} km  \xB7  {correct} of {attempts} named",
    "ride.pauseStats": "{time}  \xB7  {km} km",
    "ride.controlsHint": "?  help   \xB7   G  settings   \xB7   M  map   \xB7   O  north   \xB7   T  labels   \xB7   P  pause",
    "hud.destination": "Destination",
    "card.wikipedia": "W  Wikipedia",
    "card.source": "W  Source",
    "card.more": "More",
    "card.notTranslated": "{lang}, not translated yet",
    "postcard.stamp": "Passport stamp",
    "postcard.enteringNeighborhood": "Entering neighbourhood",
    "postcard.entering": "Entering {kind}",
    "postcard.photo": "Photo: {area} \xB7 {city}",
    "kind.landmark": "Landmark",
    "kind.museum": "Museum",
    "kind.library": "Library",
    "kind.university": "University",
    "kind.cinema": "Cinema",
    "kind.musicVenue": "Music venue",
    "kind.bridge": "Bridge",
    "kind.church": "Church",
    // One word per thing (design rethink 2026-12-17): neighbourhood in English, buurt in Dutch, never suburb.
    // OSM's area kinds all read as a neighbourhood except a stadsdeel (suburb), which is a district.
    "kind.neighborhood": "Neighbourhood",
    "kind.neighbourhood": "Neighbourhood",
    "kind.quarter": "Neighbourhood",
    "kind.cityBlock": "Neighbourhood",
    "kind.locality": "Neighbourhood",
    "kind.suburb": "District",
    // --- Arrival card in the overlay (design rethink 2026-12-17) ------------------
    "arrival.signsEarned": "Signs you earned",
    "arrival.streetsMet": "Streets you met",
    "arrival.noSigns": "Name a street on the way and its sign goes up here.",
    "arrival.inkedRoute": "Your route, inked on the map",
    "arrival.stamp": "Passport stamp: {name}",
    "arrival.details": "Details",
    "arrival.hideDetails": "Hide details",
    // --- The card of a clicked shop (overlay/ShopCard.tsx) ------------------------
    "shop.open": "Open now",
    "shop.closed": "Closed now",
    "shop.today": "today {hours}",
    "shop.closedToday": "closed all day today",
    "shop.links": "Links to this business",
    "shop.chainSite": "{site} (chain)",
    "shop.wikipediaChain": "Wikipedia (chain)",
    "shop.heldStreet": "The address and map links appear once you know this street.",
    "shop.heldDelivery": "No address or map links during a delivery: finding the way is the game.",
    "shop.building": "The building",
    "shop.buildingArticle": "Wikipedia about the building",
    "shop.close": "Close",
    // --- Sign wall on the knowledge screen (design rethink 2026-12-17) ------------
    "signWall.title": "Your street signs",
    "signWall.count.one": "{count} sign earned. Grey signs are the streets of that neighbourhood still to learn.",
    "signWall.count.other": "{count} signs earned. Grey signs are the streets of that neighbourhood still to learn.",
    "signWall.elsewhere": "Elsewhere",
    "signWall.gap": "Not earned yet",
    "signWall.more": "+{count} more",
    "signWall.all": "Show all {count} neighbourhoods",
    "signWall.fewer": "Show fewer",
    "delivery.loading": "Filling the first bag\u2026",
    "delivery.bagOf": "Bag {number} of {total}",
    "delivery.corner": "corner {cross}",
    "delivery.end": "Stop for today",
    "delivery.again": "Four more bags",
    "delivery.way.start.straight": "straight on along {name}",
    "delivery.way.start.left": "left along {name}",
    "delivery.way.start.right": "right along {name}",
    "delivery.way.start.back": "turn round and go along {name}",
    "delivery.way.turnRound": "turn round",
    "delivery.way.off": "It is off {name}.",
    "delivery.way.past": "It is where {name} ends.",
    "delivery.way.corner": "It is at the corner on your ticket.",
    "delivery.way.here.ahead": "It is straight ahead, in this same street.",
    "delivery.way.here.back": "It is behind you, in this same street.",
    "delivery.help.ask": "Ask the way",
    "delivery.help.area": "Show me roughly where",
    "delivery.help.needle": "Point me there",
    "delivery.said.area": "Somewhere in the lit part of the map.",
    "delivery.said.needle": "Follow the needle.",
    "delivery.dir.left": "left onto {name}",
    "delivery.dir.right": "right onto {name}",
    "delivery.dir.straight": "straight on into {name}",
    "delivery.dir.then": ", then ",
    "delivery.dir.left.unnamed": "left",
    "delivery.dir.right.unnamed": "right",
    "delivery.dir.straight.unnamed": "straight on",
    "delivery.dir.arrive": "you are there",
    "delivery.tip.hot": "Delivered, still hot",
    "delivery.tip.warm": "Delivered, still warm",
    "delivery.tip.cold": "Delivered",
    "delivery.door.1": "\u201CYou found us! Here, keep the change.\u201D",
    "delivery.door.2": "\u201COliebollen! The kids have been at the window all morning.\u201D",
    "delivery.door.3": "\u201CI could smell them coming round the corner. Take one yourself.\u201D",
    "delivery.door.4": "\u201CJust in time for coffee. Thank you!\u201D",
    "delivery.nextBag": "Next bag",
    "delivery.lastBag": "Finish the shift",
    "delivery.hello.1": "Thank you!",
    "delivery.hello.2": "Lovely, they smell good!",
    "delivery.hello.3": "There they are!",
    "delivery.hello.4": "Just in time!",
    "delivery.door.sign": "On your sign wall",
    "delivery.shift.header": "Basket empty",
    "delivery.shift.place": "Every bag delivered",
    "delivery.shift.kicker": "Your shift",
    "delivery.shift.story": "From the stand on {stand} to {streets}.",
    "delivery.shift.numbers": "{doors} doors  \xB7  {km} km",
    "delivery.noSigns": "Find a street without the needle and its sign goes up here.",
    "ride.secondChance": "You will meet it again before {place}.",
    "ride.secondChance.end": "the end of the ride"
  };

  // src/i18n/messages/nl.ts
  var nl = {
    // --- Taalkeuze ------------------------------------------------------------
    "language.label": "Taal",
    "language.en": "English",
    "language.nl": "Nederlands",
    "language.enShort": "EN",
    "language.nlShort": "NL",
    "language.switchedTo": "Taal: {language}",
    // --- Algemeen -------------------------------------------------------------
    "common.more": "Meer",
    "common.done": "Klaar",
    "common.off": "Uit",
    "common.back": "Terug",
    // --- Route instellen ------------------------------------------------------
    "setup.city": "Stad",
    "setup.travel": "Vervoer",
    "setup.travel.boat": "Boot",
    "setup.travel.bike": "Fiets",
    "setup.travel.transit": "OV",
    "setup.view": "Beeld",
    "setup.view.north": "Noord boven",
    "setup.view.northHint": "Platte kaart, noorden boven",
    "setup.view.heading": "Koers boven",
    "setup.view.headingHint": "Platte kaart, draait met je mee",
    "setup.view.chase": "Volgcam",
    "setup.view.chaseHint": "3D, hoog achter je",
    "setup.view.above": "Van boven",
    "setup.view.aboveHint": "3D, schuin, laat de gevels zien",
    "setup.view.close": "Vlak achter je",
    "setup.view.closeHint": "3D, laag achter je",
    "setup.view.saddle": "Eerste persoon",
    "setup.view.saddleHint": "3D, vanuit het zadel",
    "setup.view.cockpit": "Cockpit",
    "setup.view.cockpitHint": "Laag 3D, over de motorkap",
    "setup.route": "Route",
    "setup.route.surprise": "Verrassing",
    "setup.route.surpriseHint": "Van landmark naar landmark",
    "setup.route.home": "Thuis",
    "setup.route.homeHint": "Eerst dichtbij, groeit mee",
    "setup.route.here": "Hier",
    "setup.route.hereHint": "Start waar je nu bent",
    "setup.route.free": "Vrij rijden",
    "setup.route.freeHint": "Geen route, geen vragen: rijd waar je wilt en tik op wat je ziet",
    "setup.freeRideLandmarkQuiz": "Overhoor me op gebouwen",
    "setup.freeRideLandmarkQuizHint": "Een gemodelleerd gebouw in zicht, vier namen, \xE9\xE9n goed",
    "freeRide.badge": "Vrij rijden",
    "freeRide.wayCyclePath": "Fietspad",
    "freeRide.wayFootbridge": "Voetbrug",
    "freeRide.wayPath": "Pad",
    "freeRide.tallyNone": "Tik op een markering of een gebouw",
    "freeRide.tallyOne": "1 plek geopend",
    "freeRide.tallyMany": "{count} plekken geopend",
    "freeRide.checklist": "{opened} van {total} plekken",
    "freeRide.checklistDone": "alle {total} plekken",
    "freeRide.stamped": "Gestempeld in je paspoort",
    "setup.difficulty": "Moeilijkheid",
    "setup.difficulty.easy": "Makkelijk",
    "setup.difficulty.medium": "Gemiddeld",
    "setup.difficulty.hard": "Moeilijk",
    "setup.difficulty.expert": "Expert",
    "setup.difficulty.custom": "Aangepast",
    "setup.difficulty.harder": "Moeilijkere niveaus",
    "setup.difficulty.harderGloss": "Expert verbergt hulpjes. Aangepast verschijnt zodra je hieronder hulpjes aanpast.",
    "setup.difficulty.customGloss": "Je eigen mix van hulpjes, ingesteld onder Meer opties.",
    "setup.difficulty.chooseName": "Kies de naam uit een lijst.",
    "setup.difficulty.typeName": "Typ elke naam.",
    "setup.difficulty.assistsOff": "Geen {assists}.",
    "setup.difficulty.assistsOffList": "{list} of {last}",
    "setup.difficulty.lineOn": "Routelijn zichtbaar.",
    "setup.assist.routeLine": "routelijn",
    "setup.assist.arrow": "pijl",
    "setup.assist.minimap": "minikaart",
    "setup.destination": "Bestemming",
    "setup.destination.surprise": "Verras me",
    "setup.destination.tourStops": "Tourstops",
    "setup.tours": "Tours",
    "setup.tours.none": "Geen tour",
    "setup.tours.stops": "{count} stops per fiets, etappe voor etappe",
    "setup.tours.cardStops": "{count} stops per fiets",
    "setup.tours.checked": " \xB7 {checked}, winkels wisselen",
    "setup.tours.brief": "Rijd de tour {tour} stop voor stop. Bij elke stop zie je waarom die op de lijst staat.",
    "setup.homeAddress": "Thuisadres",
    "setup.homeAddress.placeholder": "Straat en huisnummer, {city}",
    "setup.homeAddress.saved": "Opgeslagen \xB7 begint dichtbij, groeit mee \xB7 boten varen op water in de buurt",
    "setup.homeAddress.learning": "Leren rond huis \xB7 ~{km} km \xB7 groeit mee",
    "setup.liveLocation": "Live locatie",
    "setup.liveLocation.note": "Start waar je nu bent \u2014 niet vanaf een opgeslagen thuisadres. Sta locatie toe als daarom wordt gevraagd.",
    "setup.moreOptions": "Meer opties",
    "setup.review": "Herhaling",
    "setup.review.dueOnly": "Alleen namen die herhaald moeten worden",
    "setup.review.dueOnlyHint": "Vraag alleen namen die aan herhaling toe zijn",
    "setup.review.measuredColours": "Gecontroleerde kleuren",
    "setup.review.measuredColoursHint": "Alleen gebouwen met gecontroleerde gevelkleuren",
    "setup.review.measuredColoursHidden": "Gebouwen zonder gecontroleerde gevelkleuren zijn verborgen. De dekking kan leeg zijn.",
    "setup.savedData": "Je opgeslagen gegevens",
    "setup.resetKnowledge": "Kennis wissen\u2026",
    "setup.clearAll": "Alle gegevens wissen\u2026",
    "setup.startRoute": "Start route",
    "setup.startFreeRide": "Begin vrij rijden",
    "setup.startTour": "Start tour",
    "setup.scrollMoreOptions": "Scroll voor meer opties",
    // --- Ritopties (instellen en live instellingen) ---------------------------
    "options.tilt": "3D-kanteling",
    "options.spin": "3D-draai",
    "options.zoom": "Zoom",
    "options.controls": "Besturing",
    "options.controls.follow": "Volgen",
    "options.controls.followHint": "Rijdt de straat af; jij kiest elke afslag",
    "options.controls.steer": "Sturen",
    "options.controls.steerHint": "Links en rechts draaien het voertuig",
    "options.controls.point": "Richten",
    "options.controls.pointHint": "Duw naar waar je heen wilt",
    "options.light": "Licht",
    "options.light.day": "Helder",
    "options.light.golden": "Gouden uur",
    "options.light.night": "Nacht",
    "options.lightGloss": "Gouden uur heeft een lage zon en warme kamers; \u2019s nachts branden de lantaarns",
    "options.lightGlossLive": "Ander licht begint bij je volgende rit",
    "options.answers": "Antwoorden",
    "options.answers.choose": "Kiezen",
    "options.answers.chooseHint": "Kies uit een paar namen",
    "options.answers.type": "Typen",
    "options.answers.typeHint": "Spel de naam zelf",
    "options.asksPerMinute": "Vragen per minuut",
    "options.asksPerMinuteGloss": "Routevragen per minuut tijdens het rijden. Uit toont nog steeds elke straatnaam nadat je er langs bent.",
    "options.onTheMap": "Op de kaart",
    "options.routeLine": "Routelijn",
    "options.arrow": "Pijl",
    "options.arrowHint": "Wijst naar de bestemming",
    "options.minimap": "Minikaart",
    "options.scores": "Scores",
    "options.scoresHint": "Punten, reeksen en linten",
    "options.comfort": "Comfort en detail",
    "options.lessMotion": "Minder beweging",
    "options.trees": "Bomen",
    "options.distanceHaze": "Nevel in de verte",
    "options.distanceHazeHint": "Verre straten vervagen zacht naar de lucht",
    "options.perfHud": "Prestaties tonen",
    "options.perfHudHint": "Geheugen en beeldtijden in de hoek",
    "options.fullFrameRate": "Volle beeldsnelheid",
    "options.fullFrameRateHint": "Vloeiender op 120Hz-schermen; kost meer stroom",
    // --- Ritinstellingen ------------------------------------------------------
    "settings.title": "Ritinstellingen",
    "settings.progress": "Mijn voortgang",
    "settings.knowledge": "Jouw kennis",
    "settings.routeSetup": "Route instellen",
    "settings.scrollMore": "Scroll voor meer instellingen",
    "settings.signedInAs": "Ingelogd als {name}",
    // --- Kennis ---------------------------------------------------------------
    "knowledge.title": "Jouw stadskennis",
    "knowledge.subtitle": "Wat blijft hangen, wat vervaagt, en wat je hierna rijdt.",
    "knowledge.plan": "Herhaling plannen \xB7 {count} te doen",
    "knowledge.nothingDue": "Nu niets te doen",
    "knowledge.emptyTitle": "Je kaart begint met \xE9\xE9n antwoord",
    "knowledge.emptyBody": "Rijd een route en noem een gracht, straat, brug, halte of lijn. Die verschijnt hier met het volgende herhaalmoment.",
    "knowledge.firstRoute": "Kies een eerste route",
    "knowledge.summary": "Kennisoverzicht",
    "knowledge.dueNow": "nu te doen",
    "knowledge.dueNowBody": "Deze namen zijn toe aan herhaling.",
    "knowledge.caughtUp": "Je bent bij. Nieuwe herhalingen verschijnen hier.",
    "knowledge.tracked": "Namen gevolgd",
    "knowledge.mastered": "Beheerst",
    "knowledge.recallRate": "Trefferquote",
    "knowledge.reviewsLogged": "Herhalingen gedaan",
    "knowledge.mapKey": "Legenda",
    // --- Knowledge map and passport stamps (G5) ---
    "kmap.title": "Kenniskaart",
    "kmap.tapHint": "Tik op een buurt om te filteren",
    "kmap.loading": "Kaart laden",
    "kmap.legendUnit": "Buurten",
    "kmap.mastered": "Beheerst",
    "kmap.known": "Bekend",
    "kmap.learning": "Aan het leren",
    "kmap.fog": "Nog niet bereden",
    "kmap.due": "Namen te herhalen",
    "kmap.aria": "Kaart van Amsterdam per buurt: {mastered} beheerst, {known} bekend, {learning} aan het leren",
    "kmap.filter.one": "{name} \xB7 {count} naam",
    "kmap.filter.other": "{name} \xB7 {count} namen",
    "kmap.wholeCity": "Hele stad",
    "stamps.title": "Paspoort",
    "stamps.bodyEarned": "E\xE9n stempel per buurt, verdiend in een quizrit door de namen te kennen. Stempels uit Vrij rijden blijven",
    "stamps.bodyEmpty": "Ken acht namen en fiets dan in een quizrit een buurt in om de stempel te verdienen",
    "stamps.countAria": "{earned} van {total} stempels",
    "stamps.all": "Alle {total} buurten",
    "stamps.new": "Nieuwe stempel",
    "stamps.stamped": "Gestempeld",
    "stamps.notYet": "Nog niet",
    "stamps.cardLabel": "Nieuwe paspoortstempel",
    "stamps.cardLabelAgain": "Paspoortstempel",
    "stamps.more": "+{count} meer",
    "stamps.held.one": "{count} stempel in het paspoort",
    "stamps.held.other": "{count} stempels in het paspoort",
    "knowledge.status.due": "Toe aan herhaling",
    "knowledge.status.learning": "Lerend",
    "knowledge.status.known": "Bekend",
    "knowledge.status.mastered": "Beheerst",
    "knowledge.queue": "Herhaalwachtrij",
    "knowledge.search": "Kennis zoeken",
    "knowledge.searchPlaceholder": "Zoek namen of steden",
    "knowledge.statusLabel": "Kennisstatus",
    "knowledge.filter.due": "Te doen",
    "knowledge.filter.learning": "Lerend",
    "knowledge.filter.known": "Bekend",
    "knowledge.filter.mastered": "Beheerst",
    "knowledge.filter.all": "Alles",
    "knowledge.queued": "In de wachtrij",
    "knowledge.practiceAgain": "Nog eens oefenen",
    "knowledge.noNames": "Hier geen namen",
    "knowledge.noNamesSearch": "Probeer een andere zoekopdracht of status.",
    "knowledge.noNamesBody": "Je antwoorden verplaatsen namen naar deze groep.",
    "knowledge.activity": "Afgelopen 7 dagen",
    "knowledge.activityLabel": "Herhalingen in de afgelopen zeven dagen",
    "knowledge.byCity": "Per stad",
    "knowledge.explainer": "Beheersing groeit met elke goede herhaling. Een naam wordt koperkleurig zodra het herhaalinterval verloopt.",
    "knowledge.backToSetup": "Route instellen",
    "knowledge.backToRide": "Terug naar de rit",
    "knowledge.count.one": "{count} naam in dit overzicht",
    "knowledge.count.other": "{count} namen in dit overzicht",
    "knowledge.masteryPercent": "{percent} procent beheerst",
    "knowledge.successful": "{count} keer goed",
    "knowledge.lapse.one": "{count} keer vergeten",
    "knowledge.lapse.other": "{count} keer vergeten",
    "knowledge.forget": "Vergeten",
    "knowledge.places.one": "{count} plek",
    "knowledge.places.other": "{count} plekken",
    "knowledge.reviews.one": "{count} herhaling",
    "knowledge.reviews.other": "{count} herhalingen",
    "knowledge.weekTotal.one": "{count} herhaling deze week",
    "knowledge.weekTotal.other": "{count} herhalingen deze week",
    "knowledge.cityTracked": "{count} gevolgd",
    "knowledge.cityDue": "{due} te doen \xB7 {mastered} beheerst",
    "knowledge.unit.min": "min",
    "knowledge.unit.hour": "uur",
    "knowledge.unit.day": "dag",
    "knowledge.overdue": "{amount} {unit} te laat",
    "knowledge.inFuture": "over {amount} {unit}",
    // --- HUD (canvas) ---------------------------------------------------------
    "hud.tally": "{correct} / {attempts} benoemd",
    "hud.tallyCompact": "{correct}/{attempts} benoemd",
    "hud.points": "{points} pnt",
    "hud.zoom": "Zoom {percent}%",
    "hud.streak": "{streak} op rij \xB7 {mult}\xD7",
    "hud.streakCompact": "{streak}\xD7op rij",
    "hud.rideTo": "Rijd naar",
    "hud.toDestination": "naar {name}",
    "hud.lap": "Ronde {current} / {total}",
    "hud.complete": "{percent}% voltooid",
    "hud.ordinal.one": "{position}e",
    "hud.ordinal.two": "{position}e",
    "hud.ordinal.three": "{position}e",
    "hud.ordinal.other": "{position}e",
    "hud.recall": "Noem",
    "hud.street": "Straat",
    // --- Vraagkaart -----------------------------------------------------------
    "card.noIdea": "Geen idee",
    "card.submit": "Controleer",
    "card.correct": "Goed",
    "card.wrong": "Bijna",
    "card.answerWas": "Het was {name}",
    "card.continue": "Verder",
    // --- Ritfouten en status --------------------------------------------------
    "ride.question.waterway": "Welke waterweg ben je nu op?",
    "ride.question.street": "Welke straat ben je nu op?",
    "ride.question.line": "Welke lijn ben je nu op?",
    "ride.question.bridge": "Welke brug ben je op?",
    "ride.context.bridge": "Je steekt een waterweg over",
    "ride.context.transit": "Je rijdt op de corridor",
    "ride.context.start": "Waar je bent vertrokken",
    "ride.context.turn": "Je sloeg af",
    "ride.context.nameChanged": "De straatnaam veranderde",
    "ride.noun.canals": "Grachten",
    "ride.noun.streets": "Straten",
    "ride.noun.lines": "Lijnen",
    "ride.noun.linesAndStops": "lijnen en haltes",
    "ride.network.waterways": "waterwegen",
    "ride.network.waterway": "waterweg",
    "ride.network.streets": "straten",
    "ride.network.street": "straat",
    "ride.network.tramLines": "tramlijnen",
    "ride.network.line": "lijn",
    "ride.load.city": "{city} {network} laden\u2026",
    "ride.load.noNamed": "Hier geen benoemde {noun} gevonden.",
    "ride.load.buildingNetwork": "Het {noun}netwerk opbouwen\u2026",
    "ride.load.preparingMap": "De vectorkaart voorbereiden\u2026",
    "ride.load.choosingStart": "Een startpunt op de {noun} kiezen\u2026",
    "ride.load.renderingStreets": "Straten tekenen\u2026",
    "ride.load.renderingTrams": "Tramlijnen tekenen\u2026",
    "ride.load.renderingWaterways": "Waterwegen tekenen\u2026",
    "ride.load.settling": "De kaart wordt bijgewerkt\u2026",
    "ride.load.buildingCity": "De stad wordt opgebouwd\u2026",
    "ride.load.line.dredging": "Grachten baggeren\u2026",
    "ride.load.line.polders": "Polders uitlijnen\u2026",
    "ride.load.line.narrowing": "Grachtenpanden versmallen\u2026",
    "ride.load.line.piles": "Palen in de modder heien\u2026",
    "ride.load.line.gables": "Gevels voorover kantelen\u2026",
    "ride.load.line.pumping": "De polder droogmalen\u2026",
    "ride.load.line.bridges": "Bruggen ophalen\u2026",
    "ride.load.line.fishing": "Fietsen uit de gracht vissen\u2026",
    "ride.load.line.houseboats": "Woonboten aanmeren\u2026",
    "ride.load.line.damming": "De Amstel afdammen\u2026",
    "ride.load.line.canalRing": "De grachtengordel uitzetten\u2026",
    "ride.load.line.dikes": "De dijken ophogen\u2026",
    "ride.load.line.reclaiming": "Het IJ inpolderen\u2026",
    "ride.load.line.foundations": "De funderingen laten zetten\u2026",
    "ride.load.line.sluices": "De sluizen openen\u2026",
    "ride.load.line.windmills": "Molens bouwen\u2026",
    "ride.load.ready": "Klaar!",
    "ride.load.didYouKnow": "Wist je dat?",
    "ride.load.credit": "Kaartgegevens \xA9 OpenStreetMap-bijdragers",
    "ride.load.findingWay": "Je route wordt gezocht\u2026",
    "ride.error.noStartPoint": "Er is geen bereikbaar startpunt voor deze bestemming.",
    "ride.error.transitAnchors": "De halten voor de OV-route in {city} zijn niet geladen.",
    "ride.error.notEnoughLandmarks": "Te weinig landmarks geladen voor {city}.",
    "ride.error.tourUnavailable": "Die tour is niet beschikbaar. Kies hieronder een andere.",
    "ride.error.tourUnavailableShort": "Die tour is niet beschikbaar.",
    "ride.error.snapFailed": "Je locatie kon niet aan een gemapte straat of waterweg worden gekoppeld. Ga dichter bij het netwerk staan, of probeer Verrassing.",
    "ride.error.addressTooFar": "Dat adres ligt te ver van een aangesloten gemapte waterweg. Probeer een brug of een adres aan de gracht.",
    "ride.error.startFinishClose": "Start en finish liggen te dicht bij elkaar. Probeer andere punten.",
    "ride.error.routeNotFound": "Geen route gevonden tussen start en finish \u2014 de routelijn wordt niet getoond",
    "ride.error.exactAddress": "Dat exacte adres in {city} is niet gevonden",
    "ride.error.unreachableDestination": "Kon {destination} niet bereiken via de gemapte {network}. Probeer een ander vervoer of een andere bestemming.",
    "ride.error.addressSearch": "Adres zoeken is nu niet beschikbaar",
    "ride.error.areaTooSmall": "Gebied te klein. Probeer een ander gebied.",
    "ride.error.network": "Kon het grachtennetwerk niet opbouwen.",
    "ride.error.addressNotFound": "Dat adres is niet gevonden.",
    "ride.error.placeRoute": "Kon start en finish niet plaatsen. Probeer andere punten.",
    "ride.error.planRoute": "Kon geen rit vanaf je locatie plannen. Probeer Verrassing of Thuis.",
    "ride.error.location": "Kon je locatie niet lezen.",
    "ride.error.homeAddress": "Vul eerst een thuisadres in.",
    "ride.error.waterways": "Waterwegen laden mislukte",
    "ride.status.findingYou": "Je locatie wordt gezocht\u2026",
    "ride.status.findingHome": "Je thuisbasis wordt gezocht\u2026",
    "ride.holdSteer": "houd hier vast om te rijden \u2014 schuif om te sturen, trek terug om te remmen",
    "ride.holdPoint": "houd hier vast en wijs waar je heen wilt",
    // --- Helppaneel -----------------------------------------------------------
    "help.keyboard": "Toetsenbord",
    "help.rideSection": "Rijden",
    "help.answerSection": "Antwoorden",
    "help.viewSection": "Beeld",
    "help.arrows": "Sturen en versnellen / remmen",
    "help.space": "Handrem",
    "help.pause": "Pauze",
    "help.routeSetup": "Route instellen",
    "help.settings": "Instellingen",
    "help.sound": "Geluid",
    "help.multipleChoice": "Meerkeuzeantwoord",
    "help.noIdeaTellMe": "Geen idee, vertel me",
    "help.wikipediaLandmark": "Wikipedia voor het landmark op het scherm",
    "help.fullArticle": "Volledig artikel over het landmark",
    "help.minimap": "Minikaart",
    "help.routeLine": "Routelijn",
    "help.destinationArrow": "Pijl naar de bestemming",
    "help.northUpToggle": "Noord boven / koers boven",
    "help.zoom": "Zoom (of knijp)",
    "help.panCamera": "Camera verschuiven",
    "help.recenter": "Opnieuw centreren",
    "help.tilt3d": "3D-kanteling (volgcamera)",
    "help.camView": "Camera: volgcamera, dichtbij, vanaf de fiets",
    "help.spin3d": "3D-camera om het voertuig draaien",
    "help.spinTrackpad": "3D-camera draaien (trackpad-twist in Safari)",
    "help.developerKeys": "Ontwikkelaarstoetsen",
    "help.roadNames": "Straatnaamlabels",
    "help.panCameraKeys": "Camera verschuiven",
    "help.debugOverlay": "Debugoverlay",
    "help.close": "Sluiten",
    "prompt.label.street": "Straat",
    "prompt.label.waterway": "Waterweg",
    "prompt.label.water": "Water",
    "prompt.label.bridge": "Brug",
    "prompt.label.line": "Lijn",
    "prompt.label.stop": "Halte",
    "prompt.placeholder.street": "Straatnaam",
    "prompt.placeholder.waterway": "Naam van de waterweg",
    "prompt.placeholder.water": "Naam van gracht of rivier",
    "prompt.placeholder.bridge": "Naam van de brug",
    "prompt.placeholder.line": "Naam van de lijn",
    "prompt.placeholder.stop": "Naam van de halte",
    "prompt.label.landmark": "Bezienswaardigheid",
    "prompt.placeholder.landmark": "Naam van het gebouw",
    "prompt.waterway": "Waterweg",
    "prompt.turn": "Je sloeg af",
    "prompt.submit": "Antwoord insturen",
    "prompt.noIdea": "Geen idee, vertel het me",
    "prompt.ridingOn": "Je rijdt verder",
    "utility.settings": "Instellingen",
    "utility.help": "Hoe speel je",
    "building.unnamed": "Dit gebouw",
    "building.noStory": "Hier is nog geen verhaal.",
    "landmark.readArticle": "Lees het volledige artikel op Wikipedia",
    "help.title": "Hoe speel je",
    "help.replayIntro": "Toon de intro in 3 stappen",
    "help.rideTitle": "Rijden",
    "help.rideTouch": "Houd de ring onderaan het scherm vast en schuif. Zijwaarts stuurt, omhoog gaat sneller, terug remt. In kompasmodus wijs je waar je heen wilt.",
    "help.ridePointer": "Pijltjestoetsen of WASD sturen. In kompasmodus wijzen ze de richting aan: \u2192 rijdt oostwaarts op een noord-boven-kaart.",
    "help.nameTitle": "Benoem het",
    "help.nameBody": "Sla je een nieuwe gracht of straat in, dan stopt de rit om de naam te vragen. Kies hem, typ hem, of kies Geen idee, hoe dan ook zie je het antwoord, en de juiste naam licht op de kaart op. Niets op het scherm verklapt de naam voor je antwoordt.",
    "help.rememberTitle": "Onthoud het",
    "help.rememberBody": "Namen die je goed hebt, komen later terug, net voordat je ze zou vergeten (gespreide herhaling). Kennis op het startscherm laat zien wat er te doen is.",
    // --- Opdrachtregel --------------------------------------------------------
    "mission.destination": "je bestemming",
    "mission.city": "de stad",
    "mission.home": "huis",
    "mission.boat.1": "Zoek je weg naar {destination} over het water",
    "mission.boat.2": "Grachtenhoppen naar {destination}",
    "mission.boat.3": "Drijf richting {destination} \u2014 benoem wat je vaart",
    "mission.bike.1": "Fiets richting {destination}",
    "mission.bike.2": "Trap naar {destination} \u2014 leer de bochten",
    "mission.bike.3": "Leer de weg naar {destination}",
    "mission.transit.1": "Rijd met de lijn richting {destination}",
    "mission.transit.2": "E\xE9n overstap naar {destination} \u2014 ken de corridor",
    "mission.transit.3": "Overstapklaar: kom bij {destination}",
    "mission.home.1": "Leer de straten binnen ~{km} km van huis",
    "mission.home.2": "Ritten vanaf huis reiken verder naarmate je leert",
    "mission.home.3": "Boodschappenmodus: vertrek en weet de weg terug",
    "mission.here.1": "Vanaf hier richting {destination}",
    "mission.here.2": "Start waar je nu bent",
    "mission.here.3": "Start waar je nu bent \u2014 geen opgeslagen adres",
    "mission.reviewOne": "Herhaalrit: 1 naam te laat onderweg",
    "mission.reviewMany": "Herhaalrit: {count} namen te laat onderweg",
    "mission.reviewFirstMinute": "In de eerste minuut wacht een herhaling",
    "mission.warmUp": "Warm op met \xE9\xE9n naam die te laat is",
    // --- Teach first (gameplay pass 3, 2026-12-22) ---
    "mission.teach.first": "Elke straat laat je zijn bordje zien",
    "mission.teach.new": "Elke straat onderweg is nieuw voor je",
    "mission.teach.metOne": "E\xE9n straat onderweg ken je al",
    "mission.teach.metMany": "{count} straten onderweg ken je al",
    "hud.met.one": "{count} straat ontmoet",
    "hud.met.other": "{count} straten ontmoet",
    "hud.namedAndMet": "{named} benoemd  \xB7  {count} nieuw",
    "ride.call.next": "Welke kant op naar {name}?",
    "ride.call.plaque": "Straks: {name}",
    "ride.call.tally": "Je volgende afslag",
    "ride.call.right": "Ja, {name}",
    "ride.call.wrong": "Dit is {street}. {name} is het verlichte bordje.",
    "ride.call.passed": "Je reed erlangs. {name} is het verlichte bordje.",
    "ride.teach.bridge": "Deze brug heet {name}",
    "ride.teach.waterCrossed": "Je steekt {name} over",
    "ride.teach.waterUnder": "Je vaart op {name}",
    "mission.arrive": "Kom aan met meer kennis van {city}",
    // --- Map Quest-quiz ------------------------------------------------------
    // Antwoordfeedback (R2-2, #303).
    "answer.passed": "Voorbij \u2014 dat was {name}",
    "answer.silentPass": "Dat was {name}",
    "answer.reveal": "Dit is {name}",
    "answer.wrong": "Niet helemaal \u2014 dit is {name}",
    "answer.correct": "Goed \u2014 {name}",
    "answer.correctPoints": "Goed \u2014 {name}  (+{points} pnt)",
    "answer.correctNewCycle": "Goed \u2014 {name}  (+{points} pnt \xB7 bonus nieuwe naam + fietspad)",
    "answer.correctNew": "Goed \u2014 {name}  (+{points} pnt \xB7 bonus nieuwe naam)",
    "answer.correctCycle": "Goed \u2014 {name}  (+{points} pnt \xB7 fietspadbonus)",
    "answer.correctStreak": "Goed \u2014 {name}  (+{points} pnt \xB7 {streak} op rij)",
    "quiz.pinpoint": "Aanwijzen",
    "quiz.pinpointHint": "Zet de genoemde plek op de kaart",
    "quiz.guessName": "Naam raden",
    "quiz.guessNameHint": "Benoem de plek die op de kaart oplicht",
    "quiz.highlighted": "Licht op de kaart op",
    "quiz.which": "Welke {kind} is dit?",
    "quiz.inContext": "In {context}",
    "quiz.noIdeaReveal": "Geen idee, toon het antwoord",
    "quiz.skipped": "Overgeslagen",
    "quiz.correct": "Goed",
    "quiz.notQuite": "Bijna",
    "quiz.answerWas": "Het is {name}",
    "quiz.pts": "PNT",
    "quiz.points": "pnt",
    "quiz.seeScore": "Bekijk score",
    "quiz.next": "Volgende",
    "quiz.nextNearby": "Volgende \xB7 dichtbij",
    "quiz.hint": "Hint",
    "quiz.hintWithCeiling": "Hint \xB7 tot {points}",
    "quiz.hideHint": "Hint verbergen",
    "quiz.showHint": "Hint tonen",
    "quiz.pinPlaced": "Speld geplaatst",
    "quiz.tapToPlace": "Tik op de kaart om een speld te zetten",
    "quiz.tapToMove": "Tik nog eens om hem te verplaatsen",
    "quiz.anywhere": "Waar je denkt dat het is",
    "quiz.confirmPin": "Speld bevestigen",
    "quiz.placeFirst": "Zet eerst een speld op de kaart",
    "quiz.confirm": "Bevestigen",
    "quiz.placePinFirst": "Zet eerst een speld",
    "quiz.distanceLine": "De stippellijn toont de afstand op de kaart",
    "quiz.sessionComplete": "Sessie klaar",
    "quiz.accuracy": "Nauwkeurigheid",
    "quiz.finalScore": "Eindscore",
    "quiz.missed": "Gemist",
    "quiz.overall": "Totaal",
    "quiz.playAgain": "Nog een keer",
    "quiz.reviewOnMap": "Bekijk op de kaart",
    "quiz.showResults": "Toon resultaten",
    "quiz.mapReview": "Kaartoverzicht: bekijk je spelden en de juiste straatlijnen",
    "quiz.greetingsFrom": "Groeten uit",
    "quiz.nameLabel": "Naam:",
    "quiz.nothingDue": "Niets te doen \xB7 nog 0 bekend \u2014 begin met grachten",
    "quiz.dailyFive": "Dagelijkse vijf",
    "quiz.twoPlaces": "Twee plekken",
    "quiz.bothHighlighted": "Beide lichten op",
    "quiz.bonus": "Bonus",
    "quiz.skip": "Overslaan",
    "quiz.tapMap": "Tik op de kaart",
    "quiz.loadingOsm": "OpenStreetMap-gegevens",
    "quiz.cancelAnytime": "Je kunt altijd annuleren",
    "quiz.cancelLoading": "Laden annuleren",
    "quiz.startWith": "Begin met",
    "quiz.also": "Ook",
    "quiz.mode": "Modus",
    "quiz.startNearHome": "Start bij huis",
    "quiz.started": "Quiz gestart",
    "quiz.couldNotLoad": "Kaartonderdelen konden niet laden",
    "quiz.loadingLocation": "Locatie zoeken\u2026",
    "quiz.loadingBoundaries": "Grenzen in de buurt zoeken\u2026",
    "quiz.geolocation": "Locatie van het apparaat opvragen...",
    "quiz.geolocationCoords": "Co\xF6rdinaten bepalen...",
    "quiz.reverseGeocode": "Plaatsnaam opzoeken...",
    "quiz.couldNotLoadFeatures": "Kon de OpenStreetMap-onderdelen niet laden.",
    "quiz.couldNotLoadLocation": "Deze locatie kon niet laden",
    "quiz.couldNotFindLocation": "Die locatie is niet gevonden",
    "quiz.seenBefore": "Eerder gezien",
    "quiz.currentLocation": "Huidige locatie: {city}",
    "quiz.adjustRadius": "Pas de zoekradius of gebiedsgrens aan",
    "quiz.cycleScope": "Wissel het gebiedsniveau",
    "quiz.radiusKm": "{km} km radius",
    "quiz.hood": "Buurt",
    "quiz.region": "Regio",
    "quiz.city": "Stad",
    "quiz.featureFilter": "Filter op type: {label}",
    "quiz.encyclopedia": "Encyclopedie",
    "quiz.encyclopediaOnlyTitle": "Alleen quizplekken met een encyclopediepagina",
    "quiz.roundOf": "Ronde {round} van {total}",
    "quiz.blindMapOn": "Blindekaartmodus actief (labels verborgen). Klik om te wisselen.",
    "quiz.noLabels": "Geen labels",
    "quiz.menu": "Menu en instellingen openen",
    "quiz.searchArea": "Zoekgebied",
    "quiz.searchPlaceholder": "Stad, adres of postcode",
    "quiz.searchLocation": "Locatie zoeken",
    "quiz.findThisLocation": "Zoek deze locatie met de gekozen radius",
    "quiz.customRadius": "Eigen radiuscirkel",
    "quiz.showBoundary": "Toon grens op de kaart",
    "quiz.optionsTitle": "Map Quest-opties",
    "quiz.guestProgress": "Voortgang als gast",
    "quiz.syncActive": "Voortgang wordt gesynchroniseerd",
    "quiz.savedHere": "Herhalingen worden op dit apparaat bewaard",
    "quiz.myProgress": "Mijn voortgang",
    "quiz.signOut": "Uitloggen",
    "quiz.signInToSync": "Log in om te synchroniseren",
    "quiz.cloudNotConfigured": "Cloudsynchronisatie niet ingesteld",
    "quiz.signInToSyncTitle": "Log in om je voortgang te synchroniseren",
    "quiz.addFirebase": "Voeg Firebase-omgevingsvariabelen toe om cloudsynchronisatie aan te zetten",
    "quiz.questionPool": "Vragenpool",
    "quiz.featureCount": "{count} plekken",
    "quiz.encyclopediaOnlyHint": "Alleen quizplekken met een encyclopediepagina",
    "quiz.gameMode": "Spelmodus",
    "quiz.modeExplainer": "Aanwijzen zet een genoemde plek op de kaart. Naam raden benoemt wat de kaart oplicht. Buurt wijst gebiedsgrenzen aan.",
    "quiz.locateOnMap": "Op de kaart zetten",
    "quiz.nameTheHighlight": "Benoem de highlight",
    "quiz.cityLocation": "Stad / locatie",
    "quiz.useMyLocation": "Gebruik mijn locatie",
    "quiz.locating": "Locatie zoeken...",
    "quiz.blankBaseMap": "Kaart zonder labels",
    "quiz.blankBaseMapHint": "Verbergt tekstlabels op de kaarttegels (standaard: aan)",
    "quiz.mapStyle": "Kaartstijl",
    "quiz.units": "Eenheden",
    "quiz.quizAndMapSettings": "Quiz- en kaartinstellingen",
    "quiz.on": "Aan",
    "quiz.off": "Uit",
    "quiz.kind.water": "Gracht / waterweg",
    "quiz.kind.bridge": "Brug",
    "quiz.kind.square": "Plein",
    "quiz.kind.park": "Park",
    "quiz.kind.landmark": "Landmark",
    "quiz.kind.neighborhood": "Buurt",
    "quiz.kind.street": "Straat",
    "quiz.known": "Bekend",
    "quiz.knownHint": "nog eens goed beantwoord",
    "quiz.shaky": "Nog wankel",
    "quiz.shakyHint": "komt snel terug",
    "quiz.mixed": "Gemengd",
    "quiz.rankFirst": "Een goede eerste ronde",
    "quiz.rankKnowMap": "Je kent deze kaart",
    "quiz.rankStrong": "Sterk ruimtelijk gevoel",
    "quiz.rankBearings": "Je begint de weg te vinden",
    "quiz.avgError": "Gem. fout",
    "quiz.averageDistance": "Gemiddelde afstand",
    "quiz.guessMode": "Raadmodus",
    "quiz.tryOther": "Probeer {mode}",
    "quiz.moreAbout": "Meer over {name}",
    "quiz.nothingDueShort": "Niets te doen",
    "quiz.currentLocationLabel": "Huidige locatie",
    "quiz.bonusWhere": "waar is {place}?",
    "quiz.bonusTapWhere": "waar {place} is",
    "quiz.new": "Nieuw",
    "quiz.newHint": "meteen goed",
    "quiz.roundWord": "Ronde {round}",
    "quiz.postcardOpen": "Groeten uit {name}: open de postkaart",
    "quiz.dueTodayLabel": "Vandaag te doen",
    "account.guest": "Je speelt als gast",
    "account.guestNote": "Log in om je voortgang op al je apparaten te bewaren",
    "account.signIn": "Inloggen",
    "account.signOut": "Uitloggen",
    "account.signingIn": "Bezig met inloggen\u2026",
    "account.syncNote": "Voortgang synchroniseert naar al je apparaten",
    "account.signInTitle": "Log in met Google om je voortgang op al je apparaten te bewaren",
    "account.unavailable": "Inloggen is niet ingesteld in deze build",
    "account.fallback": "Account",
    "account.masteredSynced": "{count} gesynchroniseerd",
    "onb.close": "Sluit de intro",
    "onb.skip": "Overslaan",
    "onb.back": "Terug",
    "onb.gotIt": "Begrepen",
    "onb.next": "Volgende",
    "onb.step": "Stap {current} van {total}",
    "onb.rideTitle": "Rijd door de echte stad",
    "onb.rideBody": "Kies Boot of Fiets en druk op Start route. Rijd naar de bestemming rechtsboven; de oranje pijl wijst de weg.",
    "onb.ringCaption": "Houd de ring onderaan vast en schuif: zijwaarts stuurt, omhoog gaat sneller, terug remt.",
    "onb.keysCaption": "Pijltjestoetsen of WASD sturen. Spatie remt.",
    "onb.nameTitle": "Benoem het",
    "onb.nameBody": "Sla je een nieuwe gracht of straat in, dan stopt de rit en vraagt de naam. De kaart linksboven toont ? ? ? tot je antwoordt. Twijfel je? Kies Geen idee. Je ziet hoe dan ook het antwoord.",
    "onb.tapCaption": "Tik een naam aan om te antwoorden. Op Moeilijk typ je hem.",
    "onb.pressCaption": "Druk 1\u20134 om een naam te kiezen, 0 voor Geen idee. Op Moeilijk typ je hem.",
    "onb.scoreTitle": "Punten en geleerde namen",
    "onb.scoreBody": "Een goed antwoord levert punten op: meer op moeilijker instellingen, in een reeks, en voor een naam die nieuw voor je is. Namen die je goed hebt, komen later terug om te herhalen, zodat ze blijven hangen.",
    "onb.tally": "3/4 benoemd \xB7 290 pnt",
    "onb.scoreCaption": "3 van de 4 gevraagde namen benoemd. Kennis, op het startscherm, toont elke naam die je hebt geleerd.",
    "site.home": "Start",
    "site.ride": "Rijden",
    "site.quiz": "Quiz",
    "site.progress": "Voortgang",
    "site.buildings": "Gebouwen",
    "site.label": "Ride Amsterdam",
    "settings.quizTitle": "Quiz- en kaartinstellingen",
    "settings.locationScope": "Gebied voor de quiz",
    "settings.neighborhoodScope": "Buurt (~2,2 km)",
    "settings.neighborhoodScopeBody": "Een beloopbare set straten, grachten en landmarks om je heen.",
    "settings.regionScope": "Regio (~15 km)",
    "settings.regionScopeBody": "Gebruikt de provincie of regio die bij je positie hoort.",
    "settings.cityScope": "Hele stad (~4,5 km)",
    "settings.cityScopeBody": "Omvat de grote grachten, bruggen, pleinen en landmarks van de stad.",
    "settings.boundary": "Bestuurlijke grens",
    "settings.boundaryBody": "Gebruik een exacte OpenStreetMap-grens, of ga terug naar de eigen radius.",
    "settings.boundaryAdminLevel": "{name} \u2014 bestuursniveau {level}",
    "settings.radius": "Zoekradius",
    "settings.radiusBody": "Het gebiedsniveau kiest de plaatsnaam; de radius bepaalt los daarvan de cirkelvormige OSM-zoekopdracht.",
    "settings.importantWaters": "Belangrijke grachten en wateren eerst",
    "settings.blankMap": "Kaart zonder labels (standaard)",
    "settings.blankMapBody": "Verbergt tekstlabels op de kaarttegels; de quiz gaat over namen, niet over ze van de kaart lezen.",
    "settings.mapTheme": "Kaartstijl",
    "settings.units": "Afstandseenheden",
    "settings.unitsBody": "Metrisch (m / km) of imperiaal (ft / mi)",
    "settings.difficulty": "Moeilijkheid",
    "settings.difficultyBody": "Moeilijk verbergt de hints over landmarks en winkels in een buurt",
    "settings.rounds": "Rondes per quiz",
    "settings.roundsBody": "Aantal straatonderdelen per sessie",
    "settings.cache": "Offline cache",
    "settings.cacheBody": "Bewaart opgevraagde buurten, straatgeometrie en hints lokaal, zodat alles direct laadt en er minder netwerkverkeer nodig is.",
    "settings.cacheCount": "{features} plekken in cache over {entries} zoekopdrachten",
    "settings.clearCache": "Cache wissen",
    "settings.clearCacheConfirm": "Alle gecachte kaartonderdelen wissen? Ze worden zo nodig opnieuw opgehaald.",
    "settings.apply": "Toepassen en verder",
    "auth.createAccount": "Account aanmaken",
    "auth.signIn": "Inloggen",
    "auth.email": "E-mail",
    "auth.password": "Wachtwoord",
    "auth.pleaseWait": "Even geduld\u2026",
    "auth.haveAccount": "Heb je al een account? Log in",
    "auth.newHere": "Nieuw hier? Maak een account aan",
    "auth.couldNotSignIn": "Inloggen is niet gelukt.",
    "postcard.saving": "Opslaan\u2026",
    "postcard.saveError": "Opslaan mislukte, probeer opnieuw",
    "postcard.save": "Postkaart opslaan",
    "feedback.reportProblem": "Meld een probleem",
    "ride.introTransit": "Rijd echte tramcorridors en benoem de lijnen en haltes",
    "ride.nextRoute": "Volgende route",
    "ride.nextStop": "Volgende stop",
    "ride.routeSetup": "Route instellen",
    "ride.shareRoute": "Deel deze route",
    "ride.distance.about": "ongeveer",
    "ride.shareRun": "Deel reeks",
    "ride.linkCopied": "Link gekopieerd",
    // --- Arrival and run cards (#283) ---
    "stamps.heldOf": "{count} van {total} buurtstempels",
    "ride.arrival.placeNew": "Eerste bezoek",
    "ride.arrival.placeAgain": "Weer bezocht",
    "ride.arrival.placeTally": "{earned} van {total} plekken",
    "ride.arrival.tourDone": "Tocht voltooid",
    "ride.arrival.tourAgain": "Tocht opnieuw",
    "ride.arrival.tourStop": "{title}  \xB7  Stop {stop} van {count}",
    "ride.arrival.run": "Reeks",
    "ride.arrival.cityKnowledge": "Kennis van de stad",
    "ride.arrival.firstTime": "+{bits} voor het eerst",
    "ride.endRun": "Reeks be\xEBindigen",
    "ride.endRunShort": "Stop reeks",
    "ride.newRun": "Nieuwe reeks",
    "ride.stat.time": "Tijd",
    "ride.stat.distance": "Afstand",
    "ride.stat.points": "Punten",
    "ride.stat.stops": "Stops",
    "ride.stat.names": "Namen",
    "ride.stat.bestStreak": "Beste reeks",
    "ride.bestStreak": "Beste reeks {count}",
    "count.names.one": "{count} naam",
    "count.names.other": "{count} namen",
    "count.neighborhoods.one": "{count} buurt",
    "count.neighborhoods.other": "{count} buurten",
    "count.landmarks.one": "{count} bezienswaardigheid",
    "count.landmarks.other": "{count} bezienswaardigheden",
    "count.stops.one": "{count} stop",
    "count.stops.other": "{count} stops",
    "count.points": "{points} punten",
    "run.chain": "keten +{percent} %",
    "run.complete": "Reeks voltooid",
    "run.stops": "Stops",
    "run.stopsLast": "Stops  \xB7  Laatste {shown} van {count}",
    "run.story": "{count} {stops}{from}{to}{names}.",
    "run.storyFrom": " van {name}",
    "run.storyTo": " naar {name}",
    "run.storyNames": ", {names} op de kaart",
    "run.storyStop.one": "stop",
    "run.storyStop.other": "stops",
    "run.numberWords": "Geen,E\xE9n,Twee,Drie,Vier,Vijf,Zes,Zeven,Acht,Negen,Tien,Elf,Twaalf",
    "shareCard.destination": "BESTEMMING",
    "shareCard.ride": "RIT",
    "shareCard.distance": "AFSTAND",
    "shareCard.time": "TIJD",
    "shareCard.byBike": "Per fiets",
    "shareCard.byBoat": "Per boot",
    "shareCard.byTransit": "Per tram en metro",
    "shareCard.saved": "Afbeelding opgeslagen",
    "shareCard.savedAndCopied": "Afbeelding opgeslagen \xB7 link gekopieerd",
    "shareCard.savedPublicStart": "Afbeelding opgeslagen \xB7 de gekopieerde link begint bij een bekende plek in de buurt, niet bij je eigen vertrekpunt",
    "shareCard.runStop": "Stop {n}",
    "shareCard.runEarlier": "+{count} eerder",
    "ride.startExploring": "Begin met verkennen",
    "ride.noCycling": "Geen fietsen in het echt",
    "ride.walkBike": "Voetbrug: fiets aan de hand",
    "ride.carryBike": "Trappen: fiets dragen",
    "ride.walkBikePark": "Fietsen verboden: fiets aan de hand",
    "ride.wikipediaLink": "Wikipedia \u2197",
    "ride.landmarkQuestion.heading": "Welk gebouw is dit?",
    "ride.landmarkQuestion.ahead": "Recht vooruit",
    "ride.landmarkQuestion.left": "Links",
    "ride.landmarkQuestion.right": "Rechts",
    "ride.landmarkNoticed.action": "Gezien",
    "ride.landmarkNoticed.done": "Genoteerd",
    "ride.researchSource": "Bron \u2197",
    "poi.chip.art": "Kunstwerk",
    "poi.chip.food": "Eten en drinken",
    "poi.chip.shop": "Winkel",
    "poi.chip.lodging": "Overnachting",
    "poi.chip.culture": "Cultuur",
    "poi.chip.education": "Onderwijs",
    "poi.chip.civic": "Publieke dienst",
    "poi.chip.bike": "Fietsen",
    "poi.chip.worship": "Gebedshuis",
    "poi.chip.leisure": "Vrije tijd",
    "poi.chip.health": "Gezondheid",
    "poi.chip.market": "Markt",
    "poi.chip.place": "Plek",
    "poi.seriesPart": "Deel {n} van {m} van {series}.",
    "finish.destination": "je bestemming",
    "finish.newNames.one": "{count} nieuwe naam",
    "finish.newNames.other": "{count} nieuwe namen",
    "finish.newNeighborhoods.one": "{count} nieuwe buurt",
    "finish.newNeighborhoods.other": "{count} nieuwe buurten",
    "finish.newLandmarks.one": "{count} bezienswaardigheid",
    "finish.newLandmarks.other": "{count} bezienswaardigheden",
    "finish.arrivedWith": "Je bent bij {destination} \xB7 {bits}",
    "finish.arrived": "Aangekomen bij {destination}",
    "finish.sticks": "Die kennis blijft hangen op je kaart van {city}.",
    "finish.cleanRide": "Een schone rit \u2014 herhaal de volgende keer iets dat te laat is.",
    "finish.passport": "Paspoort: {stamps}",
    "finish.youKnow": "Je kent {name}",
    "finish.streakFirst": "Eerste nieuwe plek vandaag",
    "finish.streakDays": "{count} dagen op rij nieuwe plekken",
    // --- Arrival ribbon, pause card, pins and cards (#290) ---------------------
    "ribbon.gold": "Gouden lint",
    "ribbon.silver": "Zilveren lint",
    "ribbon.bronze": "Bronzen lint",
    "ribbon.none": "Route voltooid",
    "ribbon.axis.recall": "Herinnering",
    "ribbon.axis.aids": "Zonder hulp",
    "ribbon.axis.efficiency": "Effici\xEBntie",
    "ride.arrival.header": "Aangekomen",
    "ride.personalBest.new": "\u2605  Nieuw persoonlijk record",
    "ride.personalBest.old": "Persoonlijk record  {time}",
    "ride.arrival.neighborhoodWiki": "Buurt  \xB7  Wikipedia",
    "ride.paused": "Pauze",
    "ride.pause": "Pauzeren",
    "ride.version": "Versie {build}",
    "ride.reportProblem": "Meld een probleem",
    "ferry.docked": "Aangemeerd",
    "ferry.boatFrom": "Grachtenboot vanaf {name}",
    "ferry.ferryFrom": "Pont vanaf {name}",
    "ferry.pier": "de steiger",
    "ferry.boatDock": "aanlegplaats",
    "ferry.otherSide": "de overkant",
    "ferry.steerIn": "{name}, {metres} m: stuur ernaartoe en je fietst weer",
    "ferry.anyDock": "Vaar naar een aanlegplaats of pontsteiger om weer te fietsen",
    "ferry.dockAt": "Meer aan bij {name} of een andere pontsteiger",
    "ferry.boat": "Boot",
    "ferry.bike": "Fiets",
    "ride.recenter": "Centreer",
    "ride.you": "Jij",
    "ride.tapToStart": "Tik om te gaan fietsen",
    "ride.hintSetOff": "Tik op een pijl om te vertrekken",
    "ride.hintTurns": "Kies je volgende afslag met de pijlen",
    "ride.hintPoint": "Houd hier vast en wijs waar je heen wilt",
    "ride.hintStick": "Houd vast om te rijden, schuif om te sturen",
    "ride.keyToStart": "Druk op een toets om te beginnen",
    "ride.startTag": "Begin",
    "ride.resume": "Hervatten",
    "ride.pauseSummary": "{time}  \xB7  {km} km  \xB7  {correct} van {attempts} benoemd",
    "ride.pauseStats": "{time}  \xB7  {km} km",
    "ride.controlsHint": "?  help   \xB7   G  instellingen   \xB7   M  kaart   \xB7   O  noord   \xB7   T  labels   \xB7   P  pauze",
    "hud.destination": "Bestemming",
    "card.wikipedia": "W  Wikipedia",
    "card.source": "W  Bron",
    "card.more": "Meer",
    "card.notTranslated": "{lang}, nog niet vertaald",
    "postcard.stamp": "Paspoortstempel",
    "postcard.enteringNeighborhood": "Je betreedt de buurt",
    "postcard.entering": "Je betreedt: {kind}",
    "postcard.photo": "Foto: {area} \xB7 {city}",
    "kind.landmark": "Bezienswaardigheid",
    "kind.museum": "Museum",
    "kind.library": "Bibliotheek",
    "kind.university": "Universiteit",
    "kind.cinema": "Bioscoop",
    "kind.musicVenue": "Muziekpodium",
    "kind.bridge": "Brug",
    "kind.church": "Kerk",
    "kind.neighborhood": "Buurt",
    "kind.neighbourhood": "Buurt",
    "kind.quarter": "Buurt",
    "kind.cityBlock": "Buurt",
    "kind.locality": "Buurt",
    "kind.suburb": "Stadsdeel",
    // --- Aankomstkaart in de overlay (2026-12-17) -----------------------------------
    "arrival.signsEarned": "Verdiende bordjes",
    "arrival.streetsMet": "Nieuwe straten",
    "arrival.noSigns": "Noem onderweg een straat en het bordje komt hier te hangen.",
    "arrival.inkedRoute": "Je route, ingekleurd op de kaart",
    "arrival.stamp": "Paspoortstempel: {name}",
    "arrival.details": "Meer details",
    "arrival.hideDetails": "Details verbergen",
    // --- The card of a clicked shop (overlay/ShopCard.tsx) ------------------------
    "shop.open": "Nu open",
    "shop.closed": "Nu gesloten",
    "shop.today": "vandaag {hours}",
    "shop.closedToday": "vandaag de hele dag gesloten",
    "shop.links": "Links naar deze zaak",
    "shop.chainSite": "{site} (keten)",
    "shop.wikipediaChain": "Wikipedia (keten)",
    "shop.heldStreet": "Het adres en de kaartlinks verschijnen zodra je deze straat kent.",
    "shop.heldDelivery": "Geen adres of kaartlinks tijdens een bezorging: de weg vinden is het spel.",
    "shop.building": "Het gebouw",
    "shop.buildingArticle": "Wikipedia over het gebouw",
    "shop.close": "Sluiten",
    // --- Bordjesmuur op het kennisscherm (2026-12-17) --------------------------------
    "signWall.title": "Jouw straatnaambordjes",
    "signWall.count.one": "{count} bordje verdiend. Grijze bordjes zijn de straten van die buurt die je nog leert.",
    "signWall.count.other": "{count} bordjes verdiend. Grijze bordjes zijn de straten van die buurt die je nog leert.",
    "signWall.elsewhere": "Elders",
    "signWall.gap": "Nog niet verdiend",
    "signWall.more": "+{count} meer",
    "signWall.all": "Alle {count} buurten tonen",
    "signWall.fewer": "Minder tonen",
    "delivery.loading": "De eerste zak wordt gevuld\u2026",
    "delivery.bagOf": "Zak {number} van {total}",
    "delivery.corner": "hoek {cross}",
    "delivery.end": "Stoppen voor vandaag",
    "delivery.again": "Nog vier zakken",
    "delivery.way.start.straight": "rechtdoor over {name}",
    "delivery.way.start.left": "linksaf over {name}",
    "delivery.way.start.right": "rechtsaf over {name}",
    "delivery.way.start.back": "keer om en ga over {name}",
    "delivery.way.turnRound": "keer om",
    "delivery.way.off": "Het is een zijstraat van {name}.",
    "delivery.way.past": "Het is waar {name} ophoudt.",
    "delivery.way.corner": "Het is op de hoek die op je bon staat.",
    "delivery.way.here.ahead": "Het is rechtdoor, in deze zelfde straat.",
    "delivery.way.here.back": "Het is achter je, in deze zelfde straat.",
    "delivery.help.ask": "Vraag de weg",
    "delivery.help.area": "Laat zien waar ongeveer",
    "delivery.help.needle": "Wijs me de weg",
    "delivery.said.area": "Ergens in het verlichte stuk van de kaart.",
    "delivery.said.needle": "Volg de naald.",
    "delivery.dir.left": "linksaf de {name} in",
    "delivery.dir.right": "rechtsaf de {name} in",
    "delivery.dir.straight": "rechtdoor de {name} in",
    "delivery.dir.then": ", dan ",
    "delivery.dir.left.unnamed": "linksaf",
    "delivery.dir.right.unnamed": "rechtsaf",
    "delivery.dir.straight.unnamed": "rechtdoor",
    "delivery.dir.arrive": "je bent er",
    "delivery.tip.hot": "Bezorgd, nog heet",
    "delivery.tip.warm": "Bezorgd, nog warm",
    "delivery.tip.cold": "Bezorgd",
    "delivery.door.1": "\u201CJe hebt ons gevonden! Hou het wisselgeld maar.\u201D",
    "delivery.door.2": "\u201COliebollen! De kinderen staan al de hele ochtend voor het raam.\u201D",
    "delivery.door.3": "\u201CIk rook ze de hoek al om komen. Neem er zelf ook een.\u201D",
    "delivery.door.4": "\u201CPrecies op tijd voor de koffie. Dank je wel!\u201D",
    "delivery.nextBag": "Volgende zak",
    "delivery.lastBag": "Klaar voor vandaag",
    "delivery.hello.1": "Dank je wel!",
    "delivery.hello.2": "Heerlijk, wat ruiken ze goed!",
    "delivery.hello.3": "Daar zijn ze!",
    "delivery.hello.4": "Precies op tijd!",
    "delivery.door.sign": "Aan je bordenmuur",
    "delivery.shift.header": "Mand leeg",
    "delivery.shift.place": "Alle zakken bezorgd",
    "delivery.shift.kicker": "Je ronde",
    "delivery.shift.story": "Van de kraam op de {stand} naar {streets}.",
    "delivery.shift.numbers": "{doors} deuren  \xB7  {km} kilometer",
    "delivery.noSigns": "Vind een straat zonder de naald en het bordje komt hier.",
    "ride.secondChance": "Je komt hem weer tegen voor {place}.",
    "ride.secondChance.end": "het einde van de rit"
  };

  // src/i18n/language.ts
  var LANGUAGE_STORAGE_KEY = "canalRecall.language.v1";
  function isLanguage(value) {
    return value === "en" || value === "nl";
  }
  function languageFromTags(tags) {
    for (const tag of tags || []) {
      if (typeof tag !== "string") continue;
      const base = tag.trim().toLowerCase().split(/[-_]/)[0];
      if (base === "nl") return "nl";
      if (base === "en") return "en";
    }
    return "en";
  }
  function browserLanguage() {
    if (typeof navigator === "undefined") return "en";
    const tags = Array.isArray(navigator.languages) && navigator.languages.length ? navigator.languages : [navigator.language];
    return languageFromTags(tags);
  }
  function readLanguage(store) {
    try {
      const raw = store?.getItem(LANGUAGE_STORAGE_KEY);
      return isLanguage(raw) ? raw : browserLanguage();
    } catch {
      return browserLanguage();
    }
  }

  // src/i18n/index.ts
  var CATALOGS = { en, nl };
  var LANGUAGE_NAMES = {
    en: en["language.en"],
    nl: en["language.nl"]
  };
  var current = null;
  function storage() {
    try {
      return typeof localStorage === "undefined" ? null : localStorage;
    } catch {
      return null;
    }
  }
  function language() {
    if (!current) current = readLanguage(storage());
    return current;
  }
  var PLACEHOLDER = /\{(\w+)\}/g;
  function fill(template, params) {
    if (!params) return template;
    return template.replace(PLACEHOLDER, (match, name) => {
      const value = params[name];
      return value === void 0 || value === null ? match : String(value);
    });
  }
  function t(key, params) {
    const catalog = CATALOGS[language()];
    const template = catalog[key] ?? en[key];
    if (template === void 0) {
      if (typeof console !== "undefined") console.warn(`[i18n] missing message: ${key}`);
      return String(key);
    }
    return fill(template, params);
  }

  // src/canalRecall/game/placeStreak.ts
  var PLACE_STREAK_STORAGE_KEY = "canalRecall.placeStreak.v1";
  function emptyPlaceStreak() {
    return { days: [], current: 0, best: 0 };
  }
  function utcDayKey(now = Date.now()) {
    return new Date(now).toISOString().slice(0, 10);
  }
  function dayOffset(key, delta) {
    const date = /* @__PURE__ */ new Date(`${key}T12:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + delta);
    return date.toISOString().slice(0, 10);
  }
  function recompute(days, now = Date.now()) {
    const unique = [...new Set(days)].sort();
    if (unique.length === 0) return emptyPlaceStreak();
    const today = utcDayKey(now);
    const yesterday = dayOffset(today, -1);
    let current2 = 0;
    let cursor = unique.includes(today) ? today : unique.includes(yesterday) ? yesterday : "";
    while (cursor && unique.includes(cursor)) {
      current2 += 1;
      cursor = dayOffset(cursor, -1);
    }
    let best = current2;
    let run = 1;
    for (let i = 1; i < unique.length; i++) {
      if (unique[i] === dayOffset(unique[i - 1], 1)) run += 1;
      else run = 1;
      if (run > best) best = run;
    }
    return { days: unique.slice(-90), current: current2, best: Math.max(best, current2) };
  }
  function readPlaceStreak(store, now = Date.now()) {
    try {
      const raw = store.getItem(PLACE_STREAK_STORAGE_KEY);
      if (!raw) return emptyPlaceStreak();
      const parsed2 = JSON.parse(raw);
      return recompute(Array.isArray(parsed2.days) ? parsed2.days.map(String) : [], now);
    } catch {
      return emptyPlaceStreak();
    }
  }
  function notePlaceDay(store, now = Date.now()) {
    const day = utcDayKey(now);
    const prior = readPlaceStreak(store, now);
    if (prior.days.includes(day)) return prior;
    const next = recompute([...prior.days, day], now);
    try {
      store.setItem(PLACE_STREAK_STORAGE_KEY, JSON.stringify(next));
    } catch {
    }
    return next;
  }
  function placeStreakLabel(streak) {
    if (streak.current <= 0) return null;
    if (streak.current === 1) return t("finish.streakFirst");
    return t("finish.streakDays", { count: streak.current });
  }

  // src/canalRecall/game/neighborhoodPassport.ts
  var PASSPORT_STORAGE_KEY = "canalRecall.neighborhoodPassport.v1";
  var PASSPORT_MIN_NAMES = 8;
  function localDay(time = Date.now()) {
    const date = new Date(time);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }
  function emptyPassport() {
    return { stamped: [] };
  }
  function readPassport(store) {
    try {
      const raw = store.getItem(PASSPORT_STORAGE_KEY);
      if (!raw) return emptyPassport();
      const parsed2 = JSON.parse(raw);
      const dates = {};
      if (parsed2.dates && typeof parsed2.dates === "object") {
        for (const [hood, at] of Object.entries(parsed2.dates)) if (typeof at === "string") dates[hood] = at;
      }
      return {
        stamped: Array.isArray(parsed2.stamped) ? parsed2.stamped.map(String) : [],
        ...Object.keys(dates).length ? { dates } : {}
      };
    } catch {
      return emptyPassport();
    }
  }
  function savePassport(store, passport) {
    try {
      store.setItem(PASSPORT_STORAGE_KEY, JSON.stringify(passport));
    } catch {
    }
  }
  function stampNewNeighborhoods(exploration, visitedThisRoute, prior, minNames = PASSPORT_MIN_NAMES, landmarkCredit = 0, today = localDay()) {
    const known = exploration.learnedWaterways.length + exploration.learnedStreets.length + exploration.learnedTransitLines.length + exploration.learnedTransitStops.length + Math.max(0, landmarkCredit);
    if (known < minNames) return { passport: prior, fresh: [] };
    const stamped = new Set(prior.stamped);
    const fresh = [];
    for (const hood of visitedThisRoute) {
      if (!hood || stamped.has(hood)) continue;
      if (!exploration.visitedNeighborhoods.includes(hood)) continue;
      stamped.add(hood);
      fresh.push(hood);
    }
    if (!fresh.length) return { passport: prior, fresh };
    const dates = { ...prior.dates || {} };
    for (const hood of fresh) dates[hood] = today;
    return { passport: { stamped: [...stamped].sort(), dates }, fresh };
  }

  // src/canalRecall/stampAlbumPlain.ts
  var STAMP_PAPER = "#fbf6ea";
  var STAMP_INK = "#1f1c17";
  var STAMP_ACCENT = "#b4682c";
  function punchPerforations(ctx, size) {
    const radius = Math.max(1.5, size * 0.022);
    const count = Math.max(6, Math.round(size / (radius * 2.8)));
    const step = size / count;
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    for (let i = 0; i <= count; i += 1) {
      const at = i * step;
      for (const [x, y] of [[at, 0], [at, size], [0, at], [size, at]]) {
        ctx.moveTo(x + radius, y);
        ctx.arc(x, y, radius, 0, Math.PI * 2);
      }
    }
    ctx.fill();
    ctx.restore();
  }
  function drawPlainStamp(ctx, name, size) {
    const margin = Math.round(size * 0.075);
    ctx.save();
    ctx.fillStyle = STAMP_PAPER;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = STAMP_ACCENT;
    ctx.lineWidth = Math.max(1, size * 0.012);
    ctx.strokeRect(margin, margin, size - margin * 2, size - margin * 2);
    ctx.fillStyle = STAMP_INK;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const words2 = name.toUpperCase().split(/\s+/);
    const lines = words2.length > 1 && name.length > 10 ? [words2.slice(0, Math.ceil(words2.length / 2)).join(" "), words2.slice(Math.ceil(words2.length / 2)).join(" ")] : [name.toUpperCase()];
    const maxW = size - margin * 3;
    let px = size * 0.2;
    ctx.font = `700 ${px}px "Barlow Condensed", system-ui, sans-serif`;
    while (px > 6 && Math.max(...lines.map((line2) => ctx.measureText(line2).width)) > maxW) {
      px -= 1;
      ctx.font = `700 ${px}px "Barlow Condensed", system-ui, sans-serif`;
    }
    lines.forEach((line2, index2) => ctx.fillText(line2, size / 2, size / 2 + (index2 - (lines.length - 1) / 2) * px * 1.05));
    ctx.restore();
    punchPerforations(ctx, size);
  }

  // src/canalRecall/stampArtLoader.ts
  var STAMP_ART_BUNDLE = "/canal-drive/js/stamp-art.bundle.js";
  var pending = null;
  function stampArtNow() {
    return typeof window !== "undefined" && window.CanalRecallStampArt || null;
  }
  function loadStampArt(src = STAMP_ART_BUNDLE) {
    const ready = stampArtNow();
    if (ready) return Promise.resolve(ready);
    if (pending) return pending;
    if (typeof document === "undefined") return Promise.resolve(null);
    pending = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = () => {
        const art = stampArtNow();
        if (!art) {
          resolve(null);
          return;
        }
        art.loadStampFont().then(() => resolve(art), () => resolve(art));
      };
      script.onerror = () => {
        pending = null;
        resolve(null);
      };
      document.head.appendChild(script);
    });
    return pending;
  }

  // src/canalRecall/stampArrival.ts
  var ARRIVAL_STAMP_HEIGHT = 64;
  var plainCache = /* @__PURE__ */ new Map();
  function plainStamp(name, size) {
    if (typeof document === "undefined") return null;
    const key = `${size}|${name}`;
    let canvas = plainCache.get(key);
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (ctx) drawPlainStamp(ctx, name, size);
      plainCache.set(key, canvas);
    }
    return canvas;
  }
  function drawArrivalStamp(ctx, input2) {
    const size = ARRIVAL_STAMP_HEIGHT;
    const { x, y } = input2;
    const art = stampArtNow();
    const image = art ? art.buurtStampCanvas(input2.name) : plainStamp(input2.name, size * 3);
    ctx.save();
    ctx.translate(x + size / 2, y + size / 2);
    ctx.rotate(-0.05);
    ctx.shadowColor = "rgba(31,28,23,0.28)";
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1;
    if (image) ctx.drawImage(image, -size / 2, -size / 2, size, size);
    ctx.restore();
    const textX = x + size + 14;
    const room = Math.max(40, input2.x + input2.width - textX);
    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#b4682c";
    ctx.font = `700 11px ${input2.fontMono}`;
    ctx.fillText(t(input2.isNew ? "stamps.cardLabel" : "stamps.cardLabelAgain"), textX, y + 18, room);
    ctx.fillStyle = "#1f1c17";
    ctx.font = '700 19px "Barlow Condensed", system-ui, sans-serif';
    ctx.fillText(input2.name, textX, y + 40, room);
    const held = !input2.held ? "" : input2.total ? t("stamps.heldOf", { count: input2.held, total: input2.total }) : t(input2.held === 1 ? "stamps.held.one" : "stamps.held.other", { count: input2.held });
    const foot = [held, input2.more ? t("stamps.more", { count: input2.more }) : ""].filter(Boolean).join("  \xB7  ");
    if (foot) {
      ctx.fillStyle = "#6d655a";
      ctx.font = "600 12px system-ui, sans-serif";
      ctx.fillText(foot, textX, y + 58, room);
    }
    ctx.restore();
    return size;
  }

  // src/canalRecall/stampCatalogue.ts
  var AMSTERDAM_STAMP_BUURTS = Object.freeze([
    "Apollobuurt",
    "Betondorp",
    "Borneo-eiland",
    "Buitenveldert",
    "Buitenveldert-West",
    "Centrum",
    "Chass\xE9buurt",
    "Czaar Peterbuurt",
    "Da Costabuurt",
    "De Baarsjes",
    "De Pijp",
    "Diamantbuurt",
    "Duivelseiland",
    "Floradorp",
    "Frederik Hendrikbuurt",
    "Funenpark",
    "Gelderlandpleinbuurt",
    "Gouden Bocht",
    "Grachtengordel",
    "Helmersbuurt",
    "Hoofddorppleinbuurt",
    "Hoofdweg e.o.",
    "Houthaven",
    "IJburg",
    "IJselbuurt",
    "Java-eiland",
    "Jordaan",
    "Kadijken",
    "Karlskrona-eiland",
    "Kattenburg",
    "Kinkerbuurt",
    "KNSM-eiland",
    "Landlust",
    "Libau-eiland",
    "Marineterrein",
    "Memeleiland",
    "Molenwijkpark",
    "Museumkwartier",
    "Narva-eiland",
    "Nieuw-West",
    "Nieuwe Pijp",
    "Nieuwmarkt/Lastage",
    "Nieuwmarktbuurt",
    "Noord",
    "Oost",
    "Oostelijk Havengebied",
    "Oostelijke Eilanden",
    "Oostenburg",
    "Oosterdokseiland",
    "Oud-Zuid",
    "Oude Pijp",
    "Overhoeks",
    "Overtoomse Sluis",
    "Plantage",
    "Polder Meerzicht",
    "Prinses Irenebuurt e.o.",
    "Rapenburg",
    "Revaleiland",
    "Rijnbuurt",
    "Rivierenbuurt",
    "Scheldebuurt",
    "Schinkelbuurt",
    "Slotervaart",
    "Sluisbuurt",
    "Spaarndammerbuurt",
    "Sporenburg",
    "Sportheldenbuurt",
    "Staatsliedenbuurt",
    "Stadionbuurt",
    "Stettineiland",
    "Tuindorp Nieuwendam",
    "Uilenburg",
    "Valkenburg",
    "Van Galenbuurt",
    "Van Lennepbuurt",
    "Vivaldi",
    "Vondelparkbuurt",
    "VU-kwartier",
    "Weesp",
    "Weesperbuurt",
    "West",
    "Westindische Buurt",
    "Westpoort",
    "Wiborgeiland",
    "Willemspark",
    "Wittenburg",
    "Zuid",
    "Zuidas",
    "Zuidoost"
  ]);

  // src/canalRecall/stampAlbum.ts
  var FREE_RIDE_COLLECTION_KEY = "canalRecall.freeRideCollection.v1";
  var DAY = /^\d{4}-\d{2}-\d{2}/;
  function earlier(a, b) {
    return !a || b < a ? b : a;
  }
  function readStampSources(store) {
    const stamped = /* @__PURE__ */ new Set();
    const dates = {};
    const parse = (key) => {
      try {
        const raw = store?.getItem(key);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    };
    const passport = parse(PASSPORT_STORAGE_KEY);
    if (passport && Array.isArray(passport.stamped)) {
      for (const name of passport.stamped) if (typeof name === "string" && name) stamped.add(name);
    }
    if (passport && passport.dates && typeof passport.dates === "object") {
      for (const [name, at] of Object.entries(passport.dates)) {
        if (typeof at === "string" && DAY.test(at)) dates[name] = earlier(dates[name], at.slice(0, 10));
      }
    }
    const collection = parse(FREE_RIDE_COLLECTION_KEY);
    if (collection && Array.isArray(collection.stamps)) {
      for (const stamp of collection.stamps) {
        if (!stamp || typeof stamp.hood !== "string" || !stamp.hood) continue;
        stamped.add(stamp.hood);
        if (typeof stamp.at === "string" && DAY.test(stamp.at)) dates[stamp.hood] = earlier(dates[stamp.hood], stamp.at.slice(0, 10));
      }
    }
    return { stamped: [...stamped].sort(), dates };
  }
  function buildStampAlbum(buurtNames, sources) {
    const names = new Set(buurtNames);
    const earnedSet = new Set(sources.stamped.filter((name) => names.has(name)));
    const stamps = [...names].map((name) => ({
      name,
      earned: earnedSet.has(name),
      date: earnedSet.has(name) ? sources.dates[name] || null : null
    }));
    stamps.sort((a, b) => {
      if (a.earned !== b.earned) return a.earned ? -1 : 1;
      if (a.earned && a.date !== b.date) {
        if (!a.date) return 1;
        if (!b.date) return -1;
        return a.date < b.date ? 1 : -1;
      }
      return a.name.localeCompare(b.name);
    });
    const earned = stamps.filter((stamp) => stamp.earned).length;
    return { stamps, earned, total: stamps.length };
  }
  function stampList(store, catalogue = AMSTERDAM_STAMP_BUURTS) {
    return buildStampAlbum(catalogue, readStampSources(store));
  }
  function stampCount(store, catalogue = AMSTERDAM_STAMP_BUURTS) {
    const { earned, total } = stampList(store, catalogue);
    return { earned, total };
  }

  // src/canalRecall/game/finishStory.ts
  function finishStory(input2) {
    const { gain, destinationName, cityName, newPassportStamps, placeStreak } = input2;
    const dest = destinationName || t("finish.destination");
    const bits = [];
    const count = (one, other, value) => bits.push(t(value === 1 ? one : other, { count: value }));
    if (gain.newNames > 0) count("finish.newNames.one", "finish.newNames.other", gain.newNames);
    if (gain.newNeighborhoods > 0) count("finish.newNeighborhoods.one", "finish.newNeighborhoods.other", gain.newNeighborhoods);
    if (gain.newLandmarks > 0) count("finish.newLandmarks.one", "finish.newLandmarks.other", gain.newLandmarks);
    const headline = bits.length ? t("finish.arrivedWith", { destination: dest, bits: bits.join(", ") }) : t("finish.arrived", { destination: dest });
    const detail = bits.length ? t("finish.sticks", { city: cityName }) : t("finish.cleanRide");
    const passport = newPassportStamps.length ? t("finish.passport", { stamps: `${newPassportStamps.slice(0, 3).join(", ")}${newPassportStamps.length > 3 ? "\u2026" : ""}` }) : null;
    const streak = placeStreakLabel(placeStreak);
    const guestTease = !input2.signedIn && input2.recallAvailable ? t("account.guestNote") : null;
    return { headline, detail, passport, streak, guestTease };
  }

  // src/canalRecall/game/missionBrief.ts
  var BOAT = ["mission.boat.1", "mission.boat.2", "mission.boat.3"];
  var BIKE = ["mission.bike.1", "mission.bike.2", "mission.bike.3"];
  var TRANSIT = ["mission.transit.1", "mission.transit.2", "mission.transit.3"];
  var HERE = ["mission.here.1", "mission.here.2", "mission.here.3"];
  function pick(items, salt) {
    let h = 0;
    for (let i = 0; i < salt.length; i++) h = h * 31 + salt.charCodeAt(i) >>> 0;
    return items[h % items.length];
  }
  function missionBrief(input2) {
    const brief = composeBrief(input2);
    const due = input2.reviewDueNearRoute ?? 0;
    if (due > 0) return {
      ...brief,
      tease: due === 1 ? t("mission.reviewOne") : t("mission.reviewMany", { count: due })
    };
    return brief;
  }
  function composeBrief(input2) {
    const rawDestination = (input2.destinationName || "").trim();
    const dest = rawDestination || t("mission.destination");
    const salt = `${input2.cityName}|${dest}|${input2.travelMode}|${input2.routePattern}`;
    if (input2.routePattern === "home") {
      const km = input2.homeLearningRadiusKm || 0;
      const key = pick([0, 1], salt) === 0 ? km > 0 ? "mission.home.1" : "mission.home.2" : "mission.home.3";
      return {
        line: t(key, { km: km.toFixed(1) }),
        tease: input2.hasColdOpenReview ? t("mission.reviewFirstMinute") : void 0
      };
    }
    if (input2.routePattern === "here") {
      const key = rawDestination ? pick(HERE, salt) : "mission.here.2";
      const line3 = t(key, { destination: dest });
      return {
        line: line3,
        tease: input2.hasColdOpenReview ? t("mission.warmUp") : t("mission.arrive", { city: input2.cityName })
      };
    }
    const pool = input2.travelMode === "boat" ? BOAT : input2.travelMode === "transit" ? TRANSIT : BIKE;
    const line2 = t(pick(pool, salt), { destination: dest });
    return {
      line: line2,
      tease: input2.hasColdOpenReview ? t("mission.warmUp") : t("mission.arrive", { city: input2.cityName })
    };
  }

  // src/canalRecall/game/introFlight.ts
  var INTRO_HOLD_S = 1.6;
  var INTRO_FLIGHT_S = 1.9;
  var INTRO_MAX_ZOOM_FRACTION = 0.2;
  var INTRO_CONTEXT = 0.7;
  var INTRO_MIN_ZOOM = 0.012;
  function introOverview(start, finish, box2, playZoom, screenScale = 1) {
    const pad = 56;
    const usableW = Math.max(80, box2.width - pad * 2);
    const usableH = Math.max(80, box2.height - box2.top - box2.bottom - pad * 2);
    const spanX = Math.max(1, Math.abs(finish.x - start.x));
    const spanY = Math.max(1, Math.abs(finish.y - start.y));
    const fit = Math.min(usableW / spanX, usableH / spanY) * INTRO_CONTEXT / screenScale;
    const zoom = Math.min(fit, Math.max(INTRO_MIN_ZOOM, Math.min(fit, playZoom * INTRO_MAX_ZOOM_FRACTION)));
    const bandShift = (box2.top - box2.bottom) / 2 / (zoom * screenScale);
    return {
      x: (start.x + finish.x) / 2,
      y: (start.y + finish.y) / 2 - bandShift,
      zoom
    };
  }
  function introPlan(from, reducedMotion = false) {
    return { from, hold: reducedMotion ? INTRO_HOLD_S + 0.6 : INTRO_HOLD_S, flight: reducedMotion ? 0 : INTRO_FLIGHT_S };
  }
  function easeInOutCubic(t2) {
    return t2 < 0.5 ? 4 * t2 * t2 * t2 : 1 - (-2 * t2 + 2) ** 3 / 2;
  }
  function introFrame(plan, to, elapsed) {
    if (elapsed < plan.hold) return { ...plan.from, overview: 1, done: false };
    if (plan.flight <= 0 || elapsed >= plan.hold + plan.flight) return { ...to, overview: 0, done: true };
    const t2 = easeInOutCubic((elapsed - plan.hold) / plan.flight);
    const logFrom = Math.log(plan.from.zoom);
    const logTo = Math.log(to.zoom);
    const zoom = Math.exp(logFrom + (logTo - logFrom) * t2);
    const scale = logTo === logFrom ? t2 : (Math.log(zoom) - logFrom) / (logTo - logFrom);
    return {
      x: plan.from.x + (to.x - plan.from.x) * scale,
      y: plan.from.y + (to.y - plan.from.y) * scale,
      zoom,
      overview: 1 - t2,
      done: false
    };
  }
  function playerZoom(cameraZoom, intro, prepared) {
    const flight = intro ?? prepared;
    return flight && Number.isFinite(flight.playZoom) && flight.playZoom > 0 ? flight.playZoom : cameraZoom;
  }

  // src/canalRecall/answerPath.ts
  function normaliseAnswer(value) {
    return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  // src/canalRecall/game/recallRules.ts
  var MAX_HEADING_OFF_ROAD = Math.PI / 4;
  var ROUTE_QUIZ_TURN_RADIANS = Math.PI / 6;
  function hudWithholdsRouteName(input2) {
    if (input2.promptName) return true;
    if (input2.teaches) return false;
    if (input2.candidateName && input2.candidateName !== input2.currentName) return true;
    if (!input2.roadName || input2.roadName === input2.currentName) return false;
    return !input2.revealed && !input2.learned;
  }
  function routePlaqueName(input2) {
    const answerHidden = hudWithholdsRouteName(input2);
    return { routeName: answerHidden ? "" : input2.shownName || input2.roadName, answerHidden };
  }

  // src/canalRecall/game/landmarkData.ts
  function pointInPolygon(x, y, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[i], b = ring[j];
      if (a.y > y !== b.y > y && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside;
    }
    return inside;
  }
  function neighborhoodAt(neighborhoods, x, y) {
    return neighborhoods.find((hood) => hood.rings.some((ring) => pointInPolygon(x, y, ring))) || null;
  }
  function isWorthACard(landmark) {
    return !!(landmark.detail || landmark.longDetail || landmark.imageUrl || landmark.wikipediaUrl);
  }

  // src/canalRecall/game/loadFacts.ts
  var LOAD_FACTS = [
    {
      id: "bikes",
      en: "At least 10,000 bikes are pulled out of Amsterdam\u2019s canals every year.",
      nl: "Elk jaar worden er minstens 10.000 fietsen uit de Amsterdamse grachten gehaald.",
      sources: ["https://guinnessworldrecords.com/world-records/637317-most-bicycles-recovered-from-waterways-city", "https://www.nhnieuws.nl/nieuws/321686/fietsvissers-halen-amsterdamse-grachten-leeg-10-tot-15-duizend-fietsen-per-jaar-komen-eruit/"]
    },
    {
      id: "airport",
      en: "Amsterdam\u2019s airport lies on the bottom of a drained lake, about four metres below sea level.",
      nl: "Schiphol ligt op de bodem van een drooggelegd meer, ongeveer vier meter onder zeeniveau.",
      sources: ["https://www.schiphol.nl/en/blog/10-fascinating-historical-facts-about-schiphol"]
    },
    {
      id: "amsterdamTime",
      en: "From 1909 to 1940 the whole country ran on Amsterdam time, about 20 minutes ahead of Greenwich.",
      nl: "Van 1909 tot 1940 gold in heel Nederland de Amsterdamse tijd, zo\u2019n 20 minuten voor op Greenwich.",
      sources: ["https://en.wikipedia.org/wiki/UTC%2B00:20"]
    },
    {
      id: "seaLevel",
      en: "How high is a mountain in Europe? The official zero, where the measuring starts, was set in Amsterdam.",
      nl: "Hoe hoog is een berg in Europa? Het offici\xEBle nulpunt waar het meten begint, komt uit Amsterdam.",
      sources: ["https://www.rijkswaterstaat.nl/zakelijk/open-data/normaal-amsterdams-peil/geschiedenis-nap", "https://www.normaalamsterdamspeil.nl/en/?p=2128"]
    },
    {
      id: "internet",
      en: "Europe\u2019s first connection to the public internet was made in Amsterdam, on 17 November 1988.",
      nl: "De eerste Europese verbinding met het openbare internet werd in Amsterdam gelegd, op 17 november 1988.",
      sources: ["https://www.cwi.nl/en/news/the-netherlands-first-in-europe-to-connect-to-the-public-internet-35-years-ago/"]
    },
    {
      id: "python",
      en: "Python, the programming language, was born in Amsterdam in December 1989. It is named after Monty Python.",
      nl: "De programmeertaal Python ontstond in december 1989 in Amsterdam. De naam komt van Monty Python.",
      sources: ["https://cwi.nl/en/news/25-years-of-python-at-cwi"]
    },
    {
      id: "weddings",
      en: "The world\u2019s first legal same-sex weddings were in Amsterdam, on 1 April 2001. The mayor married four couples.",
      nl: "De eerste wettige homohuwelijken ter wereld waren op 1 april 2001 in Amsterdam. De burgemeester trouwde vier paren.",
      sources: ["https://www.wsls.com/news/world/2026/04/01/amsterdam-celebrates-25-years-since-the-worlds-first-same-sex-weddings/"]
    },
    {
      id: "streetLamps",
      en: "By 1670 Amsterdam had 1,800 street lamps. The plan for them came from a painter, Jan van der Heyden.",
      nl: "In 1670 had Amsterdam al 1.800 straatlantaarns. Het plan kwam van een schilder, Jan van der Heyden.",
      sources: ["https://daily.jstor.org/jan-van-der-heyden-and-the-dawn-of-efficient-street-lights/", "https://worksinprogress.co/issue/how-amsterdam-invented-the-fire-department/"]
    },
    {
      id: "fireHose",
      en: "Around 1672 an Amsterdam painter and his brother gave firefighters a hose that bends. It was made of leather.",
      nl: "Rond 1672 gaven een Amsterdamse schilder en zijn broer de brandweer een buigzame slang, gemaakt van leer.",
      sources: ["https://worksinprogress.co/issue/how-amsterdam-invented-the-fire-department/"]
    },
    {
      id: "parkingSign",
      en: "The international parking sign was first shown in Amsterdam, for the 1928 Olympic Games.",
      nl: "Het internationale parkeerbord was voor het eerst te zien in Amsterdam, bij de Olympische Spelen van 1928.",
      sources: ["https://www.olympics.com/ioc/news/amsterdam-1928-dutch-sport-finds-its-feet-as-the-olympic-games-hit-significant-milestones"]
    },
    {
      id: "diamond",
      en: "In 1908 the largest diamond ever found came to Amsterdam in a coat pocket. A navy ship carried an empty box.",
      nl: "In 1908 kwam de grootste diamant ooit in een jaszak naar Amsterdam. Een marineschip vervoerde een lege doos.",
      sources: ["https://royalasscher.com/blogs/blog/the-cullinan", "https://en.wikipedia.org/wiki/Cullinan_Diamond"]
    },
    {
      id: "mokum",
      en: "Amsterdammers call their city Mokum. It is a Yiddish word that simply means \u201Cplace\u201D.",
      nl: "Amsterdammers noemen hun stad Mokum. Dat is een Jiddisch woord en het betekent gewoon \u2018plaats\u2019.",
      sources: ["https://www.timesofisrael.com/why-amsterdams-beloved-nickname-is-a-centuries-old-yiddish-word-mokum/"]
    },
    {
      id: "fish",
      en: "About 65 species of fish live in the water of Amsterdam.",
      nl: "In het water van Amsterdam leven zo\u2019n 65 soorten vissen.",
      sources: ["https://grachten.museum/en/?p=1270"]
    },
    {
      id: "trees",
      en: "The city of Amsterdam has about 270,000 trees: one for every three people.",
      nl: "Amsterdam heeft zo\u2019n 270.000 bomen: \xE9\xE9n op elke drie inwoners.",
      sources: ["https://grachten.museum/en/?p=1270"]
    },
    {
      id: "springSnow",
      en: "Every spring it \u201Csnows\u201D in Amsterdam: about 75,000 elm trees drop their seeds over the city.",
      nl: "Elk voorjaar \u2018sneeuwt\u2019 het in Amsterdam: zo\u2019n 75.000 iepen laten dan hun zaadjes vallen.",
      sources: ["https://www.iamexpat.nl/lifestyle/expat-events-festivals/springsnow-amsterdam", "https://thewaterchannel.tv/thewaterblog/signature-trees-in-cities-the-amsterdam-elm/"]
    },
    {
      id: "oldestPaper",
      en: "The oldest document that names Amsterdam, from 1275, is about money: its people no longer had to pay toll.",
      nl: "Het oudste document met de naam Amsterdam, uit 1275, gaat over geld: de bewoners hoefden geen tol meer te betalen.",
      sources: ["https://euronext.com/en/about/media/bell-ceremony-archive/stadsarchief-amsterdam-amsterdam-744-years"]
    },
    {
      id: "housemaid",
      en: "When the Dutch East India Company first sold shares, in 1602, one of the buyers was a housemaid.",
      nl: "Toen de VOC in 1602 voor het eerst aandelen verkocht, was een van de kopers een dienstmeid.",
      sources: ["https://www.euronews.com/business/2025/04/13/how-a-dutch-trading-company-started-the-worlds-first-stock-exchange"]
    },
    {
      id: "capital",
      en: "Amsterdam is the capital of the Netherlands, but the government has sat in The Hague since 1588.",
      nl: "Amsterdam is de hoofdstad van Nederland, maar de regering zit al sinds 1588 in Den Haag.",
      sources: ["https://en.wikipedia.org/wiki/Capital_of_the_Netherlands"]
    },
    {
      id: "seaBattle",
      en: "For the visit of Tsar Peter of Russia in 1697, Amsterdam staged a mock sea battle with 41 ships.",
      nl: "Voor het bezoek van tsaar Peter van Rusland in 1697 speelde Amsterdam een zeeslag na, met 41 schepen.",
      sources: ["https://www.rmg.co.uk/collections/objects/rmgc-object-12196"]
    },
    {
      id: "repairCafe",
      en: "The world\u2019s first Repair Caf\xE9, where neighbours help fix your broken things, was in Amsterdam in 2009.",
      nl: "Het eerste Repair Caf\xE9 ter wereld, waar buurtgenoten kapotte spullen helpen maken, was in 2009 in Amsterdam.",
      sources: ["https://www.repaircafe.org/en/about/"]
    },
    {
      id: "motorway",
      en: "A plan of 1967 would have turned a canal into a six-lane motorway and torn down a whole district, De Pijp.",
      nl: "Een plan uit 1967 wilde van een gracht een zesbaansweg maken en een hele wijk slopen, De Pijp.",
      sources: ["https://en.wikipedia.org/wiki/Jokinen_Plan"]
    },
    {
      id: "policeChief",
      en: "In the 1950s Amsterdam\u2019s chief of police wanted to fill in canals to make room for cars.",
      nl: "In de jaren vijftig wilde de Amsterdamse hoofdcommissaris van politie grachten dempen voor het autoverkeer.",
      sources: ["https://www.amsterdam.info/nl/grachten/geschiedenis/"]
    },
    {
      id: "tapWater",
      en: "Much of Amsterdam\u2019s tap water comes from the river Rhine. Sand dunes by the sea help to clean it.",
      nl: "Veel kraanwater in Amsterdam komt uit de Rijn. Het zand van de duinen helpt het schoon te maken.",
      sources: ["https://thewaterchannel.tv/thewaterblog/the-dune-water-machine/"]
    },
    {
      id: "bridgePuller",
      en: "Amsterdam had \u201Cbridge pullers\u201D, who helped pull carts over steep bridges. The last one died in 1940, aged 82.",
      nl: "Amsterdam had \u2018brugtrekkers\u2019: zij hielpen karren over steile bruggen. De laatste stierf in 1940, 82 jaar oud.",
      sources: ["https://grachten.museum/en/bridges/"]
    },
    {
      id: "otter",
      en: "In 2021 an otter was filmed in Amsterdam, the first one seen in the city in more than 50 years.",
      nl: "In 2021 werd er in Amsterdam een otter gefilmd, de eerste in de stad in meer dan 50 jaar.",
      sources: ["https://www.dutchnews.nl/news/2021/12/otter-caught-on-film-near-ijburg-first-amsterdam-sighting-in-over-50-years/"]
    },
    {
      id: "englishNews",
      en: "News sheets in English were already printed in Amsterdam in 1620, before any that survive from London.",
      nl: "In 1620 werden in Amsterdam al Engelstalige nieuwsbladen gedrukt, eerder dan de oudste die uit Londen bewaard zijn.",
      sources: ["https://www.bl.uk/stories/blogs/posts/400-years-of-british-newspapers"]
    },
    {
      id: "yiddishNews",
      en: "The world\u2019s first newspaper in Yiddish was printed in Amsterdam, in 1686.",
      nl: "De eerste krant ter wereld in het Jiddisch werd in Amsterdam gedrukt, in 1686.",
      sources: ["https://www.the-low-countries.com/article/the-worlds-first-yiddish-newspaper-was-printed-in-amsterdam/"]
    },
    {
      id: "armenianBible",
      en: "The first printed Bible in Armenian was not made in Armenia but in Amsterdam, in 1666.",
      nl: "De eerste gedrukte Bijbel in het Armeens werd niet in Armeni\xEB gemaakt, maar in Amsterdam, in 1666.",
      sources: ["https://www.joh.cam.ac.uk/node/2316"]
    },
    {
      id: "naked",
      en: "In 1535 twelve believers threw their clothes in the fire and ran naked through Amsterdam.",
      nl: "In 1535 gooiden twaalf gelovigen hun kleren in het vuur en renden naakt door Amsterdam.",
      sources: ["https://anabaptisthistorians.org/2020/06/04/public-nudity-and-prophecy-in-early-anabaptism-the-cases-of-lienhard-jost-and-the-naaktlopers/"]
    },
    {
      id: "iceBreaker",
      en: "Amsterdam\u2019s brewers once got their fresh water by boat. In winter, horses pulled an icebreaker to clear the way.",
      nl: "Bierbrouwers in Amsterdam kregen hun water vroeger per boot. \u2019s Winters trokken paarden een ijsbreker voor hen.",
      sources: ["https://www.environmentandsociety.org/arcadia/winter-water-and-mobility-early-modern-amsterdam"]
    },
    {
      id: "elephant",
      en: "In 1637 Rembrandt drew a live elephant at a fair in Amsterdam. She could hold a sword and fire a gun.",
      nl: "In 1637 tekende Rembrandt een levende olifant op de kermis in Amsterdam. Ze kon een zwaard vasthouden en schieten.",
      sources: ["https://www.rembrandthuis.nl/en/?p=1073", "https://www.smithsonianmag.com/smart-news/tragic-life-hansken-rembrandts-elephant-180978186/"]
    },
    {
      id: "newYork",
      en: "Until 1664 New York had another name: New Amsterdam.",
      nl: "Tot 1664 had New York een andere naam: Nieuw-Amsterdam.",
      sources: ["https://www.history.com/this-day-in-history/new-amsterdam-becomes-new-york"]
    },
    {
      id: "newcomers",
      en: "In the early 1600s about 40 percent of the people in Amsterdam had been born in another country.",
      nl: "Begin zeventiende eeuw was ongeveer 40 procent van de Amsterdammers in een ander land geboren.",
      sources: ["https://pure.uva.nl/ws/files/34980396/migration.pdf"]
    },
    {
      id: "growth",
      en: "Amsterdam had about 30,000 people in 1570. A hundred years later there were about 200,000.",
      nl: "In 1570 had Amsterdam zo\u2019n 30.000 inwoners. Honderd jaar later waren het er ongeveer 200.000.",
      sources: ["https://pure.uva.nl/ws/files/34980396/migration.pdf"]
    },
    {
      id: "poems",
      en: "In 2002 Amsterdam poets began writing a poem for people whose funeral nobody comes to, and reading it there.",
      nl: "In 2002 begonnen Amsterdamse dichters een gedicht te schrijven en voor te lezen bij uitvaarten waar niemand komt.",
      sources: ["https://www.the-low-countries.com/article/poems-for-lonely-funerals"]
    },
    {
      id: "bikesAtHome",
      en: "In 2015 the people of Amsterdam owned 847,000 bikes: about one for everyone, babies included.",
      nl: "In 2015 hadden Amsterdammers samen 847.000 fietsen: ongeveer \xE9\xE9n per inwoner, baby\u2019s meegerekend.",
      sources: ["https://en.wikipedia.org/wiki/Cycling_in_Amsterdam"]
    }
  ];
  var LOAD_FACT_STORAGE_KEY = "canal-recall-load-fact";
  function nextLoadFact(store, random = Math.random()) {
    let seen = [];
    try {
      seen = JSON.parse(store?.getItem(LOAD_FACT_STORAGE_KEY) ?? "[]");
    } catch {
    }
    let had = Array.isArray(seen) ? seen : [];
    let left = LOAD_FACTS.filter((f) => !had.includes(f.id));
    if (!left.length) {
      had = had.slice(-1);
      left = LOAD_FACTS.filter((f) => !had.includes(f.id));
    }
    const fact = left[Math.min(left.length - 1, Math.floor(Math.max(0, random) * left.length))];
    try {
      store?.setItem(LOAD_FACT_STORAGE_KEY, JSON.stringify([...had, fact.id]));
    } catch {
    }
    return fact;
  }

  // src/canalRecall/look/palette.ts
  var PHOTO_WALL_CELL_MEAN = 225;
  var LOOK_VARIANTS = {
    photo: { wallPull: 0.7, glassLift: 0.5, liftBrick: true, litWallGain: 255 / PHOTO_WALL_CELL_MEAN }
  };
  var MEASURED_SLATE = ["#76808f", "#606b79", "#8c939c"];
  var ROOF_TONES = {
    photo: { tile: ["#b5543a", "#a8482f", "#c0603f", "#9c4a35"], slate: MEASURED_SLATE }
  };
  var ROOF_SLOT_TONES = {
    "gravel": { hex: "#9e9281", luma: [112, 156], cell: "flat" },
    "bitumen-dark": { hex: "#56585e", luma: [62, 96], cell: "flat" },
    "bitumen-light": { hex: "#a99b84", luma: [150, 182], cell: "flat" },
    "white-membrane": { hex: "#d9d9d3", luma: [196, 228], cell: "flat" },
    "pantile-red": { hex: "#b5543a", luma: [84, 124], cell: "tile" },
    "pantile-dark": { hex: "#6a5248", luma: [64, 98], cell: "tile" },
    "slate": { hex: "#76808f", luma: [62, 140], cell: "slate" },
    "zinc": { hex: "#9aa1a6", luma: [138, 176], cell: "slate" },
    "sedum": { hex: "#7a8350", luma: [96, 132], cell: "flat" },
    "solar": { hex: "#2e3a52", luma: [44, 70], cell: "flat" },
    "terrace": { hex: "#a38d74", luma: [124, 162], cell: "flat" },
    "glass": { hex: "#8fa3ad", luma: [130, 170], cell: "flat" }
  };
  var FLAT_ROOF_TONES = { gravel: ROOF_SLOT_TONES.gravel.hex, membrane: ROOF_SLOT_TONES["white-membrane"].hex, bitumen: ROOF_SLOT_TONES["bitumen-dark"].hex, pebble: ROOF_SLOT_TONES["bitumen-light"].hex };
  var FLAT_ROOF_GREYS = [FLAT_ROOF_TONES.gravel, FLAT_ROOF_TONES.membrane, FLAT_ROOF_TONES.bitumen, FLAT_ROOF_TONES.pebble];
  var CITY_ROOF = { tile: ROOF_TONES.photo.tile, slate: ROOF_TONES.photo.slate, flat: FLAT_ROOF_GREYS };
  var PERIOD_WALLS = {
    photo: {
      canal: ["#7a3b2c", "#7a3b2c", "#6b3428", "#8c4632", "#9a5846", "#b05a40", "#4a2e26", "#2e2a27", "#3e4a40", "#5d605a", "#e4ddcd"],
      c19: ["#b05a40", "#b05a40", "#bd6a45", "#a24d38", "#c58b5e", "#d3b184", "#e2d5ba", "#e2d5ba", "#d9c5a4", "#9a5846"],
      school: ["#8c4a38", "#7a4535", "#9a5240", "#6e3d33", "#a85a3c", "#5e3a32", "#b0603f"],
      modern: ["#c9b79a", "#b9ad9a", "#a8a49c", "#d3c6ad", "#8f8a82", "#bfb3a0", "#9c7a62", "#b05a40"]
    }
  };
  var PERIOD_PRIORS = {
    canal: { label: "canal-house centre (before 1860)", wall: PERIOD_WALLS.photo.canal[0], roof: ROOF_TONES.photo.tile[0] },
    c19: { label: "19th-century ring (1860-1914)", wall: PERIOD_WALLS.photo.c19[0], roof: ROOF_TONES.photo.tile[1] },
    school: { label: "Amsterdamse School (1915-1944)", wall: PERIOD_WALLS.photo.school[0], roof: ROOF_TONES.photo.slate[0] },
    modern: { label: "post-war and contemporary (1945+)", wall: PERIOD_WALLS.photo.modern[0], roof: FLAT_ROOF_GREYS[0] }
  };
  var BRICK_CELL_MEAN = PHOTO_WALL_CELL_MEAN / 255;
  var GLASS_TINT_CELL_W = 32;
  var GLASS_TINT_CELL_H = 64;
  var PANE_LUMA = [157.19, 92.83, 69.17];
  var STREAK_LUMA = 240.95;
  var STREAK_ALPHA = 0.16;
  var PANE_SCALE = 255 / (PANE_LUMA[0] + (STREAK_LUMA - PANE_LUMA[0]) * STREAK_ALPHA);
  function glassTintCellValue(x, y) {
    const t2 = y / (GLASS_TINT_CELL_H - 1);
    const base = t2 < 0.5 ? PANE_LUMA[0] + (PANE_LUMA[1] - PANE_LUMA[0]) * (t2 / 0.5) : PANE_LUMA[1] + (PANE_LUMA[2] - PANE_LUMA[1]) * ((t2 - 0.5) / 0.5);
    const left = 5 - 15 * y / 35, right = 17 - 15 * y / 35, streak = y < 35 && x + 0.5 >= left && x + 0.5 < right;
    return Math.min(255, Math.round((streak ? base + (STREAK_LUMA - base) * STREAK_ALPHA : base) * PANE_SCALE));
  }
  var GLASS_TINT_CELL_MEAN = (() => {
    let sum = 0;
    for (let y = 0; y < GLASS_TINT_CELL_H; y++) for (let x = 0; x < GLASS_TINT_CELL_W; x++) sum += glassTintCellValue(x, y);
    return sum / (GLASS_TINT_CELL_W * GLASS_TINT_CELL_H);
  })();
  var STONE_CELL_MEAN = 228 / 255;
  var STREET_GROUND = {
    // Was [72, 74, 78]: under the rig it drew at luma 67 in sun and 59 in shade, "near-black" (user live play
    // 2026-10-14). Lifted to a sunlit-grey 88 (just under the klinker carriageway's 91, still cooler than it); with
    // ownGround/groundLight.ts it draws 88 in sun and 78 in cast shadow, above LOOK's road floor of 65–75.
    asphalt: { base: [86, 88, 93] },
    cycle: { base: [150, 66, 58] },
    // Was [128, 82, 66]: as saturated as the cycle red, so a brick quay read as one wide cycle path from the boat
    // (user 2026-10-14, Houtmankade). Brick-brown, less saturated; herringbone in mixed tones (ownGround/streetTextures.ts).
    klinker: { base: [122, 90, 80], joint: "#4b3d38" },
    pavement: { base: [174, 162, 152], joint: "#7f756b" },
    kerb: "#b3b1aa",
    paint: "#f2f0ea",
    rail: "#6c6e72",
    bollard: "#5a2a26"
  };
  var HIGHLIGHT_CORAL = "#ff8033";
  var GROUND_TONES = {
    land: { base: [168, 158, 142], joint: "#857b6d" },
    paving: { base: [184, 174, 158], joint: "#8f8577" },
    square: { base: [190, 179, 161], joint: "#958a7c" },
    // Klinker warm grey-rose, asphalt darker and cooler than it ("so much grey": they shared one band).
    klinker: { base: [158, 124, 114], joint: "#7a6660" },
    asphalt: [68, 72, 80],
    cycle: [156, 76, 66],
    gravel: [180, 166, 136],
    park: [96, 140, 70],
    wood: [70, 112, 58],
    parking: [102, 102, 105],
    kerb: "#aaa498",
    water: "#46707c",
    // Parks (parks-v1, ownGround/parks.ts, 2026-10-13): mown lawn fresher than the park fill under it, planting beds
    // as soil with green dabs, shrub planting darker and clumped, bark mulch, play sand, shell/half-paved paths lighter
    // than street gravel, park asphalt lighter than the road's, ponds the canal tone (a greener one read as a shadow).
    lawn: [110, 154, 74],
    bed: { soil: [98, 80, 60], leaf: [84, 122, 58] },
    shrub: { base: [56, 92, 46], leaf: [76, 116, 56] },
    bark: [118, 84, 58],
    sand: [212, 194, 150],
    parkGravel: [198, 184, 152],
    parkPath: [110, 110, 112],
    pond: "#46707c",
    // Bare unpaved ground (open-ground-v1, lane open-ground-look 2026-11-10): BGT onverhard / half verhard earth. The PDOK
    // 8 cm orthophoto's dehazed sunlit medians (scripts/own-ground/measure-open-ground-tones.ts) are 136,124,115 (luma 126)
    // at the lane's spots and 192,185,170 (luma 185, the early-spring flight's dry raised lots in -11_5 / 10_-6) where most
    // of it lies: as light as the paving-grey land. Drawn at the warm hue between them and luma ~147, with grit dabs at the
    // land's tone, so it reads as earth, not as rideable paving, beside the courtyard-green meadow (luma 124).
    bare: { base: [160, 144, 122], grit: [186, 174, 156] }
  };

  // src/canalRecall/hudTheme.ts
  var enamelTheme = {
    // The deep blue of the city's street signs, read off two photographs (2026-12-24): #1b2673 to #1e2b77 where nothing
    // is reflected. The cobalt used before (#0b3a8c to #1450b8) was the sky in the enamel.
    enamel: "#1d2877",
    enamelBright: "#2a378f",
    enamelDeep: "#151d59",
    night: "#071430",
    ink: "#ffffff",
    inkMuted: "rgba(255,255,255,0.72)",
    inkDim: "rgba(255,255,255,0.86)",
    line: "rgba(255,255,255,0.28)",
    /** Rivet / gold accent (plaque corners, selected hairline). */
    rivet: "#c4a35a",
    rivetDeep: "#8a7040",
    /** Copper stamp (Start / Confirm). */
    copper: "#b87333",
    copperHi: "#d9a05b",
    copperDeep: "#8a5524",
    copperMid: "#c9844a",
    fontPlaque: '"Barlow Condensed", "Arial Narrow", "Helvetica Neue Condensed", sans-serif',
    /**
     * Street signs only. Theirs is an open humanist face much like Gill Sans; Cabin is the free one closest to it, set
     * narrower (`condensed`) and a little apart, in capitals, at a regular weight.
     */
    fontSign: '"Cabin", "Gill Sans", "Gill Sans Nova", "Barlow Condensed", sans-serif'
  };
  var daylightTheme = {
    paper: "#f4efe5",
    paperRaised: "#fbf8f2",
    paperSunk: "#ebe4d6",
    ink: "#1f1c17",
    /** 6.3:1 on paper — secondary copy. */
    inkMuted: "#5f584d",
    line: "rgba(31,28,23,0.14)",
    lineStrong: "rgba(31,28,23,0.26)",
    fill: "rgba(31,28,23,0.045)",
    fillHover: "rgba(31,28,23,0.085)",
    accent: "#b4682c",
    /** Copper dark enough for text on paper (≈6:1). */
    accentInk: "#8a4a18",
    accentSoft: "rgba(180,104,44,0.13)",
    scrim: "rgba(28,24,18,0.38)",
    danger: "#a8321f"
  };
  var paperTheme = {
    paper: enamelTheme.enamel,
    paperRaised: enamelTheme.enamelBright,
    paperMuted: enamelTheme.enamelDeep,
    ink: enamelTheme.ink,
    inkMuted: enamelTheme.inkMuted,
    line: enamelTheme.line,
    moss: enamelTheme.enamelBright,
    mossDark: enamelTheme.enamelDeep,
    mossSoft: "rgba(20,80,184,0.28)",
    terracotta: enamelTheme.copper,
    ochre: enamelTheme.rivet
  };
  var plateTheme = {
    /** The round direction signs, a lighter blue than the street-name plates, as on the street. */
    blue: "#0a4da2",
    /** Where you are going, on white. Softer than the signs' own red, which David found too stark (2026-12-27); as readable, 5.9:1. */
    red: "#b23a3a",
    yellow: "#ffe27a",
    black: "#111111",
    /** What the plates are lettered in, for a canvas font string. */
    font: enamelTheme.fontSign
  };
  var hudSurface = {
    /** Always-on readouts sitting directly on the map. */
    card: "rgba(255,255,255,0.94)",
    /** Cards you stop and read: the trivia card, the postcard. */
    cardSolid: "#ffffff",
    /** Hairline border. */
    border: "rgba(31,28,23,0.14)",
    borderStrong: "rgba(180,104,44,0.6)",
    /** Drop shadow under a card that floats over the map. */
    shadow: "rgba(31,28,23,0.22)",
    /** The thumbstick, which sits over the map and must not hide it. */
    control: "rgba(251,248,242,0.72)",
    controlPressed: daylightTheme.accent,
    controlInk: "rgba(31,28,23,0.62)",
    /** Thumbstick knob at rest. */
    controlKnob: "rgba(31,28,23,0.2)",
    /** Type on the paper plate. */
    ink: daylightTheme.ink,
    inkMuted: daylightTheme.inkMuted,
    accent: daylightTheme.accentInk,
    /** The destination's one accent in the world: the finish arrow and pin wear the landmark highlight's coral
     *  (look/highlight.ts, LOOK §Highlight), so "go there" on the HUD and the lit building on the map match. */
    arrow: HIGHLIGHT_CORAL,
    fontPlaque: enamelTheme.fontPlaque,
    /** A loaded face first: canvas ignores `ui-monospace`, so HUD numerals fell
     *  through to Courier/Menlo. index.html loads JetBrains Mono. */
    fontMono: '"JetBrains Mono", Menlo, Consolas, monospace',
    fontUi: 'system-ui, -apple-system, "Segoe UI", sans-serif'
  };

  // src/canalRecall/game/loadRowPaint.ts
  function seeded(seed) {
    let a = seed * 2654435761 >>> 0;
    return () => {
      a = a + 1831565813 >>> 0;
      let t2 = Math.imul(a ^ a >>> 15, 1 | a);
      t2 = t2 + Math.imul(t2 ^ t2 >>> 7, 61 | t2) ^ t2;
      return ((t2 ^ t2 >>> 14) >>> 0) / 4294967296;
    };
  }
  var paintQuality = (width, height, screen) => Math.max(0.75, Math.min(screen, 2, Math.sqrt(45e5 / Math.max(1, width * height))));
  function paint(x, y, width, height, quality, draw, grain) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.ceil(width * quality));
    canvas.height = Math.max(1, Math.ceil(height * quality));
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.save();
      ctx.scale(quality, quality);
      ctx.translate(-x, -y);
      draw(ctx);
      ctx.restore();
      if (grain) {
        const pattern = ctx.createPattern(grain, "repeat");
        if (pattern) {
          ctx.globalCompositeOperation = "source-atop";
          ctx.fillStyle = pattern;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
      }
    }
    return { canvas, x, y, width, height };
  }
  var lay = (ctx, p, x = 0, y = 0) => ctx.drawImage(p.canvas, p.x + x, p.y + y, p.width, p.height);
  var shade = (c, by) => `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v * by)))).join(",")})`;
  var shades = (c, spread) => Array.from({ length: 9 }, (_, i) => shade(c, 1 + spread * (i / 4 - 1)));
  var pick2 = (list2, r) => list2[Math.floor(r * list2.length) % list2.length];
  function gradient(ctx, x0, y0, x1, y1, ...stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const [at, colour] of stops) g.addColorStop(at, colour);
    return g;
  }
  function blob(ctx, x, y, r, rgb2, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb2},${alpha})`);
    g.addColorStop(0.55, `rgba(${rgb2},${alpha * 0.55})`);
    g.addColorStop(1, `rgba(${rgb2},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function evening(ctx, W, y, h) {
    ctx.fillStyle = gradient(ctx, 0, 0, W, 0, [0, "rgba(28,30,62,0.16)"], [0.5, "rgba(28,30,62,0)"], [1, "rgba(255,196,110,0.15)"]);
    ctx.fillRect(0, y, W, h);
  }
  function bricks(ctx, x, y, w, h, bw, bh, colour, mortar, rnd, spread = 0.2) {
    ctx.fillStyle = mortar;
    ctx.fillRect(x, y, w, h);
    const tones = shades(colour, spread), joint = Math.max(0.5, bh * 0.16);
    for (let row = 0, by = y; by < y + h; row++, by += bh) {
      for (let bx = x - (row % 2 ? bw / 2 : 0); bx < x + w; bx += bw) {
        ctx.fillStyle = pick2(tones, rnd());
        ctx.fillRect(bx, by, bw - joint, bh - joint);
      }
    }
  }
  function paintGrain() {
    const size = 192;
    return paint(0, 0, size, size, 1, (ctx) => {
      const image = ctx.createImageData(size, size), rnd = seeded(5);
      for (let i = 0; i < image.data.length; i += 4) {
        const v = rnd() + rnd() - 1;
        image.data[i] = image.data[i + 1] = image.data[i + 2] = v > 0 ? 255 : 20;
        image.data[i + 3] = Math.abs(v) * 40;
      }
      ctx.putImageData(image, 0, 0);
    });
  }
  function paintSky(W, ground, scale, grain) {
    return paint(0, 0, W, ground, Math.min(1, Math.sqrt(6e5 / (W * ground))), (ctx) => {
      const rnd = seeded(11);
      ctx.fillStyle = gradient(ctx, 0, 0, 0, ground, [0, "#5f9dc0"], [0.45, "#a3c8d2"], [0.78, "#ecdcb9"], [1, "#f3cf9a"]);
      ctx.fillRect(0, 0, W, ground);
      for (let i = 0; i < 130; i++) {
        const y = rnd() * ground, len = W * (0.1 + rnd() * 0.3);
        ctx.strokeStyle = rnd() > 0.5 ? "rgba(255,246,222,0.07)" : "rgba(52,104,138,0.06)";
        ctx.lineWidth = 5 + rnd() * 16;
        ctx.lineCap = "round";
        const x = rnd() * W;
        ctx.beginPath();
        ctx.moveTo(x - len / 2, y);
        ctx.quadraticCurveTo(x, y - 7 + rnd() * 14, x + len / 2, y + rnd() * 6 - 3);
        ctx.stroke();
      }
      blob(ctx, W * 0.86, ground * 0.66, Math.max(W, ground) * 0.5, "255,229,170", 0.6);
      for (const [height, colour] of [[120, "rgba(137,160,166,0.55)"], [78, "rgba(122,128,130,0.6)"]]) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(0, ground);
        for (let x = 0; x < W; ) {
          const w = (34 + rnd() * 42) * scale, h = height * scale * (0.7 + rnd() * 0.5);
          ctx.lineTo(x, ground - h);
          ctx.lineTo(x + w * 0.5, ground - h - w * 0.45);
          ctx.lineTo(x + w, ground - h);
          x += w;
        }
        ctx.lineTo(W, ground);
        ctx.fill();
      }
      const tx = W * 0.5, u = scale * 0.92;
      const stage = (w, from, to, top2 = w) => {
        ctx.fillStyle = "rgba(126,148,156,0.85)";
        ctx.beginPath();
        ctx.moveTo(tx - w * u / 2, ground - from * u);
        ctx.lineTo(tx - top2 * u / 2, ground - to * u);
        ctx.lineTo(tx + top2 * u / 2, ground - to * u);
        ctx.lineTo(tx + w * u / 2, ground - from * u);
        ctx.fill();
        ctx.fillStyle = "rgba(255,226,172,0.28)";
        ctx.fillRect(tx + top2 * u * 0.18, ground - to * u, top2 * u * 0.32, (to - from) * u);
      };
      stage(34, 0, 168);
      stage(40, 168, 173);
      stage(25, 173, 200);
      stage(30, 200, 204);
      stage(18, 204, 226);
      stage(23, 226, 229);
      stage(13, 229, 244);
      stage(17, 244, 247);
      stage(11, 247, 262, 3);
      stage(1.6, 262, 282);
      ctx.fillStyle = "rgba(84,106,118,0.8)";
      ctx.beginPath();
      ctx.arc(tx, ground - 152 * u, 9 * u, 0, 7);
      ctx.fill();
      for (const [w, y0, h] of [[8, 178, 18], [6, 208, 14], [4, 231, 10]]) ctx.fillRect(tx - w * u / 2, ground - (y0 + h) * u, w * u, h * u);
      ctx.fillStyle = gradient(ctx, 0, ground * 0.55, 0, ground, [0, "rgba(246,220,172,0)"], [1, "rgba(246,220,172,0.5)"]);
      ctx.fillRect(0, ground * 0.55, W, ground * 0.45);
      evening(ctx, W, 0, ground);
    }, grain);
  }
  function paintCloud() {
    return paint(0, 0, 300, 130, 1, (ctx) => {
      const rnd = seeded(23);
      for (let i = 0; i < 44; i++) {
        const t2 = rnd();
        blob(ctx, 45 + t2 * 210, 92 - Math.sin(t2 * Math.PI) * 14 * rnd(), 20 + rnd() * 20, "150,166,176", 0.22);
      }
      for (let i = 0; i < 80; i++) {
        const t2 = rnd(), lift = Math.sin(t2 * Math.PI) * (26 + 34 * rnd());
        blob(ctx, 45 + t2 * 210, 86 - lift, 12 + rnd() * 20, rnd() > 0.4 ? "255,250,236" : "255,234,204", 0.5);
      }
    });
  }
  var GABLES = ["step", "bell", "neck", "cornice", "spout"];
  var WALLS = [
    { brick: [150, 66, 46], mortar: "#a88a70" },
    { brick: [74, 62, 58], mortar: "#8b8176" },
    { brick: [196, 150, 96], mortar: "#d5bd96" },
    { brick: [118, 52, 44], mortar: "#967866" },
    { brick: [222, 211, 184], mortar: "#cfc2a2", painted: true },
    { brick: [92, 108, 88], mortar: "#84967c", painted: true },
    { brick: [176, 88, 52], mortar: "#b99a7a" }
  ];
  var DOORS = [[30, 74, 52], [34, 44, 98], [132, 44, 40]];
  var STONE = "#d9cdb2";
  var WOOD = "#f3ecd9";
  var GABLE = 0.62;
  var GABLE_TOP = 1.12;
  function gablePath(ctx, kind, w, h) {
    const at = (points) => points.forEach(([x, y]) => ctx.lineTo(x * w, -y * h));
    ctx.beginPath();
    ctx.moveTo(0, 1);
    if (kind === "step") at([[0, 0.28], [0.14, 0.28], [0.14, 0.52], [0.28, 0.52], [0.28, 0.78], [0.4, 0.78], [0.4, 1], [0.6, 1], [0.6, 0.78], [0.72, 0.78], [0.72, 0.52], [0.86, 0.52], [0.86, 0.28], [1, 0.28]]);
    else if (kind === "bell") {
      ctx.bezierCurveTo(w * 0.02, -h * 0.35, w * 0.27, -h * 0.3, w * 0.27, -h * 0.8);
      ctx.quadraticCurveTo(w * 0.5, -h * 1.15, w * 0.73, -h * 0.8);
      ctx.bezierCurveTo(w * 0.73, -h * 0.3, w * 0.98, -h * 0.35, w, 0);
    } else if (kind === "neck") {
      at([[0.03, 0.04]]);
      ctx.quadraticCurveTo(w * 0.24, -h * 0.1, w * 0.24, -h * 0.5);
      at([[0.24, 0.84], [0.2, 0.86], [0.5, 1.08], [0.8, 0.86], [0.76, 0.84], [0.76, 0.5]]);
      ctx.quadraticCurveTo(w * 0.76, -h * 0.1, w * 0.97, -h * 0.04);
    } else if (kind === "spout") at([[0.38, 0.86], [0.38, 1], [0.62, 1], [0.62, 0.86]]);
    ctx.lineTo(w, 1);
    ctx.closePath();
  }
  function paintHouse(index2, w, h, s, quality, grain) {
    const gh = w * GABLE, side = 5 * s, top2 = h + gh * GABLE_TOP + 5 * s;
    return paint(-side, -top2, w + side * 2, top2 + 1, quality, (ctx) => {
      const rnd = seeded(index2 + 31), wall = WALLS[index2 % WALLS.length], kind = GABLES[index2 % GABLES.length];
      const box2 = (x, y, bw, bh, colour) => {
        ctx.fillStyle = colour;
        ctx.fillRect(x, y, bw, bh);
      };
      ctx.translate(0, -h);
      const tiles = shades([126, 62, 44], 0.28);
      box2(w * 0.74, -gh * 0.62, w * 0.12, gh * 0.6, shade([112, 60, 46], 1));
      box2(w * 0.725, -gh * 0.68, w * 0.15, gh * 0.08, shade([84, 48, 40], 1));
      if (kind !== "cornice") {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(w * 0.02, 0);
        ctx.lineTo(w * 0.5, -gh * 0.9);
        ctx.lineTo(w * 0.98, 0);
        ctx.closePath();
        ctx.clip();
        for (let y = -gh; y < 0; y += 3.6 * s) for (let x = 0; x < w; x += 5 * s) box2(x, y, 4.6 * s, 3.2 * s, pick2(tiles, rnd()));
        ctx.restore();
      }
      ctx.save();
      if (kind === "cornice") {
        ctx.beginPath();
        ctx.rect(0, 0, w, h);
      } else {
        gablePath(ctx, kind, w, gh);
        ctx.rect(0, 0, w, h);
      }
      ctx.clip();
      bricks(ctx, 0, -gh * 1.1, w, h + gh * 1.1, 9.5 * s, 4 * s, wall.brick, wall.mortar, rnd, wall.painted ? 0.05 : 0.24);
      for (let i = 0; i < 12; i++) blob(ctx, rnd() * w, rnd() * (h + gh) - gh, (16 + rnd() * 34) * s, rnd() > 0.5 ? "255,226,178" : "38,22,18", 0.13);
      box2(0, -gh, w, h + gh, gradient(ctx, 0, 0, w, 0, [0, "rgba(24,18,30,0.3)"], [0.14, "rgba(24,18,30,0.05)"], [0.7, "rgba(255,214,150,0.07)"], [1, "rgba(255,214,150,0.18)"]));
      box2(0, h * 0.72, w, h * 0.28, gradient(ctx, 0, h * 0.72, 0, h, [0, "rgba(28,24,26,0)"], [1, "rgba(28,24,26,0.34)"]));
      ctx.restore();
      if (kind === "cornice") {
        box2(0, 0, w, 9 * s, gradient(ctx, 0, 0, 0, 9 * s, [0, "rgba(18,12,12,0.6)"], [1, "rgba(18,12,12,0)"]));
        box2(-3 * s, -gh * 0.2, w + 6 * s, gh * 0.2, gradient(ctx, 0, -gh * 0.2, 0, 0, [0, "#fbf4e2"], [0.35, "#e4d8bd"], [0.4, "#a99d86"], [0.5, "#efe5cd"], [1, "#c3b799"]));
        for (let x = 3 * s; x < w; x += 9 * s) box2(x, -gh * 0.06, 4 * s, gh * 0.06, "#877c69");
      } else {
        ctx.lineJoin = "round";
        for (const [width, colour, dx] of [[6.5, "rgba(30,20,18,0.55)", 1.2], [4.6, "#b9ab8d", 0], [2.6, "#ebe0c6", -0.5]]) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(-side, -top2, w + side * 2, top2);
          ctx.clip();
          ctx.translate(dx * s, dx * s);
          gablePath(ctx, kind, w, gh);
          ctx.strokeStyle = colour;
          ctx.lineWidth = width * s;
          ctx.stroke();
          ctx.restore();
        }
        const lx = w * 0.4, ly = -gh * 0.6, lw = w * 0.2, lh = gh * 0.38;
        box2(lx - 2 * s, ly - 2 * s, lw + 4 * s, lh + 4 * s, STONE);
        for (let k = 0; k < 4; k++) box2(lx + k * lw / 4, ly, lw / 4 - 0.6 * s, lh, pick2(shades([66, 74, 58], 0.3), rnd()));
        box2(w * 0.5 - 2 * s, -gh * 0.8, 4.4 * s, gh * 0.11, "#33241b");
        box2(w * 0.5 + 2.4 * s, -gh * 0.78, 2 * s, gh * 0.16, "rgba(20,12,10,0.4)");
        ctx.strokeStyle = "#33241b";
        ctx.lineWidth = s;
        ctx.beginPath();
        ctx.moveTo(w * 0.5, -gh * 0.7);
        ctx.lineTo(w * 0.5, -gh * 0.62);
        ctx.stroke();
      }
      const pane = (x, y, ww2, wh, lit) => {
        box2(x, y, ww2, wh, lit ? gradient(ctx, 0, y, 0, y + wh, [0, "#ffd985"], [1, "#d98f3d"]) : gradient(ctx, 0, y, ww2 * 0.3, y + wh, [0, "#1e2a30"], [0.45, "#3d5560"], [1, "#8fa7a6"]));
        if (!lit) {
          ctx.fillStyle = "rgba(225,236,228,0.25)";
          ctx.beginPath();
          ctx.moveTo(x + ww2 * 0.55, y);
          ctx.lineTo(x + ww2 * 0.95, y);
          ctx.lineTo(x + ww2 * 0.45, y + wh);
          ctx.lineTo(x + ww2 * 0.05, y + wh);
          ctx.fill();
          if (rnd() > 0.5) box2(x, y, ww2 * 0.2, wh, "rgba(238,228,204,0.55)");
        }
        box2(x, y, ww2, Math.max(1, wh * 0.08), "rgba(10,8,10,0.55)");
        box2(x, y, Math.max(0.8, ww2 * 0.07), wh, "rgba(10,8,10,0.4)");
      };
      const across = w > 100 * s ? 3 : 2, floors = Math.max(2, Math.round((h / s - 60) / 66));
      const cell = w / (across + 0.9), storey = (h - 74 * s) / floors, ww = cell * 0.64;
      for (let r = 0; r < floors; r++) for (let k = 0; k < across; k++) {
        const wh = storey * (0.72 - (floors - 1 - r) * 0.035);
        const x = (w - across * cell) / 2 + k * cell + cell * 0.18, y = 18 * s + r * storey + storey * 0.72 - wh;
        box2(x - 4 * s, y - 7 * s, ww + 8 * s, 4.5 * s, index2 % 3 === 0 ? STONE : shade(wall.brick, 0.68));
        box2(x - 3.2 * s, y - 3 * s, ww + 6.4 * s, wh + 5.5 * s, "rgba(18,12,12,0.5)");
        box2(x - 2.4 * s, y - 2.4 * s, ww + 4.8 * s, wh + 4.8 * s, WOOD);
        pane(x, y, ww, wh, (index2 * 7 + r * 3 + k) % 5 === 0);
        box2(x + ww / 2 - s, y, 2 * s, wh, WOOD);
        box2(x, y + wh * 0.38, ww, 2 * s, WOOD);
        box2(x + ww / 2 + s, y, 0.7 * s, wh, "rgba(10,8,10,0.3)");
        box2(x - 4.5 * s, y + wh + 2.4 * s, ww + 9 * s, 3 * s, STONE);
        box2(x - 4.5 * s, y + wh + 5.4 * s, ww + 9 * s, 2 * s, "rgba(18,12,12,0.45)");
        for (let d = 0; d < 3; d++) {
          const dx = x + rnd() * ww, len = (8 + rnd() * 16) * s;
          box2(dx, y + wh + 6 * s, 1.5 * s, len, gradient(ctx, 0, y + wh + 6 * s, 0, y + wh + 6 * s + len, [0, "rgba(22,16,16,0.3)"], [1, "rgba(22,16,16,0)"]));
        }
        if ((index2 + k + r) % 4 === 1 && r === floors - 1) for (let d = 0; d < 26; d++) {
          ctx.fillStyle = d % 4 ? pick2(["#4b6a34", "#5f8040", "#365027"], rnd()) : pick2(["#d6503c", "#e8b94a", "#f0e4d4"], rnd());
          ctx.beginPath();
          ctx.arc(x + rnd() * ww, y + wh + (2 - rnd() * 6) * s, (1.2 + rnd() * 1.4) * s, 0, 7);
          ctx.fill();
        }
      }
      const gy = h - 54 * s, flip = index2 % 2 === 1, door = flip ? w * 0.13 : w * 0.63, dw = w * 0.24, shop = flip ? w * 0.47 : w * 0.1, sw = w * 0.42;
      box2(0, gy - 4 * s, w, 4.5 * s, gradient(ctx, 0, gy - 4 * s, 0, gy, [0, "#f1e7cf"], [1, "#a59a80"]));
      box2(0, gy + 0.5 * s, w, 4 * s, "rgba(14,10,10,0.5)");
      box2(0, h - 9 * s, w, 9 * s, "#5c6064");
      box2(0, h - 9 * s, w, 1.4 * s, "#8b9092");
      box2(shop - 3 * s, gy + 7 * s, sw + 6 * s, 31 * s, WOOD);
      pane(shop, gy + 10 * s, sw, 25 * s, index2 % 3 === 1);
      box2(shop + sw / 2 - s, gy + 10 * s, 2 * s, 25 * s, WOOD);
      box2(shop - 4 * s, gy + 38 * s, sw + 8 * s, 3 * s, STONE);
      const paintwork = DOORS[index2 % DOORS.length];
      box2(door - 3 * s, gy + 5 * s, dw + 6 * s, 49 * s, WOOD);
      pane(door, gy + 8 * s, dw, 8 * s, true);
      box2(door, gy + 18 * s, dw, 36 * s, gradient(ctx, door, 0, door + dw, 0, [0, shade(paintwork, 0.7)], [1, shade(paintwork, 1.2)]));
      for (const [px, py, ph] of [[0.14, 21, 13], [0.56, 21, 13], [0.14, 37, 11], [0.56, 37, 11]]) {
        box2(door + dw * px, gy + py * s, dw * 0.3, ph * s, "rgba(8,6,10,0.34)");
        box2(door + dw * px + s, gy + (py + 1) * s, dw * 0.3 - s, (ph - 1) * s, shade(paintwork, 1.08));
      }
      box2(door + dw * 0.84, gy + 35 * s, 2 * s, 2 * s, "#e0b64c");
      box2(door - 5 * s, h - 4 * s, dw + 10 * s, 4 * s, "#a7a599");
      box2(door - 5 * s, h - 4 * s, dw + 10 * s, s, "#d5d2c4");
      box2(w - 1.6 * s, 0, 1.6 * s, h, "rgba(16,10,12,0.55)");
      if (index2 % 5 === 3) for (let i = 0; i < 420; i++) {
        const t2 = rnd(), y = h - t2 * h * 0.66, spread = (1 - t2) * 26 * s + 5 * s;
        ctx.fillStyle = pick2(["#2f4a26", "#456533", "#5d7c3c", "#23391f"], rnd());
        ctx.beginPath();
        ctx.ellipse(w - rnd() * rnd() * spread, y, 2.3 * s, 1.6 * s, rnd() * 3, 0, 7);
        ctx.fill();
      }
    }, grain);
  }
  function paintTree(s, quality, grain) {
    return paint(-85 * s, -268 * s, 170 * s, 270 * s, quality, (ctx) => {
      const rnd = seeded(77);
      ctx.scale(s, s);
      ctx.lineCap = "round";
      const limb = (x0, y0, x1, y1, width) => {
        for (const [by, colour, dx] of [[1, "#3a2c22", 0], [0.5, "#6b543f", width * 0.18]]) {
          ctx.strokeStyle = colour;
          ctx.lineWidth = width * by;
          ctx.beginPath();
          ctx.moveTo(x0 + dx, y0);
          ctx.quadraticCurveTo((x0 + x1) / 2 + 3, (y0 + y1) / 2 + 6, x1 + dx, y1);
          ctx.stroke();
        }
      };
      limb(0, 0, 2, -128, 10);
      limb(1, -96, -40, -176, 5.5);
      limb(2, -108, 38, -184, 5.5);
      limb(2, -124, -6, -222, 6);
      limb(-20, -140, -58, -150, 3);
      limb(20, -146, 58, -156, 3);
      const crowns = [[-42, -172, 34], [40, -178, 35], [-4, -214, 40], [0, -180, 40], [-24, -196, 34], [24, -200, 34], [-58, -152, 20], [58, -154, 20]];
      for (const [tone, count, dx, dy] of [[["#26391f", "#31492a"], 560, 3, 5], [["#47662f", "#56773a", "#3c5829"], 760, 0, 0], [["#8aa04a", "#a9b45a", "#c9c26c"], 330, 6, -7]]) {
        for (let i = 0; i < count; i++) {
          const [cx, cy, r] = pick2(crowns, rnd()), a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r;
          ctx.fillStyle = pick2(tone, rnd());
          ctx.beginPath();
          ctx.ellipse(cx + Math.cos(a) * d + dx, cy + Math.sin(a) * d * 0.85 + dy, 2 + rnd() * 2.4, 1.3 + rnd() * 1.3, rnd() * 3, 0, 7);
          ctx.fill();
        }
      }
    }, grain);
  }
  function paintQuay(W, streetY, quayY, waterY, text, quality, grain) {
    const wallTop = quayY + 9, wallH = waterY - wallTop, bw = Math.max(15, Math.min(26, text.size)), bh = bw * 0.36;
    return paint(0, streetY, W, waterY - streetY, quality, (ctx) => {
      const rnd = seeded(3);
      ctx.fillStyle = "#4f4640";
      ctx.fillRect(0, streetY, W, quayY - streetY);
      const stones = shades([136, 112, 96], 0.25);
      for (let y = streetY, h = 2.4; y < quayY; y += h, h *= 1.25) for (let x = -rnd() * 9; x < W; x += h * 2.4 + 1) {
        ctx.fillStyle = pick2(stones, rnd());
        ctx.fillRect(x, y + 0.4, h * 2.4, h - 0.7);
      }
      ctx.fillStyle = gradient(ctx, 0, streetY, 0, streetY + 7, [0, "rgba(20,14,16,0.5)"], [1, "rgba(20,14,16,0)"]);
      ctx.fillRect(0, streetY, W, 7);
      bricks(ctx, 0, wallTop, W, wallH, bw, bh, [112, 58, 46], "#7b6455", rnd, 0.26);
      for (let i = 0; i < W * wallH / 2600; i++) blob(ctx, rnd() * W, wallTop + rnd() * wallH, 18 + rnd() * 52, rnd() > 0.45 ? "28,18,18" : "196,124,86", 0.16);
      if (text.lines.length) {
        const letters = paint(0, wallTop, W, wallH, quality, (t2) => {
          t2.textAlign = "center";
          t2.textBaseline = "alphabetic";
          let y = text.top;
          if (text.title) {
            y += text.titleSize;
            t2.font = text.titleFont;
            t2.fillStyle = "#f2bf4e";
            t2.fillText(text.title, W / 2, y);
            y += text.titleSize * 0.2;
          }
          t2.font = text.font;
          t2.fillStyle = "#fbf3e0";
          for (const line2 of text.lines) {
            y += text.line;
            t2.fillText(line2, W / 2, y);
          }
          t2.globalCompositeOperation = "destination-out";
          t2.fillStyle = "rgba(0,0,0,0.3)";
          for (let by = wallTop + bh - bh * 0.16; by < waterY; by += bh) t2.fillRect(0, by, W, bh * 0.16);
          for (let i = 0; i < W * wallH / 34; i++) {
            t2.fillStyle = `rgba(0,0,0,${0.15 + rnd() * 0.4})`;
            t2.fillRect(rnd() * W, wallTop + rnd() * wallH, 0.6 + rnd() * 1.5, 0.5 + rnd());
          }
        });
        ctx.save();
        ctx.globalAlpha = 0.45;
        const mid = (text.top + waterY) / 2;
        ctx.translate(W / 2, mid);
        ctx.scale(Math.max(1, Math.min(W * 0.62, 620) / (wallH * 0.62)), 1);
        blob(ctx, 0, 0, wallH * 0.62, "26,14,14", 0.9);
        ctx.restore();
        lay(ctx, letters);
        letters.canvas.width = 0;
      }
      ctx.fillStyle = gradient(ctx, 0, waterY - 26, 0, waterY, [0, "rgba(32,44,30,0)"], [1, "rgba(24,36,26,0.85)"]);
      ctx.fillRect(0, waterY - 26, W, 26);
      for (let i = 0; i < W / 3; i++) {
        ctx.fillStyle = pick2(["rgba(74,98,48,0.55)", "rgba(48,70,38,0.6)"], rnd());
        ctx.fillRect(rnd() * W, waterY - 2 - rnd() * 8, 2 + rnd() * 5, 2 + rnd() * 6);
      }
      ctx.fillStyle = gradient(ctx, 0, wallTop, 0, wallTop + 11, [0, "rgba(12,8,12,0.65)"], [1, "rgba(12,8,12,0)"]);
      ctx.fillRect(0, wallTop, W, 11);
      const slabs = shades([150, 152, 148], 0.12);
      for (let x = -20; x < W; ) {
        const w = 46 + rnd() * 34;
        ctx.fillStyle = pick2(slabs, rnd());
        ctx.fillRect(x, quayY, w - 1.2, 9);
        ctx.fillStyle = "rgba(255,250,232,0.5)";
        ctx.fillRect(x, quayY, w - 1.2, 1.6);
        x += w;
      }
      evening(ctx, W, streetY, waterY - streetY);
    }, grain);
  }
  function paintWater(W, waterY, H, quality, grain) {
    return paint(0, waterY, W, H - waterY, Math.min(quality, 1.25), (ctx) => {
      const rnd = seeded(9), h = H - waterY;
      ctx.fillStyle = gradient(ctx, 0, waterY, 0, H, [0, "#1f2b27"], [0.3, "#33483f"], [1, "#2c4546"]);
      ctx.fillRect(0, waterY, W, h);
      for (let i = 0; i < W * h / 190; i++) {
        const t2 = rnd(), y = waterY + t2 * h, len = (6 + rnd() * 26) * (0.4 + t2);
        ctx.fillStyle = pick2(["rgba(150,178,168,0.14)", "rgba(16,28,28,0.25)", "rgba(232,206,150,0.1)"], rnd());
        ctx.fillRect(rnd() * W, y, len, 0.8 + t2 * 1.6);
      }
      evening(ctx, W, waterY, h);
    }, grain);
  }
  function paintGlints(h) {
    return paint(0, 0, 420, h, 1, (ctx) => {
      const rnd = seeded(41);
      ctx.lineCap = "round";
      for (let i = 0; i < h * 0.8; i++) {
        const t2 = rnd(), len = (8 + rnd() * 22) * (0.4 + t2), x = len + rnd() * (420 - len * 2), y = 3 + t2 * (h - 5);
        ctx.strokeStyle = rnd() > 0.4 ? "rgba(206,222,206,0.3)" : "rgba(250,222,160,0.34)";
        ctx.lineWidth = 0.7 + t2 * 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + len / 2, y + 2 * t2, x + len, y);
        ctx.stroke();
      }
    });
  }
  function paintBoat(name, font, textWidth, u, quality, grain) {
    const hull2 = Math.max(190 * u, textWidth + 104 * u), deck = -31 * u;
    return paint(-4 * u, -74 * u, hull2 + 22 * u, 78 * u, quality, (ctx) => {
      const rnd = seeded(61);
      const box2 = (x, y, w, h, c) => {
        ctx.fillStyle = c;
        ctx.fillRect(x, y, w, h);
      };
      const cw = 44 * u, cx = 20 * u;
      box2(cx, deck - 30 * u, cw, 31 * u, gradient(ctx, cx, 0, cx + cw, 0, [0, "#7c4a28"], [1, "#b87840"]));
      for (let k = 1; k < 7; k++) box2(cx + k * cw / 7, deck - 30 * u, 0.8 * u, 31 * u, "rgba(40,20,8,0.45)");
      box2(cx - 4 * u, deck - 34 * u, cw + 8 * u, 5 * u, "#e9dfc6");
      box2(cx - 4 * u, deck - 30 * u, cw + 8 * u, 2 * u, "rgba(20,10,6,0.5)");
      for (const k of [0, 1]) {
        box2(cx + (6 + k * 18) * u, deck - 24 * u, 14 * u, 12 * u, "#efe4ca");
        box2(cx + (7.5 + k * 18) * u, deck - 22.5 * u, 11 * u, 9 * u, k ? "#ffd27a" : "#4d646b");
      }
      ctx.fillStyle = gradient(ctx, 0, deck - 15 * u, 0, deck, [0, "#8c8a62"], [1, "#4e4f3a"]);
      ctx.beginPath();
      ctx.moveTo(74 * u, deck + 2 * u);
      ctx.lineTo(80 * u, deck - 11 * u);
      ctx.quadraticCurveTo(hull2 * 0.58, deck - 17 * u, hull2 - 38 * u, deck - 11 * u);
      ctx.lineTo(hull2 - 32 * u, deck + 2 * u);
      ctx.fill();
      for (let x = 92 * u; x < hull2 - 44 * u; x += 17 * u) {
        ctx.strokeStyle = "rgba(28,26,14,0.45)";
        ctx.lineWidth = u;
        ctx.beginPath();
        ctx.moveTo(x, deck - 13 * u);
        ctx.quadraticCurveTo(x + 3 * u, deck - 6 * u, x, deck + u);
        ctx.stroke();
      }
      const path = () => {
        ctx.beginPath();
        ctx.moveTo(0, deck - 2 * u);
        ctx.quadraticCurveTo(hull2 * 0.5, deck + 5 * u, hull2 + 14 * u, deck - 10 * u);
        ctx.quadraticCurveTo(hull2 + 6 * u, -10 * u, hull2 - 10 * u, 3 * u);
        ctx.lineTo(9 * u, 3 * u);
        ctx.quadraticCurveTo(0, -12 * u, 0, deck - 2 * u);
        ctx.closePath();
      };
      ctx.save();
      path();
      ctx.clip();
      box2(-4 * u, deck - 12 * u, hull2 + 22 * u, 50 * u, gradient(ctx, 0, deck, 0, 2 * u, [0, "#2f5a45"], [0.55, "#21463a"], [1, "#162b26"]));
      for (let y = deck + 9 * u; y < 0; y += 8 * u) box2(0, y, hull2 + 20 * u, 0.9 * u, "rgba(6,16,12,0.4)");
      box2(0, -5 * u, hull2 + 20 * u, 9 * u, "#7c3126");
      for (let i = 0; i < 70; i++) {
        const x = rnd() * hull2;
        box2(x, deck + rnd() * 24 * u, (1 + rnd() * 2) * u, (3 + rnd() * 11) * u, pick2(["rgba(160,86,42,0.28)", "rgba(220,226,200,0.1)", "rgba(6,14,12,0.25)"], rnd()));
      }
      ctx.restore();
      ctx.strokeStyle = "#e6d6ae";
      ctx.lineWidth = 3 * u;
      ctx.beginPath();
      ctx.moveTo(0, deck - 1 * u);
      ctx.quadraticCurveTo(hull2 * 0.5, deck + 6 * u, hull2 + 13 * u, deck - 9 * u);
      ctx.stroke();
      ctx.font = font;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(6,14,12,0.6)";
      ctx.fillText(name, hull2 / 2 + 1.2 * u, -14.6 * u);
      ctx.fillStyle = "#f6ecd0";
      ctx.fillText(name, hull2 / 2, -16 * u);
      for (const x of [26 * u, hull2 - 27 * u]) {
        ctx.strokeStyle = "#15120f";
        ctx.lineWidth = 4.2 * u;
        ctx.beginPath();
        ctx.arc(x, -13 * u, 6 * u, 0, 7);
        ctx.stroke();
      }
    }, grain);
  }

  // src/canalRecall/game/loadRow.ts
  var EASE_MS = 220;
  var MAX_STEP_MS = 90;
  var CREEP_TO = 0.45;
  var CREEP_MS = 4500;
  function startLoadRow(fact, progress, now) {
    return { shown: 0, clock: 0, at: now, stale: progress > 0.5, fact, place: "", placeAt: 0, art: /* @__PURE__ */ new Map(), artKey: "" };
  }
  function stepLoadRow(state, progress, now, place = "") {
    const dt = Math.min(MAX_STEP_MS, Math.max(0, now - state.at));
    state.at = now;
    state.clock += dt;
    if (state.stale && progress < 0.5) state.stale = false;
    const real = state.stale || !Number.isFinite(progress) ? 0 : Math.min(1, Math.max(0, progress));
    const target = Math.max(real, CREEP_TO * (1 - Math.exp(-state.clock / CREEP_MS)));
    if (target > state.shown) state.shown += (target - state.shown) * (1 - Math.exp(-dt / EASE_MS));
    if (place && !state.place) {
      state.place = place;
      state.placeAt = state.clock;
    }
  }
  var WIDTHS = [96, 112, 88, 118, 100, 92, 124, 90, 108, 98];
  var HEIGHTS = [235, 228, 200, 250, 300, 225, 290, 210, 295, 245];
  var TALLEST = 300 + 100 * GABLE * GABLE_TOP;
  var factFont = (size) => `600 ${size}px ${enamelTheme.fontSign}`;
  var titleFont = (size) => `700 condensed ${size}px ${enamelTheme.fontSign}`;
  function balancedLines(text, maxWidth, width) {
    const breakAt = (limit) => {
      const out = [];
      let line2 = "";
      for (const word of text.split(/\s+/).filter(Boolean)) {
        const next = line2 ? `${line2} ${word}` : word;
        if (line2 && width(next) > limit) {
          out.push(line2);
          line2 = word;
        } else line2 = next;
      }
      if (line2) out.push(line2);
      return out;
    };
    const best = breakAt(maxWidth);
    let low = maxWidth / 2, high = maxWidth;
    for (let i = 0; i < 7; i++) {
      const mid = (low + high) / 2;
      const lines = breakAt(mid);
      if (lines.length <= best.length && lines.every((line2) => width(line2) <= mid)) high = mid;
      else low = mid;
    }
    return breakAt(high);
  }
  function loadRowLayout(size, fact, title, measure) {
    const W = size.width, H = size.height, top2 = size.safeTop ?? 0, bottom = size.safeBottom ?? 0;
    const narrow = W < 700, low = H < 480;
    const text = low ? 18 : narrow ? 21 : Math.round(Math.min(38, Math.max(26, W / 56))), titleSize = Math.round(text * (narrow ? 1.1 : 1.15)), line2 = Math.round(text * 1.24);
    const width = (t2) => measure(t2, factFont(text));
    const lines = balancedLines(fact, Math.min(W - (low ? 150 : narrow ? 32 : 100), text * 30), width);
    const widest = Math.max(title ? measure(title, titleFont(titleSize)) : 0, ...lines.map(width), 0);
    const boat = low ? 0.85 : narrow ? 1.15 : Math.min(1.8, Math.max(1.35, H / 560));
    const creditY = H - bottom - (low ? 6 : 12);
    const boatY = creditY - 12 - (low ? 7 : 14);
    const waterY = Math.round(boatY - (low ? 14 : 42) * boat);
    const factEnd = waterY - (low ? 26 : (W < 1e3 ? 42 : 31) * boat);
    const factY = factEnd - (lines.length ? lines.length * line2 + (title ? titleSize * 1.2 : 0) : 0);
    const quayY = Math.round(factY - 9 - (low ? 9 : 20));
    const streetY = quayY - (low ? 8 : narrow ? 13 : 18);
    const skyTop = top2 + (low ? 8 : narrow ? 26 : 34);
    const scale = Math.max(0.3, Math.min(1.9, W / 390, (streetY - skyTop) / TALLEST));
    const count = Math.max(3, Math.round(W / (103 * scale)));
    const widths = Array.from({ length: count }, (_, i) => WIDTHS[i % WIDTHS.length]);
    const fit = W / widths.reduce((a, b) => a + b, 0);
    let x = 0;
    const houses = widths.map((w, index2) => {
      const house = { index: index2, x, width: w * fit, height: HEIGHTS[index2 % HEIGHTS.length] * scale };
      x += house.width;
      return house;
    });
    return {
      width: W,
      height: H,
      scale,
      houses,
      streetY,
      quayY,
      waterY,
      fact: { y: factY, bottom: factEnd, width: widest, title: titleSize, text, line: line2 },
      lines,
      creditY,
      boat,
      boatY
    };
  }
  var clamp012 = (v) => Math.min(1, Math.max(0, v));
  function houseUp(shown, house, count) {
    return clamp012((shown * (count + 0.5) - house) / 1.25);
  }
  function drawCyclist(ctx, turn) {
    const line2 = (colour, width, ...points) => {
      for (const [c, w, up] of [[colour, width, 0], ["rgba(255,226,170,0.28)", width > 8 ? width * 0.3 : 0, -width * 0.22]]) {
        if (!w) continue;
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(points[0], points[1] + up);
        for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1] + up);
        ctx.stroke();
      }
    };
    const disc = (x, y, r) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
    };
    const leg = (angle, colour) => {
      const fx = 2 + Math.cos(angle) * 8, fy = -15 + Math.sin(angle) * 8;
      line2(colour, 6.5, -8, -42, (fx - 8) / 2 + 9, (fy - 42) / 2 - 4, fx, fy, fx + 5, fy);
    };
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.fillStyle = "rgba(14,10,14,0.4)";
    ctx.beginPath();
    ctx.ellipse(-3, 0, 42, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    leg(turn + Math.PI, "#232a3c");
    for (const x of [-21, 23]) {
      ctx.strokeStyle = "#111";
      ctx.lineWidth = 3.4;
      disc(x, -15, 14);
      ctx.stroke();
      for (let k = 0; k < 3; k++) {
        const a = turn + k * Math.PI / 3, dx = Math.cos(a) * 13, dy = Math.sin(a) * 13;
        line2("rgba(17,17,17,0.45)", 1.2, x - dx, -15 - dy, x + dx, -15 + dy);
      }
    }
    line2("#111", 3.4, -21, -15, -10, -38, 14, -38, 2, -15, -21, -15);
    line2("#111", 3.4, 2, -15, -10, -38);
    line2("#111", 3.4, 23, -15, 12, -47, 20, -47);
    leg(turn, "#37425c");
    line2("#a8402f", 11, -8, -43, -3, -64);
    line2("#8f3527", 5.5, -2, -62, 8, -53, 18, -48);
    ctx.fillStyle = "#2b2018";
    ctx.fillRect(13, -46, 17, 12);
    ctx.fillStyle = "#9b6b3c";
    for (const y of [-45, -41, -37]) ctx.fillRect(13, y, 17, 2.6);
    line2("#e0b64c", 5, -4, -67, 3, -68);
    line2("#e0b64c", 3, -4, -66, -14, -62 + Math.sin(turn) * 2);
    ctx.fillStyle = "#d99a72";
    disc(2, -77, 8.5);
    ctx.fill();
    ctx.fillStyle = "#f0bd94";
    disc(4, -76, 6.6);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(10.3, -75.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2b1a14";
    ctx.fillRect(6.2, -78, 1.5, 2.2);
    ctx.fillStyle = "#5a3320";
    ctx.beginPath();
    ctx.arc(1, -79, 9, Math.PI * 0.95, Math.PI * 1.95);
    ctx.closePath();
    ctx.fill();
  }
  function drawScaffold(ctx, x, foot, width, height, s) {
    const bar = (bx, by, bw, bh) => {
      ctx.fillStyle = "#4b3220";
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = "#a97b4a";
      if (bw > bh) ctx.fillRect(bx, by, bw, bh * 0.45);
      else ctx.fillRect(bx, by, bw * 0.5, bh);
    };
    for (let y = 46 * s; y < height + 8 * s; y += 52 * s) bar(x - 3 * s, foot - y, width + 6 * s, 4 * s);
    for (const k of [0.03, 0.5, 0.97]) bar(x + width * k - 1.7 * s, foot - height - 24 * s, 3.4 * s, height + 24 * s);
  }
  function releaseLoadRow(state) {
    for (const piece of state?.art.values() ?? []) piece.canvas.width = piece.canvas.height = 0;
    state?.art.clear();
  }
  function drawLoadRow(ctx, size, state, words2, still = false) {
    const measure = (text, font) => {
      ctx.font = font;
      return ctx.measureText(text).width;
    };
    ctx.save();
    const title = words2.failure || !state.fact ? "" : words2.title, fact = words2.failure || state.fact;
    const L2 = loadRowLayout(size, fact, title, measure);
    const { width: W, height: H, scale: s, streetY, quayY, waterY } = L2, n = L2.houses.length;
    const quality = paintQuality(W, H, ctx.getTransform().a || 1);
    const key = [W, H, quality, fact, Math.round(L2.fact.width), streetY].join("|");
    if (key !== state.artKey) {
      releaseLoadRow(state);
      state.artKey = key;
    }
    const art = (name, make) => {
      let piece = state.art.get(name);
      if (!piece) state.art.set(name, piece = make());
      return piece;
    };
    const grain = art("grain", paintGrain).canvas;
    lay(ctx, art("sky", () => paintSky(W, streetY, s, grain)));
    const cloud = art("cloud", paintCloud), drift = still ? 0 : state.clock / 130, cs = Math.max(0.55, Math.min(1.5, s * 1.1));
    for (const [x, y, k] of [[0.02, 0.05, 1], [0.5, 0.02, 0.7], [0.78, 0.14, 0.95]]) ctx.drawImage(cloud.canvas, W * x + drift * k, (size.safeTop ?? 0) + streetY * y, 300 * cs * k, 130 * cs * k);
    const risen = [];
    for (const house of L2.houses) {
      const raw = houseUp(state.shown, house.index, n), up = still ? raw >= 0.5 ? 1 : 0 : raw;
      risen.push(up);
      if (up <= 0) continue;
      const piece = art(`house${house.index}`, () => paintHouse(house.index, house.width, house.height, s, quality, grain));
      if (up >= 1) {
        lay(ctx, piece, house.x, streetY);
        continue;
      }
      const tall = up * piece.height, course = 4 * s, tooth = 19 * s;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(house.x - 6 * s, streetY);
      for (let x = -6 * s, i = 0; x < house.width + 6 * s; x += tooth, i++) {
        const y = streetY - Math.max(0, Math.floor(tall / course) - (i * 7 + house.index * 3) % 4) * course;
        ctx.lineTo(house.x + x, y);
        ctx.lineTo(house.x + Math.min(x + tooth, house.width + 6 * s), y);
      }
      ctx.lineTo(house.x + house.width + 6 * s, streetY);
      ctx.clip();
      lay(ctx, piece, house.x, streetY);
      ctx.restore();
      drawScaffold(ctx, house.x, streetY, house.width, Math.min(tall, house.height), s);
    }
    const words0 = `${title}|${L2.lines.join("|")}`;
    lay(ctx, art(`quay${words0}`, () => paintQuay(W, streetY, quayY, waterY, {
      title,
      lines: L2.lines,
      titleFont: titleFont(L2.fact.title),
      font: factFont(L2.fact.text),
      titleSize: L2.fact.title,
      size: L2.fact.text,
      line: L2.fact.line,
      top: L2.fact.y
    }, quality, grain)));
    lay(ctx, art("water", () => paintWater(W, waterY, H, quality, grain)));
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, waterY, W, H - waterY);
    ctx.clip();
    ctx.globalAlpha *= 0.3;
    for (const house of L2.houses) {
      const piece = state.art.get(`house${house.index}`), up = risen[house.index];
      if (!piece || up <= 0) continue;
      const squash = 0.62, sway = still ? 0 : Math.sin(state.clock / 900 + house.index) * 1.5;
      ctx.save();
      ctx.translate(house.x + sway, waterY);
      ctx.scale(1, -squash);
      ctx.beginPath();
      ctx.rect(-6, -up * piece.height, house.width + 12, up * piece.height + 2);
      ctx.clip();
      lay(ctx, piece);
      ctx.restore();
    }
    ctx.restore();
    const glints = art("glints", () => paintGlints(H - waterY)), slide = still ? 0 : state.clock / 70;
    for (const [speed, offset] of [[1, 0], [-0.6, 190]]) {
      for (let x = -((offset + slide * speed) % 420 + 420) % 420 - 420; x < W; x += 420) if (x > -420) ctx.drawImage(glints.canvas, x, waterY, 420, H - waterY);
    }
    const rs = Math.max(0.55, Math.min(1.3, s * 1.05)), rideX = state.shown * (W - 76 * rs) + 32 * rs;
    const tree = art("tree", () => paintTree(s, quality, grain)), trees = Math.max(1, Math.round(W / (430 * Math.max(0.7, s))));
    for (let i = 0; i < trees; i++) lay(ctx, tree, W * (i + 0.74) / trees, streetY + (quayY - streetY) * 0.35);
    ctx.save();
    ctx.translate(rideX, quayY - 2);
    ctx.scale(rs, rs);
    drawCyclist(ctx, rideX / rs / 15);
    ctx.restore();
    if (state.place) {
      const u = L2.boat, longest = W - 140 * u;
      let boatFont = titleFont(Math.round(22 * u)), wide = measure(state.place.toUpperCase(), boatFont);
      if (wide > longest) {
        boatFont = titleFont(Math.max(11, Math.floor(22 * u * longest / wide)));
        wide = measure(state.place.toUpperCase(), boatFont);
      }
      const boat = art(`boat${Math.round(wide)}`, () => paintBoat(state.place.toUpperCase(), boatFont, wide, u, quality, grain));
      const come = still ? 1 : 1 - (1 - clamp012((state.clock - state.placeAt) / 1700)) ** 3;
      const rest = W < 1e3 && L2.height >= 480 ? (W - boat.width) / 2 : L2.height < 480 ? 6 : W * 0.07, bob = still ? 0 : Math.sin(state.clock / 620) * 1.3;
      const x = -boat.width + (rest + boat.width) * come;
      ctx.fillStyle = "rgba(10,20,18,0.45)";
      ctx.beginPath();
      ctx.ellipse(x + boat.width / 2, L2.boatY + 3, boat.width * 0.5, 7 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      lay(ctx, boat, x, L2.boatY + bob);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#f0e6cc";
    ctx.font = `500 12px ${enamelTheme.fontSign}`;
    ctx.fillText(words2.credit, W / 2, L2.creditY);
    ctx.restore();
    return L2;
  }

  // src/canalRecall/engine/startHold.ts
  var START_HOLD_CAP_MS = 1e4;
  var START_HOLD_INTRO_MIN_MS = 1800;
  var START_HOLD_MESSAGE_AFTER_MS = 1500;
  var REVEAL_DISSOLVE_MS = 600;
  var START_HOLD_TICK_MS_DESKTOP = 100;
  var START_HOLD_TICK_MS_TOUCH = 250;
  function startHoldTicks(touch) {
    return !touch;
  }
  function startHoldTickDue(now, last, touch) {
    return last == null || !Number.isFinite(last) || now - last >= (touch ? START_HOLD_TICK_MS_TOUCH : START_HOLD_TICK_MS_DESKTOP) || now < last;
  }
  function startHoldEnabled(asked) {
    return !(asked === false || asked === 0 || asked === "0" || asked === "false" || asked === "off");
  }
  function startHoldCapMs(asked) {
    const n = Number(asked);
    return asked != null && asked !== "" && Number.isFinite(n) && n >= 2e3 && n <= 2e4 ? Math.round(n) : START_HOLD_CAP_MS;
  }
  function introHoldCapMs(spentMs, capMs = START_HOLD_CAP_MS) {
    return Math.max(START_HOLD_INTRO_MIN_MS, Math.round(capMs - Math.max(0, spentMs)));
  }
  function startHoldMessageKey(elapsedMs, base = "ride.load.settling") {
    return elapsedMs >= START_HOLD_MESSAGE_AFTER_MS ? "ride.load.buildingCity" : base;
  }
  function revealDissolveAlpha(sinceRevealMs, capped, durationMs = REVEAL_DISSOLVE_MS) {
    if (!capped || !(durationMs > 0) || sinceRevealMs >= durationMs) return 0;
    const t2 = Math.max(0, sinceRevealMs) / durationMs;
    return (1 - t2) * (1 - t2);
  }

  // src/canalRecall/game/vehicleZoomScale.ts
  var VEHICLE_ZOOM_EXPONENT = 0.65;
  var VEHICLE_ZOOM_MIN_SCALE = 0.5;
  var VEHICLE_ZOOM_MAX_SCALE = 2.2;
  function vehicleZoomScale(zoom, defaultZoom) {
    if (!(zoom > 0) || !(defaultZoom > 0)) return 1;
    const scale = (defaultZoom / zoom) ** VEHICLE_ZOOM_EXPONENT;
    return Math.max(VEHICLE_ZOOM_MIN_SCALE, Math.min(VEHICLE_ZOOM_MAX_SCALE, scale));
  }
  var BOAT_REFERENCE_ZOOM = 0.65;
  function boatZoomScale(zoom, referenceZoom = BOAT_REFERENCE_ZOOM) {
    return Math.max(1, vehicleZoomScale(zoom, referenceZoom));
  }
  var ferryZoomScale = boatZoomScale;
  var transitZoomScale = boatZoomScale;
  var BIKE_BASE_LENGTH_M = 2.15 * 4.5;
  var BIKE_REAL_SCALE = 1 / 4.5;
  var BIKE_VIEW_MIN_SCALE = 1.5 / 4.5;
  var BIKE_VIEW_MAX_SCALE = 12 / 4.5;

  // src/canalRecall/game/vehicleGlyph.ts
  var GLYPH_LENGTH = 100;
  var HALO = "#FFFCF4";
  var SHADOW = "rgba(19,30,32,.28)";
  var RUBBER = "#22282A";
  var STEEL = "#4A5355";
  function glyphTransform(at, ahead, beside, lengthPx) {
    const ax = ahead.x - at.x, ay = ahead.y - at.y, bx = beside.x - at.x, by = beside.y - at.y;
    const longest = Math.max(Math.hypot(ax, ay), Math.hypot(bx, by));
    if (!(longest > 1e-6) || !Number.isFinite(longest)) return [lengthPx / GLYPH_LENGTH, 0, 0, lengthPx / GLYPH_LENGTH, at.x, at.y];
    const k = lengthPx / GLYPH_LENGTH / longest;
    return [ax * k, ay * k, bx * k, by * k, at.x, at.y];
  }
  var clamp = (v, low, high) => Math.max(low, Math.min(high, v));
  function glyphLengthPx(kind, zoom, pitched, size = 30) {
    const z = zoom > 0 ? zoom : 1;
    if (kind === "ferry") return 96 * z;
    if (kind === "boat") return size * 1.35 * z;
    if (kind === "transit") return clamp(150 * z, 80, 150);
    return pitched ? clamp(88 * z, 56, 80) : clamp(78 * z, 50, 78);
  }
  var line = (stroke, width, ...points) => ({
    stroke,
    width,
    path: (ctx) => points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))
  });
  var box = (fill2, x, y, w, h) => ({ fill: fill2, path: (ctx) => ctx.rect(x, y, w, h) });
  var BIKE2 = [
    // Tyres seen edge-on, the frame between them, forks round each wheel.
    line(RUBBER, 8.5, [-45, 0], [-20, 0]),
    line(RUBBER, 8.5, [26, 0], [45, 0]),
    line("#2F9468", 8, [-16, 0], [24, 0]),
    line("#2F9468", 3.5, [-32, -6], [-14, -4], [-14, 4], [-32, 6]),
    line("#2F9468", 3.5, [36, -6], [24, -5], [24, 5], [36, 6]),
    // Rear carrier.
    line(STEEL, 2.6, [-22, -6.5], [-42, -6.5], [-42, 6.5], [-22, 6.5]),
    // Pedals, one forward and one back.
    line(STEEL, 3, [-3, -4], [-3, -12], [-9, -12]),
    line(STEEL, 3, [2, 4], [2, 12], [8, 12]),
    // The wide swept-back bars say which end is the front.
    { stroke: RUBBER, width: 5.5, path: (ctx) => {
      ctx.moveTo(6, -19);
      ctx.quadraticCurveTo(24, -19, 24, 0);
      ctx.quadraticCurveTo(24, 19, 6, 19);
    } },
    line("#A8643A", 6.5, [4, -19], [10, -18.8]),
    line("#A8643A", 6.5, [4, 19], [10, 18.8]),
    // Brown saddle, nose forward; the lamp.
    { fill: "#8A4F2C", path: (ctx) => {
      ctx.moveTo(-3, 0);
      ctx.bezierCurveTo(-8, -3, -12, -8.5, -19, -8.5);
      ctx.bezierCurveTo(-27, -8.5, -27, 8.5, -19, 8.5);
      ctx.bezierCurveTo(-12, 8.5, -8, 3, -3, 0);
    } },
    { fill: "#FFE08A", path: (ctx) => ctx.arc(31, 0, 4, 0, Math.PI * 2) }
  ];
  var hull = (ctx, inset) => {
    const stern = -48 + inset, bow = 50 - inset * 1.7, half = 19 - inset;
    ctx.moveTo(bow, 0);
    ctx.bezierCurveTo(34, -half * 0.75, 14, -half, -8, -half);
    ctx.lineTo(stern + 5, -half * 0.8);
    ctx.quadraticCurveTo(stern, -half * 0.75, stern, -half * 0.4);
    ctx.lineTo(stern, half * 0.4);
    ctx.quadraticCurveTo(stern, half * 0.75, stern + 5, half * 0.8);
    ctx.lineTo(-8, half);
    ctx.bezierCurveTo(14, half, 34, half * 0.75, bow, 0);
  };
  var BOAT2 = [
    { fill: "#E9DDC3", path: (ctx) => hull(ctx, 0) },
    { fill: "#1F4A3E", path: (ctx) => hull(ctx, 5) },
    // Foredeck, two thwarts, the stern bench and the motor box.
    { fill: "#E9DDC3", path: (ctx) => {
      ctx.moveTo(44, 0);
      ctx.quadraticCurveTo(34, -10, 22, -14);
      ctx.lineTo(22, 14);
      ctx.quadraticCurveTo(34, 10, 44, 0);
    } },
    box("#B98B57", 3, -13.5, 6, 27),
    box("#B98B57", -42, -10.5, 9, 21),
    box("#D9CBAE", -24, -5.5, 13, 11)
  ];
  var FERRY = [
    { fill: "#16356B", path: (ctx) => {
      ctx.moveTo(-50, -10);
      ctx.lineTo(-44, -14.5);
      ctx.lineTo(44, -14.5);
      ctx.lineTo(50, -10);
      ctx.lineTo(50, 10);
      ctx.lineTo(44, 14.5);
      ctx.lineTo(-44, 14.5);
      ctx.lineTo(-50, 10);
    } },
    box("#8A9296", -42, -12, 84, 24),
    box("#FFFFFF", -25, -12.5, 50, 25),
    box("#239DE6", -14, -12.5, 28, 25),
    line("#F4C83F", 2, [-47.5, -8], [-47.5, 8]),
    line("#F4C83F", 2, [47.5, -8], [47.5, 8])
  ];
  var car = (x) => [
    box("#FFFFFF", x, -7, 48.5, 14),
    box("#1D4C8F", x + 6, -7, 36, 14),
    box("#59646A", x + 1.5, -4.8, 45.5, 9.6),
    line("#39424A", 1.6, [x + 19, -3], [x + 27, 0], [x + 19, 3])
  ];
  var TRANSIT2 = [box("#39424A", -3, -4, 6, 8), ...car(-50), ...car(1.5), box("#FFE08A", 47.5, -5, 2.5, 3), box("#FFE08A", 47.5, 2, 2.5, 3)];
  var PARTS = { bike: BIKE2, boat: BOAT2, ferry: FERRY, transit: TRANSIT2 };
  var SHADOWS = {
    bike: { stroke: SHADOW, width: 9, path: (ctx) => {
      ctx.moveTo(-46, 0);
      ctx.lineTo(46, 0);
      ctx.moveTo(6, -19);
      ctx.quadraticCurveTo(24, -19, 24, 0);
      ctx.quadraticCurveTo(24, 19, 6, 19);
    } },
    boat: { fill: SHADOW, path: (ctx) => hull(ctx, -1.5) },
    ferry: { ...FERRY[0], fill: SHADOW },
    transit: box(SHADOW, -51, -8, 102, 16)
  };
  function paint2(ctx, part) {
    ctx.beginPath();
    part.path(ctx);
    if (part.fill) {
      ctx.closePath();
      ctx.fillStyle = part.fill;
      ctx.fill();
    }
    if (part.stroke) {
      ctx.strokeStyle = part.stroke;
      ctx.lineWidth = part.width ?? 1;
      ctx.stroke();
    }
  }
  var RIM_PX = 1.6;
  function drawVehicleGlyph(ctx, kind, transform) {
    const scale = Math.max(Math.hypot(transform[0], transform[1]), Math.hypot(transform[2], transform[3])) || 1;
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.save();
    ctx.translate(1.5, 2.5);
    ctx.transform(...transform);
    paint2(ctx, SHADOWS[kind]);
    ctx.restore();
    ctx.transform(...transform);
    for (const part of PARTS[kind]) paint2(ctx, { path: part.path, fill: part.fill && HALO, stroke: HALO, width: (part.width ?? 0) + 2 * RIM_PX / scale });
    for (const part of PARTS[kind]) paint2(ctx, part);
    ctx.restore();
  }

  // src/canalRecall/game/vehicleScreenBox.ts
  function glyphBox(x, y, radius) {
    return { left: x - radius, top: y - radius, right: x + radius, bottom: y + radius };
  }
  function boxesIntersect(a, b) {
    return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  }
  var START_TAG_GAP_PX = 4;
  function startTagCentreY(centreX, defaultCentreY, pill, avoid, gap = START_TAG_GAP_PX) {
    if (!avoid) return defaultCentreY;
    const box2 = { left: centreX - pill.width / 2, right: centreX + pill.width / 2, top: defaultCentreY - pill.height / 2 - gap, bottom: defaultCentreY + pill.height / 2 + gap };
    if (!boxesIntersect(box2, avoid)) return defaultCentreY;
    return Math.min(defaultCentreY, avoid.top - gap - pill.height / 2);
  }
  var START_TAG_HIDE_M = 50;
  var StartTagLatch = class {
    key = "";
    gone = false;
    visible(start, rider, asked, pxPerMetre) {
      const key = `${start.x},${start.y}`;
      if (key !== this.key) {
        this.key = key;
        this.gone = false;
      }
      if (this.gone) return false;
      const metres = rider && Number.isFinite(rider.x) && Number.isFinite(rider.y) ? Math.hypot(rider.x - start.x, rider.y - start.y) / pxPerMetre : 0;
      if (asked || metres > START_TAG_HIDE_M) this.gone = true;
      return !this.gone;
    }
  };

  // src/canalRecall/game/coldOpenReview.ts
  var COLD_OPEN_ENABLED = false;

  // src/canalRecall/game/modes.ts
  function isPitchedView(view) {
    return view === "chase" || view === "cockpit";
  }
  function isCar(mode) {
    return mode === "car";
  }
  function isTransit(mode) {
    return mode === "transit";
  }
  function isBoat(mode) {
    return mode === "boat";
  }

  // src/canalRecall/labels/pillText.ts
  var PILL_MAX_CHARS = 36;
  var PILL_MAX_PX = 420;
  var ELLIPSIS = "\u2026";
  function fitPillText(name, opts = {}) {
    const maxChars = opts.maxChars ?? PILL_MAX_CHARS;
    const maxPx = opts.maxPx ?? PILL_MAX_PX;
    const fits = (s) => s.length <= maxChars && (!opts.measure || opts.measure(s) <= maxPx);
    const text = name.trim().replace(/\s+/g, " ");
    if (fits(text)) return text;
    const words2 = text.split(" ");
    let best = "";
    for (let i = 1; i <= words2.length; i++) {
      const head = words2.slice(0, i).join(" ").replace(/[\s,;:–—-]+$/, "");
      if (!fits(head + ELLIPSIS)) break;
      best = head;
    }
    if (best) return best + ELLIPSIS;
    let cut2 = text.slice(0, Math.max(1, maxChars - 1));
    while (cut2.length > 1 && !fits(cut2 + ELLIPSIS)) cut2 = cut2.slice(0, -1);
    return cut2 + ELLIPSIS;
  }

  // src/canalRecall/labels/labelDedupe.ts
  var SIMILAR_NAME_NEAR_M = 60;
  var SAME_NAME_NEAR_M = 600;
  var SAME_VENUE_NEAR_M = 40;
  var BUILDING_MAX_AREA_M2 = 6e4;
  var PART_RANK_SHARE = 0.5;
  var FOOTPRINT_SLACK_M = 8;
  var GENERIC = /* @__PURE__ */ new Set([
    "amsterdam",
    "station",
    "centraal",
    "central",
    "kerk",
    "church",
    "museum",
    "hotel",
    "park",
    "plein",
    "square",
    "bridge",
    "brug",
    "house",
    "huis",
    "gebouw",
    "building",
    "market",
    "markt",
    "cafe",
    "bar",
    "restaurant",
    "theater",
    "theatre",
    "school",
    "centrum",
    "centre",
    "center",
    "tower",
    "toren",
    "gate",
    "poort",
    "palace",
    "paleis",
    "stock",
    "exchange",
    "beurs",
    "hall",
    "zaal",
    "hof",
    "oude",
    "nieuwe",
    "old",
    "new",
    "grand",
    "royal",
    "koninklijk",
    "national",
    "nationaal"
  ]);
  var STOP = /* @__PURE__ */ new Set(["van", "de", "der", "den", "het", "the", "of", "and", "en", "in", "op", "aan", "bij", "la", "le", "s", "t", "voor", "met", "over", "naar", "for", "with"]);
  var PLACE_WORDS = /* @__PURE__ */ new Set([
    "weesp",
    "noord",
    "oost",
    "zuid",
    "west",
    "zuidoost",
    "nieuw",
    "jordaan",
    "pijp",
    "ijburg",
    "amstel",
    "amstelveen",
    "diemen",
    "zaandam",
    "haarlem",
    "spaarndam",
    "aalsmeer",
    "duivendrecht",
    "halfweg",
    "landsmeer",
    "zwanenburg",
    "osdorp",
    "slotervaart",
    "bijlmer",
    "watergraafsmeer",
    "centrum",
    "location",
    "locatie"
  ]);
  function nameWords(name) {
    return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['\u2019]s\b/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
  }
  function nameKey(name) {
    return nameWords(name).join(" ");
  }
  function within1Edit(a, b) {
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) {
        i++;
        j++;
        continue;
      }
      if (++edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        i++;
        j++;
      }
    }
    return edits + (a.length - i) + (b.length - j) <= 1;
  }
  function spellingVariants(a, b) {
    const ka = nameKey(a), kb = nameKey(b);
    if (!ka || !kb) return false;
    if (ka === kb) return true;
    const xa = ka.split(" "), xb = kb.split(" ");
    return xa.length === xb.length && xa.some((w) => w.length >= 4) && xa.every((w, i) => w.length >= 4 ? within1Edit(w, xb[i]) : w === xb[i]);
  }
  function similarNames(a, b) {
    const ka = nameKey(a), kb = nameKey(b);
    if (!ka || !kb) return false;
    if (spellingVariants(a, b)) return true;
    const distinctive = (w) => w.length >= 4 && /[a-z]/.test(w) && !GENERIC.has(w) && !STOP.has(w) && !PLACE_WORDS.has(w);
    const wa = ka.split(" ").filter(distinctive), wb = kb.split(" ").filter(distinctive);
    for (const x of wa) for (const y of wb) {
      if (x === y) return true;
      if (x.length >= 7 && y.length >= 7 && within1Edit(x, y)) return true;
    }
    return false;
  }
  var CLASS_ORDER = { destination: 4, landmark: 3, culture: 2, civic: 1, venue: 0 };
  function outranks(a, b) {
    return CLASS_ORDER[a.cls] - CLASS_ORDER[b.cls] || a.rank - b.rank || (a.id < b.id ? 1 : -1);
  }
  function metresPerLng(lat) {
    return 111320 * Math.cos(lat * Math.PI / 180);
  }
  function distanceM(a, b) {
    return Math.hypot((a.lng - b.lng) * metresPerLng((a.lat + b.lat) / 2), (a.lat - b.lat) * 111320);
  }
  function ringContains(ring, lng, lat) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      if (yi > lat !== yj > lat && lng < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  function nearFootprint(geometry, lng, lat, slackM = FOOTPRINT_SLACK_M) {
    if (!geometry) return false;
    const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.type === "MultiPolygon" ? geometry.coordinates : [];
    const k = metresPerLng(lat);
    for (const rings of polygons) {
      const ring = rings?.[0];
      if (!ring || ring.length < 3) continue;
      if (ringContains(ring, lng, lat)) return true;
      for (let i = 0; i + 1 < ring.length; i++) {
        const ax = (ring[i][0] - lng) * k, ay = (ring[i][1] - lat) * 111320;
        const bx = (ring[i + 1][0] - lng) * k, by = (ring[i + 1][1] - lat) * 111320;
        const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
        const t2 = len > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
        if (Math.hypot(ax + t2 * dx, ay + t2 * dy) <= slackM) return true;
      }
    }
    return false;
  }
  function dedupeLabelCandidates(candidates, footprints = /* @__PURE__ */ new Map()) {
    const order = candidates.map((c, i) => ({ c, i })).sort((a, b) => outranks(b.c, a.c) || a.i - b.i);
    const cell = SIMILAR_NAME_NEAR_M, kLng = metresPerLng(52.37);
    const cellOf = (c) => [Math.floor(c.lng * kLng / cell), Math.floor(c.lat * 111320 / cell)];
    const near = /* @__PURE__ */ new Map();
    const byName2 = /* @__PURE__ */ new Map();
    const buildings = [];
    const keep = /* @__PURE__ */ new Set();
    const dropped = [];
    const push = (m, k, v) => {
      const l = m.get(k);
      if (l) l.push(v);
      else m.set(k, [v]);
    };
    for (const { c } of order) {
      let found = null;
      const key = nameKey(c.name);
      for (const w of byName2.get(key) || []) {
        const limit = c.cls === "venue" && w.cls === "venue" ? SAME_VENUE_NEAR_M : SAME_NAME_NEAR_M;
        if (distanceM(w, c) <= limit) {
          found = { w, reason: "same-name" };
          break;
        }
      }
      if (!found && c.cls !== "venue") {
        const [cx2, cy2] = cellOf(c);
        search: for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
          for (const w of near.get(`${cx2 + dx},${cy2 + dy}`) || []) {
            if ((w.cls === "landmark" || c.cls === "landmark") && distanceM(w, c) <= SIMILAR_NAME_NEAR_M && similarNames(w.name, c.name)) {
              found = { w, reason: "similar-name" };
              break search;
            }
          }
        }
      }
      if (!found && c.cls !== "venue") {
        for (const b of buildings) {
          if (c.lng < b.box[0] || c.lng > b.box[2] || c.lat < b.box[1] || c.lat > b.box[3]) continue;
          const part = c.cls === "landmark" && footprints.has(c.id) && c.rank < PART_RANK_SHARE * b.c.rank;
          if (!part && !similarNames(b.c.name, c.name)) continue;
          if (nearFootprint(b.foot, c.lng, c.lat)) {
            found = { w: b.c, reason: part ? "inside-landmark" : "similar-name" };
            break;
          }
        }
      }
      if (found && c.cls !== "destination") {
        dropped.push({ dropped: c, keptId: found.w.id, reason: found.reason });
        continue;
      }
      keep.add(c);
      push(byName2, key, c);
      const [cx, cy] = cellOf(c);
      push(near, `${cx},${cy}`, c);
      const foot = footprints.get(c.id);
      if (foot && c.cls === "landmark") {
        const box2 = footprintBox(foot);
        if (box2 && footprintAreaM2(foot) <= BUILDING_MAX_AREA_M2) {
          const sx = FOOTPRINT_SLACK_M / metresPerLng(c.lat), sy = FOOTPRINT_SLACK_M / 111320;
          buildings.push({ c, foot, box: [box2[0] - sx, box2[1] - sy, box2[2] + sx, box2[3] + sy] });
        }
      }
    }
    return { kept: candidates.filter((c) => keep.has(c)), dropped };
  }
  function footprintBox(geometry) {
    const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.type === "MultiPolygon" ? geometry.coordinates : [];
    let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
    for (const rings of polygons) for (const [x, y] of rings?.[0] || []) {
      if (x < w) w = x;
      if (x > e) e = x;
      if (y < s) s = y;
      if (y > n) n = y;
    }
    return w <= e ? [w, s, e, n] : null;
  }
  function footprintAreaM2(geometry) {
    const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.type === "MultiPolygon" ? geometry.coordinates : [];
    let total = 0;
    for (const rings of polygons) {
      const ring = rings?.[0] || [];
      if (ring.length < 3) continue;
      const k = metresPerLng(ring[0][1]);
      let a = 0;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += ring[j][0] * k * ring[i][1] * 111320 - ring[i][0] * k * ring[j][1] * 111320;
      total += Math.abs(a) / 2;
    }
    return total;
  }

  // src/canalRecall/game/freeRide.ts
  var FREE_RIDE_PATTERN = "free";
  function isFreeRidePattern(pattern) {
    return pattern === FREE_RIDE_PATTERN;
  }
  var FREE_RIDE_MARKER_RADIUS_M = 320;
  var FREE_RIDE_BRIDGE_RADIUS_M = 140;
  var FREE_RIDE_MAX_MARKERS = 6;
  var FREE_RIDE_MAX_BRIDGE_MARKERS = 2;
  var FREE_RIDE_REFRESH_SECONDS = 0.4;
  var FREE_RIDE_LABEL_REACH_M = 450;
  var FREE_RIDE_LABEL_MAX_CHARS = PILL_MAX_CHARS;
  function nearbyPlaces(rider, places, {
    radiusPx,
    bridgeRadiusPx = radiusPx,
    max = FREE_RIDE_MAX_MARKERS,
    maxBridges = FREE_RIDE_MAX_BRIDGE_MARKERS
  }) {
    const within = [];
    for (const place of places) {
      if (!place.name || !Number.isFinite(place.x) || !Number.isFinite(place.y)) continue;
      const distance = Math.hypot(place.x - rider.x, place.y - rider.y);
      const limit = place.kind === "bridge" ? bridgeRadiusPx : radiusPx;
      if (distance > limit) continue;
      within.push({ ...place, distance });
    }
    within.sort((a, b) => a.distance - b.distance || a.key.localeCompare(b.key));
    const names = /* @__PURE__ */ new Set();
    const picked = [];
    let bridges = 0;
    for (const place of within) {
      if (picked.length >= max) break;
      const name = place.name.trim().toLowerCase();
      if (names.has(name)) continue;
      if (place.kind === "bridge") {
        if (bridges >= maxBridges) continue;
        bridges++;
      }
      names.add(name);
      picked.push(place);
    }
    return picked;
  }
  var MARKER_STEM = 14;
  function overlaps(a, b, pad = 0) {
    return a.x - pad < b.x + b.w && a.x + a.w + pad > b.x && a.y - pad < b.y + b.h && a.y + a.h + pad > b.y;
  }
  function layoutMarkers(requests, screen, blocked = []) {
    const placed = [];
    for (const request of requests) {
      if (!Number.isFinite(request.anchorX) || !Number.isFinite(request.anchorY)) continue;
      const box2 = {
        x: request.anchorX - request.width / 2,
        y: request.anchorY - MARKER_STEM - request.height,
        w: request.width,
        h: request.height
      };
      if (box2.x < 4 || box2.y < 4 || box2.x + box2.w > screen.width - 4 || request.anchorY > screen.height - 4) continue;
      if (blocked.some((rect) => overlaps(box2, rect, 4))) continue;
      if (placed.some((other) => overlaps(box2, other.box, 3))) continue;
      placed.push({ ...request, box: box2 });
    }
    return placed;
  }
  var MARKER_STEM_HALF_WIDTH = 8;
  function markerAt(placed, x, y, slop = 6, stem = true) {
    for (let i = placed.length - 1; i >= 0; i--) {
      const { box: box2, anchorX, anchorY } = placed[i];
      const onPlate = x >= box2.x - slop && x <= box2.x + box2.w + slop && y >= box2.y - slop && y <= box2.y + box2.h + slop;
      const onStem = stem && Math.abs(x - anchorX) <= MARKER_STEM_HALF_WIDTH && y >= box2.y + box2.h && y <= anchorY + slop;
      if (onPlate || onStem) return placed[i];
    }
    return null;
  }
  function markerLabel(name, maxChars = FREE_RIDE_LABEL_MAX_CHARS, measure) {
    return fitPillText(name, { maxChars, measure });
  }
  function freeRideTallyKey(opened) {
    if (opened <= 0) return { key: "freeRide.tallyNone", count: 0 };
    if (opened === 1) return { key: "freeRide.tallyOne", count: 1 };
    return { key: "freeRide.tallyMany", count: opened };
  }
  function tapNamesWay(contact, slopPx) {
    if (!contact || !Number.isFinite(contact.dist)) return false;
    const halfWidth = Number.isFinite(contact.width) ? contact.width : 0;
    return contact.dist <= halfWidth + slopPx;
  }
  function secondMarkerIds(landmarks) {
    const candidates = [];
    const footprints = /* @__PURE__ */ new Map();
    for (const landmark of landmarks) {
      const [lng, lat] = landmark.lngLat || [];
      if (!Number.isFinite(lng) || !Number.isFinite(lat)) continue;
      const id = String(landmark.id);
      candidates.push({ id, name: landmark.name, lng, lat, heightM: 0, cls: "landmark", rank: Math.min(999, (landmark.prominenceScore || 0) / 2) });
      const polygon = landmark.geojson?.features?.find((f) => f.geometry?.type === "Polygon")?.geometry;
      if (polygon) footprints.set(id, polygon);
    }
    return new Set(dedupeLabelCandidates(candidates, footprints).dropped.map((d) => d.dropped.id));
  }

  // src/canalRecall/game/freeRideWater.ts
  var DECK_VERTEX_REACH_PX = 60 * 3;
  var DECK_LAND_SEARCH_PX = 12 * 3;
  var DECK_LAND_STEP_PX = 2 * 3;
  function deckPoints(lines, crossing, isWater = () => false, reachPx = DECK_VERTEX_REACH_PX) {
    const out = [];
    const near = (p) => Math.hypot(p.x - crossing.x, p.y - crossing.y) <= reachPx;
    for (const line2 of lines) {
      if (!line2 || line2.length < 2 || !line2.some(near)) continue;
      for (const p of line2) if (near(p)) out.push({ x: p.x, y: p.y });
      for (const [end, prev] of [[line2[0], line2[1]], [line2[line2.length - 1], line2[line2.length - 2]]]) {
        const dx = end.x - prev.x, dy = end.y - prev.y, len = Math.hypot(dx, dy);
        if (!len || !near(end) || !isWater(end.x, end.y)) continue;
        for (let d = DECK_LAND_STEP_PX; d <= DECK_LAND_SEARCH_PX; d += DECK_LAND_STEP_PX) {
          const p = { x: end.x + dx / len * d, y: end.y + dy / len * d };
          if (!isWater(p.x, p.y)) {
            out.push(p);
            break;
          }
        }
      }
    }
    return out;
  }
  var LAND_MARGIN_PX = 3 * 3;
  function withLandMargin(isWater, marginPx = LAND_MARGIN_PX) {
    return (x, y) => {
      if (isWater(x, y)) return true;
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        if (isWater(x + Math.cos(a) * marginPx, y + Math.sin(a) * marginPx)) return true;
      }
      return false;
    };
  }
  var DECK_SETTLE_PX = 12 * 3;
  function bridgeMarkerAnchor(lines, crossing, rider, isWater) {
    if (!isWater) return { x: crossing.x, y: crossing.y };
    const solid = withLandMargin(isWater);
    if (!solid(crossing.x, crossing.y)) return { x: crossing.x, y: crossing.y };
    const deck = deckPoints(lines, crossing, isWater).filter((p) => !isWater(p.x, p.y)).sort((a, b) => Math.hypot(a.x - rider.x, a.y - rider.y) - Math.hypot(b.x - rider.x, b.y - rider.y));
    for (const p of deck) {
      const at = landAnchor(p, isWater, DECK_SETTLE_PX);
      if (at) return at;
    }
    return null;
  }
  var LAND_SEARCH_PX = 40 * 3;
  var LAND_RING_STEP_PX = 3 * 3;
  function landAnchor(point, isWater, maxPx = LAND_SEARCH_PX) {
    if (!isWater) return { x: point.x, y: point.y };
    const solid = withLandMargin(isWater);
    if (!solid(point.x, point.y)) return { x: point.x, y: point.y };
    for (let r = LAND_RING_STEP_PX; r <= maxPx; r += LAND_RING_STEP_PX) {
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2;
        const p = { x: point.x + Math.cos(a) * r, y: point.y + Math.sin(a) * r };
        if (!solid(p.x, p.y)) return p;
      }
    }
    return null;
  }
  function tapOnOpenWater(surfaceHit, groundWater) {
    return !surfaceHit && groundWater;
  }
  function freeRideWayTapAllowed(onWater, boat) {
    return boat ? onWater : !onWater;
  }
  var FACADE_NUDGE_PX = 15 * 3;
  function facadeNudge(point, isWater, inBuilding, maxPx = FACADE_NUDGE_PX) {
    if (!inBuilding || !inBuilding(point.x, point.y)) return { point, inside: false, moved: false };
    const solid = isWater ? withLandMargin(isWater) : () => false;
    for (let r = LAND_RING_STEP_PX; r <= maxPx; r += LAND_RING_STEP_PX) {
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2;
        const p = { x: point.x + Math.cos(a) * r, y: point.y + Math.sin(a) * r };
        if (!inBuilding(p.x, p.y) && !solid(p.x, p.y)) return { point: p, inside: true, moved: true };
      }
    }
    return { point, inside: true, moved: false };
  }

  // src/canalRecall/game/teachingSurface.ts
  function canShowMiniMap(enabled, input2) {
    return enabled && !input2.utilityOpen;
  }
  function canShowPoiLabels(labelsWanted, input2) {
    return labelsWanted && !input2.quizOpen && !input2.promptVisible;
  }

  // src/canalRecall/game/freeRideTrivia.ts
  var STREET_ORIGIN_AFTER_SECONDS = 3;
  var StreetOriginCue = class {
    name = "";
    since = 0;
    told = /* @__PURE__ */ new Set();
    /** The name to explain now, or ''. It stays due until `tell` says its card had its turn. */
    due(name, now) {
      if (name !== this.name) {
        this.name = name;
        this.since = now;
      }
      return name && !this.told.has(name) && now - this.since >= STREET_ORIGIN_AFTER_SECONDS ? name : "";
    }
    tell(name) {
      this.told.add(name);
    }
  };

  // src/canalRecall/bridgeLedeRepair.ts
  var NOT_A_SENTENCE_END = /(?:^|[\s(])(?:[A-Z][a-z]?|[A-Z]\.[A-Z]|Mr|Dr|Ir|St|Prof|ca|nr|no|[A-Z][a-z]*s?z)\.$/;
  function ledeSentences(text) {
    const pieces = text.trim().split(/(?<=[.!?])\s+(?=[A-Z"'“‘(0-9])/u).filter(Boolean);
    const sentences = [];
    for (const piece of pieces) {
      const previous = sentences[sentences.length - 1];
      if (previous !== void 0 && NOT_A_SENTENCE_END.test(previous)) sentences[sentences.length - 1] = `${previous} ${piece}`;
      else sentences.push(piece);
    }
    return sentences;
  }

  // src/canalRecall/facts/factRotation.ts
  var interestOf = (fact) => fact.interest ?? 2;
  var byWorth = (a, b) => (a.rank ?? 99) - (b.rank ?? 99) || interestOf(b) - interestOf(a);
  var RECENT_KIND_MEMORY = 3;
  function factKey(featureId, fact) {
    const normalised = fact.text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
    let hash = 2166136261;
    for (let index2 = 0; index2 < normalised.length; index2++) {
      hash ^= normalised.charCodeAt(index2);
      hash = Math.imul(hash, 16777619);
    }
    return `${featureId}:${(hash >>> 0).toString(36)}`;
  }
  var KIND_APPEAL = {
    surprise: 5,
    naming: 4,
    culture: 3,
    people: 3,
    history: 2,
    design: 1
  };
  function chooseFact(featureId, facts, state) {
    if (!facts.length) return null;
    const scored = facts.map((fact) => {
      const key = factKey(featureId, fact);
      const lastShown = state.history[key];
      const seen = lastShown !== void 0;
      const recency = state.recentKinds.indexOf(fact.kind);
      const kindPenalty = recency < 0 ? 0 : (RECENT_KIND_MEMORY - recency) * 2;
      return {
        fact,
        key,
        seen,
        lastShown: lastShown ?? -1,
        score: (seen ? 0 : 100) + KIND_APPEAL[fact.kind] - kindPenalty
      };
    });
    scored.sort((a, b) => (
      // Unseen first; then among seen, the one shown longest ago; then appeal.
      Number(b.score > 0 && !b.seen) - Number(a.score > 0 && !a.seen) || (a.seen || b.seen ? 0 : byWorth(a.fact, b.fact)) || (a.seen && b.seen ? a.lastShown - b.lastShown : 0) || b.score - a.score
    ));
    const best = scored[0];
    return { fact: best.fact, key: best.key, repeat: best.seen };
  }
  function recordShown(state, choice) {
    const shown = state.shown + 1;
    return {
      history: { ...state.history, [choice.key]: shown },
      shown,
      recentKinds: [choice.fact.kind, ...state.recentKinds].slice(0, RECENT_KIND_MEMORY)
    };
  }
  function expandedFacts(facts, shownText, limit = 3) {
    return facts.filter((fact) => fact.text !== shownText).slice().sort((a, b) => byWorth(a, b) || KIND_APPEAL[b.kind] - KIND_APPEAL[a.kind]).slice(0, limit);
  }
  function pruneHistory(state, maxEntries = 4e3) {
    const entries = Object.entries(state.history);
    if (entries.length <= maxEntries) return state;
    const kept = entries.sort((a, b) => b[1] - a[1]).slice(0, maxEntries);
    return { ...state, history: Object.fromEntries(kept) };
  }

  // src/canalRecall/game/routeKnowledge.ts
  function routeKnowledgeFor(index2, name, type, normalise2) {
    const key = normalise2(name);
    if (type === "bridge") return index2.get(`bridge:${key}`);
    return index2.get(`${type}:${key}`) || index2.get(`${type === "street" ? "water" : "street"}:${key}`);
  }

  // src/canalRecall/game/rideHud.ts
  var NEEDLE_STEP = 4;
  function needleDegrees(screenAngle) {
    if (screenAngle == null || !Number.isFinite(screenAngle)) return null;
    const deg = Math.round((screenAngle * 180 / Math.PI + 90) / NEEDLE_STEP) * NEEDLE_STEP;
    return (deg % 360 + 360) % 360;
  }
  function signSub(name, neighborhood) {
    const plain = (text) => text.normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
    return neighborhood && plain(neighborhood) !== plain(name) ? neighborhood : void 0;
  }
  function rideHudModel(input2) {
    const notes = [];
    if (input2.story && input2.street && !input2.hidden && !input2.lead) notes.push({ id: "story", text: input2.story });
    if (input2.rule) notes.push({ id: "rule", text: input2.rule });
    if (input2.feedback) notes.push({ id: "feedback", text: input2.feedback });
    if (input2.score && input2.attempts > 0) notes.push({ id: "score", text: input2.score });
    const here = input2.hidden ? { name: "", hidden: true, sub: input2.neighborhood || void 0 } : input2.street ? { name: input2.street, sub: signSub(input2.street, input2.neighborhood), reveal: input2.reveal || void 0 } : input2.neighborhood ? { name: input2.neighborhood } : null;
    return { compact: input2.compact, stacked: input2.stacked, ...input2.lead && here && !here.hidden ? { lead: input2.lead } : {}, here, notes, goal: input2.goal };
  }
  function rideHudOn() {
    if (cachedOn === null) {
      try {
        cachedOn = new URLSearchParams(globalThis.location?.search ?? "").get("rideHud") !== "canvas";
      } catch {
        cachedOn = true;
      }
    }
    return cachedOn;
  }
  var cachedOn = null;
  function measureRideCards(canvas, canvasW, canvasH) {
    const root = typeof document === "undefined" ? null : document.querySelector(".ride-hud");
    const box2 = canvas?.getBoundingClientRect();
    if (!root || !box2?.width || !box2.height) return null;
    const sx = canvasW / box2.width, sy = canvasH / box2.height;
    const rectOf = (selector) => {
      const shown = [...root.querySelectorAll(selector)].map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.height);
      if (!shown.length) return null;
      const left = Math.min(...shown.map((r) => r.left)), top2 = Math.min(...shown.map((r) => r.top));
      const right = Math.max(...shown.map((r) => r.right)), bottom = Math.max(...shown.map((r) => r.bottom));
      return { x: (left - box2.left) * sx, y: (top2 - box2.top) * sy, width: (right - left) * sx, height: (bottom - top2) * sy };
    };
    const here = rectOf(".ride-here > *");
    const goal = rectOf(".ride-goal");
    if (here && goal && goal.y > here.y && goal.y + goal.height < here.y + here.height) here.height -= goal.height + 8 * sy;
    return { here: here?.height ?? 0, goal: goal?.height ?? 0, rects: [here, goal].filter((r) => !!r) };
  }

  // src/canalRecall/game/landmarkNotice.ts
  var LEAVE_SECONDS = 20;
  var DEFAULT_NOTICE_CONFIG = {
    exitRadius: 480,
    minSeconds: 6,
    fadeSeconds: 0.8
  };

  // src/canalRecall/game/streetLabelCandidates.ts
  var LABEL_CELL_SIZE = 256;
  var REACH_BUCKET_STEP = 1.25;
  var EMPTY = Object.freeze([]);
  var StreetLabelCandidates = class {
    constructor(cellSize = LABEL_CELL_SIZE) {
      this.cellSize = cellSize;
    }
    labels = null;
    labelCount = -1;
    /** Name -> ascending anchor indices, built once per anchor array. */
    byName = /* @__PURE__ */ new Map();
    names = { set: null, setSize: -1, places: null, placesSize: -1 };
    /** Ascending indices of every anchor whose name could pass the knowledge test. */
    named = new Int32Array(0);
    namedVersion = 0;
    cellKey = "";
    cell = EMPTY;
    /** Rebuilds of the per-cell list, for tests and the profiler. */
    rebuilds = 0;
    /**
     * The anchors `drawLabels` must test this frame: every anchor that could pass
     * both `|x - cx| <= reach && |y - cy| <= reach` and the knowledge test, in
     * the order of `labels`.
     */
    candidates(labels, knowledge, cx, cy, reach) {
      if (!labels || !labels.length) return EMPTY;
      const { mapLabelNames, knownPlaces } = knowledge;
      if (!mapLabelNames.size && !knownPlaces.size) return EMPTY;
      if (labels !== this.labels || labels.length !== this.labelCount) this.indexLabels(labels);
      this.refreshNamed(mapLabelNames, knownPlaces);
      if (!this.named.length) return EMPTY;
      const size = this.cellSize;
      const ix = Math.floor(cx / size), iy = Math.floor(cy / size);
      const bucket = reachBucket(reach);
      const key = `${this.namedVersion}:${ix}:${iy}:${bucket}`;
      if (key !== this.cellKey) {
        this.cellKey = key;
        this.cell = this.collect(ix, iy, bucket);
        this.rebuilds++;
      }
      return this.cell;
    }
    indexLabels(labels) {
      this.labels = labels;
      this.labelCount = labels.length;
      this.byName = /* @__PURE__ */ new Map();
      for (let i = 0; i < labels.length; i++) {
        const text = labels[i].text;
        const list2 = this.byName.get(text);
        if (list2) list2.push(i);
        else this.byName.set(text, [i]);
      }
      this.names = { set: null, setSize: -1, places: null, placesSize: -1 };
      this.cellKey = "";
    }
    refreshNamed(set, places) {
      const n = this.names;
      if (n.set === set && n.setSize === set.size && n.places === places && n.placesSize === places.size) return;
      this.names = { set, setSize: set.size, places, placesSize: places.size };
      const picked = [];
      for (const name of set) {
        const list2 = this.byName.get(name);
        if (list2) for (const i of list2) picked.push(i);
      }
      for (const name of places.keys()) {
        if (set.has(name)) continue;
        const list2 = this.byName.get(name);
        if (list2) for (const i of list2) picked.push(i);
      }
      this.named = Int32Array.from(picked).sort();
      this.namedVersion++;
      this.cellKey = "";
    }
    collect(ix, iy, reach) {
      const labels = this.labels;
      const half = this.cellSize / 2;
      const mx = (ix + 0.5) * this.cellSize, my = (iy + 0.5) * this.cellSize;
      const r = reach + half;
      const out = [];
      for (const i of this.named) {
        const label = labels[i];
        if (Math.abs(label.x - mx) <= r && Math.abs(label.y - my) <= r) out.push(label);
      }
      return out;
    }
  };
  function reachBucket(reach) {
    if (!(reach > 0)) return 0;
    const b = REACH_BUCKET_STEP ** Math.ceil(Math.log(reach) / Math.log(REACH_BUCKET_STEP));
    return b >= reach ? b : b * REACH_BUCKET_STEP;
  }

  // src/canalRecall/labels/labelSteep.ts
  var STEEP_LINE_MAX_DEG = 55;
  function steepLineCapFromQuery(search) {
    const raw = new URLSearchParams(search || "").get("labelSteep");
    if (raw === null || raw.trim() === "") return STEEP_LINE_MAX_DEG;
    if (raw === "0" || raw === "off" || raw === "false") return null;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 20 && n <= 89 ? n : STEEP_LINE_MAX_DEG;
  }
  function screenTiltDeg(angle) {
    return Math.abs(Math.atan(Math.tan(angle))) * 180 / Math.PI;
  }
  function tooSteep(angle, capDeg) {
    return capDeg !== null && Number.isFinite(angle) && screenTiltDeg(angle) > capDeg;
  }

  // src/canalRecall/labels/labelFade.ts
  var LABEL_FADE_MS = 300;
  var LABEL_HOLD_MS = 250;
  var LabelFade = class {
    constructor(fadeMs = LABEL_FADE_MS, holdMs = LABEL_HOLD_MS) {
      this.fadeMs = fadeMs;
      this.holdMs = holdMs;
    }
    states = /* @__PURE__ */ new Map();
    now = 0;
    dt = 0;
    frameNo = 0;
    begin(nowMs) {
      this.dt = this.now ? Math.max(0, Math.min(100, nowMs - this.now)) : 16;
      this.now = nowMs;
      this.frameNo++;
    }
    /** Alpha the label had at the end of the last frame (0 when not shown). */
    alpha(key) {
      return this.states.get(key)?.alpha ?? 0;
    }
    /** True while the label is placed: shown, or held after losing its place. */
    placed(key) {
      const s = this.states.get(key);
      return !!s && s.alpha > 0 && this.now - s.wantedAt <= this.holdMs;
    }
    /**
     * This frame's alpha for `key`. `shown`: the label won its place this
     * frame. Returns 0 when it should not be drawn. A label that lost its place
     * but is within its hold returns its alpha unchanged and stays `placed`.
     */
    want(key, shown, options = {}) {
      let s = this.states.get(key);
      if (!s) {
        if (!shown) return 0;
        s = { alpha: 0, seen: this.now, wantedAt: this.now, frame: 0 };
        this.states.set(key, s);
      }
      if (s.frame === this.frameNo) return s.alpha;
      s.frame = this.frameNo;
      const step = this.fadeMs > 0 ? this.dt / this.fadeMs : 1;
      if (shown) {
        s.wantedAt = this.now;
        s.alpha = Math.min(1, s.alpha + step);
      } else if (!options.noHold && this.now - s.wantedAt <= this.holdMs) {
        if (s.alpha < 1) s.alpha = Math.min(1, s.alpha + step);
      } else {
        s.alpha = Math.max(0, s.alpha - step);
        if (s.alpha === 0) {
          this.states.delete(key);
          return 0;
        }
      }
      return s.alpha;
    }
    /** Forget a label at once (a spoiler, a label that no longer exists). */
    drop(key) {
      this.states.delete(key);
    }
    /** Labels with state not considered this frame. */
    leftovers() {
      const out = [];
      for (const [key, s] of this.states) if (s.frame !== this.frameNo) out.push(key);
      return out;
    }
    /** `items` with the ones placed last frame first (stable otherwise): placement hysteresis. */
    order(items) {
      if (!this.states.size) return items;
      const first = [], rest = [];
      for (const item of items) (this.states.has(item) ? first : rest).push(item);
      return first.length ? first.concat(rest) : items;
    }
    get size() {
      return this.states.size;
    }
  };
  var DIRECTION_STEP = 24;
  var UPRIGHT_SLACK = 12 * Math.PI / 180;
  function uprightAngle(angle) {
    let a = Math.atan2(Math.sin(angle), Math.cos(angle));
    if (a > Math.PI / 2) a -= Math.PI;
    else if (a <= -Math.PI / 2) a += Math.PI;
    return a;
  }
  function screenTextAngle(project, x, y, worldAngle, previous) {
    const c = Math.cos(worldAngle) * DIRECTION_STEP, s = Math.sin(worldAngle) * DIRECTION_STEP;
    const a = project(x - c, y - s), b = project(x + c, y + s);
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (!Number.isFinite(len) || len < 1e-3) return null;
    let angle = uprightAngle(Math.atan2(dy, dx));
    if (previous != null && Number.isFinite(previous) && Math.abs(Math.abs(angle) - Math.PI / 2) < UPRIGHT_SLACK) {
      const flipped = angle > 0 ? angle - Math.PI : angle + Math.PI;
      const d = (p, q) => Math.abs(Math.atan2(Math.sin(p - q), Math.cos(p - q)));
      if (d(flipped, previous) < d(angle, previous)) angle = flipped;
    }
    return { angle, scale: len / (2 * DIRECTION_STEP) };
  }
  var StreetLabelPlacement = class {
    fade = new LabelFade();
    angles = /* @__PURE__ */ new WeakMap();
    /**
     * Pitched views: names steeper than this on screen are not drawn (labelSteep.ts; null: any angle, the flat map
     * views and `?labelSteep=0`). Set by the presentation each frame.
     */
    maxTiltDeg = null;
    /** True when a name at this upright screen angle stands too steep to draw under `maxTiltDeg`. */
    steep(angle) {
      return tooSteep(angle, this.maxTiltDeg);
    }
    /** Upright screen angle of `label`'s street, and px per world px along it. */
    place(camera, label) {
      const prev = this.angles.get(label);
      const hit = screenTextAngle((x, y) => camera.worldToScreen(x, y), label.x, label.y, label.angle, prev);
      const out = hit ?? { angle: prev ?? uprightAngle(label.angle - (camera.rotation || 0)), scale: 1 };
      this.angles.set(label, out.angle);
      return out;
    }
  };

  // src/canalRecall/featureFlags.ts
  var FREE_RIDE_COLLECTION_DEFAULT = false;
  function queryFlag(search, name, fallback) {
    const match = new RegExp(`[?&]${name}=([^&#]*)`).exec(search || "");
    if (!match) return fallback;
    const value = match[1].toLowerCase();
    if (value === "1" || value === "true" || value === "on") return true;
    if (value === "0" || value === "false" || value === "off") return false;
    return fallback;
  }
  function freeRideCollectionEnabled(search) {
    return queryFlag(search, "collection", FREE_RIDE_COLLECTION_DEFAULT);
  }

  // src/canalRecall/game/freeRideCollection.ts
  var COLLECTION_STORAGE_KEY = "canalRecall.freeRideCollection.v1";
  var CHECKLIST_MAX_PLACES = 9;
  var CHECKLIST_MIN_PLACES = 2;
  var TOKEN_RADIUS_M = 320;
  var TOKEN_RIDE_THROUGH_M = 22;
  var TOKEN_NEAR_PX = 22;
  var TOKEN_FAR_PX = 12;
  var TOKEN_MAX_PX = 24;
  var FADE_NEAR_M = 110;
  var FADE_FAR_M = 320;
  var FADE_FLOOR = 0.35;
  var CORRIDOR_AHEAD_M = 70;
  var CORRIDOR_HALF_WIDTH_PX = 30;
  function buildChecklists(places, hoodOf, { max = CHECKLIST_MAX_PLACES, min = CHECKLIST_MIN_PLACES } = {}) {
    const byHood = /* @__PURE__ */ new Map();
    const seen = /* @__PURE__ */ new Set();
    for (const place of places) {
      if (!place.key || seen.has(place.key)) continue;
      const hood = hoodOf(place);
      if (!hood) continue;
      seen.add(place.key);
      const list2 = byHood.get(hood);
      if (list2) list2.push(place);
      else byHood.set(hood, [place]);
    }
    const out = /* @__PURE__ */ new Map();
    for (const [hood, list2] of byHood) {
      if (list2.length < min) continue;
      list2.sort((a, b) => (b.prominence ?? 0) - (a.prominence ?? 0) || a.key.localeCompare(b.key));
      out.set(hood, { hood, places: list2.slice(0, max) });
    }
    return out;
  }
  function checklistProgress(list2, opened) {
    if (!list2 || !list2.places.length) return null;
    const remaining = list2.places.filter((place) => !opened.has(place.key)).map((place) => place.key);
    const total = list2.places.length;
    return { opened: total - remaining.length, total, done: remaining.length === 0, remaining };
  }
  var norm = (text) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
  var ENGLISH = {
    count: (opened, total) => `${opened} of ${total} places`,
    done: (total) => `all ${total} places`
  };
  function checklistLine(hood, progress, { underQuestion = "", copy = ENGLISH } = {}) {
    const hidden = !!underQuestion && norm(underQuestion) === norm(hood);
    const name = hidden ? "" : hood;
    const count = progress.done ? copy.done(progress.total) : copy.count(progress.opened, progress.total);
    return { hood: name, count, text: name ? `${name} \xB7 ${count}` : count };
  }
  function emptyCollection() {
    return { opened: [], stamps: [] };
  }
  function readCollection(store) {
    try {
      const raw = store?.getItem(COLLECTION_STORAGE_KEY);
      if (!raw) return emptyCollection();
      const parsed2 = JSON.parse(raw);
      return {
        opened: Array.isArray(parsed2.opened) ? parsed2.opened.map(String) : [],
        stamps: Array.isArray(parsed2.stamps) ? parsed2.stamps.filter((s) => s && typeof s.hood === "string").map((s) => ({ hood: s.hood, at: String(s.at || "") })) : []
      };
    } catch {
      return emptyCollection();
    }
  }
  function saveCollection(store, state) {
    try {
      store?.setItem(COLLECTION_STORAGE_KEY, JSON.stringify(state));
    } catch {
    }
  }
  function noteOpened(state, key) {
    if (!key || state.opened.includes(key)) return state;
    return { ...state, opened: [...state.opened, key] };
  }
  function stampIfComplete(state, passport, hood, progress, today) {
    if (!hood || !progress?.done || state.stamps.some((s) => s.hood === hood)) {
      return { state, passport, fresh: false };
    }
    const stamped = passport.stamped.includes(hood) ? passport.stamped : [...passport.stamped, hood].sort();
    return {
      state: { ...state, stamps: [...state.stamps, { hood, at: today }] },
      passport: { ...passport, stamped },
      fresh: true
    };
  }
  function pickTokenPlace(rider, candidates, opened, { radius, prefer }) {
    let best = null;
    let bestScore = Infinity;
    for (const place of candidates) {
      if (opened.has(place.key) || !Number.isFinite(place.x) || !Number.isFinite(place.y)) continue;
      const distance = Math.hypot(place.x - rider.x, place.y - rider.y);
      if (distance > radius) continue;
      const score = prefer?.has(place.key) ? distance / 2 : distance;
      if (score < bestScore || score === bestScore && best && place.key < best.key) {
        best = { ...place, distance };
        bestScore = score;
      }
    }
    return best;
  }
  function ridesThrough(rider, place, throughPx) {
    return !!place && Math.hypot(place.x - rider.x, place.y - rider.y) <= throughPx;
  }
  var smooth = (t2) => {
    const c = Math.max(0, Math.min(1, t2));
    return c * c * (3 - 2 * c);
  };
  function farness(distanceM2) {
    if (!Number.isFinite(distanceM2)) return 1;
    return smooth((distanceM2 - FADE_NEAR_M) / (FADE_FAR_M - FADE_NEAR_M));
  }
  function distanceAlpha(distanceM2) {
    return 1 - (1 - FADE_FLOOR) * farness(distanceM2);
  }
  function tokenSizePx(distanceM2) {
    const size = TOKEN_NEAR_PX + (TOKEN_FAR_PX - TOKEN_NEAR_PX) * farness(distanceM2);
    return Math.min(TOKEN_MAX_PX, Math.max(TOKEN_FAR_PX, size));
  }
  function segmentDistance(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const t2 = len2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2)) : 0;
    return Math.hypot(p.x - (a.x + dx * t2), p.y - (a.y + dy * t2));
  }
  function overCorridor(at, radius, corridor) {
    if (!corridor || !corridor.path.length) return false;
    const reach = corridor.halfWidth + radius;
    if (corridor.path.length === 1) return Math.hypot(at.x - corridor.path[0].x, at.y - corridor.path[0].y) <= reach;
    for (let i = 1; i < corridor.path.length; i++) {
      if (segmentDistance(at, corridor.path[i - 1], corridor.path[i]) <= reach) return true;
    }
    return false;
  }
  function corridorAhead(rider, aheadPx, steps = 4) {
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const d = aheadPx * i / steps;
      out.push({ x: rider.x + Math.cos(rider.angle) * d, y: rider.y + Math.sin(rider.angle) * d });
    }
    return out;
  }
  function collectionEnabled(search) {
    return freeRideCollectionEnabled(search);
  }

  // src/canalRecall/game/freeRideCollectionDraw.ts
  function drawDiscoveryToken(ctx, x, y, size, alpha) {
    if (!(size > 0) || !(alpha > 0)) return;
    const r = size / 2;
    ctx.save();
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.shadowColor = "rgba(31,28,23,0.3)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = enamelTheme.copper;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = "transparent";
    const face = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r * 0.8);
    face.addColorStop(0, enamelTheme.enamelBright);
    face.addColorStop(1, enamelTheme.enamelDeep);
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fbf8f2";
    const s = r * 0.42;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 - Math.PI / 2;
      const len = i % 2 === 0 ? s : s * 0.38;
      const px = x + Math.cos(a) * len, py = y + Math.sin(a) * len;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = Math.max(0.75, r * 0.12);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.78, Math.PI * 1.1, Math.PI * 1.55);
    ctx.stroke();
    ctx.restore();
  }
  function drawCollectedToken(ctx, x, y, size, t2) {
    if (!(t2 >= 0 && t2 < 1)) return;
    const flip = Math.cos(t2 * Math.PI * 2);
    ctx.save();
    ctx.translate(x, y - t2 * 10);
    ctx.scale(Math.max(0.08, Math.abs(flip)), 1);
    if (flip >= 0) drawDiscoveryToken(ctx, 0, 0, size, 1 - t2);
    else {
      ctx.globalAlpha = 1 - t2;
      ctx.fillStyle = enamelTheme.copperHi;
      ctx.beginPath();
      ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = enamelTheme.copperDeep;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  // src/canalRecall/game/placeBuurt.ts
  var PLACE_AT_SLACK_M = 30;
  var PLACE_AT_MAX_M = 120;
  function buurtAt(hoods, x, y) {
    return neighborhoodAt(hoods, x, y)?.name ?? null;
  }
  function placeReach(roadDistance, pxPerMeter) {
    const max = PLACE_AT_MAX_M * pxPerMeter;
    if (roadDistance == null || !Number.isFinite(roadDistance)) return max;
    return Math.min(max, roadDistance + PLACE_AT_SLACK_M * pxPerMeter);
  }

  // src/canalRecall/game/sessionCounters.ts
  function holder() {
    return typeof globalThis === "undefined" ? null : globalThis;
  }
  function sessionCounters() {
    const h = holder();
    if (!h) return {};
    return h.__canalRecallSession ||= {};
  }
  function bumpSessionCounter(name, by = 1) {
    const counters = sessionCounters();
    counters[name] = (counters[name] || 0) + by;
    return counters[name];
  }

  // src/canalRecall/game/fpsPinCull.ts
  var PIN_SIGHT_TTL_MS = 250;
  var cached2 = null;
  function fpsPinCullOn(search) {
    if (search !== void 0) return new URLSearchParams(search).get("fpsPinCull") !== "0";
    if (cached2 === null) {
      try {
        cached2 = new URLSearchParams(globalThis.location?.search ?? "").get("fpsPinCull") !== "0";
      } catch {
        cached2 = true;
      }
    }
    return cached2;
  }
  var PinSightCache = class {
    constructor(ttlMs = PIN_SIGHT_TTL_MS) {
      this.ttlMs = ttlMs;
    }
    verdicts = /* @__PURE__ */ new Map();
    /** Whether the pin at (x, y) is hidden behind a building, asking `test` at most once a TTL per key. */
    hidden(key, x, y, now, test) {
      const v = this.verdicts.get(key);
      if (v && now - v.at < this.ttlMs && v.x === x && v.y === y) return v.hidden;
      const hidden = test(key, x, y);
      if (hidden === null) {
        this.verdicts.delete(key);
        return false;
      }
      this.verdicts.set(key, { hidden, at: now, x, y });
      return hidden;
    }
    /** Leaving first person: the next entry tests afresh. */
    clear() {
      this.verdicts.clear();
    }
  };
  function fpsPinShown(opts) {
    if (!opts.fps || !opts.on || !opts.test) return true;
    return !opts.cache.hidden(opts.key, opts.x, opts.y, opts.now, opts.test);
  }

  // src/canalRecall/game/freeRideRuntime.ts
  var WAY_TAP_SLOP_PX = 15;
  var NO_PLACES = /* @__PURE__ */ new Map();
  var COLLECT_FLIP_MS = 600;
  var CHECKLIST_COPY = {
    count: (opened, total) => t("freeRide.checklist", { opened, total }),
    done: (total) => t("freeRide.checklistDone", { total })
  };
  var STAMP_MOMENT_SECONDS = 6;
  var GameFreeRideRuntime = class {
    /** Start or end Free Ride to match the ride just set up. `_setupRace`
     *  calls this last, after the route, labels and spoilers are in place. */
    _syncFreeRide() {
      if (isFreeRidePattern(this.routePattern)) this._beginFreeRide();
      else this._endFreeRide();
    }
    _beginFreeRide() {
      this.freeRide = true;
      this.routePath = [];
      this._liveRoutePath = null;
      this.quizCurrentName = "";
      this.quizFeedback = "";
      const map = this.vectorMap;
      map.setSpoilersSuspended?.(true);
      if (!this._freeRideRestore) this._freeRideRestore = { labels: !!map._labelsVisible };
      map.setLabelsVisible?.(true);
      map.setRoute(null, this.osmLoader, false);
      map.setStreetHighlights(this.track, this.osmLoader, /* @__PURE__ */ new Set(), "", -1, null, false);
      this.track.hideStartTag = true;
      this._freeRidePlaces = null;
      this._freeRidePlacesFrom = null;
      this._freeRideNearby = [];
      this._freeRideMarkers = [];
      this._freeRideRefresh = 0;
      this._freeRideOpened = /* @__PURE__ */ new Set();
      this._freeRideOriginCue = null;
      this._freeRideCollection = null;
      if (this._freeRideLists) this._freeRideLists.reach = void 0;
      if (collectionEnabled(typeof location === "undefined" ? "" : location.search)) {
        const state = readCollection(typeof localStorage === "undefined" ? null : localStorage);
        this._freeRideCollection = {
          state,
          opened: new Set(state.opened),
          token: null,
          tokenScreen: null,
          tokenHidden: null,
          corridor: null,
          stampMoment: null,
          stampPostcard: null,
          collected: null
        };
      }
    }
    /** Back to the quiz rules: spoiler screening and the player's own label
     *  setting return. Safe to call when no free ride is running. */
    _endFreeRide() {
      const restore = this._freeRideRestore;
      if (!this.freeRide && !restore) return;
      this.freeRide = false;
      this._freeRideMarkers = [];
      this._freeRideNearby = [];
      this._freeRideCollection = null;
      const map = this.vectorMap;
      map?.setSpoilersSuspended?.(false);
      if (restore && !restore.labels) map?.setLabelsVisible?.(false);
      this._freeRideRestore = null;
      if (this.track) this.track.hideStartTag = false;
    }
    /** Every street and canal name is labelled in Free Ride. The anchors are
     *  indexed once per network and only those near the camera are tested. */
    _freeRideLabelCandidates() {
      const labels = this.track?.labels;
      let cache = this._freeRideLabels;
      if (!cache || cache.labels !== labels) {
        cache = this._freeRideLabels = {
          labels,
          names: new Set((labels || []).map((label) => label.text)),
          index: new StreetLabelCandidates()
        };
      }
      const knowledge = { mapLabelNames: cache.names, knownPlaces: NO_PLACES };
      const index2 = cache.index;
      const maxReach = FREE_RIDE_LABEL_REACH_M * PIXELS_PER_METER;
      return (anchors, cx, cy, reach) => index2.candidates(anchors, knowledge, cx, cy, Math.min(reach, maxReach));
    }
    /** Landmarks with something to say, and every named bridge crossing. */
    _freeRideCatalog() {
      const from = this._freeRidePlacesFrom;
      if (this._freeRidePlaces && from && from.landmarks === this.landmarks && from.bridges === this.bridges) {
        return this._freeRidePlaces;
      }
      const places = [];
      const worth = (this.landmarks || []).filter((landmark) => isWorthACard(landmark));
      const second = secondMarkerIds(worth);
      for (const landmark of worth) {
        if (second.has(String(landmark.id))) continue;
        places.push({ key: landmark.id, kind: "landmark", name: landmark.name, x: landmark.x, y: landmark.y, prominence: landmark.prominenceScore });
      }
      for (const bridge of this.bridges || []) {
        const name = bridge.displayName || bridge.name;
        for (const crossing of bridge.crossings || []) {
          places.push({ key: `bridge:${bridge.id}`, kind: "bridge", name, x: crossing.x, y: crossing.y });
        }
      }
      this._freeRidePlaces = places;
      this._freeRidePlacesFrom = { landmarks: this.landmarks, bridges: this.bridges };
      return places;
    }
    _updateFreeRide(dt) {
      if (!this.freeRide || !this.player) return;
      const collection = this._freeRideCollection;
      if (collection?.token && this.state === GameState.RACING && !collection.opened.has(collection.token.key) && ridesThrough(this.player, collection.token, TOKEN_RIDE_THROUGH_M * PIXELS_PER_METER) && this._landmarkNotice?.id !== collection.token.key) {
        if (this.viewport?.mode === "compact") {
          const token = collection.token;
          collection.collected = { x: token.x, y: token.y, at: performance.now() };
          this._noteFreeRideOpened(token.key);
          collection.token = null;
        } else {
          this._openFreeRideLandmark(collection.token.key);
          collection.token = null;
        }
      }
      this._freeRideRefresh = (this._freeRideRefresh ?? 0) - dt;
      if (this._freeRideRefresh > 0) return;
      this._freeRideRefresh = FREE_RIDE_REFRESH_SECONDS;
      const catalog = this._freeRideCatalog();
      const byId = this._freeRideLandmarksById();
      this._freeRideNearby = this._freeRideOnLand(nearbyPlaces(this.player, catalog, {
        radiusPx: FREE_RIDE_MARKER_RADIUS_M * PIXELS_PER_METER,
        bridgeRadiusPx: FREE_RIDE_BRIDGE_RADIUS_M * PIXELS_PER_METER
      }));
      if (collection) {
        const list2 = this._freeRideChecklist(this.currentNeighborhood);
        const progress = checklistProgress(list2, collection.opened);
        collection.token = pickTokenPlace(this.player, catalog.filter((place) => place.kind === "landmark"), collection.opened, {
          radius: TOKEN_RADIUS_M * PIXELS_PER_METER,
          prefer: new Set(progress?.remaining ?? [])
        });
        if (collection.token) this._ensureLandmarkImage(byId.get(String(collection.token.key)) ?? null);
      }
      for (const place of this._freeRideNearby) {
        if (place.kind !== "landmark") continue;
        this._ensureLandmarkImage(byId.get(String(place.key)) ?? null);
      }
    }
    /** The plaque's line in place of the score: the current neighbourhood's
     *  checklist when it has one ("3 of 9 places"; the plaque names the
     *  neighbourhood on the line above), else the places opened this ride. */
    _freeRideTally() {
      const collection = this._freeRideCollection;
      if (collection) {
        const moment = collection.stampMoment;
        if (moment && moment.until > performance.now()) return t("freeRide.stamped");
        const progress = this._freeRideChecklistProgress(this.currentNeighborhood);
        if (progress) return checklistLine(this.currentNeighborhood, progress, { underQuestion: this.quizCurrentName, copy: CHECKLIST_COPY }).count;
      }
      const { key, count } = freeRideTallyKey(this._freeRideOpened?.size ?? 0);
      return t(key, { count });
    }
    /** Every neighbourhood's checklist, built once per catalogue and boundary set
     *  (with the collection off too: the plaque's place anchors read it). */
    _freeRideChecklists() {
      const collection = this._freeRideLists ||= { lists: null, listsFrom: null, hoodOfKey: /* @__PURE__ */ new Map() };
      const places = this._freeRideCatalog();
      const from = collection.listsFrom;
      if (collection.lists && from && from.places === places && from.neighborhoods === this.neighborhoods) return collection.lists;
      const landmarks = places.filter((place) => place.kind === "landmark");
      const byId = new Map((this.landmarks || []).map((landmark) => [String(landmark.id), landmark]));
      const lists = buildChecklists(landmarks, (place) => {
        const lngLat = byId.get(String(place.key))?.lngLat;
        const centre = lngLat ? this._toWorld?.(lngLat[1], lngLat[0]) : null;
        return buurtAt(this.neighborhoods || [], centre?.x ?? place.x, centre?.y ?? place.y);
      });
      collection.lists = lists;
      collection.listsFrom = { places, neighborhoods: this.neighborhoods };
      collection.hoodOfKey = /* @__PURE__ */ new Map();
      for (const list2 of lists.values()) for (const place of list2.places) collection.hoodOfKey.set(place.key, list2.hood);
      return lists;
    }
    /** The checklist places near a point, as anchors for the plaque's buurt
     *  (placeBuurt.ts): while the rider stands at a place, the plaque names the
     *  buurt whose checklist holds it. Empty outside Free Ride; kept with the
     *  collection off (F1, #311: the placeBuurt rule stays). */
    _freeRidePlaceAnchors(x, y) {
      if (!this.freeRide) return [];
      const lists = this._freeRideChecklists();
      const collection = this._freeRideLists;
      if (!lists || !collection) return [];
      const max = PLACE_AT_MAX_M * PIXELS_PER_METER;
      const reaches = collection.reach ||= /* @__PURE__ */ new Map();
      const anchors = [];
      for (const list2 of lists.values()) {
        for (const place of list2.places) {
          if (Math.abs(place.x - x) > max || Math.abs(place.y - y) > max) continue;
          let reach = reaches.get(place.key);
          if (reach === void 0) {
            const road = this.track?.getNearestRoad?.(place.x, place.y);
            reach = placeReach(road?.dist ?? null, PIXELS_PER_METER);
            if (road) reaches.set(place.key, reach);
          }
          anchors.push({ x: place.x, y: place.y, hood: list2.hood, reach });
        }
      }
      return anchors;
    }
    _freeRideChecklist(hood) {
      if (!hood) return null;
      return this._freeRideChecklists()?.get(hood) ?? null;
    }
    _freeRideChecklistProgress(hood) {
      const collection = this._freeRideCollection;
      if (!collection) return null;
      return checklistProgress(this._freeRideChecklist(hood), collection.opened);
    }
    _freeRideCollectionOn() {
      return !!this.freeRide && !!this._freeRideCollection;
    }
    _freeRideTakeStampPostcard(hood) {
      const collection = this._freeRideCollection;
      if (!this.freeRide || !collection || collection.stampPostcard !== hood) return false;
      collection.stampPostcard = null;
      return true;
    }
    _freeRideStampWaiting(hood) {
      return !!hood && !!this.freeRide && this._freeRideCollection?.stampPostcard === hood;
    }
    /** The postcard's checklist caption for a neighbourhood, or '' (no list, or the collection is off). */
    _freeRideChecklistCaption(hood) {
      if (!this.freeRide) return "";
      const progress = this._freeRideChecklistProgress(hood);
      return progress ? checklistLine(hood, progress, { underQuestion: this.quizCurrentName, copy: CHECKLIST_COPY }).count : "";
    }
    /** The current neighbourhood's unopened places, for the radar, and the
     *  coin's place whenever the coin is not drawn in frame: off screen, over
     *  the corridor or under the HUD, the radar carries its bearing (#286; on a
     *  phone the coin was off screen at 6 of 7 stops, ride review #280). */
    _freeRideRadarPlaces() {
      const collection = this._freeRideCollection;
      if (!this.freeRide || !collection) return [];
      const list2 = this._freeRideChecklist(this.currentNeighborhood);
      const places = list2 ? list2.places.filter((place) => !collection.opened.has(place.key)) : [];
      const token = collection.token;
      if (token && !collection.tokenScreen && !collection.opened.has(token.key) && !places.some((place) => Math.hypot(place.x - token.x, place.y - token.y) < 1)) places.push({ x: token.x, y: token.y });
      return places;
    }
    /** Draw the markers, nearest first, keeping off the HUD, the open card and
     *  the vehicle. Their boxes are the tap targets until the next frame. */
    _renderFreeRideMarkers() {
      this._freeRideMarkers = [];
      const fade = this._freeRideMarkerFade ||= new LabelFade();
      const last = this._freeRideMarkerLast ||= /* @__PURE__ */ new Map();
      fade.begin(performance.now());
      const nearby = this._freeRideNearby;
      if (!this.freeRide || !this.player) {
        for (const key of fade.leftovers()) fade.drop(key);
        return;
      }
      const ctx = this.ctx;
      const { hudSurface: surface, plateTheme: plateTheme2 } = window.CanalRecallUi;
      const compact = this.viewport?.mode === "compact";
      const height = compact ? 28 : 24;
      const font = `600 ${compact ? 15 : 14}px ${plateTheme2.font}`;
      ctx.save();
      ctx.font = font;
      const requests = [];
      const map = this.vectorMap, loader = this.osmLoader;
      const fps = !!map?.fpsActive?.();
      const sight = this._freeRidePinSight ||= new PinSightCache();
      if (!fps) sight.clear();
      const sightTest = fps && map?.pinSightBlocked && loader ? (key, x, y) => map.pinSightBlocked(key, x, y, loader) : null;
      const now = performance.now();
      for (const place of nearby || []) {
        if (this.quizPromptName && (place.name === this.quizPromptName || this.quizWithheldNames?.includes(place.name))) continue;
        if (this.landmarkApproachWithheld?.includes(place.name)) continue;
        const at = this.camera.worldToScreen(place.x, place.y);
        if (hidesOffView(at)) continue;
        if (!fpsPinShown({ fps, on: fpsPinCullOn(), key: place.key, x: place.inside?.x ?? place.x, y: place.inside?.y ?? place.y, now, cache: sight, test: sightTest })) continue;
        const label = markerLabel(place.name, void 0, (text) => ctx.measureText(text).width);
        const width = Math.ceil(ctx.measureText(label).width) + 18;
        requests.push({ key: place.key, kind: place.kind, label, anchorX: at.x, anchorY: at.y, width, height });
        last.set(place.key, { x: place.x, y: place.y, label, kind: place.kind, width, height });
      }
      requests.sort((a, b) => Number(fade.alpha(b.key) > 0) - Number(fade.alpha(a.key) > 0));
      const layout = this._hudRects();
      const rect = (r) => r && r.width > 0 && r.height > 0 ? { x: r.x, y: r.y, w: r.width, h: r.height } : null;
      const vehicle = this.camera.worldToScreen(this.player.x, this.player.y);
      const blocked = [
        rect(layout.recall),
        rect(layout.compass),
        this.showMiniMap ? rect(layout.minimap) : null,
        layout.dpad ? rect(layout.dpad.bounds) : null,
        this._landmarkCardBounds,
        { x: vehicle.x - 28, y: vehicle.y - 40, w: 56, h: 60 }
      ].filter((r) => !!r);
      const activeId = this._landmarkNotice?.id || "";
      if (compact) requests.sort((a, b) => Number(b.key === activeId) - Number(a.key === activeId));
      const placed = layoutMarkers(requests, { width: CANVAS_W, height: CANVAS_H }, blocked).slice(0, compact ? 1 : void 0);
      const collection = this._freeRideCollection;
      const distanceOf = new Map((nearby || []).map((place) => [place.key, place.distance / PIXELS_PER_METER]));
      const far = (key) => distanceAlpha(distanceOf.get(key) ?? Infinity);
      const draw = (key, kind, label, anchorX, anchorY, box2, rawAlpha) => {
        const alpha = rawAlpha * (activeId === key ? 1 : far(key));
        const active = activeId === key || kind === "bridge" && this._landmarkNotice?.name === nearby?.find((p) => p.key === key)?.name;
        ctx.strokeStyle = surface.ink;
        ctx.globalAlpha = 0.55 * alpha;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(anchorX, box2.y + box2.h);
        ctx.lineTo(anchorX, anchorY);
        ctx.stroke();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = surface.ink;
        ctx.beginPath();
        ctx.arc(anchorX, anchorY, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowColor = surface.shadow;
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 1;
        ctx.fillStyle = active ? surface.ink : surface.cardSolid;
        roundRect(ctx, box2.x, box2.y, box2.w, box2.h, 4);
        ctx.fill();
        ctx.shadowColor = "transparent";
        ctx.strokeStyle = active ? surface.ink : surface.border;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = active ? surface.cardSolid : surface.ink;
        ctx.font = font;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, box2.x + box2.w / 2, box2.y + box2.h / 2 + 0.5);
        ctx.globalAlpha = 1;
      };
      const shown = /* @__PURE__ */ new Set();
      for (const marker of placed) {
        shown.add(marker.key);
        const request = requests.find((r) => r.key === marker.key);
        draw(marker.key, request.kind, request.label, marker.anchorX, marker.anchorY, marker.box, fade.want(marker.key, true));
      }
      const fading = (key, anchorX, anchorY, item, noHold) => {
        const alpha = fade.want(key, false, { noHold });
        if (alpha <= 0) return;
        const box2 = { x: anchorX - item.width / 2, y: anchorY - MARKER_STEM - item.height, w: item.width, h: item.height };
        draw(key, item.kind, item.label, anchorX, anchorY, box2, alpha);
      };
      for (const request of requests) if (!shown.has(request.key)) fading(request.key, request.anchorX, request.anchorY, request, false);
      for (const key of fade.leftovers()) {
        const item = last.get(key);
        if (!item) {
          fade.drop(key);
          continue;
        }
        const at = this.camera.worldToScreen(item.x, item.y);
        if (hidesOffView(at)) {
          fade.drop(key);
          continue;
        }
        fading(key, at.x, at.y, item, true);
      }
      ctx.restore();
      this._freeRideMarkers = placed;
      if (collection) this._renderFreeRideToken(blocked);
    }
    /** The discovery token on the landmark that carries it: smaller and
     *  fainter with distance, never over the corridor ahead or a HUD card. */
    _renderFreeRideToken(blocked) {
      const collection = this._freeRideCollection;
      if (!collection || !this.player) return;
      collection.tokenScreen = null;
      collection.tokenHidden = null;
      const shownWidth = this._canvasCssWidth?.() || this.canvas.getBoundingClientRect().width;
      const collected = collection.collected;
      if (collected) {
        const t2 = (performance.now() - collected.at) / COLLECT_FLIP_MS;
        if (t2 >= 1) collection.collected = null;
        else {
          const at2 = this.camera.worldToScreen(collected.x, collected.y);
          const size2 = TOKEN_NEAR_PX / Math.max(0.01, shownWidth / CANVAS_W);
          if (!hidesOffView(at2)) drawCollectedToken(this.ctx, at2.x, at2.y, size2, t2);
        }
      }
      const vehicle = this.camera.worldToScreen(this.player.x, this.player.y);
      collection.corridor = {
        path: [vehicle, ...corridorAhead(this.player, CORRIDOR_AHEAD_M * PIXELS_PER_METER).slice(1).map((point) => this.camera.worldToScreen(point.x, point.y))],
        halfWidth: CORRIDOR_HALF_WIDTH_PX
      };
      const token = collection.token;
      if (!token || collection.opened.has(token.key)) return;
      const live = Math.hypot(token.x - this.player.x, token.y - this.player.y) / PIXELS_PER_METER;
      const cssPerCanvas = shownWidth > 0 ? shownWidth / CANVAS_W : 1;
      const size = tokenSizePx(live) / cssPerCanvas;
      const alpha = distanceAlpha(live);
      const at = this.camera.worldToScreen(token.x, token.y);
      const r = size / 2;
      if (hidesOffView(at) || !Number.isFinite(at.x) || at.x < r || at.y < r || at.x > CANVAS_W - r || at.y > CANVAS_H - r) {
        collection.tokenHidden = "offscreen";
        return;
      }
      if (overCorridor(at, r, collection.corridor)) {
        collection.tokenHidden = "corridor";
        return;
      }
      if (blocked.some((b) => at.x + r > b.x && at.x - r < b.x + b.w && at.y + r > b.y && at.y - r < b.y + b.h)) {
        collection.tokenHidden = "hud";
        return;
      }
      collection.tokenHidden = null;
      drawDiscoveryToken(this.ctx, at.x, at.y, size, alpha);
      collection.tokenScreen = { key: token.key, x: at.x, y: at.y, size, alpha };
    }
    /** The engine's water test (water.json), or null before the water index is up. */
    _freeRideIsWater() {
      const map = this.vectorMap;
      if (!map?.isWater || !this.osmLoader) return null;
      return (x, y) => map.isWater(x, y, this.osmLoader);
    }
    _freeRideLandmarksById() {
      const list2 = this.landmarks || [];
      const c = this._freeRideLandmarkIndex;
      if (c && c.list === list2 && c.len === list2.length) return c.map;
      const map = /* @__PURE__ */ new Map(), own = /* @__PURE__ */ new Map();
      for (const landmark of list2) {
        const id = String(landmark.id);
        map.set(id, landmark);
        if (Number.isFinite(landmark.ownX) && Number.isFinite(landmark.ownY)) own.set(id, { x: landmark.ownX, y: landmark.ownY });
      }
      this._freeRideLandmarkIndex = { list: list2, len: list2.length, map, own };
      return map;
    }
    _freeRideBridgesByKey() {
      const list2 = this.bridges || [];
      const c = this._freeRideBridgeIndex;
      if (c && c.list === list2 && c.len === list2.length) return c.map;
      const map = /* @__PURE__ */ new Map();
      for (const bridge of list2) map.set(`bridge:${bridge.id}`, bridge);
      this._freeRideBridgeIndex = { list: list2, len: list2.length, map };
      return map;
    }
    /** Marker anchors off open water (lane S2, #314): a bridge on its deck where it reaches land at the end nearer the
     *  rider, a landmark whose point lies in a canal on the nearest quay; a place with no land in reach gets no marker. */
    _freeRideOnLand(nearby) {
      const isWater = this._freeRideIsWater();
      if (!this.player) return nearby;
      let fast = this._fastFreeRide;
      if (fast === void 0) {
        try {
          fast = new URLSearchParams(window.location?.search ?? "").get("fastFreeRide") !== "0";
        } catch {
          fast = true;
        }
        this._fastFreeRide = fast;
      }
      this._freeRideLandmarksById();
      const own = this._freeRideLandmarkIndex.own;
      const bridgesByKey = this._freeRideBridgesByKey();
      const map = this.vectorMap;
      const inFootprint = map?.isFootprint && this.osmLoader ? (x, y) => map.isFootprint(x, y, this.osmLoader) : null;
      const residentRef = map?._completeCity?.residentFeatures?.() ?? null;
      const envToken = `${isWater ? 1 : 0}|${inFootprint ? 1 : 0}|${residentRef ? residentRef.length : -1}`;
      let anchorCache = this._freeRideAnchorCache;
      if (!fast) anchorCache = void 0;
      else if (!anchorCache || anchorCache.token !== envToken || anchorCache.ref !== residentRef) {
        anchorCache = { token: envToken, ref: residentRef, entries: /* @__PURE__ */ new Map() };
        this._freeRideAnchorCache = anchorCache;
      }
      const out = [];
      for (const placed of nearby) {
        if (placed.kind === "landmark" && anchorCache) {
          const key = String(placed.key);
          let cached3 = anchorCache.entries.get(key);
          if (cached3 === void 0) {
            const ownPoint2 = own.get(key);
            const place2 = ownPoint2 ? { ...placed, x: ownPoint2.x, y: ownPoint2.y } : placed;
            const at2 = landAnchor(place2, isWater);
            if (!at2) cached3 = null;
            else {
              const final2 = ownPoint2 && inFootprint ? facadeNudge(at2, isWater, inFootprint).point : at2;
              cached3 = { final: final2, ...final2 !== at2 ? { inside: { x: at2.x, y: at2.y } } : {} };
            }
            anchorCache.entries.set(key, cached3);
          }
          if (!cached3) continue;
          out.push(cached3.final.x === placed.x && cached3.final.y === placed.y && !cached3.inside ? placed : { ...placed, x: cached3.final.x, y: cached3.final.y, ...cached3.inside ? { inside: cached3.inside } : {} });
          continue;
        }
        const ownPoint = placed.kind === "landmark" ? own.get(String(placed.key)) : void 0;
        const place = ownPoint ? { ...placed, x: ownPoint.x, y: ownPoint.y } : placed;
        const bridge = place.kind === "bridge" ? bridgesByKey.get(place.key) ?? null : null;
        const at = bridge ? bridgeMarkerAnchor(bridge.lines, place, this.player, isWater) : landAnchor(place, isWater);
        if (!at) continue;
        const final = ownPoint && inFootprint ? facadeNudge(at, isWater, inFootprint).point : at;
        out.push(final.x === placed.x && final.y === placed.y ? placed : { ...place, x: final.x, y: final.y, ...final !== at ? { inside: { x: at.x, y: at.y } } : {} });
      }
      return out;
    }
    /** The marker under a canvas point, for the hover cursor. */
    _freeRideMarkerAt(x, y) {
      return this.freeRide ? markerAt(this._freeRideMarkers || [], x, y) : null;
    }
    /**
     * A tap in Free Ride: a marker opens its place; otherwise the building
     * under the tap answers as it does in every mode; failing that, the street
     * or canal under the tap is named, with its origin card where there is one.
     * Returns true when something opened.
     */
    _freeRideClick(x, y, clientX, clientY) {
      const onWater = this._freeRideTapOnWater(clientX, clientY);
      const token = this._freeRideCollection?.tokenScreen;
      if (token && Math.hypot(x - token.x, y - token.y) <= token.size / 2 + (onWater ? 0 : 10)) return this._openFreeRideLandmark(token.key);
      const marker = this.freeRide ? markerAt(this._freeRideMarkers || [], x, y, onWater ? 0 : 6, !onWater) : null;
      if (marker) return this._openFreeRidePlace(marker.key);
      const before = this._landmarkNotice;
      if (!onWater) this._inspectBuildingAt(clientX, clientY);
      if (this._landmarkNotice && this._landmarkNotice !== before) {
        this._noteFreeRideOpened(this._landmarkNotice.id);
        return true;
      }
      if (!freeRideWayTapAllowed(onWater, isBoat(this.travelMode))) return false;
      return this._openFreeRideWayAt(clientX, clientY);
    }
    /** True when the tap lands on open water: nothing drawn (building, model, label) over a ground point that is water. */
    _freeRideTapOnWater(clientX, clientY) {
      const isWater = this._freeRideIsWater();
      const rect = this.canvas.getBoundingClientRect();
      const world = isWater ? this.vectorMap.screenToWorld?.(clientX - rect.left, clientY - rect.top, rect, this.osmLoader) : null;
      if (!isWater || !world || !isWater(world.x, world.y)) return false;
      return tapOnOpenWater(this.vectorMap.inspectBuilding(clientX - rect.left, clientY - rect.top, rect), true);
    }
    /** Open a landmark's card by id (the token's place need not have a marker). */
    _openFreeRideLandmark(key) {
      const landmark = this.landmarks.find((l) => l.id === key);
      if (!landmark) return false;
      this.quizFeedback = "";
      this._showLandmarkNotice(landmark, { kind: "sticky" }, "click");
      this.vectorMap.setActiveLandmark(landmark);
      this._noteFreeRideOpened(key);
      return true;
    }
    _openFreeRidePlace(key) {
      const place = this._freeRideNearby?.find((p) => p.key === key);
      if (!place) return false;
      this.quizFeedback = "";
      if (place.kind === "landmark") {
        const landmark = this.landmarks.find((l) => l.id === key);
        if (!landmark) return false;
        this._showLandmarkNotice(landmark, { kind: "sticky" }, "click");
        this.vectorMap.setActiveLandmark(landmark);
        this._noteFreeRideOpened(key);
        return true;
      }
      const bridge = this.bridges.find((b) => `bridge:${b.id}` === key);
      if (!bridge) return false;
      if (this._openKnowledgeCard(bridge.name, "bridge")) {
        this._noteFreeRideOpened(key);
        return true;
      }
      this._showLandmarkNotice({
        id: key,
        name: place.name,
        type: "bridge",
        detail: bridge.detail || "",
        wikipediaUrl: bridge.wikipediaUrl || ""
      }, { kind: "sticky" }, "click");
      this._noteFreeRideOpened(key);
      return true;
    }
    /** The street or canal under a tap, named; its origin card when the
     *  extract has one. False when the tap is not on a way. */
    _openFreeRideWayAt(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const world = this.vectorMap.screenToWorld?.(clientX - rect.left, clientY - rect.top, rect, this.osmLoader);
      if (!world || !this.track) return false;
      const contact = this.track.getNearestRoad(world.x, world.y);
      if (!contact || !tapNamesWay(contact, WAY_TAP_SLOP_PX)) return false;
      const name = this.track.segments[contact.segIdx]?.name || "";
      if (!name) return false;
      const type = isBoat(this.travelMode) ? "water" : "street";
      if (!this._openKnowledgeCard(name, type)) {
        this._showLandmarkNotice({ id: `free-way:${name}`, name, type: type === "water" ? "waterway" : "street" }, { kind: "sticky" }, "click");
      }
      this._noteFreeRideOpened(this._landmarkNotice?.id || name);
      return true;
    }
    /** What is known of the street on the sign besides its name's origin, which stands under the sign, when no place in view has the card (freeRideTrivia.ts). */
    _freeRideStreetOrigin() {
      if (this._rideTextReady === false) return;
      const cue = this._freeRideOriginCue ||= new StreetOriginCue();
      const name = cue.due(this._lastPlaqueName || "", this.raceTime);
      if (!name) return;
      const before = this._landmarkNotice;
      cue.tell(name);
      const type = isBoat(this.travelMode) ? "water" : "street";
      if (!routeKnowledgeFor(this.streetKnowledge, name, type, (value) => this._normaliseCanalName(value))) return;
      this._showStreetKnowledge(name, type, true, rideHudOn());
      if (this._landmarkNotice !== before) this._lastDriveByAt = this.raceTime;
    }
    /** Open the shipped origin/register card for a name, even if it was shown
     *  earlier this ride (a tap is a request, not a drive-by). */
    _openKnowledgeCard(name, type) {
      const before = this._landmarkNotice;
      this._seenStreetKnowledge = /* @__PURE__ */ new Set();
      this._showStreetKnowledge(name, type, true);
      const opened = !!this._landmarkNotice && this._landmarkNotice !== before;
      if (opened) {
        this._landmarkNoticeSource = "click";
        this._landmarkNoticeState.elapsed = DEFAULT_NOTICE_CONFIG.fadeSeconds;
        this._landmarkNoticeAlpha = 1;
      }
      return opened;
    }
    _noteFreeRideOpened(id) {
      const ride = this._freeRideOpened ||= /* @__PURE__ */ new Set();
      if (!id || ride.has(id)) return;
      ride.add(id);
      bumpSessionCounter("placesOpened");
      const collection = this._freeRideCollection;
      if (!collection || collection.opened.has(id)) return;
      collection.opened.add(id);
      collection.state = noteOpened(collection.state, id);
      const store = typeof localStorage === "undefined" ? null : localStorage;
      this._freeRideChecklists();
      const hood = this._freeRideLists?.hoodOfKey.get(id);
      if (hood) {
        const progress = this._freeRideChecklistProgress(hood);
        const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
        const stamped = stampIfComplete(collection.state, store ? readPassport(store) : { stamped: [] }, hood, progress, today);
        if (stamped.fresh) {
          collection.state = stamped.state;
          if (store) savePassport(store, stamped.passport);
          bumpSessionCounter("stampsEarned");
          collection.stampMoment = { hood, until: performance.now() + STAMP_MOMENT_SECONDS * 1e3 };
          collection.stampPostcard = hood;
          this._postcardPending = hood;
        }
      }
      saveCollection(store, collection.state);
    }
  };
  function installFreeRide(target) {
    for (const name of Object.getOwnPropertyNames(GameFreeRideRuntime.prototype)) {
      if (name === "constructor") continue;
      Object.defineProperty(target.prototype, name, Object.getOwnPropertyDescriptor(GameFreeRideRuntime.prototype, name));
    }
  }

  // src/canalRecall/game/poiNotability.ts
  var HERITAGE_RIJKSMONUMENT = "Q916333";
  var HERITAGE_UNESCO = "Q9259";
  var A_LIST = [
    { name: "Rijksmuseum", wikidata: ["Q190804"] },
    { name: "Van Gogh Museum", wikidata: ["Q224124"] },
    { name: "Stedelijk Museum", aliases: ["Stedelijk Museum Amsterdam"], wikidata: ["Q924335", "Q42175133"] },
    { name: "Anne Frank Huis", aliases: ["Anne Frank House"], wikidata: ["Q165366"] },
    { name: "Westerkerk", wikidata: ["Q1130722"] },
    { name: "Koninklijk Paleis", aliases: ["Royal Palace", "Paleis op de Dam", "Royal Palace of Amsterdam"], wikidata: ["Q1056152"] },
    { name: "Nieuwe Kerk", aliases: ["Nieuwe Kerk Amsterdam"], wikidata: ["Q1419675"] },
    { name: "Oude Kerk", aliases: ["Oude Kerk Amsterdam"], wikidata: ["Q623558"] },
    { name: "Concertgebouw", aliases: ["Royal Concertgebouw", "Koninklijk Concertgebouw"], wikidata: ["Q849957"] },
    { name: "Amsterdam Centraal", aliases: ["Central Station", "Amsterdam Centraal Station"], wikidata: ["Q50719"] },
    { name: "Magere Brug", aliases: ["Skinny Bridge", "Skinny bridge"], wikidata: ["Q1344400"] },
    { name: "Munttoren", aliases: ["Mint Tower", "Munt Tower"], wikidata: ["Q1429748"] },
    { name: "De Waag", aliases: ["Waag", "Weigh House"], wikidata: ["Q2466999"] },
    { name: "Begijnhof", wikidata: ["Q1629214"] },
    { name: "Homomonument", wikidata: ["Q51411"] },
    { name: "Rembrandthuis", aliases: ["Rembrandt House", "Museum Het Rembrandthuis", "Rembrandt House Museum"], wikidata: ["Q277316"] },
    { name: "Portugese Synagoge", aliases: ["Portuguese Synagogue"], wikidata: ["Q1853707"] },
    { name: "Joods Museum", aliases: ["Jewish Museum", "Jewish Historical Museum", "Joods Historisch Museum"], wikidata: ["Q702726"] },
    { name: "Het Scheepvaartmuseum", aliases: ["National Maritime Museum", "Scheepvaartmuseum", "Nederlands Scheepvaartmuseum"], wikidata: ["Q1616123"] },
    { name: "NEMO", aliases: ["NEMO Science Museum", "Nemo"], wikidata: ["Q1422000"] },
    { name: "EYE Filmmuseum", aliases: ["Eye Filmmuseum", "EYE Film Institute"], wikidata: ["Q1538389"] },
    { name: "A'DAM Toren", aliases: ["A'DAM Tower", "Adam Tower", "ADAM Tower"], wikidata: ["Q21185268"] },
    { name: "Artis", aliases: ["Natura Artis Magistra", "Artis Zoo"], wikidata: ["Q713124"] },
    { name: "Hortus Botanicus", aliases: ["Hortus Botanicus Amsterdam", "Botanical Garden Amsterdam"], wikidata: ["Q2475752"] },
    { name: "Koninklijk Theater Carr\xE9", aliases: ["Royal Theater Carr\xE9", "Theater Carr\xE9", "Carr\xE9"], wikidata: ["Q1106490"] },
    { name: "Tuschinski", aliases: ["Path\xE9 Tuschinski", "Tuschinski Theater", "Path\xE9 Tuschinski Cinema"], wikidata: ["Q599272"] },
    { name: "Bloemenmarkt", aliases: ["Flower Market"], wikidata: ["Q643079"] },
    { name: "Schreierstoren", aliases: ["Schreierstoren"], wikidata: ["Q610402"] },
    { name: "Montelbaanstoren", wikidata: ["Q1946061"] },
    { name: "Westergasfabriek", wikidata: ["Q4848627"] },
    { name: "Albert Cuypmarkt", aliases: ["Albert Cuyp Market"], wikidata: ["Q1322408"] },
    { name: "Heineken Experience", aliases: ["Heineken Experience Amsterdam"], wikidata: ["Q2087161"] },
    { name: "Hermitage", aliases: ["H'ART Museum", "Hermitage Amsterdam", "H ART Museum"], wikidata: ["Q2509774", "Q1350009"] },
    { name: "Amstel Hotel", wikidata: ["Q1780741"] },
    { name: "Stopera", aliases: ["Muziektheater", "Dutch National Opera & Ballet", "Opera & Ballet", "Nationale Opera & Ballet"], wikidata: ["Q1587736", "Q1138851", "Q1325514"] },
    { name: "Sint-Nicolaasbasiliek", aliases: ["Basilica of Saint Nicholas", "Basiliek van de Heilige Nicolaas", "Co-kathedrale Basiliek van Sint Nicolaas"], wikidata: ["Q1350750"] },
    { name: "De Krijtberg", aliases: ["Krijtberg", "Sint-Franciscus Xaveriuskerk"], wikidata: ["Q1180056"] },
    { name: "Zuiderkerk", wikidata: ["Q228629"] },
    { name: "Noorderkerk", wikidata: ["Q613854"] },
    { name: "Vondelpark", wikidata: ["Q2279698"] },
    { name: "Nationaal Monument", aliases: ["National Monument", "National Monument on Dam Square", "Dam Square", "Nationaal Monument op de Dam"], wikidata: ["Q473851"] },
    { name: "Leidseplein", wikidata: ["Q501445", "Q1409805"] },
    { name: "Rembrandtplein", wikidata: ["Q613678"] },
    { name: "Museumplein", wikidata: ["Q2172631", "Q639321"] },
    { name: "Stadsschouwburg", aliases: ["Stadsschouwburg Amsterdam", "Internationaal Theater Amsterdam"], wikidata: ["Q1817103"] },
    { name: "Bijbels Museum", aliases: ["Biblical Museum", "Bible Museum"], wikidata: ["Q2111026", "Q2919762"] },
    { name: "Wereldmuseum Amsterdam", aliases: ["Tropenmuseum", "Wereldmuseum"], wikidata: ["Q1131589"] },
    { name: "Hollandsche Schouwburg", wikidata: ["Q2206529"] },
    { name: "Nationaal Holocaust Namenmonument", aliases: ["Holocaust Namenmonument", "National Holocaust Names Monument"], wikidata: ["Q66023853"] },
    { name: "De Dokwerker", aliases: ["Dokwerker"], wikidata: ["Q1179838"] },
    { name: "Ons' Lieve Heer op Solder", aliases: ["Our Lord in the Attic", "Museum Ons' Lieve Heer op Solder"], wikidata: ["Q493160"] },
    { name: "Amsterdam Museum", wikidata: ["Q1820897"] },
    { name: "Moco", aliases: ["Moco Museum"], wikidata: ["Q26832671"] },
    { name: "FOAM", aliases: ["Foam", "Fotografiemuseum Amsterdam"], wikidata: ["Q5422840"] },
    { name: "Huis Bartolotti", aliases: ["Bartolotti House"], wikidata: ["Q2205055"] },
    { name: "Scheepvaarthuis", aliases: ["Shipping House"], wikidata: ["Q2078885"] },
    { name: "Beurs van Berlage", aliases: ["Berlage's Stock Market", "Berlage Beurs"], wikidata: ["Q851200"] },
    { name: "Centrale Bibliotheek", aliases: ["OBA", "Amsterdam Public Library Oosterdok", "Openbare Bibliotheek Amsterdam", "Centrale Bibliotheek OBA"], wikidata: ["Q50413436"] }
  ];
  var A_LIST_BY_NAME = /* @__PURE__ */ new Map();
  var A_LIST_BY_WIKIDATA = /* @__PURE__ */ new Map();
  for (const entry of A_LIST) {
    for (const name of [entry.name, ...entry.aliases ?? []]) {
      A_LIST_BY_NAME.set(normaliseAnswer(name), entry);
    }
    for (const qid of entry.wikidata ?? []) A_LIST_BY_WIKIDATA.set(qid, entry);
  }
  function isAList(poi) {
    if (poi.wikidata && A_LIST_BY_WIKIDATA.has(poi.wikidata)) return true;
    return A_LIST_BY_NAME.has(normaliseAnswer(poi.name || ""));
  }
  var A_LIST_BOOST = 8;
  var MANUAL_TIEBREAK = 0.05;
  var HERITAGE_RIJKSMONUMENT_BONUS = 2;
  var HERITAGE_UNESCO_BONUS = 3;
  var MUSEUM_QIDS = /* @__PURE__ */ new Set(["Q33506", "Q207694", "Q17431399"]);
  var ZOO_QIDS = /* @__PURE__ */ new Set(["Q43501"]);
  var PLACE_OF_WORSHIP_QIDS = /* @__PURE__ */ new Set(["Q16970", "Q1370598", "Q32815", "Q34627"]);
  var ARTWORK_QIDS = /* @__PURE__ */ new Set(["Q838948", "Q179700", "Q860861"]);
  var MEMORIAL_QIDS = /* @__PURE__ */ new Set(["Q5003624", "Q4989906"]);
  var ATTRACTION_QIDS = /* @__PURE__ */ new Set(["Q570116"]);
  function tagKind(poi) {
    const tourism = poi.tourism ?? (poi.type === "museum" ? "museum" : void 0);
    if (tourism) {
      if (tourism === "museum") return "museum";
      if (tourism === "attraction") return "attraction";
      if (tourism === "viewpoint") return "viewpoint";
      if (tourism === "zoo") return "zoo";
      if (tourism === "artwork") return "artwork";
    }
    if (poi.amenity === "place_of_worship") return "place_of_worship";
    if (poi.historic === "memorial") return "memorial";
    const inst = poi.wikidataInstanceOf ?? [];
    if (inst.some((qid) => MUSEUM_QIDS.has(qid))) return "museum";
    if (inst.some((qid) => ZOO_QIDS.has(qid))) return "zoo";
    if (inst.some((qid) => PLACE_OF_WORSHIP_QIDS.has(qid))) return "place_of_worship";
    if (inst.some((qid) => ARTWORK_QIDS.has(qid))) return "artwork";
    if (inst.some((qid) => MEMORIAL_QIDS.has(qid))) return "memorial";
    if (inst.some((qid) => ATTRACTION_QIDS.has(qid))) return "attraction";
    return null;
  }
  function tagWeight(poi) {
    switch (tagKind(poi)) {
      case "museum":
      case "attraction":
      case "viewpoint":
      case "zoo":
        return 1.5;
      case "artwork":
      case "memorial":
        return 0.8;
      case "place_of_worship": {
        const notable = isAList(poi) || (poi.heritage?.includes(HERITAGE_RIJKSMONUMENT) ?? false);
        return notable ? 0 : -1.5;
      }
      default:
        return 0;
    }
  }
  function heritageBonus(heritage) {
    if (!heritage?.length) return 0;
    if (heritage.includes(HERITAGE_UNESCO)) return HERITAGE_UNESCO_BONUS;
    if (heritage.includes(HERITAGE_RIJKSMONUMENT)) return HERITAGE_RIJKSMONUMENT_BONUS;
    return 0;
  }
  function notabilityScore(poi) {
    const sitelinks = Math.log2((poi.sitelinks ?? 0) + 1);
    const pageviews = poi.pageviews60d == null ? 0 : Math.log10(poi.pageviews60d + 1);
    return sitelinks + pageviews + heritageBonus(poi.heritage) + tagWeight(poi) + (isAList(poi) ? A_LIST_BOOST : 0) + (poi.manualPoi ? MANUAL_TIEBREAK : 0);
  }
  var NOTABILITY_TEMPERATURE = 3;
  function notabilityWeight(score, temperature = NOTABILITY_TEMPERATURE) {
    return Math.exp(score / temperature);
  }

  // src/canalRecall/game/surprisePick.ts
  var ROUTE_POI_MAX_PAIR_KM = 6;
  var HOME_MIN_TRIP_KM = 0.2;
  var SURPRISE_MIN_PAIR_KM = HOME_MIN_TRIP_KM;
  function kmBetween(a, b) {
    const latKm = (a.lat - b.lat) * 111.32;
    const lngKm = (a.lng - b.lng) * 111.32 * Math.cos(a.lat * Math.PI / 180);
    return Math.hypot(latKm, lngKm);
  }
  var FAMOUS_TIER_SCORE = 8;
  var TAIL_FLOOR = 0.02;
  var FAMOUS_ENOUGH = 8;
  function tailFloorFor(candidates) {
    let famous = 0;
    for (const poi of candidates) if (notabilityScore(poi) >= FAMOUS_TIER_SCORE) famous += 1;
    return Math.max(TAIL_FLOOR, 1 - famous / FAMOUS_ENOUGH);
  }
  var TAIL_AREA_KM = 2;
  var TAIL_OPEN_KNOWN = 40;
  var TAIL_MASTERED_MIN = 0.45;
  function tailOpenness(origin, samples) {
    if (!origin || !samples.length) return 0;
    let known = 0;
    for (const sample of samples) {
      if (sample.mastery >= TAIL_MASTERED_MIN && kmBetween(sample, origin) <= TAIL_AREA_KM) known += 1;
    }
    return Math.min(1, known / TAIL_OPEN_KNOWN);
  }
  var BARE_TAIL_SCORE = 4;
  function fameTierFactor(poi, openness = 0, floor = TAIL_FLOOR, score = notabilityScore(poi)) {
    if (score >= FAMOUS_TIER_SCORE) return 1;
    const base = score < BARE_TAIL_SCORE ? TAIL_FLOOR : floor;
    return base + (1 - base) * Math.max(0, Math.min(1, openness));
  }
  function destinationWeight(poi, openness = 0, floor = TAIL_FLOOR) {
    const score = notabilityScore(poi);
    return notabilityWeight(score) * fameTierFactor(poi, openness, floor, score);
  }
  var randomUnit = () => Math.random();
  function pickWeighted(entries, chooseUnit) {
    const positive = entries.filter((entry) => entry.weight > 0);
    if (positive.length === 0) return null;
    const total = positive.reduce((sum, entry) => sum + entry.weight, 0);
    let tick = chooseUnit() * total;
    for (const entry of positive) {
      tick -= entry.weight;
      if (tick <= 0) return entry.item;
    }
    return positive[positive.length - 1]?.item ?? null;
  }
  function pickDestinationNear(pois, from, chooseUnit = randomUnit, alsoExcludeId = null, samples = []) {
    const candidates = pois.filter((poi) => poi.id !== from.id && poi.id !== alsoExcludeId);
    if (candidates.length === 0) return null;
    const inRange = candidates.filter((poi) => kmBetween(poi, from) <= ROUTE_POI_MAX_PAIR_KM);
    const pool = inRange.length > 0 ? inRange : candidates;
    const openness = tailOpenness(from, samples);
    const floor = tailFloorFor(pool);
    const scored = pool.map((poi) => ({
      item: poi,
      weight: destinationWeight(poi, openness, floor)
    }));
    const pick3 = pickWeighted(scored, chooseUnit);
    if (!pick3 || kmBetween(pick3, from) >= SURPRISE_MIN_PAIR_KM) return pick3;
    const apart = scored.filter((entry) => kmBetween(entry.item, from) >= SURPRISE_MIN_PAIR_KM);
    return apart.length ? pickWeighted(apart, chooseUnit) ?? pick3 : pick3;
  }

  // src/canalRecall/landmarks/surveyedLandmarks.json
  var surveyedLandmarks_default = /* @__PURE__ */ JSON.parse(`[{"id":"westerkerk","name":"Westerkerk","author":"City of Amsterdam, Geo en Vastgoedinformatie","warehouseId":"11e419e09f0c9a7e270fcd68188626b2","landmarkId":"extract_landmarks_1692085215","landmarkName":"Westerkerk","address":"Prinsengracht 277, Amsterdam","anchor":[4.88396309426941,52.374553951618516],"footprint":{"centre":[4.8839111908456285,52.37456267500661],"headingDegrees":92.95334409606835,"lengthMetres":60.46473582847,"widthMetres":43.35976262783471},"anchorToLandmarkMetres":29.8},{"id":"stadhuis","name":"Stadhuis (City hall)","author":"City of Amsterdam, Geo en Vastgoedinformatie","warehouseId":"5995fd7a0e7fa47d99c802e874695f6b","landmarkId":"extract_landmarks_1919682395","landmarkName":"Dutch National Opera & Ballet","address":"Waterlooplein 28, Amsterdam","anchor":[4.900961341213284,52.367703988914265],"footprint":null,"anchorToLandmarkMetres":35.1},{"id":"oude-kerk","name":"Oude Kerk (Old Church)","author":"City of Amsterdam, Geo en Vastgoedinformatie","warehouseId":"5ec8bf3fa426e5d622fc8389905f949e","landmarkId":"extract_landmarks_1522513904","landmarkName":"Old Church","address":"Oudekerksplein 23, Amsterdam","anchor":[4.898107149173812,52.37429820721874],"footprint":{"centre":[4.898073280113648,52.37435793355251],"headingDegrees":86.59811535561408,"lengthMetres":81.88802279426366,"widthMetres":64.00195512396668},"anchorToLandmarkMetres":25.3},{"id":"centraal-station","name":"Centraal station","author":"City of Amsterdam, Geo en Vastgoedinformatie","warehouseId":"6e8629eaefa7ab9f4e5ba763a187284e","landmarkId":"extract_landmarks_332626598","landmarkName":"Cuypersgebouw","address":"Stationsplein","anchor":[4.9000903650085235,52.378838075868146],"footprint":{"centre":[4.899750668752946,52.37855998792934],"headingDegrees":120.65330083236796,"lengthMetres":244.34798071019168,"widthMetres":30.916412054875813},"anchorToLandmarkMetres":44.1},{"id":"national-monument-on-the-dam","name":"National Monument on the Dam","author":"City of Amsterdam, Geo en Vastgoedinformatie","warehouseId":"80385c387986217491e131c17526634a","landmarkId":"extract_landmarks_720777797","landmarkName":"National Monument","address":"Dam, Amsterdam","anchor":[4.8936960138168075,52.37278222735422],"footprint":{"centre":[4.8936883137407685,52.37282184707071],"headingDegrees":176.47702002174162,"lengthMetres":34.53751303400255,"widthMetres":34.522229825201435},"anchorToLandmarkMetres":20.6},{"id":"nemo","name":"NEMO","author":"City of Amsterdam, Geo en Vastgoedinformatie","warehouseId":"a2a1d7c7726cb7e065a54e9dd3ee74f","landmarkId":"extract_landmarks_1875483593","landmarkName":"Nemo","address":"Oosterdok 2, Amsterdam","anchor":[4.912047425587275,52.37396981022394],"footprint":null,"anchorToLandmarkMetres":13.7},{"id":"rijksmuseum","name":"Rijksmuseum","author":"City of Amsterdam, Geo en Vastgoedinformatie","warehouseId":"a57b8c559152b7851aeb638739e9b807","landmarkId":"extract_landmarks_512243549","landmarkName":"Rijksmuseum","address":"Jan Luijkenstraat 1, Amsterdam","anchor":[4.885146056364321,52.35975292731005],"footprint":{"centre":[4.884979214003914,52.35995618631319],"headingDegrees":102.66684543249102,"lengthMetres":216.0340626582873,"widthMetres":191.08233490964875},"anchorToLandmarkMetres":103.2},{"id":"de-beurs-van-berlage","name":"De Beurs van Berlage (Stock Exchange)","author":"City of Amsterdam, Geo en Vastgoedinformatie","warehouseId":"c5a0708f3e4b36fe622758e070290bc2","landmarkId":"extract_landmarks_1104215352","landmarkName":"Berlage's Stock Market","address":"Damrak 277, Amsterdam","anchor":[4.896348334822169,52.37503529982596],"footprint":{"centre":[4.896282358992785,52.37500164690132],"headingDegrees":37.10231784305506,"lengthMetres":143.68034104351068,"widthMetres":54.265141530449334},"anchorToLandmarkMetres":30.5},{"id":"palace-on-the-dam","name":"Palace on the Dam","author":"City of Amsterdam, Geo en Vastgoedinformatie","warehouseId":"d1ad512d8df5fc6745407e0587dff10e","landmarkId":"extract_landmarks_342809743","landmarkName":"Royal Palace","address":"Nieuwezijds Voorburgwal 147, Amsterdam","anchor":[4.891409500306835,52.373196352182916],"footprint":{"centre":[4.891336694593322,52.37314491172975],"headingDegrees":1.4350192765089105,"lengthMetres":80.97600419214265,"widthMetres":65.49286921449004},"anchorToLandmarkMetres":28.9},{"id":"munttoren-amsterdam","name":"Munttoren Amsterdam","author":"OnO","warehouseId":"289437190bd7efc1c0de3c0357f9a9da","landmarkId":"extract_landmarks_1375175685","landmarkName":"Mint Tower","address":"Muntplein Amsterdam","anchor":[4.893198211404391,52.3670118642164],"footprint":{"centre":[4.893206481413279,52.367049898093235],"headingDegrees":125.79927526445167,"lengthMetres":9.13476982005432,"widthMetres":4.419992279890443},"anchorToLandmarkMetres":2},{"id":"montelbaanstoren-amsterdam","name":"Montelbaanstoren, Amsterdam.","author":"OnO","warehouseId":"917a5cc60a9c5469c0de3c0357f9a9da","landmarkId":"extract_landmarks_1027016792","landmarkName":"Montelbaanstoren","address":"Oudeschans 2.. Amsterdam, The Netherlands","anchor":[4.905658,52.372047],"footprint":{"centre":[4.905666212830665,52.37204293900936],"headingDegrees":14.7477799747804,"lengthMetres":11.178574490070794,"widthMetres":10.278398345692779},"anchorToLandmarkMetres":7.4},{"id":"heineken-experience-amsterdam","name":"Heineken Experience, Amsterdam.","author":"marcinplymouth","warehouseId":"4e77b7d365245b8239a65e5e29a6306","landmarkId":"extract_landmarks_914627337","landmarkName":"Heineken Experience","address":null,"anchor":[4.89184165895771,52.35768328228659],"footprint":null,"anchorToLandmarkMetres":17.9},{"id":"concertgebouw","name":"Concertgebouw (ALMOST FINISHED)","author":"Gijs","warehouseId":"702e13dbca79c53796fa299c99288367","landmarkId":"extract_landmarks_626684803","landmarkName":"Concertgebouw","address":"Amsterdam, the Netherlands, Europe","anchor":[4.879062953458586,52.35618133090705],"footprint":{"centre":[4.878993599624139,52.3562349750812],"headingDegrees":57.53032726644909,"lengthMetres":88.76752438404172,"widthMetres":64.43221798070718},"anchorToLandmarkMetres":36.5}]`);

  // src/canalRecall/landmarks/manualModelsShared.ts
  var shared = globalThis.CanalRecallSignatureLandmarks;
  if (!shared?.MANUAL_LANDMARKS || !shared.MANUAL_ORDINARY_BUILDINGS || !shared.ALL_MANUAL_LANDMARKS) {
    throw new Error("signature-placement.bundle.js must load before this bundle: it carries the manual-model catalogue.");
  }
  var ALL_MANUAL_LANDMARKS = shared.ALL_MANUAL_LANDMARKS;
  var MANUAL_LANDMARKS = shared.MANUAL_LANDMARKS;
  var MANUAL_ORDINARY_BUILDINGS = shared.MANUAL_ORDINARY_BUILDINGS;

  // src/canalRecall/buildingCategory.ts
  var countsAsLandmark = (spec) => (spec.buildingCategory ?? "landmark") === "landmark";

  // src/canalRecall/landmarks/signatureModels.ts
  var EXPECTED_HEIGHTS = {
    "palace-on-the-dam": { metres: 55, tolerance: 1.5 }
  };
  var FACADE_BEARINGS = {
    "palace-on-the-dam": 91,
    // east, onto the Dam
    "centraal-station": 187,
    // south, down the Damrak
    "rijksmuseum": 13,
    // north, towards the city
    "westerkerk": 93,
    // east, onto the Prinsengracht
    "oude-kerk": 93,
    // east, onto the Oudekerksplein
    "de-beurs-van-berlage": 97,
    "nemo": 250,
    "stadhuis": 270,
    "national-monument-on-the-dam": 271,
    "munttoren-amsterdam": 200,
    "montelbaanstoren-amsterdam": 250,
    "concertgebouw": 12,
    "bimhuis-in-amsterdam-the-netherlands": 200,
    "heineken-experience-amsterdam": 100,
    "netherlands-film-and-television-academy-the-netherlands": 180
  };
  var WAREHOUSE_LICENCE = {
    licence: "3D Warehouse General Model License",
    licenceUrl: "https://3dwarehouse.sketchup.com/tos/",
    modifications: "Cleaned up for the web, not changed artistically: SketchUp construction edges removed, faces made double-sided so inward-facing normals stop rendering black, all materials set non-metallic (they arrive at glTF's default metallicFactor 1.0, which renders black with no environment map), unpainted faces darkened from SketchUp's near-white, spare UV sets and tangents dropped, textures re-encoded as WebP, geometry quantized and meshopt-compressed. Placed at the city's own published coordinate at its surveyed size, unscaled and unrotated."
  };
  function osmIdCandidates(landmarkId) {
    const digits = landmarkId.replace(/^\D+/, "");
    if (!/^\d+$/.test(digits)) return [];
    return [`w${digits}`, `r${digits}`];
  }
  function specFromCatalogue(entry) {
    const height = EXPECTED_HEIGHTS[entry.id];
    return {
      id: entry.id,
      name: entry.name,
      landmarkId: entry.landmarkId,
      modelUrl: `./models/${entry.id}.glb`,
      // Both prefixes for the same number, because the extract records a
      // landmark as `extract_landmarks_<id>` without saying whether that id is a
      // way or a relation — the Palace is relation 3580875 whose outer ring is
      // way 342809743, and which of the two the tiles carry is not knowable from
      // here. An id that does not exist simply never matches, so offering both
      // costs nothing and guessing wrong would cost the suppression.
      suppressOsmIds: osmIdCandidates(entry.landmarkId),
      footprint: entry.footprint ?? void 0,
      heightMetres: height?.metres,
      heightToleranceMetres: height?.tolerance,
      groundAltitudeMetres: 0,
      facingOffsetDegrees: FACADE_BEARINGS[entry.id] ?? 0,
      surveyed: {
        anchor: entry.anchor,
        northOffsetDegrees: 0,
        source: `3D Warehouse entity ${entry.warehouseId}, geo attribute`
      },
      attribution: {
        title: entry.name,
        author: entry.author,
        sourceUrl: `https://3dwarehouse.sketchup.com/model/${entry.warehouseId}`,
        licence: WAREHOUSE_LICENCE.licence,
        licenceUrl: WAREHOUSE_LICENCE.licenceUrl,
        modifications: WAREHOUSE_LICENCE.modifications
      }
    };
  }
  var SIGNATURE_MODELS = [...surveyedLandmarks_default.filter((entry) => !MANUAL_LANDMARKS.some((model) => model.id === entry.id)).map(specFromCatalogue), ...MANUAL_LANDMARKS.filter(countsAsLandmark)];

  // src/canalRecall/game/manual-poi-data.json
  var manual_poi_data_default = /* @__PURE__ */ JSON.parse(`[{"modelId":"centraal-station","name":"Amsterdam Centraal","description":"Amsterdam Centraal was designed by Pierre Cuypers and opened in 1889. Its monumental station building stands on artificial islands along the IJ.","sourceUrl":"https://arcam.nl/architectuur-gids/centraal-station/"},{"modelId":"adam-tower","name":"A\u2019DAM Tower","description":"A\u2019DAM Tower brings an observation deck, music companies, restaurants, a hotel and a nightclub together across the IJ from Amsterdam Centraal.","sourceUrl":"https://adamtoren.nl/"},{"modelId":"pontsteiger","name":"Pontsteiger","description":"Arons & Gelauff designed this chair-shaped residential building in the IJ. Its raised lower floors leave a public waterside square beneath the large upper volume.","sourceUrl":"https://arcam.nl/architectuur-gids/pontsteiger/"},{"modelId":"rem-eiland","name":"REM-eiland","description":"This former North Sea platform broadcast commercial television in 1964. It was moved to Amsterdam\u2019s Nieuwe Houthaven in 2011 and converted into a restaurant.","sourceUrl":"https://www.remeiland.nl/nl/historie"},{"modelId":"paradiso","name":"Paradiso","description":"Paradiso is a music venue in a former church near Leidseplein. The main hall retains the church\u2019s tall stained-glass windows.","sourceUrl":"https://www.paradiso.nl/en/info/about-us/paradiso-vandaag"},{"modelId":"magna-plaza","name":"Magna Plaza","description":"Magna Plaza occupies Amsterdam\u2019s former main post office. P.C. Peters designed the monumental building, which was later converted into a shopping centre.","sourceUrl":"https://www.magnaplaza.nl/the-story-behind-magna-plaza/"},{"modelId":"scheepvaarthuis","name":"Scheepvaarthuis","description":"Six shipping companies commissioned this Amsterdam School headquarters. Its sculpted facade uses maritime symbols, and the building now houses Grand Hotel Amr\xE2th.","sourceUrl":"https://www.amrathamsterdam.com/en/information/history/the-scheepvaarthuis"},{"modelId":"de-bijenkorf","name":"De Bijenkorf","description":"The Bijenkorf\u2019s Dam Square department store opened in 1914. Its original monumental facades were extended as the store expanded along Damrak.","sourceUrl":"https://www.cultureelerfgoeddebijenkorf.nl/architectuur/bouwfasesamsterdam"},{"modelId":"gashouder","name":"Gashouder","description":"The circular Gashouder is an industrial landmark at the former Westergas gasworks. Its large column-free interior is used for cultural events.","sourceUrl":"https://gashouder.nl/"},{"modelId":"hortus-greenhouses","name":"Hortus Botanicus greenhouses","description":"The Hortus Climate House brings contrasting plant habitats together under one greenhouse roof. The garden also contains historic palm and orangery buildings.","sourceUrl":"https://www.dehortus.nl/en/garden-and-greenhouses/climate-house/"},{"modelId":"frascati","name":"Frascati","description":"Frascati is a theatre and production house on the Nes, presenting contemporary theatre and performance in the heart of Amsterdam.","sourceUrl":"https://www.frascatitheater.nl/"},{"modelId":"lab111","name":"LAB111","description":"LAB111 is an independent cinema in a former pathological anatomical laboratory. Its name recalls the building\u2019s earlier scientific use.","sourceUrl":"https://www.lab111.nl/over-ons/"},{"modelId":"studiok","name":"Studio/K \u2014 Timorplein school","description":"Studio/K occupies part of the former technical school on Timorplein. The school complex was repurposed for cinema, cultural activity and other shared uses.","sourceUrl":"https://arcam.nl/architectuur-gids/voormalige-technische-school-timorplein/"},{"modelId":"athenaeum","name":"Athenaeum Bookshop","description":"Athenaeum is a bookshop on the Spui. Its neighbouring Nieuwscentrum specialises in newspapers and magazines.","sourceUrl":"https://www.athenaeum.nl/"},{"modelId":"scheltema","name":"Scheltema","description":"Scheltema is a bookshop on the Rokin, with books spread across several floors in a historic city-centre building.","sourceUrl":"https://www.scheltema.nl/"},{"modelId":"vondelpark-bandstand","name":"Vondelpark bandstand","description":"This open iron bandstand stands on an island in Vondelpark. Its slender columns support a tent-shaped roof with a decorative finial.","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/504754"},{"modelId":"hemp-gallery","name":"Hemp Gallery","description":"The Hemp Gallery opened in 2009 as the Hash Marihuana & Hemp Museum\u2019s second Amsterdam venue. It explores hemp\u2019s uses in paper, sails, food, clothing and design.","sourceUrl":"https://hashmuseum.com/en/amsterdam/"},{"modelId":"sint-jorishof","name":"Sint Jorishof","description":"Sint Jorishof is a protected historic complex on the Korte Spinhuissteeg. Its buildings enclose a courtyard within the dense city-centre block.","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/5550"},{"modelId":"silodam","name":"Silodam","description":"MVRDV designed Silodam as a mixed-use building at the edge of Amsterdam\u2019s harbour. Different housing types are expressed as blocks of contrasting colours and materials.","sourceUrl":"https://www.mvrdv.com/projects/163/silodam"},{"modelId":"olvg-west","name":"OLVG West","description":"OLVG West is one of OLVG\u2019s two main Amsterdam hospital locations. OLVG provides hospital care for the city across its eastern and western sites.","sourceUrl":"https://www.olvg.nl/over-olvg/"},{"modelId":"olvg-oost","name":"OLVG Oost","description":"OLVG Oost is one of OLVG\u2019s two main Amsterdam hospital locations. OLVG provides hospital care for the city across its eastern and western sites.","sourceUrl":"https://www.olvg.nl/over-olvg/"},{"modelId":"amsta-de-poort","name":"Amsta De Poort","description":"De Poort has provided residential care on Hugo de Grootkade since 1969. Its canal-side setting gives residents wide views across Amsterdam. The ground-floor De Ontmoeting brings residents and neighbors together, with a restaurant that also provides work and learning opportunities for local students.","sourceUrl":"https://www.amsta.nl/locaties/de-poort"},{"modelId":"rembrandt-tower","name":"Rembrandt Tower","sourceUrl":"https://arcam.nl/architectuur-gids/rembrandttoren/","description":"The Rembrandt Tower is an office skyscraper at De Omval, completed in 1995. Its stepped granite crown and glass corner bays recall American skyscrapers of the 1930s."},{"modelId":"breitner-tower","name":"Breitner Tower / Breitner Center","sourceUrl":"https://nl.linkedin.com/posts/zzdp-architecten_breitnertoren-philips-som-activity-7343676714033569792-l8Qf","description":"The Breitner Tower and its lower Breitner Center wing form part of De Omval\u2019s three-tower ensemble near Amstelstation. The glass tower was completed in 2001 for Philips, designed by SOM with ZZDP."},{"modelId":"mondriaan-tower","name":"Mondriaan Tower","sourceUrl":"https://www.mondriaan-tower.nl/","description":"The Mondriaan Tower is a 30-floor office tower at Amstelplein, completed in 2002. Its solid central block is flanked by stepped glass bays, with a glass lookout near the top."},{"modelId":"de-piramides","name":"De Piramides","sourceUrl":"https://pphp.nl/project/piramides-amsterdam-concept/","description":"De Piramides consists of two interlocking stepped residential towers on Marcanti-eiland, designed by Sjoerd Soeters\u2019s practice and completed in 2006. Their terraces follow the triangular island; two lower towers replaced an earlier proposal for one 75-metre pyramid."},{"modelId":"zuiveringshal-west","name":"Fabrique des Lumi\xE8res","description":"Fabrique des Lumi\xE8res opened in 2022 in Zuiveringshal West. The former gas-purification hall now turns its industrial walls and floors into immersive artworks using large-scale light projections and music. Its two exhibition spaces occupy around 2,800 square metres of the historic Westergas complex.","sourceUrl":"https://westergas.nl/en/press-release-latelier-des-lumieres/"},{"modelId":"amsterdam-in-motion","name":"Amsterdam in Motion","description":"Amsterdam in Motion opened in 2025 for the city\u2019s 750th anniversary. Curated by the Amsterdam Museum in Zuiveringshal Oost, it tells the city\u2019s story through a 200-square-metre multimedia model and an interactive exhibition about Amsterdam\u2019s future.","sourceUrl":"https://www.amsterdammuseum.nl/tickets-en-bezoek/locaties/amsterdam-in-motion/228553"},{"modelId":"de-krakeling","name":"Theater De Krakeling","description":"De Krakeling is a theater devoted to young audiences. Founded in 1978 by Hans Snoek, it moved to the former Westergastheater on Pazzanistraat 15 in 2020. Its main auditorium is named the Hans Snoek Zaal in her honor.","sourceUrl":"https://krakeling.nl/over-ons"},{"modelId":"sloterdijk-station","name":"Amsterdam Sloterdijk Station","sourceUrl":"https://arcam.nl/architectuur-gids/station-sloterdijk/","description":"Amsterdam Sloterdijk\u2019s glass-and-steel station was designed by Harry Reijnders and completed in 1986. Its white table-like trusses frame a transport interchange where railway lines cross at different heights.","center":[52.3890237,4.8374469],"centerSourceUrl":"https://www.openstreetmap.org/node/3938569974"},{"modelId":"hnk-sloterdijk","name":"HNK Amsterdam Sloterdijk","sourceUrl":"https://hnk.nl/en/locations/amsterdam-sloterdijk","description":"HNK Amsterdam Sloterdijk occupies the white office building at Radarweg 60. The renewed venue opened in 2023 with shared workspaces, a library, podcast studio and The Social hospitality space; the building itself dates from 1992."},{"modelId":"machinegebouw","name":"Cantine \xB7 Machinegebouw","description":"Cantine occupies the freestanding Machinegebouw at Westergas. The former gasworks building has two parallel halls with unequal pitched roofs, tall paired arched windows and terracotta roof crests. Its industrial interior now houses a French restaurant.","sourceUrl":"https://cantine.nl/"},{"modelId":"de-wester","name":"De Wester \xB7 Transformatorhuis","description":"De Wester is an event venue in the former Westergas water-gas factory, built in 1904 and later used as a transformer workshop. Its long brick hall has paired arched windows and a steep pitched roof. The neighboring WestWeelde buildings remain separate spaces.","sourceUrl":"https://westergas.nl/en/de-wester-as-event-venue/"},{"modelId":"amstel-hotel","name":"Amstel Hotel","description":"The Amstel Hotel was completed in 1867 to a design by Cornelis Outshoorn, following Samuel Sarphati\u2019s ambition for a grand riverside hotel. Its mansard roofs and pale stone details give it the silhouette of a French ch\xE2teau. Recent restoration brought back eight 1.60-metre roof lions, while a lower glass lounge overlooks the Amstel.","sourceUrl":"https://www.amstelhotel.com/history/"},{"modelId":"concertgebouw","name":"Royal Concertgebouw","sourceUrl":"https://www.concertgebouw.nl/en/our-history/history","description":"The Royal Concertgebouw was designed by Adolf Leonard van Gendt and opened on 11 April 1888. Its famous classical facade is crowned by a golden lyre. Pi de Bruijn\u2019s 1985\u20131988 renovation added the glass promenade beside the historic halls."},{"modelId":"heineken-experience-amsterdam","landmarkId":"extract_landmarks_914627337","name":"Heineken Experience","description":"The brewery on Stadhouderskade made Heineken beer from 1867 until 1988. Its surviving street front combines a 1911\u201313 brew house with paired arched windows, a 1925 malt silo and the largely windowless 1933\u201334 cooling and storage building. Today the former brewery houses the Heineken Experience.","sourceUrl":"https://www.heinekenexperience.com/en/about-the-experience","additionalSources":["https://monumentenregister.cultureelerfgoed.nl/complexen/527808","https://monumentenregister.cultureelerfgoed.nl/monumenten/527809","https://monumentenregister.cultureelerfgoed.nl/monumenten/527810","https://monumentenregister.cultureelerfgoed.nl/monumenten/527811"]},{"modelId":"faralda-crane-hotel","landmarkId":"extract_landmarks_1759004236","name":"Faralda NDSM Crane Hotel Amsterdam","description":"Faralda occupies NDSM\u2019s former Crane 13, built in 1950 and restored by Talsma in 2013. It opened as a hotel in 2014. Three suites sit at 35, 40 and 45 metres, with a rooftop jacuzzi above them; the restored steel is blue-gray and yellow, while new lifts and stairs are red.","sourceUrl":"https://talsmashipyards.nl/en/projecten/specials-en/ndsm-cranehotel/","additionalSources":["https://www.iaa-architecten.nl/projecten/feralda-crane-hotel/","https://www.faralda.com/hotels/"]},{"modelId":"ing-house","landmarkId":"osm-way-57856367","name":"ING House / Infinity","sourceUrl":"https://mvsa-architects.com/en/projects/ing-house/","sourceUrls":["https://mvsa-architects.com/en/projects/ing-house/","https://www.amsterdam.nl/stadsarchief/stukken/plannen/zuidas/","https://www.breeam.nl/projecten/infinity-amsterdam-16223","https://www.lexence.com/wp-content/uploads/2025/02/Routebeschrijving-2.pdf"],"wikidata":"Q645881","wikipedia":"nl:Infinity (gebouw)","address":"Amstelveenseweg 500, 1081 KL Amsterdam","center":[52.3369407,4.8553107],"description":"Meyer and Van Schooten Architects completed ING House in 2002. Its glass-and-aluminium wedge rests on 16 inclined steel legs, 9\u201312 metres above ground, keeping a route open beneath its silver belly. The double-skin facade shields offices from A10 noise while drawing fresh air from the quieter south side. Six interior gardens form part of the design. ING moved out in 2015; the building became the multi-tenant Infinity offices.","destinationNotes":"The arrival pin is the public bicycle approach on Sk\xFBtsjespad at mapped road/footway junction n6407529791, matching installed routing_7438. It marks the approach to the complex, not a door. From there the mapped footway and steps connect to the covered pedestrian passage beneath ING House. The separately recorded main entrance n1339449505, Amstelveenseweg 500, lies inside its exact current BAG footprint. Primary Lexence visitor directions confirm ground-floor lift and visitor access. Keep the selected ING House identity when routing fails; do not substitute the closer northern busway or another POI.","entrance":{"center":[52.3371561,4.8560226],"sourceUrl":"https://www.openstreetmap.org/node/1339449505","precision":"OSM entrance=main node n1339449505 with house number 500, last edited in 2019 as version 7. It lies within the current BAG parent and connects to the covered pedestrian passage. This is a mapped entrance location, not an independent door survey."},"streetApproach":{"center":[52.3369407,4.8553107],"sourceUrl":"https://www.openstreetmap.org/way/7381220","precision":"Actual mapped road node n6407529791 where footway w684001541 branches into steps to the covered passage. This is the public bicycle arrival approach, not a surveyed door."}},{"modelId":"muiderpoort","landmarkId":"extract_landmarks_1639856562","name":"Muiderpoort","description":"The Muiderpoort is a surviving gate of Amsterdam\u2019s former city wall. Cornelis Rauws designed the present classical gate after its predecessor collapsed in 1769; it was built in 1770\u20131771. Its two sculpted pediments show different city emblems: a medieval cog ship on the city side and the three Saint Andrew\u2019s crosses on the outer side. Napoleon entered Amsterdam through this gate in 1811. The open passage retains a brick vault beneath the octagonal dome and clock lantern.","sourceUrl":"https://stadsherstel.nl/monumenten/muiderpoort/","additionalSources":["https://monumentenregister.cultureelerfgoed.nl/monumenten/5139","https://erfgoedregister.amsterdam.nl/monument/f665a00b-f8e3-4242-8b0f-ce071282d956/?collection=2017-stad-en-land"]},{"modelId":"idfa-pavilion","landmarkId":"osm-way-57857054","name":"IDFA Het Documentaire Paviljoen","center":[52.36108,4.875],"sourceUrl":"https://www.idfa.nl/en/vondelpark/","description":"IDFA\u2019s year-round documentary home occupies Willem Hamer\u2019s Vondelparkpaviljoen, built in 1879\u20131881 as a caf\xE9-restaurant. Its Italian Renaissance facade combines open columned loggias, corner domes and a raised terrace. The historic pavilion previously housed the Nederlands Filmmuseum; today it brings documentary screenings, conversations and exhibitions to Vondelpark, with Caf\xE9 Vertigo downstairs.","sourceLinks":[{"title":"IDFA documentary pavilion","url":"https://www.idfa.nl/en/vondelpark/"},{"title":"National heritage register 504833","url":"https://monumentenregister.cultureelerfgoed.nl/monumenten/504833"},{"title":"IDFA practical information and Caf\xE9 Vertigo","url":"https://www.idfa.nl/vondelpark/verhuur/praktische-informatie/"},{"title":"IDFA2023 annual report: pavilion opened March2024","url":"https://www.idfa.nl/en/about-idfa/meet-the-team/annual-reports/annualreport-2023/het-documentaire-paviljoen/"}]},{"modelId":"social-history","landmarkId":"extract_landmarks_742782013","name":"International Institute of Social History","center":[52.3690003,4.9393848],"sourceUrl":"https://www.atelierpro.nl/projecten/internationaal-instituut-voor-sociale-geschiedenis","description":"The IISG preserves archives of labour and social movements. Its Cruquiusweg home began as the massive concrete cocoa warehouse Koning Willem I in1961. AtelierPRO converted it into an archive and research centre in1989: the heavy structure carries the collections, while a great harbour window lights the atrium. The former loading platform supports the projecting reading room. The institute was founded in1935 by historian Nicolaas Posthumus.","sourceLinks":[{"title":"AtelierPRO: warehouse conversion and reading room","url":"https://www.atelierpro.nl/projecten/internationaal-instituut-voor-sociale-geschiedenis"},{"title":"Arcam: cocoa warehouse, atrium and former press museum","url":"https://arcam.nl/architectuur-gids/internationaal-instituut-voor-sociale-geschiedenis/"},{"title":"IISG: visiting the collections at Cruquiusweg31","url":"https://iisg.amsterdam/nl/collecties/plan-uw-bezoek"},{"title":"KNAW: social history archive and research institute","url":"https://www.knaw.nl/instituten/internationaal-instituut-voor-sociale-geschiedenis-iisg"}]},{"id":"extract_landmarks_897347854","name":"Museum De Dageraad","center":[52.3498616,4.8990404],"description":"Museum De Dageraad occupies a former shop in the Amsterdam School housing complex designed by Michel de Klerk and Piet Kramer. Its exhibitions connect the expressive brick architecture with social housing and Berlage\u2019s Plan Zuid; guided walks reveal how the architects designed both street and rear facades as a total artwork.","funFact":"De Klerk and Kramer designed the street facades, rear facades and home layouts together. The museum occupies a former corner shop, while the surrounding complex remains housing.","sourceUrls":["https://www.hetschip.nl/de-dageraad","https://monumentenregister.cultureelerfgoed.nl/monumenten/1508","https://amsterdamse-school.nl/blog/museum-de-dageraad"],"website":"https://www.hetschip.nl/de-dageraad","modelId":"dageraad","landmarkId":"extract_landmarks_897347854","sourceUrl":"https://www.hetschip.nl/de-dageraad"},{"modelId":"ons-lieve-heer-op-solder","name":"Our Lord in the Attic","sourceUrl":"https://opsolder.nl/en/the-monument/","description":"Merchant Jan Hartman bought the canal house and two rear alley houses in 1661 and joined their attics to create a hidden Catholic church, when public Catholic worship was forbidden. The surviving church is an example of Amsterdam\u2019s tolerated private worship. The museum opened in 1888; its 2015 entrance at number 38 links to the historic house underground, leaving Heintje Hoekssteeg open.","sourceUrls":["https://opsolder.nl/en/the-monument/","https://opsolder.nl/en/media-and-press/","https://www.nlbouwmeesters.nl/projecten/museum-ons-lieve-heer-op-solder/","https://vekemans.nl/2015/04/15/historische-gevel-opnieuw-opgebouwd/","https://opsolder.nl/wp-content/uploads/2024/04/haantje46.pdf"],"landmarkId":"extract_landmarks_1791250152"},{"modelId":"canals-museum","landmarkId":"extract_landmarks_915035378","name":"Museum of the Canals","center":[52.3678921,4.8862198],"description":"The Museum of the Canals explains how Amsterdam's seventeenth-century canal belt was created, inside a double-width merchant's house at Herengracht 386. Karel Gerards commissioned Philips Vingboons in 1663; the museum dates the completed house to 1665. Its classical facade has stacked pilasters and a central triangular pediment. Later resident Jan Willink helped finance American independence through loans to John Adams.","funFact":"The Andriessenkamer's landscape murals were painted in 1776 and probably moved here during a later alteration. Its apparently historic ceiling was actually painted by Pascal Amblard in 2022.","sourceUrl":"https://grachten.museum/stijlkamers-en-gebouw/","sourceLinks":[{"title":"Museum house, residents and historic rooms","url":"https://grachten.museum/stijlkamers-en-gebouw/"},{"title":"National heritage register 1828","url":"https://monumentenregister.cultureelerfgoed.nl/monumenten/1828"},{"title":"Museum public address and entrance","url":"https://grachten.museum/adres-en-route/"}],"website":"https://grachten.museum/","identityNotes":"Preserve existing genuine extract destination and center; this is one double house, not two invented POIs. Center lies inside BAG parent0363100012176537; existing canal-facing destination remains used."},{"modelId":"niod","landmarkId":"extract_landmarks_1742509310","name":"NIOD Institute for War, Holocaust, and Genocide Studies","center":[52.3680936,4.8863164],"sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/1826","description":"NIOD studies war, the Holocaust and genocide from this richly carved sandstone double house on the Herengracht. Abraham and G.B. Salm designed the French neo-Renaissance house, built in 1888\u20131890. Its right-hand carriage entrance and elaborate three-part dormer facade preserve the ambition of its original private residence. The house had an innovative glazed roof bringing daylight into its staircase, hall and bathroom.","sourceLinks":[{"title":"RCE: monument 1826, sandstone double house and pavement lanterns","url":"https://monumentenregister.cultureelerfgoed.nl/monumenten/1826"},{"title":"NIOD: Als de muren konden spreken","url":"https://www.niod.nl/longreads/als-de-muren-konden-spreken/"},{"title":"Amsterdam: ambitious building technology on the Herengracht","url":"https://openresearch.amsterdam/nl/page/151733/erfgoed-van-de-week-ambitieuze-techniek-op-de-herengracht"},{"title":"NIOD: contact and public address","url":"https://www.niod.nl/contact-en-bereikbaarheid/"}]},{"modelId":"multatuli","landmarkId":"extract_landmarks_1273422573","name":"Multatuli Museum","center":[52.3774872,4.8911258],"description":"This small house on Korsjespoortsteeg is the birthplace of Eduard Douwes Dekker, better known as Multatuli. His novel Max Havelaar challenged exploitation in the Dutch East Indies, where he had worked as a colonial civil servant. The museum preserves his workplace, furniture and books. The protected house has a bell gable and a memorial stone on its street facade.","funFact":"Multatuli also argued for women\u2019s emancipation and voting rights, and for workers\u2019 rights; his campaigns reached beyond the colonial abuses exposed by Max Havelaar.","sourceUrl":"https://www.multatuli-museum.nl/museum","sourceLinks":[{"title":"Museum and writer","url":"https://www.multatuli-museum.nl/museum"},{"title":"National monument3133","url":"https://monumentenregister.cultureelerfgoed.nl/monumenten/3133"},{"title":"Museum entrance at Korsjespoortsteeg20","url":"https://www.multatuli-museum.nl/bezoekersinformatie"}],"website":"https://www.multatuli-museum.nl/","identityNotes":"Keep existing genuine museum destination; both museum and residence belong to same Pand, no duplicate residential POI."},{"modelId":"singelkerk","landmarkId":"extract_landmarks_760984505","name":"Singelkerk","description":"The Singelkerk is a Mennonite hidden church between the Singel and Herengracht. In 1639 a larger church replaced an earlier wooden meeting place on the back lot. Its domestic canal frontage conceals a hall with double galleries on Tuscan columns; the organ case dates from 1777. The Herengracht side was rebuilt around 1840, giving the church its pale facade and open forecourt behind an iron fence. The rebus stone on Singel 452 recalls the reunion of Mennonite congregations in 1801.","sourceUrl":"https://www.doopsgezindamsterdam.nl/historie/singelkerk-4/","additionalSources":["https://monumentenregister.cultureelerfgoed.nl/monumenten/5402","https://www.doopsgezindamsterdam.nl/locaties/"],"destinationOverride":{"center":[52.36770787,4.88862596],"reason":"Official BAG address point for actual Singel 452; old extract point incorrectly lies on neighboring Singel 454.","sourceUrl":"https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?q=Singel%20452%20Amsterdam&fq=type:adres&rows=3"}},{"landmarkId":"extract_landmarks_736359928","name":"Sint-Agneskerk","lat":52.350116,"lng":4.857814,"description":"Jan Stuyt designed this neo-Romanesque basilica as a free interpretation of Sant\u2019Agnese in Rome. Its nave and aisles opened in 1921; the transept, choir and separate Italian-style campanile followed in 1930\u20131932. The church contains an unusually rich collection of twentieth-century religious art, including Joep Nicolas\u2019s opaline glass mosaic in the apse.","funFact":"The freestanding campanile and early-Christian basilica plan recall Italian churches. Inside, the apse mosaic uses opaline glass backed with a shining metal layer.","sourceUrls":["https://monumentenregister.cultureelerfgoed.nl/monumenten/505910","https://agneskerk.nl/contact-route/"],"wikipediaUrl":"https://nl.wikipedia.org/wiki/Sint-Agneskerk_(Amsterdam)","modelId":"sint-agneskerk","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/505910"},{"name":"Petruskerk","description":"The old village church of Sloterdijk has a late-medieval tower inside a nave rebuilt in 1664. Its monumental tombs occupy the spaces between heavy outer buttresses, preserving the churchyard as a remarkable open-air extension of the church.","funFact":"Vincent van Gogh\u2019s grandparents married here in 1811. The restored church now hosts weddings and community events among Sloterdijk\u2019s modern offices.","sourceUrls":["https://monumentenregister.cultureelerfgoed.nl/monumenten/6775","https://www.oudsloterdijk.nl/"],"wikipediaUrl":"https://nl.wikipedia.org/wiki/Petruskerk_(Sloterdijk)","landmarkId":"extract_landmarks_800494636","lat":52.386718,"lng":4.846343,"modelId":"petruskerk","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/6775","center":[52.386718,4.846343]},{"name":"Boomkerk","landmarkId":"extract_landmarks_746878126","description":"The neo-Romanesque Church of St Francis of Assisi was designed by P.J. Bekkers in 1910 and completed in 1911. Its Latin-cross basilica, wheel window and three arched portals lead to a tall corner tower beside Van Gentstraat.","funFact":"De Boom replaced a concealed Catholic church in the Kalverstraat dating from 1730. Its two old facade stones, paintings, altars and 1774 Hilgers organ were carried into the new church.","sourceUrls":["https://monumentenregister.cultureelerfgoed.nl/monumenten/529085","https://www.rkamsterdamwest.nl/locaties/de-boom"],"wikipediaUrl":"https://nl.wikipedia.org/wiki/De_Boom_(Amsterdam)","lat":52.3830729,"lng":4.8505888,"entranceSource":"RCE identifies SW three-portal entrance; point derived just outside surveyed front wall toward Admiraal de Ruijterweg","modelId":"boomkerk","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/529085","center":[52.3830729,4.8505888],"destinationOverride":{"center":[52.3830729,4.8505888],"reason":"RCE identifies SW three-portal entrance; point derived just outside surveyed front wall toward Admiraal de Ruijterweg","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/529085"}},{"modelId":"w139","name":"W139","description":"W139 occupies a restored historic complex behind Warmoesstraat139. The former theatre and soci\xEBteit De Vereeniging were once used by Amsterdam\u2019s securities traders; today artists develop ambitious exhibitions here.","sourceUrl":"https://w139.nl/en/about/","center":[52.3737514,4.8959885],"sourceLinks":[{"label":"W139 \u2014 artist-run history","url":"https://w139.nl/en/about/"},{"label":"Arcam \u2014 architecture and restoration","url":"https://arcam.nl/architectuur-gids/w139/"},{"label":"Smulders Architecten \u2014 2006\u201307 project","url":"https://www.smuldersarchitecten.nl/projecten/w139-amsterdam"}]},{"modelId":"conservatorium","name":"Mandarin Oriental Conservatorium, Amsterdam","description":"This hotel began as the Rijkspostspaarbank headquarters, built in 1899\u20131901 by Rijksbouwmeester Dani\xEBl Knuttel. It housed the Sweelinck Conservatorium from 1985 to 2008 before becoming a hotel in 2011. Its modern steel-and-glass atrium contrasts with the preserved brick and stone bank building. Mandarin Oriental adopted its current name in January 2026.","sourceUrl":"https://arcam.nl/architectuur-gids/conservatorium-hotel/","center":[52.35847,4.87914],"website":"https://www.mandarinoriental.com/en/amsterdam/conservatorium","sourceLinks":[{"title":"monumentenregister.cultureelerfgoed.nl","url":"https://monumentenregister.cultureelerfgoed.nl/monumenten/287"},{"title":"arcam.nl","url":"https://arcam.nl/architectuur-gids/conservatorium-hotel/"},{"title":"press.mandarinoriental.com","url":"https://press.mandarinoriental.com/amsterdam-rebranding/?lang=eng"}]},{"modelId":"kinderkookkafe","name":"Kinderkookkaf\xE9","description":"Children cook and serve real meals in this caf\xE9, housed in one of the Vondelpark\u2019s former manure sheds. City engineer J.G. van Niftrik designed the paired brick sheds in the 1880s to replace open manure storage; their pointed gables and decorative brickwork give this practical park building an unusually rich silhouette. A glass conservatory was added during its conversion for the caf\xE9.","sourceUrl":"https://stadsherstel.nl/monumenten/vondelpark-6b/","center":[52.3591999,4.8647759],"preferDescription":true},{"modelId":"beta-boulders","name":"Beta Boulders","center":[52.3441243,4.855954],"sourceUrl":"https://betaboulders.nl/","description":"Beta Boulders combines a climbing gym, fitness space, co-working area and caf\xE9 inside the northern former Citro\xEBn garage beside the Olympic Stadium. Jan Wils designed this maintenance garage separately from the older southern showroom. Its later transformation into The Garage restored the glass curtain wall and connected offices, restaurants and other shared uses along the original car ramp. Beta occupies part of this multi-tenant building.","sourceLinks":[{"title":"Beta Boulders: gym, workspace and caf\xE9","url":"https://betaboulders.nl/"},{"title":"The Olympic tenant directory: Beta Boulders","url":"https://theolympicamsterdam.nl/nl/single-company/beta-boulders"},{"title":"Rijnboutt: restoration of the northern Citro\xEBn building","url":"https://rijnboutt.nl/actueel/nieuws/parool-het-citroengebouw-van-jan-wils-glorieert-weer/"}],"preferDescription":true},{"modelId":"beest-boulders","name":"Beest Boulders Amsterdam","description":"Beest Boulders Amsterdam occupies a converted industrial hall on Willem de Zwijgerlaan. Its broad curved roof and pale corrugated walls belong to a much longer shared factory complex. Bouldering uses short climbing routes over landing mats rather than ropes; the venue renews part of its routes weekly and also has a restaurant. This Amsterdam venue is separate from Het Lab on Transformatorweg.","sourceUrl":"https://beestboulders.com/beest-boulders-amsterdam/","center":[52.3816671,4.8593849],"preferDescription":true,"destinations":[{"landmarkId":"n3974788355","name":"Padel NEXT","center":[52.3817412,4.8592628],"description":"Padel NEXT is the indoor padel venue at Willem de Zwijgerlaan 338C. Its Americano tournaments rotate partners and opponents, so participants play with and against one another rather than staying in a fixed pair.","sourceUrl":"https://padelnext.nl/","preferDescription":true}]},{"modelId":"klimmuur-centraal","name":"Klimmuur Centraal","description":"Klimmuur Centraal is the climbing hall on Dijksgracht beside Oosterdok. Its sharply sloping shell contains a hall over16metres tall. A folding steel-and-glass climbing wall lets the climbing activity face the waterfront terrace. The waterfront glass wall is itself climbable: its four folding elements carry holds and can slide aside. The architect used electromagnets to secure the doors while people climb.","sourceUrl":"https://www.nationalestaalprijs.nl/project/klimwand","center":[52.3766271,4.9115779],"preferDescription":true},{"modelId":"mountain-network","name":"Climbing Center Amsterdam (Mountain Network)","description":"Climbing Center Amsterdam, formerly Mountain Network Amsterdam, occupies the pale corner tower of De Tribune at Erasmusgracht 297. Its operator lists 15-metre climbing walls, 200 m\xB2 of bouldering space and an outdoor toprope wall. The 2011 complex by Claus en Kaan combines housing and sport facilities. Dark steel-and-glass ribbons on the motorway side form a sound screen for Laan van Spartaan; the city side has light brick, balconies, rounded corners and stepped heights.","sourceUrl":"https://www.climbingnetwork.nl/indoor/locatie/climbingcenter-amsterdam","center":[52.375078,4.842064],"preferDescription":true,"destinationOverride":{"center":[52.375078,4.842064],"sourceUrl":"https://www.climbingnetwork.nl/indoor/locatie/climbingcenter-amsterdam","reason":"Source-supported northern public entrance outside surveyed tower boundary; genuine mapped node identity retained."}},{"modelId":"keith-haring-mural","landmarkId":"n9021384965","name":"Muurschildering van Keith Haring","lat":52.3804742,"lng":4.8645934,"category":"artwork","sourceUrl":"https://www.amsterdam.nl/stadsdelen/west/nieuws/fantasiebeest-keith-haring/","description":"Keith Haring painted this 15-by-12-metre fantasy animal and its rider on the west wall of the Koelhuis in 1986, during his Stedelijk Museum exhibition. The rider carries an Amsterdam St Andrew\u2019s cross. This mostly windowless 1935 cold-storage building later held museum collections. Metal cladding hid the work until 2018; restoration followed in 2020. It is on the former museum depot, north of the Centrale Markthal, and can be viewed across the water from Willem de Zwijgerlaan.","sources":[{"label":"Amsterdam municipality current mural history","url":"https://www.amsterdam.nl/stadsdelen/west/nieuws/fantasiebeest-keith-haring/"},{"label":"Koelhuis architectural history and1933 elevations","url":"https://amsterdamopdekaart.nl/1850-1940/Centrale_Groothandelsmarkt/Koelhuis"},{"label":"Current2023 west elevation, Alfvanbeem CC0 photograph","url":"https://commons.wikimedia.org/wiki/File:Keith_Haring_Muurschildering,_Amsterdam.jpg"}],"identityNote":"Genuine OSM artwork node9021384965, wikidataQ55372120. New researched artwork destination, separate from Centrale Markthal. Physical building click card must map replaced Pand to this artwork.","center":[52.3804742,4.8645934],"artworkCenter":[52.3804742,4.8645934],"integrationNote":"Preserve center as actual mural node; use routeDestination.center only for public viewing arrival via routeCenter plumbing.","additionalSources":["https://amsterdamopdekaart.nl/1850-1940/Centrale_Groothandelsmarkt/Koelhuis","https://commons.wikimedia.org/wiki/File:Keith_Haring_Muurschildering,_Amsterdam.jpg"],"routeDestination":{"center":[52.3802778,4.8619444],"sourceUrl":"https://nl.wikipedia.org/wiki/Muurschildering_van_Keith_Haring","reason":"Wikipedia explicitly identifies coordinate as public viewing spot, at Willem de Zwijgerlaan near Karel Doormanstraat. Preserve actual artwork pin at host."}},{"modelId":"valley","name":"Valley","sourceUrl":"https://www.mvrdv.com/projects/233/valley-t","description":"Valley is MVRDV\u2019s mixed-use Zuidas complex, opened in 2022. Three towers rise 67, 81 and 100 metres around an elevated public valley. Its smooth outer glass skin contrasts with jagged limestone apartments and cantilevered terraces planted by landscape designer Piet Oudolf.","sourceUrls":["https://www.mvrdv.com/projects/233/valley-t","https://zuidas.nl/construction-project/valley/","https://valley.nl/en/contact/"],"center":[52.3378633,4.8772123],"destinationOverride":{"center":[52.3378633,4.8772123],"sourceUrl":"https://www.openstreetmap.org/way/1097646403","reason":"Ground end of current access=yes northwestern public steps; original OSM incline=down node order and architect public-valley description."}},{"id":"extract_landmarks_1741957518","name":"NDSM-loods","type":"landmark","cityId":"amsterdam","center":[52.401019,4.895504],"description":"The former NDSM shipbuilding warehouse contains a six-bay longitudinal hall and a transverse hall that once held the mould loft. Its riveted steel framework, roof lights and enormous blue doors survive from the shipyard. Today Stichting Kinetisch Noord manages it as a centre for art, design and crafts: the Kunststad contains around85 studios with more than250 makers. The outdoor shipyard has a separate operator, Stichting NDSM-werf.","funFact":"The warehouse was brought into use in1922\u20131923. Artists now build their own studio spaces inside the former steel-plate workshop.","sourceUrls":["https://monumentenregister.cultureelerfgoed.nl/monumenten/528251","https://www.ndsmloods.nl/bezoek/ndsm-loods/","https://www.ndsmloods.nl/english/"],"website":"https://www.ndsmloods.nl/","identityNotes":"Genuine existing extract destination retained; Kunststad, NDSM Loods and Scheepsbouwloods are names for this shared physical hall, not duplicate destinations. Existing tenant identities should remain selectable where genuine.","modelId":"ndsm-warehouse-complex","sourceUrl":"https://www.ndsmloods.nl/bezoek/ndsm-loods/","preferDescription":true},{"name":"MidWest","landmarkId":"w119042875","description":"This Amsterdam School building was designed in 1924 as two primary schools sharing a gymnasium. Its classroom windows face the inner gardens, while sculptural almost blind ends address the streets; two slender towers mark the Cabralstraat entrance. The former gym is now a neighborhood canteen, retaining its gym floor, rings and climbing equipment. MidWest began using the building in 2012 and bought it in 2016, restoring historic details and turning its playgrounds into gardens that store rainwater.","funFact":"The former gym is now a neighborhood canteen, retaining its gym floor, rings and climbing equipment. MidWest began using the building in 2012 and bought it in 2016, restoring historic details and turning its playgrounds into gardens that store rainwater.","sourceUrls":["https://www.inmidwest.nl/cabralstraat-1-het-monument/","https://www.inmidwest.nl/contact/","https://items.amsterdamse-school.nl/details/objects/630"],"modelId":"midwest","center":[52.36966835140684,4.854636936174082],"destinationOverride":{"center":[52.36966835140684,4.854636936174082],"sourceUrl":"https://www.inmidwest.nl/contact/","reason":"Cabralstraat1 public entrance between source-observed twin towers on native surveyed west edge; avoid inaccessible school courtyard centroid."},"sourceUrl":"https://www.inmidwest.nl/cabralstraat-1-het-monument/"},{"modelId":"nikolaas-myrakerk","landmarkId":"extract_landmarks_2003244540","name":"Heilige Nikolaas van Myrakerk","description":"The Tichelkerk was built in 1912 as the Capuchins\u2019 Sint-Antoniuskerk and monastery. The Orthodox Nikolaas parish acquired the complex in 2004\u20132005. Its modest canal-side entrance leads into an open courtyard, while the long Romanesque church facade lines Tichelstraat. The former Capuchin church and monastery were largely built by the friars themselves; the complex became home to the Orthodox Nikolaas parish in 2005.","sourceUrl":"https://orthodox-amsterdam.nl/wie-wijzijn/","additionalSources":["https://amsterdamopdekaart.nl/1850-1940/Tichelstraat/Tichelkerk","https://www.raadvankerken.nl/nieuws/2012/08/100-jaar-tichelkerk/"]},{"modelId":"naco-house","landmarkId":"extract_landmarks_1769455774","name":"NACO-house","funFact":"This timber shipping office was designed by G.F. la Croix in 1919. Its projecting pointed roof mixes Amsterdam School architecture with Indonesian influences. Moved to Zaandam in 2004 for the expansion of Centraal Station, it returned to Amsterdam on 13 December 2021 after restoration.","sourceUrl":"https://stadsherstel.nl/monumenten/de-ruijterkade-naco-huisje/","additionalSources":["https://monumentenregister.cultureelerfgoed.nl/monumenten/518409"]},{"modelId":"jeruzalemkerk","landmarkId":"extract_landmarks_2017340658","name":"Jeruzalemkerk","funFact":"Ferdinand B. Jantzen designed this Amsterdam School church, opened in1929, as one ensemble with its attached corner apartments. The stepped cubic brick volumes and squat bell tower frame three entrances. Its stained-glass program moves from Creation to Paradise and the heavenly Jerusalem, and Jantzen designed the original interior fittings as well.","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/527155","additionalSources":["https://www.jeruzalem-kerk.nl/ons-gebouw/uniek-monument/"]},{"modelId":"blauwe-theehuis","name":"Blauwe Theehuis","description":"The pavilion combines an eight-pointed ground-floor plan with a twelve-sided upper room, an open circular roof crown and a terrace carried by twelve blue steel columns. The Baanders brothers designed it in the Nieuwe Bouwen style; it opened in 1937 after the previous tea house burned down.","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/504760","center":[52.358848,4.87258],"additionalSources":[{"title":"RCE monument 504760","url":"https://monumentenregister.cultureelerfgoed.nl/monumenten/504760"},{"title":"Brouwerij \u2019t IJ \u2014 Blauwe Theehuis","url":"https://brouwerijhetij.nl/en/tasting-rooms/t-blauwe-theehuis"}]},{"modelId":"groot-melkhuis","name":"Groot Melkhuis","description":"This caf\xE9 began as a farm in 1874, selling fresh milk from cows grazing where Festina\u2019s tennis courts now stand. Park maintenance was partly funded by its rent. The present house gained its surrounding ground-floor extensions in 1938.","sourceUrl":"https://grootmelkhuis.nl/historie/","center":[52.3585441,4.8684443],"additionalSources":[{"title":"Groot Melkhuis history","url":"https://grootmelkhuis.nl/historie/"}]},{"modelId":"beest-het-lab","name":"Beest Boulders Het Lab","description":"Het Lab is a bouldering hall at Transformatorweg32 in a former industrial warehouse. Bouldering uses short climbing routes above landing mats, without ropes. The converted hall combines climbing walls, a training area and a cafe; its brick exterior, clerestory glazing and sawtooth factory roof retain the industrial character of Sloterdijk. Het Lab and the larger Beest Boulders Amsterdam are separate venues.","sourceUrl":"https://beestboulders.com/boulderen/het-lab-amsterdam/","center":[52.392268,4.8512397],"additionalSources":[{"title":"Operator: Het Lab Amsterdam","url":"https://beestboulders.com/boulderen/het-lab-amsterdam/"},{"title":"I amsterdam: Amsterdam bouldering venues","url":"https://www.iamsterdam.com/en/see-and-do/nature-and-active/climbing-and-bouldering-in-amsterdam"}]},{"modelId":"kesbeke","name":"Kesbeke Fijne Tafelzuren","description":"This factory was designed by H. Tuininga in 1948 for machinery maker Joh. Moes & Zonen. Brick crosses and large yellow Kesbeke lettering distinguish the office from the low production halls. Kesbeke moved here in 1977 after starting in a Waterlooplein cellar.","sourceUrl":"https://amsterdamopdekaart.nl/wederopbouw/Adolf_van_Nassaustraat/2","preferDescription":true,"center":[52.38287280299574,4.857204443898143],"routeDestination":{"center":[52.38287280299574,4.857204443898143],"sourceUrl":"https://amsterdamopdekaart.nl/wederopbouw/Adolf_van_Nassaustraat/2","note":"Public street immediately outside the source-observed west office entrance; RD118915.32/488466.48, one metre outward from surveyed facade."}},{"modelId":"kesbeke-shop","name":"Kesbeke Zoet & Zuur winkel","center":[52.3828246,4.8567913],"description":"Kesbeke\u2019s shop at Adolf van Nassaustraat 3 faces the family\u2019s pickle factory. Alongside its Amsterdam pickles and other preserved vegetables, the shop sells oils, cheeses and accompaniments for the table.","sourceUrl":"https://www.kesbeke.nl/ons-winkeltje/","preferDescription":true},{"modelId":"ndsm-container-arch","landmarkId":"osm_w1304785589","name":"De Containerboog","longitude":4.894597625,"latitude":52.401558625,"description":"Nine shipping containers form this open arch on the NDSM shipyard. It began as a DGTL festival installation in 2018 and became a changing canvas for public art. Gabi Brunhoso\u2019s FIRESTARTER is the operator-listed artwork from 3 April 2026 to 3 April 2027, commissioned by Stichting NDSM-werf with DGTL. Earlier commissions include SEEYOUSIOE\u2019s EMPOWER (2024) and VAAF\u2019s The only way is up (2025).","sourceUrl":"https://www.ndsm.nl/en/magazine/de-verschillende-jasjes-van-de-icoontainerboog","additionalSources":["https://www.ndsm.nl/en/kunst/firestarter","https://www.ndsm.nl/en/kunst/the-only-way-is-up","https://www.ndsm.nl/magazine/interview-seeyousioe-over-hun-werk-empower"],"identityNote":"Genuine OSM artwork way1304785589; no existing extract landmark found. Root must preserve this identity across route/pin/card; no aliases of NDSM-loods or STRAAT."},{"modelId":"wine-guildhall","landmarkId":"extract_landmarks_1958595244","name":"Wine buyers\u2019 guildhall","description":"The triple neck-gabled front on Koestraat joins three houses that were combined in 1611. The wine buyers purchased the property in 1630 and divided it in 1633: the right half became their guildhall, with a hall behind it, while the other half remained a separate residence. Pieter de Keyser designed the stone entrance, whose pediment depicts Saint Urbanus, patron of vineyard workers. The present neck-shaped tops were reconstructed, and the interior arrangement changed during restoration. Purchases by wine merchant Jacobus Boelen in 1917\u20131918 helped inspire the founding of Vereniging Hendrick de Keyser.","sourceUrl":"https://www.hendrickdekeyser.nl/de-huizen/wijnkopersgildehuis","additionalSources":["https://monumentenregister.cultureelerfgoed.nl/monumenten/3051"]},{"modelId":"the-rock","landmarkId":"osm-way-52156815","name":"The Rock","center":[52.33746770593688,4.8704548554961224],"sourceUrl":"https://therock-zuidas.nl/","description":"Erick van Egeraat designed The Rock as a dramatic transition from a transparent glass base to a heavy natural-stone crown. Shifted volumes and irregular openings give the 90-metre office tower a different profile from every angle. The owner dates completion to 2009. A renovation began in late 2024, with entrances on Claude Debussylaan and the north side facing the future Brittenpassage at Amsterdam Zuid.","sourceLinks":[{"title":"The Rock: current building owner and architectural materials","url":"https://therock-zuidas.nl/"},{"title":"City of Amsterdam Zuidas: tower design and renovation","url":"https://zuidas.nl/construction-project/the-rock/"},{"title":"Owner brochure: ground-floor entrances (page 8)","url":"https://therock-zuidas.nl/files/images/content/downloads/The%20Rock%20%20Amsterdam%20brochure.pdf"},{"title":"City of Amsterdam: renovation announced October 2024","url":"https://zuidas.nl/blog/2024/10/07/the-rock-keert-zich-naar-de-toekomst/"}],"pinNotes":"Approximate southeast street-contact point scaled from the owner\u2019s 2025 brochure ground-floor plan, page 8, using the surveyed BAG outline. Entrance symbol faces Claude Debussylaan; exact installed threshold and route reachability remain unverified. Not a surveyed door coordinate.","destinationOverride":{"center":[52.33746770593688,4.8704548554961224],"sourceUrl":"https://therock-zuidas.nl/","reason":"Approximate southeast street-contact point scaled from the owner\u2019s 2025 brochure ground-floor plan, page 8, using the surveyed BAG outline. Entrance symbol faces Claude Debussylaan; exact installed threshold and route reachability remain unverified. Not a surveyed door coordinate."}},{"id":"n2817982961","name":"RAI Amsterdam","description":"The RAI exhibition complex opened at Europaplein in 1961. Alexander Bodon\u2019s Europahal and Het Signaal are protected as a national monument. The Westhal followed in 1963 and Amstelhal in 1969; those additions share the present campus but have distinct construction periods. Benthem Crouwel\u2019s Elicium, added in 2009, links the halls above an open ground-level circulation area.","sources":[{"title":"RAI contact and public address","url":"https://www.rai.nl/contact"},{"title":"Benthem Crouwel \u2014 RAI Elicium","url":"https://www.benthemcrouwel.com/projects/rai-elicium"},{"title":"National monument 532206 \u2014 Europahal and Het Signaal","url":"https://monumentenregister.cultureelerfgoed.nl/monumenten/pdf/532206"},{"title":"Amsterdam municipal RAI construction history \u2014 page 106","url":"https://openresearch.amsterdam/image/2024/11/18/van_rai_complex_naar_rai_district.pdf"}],"identityNote":"Genuine OSM main exhibition-centre n2817982961; distinct RAI Theater retained. Scoped modeled compound includes source-labeled Westhal1963 and Amstelhal1969, not the entire campus.","modelId":"rai-amsterdam","sourceUrl":"https://www.rai.nl/contact","center":[52.3412264,4.8899065]},{"modelId":"pulitzer-amsterdam","landmarkId":"osm-node-331630133","name":"Pulitzer Amsterdam","osmId":"n331630133","wikidata":"Q4500456","center":[52.37282921590418,4.883288222258304],"lngLat":[4.883288222258304,52.37282921590418],"buildingIds":["NL.IMBAG.Pand.0363100012169022","NL.IMBAG.Pand.0363100012169021"],"description":"Peter Pulitzer began turning canal houses into a hotel in 1970. Today Pulitzer links 25 historic houses around gardens between the Prinsengracht and Keizersgracht. Its street fronts retain their individual identities, including the sandstone Saxenburg house and former warehouses; the black Prinsengracht entrance dates from the 2016 renovation.","sourceUrl":"https://www.pulitzeramsterdam.com/nl/over-het-hotel/onze-geschiedenis/","sourceUrls":["https://www.pulitzeramsterdam.com/nl/over-het-hotel/onze-geschiedenis/","https://www.pulitzeramsterdam.com/media/tj3ixoce/floorplan-capacity-chart-2024.pdf","https://www.amsterdamsebinnenstad.nl/binnenstad/277/kindertekening-pulitzer.php","https://amsterdam-monumentenstad.nl/database/grachtenboek_objecten.php?id=128"],"destinationPinSource":"Source-address Prinsengracht323 publicentrance positioned on the current surveyed principal front-edge midpoint, rather than the indoor hotelPOI node or the inaccessible compound centroid.","preserveDistinctDestination":"Jansz/PulitzersBar share existing hotelmesh; do not manufacture destinations for housealiases or secondarymeshparts.","destinationOverride":{"center":[52.37282921590418,4.883288222258304],"sourceUrl":"https://www.pulitzeramsterdam.com/en/about-us/","reason":"Source principal hotel entrance Prinsengracht323 on surveyed frontage; retained genuine hotel OSM identity."}},{"modelId":"de-gooyer","landmarkId":"extract_landmarks_33057057","osmId":"n33057057","name":"De Gooyer","coordinates":[4.9261523,52.3667975],"description":"De Gooyer is the Netherlands\u2019 tallest wooden windmill. Its octagonal grain mill was built around 1725 and moved here in 1814 after a barracks obstructed its wind. It stands on the raised square brick base of a former city water mill. The gallery is 17.8 metres above ground and the sails span 26.6 metres. Brouwerij \u2019t IJ occupies the separate former bathhouse next door.","sourceUrl":"https://stadsherstel.nl/monumenten/funenkade-5-molen-de-gooyer/","additionalSources":["https://www.molens.nl/ontdek-molens/alle-molens/de-gooyer-te-amsterdam","https://monumentenregister.cultureelerfgoed.nl/monumenten/1107"],"locationNote":"Exterior viewing destination. Geographic pin uses genuine mapped mill node n33057057; route finish uses public Funenkade pedestrian/footway junction n1450614806 north of the mill, not its inaccessible interior. Confirm chosen destination and failure behavior in live route.","destinationCoordinates":[4.9261089,52.3669],"destinationEvidence":{"sourceUrl":"https://www.openstreetmap.org/way/146834049","cachedSource":"models/de-gooyer/files/osm-map.xml","wayIds":["w146834049","w136179600"],"nodeId":"n1450614806","tags":"highway=pedestrian meets highway=footway; name=Funenkade","status":"Source-supported public outdoor approach; not represented as an indoor mill entrance"},"center":[52.3667975,4.9261523],"destinationOverride":{"center":[52.3669,4.9261089],"sourceUrl":"https://stadsherstel.nl/monumenten/funenkade-5-molen-de-gooyer/","reason":"Source-backed public exterior viewing point."}},{"id":"extract_landmarks_2781756860","name":"Former Nieuw Dakota","osmId":"n2781756860","osmType":"node","coordinates":[4.8920341,52.4004374],"destinationCoordinates":[4.89194,52.400438],"website":"https://www.nieuwdakota.com/","description":"Nieuw Dakota was an independent exhibition space for contemporary art on the NDSM wharf. Founded in 2009, it presented experimental exhibitions and performances for fifteen years. Its owner says the venue closed to the public in January 2025 while exploring a restart; this destination marks the former venue\u2019s exterior.","facts":[{"text":"The organization says Nieuw Dakota is currently not accessible to the public and closed its public doors from January 2025.","source":"https://www.nieuwdakota.com/nl/steun-ons/"},{"text":"Founded in 2009, Nieuw Dakota offered experimental exhibitions, performances, tours and educational activities on the NDSM wharf.","source":"https://www.nieuwdakota.com/nl/over/"}],"identityNotes":{"bagPand":"0363100012064117","osmBuilding":"w280620202","osmPOI":"n2781756860","canonicalPOI":"extract_landmarks_2781756860","sharedMappedPlace":"n2781756856","sharedVBO":"0363010011872205","relationship":"41B former Nieuw Dakota shares one current physical Pand with41A mappedVous Etes Ici. Current photo has Beautiful Distress House paint on northern gable; active tenant identity not inferred from old OSM label or paint. Preserve both separate physical fronts and entrances. No duplicate physical asset or invented compound destination."},"preserveExistingFacts":true,"destinationReason":"West public street by former Nieuw Dakota door, not inside private warehouse; route-check necessary. Explicit requested former venue, not advertised as open museum.","integrationState":"Genuine mapped shop-art node absent current landmark extract. Promote same identity with honest former/closure card. Retain mapped41A place and separate door; no second asset or invented host destination.","modelId":"nieuw-dakota","landmarkId":"extract_landmarks_2781756860","sourceUrl":"https://www.nieuwdakota.com/nl/over/","center":[52.4004374,4.8920341],"destinationOverride":{"center":[52.400438,4.89194],"sourceUrl":"https://www.nieuwdakota.com/nl/over/","reason":"West public street by former Nieuw Dakota door, not inside private warehouse; route-check necessary. Explicit requested former venue, not advertised as open museum."}},{"modelId":"pllek","landmarkId":"n4913392670","name":"Pllek","center":[52.399077,4.893322],"sourceUrl":"https://pllek.nl/","description":"Pllek combines a restaurant, live music and cultural events on the NDSM waterfront. Reused shipping containers frame two curved red-roofed halls with large windows facing the IJ. Outside, its sandy city beach continues the former shipyard\u2019s tradition of inventive reuse. The restaurant emphasizes plant-based food and seasonal ingredients.","sourceLinks":[{"title":"Pllek: restaurant and cultural program","url":"https://pllek.nl/"},{"title":"NDSM: waterfront cultural district","url":"https://www.ndsm.nl/"}],"genuineOsmIdentity":"n4913392670","destinationPinNotes":"Public east-side entrance approach; root verify chosenroutefinish,manualpin and physicalclickcard.","id":"n4913392670"},{"modelId":"monk-amsterdam","landmarkId":"extract_landmarks_2270458123","name":"Monk Amsterdam","center":[52.38347556,4.92940658],"genuineOsmIdentity":"n2270458123","sourceUrl":"https://monk.nl/amsterdam/","description":"Monk Amsterdam is a bouldering gym on the IJ waterfront in Amsterdam Noord. Its climbing walls occupy part of a large industrial factory compound; the black corrugated facade, tall workshop doors and upper glazing retain the building\u2019s working character. The gym combines climbing with a waterside caf\xE9 and terrace.","sourceLinks":[{"title":"Monk Amsterdam: climbing and waterfront caf\xE9","url":"https://monk.nl/amsterdam/"}],"destinationPinNotes":"Public entrance Aambeeldstraat26; coordinate from BAG VBO. Root preserve actual existing extract identity if found, do not create duplicate alias."},{"id":"extract_landmarks_6741685223","name":"STRAAT Museum","osmId":"n6741685223","osmType":"node","coordinates":[4.8938542,52.4019462],"destinationCoordinates":[4.8936,52.40181],"destinationReason":"Public southwest office/mural entrance approach; coordinator must route-check surveyed position. Centroid inside large closed industrial hall is not the public entrance.","website":"https://straatmuseum.com/","description":"STRAAT presents street art and graffiti inside the former NDSM welding hall. This Lasloods is a separate monument from the adjoining NDSM shipbuilding warehouse. Its huge two-aisle industrial interior retains the steel structure of the shipyard.","facts":[{"text":"Built in 1952 to designs by J.D. and A.E.G. Postma, the welding hall has closed brick walls, blue loading doors and four flattened roof-light strips.","source":"https://monumentenregister.cultureelerfgoed.nl/monumenten/528252"},{"text":"Eduardo Kobra\u2019s Anne Frank mural, Let Me Be Myself, marks the outside of the museum.","source":"https://www.straatmuseum.com/collectie/let-me-be-myself"},{"text":"The museum occupies the former welding hall; STRAAT Caf\xE9 overlooks its exhibition from upper levels.","source":"https://www.straatmuseum.com/faq"}],"identityNotes":{"osmBuilding":"w717827611","osmPOI":"n6741685223","bagPand":"0363100012079735","rceMonument":"528252","rceComplex":"528250","canonicalPOI":"extract_landmarks_6741685223","existingNDSMPoi":"extract_landmarks_1741957518","relationship":"Lasloods is a separate physical Pand from NDSM-loods/Scheepsbouwloods. STRAAT genuine museum POI occupies Lasloods; no duplicate destination for hall/office. Three VBOs share host; no inference that each is a new tenant POI."},"preserveExistingFacts":true,"integrationState":"Genuine OSM museum node absent current landmark extract; coordinator must promote same identity, not duplicate NDSM-loods destination. No alias destination for Lasloods or office.","modelId":"straat-museum","landmarkId":"extract_landmarks_6741685223","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/528252","center":[52.4019462,4.8938542],"destinationOverride":{"center":[52.40181,4.8936],"sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/528252","reason":"Public southwest office/mural entrance approach; coordinator must route-check surveyed position. Centroid inside large closed industrial hall is not the public entrance."}},{"modelId":"treehouse-ndsm","landmarkId":"w1163404107","name":"Treehouse NDSM","center":[52.399698,4.893228],"sourceUrl":"https://www.treehousendsm.com/","description":"Treehouse NDSM is a creative studio village built from reused shipping containers and cabins on the former shipyard. More than 100 studios share exhibition and performance space, workshops, a courtyard and a terrace. The incubator asks residents to engage with the public through exhibitions, concerts and open studios; the container lanes form a small working neighborhood inside the NDSM cultural district.","sourceLinks":[{"title":"Treehouse: studios and community","url":"https://www.treehousendsm.com/pages/concept-story"},{"title":"NDSM: Treehouse studio village","url":"https://www.ndsm.nl/en/locaties/treehouse-ndsm"}],"genuineOsmIdentity":"w1163404107","destinationPinNotes":"Northeasternpublicapproach Treehouseentrance,notcenterofprivatecourtyard. Rootroute/clickverify.","id":"w1163404107"},{"id":"extract_landmarks_620869345","name":"De Vondeltuin","center":[52.35492528,4.85651048],"type":"landmark","cityId":"amsterdam","funFact":"Amsterdam\u2019s first circular municipal building opened here in2020. DOOR architecten drew inspiration from the neighboring Batak-style hut and used roof shingles made from Amsterdam trees, reused window-frame hardwood and a floor recovered from a gymnasium.","description":"A timber pavilion with two offset roofs, glass gable ends and projecting wooden sunshades beside Vondelpark\u2019s playground.","website":"https://devondeltuin.nl/","sources":[{"title":"DOOR architecten \u2014 Vondeltuin","url":"https://doorarchitecten.nl/portfolio/horecapaviljoen-vondeltuin-gemeente-amsterdam/"}],"sourceIdentity":"Existing mapped caf\xE9 node n620869345 absent landmark extract; coordinator promote genuine node once.","modelId":"vondeltuin","landmarkId":"extract_landmarks_620869345","sourceUrl":"https://doorarchitecten.nl/portfolio/horecapaviljoen-vondeltuin-gemeente-amsterdam/"},{"id":"manual_centrale_markthal","name":"Centrale Markthal","category":"building","coordinates":[4.86579375,52.37877065],"description":"Designed by municipal architect Nicolaas Lansdorp in1932 and completed in1934, the Centrale Markthal brought Amsterdam\u2019s wholesale produce trade into one central hall. Its sixteen steel frames span the open interior without intermediate columns, while transverse roof lights illuminate the market floor. The yellow-brick exterior combines loading doors, projecting offices and long rows of steel-framed windows. The original northeast clock tower has been demolished.","facts":["The hall was served by both the eastern and western market canals; its original docking inlets were later filled.","The steel roof structure spans the large undivided market floor; the exterior was designed in businesslike Expressionist style."],"sources":[{"title":"RCE monument526739","url":"https://monumentenregister.cultureelerfgoed.nl/monumenten/526739"},{"title":"Centrale Markthal history","url":"https://centralemarkthal.nl/the-building/the-past/"},{"title":"Museum Het Schip architectural photographs","url":"https://items.amsterdamse-school.nl/details/objects/900"}],"integrationNotes":"No matching genuine identity found in current extract landmarks; coordinator must add one explicit manual POI destination, geographic label and meaningful card. Centroid is draft pin; verify accessible sourced public entrance and route reachability before acceptance.","modelId":"centrale-markthal","landmarkId":"manual_centrale_markthal","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/526739","center":[52.37877065,4.86579375]},{"id":"extract_landmarks_953524097","name":"Rasphuispoort","funFact":"The sandstone gate on Heiligeweg survives from the Rasphuis, where prisoners rasped brazilwood into powder for red textile dye. Its 1603 portal is attributed, with uncertainty, to Hendrick de Keyser; the crowning figures were added later. Today it leads into the Kalverpassage.","description":"A surviving prison gate with sandstone half-columns, a cart-and-keeper relief and a later group of three figures. The historic gate dates from 1603; the surrounding shopping complex is a separate BAG building registered as 1997.","wikipediaUrl":"https://en.wikipedia.org/wiki/Rasphuis","sourceUrls":["https://monumentenregister.cultureelerfgoed.nl/monumenten/1482","https://www.amsterdam-monumentenstad.nl/database/grachtenboek_objecten.php?id=4151","https://commons.wikimedia.org/wiki/File:De_Rasphuispoort_aan_de_Heiligeweg_(2020).jpg"],"sourceNotes":"Preserve existing genuineextract identity and its researched prison/dyework facts. Namegate independentlyof wikidataQ1460467(prison); gateQ2307025 is architecturalrelatedidentity, not a newdestination.","modelId":"rasphuispoort","landmarkId":"extract_landmarks_953524097","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/1482"},{"modelId":"brouwerij-het-ij","name":"Brouwerij \u2019t IJ","center":[52.3666977,4.9263471],"description":"Brouwerij \u2019t IJ began in 1985 when musician Kaspar Peterson turned the former Funen municipal bathhouse into a brewery. The bathhouse opened in 1911, providing showers for homes without bathrooms. The brewery and its tasting room occupy the separate brick bathhouse beside De Gooyer windmill; the mill itself remains a distinct historic building.","sourceUrl":"https://www.brouwerijhetij.nl/de-brouwerij","preferDescription":true},{"modelId":"vinoly","name":"Vi\xF1oly","description":"Vi\xF1oly is Rafael Vi\xF1oly Architects\u2019 2005 Mahler4 office tower in Zuidas. An exterior stair spirals through notches cut into its glass and aluminium facade, tying the offset podium, middle volume and tower into one composition. The planned public rooftop stair access was closed for safety before opening. Its podium contains independently serviced ground-floor retail and a glass-covered two-story patio.","sourceUrl":"https://vinoly.com/works/mahler-4-office-tower/","routeDestination":{"center":[52.33768,4.87262]}},{"modelId":"el-tawheed","landmarkId":"extract_landmarks_1862244163","name":"El Tawheed","description":"El Tawheed occupies a former clothing factory on Jan Hanzenstraat. The building later housed an etui and box maker and then the Amex metal workshop before becoming a mosque and cultural centre in 1997. Its factory facade retains six tall window bays and a projecting cornice; the former name panel is now whitewashed.","sourceUrl":"https://amsterdamopdekaart.nl/1850-1940/Jan_Hanzenstraat/114","preferDescription":true,"destinationOverride":{"center":[52.36763342532987,4.8640231890577725]},"routeDestination":{"center":[52.36763342532987,4.8640231890577725]}},{"modelId":"haparandaweg-2-4","name":"Het 4e Gymnasium","center":[52.3941814,4.8730885],"description":"Paul de Ruiter Architects designed this school as an early anchor for the Houthaven redevelopment. Coloured enamel glass and projecting wooden sun frames distinguish the classroom facades; two sports halls and a roof terrace occupy the upper level.","funFact":"The school atrium doubles as a lunch and theatre space. Its upper sports halls have a separate entrance for clubs and neighbours, while a south entrance serves the bicycle store. The architect dates completion to 2016; BAG records construction year 2015.","sourceUrl":"https://paulderuiter.nl/projects/het-4th-vierde-gymnasium","website":"https://www.het4egymnasium.nl/","destinationOverride":{"center":[52.394106,4.872795]},"routeDestination":{"center":[52.394106,4.872795]}},{"modelId":"afrikahuis","name":"Afrikahuis","description":"Architect Joop van Stigt designed Afrikahuis as five linked octagonal units, combining a church with neighborhood spaces. Its concrete base, limestone walls and glazed staircase bays express Amsterdam structuralism.","sourceUrl":"https://amsterdamopdekaart.nl/1966-1990/Van_Ostadestraat/Afrikahuis","additionalSources":["https://erfgoedregister.amsterdam.nl/monument/34d28c9d-f6c7-44bc-affa-d3d2c055b7a9/"]},{"modelId":"cafe-kobalt","name":"Caf\xE9 Kobalt","center":[52.3795667,4.8943639],"description":"Caf\xE9 Kobalt occupies a protected double corner house built between 1606 and 1611. Its high stepped gable, wooden frontage and wheelbarrow fa\xE7ade stone recall the former warehouse.","funFact":"Kobalt\u2019s seventeenth-century corner house retains a broad stepped gable, wooden frontage and a wheelbarrow fa\xE7ade stone. The caf\xE9 describes the building as a former warehouse.","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/5249","preferDescription":true},{"modelId":"podium-mozaiek","name":"Podium Moza\xEFek","description":"The theatre occupies B. T. Boeyinga\u2019s 1954 Pni\xEBlkerk. Its geometric glass-block facade gave the church the nickname \u201Cthe tealight\u201D; the former worship space became a multicultural performance venue in 2005.","sourceUrl":"https://podiummozaiek.nl/over-ons/overzicht","preferDescription":true,"website":"https://podiummozaiek.nl/","funFact":"The theatre occupies B. T. Boeyinga\u2019s 1954 Pni\xEBlkerk. Its geometric glass-block facade gave the church the nickname \u201Cthe tealight\u201D; the former worship space became a multicultural performance venue in 2005.","additionalSources":["https://data.amsterdam.nl/monumenten/f3d3ac3d-299c-4e46-9fdc-06abe8606e48","https://www.o-drie.nl/en/podium-mozaiek"]},{"modelId":"dorus-theus-brug","name":"Dorus Theus Brug","description":"This small water garden in Erasmusgracht is a rainwater filter. Runoff first enters a settling basin, then passes through two planted reed beds before cleaner water returns to the canal. A narrow wooden walk connects the stone-edged filter islands with the surrounding banks.","sourceUrl":"https://weerproof.nl/project/helofytenfilter-erasmusgracht/","preferDescription":true,"center":[52.3766581,4.8564044],"destinationOverride":{"center":[52.3766581,4.8564044]},"routeDestination":{"center":[52.3766581,4.8564044]}},{"modelId":"collectie-six","name":"Collectie Six","description":"Collectie Six occupies the protected double house at Amstel 218. Built in 1662\u20131668, it retains an eighteenth-century cornice, two roof dormers and a carved double stoop with eight bottle-shaped balusters.","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/230","additionalSources":["https://www.collectiesix.nl/home"],"preferDescription":true},{"modelId":"oosterparkkerk","name":"Oosterparkkerk","description":"Abraham Salm designed this church for Amsterdam\u2019s Mennonite congregation in1904. Its restrained Art Nouveau front combines sandstone detailing, stained glass and a wrought-iron entrance canopy. A small roof turret replaces a full bell tower; the adjacent caretaker\u2019s house belongs to the same building.","sourceUrl":"https://www.oosterparkkerk.nl/het-gebouw-en-geschiedenis","destinations":[{"landmarkId":"extract_landmarks_1606629595","name":"Oosterparkkerk","center":[52.36005012574633,4.915873654538593],"destinationOverride":{"center":[52.36005012574633,4.915873654538593]}}]},{"modelId":"mediamatic","name":"Mediamatic Biotoop Dijkspark","center":[52.376368,4.913118],"description":"This waterfront biotope hosts laboratories, workshops and gardens. The operator describes its Hydroponics Greenhouse as growing herbs and edible flowers for restaurant TestTafel, a partnership with De Sering.","funFact":"Mediamatic transformed former municipal bridge-maintenance buildings at Dijksgracht into a bio-art laboratory and added 360 m\xB2 of greenhouse space around them. Its experiments bring artists, designers and living organisms together.","sourceUrl":"https://www.mediamatic.net/nl/page/73377/mediamatic-has-moved-to-dijkspark-in-2014","preferDescription":true},{"modelId":"oba-oosterdok","name":"Amsterdam Public Library Oosterdok","description":"Jo Coenen designed OBA Oosterdok, which opened on 7 July 2007. Its monumental pale stone frame encloses heavy wooden window frames; seven floors combine books and study spaces with cultural activities.","sourceUrl":"https://arcam.nl/architectuur-gids/openbare-bibliotheek-amsterdam/","preferDescription":true},{"modelId":"fire-station-hendrik","name":"Brandweerkazerne Hendrik","center":[52.37250179,4.87559942],"description":"Hendrik has occupied the curved station at the Rozengracht\u2013Marnixstraat corner since 1985. Its name retains the H of the Huiszittenhuis, the former station on Prinsengracht. The building reopened on 6 November 2025 after renovation and energy upgrades.","sourceUrl":"https://www.koninklijkewoudenberg.nl/nieuws/feestelijke-opening-van-de-gerenoveerde-brandweerkazerne-hendrik/"},{"modelId":"fire-station-dirk","name":"Kazerne Dirk","center":[52.357901091,4.885977871],"description":"Designed by Hendrik Leguyt, Dirk opened in 1897 beside the Museumplein. Three arched vehicle entrances, stepped brick gables and Amsterdam\u2019s arms distinguish the working fire station. Its 2021\u20132023 renovation restored decorated masonry and made the monument gas-free. The name preserves D for Duivelseiland from the earlier station.","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/1994","routeDestination":{"center":[52.35788662,4.885995529],"sourceUrl":"https://data.amsterdam.nl/","note":"Two metres outside surveyed central Honthorststraat vehicle arch, checked against archived 2025 municipal panorama; camera location is separate."}},{"modelId":"fire-station-nico","name":"Brandweerkazerne Nico","description":"Nico retains the N of Nieuwmarkt: the station once operated from De Waag, then De Ruijterkade, before moving beside the IJtunnel in 1973. OPL renovated the station and its offices in 2017\u20132018. A 2025 roof renovation stripped the roof to its concrete structure and added 140 mm PIR insulation around the many aerials and installations.","sourceUrl":"https://www.brandweer.nl/kazerne/amsterdam-nico/","center":[52.3702813,4.9095912],"routeDestination":{"center":[52.370273,4.909458],"note":"Approximate northwest public apron frontage checked against exact native BAG edge and current photos"}},{"modelId":"fire-station-osdorp","name":"Kazerne Osdorp","description":"Opened in 2005, Osdorp\u2019s station was designed by dietzsch + van der sanden around the rapid movement of crews and vehicles. Its transparent vehicle hall has a rolling sedum roof; a glazed corridor joins it to a quieter brick block containing the crew\u2019s living spaces. The station is also known as the Fanny Blankers-Koen kazerne.","sourceUrl":"https://arcam.nl/architectuur-gids/brandweerkazerne-osdorp/","center":[52.3664870928522,4.802462823962739],"routeDestination":{"center":[52.3664713021276,4.802471307901373],"note":"Main external pedestrian entrance under source-visible balcony, mapped on exact native southern facade, route pin1.85m outward into open forecourt. Station interiors not publicly accessible; preserve destination on route failure."}},{"modelId":"fire-station-teunis","name":"Kazerne Teunis","description":"Teunis began as the first professional fire station in Amsterdam-West, temporarily housed in the GVB garage on Jan Tooropstraat from 1959 to 1965. After several moves, the fire service records its arrival at Vredenhofweg in 2011; the present building has a BAG construction year of 2013. Its three vehicle bays sit beneath a red canopy and an open upper terrace.","sourceUrl":"https://www.brandweer.nl/kazerne/amsterdam-teunis/","center":[52.3846258,4.863427],"routeDestination":{"center":[52.384554,4.863296],"note":"Source-visible pedestrian entrance immediately south of three vehicle bays; destination2m outside native west wall on Vredenhofweg pavement. Building interior is operational fire-service space."}},{"modelId":"fire-station-victor","name":"Brandweerkazerne Victor","description":"Victor was Amsterdam\u2019s first fire station without horse stables: its early electrically powered fire engines had a large charging station here. The V name dates from its former Pieter Vlamingstraat station. The original building combined fire station and living quarters; the whole building now serves the fire brigade.","sourceUrl":"https://www.brandweer.nl/kazerne/amsterdam-victor/","center":[52.360452,4.929157],"routeDestination":{"center":[52.360452,4.929157],"note":"Current Dapperstraat public pavement at twin apparatus portals; source footprint and photographs."}},{"modelId":"fire-station-willem","name":"Kazerne Willem","description":"Amsterdam names its fire stations from the old telephone spelling alphabet, after the first letter of the street where each began: Willem is the W of the Weesperplein, where this post opened in 1873. It moved to the Nieuwe Achtergracht in 1909 and has stood on the Ringdijk since 1984. The renovated panels above the fire-engine doors use charred Marugame wood selected by ENZO architects for its durability.","sourceUrl":"https://www.brandweer.nl/kazerne/amsterdam-willem/","center":[52.348947095579625,4.914877307883409]},{"modelId":"fire-station-ijsbrand","name":"Brandweerkazerne IJsbrand","description":"Built in 2001 on Displaystraat, IJsbrand is one of Amsterdam-Noord\u2019s two professional fire stations. It houses the crews of a fire engine and an aerial ladder: eight firefighters in total. The IJsbrand name reaches back to a 1916 fire post in a wooden emergency village near Grasweg. The current station, named for Cornelia Frida Katz, replaced both the Berberisstraat and Molenwijk stations in 2001.","sourceUrl":"https://www.brandweer.nl/kazerne/amsterdam-ijsbrand/","center":[52.406279,4.889718]},{"modelId":"fire-station-pieter","name":"Kazerne Pieter","description":"A beige concrete-and-brick fire station on Poeldijkstraat, with five red glazed fire-engine doors, a projecting glazed watchroom and a setback upper room. It opened on 10 May 1972 to replace the fire stations in Sloten and Oud Osdorp. Pieter gets its name from the code letter P for Poeldijkstraat. The station formerly housed a hose workshop, shoemaker and clothing depot; its current specialist role is responding to incidents involving hazardous substances.","sourceUrl":"https://www.brandweer.nl/kazerne/amsterdam-pieter/","center":[52.348825,4.84376]},{"modelId":"fire-station-zebra","name":"Kazerne Zebra","description":"Kazerne Zebra opened on IJdoornlaan in 1973 as Amsterdam-Noord grew. Its brick station has three red vehicle doors, ribbon windows and a separate tall hose tower. The Z came from the old fire post on Zamenhofstraat. The service chose Zebra from the English telephone alphabet because Zaandam could cause confusion in Amsterdam-Noord and Zulu was also unsuitable. The former Zamenhofstraat post now houses Noordje\u2019s art and language projects for young people.","sourceUrl":"https://www.brandweer.nl/kazerne/amsterdam-zebra/","center":[52.39614497764802,4.954761362465582]},{"modelId":"fire-station-weesp","name":"Kazerne Weesp","description":"Weesp\u2019s volunteer fire station moved from the Achtergracht to the Aetsveldselaan in 2011. Its history began in 1888 in a former telegraph and post office with five hand pumps. The present station combines a curved four-bay appliance hall with a timber-faced upper volume and distinctive trapezoidal glazing. ","sourceUrl":"https://www.brandweer.nl/kazerne/weesp/","center":[52.3025707,5.0449773],"routeDestination":{"center":[52.302535,5.044978],"note":"Source-supported public pedestrian entrance approach on southern frontage."}},{"modelId":"fire-station-driemond","name":"Kazerne Driemond","description":"Driemond\u2019s fire station is also known as Kazerne Maxima. Its two red glazed apparatus doors stand beside a taller brick and glass office wing at Lentestraat 30. The station hosts local safety days with the emergency services. ","sourceUrl":"https://www.brandweer.nl/kazerne/driemond/","center":[52.307008,5.01935]},{"modelId":"fire-station-anton","name":"Kazerne Anton","description":"ME-2 architects designed this 2016 station as an elbow around a private rear yard. Four gray brick shades echo the layers of stone and surrounding traffic. Three response vehicles leave from the raised ground floor; sports rooms occupy the lower level and recreation space sits above. A deliberate clean/dirty route keeps soot from equipment out of the living rooms.","sourceUrl":"https://www.brandweer.nl/kazerne/amsterdam-anton/","center":[52.307150805532515,4.973277542354208],"routeDestination":{"center":[52.306919,4.97352],"note":"Public Langbroekdreef approach beside the station driveway,27.6m from the former isolated apron point. Current mapped road coordinates cross-checked against sourced station plot; actual chosen destination remains Anton."}},{"modelId":"this-is-holland","name":"This is Holland","description":"Opened in2017, This is Holland uses moving seats and a panoramic screen for a simulated flight over Dutch landscapes. Its circular pavilion stands between Eye and A\u2019DAM Toren.","funFact":"The pavilion recalls the oil drums that once stood on Shell\u2019s Overhoeks site. Its raised silver drum houses the flight experience above a six-metre-high sawtooth glass foyer, supported by mushroom-shaped columns rising from the underground garage.","sourceUrl":"https://www.damastarchitects.nl/this-is-holland-amsterdam","center":[52.3842002,4.902329],"routeDestination":{"center":[52.3841332,4.9024943],"note":"OSM node 11182027586 public entrance on the southeast foyer; pin stays on the existing genuine extract."}},{"modelId":"luther-museum","name":"Luther Museum Amsterdam","description":"The museum occupies the historic regents\u2019 rooms of Wittenberg, the former Lutheran Diaconiehuis. The building\u2019s paired entrances once separated the elderly residents from the orphans; its two courtyards remain open within the large brick block.","funFact":"Wittenberg\u2019s two grand canal-side entrances originally led to separate departments: one for elderly residents and one for orphaned children.","sourceUrl":"https://luthermuseum.nl/nl/over-het-museum","center":[52.3655242,4.9088495],"routeDestination":{"center":[52.365537,4.908862],"note":"Current municipal2024panorama00113 and2025panorama02683 show museum banner and panel by west/photographic-right historic door; coordinate reconstructed on that surveyed frontage, exact address point preserved until route accessibility review."}},{"modelId":"huize-frankendael","name":"Huize Frankendael","description":"Frankendael is the last surviving country estate in the Watergraafsmeer, where wealthy Amsterdammers once built many summer retreats. Izaak Balde gave the house its present central pavilion and lower coach-house wings around 1733. Restaurant Merkelbach occupies a former coach house, named for city architect Ben Merkelbach, who moved into the house in 1957.","sourceUrl":"https://huizefrankendael.nl/nl/over/geschiedenis-huize-frankendael/","center":[52.351122,4.933403],"routeDestination":{"center":[52.351191,4.933559],"note":"Existing center falls on rear bay; sourced public main entrance is northeast. Root should only relocate pin if routing requires or improves actual entrance."}},{"modelId":"uilenburger-synagoge","landmarkId":"extract_landmarks_452804039","name":"Uilenburger Synagoge","description":"Built in 1766 for Amsterdam\u2019s Ashkenazi Jewish community, the Uilenburgersjoel has a three-aisled synagogue hall above a lower room originally used for ritual slaughter. Its broad bell-shaped front gable faces a forecourt behind a street wall. The restored building now hosts Jewish cultural and social gatherings, concerts and other events.","sourceUrl":"https://www.uilenburgersjoel.nl/the-uilenburger-synagogue/","additionalSources":["https://monumentenregister.cultureelerfgoed.nl/monumenten/5798","https://www.uilenburgersjoel.nl/wp-content/uploads/2024/03/01.Uilenburgersjoel-informatie-en-catering.pdf"]},{"modelId":"nieuwendammerkerk","landmarkId":"extract_landmarks_767085118","name":"Nieuwendammerkerk","description":"Hidden behind the Nieuwendammerdijk, this village church stands on Brede Kerkepad with its surrounding graveyard. The present hall church opened in 1849; its tower preserves a bell cast in Kampen in 1644 for the earlier church.","funFact":"A water-level stone inside recalls the 1916 flood. The timber roof uses a hammerbeam-like structure, while the tower bell is two centuries older than the present church.","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/508536","additionalSources":["https://nieuwendammerkerk.nl/gebouwen-nieuwendammerkerk/"]},{"modelId":"meerpadkerk","landmarkId":"extract_landmarks_1566771183","name":"Meerpadkerk","description":"This small white timber Mennonite meeting house in Nieuwendam was built by local carpenter Pieter Kater Gzn and opened on 9 July 1843. Its towerless hall, arched fanlight windows and classical doorway survive beside the Meerpad. It belongs to the United Mennonite Congregation of Amsterdam and is protected as Rijksmonument 6695.","sourceUrl":"https://www.doopsgezindamsterdam.nl/historie/meerpadkerk/","additionalSources":["https://kennis.cultureelerfgoed.nl/index.php/Monumenten/6695"]},{"modelId":"hannekes-boom","name":"Hannekes Boom","center":[52.3762934,4.9116163],"description":"Hannekes Boom is a waterside cafe and cultural meeting place at the head of the Dijksgracht. Its name recalls the guarded harbour openings that once used floating timber barriers. The present venue reopened in 2011 after its foundation won a municipal competition to revive the site.","funFact":"Its name refers to the historic guarded harbour openings: floating tree trunks on chains closed these passages each evening, with bells announcing the opening and closing.","sourceUrl":"https://hannekesboom.nl/en/history/","preferDescription":true},{"modelId":"posthoornkerk","name":"Posthoornkerk","center":[52.381461,4.890663],"description":"Pierre Cuypers designed this early Gothic revival basilica in 1860. Its narrow site led to two galleries above each side aisle; the twin-tower street front was added in 1887\u20131889. The former church now hosts cultural events and offices.","funFact":"The name came from an earlier concealed Catholic church behind Prinsengracht 7, at a former Haarlem post-coach premises. Residents organized to save the Posthoornkerk from demolition; restoration preserved its great central space for public activities.","sourceUrl":"https://stadsherstel.nl/monumenten/de-posthoornkerk/","preferDescription":true,"routeDestination":{"center":[52.3810493226956,4.890236419908126],"note":"Public forecourt gate on Haarlemmerstraat; derived from current BAG frontage and inspected 2025 municipal panorama, approximate within 2m. Preserve original destination unless routing requires public-entrance correction."}},{"modelId":"keizersgrachtkerk","landmarkId":"extract_landmarks_2099326007","name":"Keizersgrachtkerk","description":"Built in 1887\u20131888 for the Amsterdam Doleantie congregation, the Keizersgrachtkerk was designed by father and son G.B. and A. Salm. Its neo-Venetian facade places seven linked pointed windows below a large rose window, flanked by low towers. Inside, two galleries on cast-iron columns allowed a church planned for 1,600 worshippers to occupy a narrow canal-side plot. The organ of 1890 was D.G. Steenkuyl\u2019s last mechanical organ.","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/518347","additionalSources":["https://www.keizersgrachtkerk.nl/geschiedenis-van-de-keizersgrachtkerk/"],"preferDescription":true,"routeDestination":{"center":[52.3646801235429,4.8881806276757915],"note":"Photo-supported public main porch, 1.8m outward from actual Keizersgracht frontage midpoint; candidate must pass live network reachability. Preserve chosen destination on route failure."}},{"modelId":"gerard-dou-synagogue","landmarkId":"extract_landmarks_25099441","name":"Gerard Dou Synagogue","description":"The congregation Tesjoengat Israel (Hulpe Isra\xEBls) commissioned E.M. Rood to build this synagogue in 1891\u20131892. Its narrow street front conceals a prayer hall with galleries on three sides, originally seating 250 men and 70 women. The paired round-arched windows, David-star oculus and ceremonial doorway belong to its eclectic neo-Renaissance architecture.","funFact":"The congregation remained active in this concealed street building during the occupation, and the preserved synagogue hosted early services after liberation.","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/527843","additionalSources":["https://www.nihs.nl/synagoges/gerard-dou/"],"preferDescription":true,"routeDestination":{"center":[52.35709575612273,4.897850161190556],"note":"Centre of the hall street frontage matched to the ceremonial door in the 2005 elevation and 2025 municipal panorama."}},{"modelId":"lekstraat-synagoge","landmarkId":"extract_landmarks_665340356","name":"Lekstraatsynagoge","description":"Abraham Elzas designed this restrained modernist synagogue complex, completed in 1937, with a stone-faced main hall and a lower yellow-brick synagogue and residence wing. The small synagogue remains in use; the main hall later housed the Resistance Museum and an auction house.","funFact":"The Hebrew inscription on the otherwise largely blank front quotes 1 Kings 6:13. Elzas had worked with Le Corbusier; this modernist building stands among the Amsterdam School architecture of Plan Zuid.","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/526707","additionalSources":["https://www.nihs.nl/synagoges/lekstraat/","https://lekstraatsynagoge.nl/about-us/"],"preferDescription":true,"routeDestination":{"center":[52.34428997517323,4.902942362182297],"note":"Lekstraat 61 approach derived from current BAG frontage and municipal panorama."}},{"modelId":"petrus-en-paulus-kerk","landmarkId":"extract_landmarks_1828911806","name":"Sint-Petrus-en-Pauluskerk","description":"This Old Catholic church on Ruysdaelstraat was delivered in 1914 and, with its parsonage and schoolroom, forms one complex designed by Johan W.F. Hartkamp jr., a pupil of H.P. Berlage. It continues the hidden church De Ooievaar from the Barndesteeg.","funFact":"The church keeps a Dordrecht Rotating Tabernacle from 1789, a gift to the Amsterdam parish that reached it through De Ooievaar; one of its makers was Jacob van Strij.","sourceUrl":"https://nl.wikipedia.org/wiki/Sint-Petrus-en-Pauluskerk_%28Amsterdam%29","preferDescription":true},{"modelId":"maarten-lutherkerk","landmarkId":"extract_landmarks_404188843","name":"Maarten Lutherkerk","description":"The Maarten Luther Kerk is an Evangelical-Lutheran church in the Rivierenbuurt of Amsterdam-Zuid, designed by the architect F. Jantzen in the Amsterdam School style. Tall narrow windows climb the brick walls of the hall above a low band of small lights, and a slim green spire rises from the roof.","funFact":"The church's brick hall dates from 1937 according to the national building register (BAG), and it forms part of the Rivierenbuurt's Amsterdam School streetscape.","sourceUrl":"https://nl.wikipedia.org/wiki/Maarten_Luther_Kerk_%28Amsterdam%29","preferDescription":true},{"modelId":"museum-amsterdam-noord","landmarkId":"extract_landmarks_2034905768","name":"Museum Amsterdam Noord","description":"Museum Amsterdam Noord is a cultural-history museum on the corner of Zamenhofstraat and Meeuwenlaan in Amsterdam-Noord. Since April 2009 it has occupied the municipal bath house that was built in 1919 for the garden village of Vogeldorp, whose houses had no bathrooms. It holds a modest historical collection and a space for exhibitions, lectures and film evenings.","sourceUrl":"https://nl.wikipedia.org/wiki/Museum_Amsterdam_Noord","additionalSources":[]},{"modelId":"levend-paardenmuseum","landmarkId":"extract_landmarks_82936853","name":"Levend Paardenmuseum","description":"The Living Horse Museum (Levend Paardenmuseum) is housed in the Hollandsche Manege, the oldest riding school in the Netherlands. The school dates back to 1744; the present building, inspired by the Spanish Riding School in Vienna, was built in 1882. Its richly decorated interior has an iron roof frame, and the building has been a national monument since 1974.","sourceUrl":"https://en.wikipedia.org/wiki/Hollandsche_Manege","additionalSources":["https://nl.wikipedia.org/wiki/Hollandsche_Manege"]},{"modelId":"oudemanhuispoort","landmarkId":"extract_landmarks_1122909064","name":"Oudemanhuispoort","description":"The Oudemanhuispoort is a 17th-century complex between the Oudezijds Achterburgwal and the Kloveniersburgwal, built in a square plan as the Old Men's and Women's Hospital. It is now a main site of the University of Amsterdam's humanities faculty and a national monument. A covered passage through one wing links the two canals.","sourceUrl":"https://nl.wikipedia.org/wiki/Oudemanhuispoort","additionalSources":[]},{"modelId":"torture-museum","landmarkId":"extract_landmarks_417591223","name":"Torture Museum","description":"The Torture Museum stands on the Singel near the Bloemenmarkt, in a narrow brick canal house with a dark glass shopfront. It exhibits historical instruments of torture, though like many such museums it also shows devices that were seldom or never used in real history, such as the iron maiden, a literary invention of the 19th century.","funFact":"The Daily Telegraph called it one of the world's most unusual museums. It is not connected with the separate Museum of Medieval Torture Instruments elsewhere in Amsterdam.","sourceUrl":"https://en.wikipedia.org/wiki/Torture_Museum,_Amsterdam"},{"modelId":"theo-thijssen-museum","landmarkId":"extract_landmarks_1824871810","name":"Theo Thijssen Museum","description":"The Theo Thijssen Museum is devoted to the writer, teacher and politician Theo Thijssen. It is run by the Stichting Theo Thijssen and occupies the ground floor of Thijssen's birthplace at Eerste Leliedwarsstraat 16, a brick corner house with a bowed shop window.","funFact":"A plaque on the facade records that Theo Thijssen, author of Kees de Jongen, was born in this house.","sourceUrl":"https://nl.wikipedia.org/wiki/Theo_Thijssen_Museum"},{"modelId":"pathe-de-munt","landmarkId":"extract_landmarks_257271103","name":"Path\xE9 de Munt","description":"Path\xE9 de Munt is a large cinema in the centre of Amsterdam on the Vijzelstraat, close to Path\xE9 Tuschinski; the two cinemas border each other behind the shops on the Reguliersbreestraat. It has 13 screens on three floors with 1,829 seats in total, the largest room seating 318.","funFact":"When Path\xE9 de Munt opened in November 2000 it was the first multiplex cinema in Amsterdam's inner city.","sourceUrl":"https://nl.wikipedia.org/wiki/Path%C3%A9_de_Munt"},{"modelId":"houseboat-museum","landmarkId":"extract_landmarks_941219842","name":"Houseboat Museum","description":"The Woonbootmuseum, or Houseboat Museum, is dedicated to the history and culture of living on the water. It lies on the Prinsengracht, on the edge of the Jordaan, aboard the Hendrika Maria, a historic inland vessel from 1914.","funFact":"It is the only museum in the world specifically focused on houseboat living.","sourceUrl":"https://en.wikipedia.org/wiki/Woonbootmuseum"},{"modelId":"sint-olofskapel","landmarkId":"extract_landmarks_35124042","name":"Sint Olofskapel","description":"The Sint Olofskapel, also called the Oudezijds Kapel, is a Gothic-inspired brick chapel between the Zeedijk and the Nieuwebrugsteeg. The first chapel was built around 1440-1450 against a city gate; the present three-aisled building with its asymmetrical plan results from an expansion in 1644. Tall pointed windows light the gables, and the stone portal from 1644 on the Zeedijk carries the motto Spes altera vitae.","funFact":"The chapel's old wooden bell tower, which received a clockwork in 1543, was lost to a fire in 1820; today the chapel serves as a congress centre of the Barbizon hotel.","sourceUrl":"https://nl.wikipedia.org/wiki/Sint-Olofskapel","preferDescription":true},{"modelId":"koningskerk","landmarkId":"extract_landmarks_879972030","name":"Koningskerk","description":"The Koningskerk on the Van 't Hofflaan in Watergraafsmeer was designed by Wouter van de Kuilen and Cornelis Trappenburg and built between 1954 and 1956. A box-like hall with a striking freestanding tower, it is known for the early glass-in-concrete walls by Berend Hendriks, which to some observers give the facade the look of a crossword puzzle.","funFact":"The church was dedicated on 21 March 1956 as a Reformed church; since 1994 it has been used by the Evangelische Broedergemeente (Moravian Church).","sourceUrl":"https://nl.wikipedia.org/wiki/Koningskerk_(Amsterdam)","preferDescription":true},{"modelId":"nassaukerk","landmarkId":"extract_landmarks_1101340298","name":"Nassaukerk","description":"The Nassaukerk at De Wittenkade 111 in the Staatsliedenbuurt is an Amsterdam School church by H.G. Krijgsman of Zeist, who won the 1924 design competition. Built in 1925-1926 for the Gereformeerde Kerk, it has a floor plan in the shape of a Greek cross, large red-brick surfaces and parabolic window and interior forms, under steep roofs around a green clock tower.","funFact":"The church needed more than 450 foundation piles and was designed to seat 924 worshippers; it opened on 18 June 1926.","sourceUrl":"https://nl.wikipedia.org/wiki/Nassaukerk_(Amsterdam)","preferDescription":true},{"modelId":"club-panama","landmarkId":"n30170536","name":"Club Panama","description":"Club Panama occupies the former hydraulic harbour power station on Oostelijke Handelskade, built in 1885 in an eclectic neo-Gothic style. Its red brick walls are banded with natural stone and decorated with round-arch friezes, and the hall inside keeps an open roof of iron Polonceau trusses. Since 2001 it has been a nightclub, restaurant and theatre.","funFact":"The building first powered the cranes on the Handelskade; in 1899 its hydraulic system gave way to a direct-current plant and a new wing was added on the south side in the same style.","sourceUrl":"https://arcam.nl/architectuur-gids/panama/","additionalSources":["https://monumentenregister.cultureelerfgoed.nl/monumenten/523311","https://panama.nl/contact-us-2/"],"preferDescription":true},{"modelId":"compagnietheater","landmarkId":"extract_landmarks_1455669716","name":"Compagnietheater","description":"The Compagnietheater at Kloveniersburgwal 50 was built in 1792-1793 as a church for the Restored Evangelical Lutheran congregation, designed by Abraham van der Hart on the site of a former madhouse (dolhuis). A Hollands-Classicist building with a sculptural group by Anthonie Ziesenis on its facade, it was converted to a theatre in 1995-1996 by Francine Houben of Mecanoo and is a national monument.","funFact":"After the Lutheran congregations merged in 1952 the building briefly served as a bank archive before becoming a theatre.","sourceUrl":"https://nl.wikipedia.org/wiki/Compagnietheater"},{"modelId":"west-india-house","landmarkId":"extract_landmarks_1399359542","name":"West India House","description":"The West India House on Herenmarkt was the Amsterdam headquarters of the Dutch West India Company. Built in 1617 as a meat market and militia waiting room, it was rented by the company from 1623 and extended with two wings around a courtyard, tripling its size by 1647. A fire in 1975 was followed by restoration in 1978-1981; it now holds offices, the John Adams Institute and a municipal wedding hall.","funFact":"It was here in 1625 that the company directors ordered the building of a fort on Manhattan, the beginning of New Amsterdam and later New York. A bronze statue of Peter Stuyvesant stands in the courtyard.","sourceUrl":"https://en.wikipedia.org/wiki/West-Indisch_Huis"},{"modelId":"thomaskerk","landmarkId":"extract_landmarks_741771335","name":"Thomaskerk","description":"De Thomas, the Thomaskerk on Prinses Irenestraat in Amsterdam-Zuid, is a Protestant church designed by Karel Sijmons and built in 1966 for the Dutch Reformed congregation of the new Nieuw-Zuid district. Its low buff-brick volumes, ribbon windows and a bell frame of white concrete projecting from the facade are sober and entirely arranged around Word, Baptism and Communion. Sijmons took inspiration from Le Corbusier's chapel at Ronchamp, and the undulating roof inside recalls the sea the Israelites crossed. It is a municipal monument.","funFact":"Sijmons paid for the 1967 stained-glass crucifixion window by the Spanish artist Antonio Saura himself because he insisted it belonged in the church.","sourceUrl":"https://nl.wikipedia.org/wiki/Thomaskerk_(Amsterdam)","preferDescription":true},{"modelId":"willem-de-zwijgerkerk","landmarkId":"extract_landmarks_1347119904","name":"Willem de Zwijgerkerk","description":"The Willem de Zwijgerkerk at Olympiaweg 14 in the Stadionbuurt is a brick Amsterdam School church designed by Cornelis Kruyswijk and built in 1931 for the Dutch Reformed Church. A steep tiled nave roof with tall gables is flanked by lower pent-roofed aisles with clerestory windows, and a slender clock tower with a green copper top rises beside the entrance. Today it is a neighbourhood church of the Protestant Church in Amsterdam and a municipal monument.","funFact":"The church was built in 1930-31 together with the Moria parish hall and an old people's home (now student housing) in the same city block; its stained-glass windows by Kees Kuiler show Christmas, Easter and Pentecost.","sourceUrl":"https://nl.wikipedia.org/wiki/Willem_de_Zwijgerkerk_(Amsterdam)","preferDescription":true},{"modelId":"vrijburg","landmarkId":"extract_landmarks_563908011","name":"Vrijburg","description":"Vrijburg, Diepenbrockstraat 46, is the Remonstrant church of Amsterdam-Zuid. It was built in 1931-1933 on a plot at the point of the Zuider Amstelkanaal, Boerenwetering and Verlengde Diepenbrockstraat, when the area was still empty building land. A tall red-brick gable with a round-arched entrance faces the street, and the side facade runs along Herman Gorterstraat.","funFact":"The Remonstrants already had their hidden church on the Keizersgracht, but built this second church for the new southern expansion of the city; it was tendered in the winter of 1931-32 for 105,500 guilders and opened on 18 June 1933.","sourceUrl":"https://nl.wikipedia.org/wiki/Diepenbrockstraat_46","preferDescription":true},{"modelId":"van-gendt-hallen","landmarkId":"extract_landmarks_1351046417","name":"Van Gendt Hallen","description":"The Van Gendt Hallen, also called the Hallen van Stork or Werkspoorhallen, are five interlinked workshop halls of the former Werkspoor factory on Oostenburg. Designed by A.L. van Gendt and his brothers in functional brick with neo-Renaissance touches in the gables, they have stepped corbel friezes under shallow-arched gable tops, tall arched factory windows and long glazed roof lanterns. They have been a rijksmonument since 2001.","funFact":"The halls were built from 1898 to 1910 to satisfy an order for 40 locomotives and 400 wagons for South Africa; in 1903 one of them built the first cast-iron diesel ship engine, and halls 4 and 5 were partly burned in 1922 and rebuilt exactly to the original design.","sourceUrl":"https://nl.wikipedia.org/wiki/Hallen_van_Stork","preferDescription":true},{"modelId":"zuiderkerk","landmarkId":"extract_landmarks_684653190","name":"Zuiderkerk","description":"The Zuiderkerk (Southern Church) on Zuiderkerkhof was the first church built in Amsterdam specifically for the Protestant community. Hendrick de Keyser designed it and it was built between 1603 and 1611 as a Renaissance hall church of brick with sandstone dressings. Its tower, roughly 70 metres tall, rises in square and octagonal stages with clock faces, corner columns and a lead-covered lantern; the clock bears the date 1614. The church closed for worship in 1929 and now houses an information centre for urban development and a venue.","funFact":"Rembrandt and Saskia's son Titus was baptised here in 1641, and Claude Monet painted the tower with the church behind it around 1874.","sourceUrl":"https://nl.wikipedia.org/wiki/Zuiderkerk_(Amsterdam)","preferDescription":true},{"modelId":"muiderkerk","landmarkId":"extract_landmarks_1055638541","name":"Muiderkerk","description":"The Muiderkerk is a Protestant church on the Linnaeusstraat at the edge of the Oosterpark in Amsterdam-Oost. The original church of 1892 burned down in 1989, but its brick tower survived, and the present church was built against that old tower as part of a 1997 housing and office complex designed by architect Van Hoogevest. The tower, with its stone porch, rose windows and arched belfry, is what makes the building recognisable.","funFact":"Although the church burned in 1989, the tower stayed standing; it was restored in the early 2010s to repair neglected maintenance and the remaining fire damage. In 2008 a small square with an art object, the Wensplein voor vrede (Wish Square for Peace), opened to its south.","sourceUrl":"https://nl.wikipedia.org/wiki/Muiderkerk","preferDescription":true},{"modelId":"aron-schuster-synagoge","landmarkId":"extract_landmarks_86609524","name":"Raw Aron Schuster Synagoge","description":"The Raw Aron Schuster Synagogue, also called the Obrechtsjoel, stands on the corner of Jacob Obrechtplein and Heinzestraat in Amsterdam-Zuid and is the largest Ashkenazi synagogue still in use in the city. Harry Elte, a pupil of H.P. Berlage, designed it, and it was inaugurated on 18 May 1928. Its stern brick blocks, tower, covered entrance and far-projecting roof slabs show the influence of Willem Dudok and Frank Lloyd Wright. It became a national monument in 1995 and was restored by 1997.","funFact":"The building was named after Chief Rabbi Aron Schuster (1907-1994) only in 1973, when he retired and left Amsterdam for Jerusalem; he had served here since 1942. The first service after the war was held on Rosh Hashanah 1945.","sourceUrl":"https://nl.wikipedia.org/wiki/Raw_Aron_Schuster_Synagoge","preferDescription":true},{"modelId":"zevenlandenhuizen","landmarkId":"requested-zevenlandenhuizen","name":"Zevenlandenhuizen","description":"The Zevenlandenhuizen (Seven Countries Houses) are a row of seven houses at Roemer Visscherstraat 20-30a in the Vondelpark neighbourhood, designed by Tjeerd Kuipers in 1894 for the Amsterdam businessman Sam van Eeghen. Each house borrows the architecture of a different country: Germany (no. 20, pointed-arch Romantic windows), France (22, a Loire chateau), Spain (24, a Moorish villa in the manner of Granada), Italy (26, a palazzo), Russia (28, a church tower with an onion dome), the Netherlands (30, a Renaissance gabled house) and England (30a, a half-timbered cottage). The row is a national monument and a showpiece of the 19th-century taste for exotic styles.","funFact":"Every house carries its country's name carved into the facade, and the Russian house even has a little onion-domed tower rising over a Dutch street.","sourceUrl":"https://nl.wikipedia.org/wiki/Zevenlandenhuizen","additionalSources":["https://commons.wikimedia.org/wiki/Category:Zevenlandenhuizen"],"preferDescription":true},{"modelId":"klimhal","landmarkId":"requested-klimhal-amsterdam","name":"Klimhal Amsterdam","description":"Klimhal Amsterdam is a climbing hall on Naritaweg beside Sloterdijk station, built in 1996. Its steel frame is clad in dark brown standing-seam panels that lean in from both flanks to a ridge about 21 m up, so the whole hall reads as a curved, pointed sail. The glazed ends carry a white climbing wall standing proud of the glass; the interior offers several thousand square metres of climbing surface, among the largest in the Benelux.","funFact":"The hall is about 21 m tall, so its climbing routes are as high as a seven-storey building.","sourceUrl":"https://www.fijnuit.nl/3680/klimhal-amsterdam","preferDescription":true,"center":[52.38817,4.82791],"additionalSources":[{"title":"Klimhal Amsterdam (Fijn Uit)","url":"https://www.fijnuit.nl/3680/klimhal-amsterdam"},{"title":"BAG pand 0363100012150166 (built 1996, sports use)","url":"https://api.pdok.nl/kadaster/bag/ogc/v2/collections/pand/items?identificatie=0363100012150166&f=json"}]},{"modelId":"symphony","landmarkId":"requested-symphony","name":"Symphony","description":"Symphony is a block on the south side of Gustav Mahlerplein in the Zuidas business district: a 29-storey, 105 m residential tower and a wider 97 m office tower, standing on a shared low-rise base with shops, a hotel and an art centre. Pi de Bruijn of De Architekten Cie designed the towers with INBO architecten, and AWG architecten designed the base. Both towers are clad in banded orange-red brick, so the pair reads as one composition.","funFact":"The towers are nicknamed the orange giants of the Zuidas, because their brick bands glow orange in low sun.","sourceUrl":"https://zuidas.nl/en/threesixty_info/amsterdam-symphony-2/","preferDescription":true,"center":[52.33618,4.87385],"additionalSources":[{"title":"Zuidas: Amsterdam Symphony","url":"https://zuidas.nl/en/threesixty_info/amsterdam-symphony-2/"},{"title":"De Architekten Cie: Amsterdam Symphony","url":"https://www.cie.nl/Amsterdam-Symphony?lang=nl"},{"title":"BAG pand 0363100012128931 (built 2010)","url":"https://api.pdok.nl/kadaster/bag/ogc/v2/collections/pand/items?identificatie=0363100012128931&f=json"}]},{"modelId":"ij-toren","landmarkId":"extract_landmarks_1963830588","name":"IJ-toren","description":"The IJ-toren on Piet Heinkade is a glass office tower rising from the same podium as Amsterdam's Passenger Terminal, beside the IJ. It was finished in 2002, first meant for Bank Labouchere as the Labouchere tower, then briefly the Dexia tower, before being named after the waterway. Since a 2013 refit it trades as the UP Office Building. Stepped glass volumes with green-tinted horizontal bands make it one of the tallest buildings of the eastern docklands.","funFact":"Architecture critic Hans Ibelings called it extraordinarily flat in 2003, one of the two low points of the Eastern Docklands; it is the second Amsterdam tower called IJ-toren, after a 1998 apartment tower on the Veemkade.","sourceUrl":"https://nl.wikipedia.org/wiki/IJ-toren_(Piet_Heinkade)","preferDescription":true,"additionalSources":[{"title":"Wikipedia: IJ-toren (Piet Heinkade)","url":"https://nl.wikipedia.org/wiki/IJ-toren_(Piet_Heinkade)"},{"title":"BAG pand 0363100012090447 (built 2002)","url":"https://api.pdok.nl/kadaster/bag/ogc/v2/collections/pand/items?identificatie=0363100012090447&f=json"}]},{"modelId":"sea-palace","landmarkId":"n13404202880","name":"Sea Palace","description":"Sea Palace is a three-storey Chinese restaurant afloat on a pontoon beside Oosterdokskade, a short walk from Centraal Station. Its three stacked green-glazed-tile roofs, each with a red rim and corners swept sharply upward, and its red columns and gold-medallion balustrades follow the Cantonese pavilion style. Guests dine on the lower floors, and the top floor opens onto a roof terrace.","funFact":"Sea Palace has floated beside Oosterdokskade since 1984 and is known for handmade dim sum. It is a vessel rather than a building, so the Dutch BAG register holds no pand for it.","sourceUrl":"https://seapalace.nl/en/about-us/","additionalSources":["https://seapalace.nl/en/","https://seapalace.nl/en/directions/"],"preferDescription":true},{"modelId":"de-school","landmarkId":"n2811980599","name":"De School (Tilla Tec)","description":"This long concrete slab with ribbons of red-framed windows is a former technical school from the late 1960s, on Dr. Jan van Breemenstraat. A low saw-tooth workshop wing runs off its north side, and the entrance sits under a flat canopy beside a green-framed concrete pavilion. From 2016 it housed De School, a club, restaurant, gallery and gym, and the Tilla Tec venue now uses the same building.","funFact":"The club De School ran its 24-hour dance floor in the school's old bicycle store in the basement, and closed in January 2024 when its municipal permits expired.","sourceUrl":"https://en.wikipedia.org/wiki/De_School","additionalSources":["https://djmag.com/top100clubs/2019/57/De-School","https://www.tillatec.com/"],"preferDescription":true},{"modelId":"west-indisch-pakhuis","landmarkId":"extract_landmarks_76787173","name":"West Indian Warehouse","description":"The West India Company's warehouse of 1641-1642 at 's-Gravenhekje 1A is a four-storey red-brick block banded with cream natural stone. Its long front carries two trapezium gables with oeils-de-boeuf and date stones reading ANNO and 1642, split by a triangular pediment with the company's monogram, and the lower tier still has the barred windows and tall loading doors of a working warehouse. Upper floors keep their blue shutters.","funFact":"The two gables each carry a plaque, one reading ANNO and the other 1642, so the building spells out its own date across the roofline.","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/1222","additionalSources":["https://commons.wikimedia.org/wiki/Category:West-Indisch_Pakhuis"],"preferDescription":true},{"modelId":"christ-church-groenburgwal","landmarkId":"extract_landmarks_369277545","name":"Church of England (Christ Church)","description":"Christ Church, the Anglican church at Groenburgwal 42, hides a much older building: a cloth hall of 1626 from the Staalhof, which the Episcopal congregation took over in 1771. Its pointed-arch brick front of 1829, with a tall four-lancet window in the central gable, two-lancet and three-lancet side windows, stone-capped piers and copper pinnacles, is among the first neo-Gothic facades in the Netherlands.","funFact":"Rembrandt's 'Staalmeesters' was painted for the Staalhof, the cloth-sampling hall this building was once part of; the Anglican congregation later used the room where the sampling officials met.","sourceUrl":"https://nl.wikipedia.org/wiki/Christ_Church_(Amsterdam)","additionalSources":["https://monumentenregister.cultureelerfgoed.nl/monumenten/1269"],"preferDescription":true},{"modelId":"ljg-synagoge","landmarkId":"extract_landmarks_1186428295","name":"LJG Synagogue","aliases":["Liberal Jewish Congregation","Reform Jewish congregation","Reform synagogue"],"description":"The Liberal Jewish Congregation of Amsterdam (LJG) moved into this synagogue and cultural centre on the Zuidelijke Wandelweg in August 2010, after its 1966 building on Graafschapstraat was sold and demolished. A free-standing four-storey grey block on its own islet beside the Rivierenbuurt, it is skinned in a scatter of white perforation dots that thicken into clouds near the parapet, with a star-shaped glazed opening cut into the long walls.","funFact":"The north end wall carries three lines of Hebrew text written in the same white dots as the perforation pattern; since 2014 the islet it stands on has been called Jacob Soetendorpeiland, after the congregation's postwar rabbi.","sourceUrl":"https://nl.wikipedia.org/wiki/Liberaal_Joodse_Gemeente_Amsterdam","additionalSources":["https://commons.wikimedia.org/wiki/File:Kop_Zuidas_41.jpg"],"preferDescription":true},{"modelId":"trippenhuis","landmarkId":"trippenhuis","name":"Trippenhuis","description":"The Trippenhuis (Kloveniersburgwal 29) was built in 1660-1662 by Justus Vingboons for the arms-trading brothers Louys and Hendrick Trip. It is two full houses behind one palace-like sandstone front, seven windows wide, with eight giant fluted Corinthian pilasters, a triangular pediment on four of them and chimneys shaped like mortars as a nod to the family's guns and munitions. The Royal Netherlands Academy of Arts and Sciences has owned it since 1887.","funFact":"The pilasters come in an even number, because classical rules forbade one in the axis of a house, so the dividing wall between the two homes sits behind the middle row of windows, which were originally blind. From 1817 to 1885 the building also housed the national museum, where Rembrandt's Night Watch hung before it moved to the Rijksmuseum.","sourceUrl":"https://en.wikipedia.org/wiki/Trippenhuis","additionalSources":["https://nl.wikipedia.org/wiki/Trippenhuis"],"preferDescription":true},{"modelId":"american-hotel","landmarkId":"american-hotel","name":"American Hotel","description":"The American Hotel on Leidseplein (Leidseplein 28) was built in 1900-1902 to designs by Willem Kromhout and H.G. Jansen, replacing a first American Hotel of 1882 by Cornelis Steinigeweg. Its brick-and-stone corner block with a turreted tower is a landmark of Dutch Jugendstil (Art Nouveau) in the Berlage manner and is a national monument, as is the 1927-1928 extension. Its Cafe Americain, with the Jugendstil interior, is still the hotel's public living room.","funFact":"The cafe holds what is described as the oldest reading table in Amsterdam, a long table where guests browse the newspapers and magazines. Dancer Mata Hari is said to have spent her wedding night in the hotel in July 1895, and a Mata Hari suite is still let there.","sourceUrl":"https://en.wikipedia.org/wiki/American_Hotel,_Amsterdam","additionalSources":["https://nl.wikipedia.org/wiki/American_Hotel"],"preferDescription":true},{"modelId":"hotel-de-l-europe","landmarkId":"hotel-de-l-europe","name":"Hotel de l'Europe","description":"Hotel de l'Europe (now De L'Europe Amsterdam, Nieuwe Doelenstraat 2-14) opened in 1896, designed in neo-Renaissance style by Willem Hamer Jr. It stands on the site of the Rondeel, a round tower of the 1480s city wall that guarded the Amstel, and the curved river front still echoes that tower. Red brick banded with white stone, turreted corners and a mansard roof with stone-framed dormers overlook the Munt, where the Amstel flows into the Rokin. It has been a national monument since 2001.","funFact":"Alfred Hitchcock used the hotel as a location for Foreign Correspondent (1940), just before the Second World War, and Freddy's Bar is named after the brewer Freddy Heineken. The hotel took its name from an older Hotel de l'Europe on the Prins Hendrikkade, which belonged to the same company.","sourceUrl":"https://en.wikipedia.org/wiki/De_L%27Europe_Amsterdam","additionalSources":["https://nl.wikipedia.org/wiki/De_L%27Europe_Amsterdam"],"preferDescription":true},{"modelId":"vondelkerk","landmarkId":"requested-vondelkerk","name":"Vondelkerk","description":"The Vondelkerk at Vondelstraat 120 is the neo-Gothic brick church that Pierre Cuypers designed for the Vondelpark quarter. Built in 1872-1880 as the Roman Catholic Church of the Sacred Heart, it is a cross-shaped basilica with two round stair towers flanking its gabled entrance and an octagonal crossing tower, originally about 50 m high, that was meant to be seen and heard from afar. Cuypers set it on an oval island so that Vondelstraat splits to pass on both sides; it was the first free-standing church built in Amsterdam since the Middle Ages. The model shows it as it stood before the New Year's Eve fire of 2026, which brought down the main tower and roof but left the walls standing.","funFact":"After the church lost its wooden tower and roof in a fire on 8 November 1904, Cuypers' son Joseph rebuilt the tower slightly lower; the church was deconsecrated in 1977 and has been used as a concert hall, wedding venue and office space.","sourceUrl":"https://nl.wikipedia.org/wiki/Vondelkerk","additionalSources":["https://commons.wikimedia.org/wiki/Category:Vondelkerk"],"preferDescription":true},{"modelId":"lloyd-hotel","landmarkId":"n331837646","name":"Lloyd Hotel","description":"The Lloyd Hotel on Oostelijke Handelskade is a large brick complex that Evert Breman designed for the Koninklijke Hollandsche Lloyd shipping line. Built between 1918 and 1921, it was meant as a hostel for emigrants waiting to sail to South America and doubled as advertising for the line. Its steep tiled roof, the stepped Dutch gables lettered LLOYD:HOTEL and the slender entrance tower with a clock, lantern and dome make it one of the best-known buildings on the Eastern Docklands. It later served as a refugee shelter, a prison and artists' studios before reopening as a hotel in 2004, and it has been a national monument since 2001.","funFact":"The building ended up costing eight times its original estimate, which helped bankrupt the shipping line in 1936; the city bought it, and over the following decades it held Jewish refugees, wartime detainees and, from 1963, a youth detention centre.","sourceUrl":"https://nl.wikipedia.org/wiki/Lloyd_Hotel_(hotel)","additionalSources":["https://en.wikipedia.org/wiki/Lloyd_Hotel","https://monumentenregister.cultureelerfgoed.nl/monumenten/523289"],"preferDescription":true},{"modelId":"ronde-lutherse-kerk","landmarkId":"requested-ronde-lutherse-kerk","name":"Ronde Lutherse Kerk","description":"The Ronde Lutherse Kerk, also called the Koepelkerk, stands where the Singel meets the Kattengat. Adriaan Dortsman built it in 1668-1671 for the growing Lutheran congregation as a round church under a copper dome, with a small lantern on top where the Lutheran swan is shown. Lutherans were not allowed a church tower, so the dome took its place on the skyline. Fire destroyed it in 1822 and again damaged the dome in 1993; the rebuilt dome is copper-coloured rather than green. The church later became a concert and congress hall linked to the hotel across the street.","funFact":"After the 1822 fire only the walls were left; the church was rebuilt in 1823-1826 with a higher dome and Roman-style coffers, and it is still counted as the most Baroque building of the seventeenth century in the Netherlands.","sourceUrl":"https://nl.wikipedia.org/wiki/Ronde_Lutherse_Kerk","additionalSources":["https://monumentenregister.cultureelerfgoed.nl/monumenten/2207"],"preferDescription":true},{"modelId":"hotel-okura","landmarkId":"n2817713466","name":"Hotel Okura Amsterdam","description":"Hotel Okura Amsterdam stands on Ferdinand Bolstraat beside the Amstelkanaal and was the first European hotel of the Japanese Okura chain. The Dutch architects Bernard Bijvoet and Gerard Holt designed it with the Japanese architects Yoshiro Taniguchi and Yozo Shibata, and Prince Claus opened it in September 1971. Its 23 storeys rise 78 metres from a wide low podium, and the slab tower ends in a broad overhanging flat canopy that gives the skyline of De Pijp a Japanese roof silhouette. When it opened it was the second-tallest building in Amsterdam, after Toren Overhoeks. The rooftop restaurant Ciel Bleu on the 23rd floor has held two Michelin stars.","funFact":"The lit canopy at about 75 metres works as a weather barometer for the neighbourhood: its lighting shows blue for sunny weather tomorrow, green for bad weather and white for changeable conditions. There is also no 13th floor.","sourceUrl":"https://nl.wikipedia.org/wiki/Hotel_Okura_Amsterdam","additionalSources":["https://en.wikipedia.org/wiki/Hotel_Okura_Amsterdam"],"preferDescription":true},{"modelId":"coymanshuis","landmarkId":"requested-coymanshuis","name":"Coymanshuis","description":"The Coymanshuis at Keizersgracht 177 is the first known architectural design by Jacob van Campen, drawn in 1625 for the trader-banker Balthasar Coymans and his brother Johannes. Its eight-bay brick front is organised by pilasters, Ionic on the bel-etage and Composite on the floor above, a classical vocabulary that was new to Amsterdam's canal houses. The cross windows were replaced by sashes around 1780, and in 1876 the attic became a full storey when the house turned into a secondary school. Since 2003 it has been the Dutch head office of Amnesty International.","funFact":"In 1631 the architects Cornelis Danckerts and Salomon de Bray published the front and plan in Architectura Moderna and claimed that every visitor to the city who values architecture should come and see it; Van Campen went on to design Amsterdam's Town Hall, now the Royal Palace on the Dam.","sourceUrl":"https://nl.wikipedia.org/wiki/Coymanshuis","additionalSources":["https://en.wikipedia.org/wiki/Coymanshuis","https://monumentenregister.cultureelerfgoed.nl/monumenten/2271"],"preferDescription":true},{"modelId":"artis-aquarium","landmarkId":"requested-artis-aquarium","name":"Artis Aquarium","description":"The Aquarium building of Artis, at Plantage Middenlaan 53, was designed by Gerlof Bartholomeus Salm and his son Abraham and opened in 1882. It is a neoclassical hall with a tetrastyle Corinthian portico, a double flight of stairs, a pediment with a painted fish mural and the motto Natura Artis Magistra on the frieze. Behind the street front the aquaria face the garden, and a dome at the east end once held a lecture hall. In the twentieth century it housed the University of Amsterdam's Zoological Museum; after a restoration from 2021 to 2025 the aquarium reopened to the public in June 2026.","funFact":"The weight of the tanks and their glass panes required 1,740 wooden piles, and the cellars hold huge reservoirs of gravel and coarse sand that purified the water; the first fresh- and salt-water basins were filled in 1882 with North Sea fish and Dutch freshwater species.","sourceUrl":"https://nl.wikipedia.org/wiki/Aquariumgebouw","additionalSources":["https://nl.wikipedia.org/wiki/Artis"],"preferDescription":true},{"modelId":"krasnapolsky","landmarkId":"n251150450","name":"Grand Hotel Krasnapolsky","description":"The Grand Hotel Krasnapolsky, now the Anantara Grand Hotel Krasnapolsky, fills a long block on the east side of the Dam. It began in 1865 when Adolph Wilhelm Krasnapolsky bought the failing Nieuwe Poolse Koffiehuis on the Warmoesstraat and turned it into a popular restaurant with a billiard room. He bought the neighbouring houses, added hotel rooms around 1879, and built a glass-and-iron Winter Garden with a domed roof in the back garden to a design by G.B. Salm. After the Second World War the hotel grew south to the Pijlsteeg and north to the Sint Jansstraat, and its address changed from Warmoesstraat 187-205 to Dam 9-15.","funFact":"The Winter Garden, with its electric lighting, was so novel that it is said to have inspired Gerard Philips to start a light-bulb factory; by the end of the 19th century the hotel was the only one in Amsterdam with hot water and a telephone in every room.","sourceUrl":"https://nl.wikipedia.org/wiki/Grand_Hotel_Krasnapolsky","additionalSources":["https://en.wikipedia.org/wiki/Grand_Hotel_Krasnapolsky"],"preferDescription":true},{"modelId":"fatih-moskee","landmarkId":"extract_landmarks_1997051448","name":"Fatih Mosque","description":"The Fatih Mosque on the Rozengracht occupies the former Sint-Ignatiuskerk, a Jesuit church designed by H.W. Valk and opened in 1929 with a double-tower front 40 metres high and room for 600 worshippers. Its brick front keeps three pointed door arches under a gable with a star-patterned rose window, flanked by the two towers. Since 1981 it has been a mosque of the Islamic Foundation of the Netherlands, named after the Ottoman sultan Mehmed II.","funFact":"The congregation now prays towards the old main entrance, where the mihrab stands, so people enter through a small side door, and shops fill the three pointed doorways on the Rozengracht; the most visible change outside is that crescents replaced the crosses on the towers.","sourceUrl":"https://nl.wikipedia.org/wiki/Fatih-moskee_(Amsterdam)","additionalSources":["https://www.wikidata.org/wiki/Q674125"],"preferDescription":true},{"modelId":"chassekerk","landmarkId":"requested-chassekerk","name":"Chass\xE9kerk","description":"The Chass\xE9kerk, Karel Petrus Tholens's former Roman Catholic Church of Our Lady of Perpetual Help, was built in 1924-26 on Chass\xE9straat in a style influenced by the Amsterdam School: large plain brick surfaces, a broad column-free nave with narrow aisles under one great roof, and two slender towers flanking a porch of round arches. Closed in 1998 and nearly demolished, it was saved by neighbourhood opposition and now houses Chass\xE9 Dance Studios, a ballet school and a hotel in the old rectory.","funFact":"Squatters occupied the church in 2004, and after the housing corporation's demolition plans were dropped, its crypt was dug out in the 2010s to make one of the largest cellars in an existing Amsterdam building.","sourceUrl":"https://nl.wikipedia.org/wiki/Chass%C3%A9kerk","additionalSources":["https://www.wikidata.org/wiki/Q2189632"],"preferDescription":true},{"modelId":"pakhuis-de-zwijger","landmarkId":"n6933045932","name":"Pakhuis de Zwijger","description":"Pakhuis de Zwijger on Piet Heinkade was built in 1933-34 as a cold store for perishable goods, in the Nieuwe Bouwen style, to a design by J. de Bie Leuveling Tjeenk and K. Bakker. Its brick box of small square windows overhangs the quay on cantilevered concrete columns, and tall stair towers with projecting caps run up the front. It stood empty and was threatened with demolition before it was made a national monument in 2001 and restored by Stadsherstel Amsterdam. Since 2006 it has housed cultural organisations and the public programme that carries its name.","funFact":"A bridge over the IJhaven was planned straight through the warehouse; in the end the Jan Schaeferbrug (opened 2001) was built with the monument kept, and its roadway still runs through the building.","sourceUrl":"https://nl.wikipedia.org/wiki/Pakhuis_de_Zwijger","additionalSources":["https://dezwijger.nl/"],"preferDescription":true},{"modelId":"victoria-hotel","landmarkId":"n237912528","name":"Park Plaza Victoria Amsterdam","description":"The Victoria Hotel stands on the corner of Damrak and Prins Hendrikkade, opposite Centraal Station. It opened on 19 August 1890 to a design by the German-born architect Johann Friedrich Henkenhaf, who also ran the company, and it was the first hotel in the Netherlands with electric light in every guest room and double windows against street noise. Its neo-Renaissance natural-stone front, mansard roof and domed corner tower made it a landmark of the new station district, and it has been a protected monument since 2001. Today it is the Park Plaza Victoria.","funFact":"Henkenhaf could not buy two small old houses on Prins Hendrikkade, so he simply built the hotel around them; their two little gables are still enclosed by the hotel's front.","sourceUrl":"https://nl.wikipedia.org/wiki/Victoria_Hotel","preferDescription":true},{"modelId":"woongebouw-wladiwostok","landmarkId":"woongebouw-wladiwostok","name":"Woongebouw Wladiwostok","description":"Wladiwostok closes the west side of Azartplein on Java-eiland with a nine-storey wall of anthracite brick whose facade is bent into an arc that follows the tram turning loop in front of it. Jo Crepain designed it for the housing association Het Oosten and its future residents, who formed their own association; it was built around 1994 with 72 rental flats and maisonnettes and 13 business units. A facade-wide flight of steps leads up to the business units, and a stack of planted balconies marks the centre of the front. It won the Pyramide Wonen prize in 1998, and since about 2014 its roof has been covered with solar panels.","funFact":"The name is the Dutch spelling of Vladivostok, the Russian port whose name means 'rule the East' - a pun on the corporation Het Oosten. In May 2026 residents put a vane on the roof mast in the shape of the theatre ship Azart, the square's namesake.","sourceUrl":"https://nl.wikipedia.org/wiki/Woongebouw_Wladiwostok","preferDescription":true},{"modelId":"de-nederlandsche-bank","landmarkId":"de-nederlandsche-bank","name":"De Nederlandsche Bank","description":"The head office of the Dutch central bank stands on the Frederiksplein, where the Westeinde meets the Singelgracht. Marius Duintjer won the commission in a competition and built it between 1961 and 1968: a low, square block of about 110 by 120 metres raised on columns, with a slender office tower of roughly 70 metres beside it. Its concrete walls are clad in red-brown stoneware tiles meant to echo the brickwork of Amsterdam, and the tower's window strips get shorter as it rises. Mecanoo restored the building and reopened it to the public in 2025, and the round glass tower added to the courtyard in 1990 has been demolished.","funFact":"Some residents said the red-brown facade tiles looked like bathroom tiles, but the architect chose them to match Amsterdam brick, and the renovation kept the colour. The tower was also deliberately aligned with the long view down the Utrechtsestraat.","sourceUrl":"https://arcam.nl/architectuur-gids/de-nederlandsche-bank-2/","additionalSources":["https://www.amsterdamsebinnenstad.nl/binnenstad/297/nederlandsche-bank.php","https://www.architectuur.org/bouwwerk/658/De_Nederlandsche_Bank.html","https://www.archdaily.com/1039156/de-nederlandsche-bank-mecanoo"],"preferDescription":true},{"modelId":"hotel-jakarta","landmarkId":"hotel-jakarta","name":"Hotel Jakarta","description":"Hotel Jakarta fills the western tip of Java-eiland with an eight-storey V-shaped block, designed by the architecture firm SeARCH and opened in summer 2018. Its upper floors are dark panels pierced by a grid of timber-lined loggias, one for each room, and its two-storey glass plinth faces the water. The glazed point of the V shelters a subtropical garden, partly open to the public and planted with the Hortus Botanicus. Behind a timber structure of columns and walls, the rooms were prefabricated off site and hoisted into place, and the building is energy neutral.","funFact":"The Javakade name recalls the harbour's old trade with the Dutch East Indies, and so does the hotel: a perforated aluminium panel on the east facade shows the silhouette of a VOC ship. The building won the public prize at the Amsterdam Architecture Prize in 2019.","sourceUrl":"https://nl.wikipedia.org/wiki/Hotel_Jakarta","preferDescription":true},{"modelId":"odessa","landmarkId":"n4594648817","name":"Odessa","description":"Odessa is a former Ukrainian cargo ship moored on the Veemkade quay in the former Eastern Docklands, converted into a restaurant and party boat. Its black tarred-plank hull carries tall woven-bamboo screens round the bow and stern decks, hung with barrels of climbing plants, and a glass geodesic dome on the bow block. A low glass lounge with a row of scalloped roof segments sits amidships, and the sun deck above offers a view over the IJ and the skyline.","funFact":"The ship cannot sail any more: it is permanently berthed at Veemkade 259, and because it is a vessel the Dutch BAG register holds no building for it, only a berth object. Today the operator, Odessa Journey, runs ecstatic dance nights on board.","sourceUrl":"https://www.inyourpocket.com/netherlands/amsterdam/venues/Odessa","additionalSources":["https://www.odessa.amsterdam/","https://www.timeout.com/amsterdam/restaurants-and-cafes/odessa"],"preferDescription":true},{"modelId":"hilton-amsterdam","landmarkId":"hilton-amsterdam","name":"Hilton Amsterdam","description":"The Hilton on Apollolaan is a gently kinked, nine-storey slab of hotel rooms, designed by Huig Maaskant with the firm De Vlaming en Salm and opened in May 1962 as the first Dutch hotel of an international chain. Its concrete floor slabs show as white bands over ribbons of windows between dark piers, a windowless grey-brick lift and stair house breaks the front, and the entrance sits under a far-projecting flat canopy. A low podium of lobby, restaurant and ballroom stretches towards the Noorder Amstelkanaal. The hotel is a national monument (rijksmonument 532205) from the post-war reconstruction programme.","funFact":"John Lennon and Yoko Ono held their 1969 Bed-In for Peace here: after their wedding on 20 March they stayed in the presidential suite from 25 to 31 March, receiving the world's press in bed. The suite was room 902 then and was renumbered 702 during a later renovation.","sourceUrl":"https://en.wikipedia.org/wiki/Hilton_Amsterdam","additionalSources":["https://kennis.cultureelerfgoed.nl/index.php/Monumenten/532205","https://nl.wikipedia.org/wiki/Hilton_Amsterdam_Hotel"],"preferDescription":true},{"modelId":"booking-hq","landmarkId":"booking-hq","name":"Booking.com headquarters","description":"The head office of Booking.com on Oosterdokskade 163 fills the eastern tip of Oosterdokseiland, a quarter-circle plot between Ton de Leeuwstraat, Oosterdoksstraat and the quay. Ben van Berkel's UNStudio designed it as a glass campus meant to mirror the water of the Oosterdok, its glazing broken by recesses, ramps, terraces and walkways, with a rectangular residential tower of 41 apartments (and the Club 11 venue on top) at one end. Construction ran from July 2018 until the building was delivered in December 2022, and about 5,000 staff work on 63,500 m2 of office space. It replaced the 1968 Post CS building of Merkelbach and Elling.","funFact":"The whole complex hangs from a steel structure of about 6,000 tonnes, the same amount as the Erasmus Bridge, and designed like a tree: slim at the base and branching further up. Club 11 on top of the tower is a nod to the old Post CS building that stood on almost the same spot.","sourceUrl":"https://nl.wikipedia.org/wiki/Hoofdkantoor_van_Booking.com","additionalSources":["https://nl.wikipedia.org/wiki/Oosterdokseiland","https://api.data.amsterdam.nl/v1/bag/panden/0363100012250152/"],"preferDescription":true},{"modelId":"shell-technology-centre","landmarkId":"shell-technology-centre","name":"Shell Technology Centre Amsterdam","description":"This dark-brick research campus on the Grasweg in Amsterdam-Noord was built between 2005 and 2009 by Arcadis Architecten and Van Mourik as the new home of Shell's Amsterdam laboratory, with about 80,000 m2 of offices, laboratories, test halls and workshops. Crown Prince Willem-Alexander opened it in September 2009. The lab itself goes back to 1914, when the Bataafsche Petroleum Maatschappij started it with nine people on a 27-hectare site; since 2021 the complex is open to start-ups, universities and companies as the Energy Transition Campus Amsterdam, with around a thousand people working here.","funFact":"In 1954 the Shell laboratory in Amsterdam became the first Dutch company to put an electronic computer into service, the second computer in the whole country after the ARRA I. Today its engineers design and build most of the roughly 1,300 test rigs on the campus themselves.","sourceUrl":"https://nl.wikipedia.org/wiki/Energy_Transition_Campus_Amsterdam","additionalSources":["https://nl.wikipedia.org/wiki/Overhoeks_(Amsterdam)","https://api.data.amsterdam.nl/v1/bag/panden/0363100012202175/"],"preferDescription":true},{"modelId":"kohnstammhuis","landmarkId":"kohnstammhuis","name":"Kohnstammhuis","description":"The Kohnstammhuis closes the head of Wibautstraat, a ten-storey block of yellow brick and exposed concrete designed by the state architect Gijsbert Friedhoff with M. Bolten and built in 1954-1958 as the Amsterdam tax office on the site of the old Weesperpoort railway station. Its symmetrical street front has a double-height entrance hall behind a colonnade of round concrete pilasters and tall windows, brick end pavilions with stairs and coats of arms, a patterned frieze under a pent roof, and a plain slab of small windows above. A seven-storey cross wing was added in 1970 (Bolten and Jo Vegter). The tax authority left in 1994; the Hogeschool van Amsterdam took the building over and named it after the educationalist Philip Kohnstamm. It has been a national monument (rijksmonument 530868) since 2009.","funFact":"When it opened in 1958 it was the tallest office building in Amsterdam, about 48 m, and insiders nicknamed the grey tax office \\"het grijze monument van de richtige heffing\\" (the grey monument of the proper levy); the ninth-floor canteen still has stained glass by H. Telkamp, Frans Nols and K. Wenckebach.","sourceUrl":"https://nl.wikipedia.org/wiki/Kohnstammhuis","additionalSources":["https://monumentenregister.cultureelerfgoed.nl/monumenten/530868"],"preferDescription":true},{"modelId":"vriesseveem-9","landmarkId":"vriesseveem-9","name":"Piet Hein Buildings","description":"The Piet Hein Buildings are an office complex of four linked units on Piet Heinkade, next to the Passenger Terminal Amsterdam on the southern bank of the IJ. Designed by Hans van Heeswijk Architects, construction began in 2008 and the complex was finished in 2013-2014. A long four-storey block with harbour views sits above a ground-level garage for touring coaches, while nine-storey blocks with views over the city and the railway tracks face the Piet Heinkade; a transparent public hall connects the entrance lobbies, and the whole complex shares one underground car park. The site was once lined with warehouses and cranes, and the new row of buildings replaces that harbour character with an urban street front of grey cladding and vertical window strips.","funFact":"The outer walls of the coach garage are built of glass blocks that glow at night, which is why the building's east end reads as a lantern beside the cruise terminal.","sourceUrl":"https://www.heeswijk.nl/piet-hein-buildings&lang=en","additionalSources":["https://archilovers.com/projects/159968/piet-hein-buildings.html"],"preferDescription":true},{"modelId":"scheepvaartmuseum","landmarkId":"extract_landmarks_961954901","name":"Het Scheepvaartmuseum","description":"\u2019s Lands Zeemagazijn was built in 1656 by Daniel Stalpaert on the new island of Kattenburg as the naval arsenal of the Amsterdam Admiralty: a square, four-winged block of pale stone round a courtyard, where rigging, sails, cannon and provisions for the fleet were stored, with a pedimented pavilion in the middle of each side. Since 1973 it has housed the national maritime museum, and in 2011 the courtyard got a glass roof. A full-size replica of the VOC ship Amsterdam lies at the quay outside.","funFact":"The pediment on the water side shows Neptune and the Admiralty arms; the doors and tall arched openings once let cannon and masts in from the quay, which is why the ground floor is raised and arched while the upper floors have plain sash windows.","sourceUrl":"https://nl.wikipedia.org/wiki/Het_Scheepvaartmuseum","additionalSources":["https://nl.wikipedia.org/wiki/%27s_Lands_Zeemagazijn","https://www.wikidata.org/wiki/Q1616123"],"preferDescription":true},{"modelId":"waag","landmarkId":"extract_landmarks_1875747488","name":"De Waag","description":"De Waag on the Nieuwmarkt began in 1488 as the Sint-Antoniespoort, a gate in Amsterdam's medieval city wall, with a round tower at each end of its long sides. When the city grew past the wall it became a weigh house in 1617, where cheese, metals and other goods were weighed, and its upper rooms housed the guilds of surgeons, smiths, painters and masons. Today it is a restaurant.","funFact":"The surgeons' guild held its public dissections under the dome of the Theatrum Anatomicum on the top floor; in 1632 Rembrandt painted \\"The Anatomy Lesson of Dr. Nicolaes Tulp\\" for that guild.","sourceUrl":"https://nl.wikipedia.org/wiki/Waag_(Amsterdam)","additionalSources":["https://www.wikidata.org/wiki/Q2466999","https://en.wikipedia.org/wiki/De_Waag"],"preferDescription":true},{"modelId":"hoofdbureau-elandsgracht","landmarkId":"n11117002807","name":"Hoofdbureau van Politie","description":"The Amsterdam police headquarters at Elandsgracht 117, on the corner of Marnixstraat in the Jordaan, is not one building but a Z-shaped chain of five- and six-storey wings built round courtyards, first raised in 1941 and extended since. Walk round it and the facades change: dark brick with long white window ribbons on the Marnixstraat side, brick with heavy white stone window hoods on the south-east fronts, and a pink stone wing with yellow window frames on the Singelgracht.","funFact":"The complex measures about 164 by 83 metres; the municipal 3D survey counts 237 separate wall surfaces around its courtyards.","sourceUrl":"https://api.data.amsterdam.nl/v1/bag/panden/0363100012169550/?_format=json","additionalSources":["https://api.3dbag.nl/collections/pand/items/NL.IMBAG.Pand.0363100012169550","https://nl.wikipedia.org/wiki/Elandsgracht"],"preferDescription":true},{"modelId":"max-euwe-centrum","name":"Max Euwe Centrum","description":"The Max Euwe Centrum preserves the memory and work of the Netherlands\u2019 only world chess champion, Max Euwe, who won the title in 1935. Its museum and chess library have occupied the Max Euweplein since December 1991, inside the retained cross-shaped former prison building.","sourceUrl":"https://maxeuwe.nl/geschiedenis/","destinations":[{"landmarkId":"extract_landmarks_1145162580","name":"Max Euwe Centrum","center":[52.3628148,4.883196],"destinationOverride":{"center":[52.3628148,4.883196]},"description":"The Max Euwe Centrum preserves the memory and work of the Netherlands\u2019 only world chess champion, Max Euwe, who won the title in 1935. Its museum and chess library have occupied the Max Euweplein since December 1991, inside the retained cross-shaped former prison building.","funFact":"The centre occupies the first floor of the former prison\u2019s retained cross-shaped building. Its public entrance is under the covered passage linking Leidseplein with Max Euweplein.","sourceUrl":"https://maxeuwe.nl/route-parkeren/"}]},{"modelId":"holocaust-namenmonument","name":"Nationaal Holocaust Namenmonument","description":"Opened on 19 September 2021, Daniel Libeskind\u2019s memorial commemorates Holocaust victims who have no known grave. Four mirror-steel volumes form the Hebrew word \u05DC\u05D6\u05DB\u05E8, meaning \u201CIn memory of\u201D, above a labyrinth of brick walls bearing individual names.","sourceUrl":"https://libeskind.com/work/names-monument/"},{"modelId":"voormalige-schouwburgpoort","name":"Voormalige Schouwburgpoort","description":"This sandstone gateway is the surviving entrance to Jacob van Campen\u2019s theatre, opened in1638. Its three arches echo a Roman triumphal arch. The theatre burned in1772; the separate1773 Armenkantoor stands beyond the open forecourt. The gateway still bears Vondel\u2019s verse comparing the world to a stage.","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/2587"},{"modelId":"academie-theater-dans","name":"Academie voor Theater en Dans","description":"The Academy for Theatre and Dance brings its bachelor programmes together at Jodenbreestraat 3. Students make around 400 dance and theatre productions a year, using professional studios, a black-box theatre, dance theatre and costume and scenery workshops. Its 1996 building was designed by Teun Koolhaas/TKA on the site of the demolished Maupoleum.","sourceUrl":"https://www.atd.ahk.nl/de-atd/voorzieningen/","destinations":[{"landmarkId":"extract_landmarks_968719411","name":"Academie voor Theater en Dans","description":"The Academy for Theatre and Dance brings its bachelor programmes together at Jodenbreestraat 3. Students make around 400 dance and theatre productions a year, using professional studios, a black-box theatre, dance theatre and costume and scenery workshops. Its 1996 building was designed by Teun Koolhaas/TKA on the site of the demolished Maupoleum.","sourceUrl":"https://www.atd.ahk.nl/de-atd/voorzieningen/","preferDescription":true},{"landmarkId":"extract_landmarks_1383482004","name":"Amsterdamse Hogeschool voor de Kunsten","description":"Amsterdam University of the Arts teaches through specialist arts academies across the city. Its central student administration, executive board and Servicebureau share Jodenbreestraat 3 with the Academy for Theatre and Dance; this destination identifies the university administration within that genuine shared building. The academy studios and theatres occupy the same compact 1996 complex.","sourceUrl":"https://www.ahk.nl/contact/","preferDescription":true}]},{"modelId":"mercatorplein-noordtoren","name":"Mercatorplein north tower","description":"Berlage designed the walls of the Mercatorplein in 1925-27 as one closed square, with two brick towers standing on gatehouses over the streets that enter it. This is the north tower, over the underpass to the Mercatorstraat: a tall square shaft with clock faces on three sides, curved balconies tucked into its corners and an arcade of shops running along the square in front of it.","funFact":"The original north tower was pulled down in 1961; the one standing now was rebuilt to Berlage's design in the 1990s, when the square was restored.","sourceUrl":"https://nl.wikipedia.org/wiki/Mercatorplein_(Amsterdam)","additionalSources":["https://monumentenregister.cultureelerfgoed.nl/monumenten/527136","https://api.3dbag.nl/collections/pand/items/NL.IMBAG.Pand.0363100012107349"],"preferDescription":true},{"modelId":"mercatorplein-zuidtoren","name":"Mercatorplein south tower","description":"The south tower of the Mercatorplein stands on the gatehouse over the Van Spilbergenstraat, part of H.P. Berlage's 1925-27 design for the square. Eight storeys of brick under a flat roof, it has small windows low down, four large square windows stacked above them, and a narrower shaft at the back that rises higher still, with small balconies in its corners.","funFact":"Unlike its northern twin, this tower is original: the register of national monuments describes it as a 'poortgebouw met hoge toren', a gatehouse with a high tower.","sourceUrl":"https://monumentenregister.cultureelerfgoed.nl/monumenten/527135","additionalSources":["https://nl.wikipedia.org/wiki/Mercatorplein_(Amsterdam)","https://api.3dbag.nl/collections/pand/items/NL.IMBAG.Pand.0363100012073289"],"preferDescription":true},{"modelId":"lieverdje","landmarkId":"osm_node_3975877474","name":"Het Lieverdje (Spui)","funFact":"Carel Kneulman's little street urchin was unveiled in 1960, paid for by a cigarette maker. Robert Jasper Grootveld's anti-smoking happenings here in the 1960s gave rise to the Provo movement.","sourceUrl":"https://nl.wikipedia.org/wiki/Het_Lieverdje"},{"modelId":"spinoza-standbeeld","landmarkId":"osm_way_175846077","name":"Spinoza statue (Zwanenburgwal)","funFact":"Nicolas Dings's Spinoza (2008) stands near where the philosopher was born. Parakeets and sparrows on his cloak stand for newcomers and locals; the granite icosahedron recalls his trade as a lens grinder.","sourceUrl":"https://nl.wikipedia.org/wiki/Spinozamonument"},{"modelId":"joods-verzetsmonument","landmarkId":"osm_memorial_jewish_ww2_resistance","name":"Joods Verzetsmonument (Amstel 1)","funFact":"Unveiled in 1988, this black granite column carved with the stone tablets honours the Jewish resistance fighters killed in the Second World War. Since 1992 it has been the centre of the yearly Kristallnacht commemoration.","sourceUrl":"https://nl.wikipedia.org/wiki/Joods_Verzetsmonument"},{"modelId":"figure-decoupee","landmarkId":"osm_artwork_538934266","name":"Figure decoupee (Picasso, Vondelpark)","funFact":"Picasso asked no fee for this six-metre concrete bird, made by Carl Nesjar from his sketch for the park's centenary in 1965. His one condition: it must always stay on public display.","sourceUrl":"https://nl.wikipedia.org/wiki/Figure_d\xE9coup\xE9e"},{"modelId":"teun-de-jager","landmarkId":"osm_artwork_5653694042","name":"Teun de Jager (Vondelpark)","funFact":"Jan Bronner's almost abstract hunter, placed here around 1958, is Teun de Jager from Hildebrand's Camera Obscura. It was cast from plasters of his Haarlem Hildebrand monument, commissioned in 1914 and finished only in 1947.","sourceUrl":"https://nl.wikipedia.org/wiki/Teun_de_Jager"},{"modelId":"johnny-jordaan-groep","landmarkId":"osm_artwork_1704741755","name":"Johnny Jordaanplein groep (Johnny Jordaan, Tante Leen, Johnny Meijer)","funFact":"Kees Verkade's Johnny Jordaan came first, in 1991, two years after the singer died; Tante Leen followed in 1994. By 2010 five statues of Jordaan musicians stood here, and the square was named after him.","sourceUrl":"https://nl.wikipedia.org/wiki/Johnny_Jordaanplein"},{"modelId":"theo-thijssen-standbeeld","landmarkId":"osm_artwork_250624675","name":"Theo Thijssen monument (Lindengracht)","funFact":"Theo Thijssen (1879\u20131943) taught in Amsterdam schools for over twenty years. His best-known book, Kees de jongen (1923), about an imaginative boy called Kees, is set in the Jordaan.","sourceUrl":"https://nl.wikipedia.org/wiki/Theo_Thijssen"},{"modelId":"carmiggelt-borstbeeld","landmarkId":"osm_artwork_440673918","name":"Simon Carmiggelt bust (Weteringplantsoen)","funFact":"Kees Verkade's bust of the writer Simon Carmiggelt was unveiled in 1988, a year after his death. Its hollow plinth holds the 4,000 transfer slips sent in by the people who paid for it.","sourceUrl":"https://nl.wikipedia.org/wiki/Buste_Simon_Carmiggelt"},{"modelId":"kinderbrug-meisje-eekhoorns","landmarkId":"osm_artwork_4370460330","name":"Kinderbrug: Girl with squirrels (Hildo Krop)","funFact":"Hildo Krop carved this girl with squirrels into a capstone of Piet Kramer's bridge. Her twin is a boy with rabbits; on a ten-metre pylon above, a child stands under a rearing horse.","sourceUrl":"https://nl.wikipedia.org/wiki/Kindertjesbrug"},{"modelId":"kinderbrug-jongen-konijnen","landmarkId":"osm_artwork_4370459609","name":"Kinderbrug: Boy with rabbits (Hildo Krop)","funFact":"Hildo Krop carved this boy with rabbits into a capstone of Piet Kramer's bridge. The child under the rearing horse on its ten-metre pylon was Hedda van Gennep, later a documentary maker.","sourceUrl":"https://nl.wikipedia.org/wiki/Kindertjesbrug"},{"modelId":"krijtberg","landmarkId":"krijtberg","name":"De Krijtberg","funFact":"The Jesuits have served this spot since 1654, first in a hidden church in a house called Crijtberg. Alfred Tepe's neo-Gothic church of 1881-83 squeezes between canal houses, with a 31-metre vault and two stair towers.","sourceUrl":"https://nl.wikipedia.org/wiki/De_Krijtberg"},{"modelId":"westermoskee","landmarkId":"lm-extract_landmarks_1632187034","name":"Westermoskee","funFact":"Milli G\xF6r\xFC\u015F bought the derelict site in 1994; years of fierce dispute followed before a 2000 deal set a 43-metre minaret. Building began in 2013 and the mosque opened on 1 April 2016.","sourceUrl":"https://nl.wikipedia.org/wiki/Westermoskee"},{"modelId":"de-bloem","landmarkId":"n418044454","osmId":"n418044454","name":"De Bloem","coordinates":[4.8601724,52.3847078],"description":"De Bloem is a corn mill from 1768 that first stood on the Rijkeroort bastion on the Singelgracht, the bastion that also gave the Bloemgracht its name. The mill was in the way of the new Marnixstraat, so it was taken down in 1877 and rebuilt here on the Haarlemmerweg in 1878, on a four-metre brick base. It ground grain until 1960. Locals also call it the 400 Roe, after its distance from the Haarlemmerpoort.","sourceUrl":"https://nl.wikipedia.org/wiki/De_Bloem_(Amsterdam)","additionalSources":["https://www.molendatabase.nl/molens/ten-bruggencate-nr-00802","https://www.wikidata.org/wiki/Q1822494"],"center":[52.3847078,4.8601724]},{"modelId":"de-otter","landmarkId":"w276340032","osmId":"w276340032","name":"De Otter","coordinates":[4.8709425,52.376173],"description":"De Otter is a paltrok, a wind-powered sawmill whose whole body turns on its base to face the wind. It was built in 1631 for the Amsterdam sawmill company and is the oldest paltrok still standing, the last of the many sawmills that once lined the Kostverlorenvaart. It lost its sails in 1925 and was restored to working order in the 1990s.","sourceUrl":"https://en.wikipedia.org/wiki/De_Otter,_Amsterdam","additionalSources":["https://nl.wikipedia.org/wiki/De_Otter_(Amsterdam)","https://monumentenregister.cultureelerfgoed.nl/monumenten/1198"],"center":[52.376173,4.8709425]},{"modelId":"d-admiraal","landmarkId":"n31101329","osmId":"n31101329","name":"D'Admiraal","coordinates":[4.9235048,52.4025624],"description":"D'Admiraal is the last surviving chalk and tras mill of its kind, built in 1792 by Symon Krol for Elizabeth Admiraal beside the Noordhollandsch Kanaal. It first ground Eifel tuff into tras for mortar, and around 1900 switched to grinding chalk for the paint industry. Its thatched octagon stands on top of a timber shed. The board under the sails reads 1792, and the one on the back reads d'Admiraal.","sourceUrl":"https://nl.wikipedia.org/wiki/D%27Admiraal","additionalSources":["https://www.molendatabase.nl/molens/ten-bruggencate-nr-00238","https://monumentenregister.cultureelerfgoed.nl/monumenten/6609"],"center":[52.4025624,4.9235048]},{"modelId":"lensbomen","landmarkId":"osm_artwork_4360169260","name":"3 bomen, 6 lenzen (Thom Puckey)","funFact":"Thom Puckey's three bronze trees of 1989 hold six perspex lenses in their branches; the whole group stands seven metres tall on the old Binnengasthuis hospital grounds, now a University of Amsterdam campus.","sourceUrl":"https://commons.wikimedia.org/wiki/File:The_lens_trees.jpg","additionalSources":["https://www.wikidata.org/wiki/Q26453081","https://nl.wikipedia.org/wiki/Binnengasthuis_(Amsterdam)"],"center":[52.3686724,4.8944688]},{"modelId":"kiosk-dr-falafel","landmarkId":"osm_food_6428422982","name":"Dr. Falafel","funFact":"Dr. Falafel sells falafel from a glass kiosk registered in 2016 on the Nassaukade corner at the Kinkerstraat bridge, takeaway only, with its name lettered on the glass.","sourceUrl":"https://www.openstreetmap.org/node/6428422982","additionalSources":["https://api.data.amsterdam.nl/v1/bag/panden/0363100012243757/","https://www.drfalafel.nl"],"center":[52.3683327,4.8766878]},{"modelId":"kiosk-mr-blou","landmarkId":"osm_food_9039944077","name":"Mr Blou I Love You","funFact":"Mr Blou I Love You serves only vegan food, falafel, salads and juices, from a grey kiosk on the wide Elandsgracht pavement by the Marnixstraat, its name lettered on a cream board over the counter.","sourceUrl":"https://www.openstreetmap.org/node/9039944077","additionalSources":["https://www.instagram.com/mrblouiloveyou"],"center":[52.3689948,4.8775567]},{"modelId":"kiosk-dumplings-nassauplein","landmarkId":"osm_food_6426744735","name":"Dumplings (Nassauplein)","funFact":"This 2016 glass kiosk on the Nassauplein, by the bridge into the Westerpark, sells Chinese dumplings and jianbing pancakes; red windscreens stand in front of its glass and grass grows on its roof.","sourceUrl":"https://www.openstreetmap.org/node/6426744735","additionalSources":["https://api.data.amsterdam.nl/v1/bag/panden/0363100012243758/"],"center":[52.3854454,4.880979]},{"modelId":"kiosk-frens-haringhandel","landmarkId":"osm_food_2179747557","name":"Frens Haringhandel","funFact":"Frens Haringhandel has sold herring from its navy kiosk on the Koningsplein, at the head of the Leidsestraat by the Bloemenmarkt, since the kiosk was registered in 1983; at night diamond-lattice grilles close it up.","sourceUrl":"https://www.openstreetmap.org/way/266907976","additionalSources":["https://api.data.amsterdam.nl/v1/bag/panden/0363100012176251/"],"center":[52.3672889,4.889437]},{"modelId":"kiosk-stubbes-haring","landmarkId":"osm_food_5203239222","name":"Stubbe's Haring","funFact":"Stubbe's Haring sells herring from a white stall on the Haarlemmersluis, the Singel lock bridge by Centraal Station; its pitch was registered as a BAG standplaats in 2016, and a STUBBE HARING board with two leaping fish rides its roof.","sourceUrl":"https://www.openstreetmap.org/node/5203239222","additionalSources":["https://api.data.amsterdam.nl/v1/bag/standplaatsen/0363030011957763/"],"center":[52.3790639,4.8942367]},{"modelId":"kiosk-haringhandel-jonk","landmarkId":"osm_food_9860683033","name":"Haringhandel Jonk","funFact":"Haringhandel Jonk sells Volendam herring from a dark green kiosk on the Spui, registered with BAG in 2018; when it is shut, its roller shutters carry the JONK fish logo on three sides.","sourceUrl":"https://www.openstreetmap.org/node/9860683033","additionalSources":["https://api.data.amsterdam.nl/v1/bag/panden/0363100012247454/","https://haringhandeljonk.com/"],"center":[52.368854,4.890787]},{"modelId":"kiosk-museumplein","landmarkId":"osm_cafe_6657813385","name":"Kiosk Rembrandt Van Gogh","funFact":"This dark kiosk on the Museumplein corner of the Paulus Potterstraat, registered in BAG in 2000, sells coffee to museum queues; its long side is a wall of posters, among them a Rembrandt portrait and a cup labelled Kiosk Rembrandt Museumplein Amsterdam.","sourceUrl":"https://www.openstreetmap.org/node/6657813385","additionalSources":["https://api.data.amsterdam.nl/v1/bag/panden/0363100012151388/"],"center":[52.3592532,4.8831423]},{"modelId":"lofi","landmarkId":"lofi","name":"Lofi","description":"Lofi is a club in a former GVB bus garage on the Basisweg in Sloterdijk. Founded in 2019, it keeps the hall's red folding garage doors and raw concrete interior.","funFact":"The garage's glazed red folding doors, once opened for buses, still line the hall's east side.","sourceUrl":"https://www.amsterdamnow.com/en/going-out-entertainment/lofi-club-sloterdijk/","additionalSources":["https://lofi.amsterdam/"],"preferDescription":true,"routeDestination":{"center":[52.39131,4.82425],"note":"Basisweg pavement in front of the black north front with the entrance and bike racks (recording_2025-07-01_09-03-48_04058)."}},{"modelId":"radion","landmarkId":"n3942354213","name":"RADION","description":"RADION is a club and cultural centre in the former ACTA dental school building of 1971 on the Louwesweg. The housing corporation De Alliantie turned the building into temporary homes, studios and venues in 2012; RADION moved in in 2014.","funFact":"The slab's north gable is painted black and crossed by a giant white lattice, one storey band of it every twelve metres.","sourceUrl":"https://www.rvo.nl/transformatievoorbeelden/acta-gebouw","additionalSources":["https://www.radionamsterdam.nl/"],"preferDescription":true,"routeDestination":{"center":[52.3464,4.82576],"note":"In front of the RADION canopy on the north side of the slab, where the club entrance is."}},{"modelId":"toekomstmuziek","landmarkId":"n2738399729","name":"Toekomstmuziek","description":"Toekomstmuziek is a music venue and cultural hub at Danzigerbocht 29 in the Houthavens, in a two-storey business unit of pale grey brick with a steel-clad hall behind it, built in 1994. It calls itself a second home for art, live music, street food, craft beer and wine, and also rents out rehearsal rooms; its aim is to make live music accessible to everyone and the music sector more sustainable for artists.","funFact":"The name is a Dutch word for a plan that will not come true any time soon: literally \\"music of the future\\", a calque of the German Zukunftsmusik.","sourceUrl":"https://www.toekomstmuziek.com/","additionalSources":["https://en.wiktionary.org/wiki/toekomstmuziek","https://bag.basisregistraties.overheid.nl/bag/id/pand/0363100012110275","https://www.openstreetmap.org/node/2738399729"],"preferDescription":true},{"modelId":"the-other-side","landmarkId":"n12269195215","name":"The Other Side","description":"The Other Side is a club for electronic music at Rigakade 10 in the Houthavens, set up in a former bicycle workshop: the long steel-clad hall of a 1991 business unit, with a two-storey brick office at its west end. Its main room holds about a thousand dancers, and it also hosts performances and workshops as a place where music, art and community meet.","funFact":"It was the first club with an L-Acoustics L-ISA immersive sound system, which lets sound move around the room; after years of applications it received a full club licence and a 24-hour permit in November 2023.","sourceUrl":"https://www.iamsterdam.com/uit/agenda/nachtleven/clubbing/the-other-side","additionalSources":["https://djlifemag.com/2025/04/amsterdams-the-other-side-goes-360-club-spotlight/","https://www.ticketfairy.com/events-in-amsterdam/the-other-side","https://bag.basisregistraties.overheid.nl/bag/id/pand/0363100012133795","https://www.openstreetmap.org/node/12269195215"],"preferDescription":true},{"modelId":"morgan-mees","landmarkId":"morgan-mees","name":"Morgan & Mees","description":"This corner building on the Nassaukade was built from 1880 for the Protestantsch Weduwen- en Weezenfonds, a Protestant fund for widows and orphans: widows' housing with, at this end, a bewaarschool, an infant school. The architect is unknown, although the specification drawings survive. Its two storeys of brown brick carry careful classicist detail: a white plastered middle bay with a round-arched window between fluted pilasters, white hoods over the windows and a white frieze under the cornice.","funFact":"Two stones in the plinth name the client and the day the first stone was laid: 23 August 1880, by J.H. Cordes and M.H. van Doorn. The building stayed a nursery school until about 1985, last as the day nursery \\"Prinses Irene\\"; today MORGAN & MEES runs in capitals along the white frieze.","sourceUrl":"https://api.data.amsterdam.nl/v1/monumenten/monumenten/b7d4e1c2-b1c9-4fe2-8472-4a335c41b79d","additionalSources":["https://api.data.amsterdam.nl/v1/bag/panden/0363100012236197/"],"preferDescription":true},{"modelId":"asscher-diamantslijperij","landmarkId":"asscher-diamantslijperij","name":"Diamantslijperij Asscher","description":"The Asscher diamond-cutting works on the Tolstraat, designed by the architect Gerrit van Arkel and finished in 1907: a long yellow-brick factory with huge windows to give the polishers light, and a castle-like front with corner turrets, the 1907 tablet and the name ASSCHER under a crown. At one time more than 500 diamond polishers worked here. Since 2017 the factory has held flats, while the tower is still the head office of Royal Asscher.","funFact":"The Cullinan, the largest diamond ever found, was cut here; the streets of the surrounding Diamantbuurt are named after gems, such as Diamantstraat, Smaragdstraat and Saffierstraat.","sourceUrl":"https://en.wikipedia.org/wiki/Royal_Asscher_Diamond_Company","additionalSources":["https://nl.wikipedia.org/wiki/Koninklijke_Asscher_Diamant_Maatschappij","https://nl.wikipedia.org/wiki/Diamantbuurt_(Amsterdam)","https://api.data.amsterdam.nl/v1/bag/panden/0363100012237135/"],"preferDescription":true},{"modelId":"tolstraat-160-tempel","landmarkId":"tolstraat-160-tempel","name":"Tolstraat 160 (Cin\xE9tol, Tempel)","description":"A concrete hall built for the Theosophical Society in the Netherlands to a design by Brinkman and Van der Vlugt, the architects of the Van Nelle factory, in the Nieuwe Zakelijkheid style. Its plan is a quarter circle under a kind of tent roof, with a closed ground floor and an open upper storey behind a gallery that runs all the way round. Later it was the Cin\xE9tol cinema and a branch of the public library; since 2022 it has been Tempel Amsterdam, with workspaces for the cultural sector, and since 2024 it has also housed De Appel, a centre for contemporary art.","funFact":"To keep columns out of the quarter-circle meeting hall, special concrete roof trusses had to be designed. The grey concrete was later rendered over, which gives the building its bright look today.","sourceUrl":"https://nl.wikipedia.org/wiki/Tolstraat_160","additionalSources":["https://en.wikipedia.org/wiki/Van_Nelle_Factory","https://api.data.amsterdam.nl/v1/bag/panden/0363100012155412/"],"preferDescription":true},{"modelId":"de-nieuwe-liefde","landmarkId":"de-nieuwe-liefde","name":"De Nieuwe Liefde","description":"Built in 1904 as a wine warehouse with tasting rooms, designed by the architect L.J. Neumeyer, and one of the first buildings in the Netherlands made of reinforced concrete (the Monier system), although its forms follow a timber truss construction. From 1932 to 1972 it was the parish house of the Catholic church De Liefde, best known for its cinema. Later the Amsterdam Theatre School and Theater De Liefde used it. Since 2011 it has been De Nieuwe Liefde, a centre for debate, poetry, reflection and theatre, and since 2019 a house for language in the widest sense.","funFact":"Queen Beatrix opened the centre on 12 February 2011 by reading Henriette Roland Holst's poem \\"De zachte krachten zullen zeker winnen in 't eind\\" (\\"The gentle forces will surely win in the end\\").","sourceUrl":"https://nl.wikipedia.org/wiki/De_Nieuwe_Liefde","additionalSources":["https://api.data.amsterdam.nl/v1/bag/panden/0363100012236796/"],"preferDescription":true},{"modelId":"rijksakademie","landmarkId":"rijksakademie","name":"Rijksakademie van beeldende kunsten (Cavaleriekazerne)","description":"A neoclassical cavalry barracks of 85 by 56 metres, built in 1864 to a design by the Dutch Ministry of War, with quarters for the troopers and stables for the horses; a riding hall was added ten years later. The army left in 1988, and after a large conversion the Rijksakademie van beeldende kunsten, the national academy of fine art, moved in from the Stadhouderskade. The old ranges now hold artists' studios, and in 1991-1992 Koen van Velsen added a new exhibition and library building in the courtyard and a steel-and-glass canteen on the water, linked by skybridges.","funFact":"The plaque over the gate still reads KAVALLERIE-KAZERNE, in the old spelling of cavalry; the barracks played a part in the Dutch Water Line and the Defence Line of Amsterdam.","sourceUrl":"https://nl.wikipedia.org/wiki/Sarphatistraat_470","additionalSources":["https://api.data.amsterdam.nl/v1/bag/panden/0363100012165748/"],"preferDescription":true},{"modelId":"werf-kromhout","landmarkId":"werf-kromhout","name":"Werf 't Kromhout","description":"A shipyard on the Nieuwe Vaart that grew up in the middle of the eighteenth century along the old sea dyke now called the Hoogte Kadijk. It takes its name from Doede Janszn. Kromhout, whose wife bought the site in 1757. From 1867 the Goedkoop family built iron and later steel ships here, and the yard grew into the Kromhout engine works, whose marine engines powered many fishing boats. The yard closed in 1967; a foundation bought the ground and buildings in 1975, and the halls became a national monument and the Werfmuseum 't Kromhout, with old Kromhout engines that still run and a working nineteenth-century forge.","funFact":"In 1887 part of the yard was roofed over with riveted iron trusses that came from a hall used earlier at a World Exhibition.","sourceUrl":"https://nl.wikipedia.org/wiki/Kromhout_(bedrijf)","additionalSources":["https://api.data.amsterdam.nl/v1/bag/panden/0363100012180688/"],"preferDescription":true},{"modelId":"conservatorium-van-amsterdam","landmarkId":"conservatorium-van-amsterdam","name":"Conservatorium van Amsterdam","description":"The city's conservatory of music, part of the Amsterdam University of the Arts, with around 1,100 music students in classical music, jazz, early music, opera and more. Its glass building on the Oosterdokskade, designed by Frits van Dongen, opened in 2008. Inside are concert halls such as the Bernard Haitinkzaal and the Sweelinckzaal, a theatre, recording studios and a large foyer, while the teaching rooms sit in the middle of the building, each ringed by a corridor on a Japanese model.","funFact":"The conservatory grew out of a chain of mergers going back to the Amsterdamsch Conservatorium of 1884; from 1984 to 2008 it was housed in the former Rijkspostspaarbank on the Van Baerlestraat, which is now the Conservatorium Hotel.","sourceUrl":"https://nl.wikipedia.org/wiki/Conservatorium_van_Amsterdam","additionalSources":["https://api.data.amsterdam.nl/v1/bag/panden/0363100012164965/"],"preferDescription":true},{"modelId":"skatecafe","landmarkId":"skatecafe","name":"Skatecaf\xE9","description":"SkateCaf\xE9 Karin & Yvonne sits in an old industrial hall on the Gedempt Hamerkanaal in Amsterdam-Noord. A concrete mini-ramp was built in the heart of the main hall, and the tables, bar and DJ booth stand around it, so skaters ride while people eat and drink. The ramp is the first thing you notice when you walk in. The kitchen cooks seasonal food.","funFact":"The ramp was built by Colin Vlaar, a former welder and ramp builder at Nine Yards.","sourceUrl":"https://www.amsterdamnow.com/en/restaurants/skatecafe-restaurant-seasonal-cuisine-nature-wine","additionalSources":["https://www.iamsterdam.com/uit/agenda/eten-en-drinken/restaurants/het-skatecafe"],"center":[52.38539981,4.92552013],"preferDescription":true},{"modelId":"garage-noord","landmarkId":"garage-noord","name":"Garage Noord","description":"Garage Noord is a small club with a restaurant on the Gedempt Hamerkanaal in Amsterdam-Noord, next to the Skatecaf\xE9. Daan Alvering and Rachella Groon opened it in 2017 in a former depot building. It has room for about 150 people. A second hall, bar40, is programmed by a different guest collective each time. The restaurant is open Thursday to Saturday for people who want to eat first and dance afterwards.","funFact":"Resident Advisor reported the opening in August 2017: a 150-capacity club, with the music programmed by Daan Alvering (Al Dee).","sourceUrl":"https://www.amsterdamnow.com/en/?p=82915","additionalSources":["https://ra.co/news.aspx?id=39803"],"center":[52.38557089,4.92570872],"preferDescription":true,"destinations":[{"landmarkId":"n12979333989","name":"Sichuan Territory","description":"Sichuan Territory's Amsterdam-Noord branch opened in 2024 in the greenhouse at the front of Garage Noord. The restaurant is known for Sichuan cooking, and the Noord menu has many stir-fried dishes and a selection of regional barbecue dishes. The first Sichuan Territory branch is in the city centre, near the Red Light District.","sourceUrl":"https://www.yourlittleblackbook.me/en/sichuan-territory-amsterdam-noord/","center":[52.3855,4.92586],"preferDescription":true}]},{"modelId":"universiteitstheater","landmarkId":"extract_landmarks_511304045","name":"Universiteitstheater","description":"The Universiteitstheater is the University of Amsterdam's theatre at Nieuwe Doelenstraat 16, on the same street as the university's Institute for Theatre Studies. The street forms the south-east edge of the Binnengasthuis site, where a large part of the university is housed, and the theatre counts among the university buildings of the old-centre university quarter.","funFact":"The Kloveniersdoelen, the civic guard hall where Rembrandt's Night Watch originally hung, stood on this same street, and Rembrandt himself once lived here.","sourceUrl":"https://nl.wikipedia.org/wiki/Nieuwe_Doelenstraat_(Amsterdam)","additionalSources":["https://nl.wikipedia.org/wiki/Universiteitskwartier_(Amsterdam)"],"center":[52.367991,4.895077],"preferDescription":true},{"modelId":"perdu","landmarkId":"perdu","name":"Perdu","description":"Perdu is a theatre, publisher and bookshop for experimental literature, poetry and performance. It started in 1984 as a small bookshop in De Pijp called De verloren tijd, took the name Perdu (French for 'lost') after moving to the Kerkstraat, and has been on the Kloveniersburgwal since 1995. Its hall is in the former kitchen building and nurses' house of the old Binnengasthuis hospital, built in 1908-09 in a style inspired by Berlage.","funFact":"Because the hospital kitchen only needed the ground floor, the builders added two floors with fourteen single rooms for nurses so the canal front would not sit much lower than its neighbours; ANNO 1908 is set in a tile frieze over the door.","sourceUrl":"https://nl.wikipedia.org/wiki/Perdu","additionalSources":["https://monumentenregister.cultureelerfgoed.nl/monumenten/518309"],"center":[52.3688787,4.8961414],"preferDescription":true},{"modelId":"crea","landmarkId":"crea","name":"CREA","description":"CREA is the cultural student centre of the University of Amsterdam and the Amsterdam University of Applied Sciences, with courses in music, theatre, dance, visual art, video art, photography and literature, a theatre, a music hall and a busy student cafe. It moved here in January 2012 from the Binnengasthuis site, into the renovated works of the Diamantslijperij Maatschappij, whose name is still lettered over the door.","funFact":"The Diamantslijperij Maatschappij, set up by Amsterdam jewellers in 1845, opened Amsterdam's first purpose-built steam diamond-cutting works here in 1846; by 1847 the complex had 280 cutting mills, when the whole city had about 600.","sourceUrl":"https://nl.wikipedia.org/wiki/Stichting_CREA","additionalSources":["https://api.data.amsterdam.nl/v1/monumenten/monumenten/5332e58d-3d90-42cb-adc1-f05d6320f2ba?_format=json"],"center":[52.36320334,4.91313921],"preferDescription":true},{"modelId":"roode-bioscoop","landmarkId":"roode-bioscoop","name":"De Roode Bioscoop","description":"De Roode Bioscoop is a small music theatre on the Haarlemmerplein. The building opened as a cinema in 1913 under the names Ons Genoegen and Westerbioscoop, run by the anarchist Gerhard Rijnders, a follower of Ferdinand Domela Nieuwenhuis. Locals called it the Red Cinema because of the socialist-anarchist propaganda films it showed. Since the late 1970s it has been a stage again, with performances almost every day: music theatre, poetry, jazz, world music and classical.","funFact":"The propaganda did not pay: the cinema closed after a few years, and the building then housed a lamp factory, a dance school, a bicycle repairer and a greengrocer before the Flint brothers gave it its name officially.","sourceUrl":"https://nl.wikipedia.org/wiki/De_Roode_Bioscoop","additionalSources":["https://nl.wikipedia.org/wiki/Bioscopen_in_Amsterdam"],"center":[52.38398249,4.88411698],"preferDescription":true},{"modelId":"cristofori","landmarkId":"cristofori","name":"Cristofori","description":"Prinsengracht 581-583 began as two warehouses under spout gables. In the first decade of the 20th century the architect A.M.A. Gulden rebuilt them for the Adler cycle wholesaler, later also a car dealer: the roofs were flattened and the lower three storeys were given a front of natural stone, wood and glass. The piano dealer Christofori later built a showroom and a small concert hall, Salon Christofori, into the building, and its name still stands in large letters on the front.","funFact":"The building is not a monument itself, although it stands between two municipal monuments, numbers 579 and 587; between its house numbers there is a small artistic emblem.","sourceUrl":"https://nl.wikipedia.org/wiki/Prinsengracht_581-583","center":[52.36803505,4.88323061],"preferDescription":true},{"modelId":"zaal-100","landmarkId":"zaal-100","name":"Zaal 100","description":"Zaal 100 calls itself a stage for unheard sound: amateur theatre, unusual concerts, dance, poetry, exhibitions and small meetings that find no room elsewhere. Private parties and party-political or religious meetings are not booked. Its weekly fixtures include a singer-songwriter night on Mondays, the Impro Jazzcaf\xE9 on Tuesdays and a jazz workshop on Thursdays, and it runs a monthly gallery and a cheap vegetarian restaurant three evenings a week.","funFact":"Listening to the Thursday jazz workshop is free; joining in costs five euros, the same as the Tuesday Impro Jazzcaf\xE9.","sourceUrl":"https://zaal100.nl/over-zaal-100/","additionalSources":["https://api.data.amsterdam.nl/v1/bag/panden/0363100012158161/"],"center":[52.38310779,4.87810876],"preferDescription":true},{"modelId":"afas-live","landmarkId":"extract_landmarks_1248010277","name":"AFAS Live","description":"AFAS Live is a concert and events hall on the Johan Cruijff Boulevard, near the Johan Cruijff ArenA and Amsterdam Bijlmer ArenA station. It opened on 15 March 2001 as the Heineken Music Hall and has been called AFAS Live since 2017. Shows play in the main hall, the Black Box, which covers 3,000 m2 and holds up to 6,000 people; a smaller room, the Talent Stage, takes 700 for pre- and after-shows.","funFact":"Until 2017 the hall was sponsored by the beer brand Heineken, whose name it carried for its first sixteen years.","sourceUrl":"https://nl.wikipedia.org/wiki/AFAS_Live","additionalSources":["https://api.data.amsterdam.nl/v1/bag/panden/0363100012123240/"],"center":[52.31200318,4.94429213],"preferDescription":true}]`);

  // src/canalRecall/game/manualPoiCatalog.ts
  var supplemental = new Map(manual_poi_data_default.map((fact) => [fact.modelId, fact]));
  var additiveHostsByPoi = /* @__PURE__ */ new Map();
  for (const model of SIGNATURE_MODELS) {
    const hosts = new Set(model.hostWallOpenings?.map((opening) => opening.hostIdentity).filter((id) => !model.suppressOsmIds.includes(id)));
    if (!hosts.size) continue;
    for (const id of [model.landmarkId, ...model.relatedLandmarkIds ?? [], ...model.destinationLandmarkIds ?? []]) {
      if (id) additiveHostsByPoi.set(id, hosts);
    }
  }

  // src/canalRecall/game/destinationDedupe.ts
  var A_LIST_GROUP = /* @__PURE__ */ new Map();
  for (const entry of A_LIST) for (const name of [entry.name, ...entry.aliases ?? []]) A_LIST_GROUP.set(normaliseAnswer(name), entry.name);

  // src/canalRecall/game/rideDistance.ts
  function formatRideDistance(km, options = {}) {
    const safe = Number.isFinite(km) && km > 0 ? km : 0;
    const tenths = Math.round(safe * 10) / 10;
    const text = tenths >= 10 ? String(Math.round(safe)) : tenths.toFixed(1);
    const prefix = options.routed ? "" : `${options.aboutWord ?? "about"} `;
    return `${prefix}${text} km`;
  }

  // src/canalRecall/game/routeSelection.ts
  function localFamiliarity(point, samples, bandKm = 0.6) {
    const near = samples.filter((sample) => kmBetween(sample, point) <= bandKm);
    if (near.length === 0) return 0;
    return near.reduce((sum, sample) => sum + sample.mastery, 0) / near.length;
  }
  var START_HEADING_SNAP_RAD = Math.PI / 6;

  // src/canalRecall/game/placeNames.ts
  var BY_NAME = {
    "The National Maritime Museum": "National Maritime Museum",
    Nemo: "NEMO Science Museum",
    "H'ART Museum": "H\u2019ART Museum"
  };

  // src/canalRecall/game/landmarkNamesNl.ts
  var LANDMARK_NAMES_NL = Object.freeze({
    "Anne Frank House": "Anne Frank Huis",
    "Auschwitz Memorial": "Auschwitzmonument",
    "Berlage's Stock Market": "Beurs van Berlage",
    "Buchenwald Memorial": "Buchenwaldmonument",
    "Dutch Resistance Museum": "Verzetsmuseum",
    "English Reformed Church": "Engelse Hervormde Kerk",
    "Equestrian statue of Queen Wilhelmina": "Ruiterstandbeeld koningin Wilhelmina",
    "Gerard Dou Synagogue": "Synagoge Gerard Doustraat",
    "International Institute of Social History": "Internationaal Instituut voor Sociale Geschiedenis",
    "Jewish Museum": "Joods Museum",
    "Marseille House": "Huis Marseille",
    "Mint Tower": "Munttoren",
    "Museum of the Canals": "Grachtenmuseum",
    "National Holocaust Museum": "Nationaal Holocaustmuseum",
    "New Church": "Nieuwe Kerk",
    "NIOD Institute for War, Holocaust, and Genocide Studies": "NIOD Instituut voor Oorlogs-, Holocaust- en Genocidestudies",
    "Old Church": "Oude Kerk",
    "Our Lord in the Attic": "Ons' Lieve Heer op Solder",
    "Red Light District": "De Wallen",
    "Rembrandt House": "Rembrandthuis",
    "Royal Palace": "Paleis op de Dam",
    "The National Maritime Museum": "Het Scheepvaartmuseum",
    "The Shipping House": "Scheepvaarthuis",
    "University of Amsterdam": "Universiteit van Amsterdam",
    "Vondelpark Open Air Theater": "Vondelpark Openluchttheater",
    "Walloon Church": "Waalse Kerk",
    "Weepers' Tower": "Schreierstoren",
    "West India House": "West-Indisch Huis",
    "West Indian Warehouse": "West-Indisch Pakhuis",
    "Zuiderkerk Tower": "Zuiderkerkstoren",
    // R2-3 (#303): the landmarks' own nl Wikipedia titles (landmarks.json
    // `wikipedia`), disambiguators dropped; where Wikidata's nl label is the
    // shorter usual form it is used instead (cited per row).
    "Central Station": "Amsterdam Centraal",
    // nl:Station Amsterdam Centraal; Wikidata Q50719 nl label
    "Canal Ring Area of Amsterdam": "Grachtengordel",
    // nl:Grachtengordel (Amsterdam)
    "Path\xE9 Tuschinski Cinema": "Koninklijk Theater Tuschinski",
    // nl:Koninklijk Theater Tuschinski
    "Royal Theater Carr\xE9": "Koninklijk Theater Carr\xE9",
    // nl:Koninklijk Theater Carré
    "Dutch National Opera & Ballet": "Nationale Opera & Ballet",
    // nl:Nationale Opera en Ballet; Wikidata Q1325514 nl label
    "National Monument": "Nationaal Monument op de Dam",
    // nl:Nationaal Monument op de Dam
    "Cat Cabinet": "KattenKabinet",
    // nl:KattenKabinet
    "Dutch East Indian Company": "Oost-Indisch Huis",
    // nl:Oost-Indisch Huis (Amsterdam)
    "Wine buyers' guildhall": "Wijnkopersgildehuis",
    // nl:Wijnkopersgildehuis
    "Funerary museum": "Museum Tot Zover",
    // nl:Museum Tot Zover (sitelink of Q2383603)
    "Ravensbr\xFCck memorial": "Vrouwen van Ravensbr\xFCck",
    // nl:Vrouwen van Ravensbrück 1940-1945; Wikidata Q42171765 nl label
    "Amsterdam Memorial to the Canadian Liberators": "Amsterdam dankt zijn Canadezen",
    // nl:Amsterdam dankt zijn Canadezen
    "Shadow quay": "De Schaduwkade",
    // nl:De Schaduwkade
    "Jewish WW2 resistance memorial": "Joods Verzetsmonument",
    // nl:Joods Verzetsmonument
    "Royal Tropical Institute": "KIT-gebouw"
    // nl:KIT-gebouw
  });
  var LANDMARK_NAMES_NL_WIKIDATA = Object.freeze({
    "Houseboat Museum": { nl: "Woonbootmuseum", wikidata: "Q14544962" },
    "Museum of Bags and Purses": { nl: "Tassenmuseum Hendrikje", wikidata: "Q2077489" },
    "Diamond Museum Amsterdam": { nl: "Diamantmuseum", wikidata: "Q1208561" },
    "Olympic Stadium": { nl: "Olympisch Stadion", wikidata: "Q503319" },
    "Walen Gate": { nl: "Walenpoortje", wikidata: "Q17288856" },
    "Spinhuis Gate": { nl: "Spinhuispoort", wikidata: "Q17306709" }
  });
  var EXTRACT_NAME_OF = new Map(
    Object.entries(BY_NAME).map(([extract, shown]) => [shown, extract])
  );
  function dutchName(name) {
    return LANDMARK_NAMES_NL[name] ?? LANDMARK_NAMES_NL_WIKIDATA[name]?.nl;
  }
  function landmarkDisplayName(name, language2) {
    if (language2 !== "nl" || !name) return name;
    const extract = EXTRACT_NAME_OF.get(name);
    return dutchName(name) ?? (extract ? dutchName(extract) : void 0) ?? name;
  }
  function placeName(name) {
    return landmarkDisplayName(name, language());
  }

  // src/canalRecall/game/chainedRun.ts
  var RUN_STORAGE_KEY = "canalRecall.openRun.v1";
  var LAST_RUN_STORAGE_KEY = "canalRecall.lastRun.v1";
  var RUN_IDLE_MS = 10 * 60 * 1e3;
  var RUN_RELOAD_PAUSE_MAX_MS = 3 * 60 * 60 * 1e3;
  var CHAIN_STEP = 0.05;
  var CHAIN_CAP = 0.25;
  var NEXT_STOP_MIN_KM = 1;
  var NEXT_STOP_MAX_KM = 3;
  var RUN_LIST_LIMIT = 12;
  var RUN_PATH_POINTS = 48;
  function thinLegPath(path, max = RUN_PATH_POINTS) {
    const round = (v) => Math.round(v * 1e5) / 1e5;
    const clean = [];
    for (const p of path ?? []) {
      if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
      const q = [round(p[0]), round(p[1])];
      const last = clean[clean.length - 1];
      if (!last || last[0] !== q[0] || last[1] !== q[1]) clean.push(q);
    }
    if (clean.length <= max) return clean;
    const step = (clean.length - 1) / (max - 1);
    return Array.from({ length: max }, (_, i) => clean[Math.round(i * step)]);
  }
  function chainBonus(stopNumber) {
    if (!Number.isFinite(stopNumber) || stopNumber <= 1) return 0;
    return Math.min(CHAIN_CAP, Math.round((stopNumber - 1) * CHAIN_STEP * 100) / 100);
  }
  function scoreStop(stopNumber, basePoints, previousTotal, options = {}) {
    const base = Math.max(0, Math.round(Number.isFinite(basePoints) ? basePoints : 0));
    const bonus = options.calm ? 0 : chainBonus(stopNumber);
    const points = Math.round(base * (1 + bonus));
    return { basePoints: base, bonus, points, total: Math.max(0, previousTotal || 0) + points };
  }
  function newRun(now, startName) {
    return {
      version: 1,
      startedAt: now,
      lastActiveAt: now,
      startName,
      stopCount: 0,
      totalPoints: 0,
      bestStreak: 0,
      names: [],
      stops: []
    };
  }
  function addStop(run, input2, now) {
    const base = run && !isIdle(run, now) ? run : newRun(now, input2.fromName);
    const stopNumber = base.stopCount + 1;
    const { basePoints, bonus, points, total } = scoreStop(stopNumber, input2.points, base.totalPoints, { calm: input2.calm });
    const names = [...new Set(input2.names.filter(Boolean))];
    const stop = {
      id: input2.id,
      name: input2.name,
      basePoints,
      points,
      bonus,
      bestStreak: Math.max(0, input2.bestStreak || 0),
      names,
      at: now
    };
    if (Number.isFinite(input2.lat) && Number.isFinite(input2.lng)) {
      stop.lat = input2.lat;
      stop.lng = input2.lng;
    }
    if (input2.area) stop.area = input2.area;
    const path = thinLegPath(input2.path);
    if (path.length >= 2) stop.path = path;
    const known = new Set(base.names);
    for (const name of names) known.add(name);
    const stops = [...base.stops, stop].slice(-RUN_LIST_LIMIT);
    return {
      stop,
      run: {
        ...base,
        lastActiveAt: now,
        stopCount: stopNumber,
        pausedAt: null,
        nextLeg: null,
        totalPoints: total,
        bestStreak: Math.max(base.bestStreak, stop.bestStreak),
        names: [...known],
        stops
      }
    };
  }
  function touchRun(run, now) {
    return { ...run, lastActiveAt: Math.max(run.lastActiveAt, now) };
  }
  function isIdle(run, now) {
    const until = run.pausedAt != null ? Math.min(now, run.pausedAt) : now;
    return until - run.lastActiveAt >= RUN_IDLE_MS;
  }
  function pauseRun(run, now) {
    return run.pausedAt != null ? run : { ...run, pausedAt: now };
  }
  function resumeRun(run, now) {
    if (run.pausedAt == null) return run;
    const paused = Math.max(0, now - run.pausedAt);
    return { ...run, pausedAt: null, lastActiveAt: run.lastActiveAt + paused };
  }
  function withNextLeg(run, leg) {
    return { ...run, nextLeg: leg };
  }
  function rideLeg(from, to, userPicked = false) {
    const end = (p) => p && p.id && !p.sharedEndpoint && Number.isFinite(p.lat) && Number.isFinite(p.lng) ? { id: p.id, name: p.name, lat: p.lat, lng: p.lng } : null;
    const a = end(from), b = end(to);
    if (!a || !b || a.id === b.id) return null;
    return userPicked ? { from: a, to: b, userPicked: true } : { from: a, to: b };
  }
  function legToStore(stored, riding, review) {
    if (!riding) return null;
    const same = sameLeg(stored, riding);
    if (same && (!review || stored?.review)) return null;
    return review ? { ...riding, review: true } : riding;
  }
  function sameLeg(a, b) {
    return !!a && !!b && a.from.id === b.from.id && a.to.id === b.to.id && !!a.userPicked === !!b.userPicked;
  }
  var RESUME_MIN_TIER_FACTOR = 0.5;
  function judgeResumedLeg(leg, pois, samples = []) {
    if (leg.userPicked) return "user-picked";
    const poi = pois.find((candidate) => candidate.id === leg.to.id);
    if (!poi) return leg.to.id.startsWith("lm-") || !leg.to.name ? "left-the-pool" : "not-a-pool-place";
    if (leg.review) return "kept";
    const inRange = pois.filter((candidate) => candidate.id !== leg.from.id && kmBetween(candidate, leg.from) <= ROUTE_POI_MAX_PAIR_KM);
    const factor = fameTierFactor(poi, tailOpenness(leg.from, samples), tailFloorFor(inRange));
    return factor >= RESUME_MIN_TIER_FACTOR ? "kept" : "below-the-tier";
  }
  function resumeLeg(leg, pois, options = {}) {
    if (!leg) return { leg: null, verdict: null };
    const verdict = judgeResumedLeg(leg, pois, options.samples);
    if (verdict === "kept" || verdict === "user-picked" || verdict === "not-a-pool-place") return { leg, verdict };
    const to = pickNextStop(pois, leg.from, {
      samples: options.samples,
      excludeIds: [...options.excludeIds ?? [], leg.to.id],
      chooseUnit: options.chooseUnit
    });
    return {
      leg: to ? { from: leg.from, to: { id: to.id, name: to.name, lat: to.lat, lng: to.lng } } : null,
      verdict
    };
  }
  function runTransition(from, to) {
    if (from === to) return null;
    if (from === "finished" && to === "menu") return "close";
    if (to === "paused") return "pause";
    if (from === "paused") return "resume";
    return null;
  }
  function lastStopBonus(run) {
    return run.stops[run.stops.length - 1]?.bonus ?? 0;
  }
  function formatPoints(points) {
    return Math.round(points).toLocaleString("en-US");
  }
  function runLine(run, options) {
    const bits = [countText("count.stops", run.stopCount), countText("count.names", run.names.length)];
    if (!options.calm) {
      bits.push(t("count.points", { points: formatPoints(run.totalPoints) }));
      const earned = options.chain === false ? 0 : lastStopBonus(run);
      if (earned > 0) bits.push(t("run.chain", { percent: Math.round(earned * 100) }));
    }
    return bits.join("  \xB7  ");
  }
  function countText(key, count) {
    return t(`${key}.${count === 1 ? "one" : "other"}`, { count });
  }
  function runStory(run) {
    const words2 = t("run.numberWords").split(",");
    const count = run.stopCount < words2.length ? words2[run.stopCount] : String(run.stopCount);
    const last = run.stops[run.stops.length - 1];
    const from = run.startName && run.startName !== last?.name ? t("run.storyFrom", { name: placeName(run.startName) }) : "";
    const to = last ? t("run.storyTo", { name: placeName(last.name) }) : "";
    const names = run.names.length > 0 ? t("run.storyNames", { names: countText("count.names", run.names.length) }) : "";
    return t("run.story", { count, stops: t(run.stopCount === 1 ? "run.storyStop.one" : "run.storyStop.other"), from, to, names });
  }
  function parseRun(raw) {
    if (!raw) return null;
    try {
      const run = JSON.parse(raw);
      if (!run || run.version !== 1 || !Array.isArray(run.stops) || !Array.isArray(run.names)) return null;
      if (!Number.isFinite(run.lastActiveAt) || !Number.isFinite(run.stopCount)) return null;
      return run;
    } catch {
      return null;
    }
  }
  function loadRun(storage3, now) {
    if (!storage3) return { run: null, ended: null };
    let raw = null;
    try {
      raw = storage3.getItem(RUN_STORAGE_KEY);
    } catch {
      return { run: null, ended: null };
    }
    const run = parseRun(raw);
    if (!run || run.stopCount <= 0) return { run: null, ended: null };
    const live = resumeRun(run, run.pausedAt != null ? Math.min(now, run.pausedAt + RUN_RELOAD_PAUSE_MAX_MS) : now);
    if (!isIdle(live, now)) return { run: live, ended: null };
    endRun(storage3, live);
    return { run: null, ended: live };
  }
  function saveRun(storage3, run) {
    try {
      storage3?.setItem(RUN_STORAGE_KEY, JSON.stringify(run));
    } catch {
    }
  }
  function endRun(storage3, run) {
    try {
      storage3?.removeItem(RUN_STORAGE_KEY);
      storage3?.setItem(LAST_RUN_STORAGE_KEY, JSON.stringify(run));
    } catch {
    }
  }
  function runsEnabled(search) {
    try {
      return urlParams(search).get("run") !== "0";
    } catch {
      return true;
    }
  }
  function pickNextStop(pois, from, options = {}) {
    const {
      samples = [],
      excludeIds = [],
      chooseUnit = randomUnit,
      minKm = NEXT_STOP_MIN_KM,
      maxKm = NEXT_STOP_MAX_KM
    } = options;
    const skip = /* @__PURE__ */ new Set([from.id, ...excludeIds]);
    const band = pois.filter((poi) => {
      if (skip.has(poi.id)) return false;
      const km = kmBetween(poi, from);
      return km >= minKm && km <= maxKm;
    });
    if (band.length === 0) return pickDestinationNear(pois, from, chooseUnit, excludeIds[excludeIds.length - 1] ?? null, samples);
    const openness = tailOpenness(from, samples);
    const floor = tailFloorFor(band);
    const weighted = band.map((poi) => ({
      poi,
      weight: destinationWeight(poi, openness, floor) * (0.35 + 0.65 * (1 - localFamiliarity(poi, samples)))
    })).filter((entry) => entry.weight > 0);
    const total = weighted.reduce((sum, entry) => sum + entry.weight, 0);
    if (total <= 0) return band[0] ?? null;
    let tick = chooseUnit() * total;
    for (const entry of weighted) {
      tick -= entry.weight;
      if (tick <= 0) return entry.poi;
    }
    return weighted[weighted.length - 1]?.poi ?? null;
  }

  // src/canalRecall/game/cities.ts
  var CANAL_CITY_IDS = ["amsterdam", "utrecht", "rotterdam", "den-haag"];
  var AMSTERDAM_POIS = [
    { id: "central", name: "Central Station", lat: 52.3784943, lng: 4.899843 },
    { id: "anne-frank", name: "Anne Frank House", lat: 52.3753446, lng: 4.8840669 },
    { id: "rijksmuseum", name: "Rijksmuseum", lat: 52.3598672, lng: 4.8864162 },
    { id: "maritime", name: "National Maritime Museum", lat: 52.371493, lng: 4.9151332 },
    { id: "nemo", name: "NEMO Science Museum", lat: 52.3738532, lng: 4.9121113 },
    { id: "palace", name: "Royal Palace", lat: 52.373258, lng: 4.8918222 },
    { id: "red-light", name: "Red Light District", lat: 52.3719371, lng: 4.8956406 },
    { id: "rembrandt", name: "Rembrandt House", lat: 52.3693692, lng: 4.9012497 },
    { id: "hart", name: "H\u2019ART Museum", lat: 52.3656522, lng: 4.9022137 },
    { id: "westerkerk", name: "Westerkerk", lat: 52.3743736, lng: 4.8837289 },
    { id: "mint", name: "Mint Tower", lat: 52.3670418, lng: 4.8932804 }
  ];
  function viewboxAround(center, pad = 0.18) {
    return [
      center.lng - pad,
      center.lat + pad,
      center.lng + pad,
      center.lat - pad
    ];
  }
  var CANAL_CITIES = {
    amsterdam: {
      id: "amsterdam",
      name: "Amsterdam",
      productName: "Ride Amsterdam",
      center: { lat: 52.372851, lng: 4.8936 },
      extractPath: "../data/extracts/amsterdam",
      geocodeSuffix: ", Amsterdam",
      // Includes Weesp, whose installed administrative outline reaches 5.1077°E.
      // The same window bounds live GPS origins and home-address searches.
      geocodeViewbox: [4.72, 52.43, 5.12, 52.27],
      provinceCaption: "Noord-Holland",
      playable: true,
      curatedPois: AMSTERDAM_POIS
    },
    utrecht: {
      id: "utrecht",
      name: "Utrecht",
      productName: "Ride Utrecht",
      center: { lat: 52.0907374, lng: 5.1214201 },
      extractPath: "../data/extracts/utrecht",
      geocodeSuffix: ", Utrecht",
      geocodeViewbox: viewboxAround({ lat: 52.0907374, lng: 5.1214201 }),
      provinceCaption: "Utrecht",
      playable: false,
      // Historic-core anchors — prominence ranking alone prefers universities
      // and Science Park over Dom / Oudegracht destinations.
      curatedPois: [
        { id: "dom-tower", name: "Dom tower", lat: 52.090764, lng: 5.121398 },
        { id: "centraal-museum", name: "Centraal Museum", lat: 52.083445, lng: 5.126395 },
        { id: "museum-speelklok", name: "Museum Speelklok", lat: 52.0907282, lng: 5.1194134 },
        { id: "buurkerk", name: "Buurkerk", lat: 52.090738, lng: 5.119781 },
        { id: "jacobikerk", name: "Jacobikerk", lat: 52.094895, lng: 5.115757 },
        { id: "catharijneconvent", name: "Museum Catharijneconvent", lat: 52.087646, lng: 5.124579 },
        { id: "academiegebouw", name: "Academiegebouw", lat: 52.0902439, lng: 5.1223339 },
        { id: "inktpot", name: "De Inktpot", lat: 52.087099, lng: 5.115846 },
        { id: "pieterskerk", name: "Pieterskerk", lat: 52.091397, lng: 5.124743 },
        { id: "rietveld", name: "Rietveld-Schr\xF6derhuis", lat: 52.085297, lng: 5.147607 }
      ]
    },
    rotterdam: {
      id: "rotterdam",
      name: "Rotterdam",
      productName: "Ride Rotterdam",
      center: { lat: 51.9225, lng: 4.47917 },
      extractPath: "../data/extracts/rotterdam",
      geocodeSuffix: ", Rotterdam",
      geocodeViewbox: viewboxAround({ lat: 51.9225, lng: 4.47917 }, 0.22),
      provinceCaption: "Zuid-Holland",
      playable: false,
      curatedPois: [
        { id: "euromast", name: "Euromast", lat: 51.905356, lng: 4.466785 },
        { id: "laurenskerk", name: "Grote of Sint-Laurenskerk", lat: 51.921706, lng: 4.486122 },
        { id: "doelen", name: "de Doelen", lat: 51.9220495, lng: 4.4726898 },
        { id: "bibliotheek", name: "Centrale Bibliotheek", lat: 51.9223535, lng: 4.4871283 },
        { id: "depot-boijmans", name: "Depot Boijmans Van Beuningen", lat: 51.9139529, lng: 4.471132 },
        { id: "zoo", name: "Rotterdam Zoo", lat: 51.924954, lng: 4.450176 }
      ]
    },
    "den-haag": {
      id: "den-haag",
      name: "Den Haag",
      productName: "Ride Den Haag",
      center: { lat: 52.0705, lng: 4.3007 },
      extractPath: "../data/extracts/den-haag",
      geocodeSuffix: ", Den Haag",
      geocodeViewbox: viewboxAround({ lat: 52.0705, lng: 4.3007 }),
      provinceCaption: "Zuid-Holland",
      playable: false,
      curatedPois: [
        { id: "binnenhof", name: "Binnenhof", lat: 52.079334, lng: 4.312407 },
        { id: "huis-ten-bosch", name: "Huis ten Bosch", lat: 52.093169, lng: 4.343465 },
        { id: "amare", name: "Amare", lat: 52.078015, lng: 4.318695 },
        { id: "catshuis", name: "Catshuis", lat: 52.090293, lng: 4.284739 },
        { id: "kb", name: "KB, nationale bibliotheek", lat: 52.0815311, lng: 4.3275274 }
      ]
    }
  };
  var DEFAULT_CITY_ID = "amsterdam";
  function parseCityId(raw, fallback = DEFAULT_CITY_ID) {
    if (typeof raw !== "string") return fallback;
    return CANAL_CITY_IDS.includes(raw) && CANAL_CITIES[raw].playable ? raw : fallback;
  }
  function cityById(id) {
    return CANAL_CITIES[parseCityId(id)];
  }

  // src/canalRecall/shareCard.ts
  var SHARE_CARD_SITE = "rideamsterdam.nl";
  var SHARE_CARD_LABELS_EN = {
    arrived: "DESTINATION",
    ride: "RIDE",
    distance: "DISTANCE",
    time: "TIME",
    fallbackPlace: "Amsterdam",
    site: SHARE_CARD_SITE
  };
  var SHARE_TRAIL_STEP_PX = 45;
  var SHARE_TRAIL_MAX_POINTS = 4e3;
  function extendShareTrail(trail, owner, point, distancePx) {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return trail ?? { owner, lastDistancePx: distancePx, points: [] };
    if (!trail || trail.owner !== owner || distancePx < trail.lastDistancePx - 1) {
      return { owner, lastDistancePx: distancePx, points: [{ x: point.x, y: point.y }] };
    }
    const last = trail.points[trail.points.length - 1];
    if (!last || Math.hypot(point.x - last.x, point.y - last.y) >= SHARE_TRAIL_STEP_PX) {
      trail.points.push({ x: point.x, y: point.y });
      if (trail.points.length > SHARE_TRAIL_MAX_POINTS) trail.points = trail.points.filter((_, i) => i % 2 === 0);
    }
    trail.lastDistancePx = distancePx;
    return trail;
  }

  // src/canalRecall/routing/bikeAccess.ts
  var BICYCLE_DENIED = /* @__PURE__ */ new Set(["no", "dismount", "private", "customers"]);
  function isBicycleRestricted(tags) {
    return BICYCLE_DENIED.has(tags.bicycle || "") || tags.bicycleRestricted === "yes";
  }
  function bicycleRestrictionNotice(tags) {
    if (!isBicycleRestricted(tags)) return null;
    const bicycle = tags.bicycle || "";
    if (bicycle === "dismount") return "Walk bikes in real life";
    if (bicycle === "private" || bicycle === "customers") return "Private \u2014 no public cycling";
    return "No cycling in real life";
  }

  // src/canalRecall/routing/walkBridges.ts
  function walkNoticeKey(kind) {
    if (kind === "carry") return "ride.carryBike";
    if (kind === "park") return "ride.walkBikePark";
    return "ride.walkBike";
  }

  // src/canalRecall/osm/roadProjection.ts
  var PIXELS_PER_METER2 = 3;
  var METRES_PER_DEGREE_LAT = 111320;
  function metresPerDegreeLng(latitude) {
    return METRES_PER_DEGREE_LAT * Math.cos(latitude * Math.PI / 180);
  }

  // src/canalRecall/runShareCard.ts
  var RUN_SHARE_LABELS_EN = {
    run: "RUN",
    stop: "Stop {n}",
    earlier: "+{count} earlier",
    fallbackPlace: SHARE_CARD_LABELS_EN.fallbackPlace,
    site: SHARE_CARD_LABELS_EN.site
  };
  function worldToLatLng(point, projection) {
    const { centerLat, centerLng } = projection;
    if (![point.x, point.y, centerLat, centerLng].every(Number.isFinite)) return null;
    const x = point.x - (projection.offsetX ?? 0);
    const y = point.y - (projection.offsetY ?? 0);
    return [
      centerLat - y / (METRES_PER_DEGREE_LAT * PIXELS_PER_METER2),
      centerLng + x / (metresPerDegreeLng(centerLat) * PIXELS_PER_METER2)
    ];
  }

  // src/canalRecall/game/keycapAction.ts
  var KEYCAP_ROW_H = 28;
  var GAP = 8;
  function keycapHover(mouse, box2) {
    return !!mouse && mouse.x >= box2.x && mouse.x <= box2.x + box2.w && mouse.y >= box2.y && mouse.y <= box2.y + box2.h;
  }
  function drawKeycapAction(ctx, roundRect2, at, action, style, mouse) {
    ctx.font = "12px system-ui, sans-serif";
    const captionW = ctx.measureText(action.caption).width;
    ctx.font = `700 11px ${style.fontMono}`;
    const keyW = ctx.measureText(action.key).width + 14;
    const bounds = { x: at.x, y: at.top, w: keyW + GAP + captionW, h: KEYCAP_ROW_H };
    const hover = keycapHover(mouse, bounds);
    ctx.fillStyle = hover ? "rgba(31,28,23,.18)" : "rgba(31,28,23,.08)";
    roundRect2(ctx, at.x, at.top + 4, keyW, 20, 5);
    ctx.fill();
    ctx.fillStyle = style.ink;
    ctx.fillText(action.key, at.x + 7, at.top + 18);
    const captionX = at.x + keyW + GAP;
    ctx.fillStyle = style.captionColour ?? (hover ? style.ink : style.muted);
    ctx.font = "12px system-ui, sans-serif";
    ctx.fillText(action.caption, captionX, at.top + 18);
    if (hover) ctx.fillRect(captionX, at.top + 21, captionW, 1);
    return { bounds, endX: captionX + captionW };
  }

  // src/canalRecall/game/chainedRunRuntime.ts
  var RUN_TOUCH_MS = 15e3;
  var INK = "#1f1c17";
  var MUTED = "#5f584d";
  var BODY = "#2e2a23";
  var ACCENT = "#8a4a18";
  var COPPER = "#c9844a";
  var RULE = "rgba(31,28,23,0.16)";
  function sessionCounters2() {
    const win = window;
    win.__canalRecallSession ||= {};
    const session = win.__canalRecallSession;
    session.ridesThisSession ??= 0;
    session.stopsThisRun ??= 0;
    session.runsEnded ??= 0;
    session.stopsPerRun ??= [];
    return session;
  }
  function storage2() {
    try {
      return typeof localStorage === "undefined" ? null : localStorage;
    } catch {
      return null;
    }
  }
  var GameChainedRunRuntime = class {
    /** Whether this ride takes part in a run: not `?run=0`, not a tour, not Free Ride. */
    _runEnabled() {
      return runsEnabled(window.location.search) && !this._runsOff && !this._tour && !this.freeRide && !this._delivery;
    }
    /** The open run, read from localStorage once per page (a reload continues it). */
    _openRun() {
      if (!this._runLoaded) {
        this._runLoaded = true;
        const loaded = loadRun(storage2(), Date.now());
        this._run = loaded.run;
        sessionCounters2().stopsThisRun = loaded.run?.stopCount ?? 0;
      }
      return this._run ?? null;
    }
    /**
     * Once per arrival: the stop joins the open run. Called from the arrival
     * card's first frame, after game.js has saved the ride's exploration.
     */
    _recordRunStop() {
      const to = this.routeTo;
      if (!to) return;
      if (this._runRecordedKey) return;
      this._runRecordedKey = `${this.routeFrom?.id ?? ""}>${to.id}`;
      this._runCard = null;
      const session = sessionCounters2();
      session.ridesThisSession = (session.ridesThisSession ?? 0) + 1;
      if (!this._runEnabled()) return;
      const { run } = addStop(this._openRun(), {
        id: to.id,
        name: to.name,
        fromName: this.routeFrom?.name ?? "",
        points: this.quizPoints || 0,
        bestStreak: this.quizBestStreak || 0,
        names: this._rideNamedNames || [],
        calm: !this.gameyFeatures,
        lat: to.lat,
        lng: to.lng,
        area: this.currentNeighborhood || null,
        path: this._runLegPath()
      }, Date.now());
      this._run = run;
      this._runTouchedAt = Date.now();
      saveRun(storage2(), run);
      session.stopsThisRun = run.stopCount;
    }
    /**
     * The leg just ridden as [lat, lng] for the run's share picture (#295): the
     * share trail (shareCard.ts, sampled while riding), else the planned path,
     * unprojected with this ride's road build (osm-loader.js `latLngToWorld`).
     */
    _runLegPath() {
      const loader = this.osmLoader;
      if (!loader || !Number.isFinite(loader._lastCenterLat) || !Number.isFinite(loader._lastCenterLng)) return [];
      const projection = { centerLat: loader._lastCenterLat, centerLng: loader._lastCenterLng, offsetX: loader._lastOffsetX ?? 0, offsetY: loader._lastOffsetY ?? 0 };
      const trail = this._shareTrail && this._shareTrail.owner === this.player ? this._shareTrail.points : [];
      const world = trail.length >= 2 ? [...trail] : [...this.routePath ?? []];
      if (world.length >= 2 && this.player && Number.isFinite(this.player.x)) world.push({ x: this.player.x, y: this.player.y });
      return world.map((p) => worldToLatLng(p, projection)).filter((p) => !!p);
    }
    /** Per frame: keeps a riding run alive, ends one left idle on the arrival card, and takes E there. */
    _runTick() {
      if (this.state !== GameState.FINISHED) this._runRecordedKey = "";
      if (!runsEnabled(window.location.search)) return;
      const now = Date.now();
      const previous = this._runLastState ?? this.state;
      this._runLastState = this.state;
      if (previous !== this.state) this._runStateChanged(previous, now);
      const run = this._openRun();
      if (run && this._runEnabled() && (this.state === GameState.LOADING || this.state === GameState.RACING || this.state === GameState.PAUSED)) {
        this._runNoteLeg(run);
      }
      if (this.state === GameState.RACING) {
        if (this._runCard) this._runCard = null;
        if (run && this._runEnabled() && now - (this._runTouchedAt ?? 0) >= RUN_TOUCH_MS) {
          this._runTouchedAt = now;
          this._run = touchRun(run, now);
          saveRun(storage2(), this._run);
        }
        return;
      }
      if (this.state !== GameState.FINISHED) {
        if (this._runCard) this._runCard = null;
        return;
      }
      if (run && isIdle(run, now)) {
        this._endRunFromCard();
        return;
      }
      if (run && !this._runCard && this.input.wasPressed("KeyE")) this._endRunFromCard();
    }
    /**
     * The leg being ridden inside a run is the one a reload resumes (R2-1, #302). Next stop stores it when
     * the run deals the stop (_pickRunNextStop), but a review ride (Plan review with names due, which the
     * returning player usually has) or the surprise fallback took the leg without it, so the run kept
     * `nextLeg: null` and a reload fell through to route setup with a new destination. Whatever launched the
     * leg, it is written here once, while it loads or rides.
     */
    _runNoteLeg(run) {
      const leg = legToStore(run.nextLeg ?? null, rideLeg(this.routeFrom, this.routeTo, !!this._routeToUserPicked), !!this._reviewRoute);
      if (!leg) return;
      this._run = withNextLeg(run, leg);
      saveRun(storage2(), this._run);
    }
    /** Route setup from the arrival card closes the run quietly; pause stops its idle clock. */
    _runStateChanged(previous, now) {
      const name = (state) => state === GameState.MENU ? "menu" : state === GameState.RACING ? "racing" : state === GameState.FINISHED ? "finished" : state === GameState.PAUSED ? "paused" : "other";
      const run = this._openRun();
      if (!run) return;
      const step = runTransition(name(previous), name(this.state));
      if (step === "close") {
        this._closeRun(false);
        return;
      }
      if (step === "pause") this._run = pauseRun(run, now);
      else if (step === "resume") this._run = resumeRun(run, now);
      else return;
      saveRun(storage2(), this._run);
    }
    /** Ends the open run into lastRun and the counters; with `card`, the run card shows it. */
    _closeRun(card) {
      const run = this._openRun();
      if (!run) return;
      endRun(storage2(), run);
      this._run = null;
      this._runCard = card ? run : null;
      if (card) {
        const history = window.CanalRouteHistory;
        setTimeout(() => {
          try {
            history?.prepareShareCard?.(this);
          } catch (reason) {
            console.warn("Run share card:", reason);
          }
        }, 0);
      }
      const session = sessionCounters2();
      session.runsEnded = (session.runsEnded ?? 0) + 1;
      session.stopsPerRun = [...session.stopsPerRun ?? [], run.stopCount];
      session.stopsThisRun = 0;
    }
    /**
     * The dealt leg to ride again after a reload, or null. For the startup hook
     * in game-route.js `_checkShareLink` (integrator applies it at merge).
     */
    _runResumeLeg() {
      if (!this._runEnabled()) return null;
      return this._openRun()?.nextLeg ?? null;
    }
    /**
     * The resumed leg checked against today's pool (chainedRun.resumeLeg), once
     * the landmark catalogue has loaded: a destination the pickers would no
     * longer deal from its start is replaced by a fresh next stop and the run
     * saved with it. A leg the rider chose stands.
     */
    _runVetResumeLeg(leg) {
      const run = this._openRun();
      const samples = this.recall?.homeMasterySamples?.(this.cityId || "amsterdam") ?? [];
      const excludeIds = run?.stops.map((stop) => stop.id) ?? [];
      const result = resumeLeg(leg, this.routePois, { samples, excludeIds });
      if (result.leg !== leg && run) {
        console.info(`Run resume: ${leg.to.name} dropped (${result.verdict})${result.leg ? `; next stop ${result.leg.to.name}` : ""}`);
        this._run = withNextLeg(run, result.leg);
        saveRun(storage2(), this._run);
      }
      return result.leg;
    }
    /** End run: the run card replaces the arrival card. */
    _endRunFromCard() {
      this._closeRun(true);
    }
    /** Arrival-card tap targets beyond game.js's three. */
    _runFinishTap(id) {
      const delivery = this;
      if (String(id).startsWith("delivery:") && delivery._deliveryAction?.(id)) return;
      if (id === "end") this._endRunFromCard();
      else this._runFinishAction(id);
    }
    /**
     * The next stop for Next stop (game-route.js `_startNextRouteFromArrival`,
     * after a due review ride): 1–3 km from the arrival, favouring streets the
     * rider does not know yet, never a stop this run has reached. Null outside
     * a run (`?run=0`, tours, Free Ride), which keeps the surprise pick.
     */
    _pickRunNextStop(from) {
      this._runCard = null;
      if (!this._runEnabled()) return null;
      const run = this._openRun();
      const samples = this.recall?.homeMasterySamples?.(this.cityId || "amsterdam") ?? [];
      const excludeIds = [...run?.stops.map((stop) => stop.id) ?? [], this.routeFrom?.id ?? ""].filter(Boolean);
      const to = pickNextStop(this.routePois, from, { samples, excludeIds });
      if (this._run) {
        const point = (p) => ({ id: p.id, name: p.name, lat: p.lat, lng: p.lng });
        this._run = withNextLeg(touchRun(this._run, Date.now()), to ? { from: point(from), to: point(to) } : null);
        saveRun(storage2(), this._run);
      }
      return to;
    }
    /** The arrival card's one run line, or null outside a run. */
    _runArrivalLine() {
      if (!this._runEnabled()) return null;
      const run = this._openRun();
      return run ? runLine(run, { calm: !this.gameyFeatures }) : null;
    }
    /**
     * The arrival card's Points inside a run: this stop's points with the bonus
     * it earned (chainedRun.ts scoreStop), so they add up to the run line's
     * total. Null outside a run, where the ride's own score stands.
     */
    _runArrivalPoints() {
      if (!this._runEnabled() || !this._runRecordedKey) return null;
      const stops = this._openRun()?.stops ?? [];
      const stop = stops[stops.length - 1];
      return stop && stop.id === this.routeTo?.id ? stop.points : null;
    }
    /**
     * What the run's share picture shows (#295, runShareCard.ts): the shown
     * run's stops with their legs, the run line without the last stop's chain
     * bonus, and the names the map is withholding (labelOverlay's sources).
     */
    _runShareInput() {
      const run = this._runCard;
      if (!run) return null;
      const first = run.stopCount - run.stops.length + 1;
      return {
        stops: run.stops.map((stop, index2) => ({
          number: first + index2,
          name: stop.name,
          lat: stop.lat,
          lng: stop.lng,
          area: stop.area ?? null,
          path: stop.path ?? null
        })),
        summary: runLine(run, { calm: !this.gameyFeatures, chain: false }),
        city: cityById(this.cityId).name,
        hiddenNames: [this.quizPromptName, this.quizCandidateName, this._silentPass?.name],
        labels: {
          run: t("ride.arrival.run"),
          stop: t("shareCard.runStop", { n: "{n}" }),
          earlier: t("shareCard.runEarlier", { count: "{count}" }),
          fallbackPlace: cityById(this.cityId).name
        }
      };
    }
    /** The run card: stamped stops, total, best streak, names, one line of story. */
    _renderRunCard(run) {
      const ctx = this.ctx;
      const W = this.viewport.width, H = this.viewport.height;
      ctx.fillStyle = "rgba(28,24,18,.34)";
      ctx.fillRect(0, 0, W, H);
      const compact = this.viewport.mode === "compact";
      const calm = !this.gameyFeatures;
      const cardW = Math.min(520, W - 24);
      const padX = compact ? 18 : 30;
      const cx = W / 2;
      const cardX = cx - cardW / 2;
      const innerW = cardW - padX * 2;
      const font = window.CanalRecallUi.hudSurface.fontMono;
      ctx.font = "13px system-ui, sans-serif";
      const story = wrapText(ctx, runStory(run), innerW, 2);
      const ROW = 30;
      const MARGIN2 = 16;
      const bottomReserve = compact ? 76 : MARGIN2;
      const BUTTON_H = 44;
      const canShare = !!this._shareUrl;
      const actionsH = compact ? BUTTON_H * (canShare ? 3 : 2) + 8 * (canShare ? 2 : 1) : 34;
      const fixedH = 30 + 74 + story.length * 18 + 16 + 24 + 64 + 24 + actionsH + 26;
      const room = H - MARGIN2 - bottomReserve;
      const listRows = Math.max(1, Math.min(run.stops.length, Math.floor((room - fixedH) / ROW)));
      const hidden = run.stopCount - listRows;
      const shown = run.stops.slice(-listRows);
      const cardH = fixedH + listRows * ROW;
      const scale = Math.min(1, room / cardH);
      const cardY = scale < 1 ? MARGIN2 : Math.max(MARGIN2, Math.min(Math.round((H - cardH) / 2), H - cardH - bottomReserve));
      ctx.save();
      if (scale < 1) {
        ctx.translate(cx, cardY);
        ctx.scale(scale, scale);
        ctx.translate(-cx, -cardY);
      }
      this.hud.paperCard(ctx, { x: cardX, y: cardY, width: cardW, height: cardH }, { solid: true, radius: 16 });
      const rule = (y2) => {
        ctx.strokeStyle = RULE;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cardX + padX, y2 + 0.5);
        ctx.lineTo(cardX + cardW - padX, y2 + 0.5);
        ctx.stroke();
      };
      let y = cardY + 30;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = ACCENT;
      ctx.font = `700 11px ${font}`;
      ctx.fillText(t("run.complete"), cardX + padX, y + 11);
      ctx.fillStyle = INK;
      ctx.font = "800 26px system-ui, sans-serif";
      ctx.fillText(t(run.stopCount === 1 ? "count.stops.one" : "count.stops.other", { count: run.stopCount }), cardX + padX, y + 42);
      y += 74;
      ctx.fillStyle = BODY;
      ctx.font = "13px system-ui, sans-serif";
      story.forEach((line2, index2) => ctx.fillText(line2, cardX + padX, y - 8 + index2 * 18));
      y += story.length * 18;
      rule(y);
      y += 16;
      ctx.fillStyle = MUTED;
      ctx.font = `700 11px ${font}`;
      ctx.fillText(hidden > 0 ? t("run.stopsLast", { shown: listRows, count: run.stopCount }) : t("run.stops"), cardX + padX, y + 4);
      y += 24;
      shown.forEach((stop, index2) => {
        const number = run.stopCount - shown.length + index2 + 1;
        const sy = y + index2 * ROW;
        ctx.strokeStyle = ACCENT;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cardX + padX + 11, sy + 4, 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = ACCENT;
        ctx.font = `700 11px ${font}`;
        ctx.textAlign = "center";
        ctx.fillText(String(number), cardX + padX + 11, sy + 8);
        ctx.textAlign = "left";
        const pointsText = calm ? "" : `${formatPoints(stop.points)}${stop.bonus > 0 ? `  +${Math.round(stop.bonus * 100)} %` : ""}`;
        ctx.font = `12px ${font}`;
        const pointsW = pointsText ? ctx.measureText(pointsText).width + 12 : 0;
        ctx.fillStyle = INK;
        ctx.font = "600 14px system-ui, sans-serif";
        ctx.fillText(wrapText(ctx, placeName(stop.name), innerW - 32 - pointsW, 1)[0] ?? "", cardX + padX + 32, sy + 9);
        if (pointsText) {
          ctx.textAlign = "right";
          ctx.fillStyle = MUTED;
          ctx.font = `12px ${font}`;
          ctx.fillText(pointsText, cardX + cardW - padX, sy + 9);
          ctx.textAlign = "left";
        }
      });
      y += listRows * ROW;
      rule(y);
      y += 16;
      const stats = calm ? [{ label: t("ride.stat.stops"), value: String(run.stopCount) }, { label: t("ride.stat.names"), value: String(run.names.length) }] : [
        { label: t("ride.stat.points"), value: formatPoints(run.totalPoints) },
        { label: t("ride.stat.bestStreak"), value: String(run.bestStreak) },
        { label: t("ride.stat.names"), value: String(run.names.length) }
      ];
      ctx.textAlign = "center";
      stats.forEach((stat, index2) => {
        const sx = cardX + padX + innerW / stats.length * (index2 + 0.5);
        ctx.fillStyle = INK;
        ctx.font = `700 ${compact ? 19 : 21}px ${font}`;
        ctx.fillText(stat.value, sx, y + 24);
        ctx.fillStyle = MUTED;
        ctx.font = "11px system-ui, sans-serif";
        ctx.fillText(stat.label, sx, y + 42);
      });
      y += 64;
      rule(y);
      y += 24;
      const actions = [
        { id: "again", key: "ENTER", caption: t("ride.newRun") },
        { id: "route", key: compact ? "" : "M", caption: t("ride.routeSetup") }
      ];
      if (canShare) actions.push({ id: "copy", key: compact ? "" : "C", caption: (this._copiedTimer ?? 0) > 0 ? t("ride.linkCopied") : t("ride.shareRun") });
      const buttons = [];
      if (compact) {
        actions.forEach((action, index2) => {
          const bounds = { x: cardX + padX, y: y + index2 * (BUTTON_H + 8), w: innerW, h: BUTTON_H };
          const primary = index2 === 0;
          ctx.fillStyle = primary ? COPPER : "rgba(31,28,23,.05)";
          roundRect(ctx, bounds.x, bounds.y, bounds.w, bounds.h, 12);
          ctx.fill();
          if (!primary) {
            ctx.strokeStyle = RULE;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
          ctx.fillStyle = INK;
          ctx.font = "700 14px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(action.caption, bounds.x + bounds.w / 2, bounds.y + 28);
          buttons.push({ ...bounds, id: action.id });
        });
      } else {
        ctx.textAlign = "left";
        let ax = cardX + padX;
        for (const action of actions) {
          const drawn = drawKeycapAction(ctx, roundRect, { x: ax, top: y }, action, {
            ink: INK,
            muted: MUTED,
            fontMono: font
          }, scale === 1 ? this.hud.hoverPoint : null);
          buttons.push({ ...drawn.bounds, id: action.id });
          ax = drawn.endX + 22;
        }
      }
      ctx.restore();
      ctx.textAlign = "center";
      for (const bounds of buttons) {
        bounds.x = cx + (bounds.x - cx) * scale;
        bounds.y = cardY + (bounds.y - cardY) * scale;
        bounds.w *= scale;
        bounds.h *= scale;
      }
      this._finishButtonBounds = buttons;
      this._finishCardBounds = { x: cx - cardW / 2 * scale, y: cardY, w: cardW * scale, h: cardH * scale };
    }
  };
  function installChainedRun(target) {
    for (const name of Object.getOwnPropertyNames(GameChainedRunRuntime.prototype)) {
      if (name === "constructor") continue;
      Object.defineProperty(target.prototype, name, Object.getOwnPropertyDescriptor(GameChainedRunRuntime.prototype, name));
    }
  }

  // src/canalRecall/game/delivery.ts
  var DELIVERY_CORNERS_VERSION = 1;
  var DELIVERY_CORNERS_FILE = "delivery-corners.json";
  function decodeCorners(file) {
    if (!file || file.version !== DELIVERY_CORNERS_VERSION || !Array.isArray(file.corners)) return [];
    const out = [];
    for (const [a, b, lat, lng, buurt] of file.corners) {
      const nameA = file.streets[a];
      const nameB = file.streets[b];
      if (!nameA || !nameB) continue;
      out.push({ a: nameA, b: nameB, lat: lat / 1e5, lng: lng / 1e5, buurt: file.buurts[buurt] || "" });
    }
    return out;
  }
  var STANDS2 = [
    { id: "stand-noordermarkt", name: "Noordermarkt", lat: 52.37906, lng: 4.8862 },
    { id: "stand-westermarkt", name: "Westermarkt", lat: 52.3744, lng: 4.8839 },
    { id: "stand-nieuwmarkt", name: "Nieuwmarkt", lat: 52.3726, lng: 4.9004 },
    { id: "stand-spui", name: "Spui", lat: 52.3687, lng: 4.8898 },
    { id: "stand-leidseplein", name: "Leidseplein", lat: 52.364, lng: 4.8825 },
    { id: "stand-rembrandtplein", name: "Rembrandtplein", lat: 52.366, lng: 4.8967 },
    { id: "stand-waterlooplein", name: "Waterlooplein", lat: 52.3672, lng: 4.9025 },
    { id: "stand-albert-cuyp", name: "Albert Cuypmarkt", lat: 52.3562, lng: 4.8943 }
  ];
  var KNOWN_MASTERY = 0.75;
  function familiarity(name, knowledge) {
    if (knowledge.due[name]) return "due";
    const mastery = knowledge.mastery[name] ?? 0;
    if (mastery <= 0) return "new";
    return mastery >= KNOWN_MASTERY ? "known" : "half";
  }
  function metresBetween(a, b) {
    const dy = (a.lat - b.lat) * 111320;
    const dx = (a.lng - b.lng) * 111320 * Math.cos((a.lat + b.lat) / 2 * Math.PI / 180);
    return Math.hypot(dx, dy);
  }
  var SHIFT_DOORS = 4;
  var WANT = ["due", "half", "half", "new"];
  var LEG_M = [[220, 420], [250, 550], [300, 700], [300, 800]];
  function streetWeights(corners) {
    const out = /* @__PURE__ */ new Map();
    for (const { a, b } of corners) for (const name of [a, b]) out.set(name, (out.get(name) ?? 0) + 1);
    return out;
  }
  var BIG_STREET_CORNERS = 5;
  function dealOrder({ corners, weights, at, index: index2, knowledge, used, passed, rand }) {
    const [minM, maxM] = LEG_M[Math.min(index2, LEG_M.length - 1)];
    for (const reach of [maxM, maxM * 2]) {
      const best = /* @__PURE__ */ new Map();
      for (const corner of corners) {
        const d = metresBetween(corner, at);
        if (d < minM || d > reach) continue;
        for (const [street, cross] of [[corner.a, corner.b], [corner.b, corner.a]]) {
          if (used.has(street) || used.has(cross) || passed?.has(`${street}|${cross}`)) continue;
          const fam = familiarity(street, knowledge);
          const findable = familiarity(cross, knowledge) !== "new" || (weights.get(cross) ?? 0) >= BIG_STREET_CORNERS;
          const score = rand() + (findable ? 0 : 1);
          if (score >= (best.get(fam)?.score ?? Infinity)) continue;
          best.set(fam, { score, order: {
            id: `${street}|${cross}`,
            street,
            cross,
            buurt: corner.buurt,
            lat: corner.lat,
            lng: corner.lng,
            familiarity: fam
          } });
        }
      }
      for (const kind of [WANT[index2 % WANT.length], "half", "known", "due", "new"]) {
        const found = best.get(kind);
        if (found) return found.order;
      }
    }
    return null;
  }
  var HOT_RATIO = 1.3;
  var WARM_RATIO = 2;
  var STEPS = ["hot", "warm", "cold"];
  function detourRatio(riddenM, shortestM) {
    if (!(shortestM > 0)) return 1;
    return Math.max(1, riddenM / shortestM);
  }
  function warmthOf(input2) {
    if (input2.help?.includes("needle")) return "cold";
    const ratio = detourRatio(input2.riddenM, input2.shortestM);
    let step = ratio <= HOT_RATIO ? 0 : ratio <= WARM_RATIO ? 1 : 2;
    if (input2.help?.includes("area")) step += 1;
    return STEPS[Math.min(2, step)];
  }
  function gradeFor(warmth, help, fam) {
    if (help.includes("needle")) return "exposure";
    return warmth === "hot" && !help.length && fam !== "new" ? "clean" : "hard";
  }
  var HELP_STEPS = ["ask", "area", "needle"];
  function nextHelp(used) {
    return HELP_STEPS.find((step) => !used.includes(step)) ?? null;
  }
  var TURN_DEG = 38;
  var LINK_M = 25;
  var DOWN_STREET_M = 40;
  var LOOK_M = 20;
  function pathFromRider(path, at, reach) {
    let best = null, ridden = 0;
    for (let i = 0; i + 1 < path.length && ridden < reach * 12; i++) {
      const a = path[i], b = path[i + 1], dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy;
      const t2 = len2 ? Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.y - a.y) * dy) / len2)) : 0;
      const x = a.x + dx * t2, y = a.y + dy * t2, d = Math.hypot(at.x - x, at.y - y);
      if (d < reach && (!best || d < best.d)) best = { i, x, y, d };
      ridden += Math.sqrt(len2);
    }
    return best ? [{ x: best.x, y: best.y }, ...path.slice(best.i + 1)] : path.length ? [{ x: at.x, y: at.y }, ...path] : [];
  }
  function streetRuns(samples, stepM) {
    const runs = [];
    for (let i = 0; i < samples.length; i++) {
      const last = runs[runs.length - 1];
      if (last && last.name === samples[i].name) last.to = last.end = i;
      else runs.push({ name: samples[i].name, from: i, to: i, end: i });
    }
    const kept = [];
    runs.forEach((run, i) => {
      const prev = kept[kept.length - 1];
      const link = (run.to - run.from + 1) * stepM < LINK_M && (i < runs.length - 1 || !run.name);
      if (prev && link) {
        prev.to = run.to;
        return;
      }
      if (prev && prev.name === run.name) {
        prev.to = prev.end = run.to;
        return;
      }
      kept.push({ ...run });
    });
    return kept;
  }
  function turnBetween(before, after) {
    let deg = (after - before) * 180 / Math.PI;
    while (deg > 180) deg -= 360;
    while (deg < -180) deg += 360;
    return { deg, turn: Math.abs(deg) < TURN_DEG ? "straight" : deg > 0 ? "right" : "left" };
  }
  function routeWay(samples, stepM, facing, dest, signed = () => true) {
    const runs = streetRuns(samples, stepM);
    const look = Math.max(1, Math.round(LOOK_M / stepM));
    const heading = (from, to) => {
      const a = samples[Math.max(0, from)], b = samples[Math.min(samples.length - 1, to)];
      return Math.atan2(b.y - a.y, b.x - a.x);
    };
    const way = { start: "straight", first: "", steps: [], off: "", last: null, clear: true };
    if (samples.length < 2) return way;
    const skip = runs.length > 1 && (runs[0].to - runs[0].from + 1) * stepM < LINK_M ? 1 : 0;
    const set = turnBetween(facing, heading(runs[skip].from, runs[skip].from + look));
    way.start = Math.abs(set.deg) > 120 ? "back" : set.turn;
    way.first = runs[skip].name;
    let on = way.first;
    for (let k = skip + 1; k < runs.length; k++) {
      const prev = runs[k - 1], run = runs[k];
      const { turn } = turnBetween(heading(prev.end - look, prev.end), heading(run.from, run.from + look));
      if (run.name === dest && k === runs.length - 1 && (turn === "straight" || (run.to - run.from) * stepM < DOWN_STREET_M)) {
        way.off = on;
        way.last = turn;
        return way;
      }
      if (turn !== "straight") {
        way.steps.push({ turn, name: run.name });
        if (!run.name || !signed(samples[run.from], run.name)) way.clear = false;
      }
      if (run.name) on = run.name;
    }
    way.off = on === dest ? "" : on;
    return way;
  }
  var MAX_TURNS = 3;
  function wayTrouble(way) {
    return Math.max(0, way.steps.length - MAX_TURNS) + (way.clear ? 0 : 2);
  }
  var sentence = (parts, then) => {
    const words2 = (parts.length > 1 ? [parts.slice(0, -1).join(", "), parts[parts.length - 1]] : [...parts]).join(then);
    return words2 && `${words2[0].toUpperCase()}${words2.slice(1)}.`;
  };
  function sayWay(way, say) {
    if (!way.off && !way.steps.length) return say.here(way.start);
    const parts = [say.start(way.start, way.first), ...way.steps.map((step) => say.turn(step.turn, step.name))].filter(Boolean);
    return [sentence(parts, say.then), way.off ? (way.last === "straight" ? say.past : say.off)(way.off) : say.corner].filter(Boolean).join(" ");
  }
  function sayFromHere(way, dest, say) {
    const steps = [...way.steps, ...way.off && way.last ? [{ turn: way.last, name: dest }] : []];
    const parts = [say.start(way.start, way.first), ...steps.slice(0, 2).map((step) => say.turn(step.turn, step.name))].filter(Boolean);
    if (steps.length < 2) parts.push(say.arrive);
    return sentence(parts, say.then);
  }
  function shiftSummary(results2) {
    return {
      doors: results2.length,
      signs: results2.filter((r) => r.grade !== "exposure").map((r) => r.order.street),
      riddenM: results2.reduce((sum, r) => sum + r.riddenM, 0)
    };
  }
  function deliveryEnabled(search) {
    return new URLSearchParams(search).get("delivery") === "1";
  }
  function seededRandom(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 1831565813 >>> 0;
      let t2 = a;
      t2 = Math.imul(t2 ^ t2 >>> 15, t2 | 1);
      t2 ^= t2 + Math.imul(t2 ^ t2 >>> 7, t2 | 61);
      return ((t2 ^ t2 >>> 14) >>> 0) / 4294967296;
    };
  }
  function pickStand(near, rand) {
    if (near) {
      return [...STANDS2].sort((x, y) => metresBetween(x, near) - metresBetween(y, near))[0];
    }
    return STANDS2[Math.floor(rand() * STANDS2.length) % STANDS2.length];
  }
  function signPosts(corners, here, reachM) {
    const posts = /* @__PURE__ */ new Map();
    for (const corner of corners) {
      if (metresBetween(corner, here) > reachM) continue;
      const key = `${corner.lat},${corner.lng}`;
      const post = posts.get(key);
      if (!post) posts.set(key, { lat: corner.lat, lng: corner.lng, names: [corner.a, corner.b] });
      else for (const name of [corner.a, corner.b]) if (!post.names.includes(name)) post.names.push(name);
    }
    return [...posts.values()].sort((x, y) => metresBetween(x, here) - metresBetween(y, here));
  }
  var HAND_OVER_M = 12;
  var STANDS_AT_M = 5;
  var BRAKE_MPS2 = 7;
  var ROLL_M = 0.9;
  var ROLL_UP_MPS = 2;
  var LAG_S = 0.45;
  function approachSpeed(distanceM2, topMps, speedMps) {
    return Math.min(topMps, Math.max(ROLL_UP_MPS, Math.sqrt(2 * BRAKE_MPS2 * Math.max(0, distanceM2 - STANDS_AT_M - speedMps * LAG_S))));
  }
  function handOverNow(distanceM2, speedMps, nearestM) {
    if (distanceM2 > HAND_OVER_M) return false;
    return distanceM2 <= STANDS_AT_M + ROLL_M || Math.abs(speedMps) < 0.5 || distanceM2 > nearestM + 0.5;
  }

  // src/canalRecall/game/arrivalCard.ts
  var MAX_STRIP_SIGNS = 6;
  function signStrip(names, max = MAX_STRIP_SIGNS) {
    const seen = /* @__PURE__ */ new Set();
    const unique = [];
    for (const raw of names || []) {
      const name = String(raw || "").trim();
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      unique.push(name);
    }
    return { signs: unique.slice(0, max), more: Math.max(0, unique.length - max) };
  }
  function numbersLine(stats) {
    return stats.filter((stat) => stat.value).map((stat) => stat.label ? `${stat.value} ${stat.label}` : stat.value).join("  \xB7  ");
  }
  var INK_MAP_W = 160;
  var INK_MAP_H = 110;
  function inkMap(points, width = INK_MAP_W, height = INK_MAP_H, pad = 12) {
    const route = (points || []).filter((p) => Number.isFinite(p?.x) && Number.isFinite(p?.y));
    if (route.length < 2) return null;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of route) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const spanX = Math.max(1e-6, maxX - minX);
    const spanY = Math.max(1e-6, maxY - minY);
    const scale = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY);
    const offX = (width - spanX * scale) / 2;
    const offY = (height - spanY * scale) / 2;
    const step = Math.max(1, Math.ceil(route.length / 200));
    const kept = route.filter((_, index2) => index2 % step === 0 || index2 === route.length - 1);
    const project = (p) => ({
      x: Math.round((offX + (p.x - minX) * scale) * 10) / 10,
      y: Math.round((offY + (p.y - minY) * scale) * 10) / 10
    });
    const projected = kept.map(project);
    const d = projected.map((p, index2) => `${index2 === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ");
    return { d, start: projected[0], end: projected[projected.length - 1], width, height };
  }
  function arrivalActions(input2) {
    const actions = [
      { id: "again", key: "ENTER", caption: input2.nextStop || input2.inRun ? input2.say.nextStop : input2.say.nextRoute, primary: true },
      { id: "route", key: input2.compact ? "" : "M", caption: input2.say.routeSetup, primary: false }
    ];
    if (input2.canShare) actions.push({ id: "copy", key: "C", caption: input2.copied ? input2.say.copied : input2.say.share, primary: false });
    if (input2.inRun) actions.push({ id: "end", key: "E", caption: input2.say.endRun, primary: false });
    return actions;
  }
  function domToCanvasBounds(rect, canvasRect, logicalWidth, logicalHeight) {
    const sx = canvasRect.width > 0 ? logicalWidth / canvasRect.width : 1;
    const sy = canvasRect.height > 0 ? logicalHeight / canvasRect.height : 1;
    return {
      x: (rect.left - canvasRect.left) * sx,
      y: (rect.top - canvasRect.top) * sy,
      w: rect.width * sx,
      h: rect.height * sy
    };
  }

  // src/canalRecall/enamelSign.ts
  function enamelSignFont(size, family = enamelTheme.fontSign) {
    return `500 condensed ${size}px ${family}`;
  }
  function enamelSignLayout(measure, opts) {
    const { x, top: top2, height } = opts;
    const family = opts.family ?? enamelTheme.fontSign;
    const padX = Math.round(height * 0.38);
    const maxFont = Math.round(height * 0.68);
    const minFont = Math.min(maxFont, opts.minFontSize ?? Math.round(height * 0.5));
    let text = String(opts.text || "").toLocaleUpperCase("nl");
    const room = Math.max(10, opts.maxWidth - padX * 2);
    let size = maxFont;
    while (size > minFont && measure(text, enamelSignFont(size, family)) > room) size -= 1;
    if (measure(text, enamelSignFont(size, family)) > room) {
      let cut2 = text;
      while (cut2.length > 1 && measure(`${cut2}\u2026`, enamelSignFont(size, family)) > room) cut2 = cut2.slice(0, -1);
      text = `${cut2.trimEnd()}\u2026`;
    }
    const width = Math.min(opts.maxWidth, Math.ceil(measure(text, enamelSignFont(size, family)) + padX * 2));
    return {
      x,
      y: top2,
      width,
      height,
      // Capitals are 0.7 of the type size.
      baseline: Math.round(top2 + height / 2 + size * 0.35),
      fontSize: size,
      text,
      radius: Math.max(3, Math.round(height * 0.17))
    };
  }
  function roundedPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
  function drawEnamelSign(ctx, layout, family = enamelTheme.fontSign) {
    const { x, y, width: w, height: h, radius } = layout;
    ctx.save();
    ctx.shadowColor = "rgba(31,28,23,0.4)";
    ctx.shadowBlur = Math.max(2, h * 0.14);
    ctx.shadowOffsetY = Math.max(1, h * 0.06);
    ctx.fillStyle = enamelTheme.enamel;
    roundedPath(ctx, x, y, w, h, radius);
    ctx.fill();
    ctx.shadowColor = "transparent";
    const gloss = ctx.createLinearGradient(0, y, 0, y + h);
    gloss.addColorStop(0, "rgba(255,255,255,0.06)");
    gloss.addColorStop(0.55, "rgba(255,255,255,0)");
    ctx.fillStyle = gloss;
    ctx.fill();
    const edge = ctx.createLinearGradient(0, y, 0, y + h);
    edge.addColorStop(0, "rgba(255,255,255,0.3)");
    edge.addColorStop(0.4, "rgba(255,255,255,0)");
    edge.addColorStop(0.8, "rgba(0,0,0,0)");
    edge.addColorStop(1, "rgba(0,0,0,0.35)");
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1;
    roundedPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, radius - 0.5);
    ctx.stroke();
    ctx.fillStyle = enamelTheme.ink;
    ctx.font = enamelSignFont(layout.fontSize, family);
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(layout.text, x + w / 2, layout.baseline);
    ctx.restore();
  }

  // src/canalRecall/game/wordRider.ts
  var SEEN_M = 20;
  var EYE_M = 20;
  var START_M = 25;
  var CROSSING_M = 30;
  var SIDE_MIN = 30;
  var SIDE_MAX = 165;
  var LOST_FACTOR = 1.3;
  var LOST_SLACK_M = 50;
  function between(a, b) {
    const deg = (b - a) * 180 / Math.PI % 360;
    return deg > 180 ? deg - 360 : deg <= -180 ? deg + 360 : deg;
  }
  function onLine(at, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy;
    const t2 = len2 ? Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.y - a.y) * dy) / len2)) : 0;
    return { x: a.x + dx * t2, y: a.y + dy * t2 };
  }
  function rideWords(net, way, at, facing, door, shortestM, perM, signed) {
    const node = (i) => ({ x: net.x[i], y: net.y[i] });
    const metres = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / perM;
    const heading = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
    const edgesOf = (i) => Array.from({ length: net.offsets[i + 1] - net.offsets[i] }, (_, k) => net.offsets[i] + k);
    const nameOf = (edge2) => {
      const link = net.edgeLink[edge2];
      for (let i = net.linkSegOffsets[link]; i < net.linkSegOffsets[link + 1]; i++) {
        const name = net.metadata[net.linkSegIndexes[i]]?.name;
        if (name) return name;
      }
      return "";
    };
    const eye = (from2, edge2) => {
      const name = nameOf(edge2);
      let a = from2, b = net.targets[edge2], len = metres(node(a), node(b));
      while (len < EYE_M) {
        const h = heading(node(a), node(b));
        let next = -1, least = 50;
        for (const e of edgesOf(b)) {
          if (net.targets[e] === a) continue;
          const bend = Math.abs(between(h, heading(node(b), node(net.targets[e])))) + (nameOf(e) === name ? 0 : 20);
          if (bend < least) {
            least = bend;
            next = net.targets[e];
          }
        }
        if (next < 0) break;
        len += metres(node(b), node(next));
        a = b;
        b = next;
      }
      return heading(node(from2), node(b));
    };
    const wanted = { straight: 0, left: -90, right: 90, back: 180 }[way.start];
    let first = null;
    for (let i = 0; i < net.nodeCount; i++) {
      if (Math.abs(net.x[i] - at.x) > 200 * perM || Math.abs(net.y[i] - at.y) > 200 * perM) continue;
      for (const edge2 of edgesOf(i)) {
        const on = onLine(at, node(i), node(net.targets[edge2])), off = metres(at, on);
        if (off > START_M || way.first && nameOf(edge2) !== way.first) continue;
        const wrong = Math.abs((between(facing, eye(i, edge2)) - wanted + 540) % 360 - 180);
        const cost = wrong + off * 2;
        if (wrong < 75 && (!first || cost < first.cost)) first = { cost, from: i, edge: edge2, at: on };
      }
    }
    if (!first) return { reached: false, riddenM: 0 };
    const steps = [...way.steps], limit = shortestM * LOST_FACTOR + LOST_SLACK_M;
    let { from, edge } = first, here = first.at, ridden = metres(at, here), sinceTurn = 0, facingNow = eye(from, edge);
    let through = [];
    while (ridden < limit) {
      const to = net.targets[edge], corner = node(to), pass = onLine(door, here, corner);
      if (metres(pass, door) < SEEN_M) return { reached: true, riddenM: ridden + metres(here, pass) };
      const len = metres(here, corner), name = nameOf(edge);
      ridden += len;
      sinceTurn += len;
      if (len > 2) facingNow += between(facingNow, heading(here, corner)) * Math.PI / 180 * Math.min(1, len / 10);
      const came = from;
      from = to;
      here = corner;
      if (through.length) {
        edge = through[0];
        through = through.slice(1);
        if (!through.length) {
          sinceTurn = 0;
          facingNow = eye(from, edge);
        }
        continue;
      }
      const step = steps[0];
      const turn = step && sinceTurn > 4 ? turnHere(step.turn === "left" ? -1 : 1, step.name, came) : null;
      if (turn) {
        steps.shift();
        edge = turn[0];
        through = turn.slice(1);
        if (!through.length) {
          sinceTurn = 0;
          facingNow = eye(from, edge);
        }
        continue;
      }
      let next = -1, least = Infinity;
      for (const e of edgesOf(from)) {
        if (net.targets[e] === came) continue;
        const other = nameOf(e), cost = Math.abs(between(facingNow, eye(from, e))) + (other === name ? 0 : other ? 25 : 45);
        if (cost < least) {
          least = cost;
          next = e;
        }
      }
      if (next < 0) break;
      edge = next;
    }
    return { reached: false, riddenM: ridden };
    function turnHere(side, name, came) {
      const seen = /* @__PURE__ */ new Set([came, from]);
      const queue = [{ at: from, len: 0, edges: [] }];
      while (queue.length) {
        queue.sort((a, b) => a.len - b.len);
        const spot = queue.shift();
        for (const e of edgesOf(spot.at)) {
          const to = net.targets[e];
          if (to === came) continue;
          if (nameOf(e) === name) {
            const bend = between(facingNow, eye(spot.at, e)) * side;
            if (bend > SIDE_MIN && bend < SIDE_MAX && signed(node(spot.at), name)) return [...spot.edges, e];
          }
          const len = spot.len + metres(node(spot.at), node(to));
          if (len < CROSSING_M && !seen.has(to)) {
            seen.add(to);
            queue.push({ at: to, len, edges: [...spot.edges, e] });
          }
        }
      }
      return null;
    }
  }

  // src/canalRecall/game/doorLines.ts
  var DOOR_LINES_VERSION = 1;
  var DOOR_LINES_FILE = "delivery-door-lines.json";
  function doorLine(file, street, language2, greeting) {
    if (file?.version !== DOOR_LINES_VERSION) return null;
    const lines = language2 === "nl" ? file.nl : file.en;
    const line2 = typeof lines[street] === "string" ? lines[street] : null;
    return line2 ? `\u201C${greeting} ${line2.replace(/“/g, "\u2018").replace(/”/g, "\u2019")}\u201D` : null;
  }
  function readSeconds(line2) {
    return Math.min(13, Math.max(6, 3 + (line2?.length ?? 0) / 14));
  }

  // src/canalRecall/markets/stallKit.ts
  var STALL = {
    length: 4,
    /** The canvas is as long as the frame pitch (frame + placer.ts STALL_GAP_M): neighbouring roofs butt into one tunnel. */
    roofLength: 4.3,
    depth: 2.2,
    post: 0.05,
    counterH: 0.9,
    counterDepth: 1,
    counterT: 0.06,
    roofFrontZ: 2.4,
    roofBackZ: 2.8,
    overhang: 0.5,
    valance: 0.28,
    backSheetBottom: 0.9,
    /** Ten Kate parasol: a rectangular pyramid over the table, its pole at the table's back edge. */
    parasolW: 4.1,
    parasolD: 2.8,
    parasolEdgeZ: 2.35,
    parasolPeakZ: 2.95,
    parasolValance: 0.16
  };
  var S = STALL;
  var L = S.length / 2;
  var SKIRT_X = STALL.roofLength / 2 - 0.01;
  var top = S.counterH;
  var gx0 = -L + 0.2;
  var gx1 = L - 0.2;
  var gy0 = -S.counterDepth + 0.08;

  // src/canalRecall/deliveryScene/door.ts
  var DOOR = { width: 1.04, height: 2.24, fanlight: 0.5, frame: 0.15, proud: 0.12, hall: 2.2, step: 0.13 };
  var DOOR_FRONT_M = DOOR.width + 2 * DOOR.frame + 0.2;
  var DOORSTEP_M = 1;
  var UNEVEN_M = 0.5;
  var OFF_M = 0.9;
  function frontOffset(points) {
    const hits = points.filter((v) => v !== null);
    if (hits.length < points.length * 0.9) return null;
    const most = Math.max(...hits), least = Math.min(...hits);
    return most - least > UNEVEN_M || Math.abs(most) > OFF_M ? null : most;
  }
  var TRIES = 60;
  var DOOR_REACH_M = [3, 15];
  var LIKED_M = 6.5;
  var HEAD_TURN = Math.PI * 0.42;
  function pickDoor({ walls, rider, facing, free, clear, onStreet, front, seen }) {
    const found = [];
    for (const { a, b } of walls) {
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < DOOR_FRONT_M + 0.6) continue;
      const u = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
      const side = (rider.x - a.x) * -u.y + (rider.y - a.y) * u.x > 0 ? 1 : -1;
      const out = { x: -u.y * side, y: u.x * side };
      const margin = DOOR_FRONT_M / 2 + 0.3, steps = Math.max(1, Math.round((len - 2 * margin) / 0.7));
      for (let i = 0; i <= steps; i++) {
        const t2 = len - 2 * margin <= 0 ? len / 2 : margin + (len - 2 * margin) * i / steps;
        const at = { x: a.x + u.x * t2, y: a.y + u.y * t2 };
        const to = { x: at.x - rider.x, y: at.y - rider.y }, d = Math.hypot(to.x, to.y);
        if (d < DOOR_REACH_M[0] || d > DOOR_REACH_M[1]) continue;
        const square = -(to.x * out.x + to.y * out.y) / d;
        const turn = Math.acos(Math.max(-1, Math.min(1, (to.x * facing.x + to.y * facing.y) / d)));
        if (square < 0.42 || turn > HEAD_TURN) continue;
        found.push({ cost: Math.abs(d - LIKED_M) / 5 + (1 - square) * 1.6 + turn * 0.7 + (onStreet && !onStreet(at) ? 0.8 : 0), pick: { at, out } });
      }
    }
    found.sort((p, q) => p.cost - q.cost);
    let tries = 0, second = null;
    for (const { pick: pick3 } of found.slice(0, 80)) {
      const { at, out } = pick3, across = { x: -out.y, y: out.x };
      const stand = (along, off2) => ({ x: at.x + across.x * along + out.x * off2, y: at.y + across.y * along + out.y * off2 });
      if (![[0, DOORSTEP_M], [-DOOR_FRONT_M / 2, 0.45], [DOOR_FRONT_M / 2, 0.45], [0, 0.45]].every(([s, o]) => free(stand(s, o)))) continue;
      if (!clear(rider, stand(0, 0.5))) continue;
      if (front && ++tries > TRIES) break;
      const off = front ? frontOffset(front(at, out)) : 0;
      if (off === null) continue;
      const door = { at: { x: at.x + out.x * off, y: at.y + out.y * off }, out };
      if (!seen || seen({ x: door.at.x + out.x * DOORSTEP_M, y: door.at.y + out.y * DOORSTEP_M })) return door;
      second ??= door;
    }
    return second;
  }
  var MEET_M = 3.4;
  var ASIDE = 0.26;
  function meetPlace(bike, home, out) {
    const to = { x: home.x - bike.x, y: home.y - bike.y }, d = Math.hypot(to.x, to.y);
    if (d <= MEET_M) return home;
    const u = { x: to.x / d, y: to.y / d }, side = out && -u.y * out.x + u.x * out.y < 0 ? -1 : 1, a = out ? ASIDE * side : 0;
    return { x: bike.x + (u.x * Math.cos(a) - u.y * Math.sin(a)) * MEET_M, y: bike.y + (u.x * Math.sin(a) + u.y * Math.cos(a)) * MEET_M };
  }

  // src/canalRecall/game/deliveryRuntime.ts
  var CUSTOMER_VISIBLE_M = 40;
  var CORNER_SIGN_M = 70;
  var MAX_CORNER_SIGNS = 3;
  var ON_ROUTE_M = 15;
  var TOP_SPEED = 15;
  var SIGN_AT_TURN_M = 30;
  var PLAN_TRIES = 40;
  var ASTRAY = 10;
  var waySay = () => ({
    start: (how, name) => name ? t(`delivery.way.start.${how}`, { name }) : how === "back" ? t("delivery.way.turnRound") : "",
    turn: (turn, name) => name ? t(`delivery.dir.${turn}`, { name }) : t(`delivery.dir.${turn}.unnamed`),
    off: (name) => t("delivery.way.off", { name }),
    past: (name) => t("delivery.way.past", { name }),
    here: (how) => t(`delivery.way.here.${how === "back" ? "back" : "ahead"}`),
    corner: t("delivery.way.corner"),
    arrive: t("delivery.dir.arrive"),
    then: t("delivery.dir.then")
  });
  var CUSTOMER_OUT_M = 110;
  var STALL_AHEAD_M = [13, 17, 22, 28];
  var CUSTOMER_AHEAD_M = [6, 7, 5, 8.5, 10, 12, 15];
  var BESIDE2 = 0.8;
  var IN_VIEW = 0.3;
  var DOOR_OPENS_M = 28;
  var ROLLS_S = 0.4;
  var STOPPING_M = HAND_OVER_M - STANDS_AT_M;
  var STANDING_M = 0.02;
  var AREA_RADIUS_M = 170;
  var AREA_OFFSET_M = 90;
  var SAMPLE_M = 8;
  var GameDeliveryRuntime = class {
    /** `?delivery=1` is on and a shift may start. */
    _deliveryOn() {
      return deliveryEnabled(globalThis.location?.search ?? "");
    }
    async _deliveryLoadCorners() {
      if (this._deliveryCorners) return this._deliveryCorners;
      const base = this._activeCity().extractPath || "/data/extracts/amsterdam";
      if (this._deliveryLines === void 0) {
        this._deliveryLines = null;
        void fetch(`${base}/${DOOR_LINES_FILE}`).then((response) => response.ok ? response.json() : null).then((file) => {
          this._deliveryLines = file;
        }).catch(() => void 0);
      }
      this._deliveryLoading ??= fetch(`${base}/${DELIVERY_CORNERS_FILE}`).then((response) => response.ok ? response.json() : null).then((file) => decodeCorners(file)).catch(() => []).then((corners) => ({ corners, weights: streetWeights(corners) }));
      this._deliveryCorners = await this._deliveryLoading;
      return this._deliveryCorners;
    }
    /** Start a shift at a stand: straight into the loading screen, then the street. */
    async _deliveryStart(near = null) {
      this._overlay?.store.setSetupOpen(false);
      this._overlay?.store.setArrival?.(null);
      this._arrivalKey = null;
      this.state = GameState.LOADING;
      this.loadingMessage = t("delivery.loading");
      await this._deliveryLoadCorners();
      const seed = new URLSearchParams(globalThis.location?.search ?? "").get("deliverySeed");
      const rand = seededRandom(seed ? Number(seed) || 1 : Date.now() & 2147483647);
      const stand = pickStand(near, rand);
      const order = this._deliveryDeal(stand, 0, [], rand);
      if (!order) {
        this._runFinishAction("route");
        return;
      }
      this._delivery = {
        stand,
        rand,
        results: [],
        current: order,
        phase: "loading",
        help: [],
        way: "",
        answer: "",
        shortestM: 0,
        startPx: 0,
        plan: null,
        tries: 0,
        passed: /* @__PURE__ */ new Set(),
        waiting: false,
        nearestM: Infinity,
        atDoor: false,
        door: null,
        line: null,
        speed: 0,
        stall: null,
        doorUntil: 0,
        camera: null
      };
      this._skipNextIntro = true;
      this._launchPoiRoute(stand, deliveryPlace(order), { explicitDestination: true });
    }
    _deliveryDeal(at, index2, results2, rand, passed) {
      const set = this._deliveryCorners;
      if (!set) return null;
      const city = this.cityId || "amsterdam";
      return dealOrder({
        ...set,
        at,
        index: index2,
        rand,
        passed,
        knowledge: { mastery: this.recall?.routeMastery?.(city) ?? {}, due: this.recall?.routeReviewDue?.(city) ?? {} },
        used: new Set(results2.flatMap((r) => [r.order.street, r.order.cross]))
      });
    }
    /** Leave the shift (End, or a ride started some other way). */
    _deliveryStop() {
      if (this._delivery?.camera) this.vectorMap.setCamView?.(this._delivery.camera, false);
      this.vectorMap.setDeliveryScene?.(null);
      this.vectorMap.setDeliveryCargo?.(null);
      this.vectorMap.fpsLookToward?.(null);
      this.track.hideStartTag = false;
      if (this.player) this.player.speedLimit = null;
      this._delivery = null;
      this._deliveryHudKey = "";
    }
    /** Every frame while a shift is on. */
    _deliveryTick() {
      const round = this._delivery;
      if (!round) return;
      if (this.state === GameState.MENU) {
        this._deliveryStop();
        this._overlay?.store.setSetupOpen(true);
        return;
      }
      if (this.state === GameState.RACING) {
        if (round.phase === "loading") {
          this.routePath = pathFromRider(this.routePath ?? [], this.player, ON_ROUTE_M * PIXELS_PER_METER);
          this._deliveryFace(this.routePath);
          if (this._deliveryTrouble(this.routePath, this.track.finishPoint ?? this.player, round.current.street)) this._deliveryNext();
          this._deliveryOpen();
          this._deliverySetOff();
        }
        if (round.phase === "door" && round.tries < PLAN_TRIES) this._deliveryPlan();
        if (round.phase === "riding") {
          this._deliveryCustomer();
          if (round.speed && this.player && this.track.finishPoint) {
            this.player.speedLimit = approachSpeed(this.track.getDistanceToFinish(this.player.x, this.player.y) / PIXELS_PER_METER, round.speed / PIXELS_PER_METER, this.player.speed / PIXELS_PER_METER) * PIXELS_PER_METER;
          }
        }
        if (this.input.wasPressed("KeyH")) this._deliveryHelp();
        if (round.phase === "door" && round.door && this.player) {
          this.vectorMap.fpsLookToward?.(Math.atan2(round.door.world.x - this.player.x, this.player.y - round.door.world.y) * 180 / Math.PI);
        }
        if (round.phase === "door" && this.raceTime >= round.doorUntil) this._deliveryNext();
        const needle = this._deliveryNeedle();
        if (this.routeOptions.line || this.routeOptions.arrow !== needle) this.routeOptions = { ...this.routeOptions, line: false, arrow: needle };
      }
    }
    _deliveryNeedle() {
      return this._delivery?.phase === "riding" && this._delivery.help.includes("needle");
    }
    /** Turn the bike to face the way it will go; game.js sets it again after the drawing pose is put back. */
    _deliveryFace(path) {
      const player = this.player, ahead = pointAlong(path, 15 * PIXELS_PER_METER);
      if (player && ahead) player.angle = this._faceTo = Math.atan2(ahead.y - player.y, ahead.x - player.x);
    }
    /** The ride has just opened at the stand: through the rider's eyes, where the signs are read and the bags are seen. */
    _deliveryOpen() {
      const round = this._delivery;
      this.track.hideStartTag = true;
      if (!new URLSearchParams(globalThis.location?.search ?? "").has("cam")) {
        round.camera = this.vectorMap.camViewNow?.() ?? null;
        this.vectorMap.setCamView?.("fps", false);
      }
      const speed = Number(new URLSearchParams(globalThis.location?.search ?? "").get("deliverySpeed")) || TOP_SPEED;
      this.player.speedLimit = round.speed = speed * PIXELS_PER_METER;
      this.vectorMap.setDeliveryCargo?.(SHIFT_DOORS);
      round.stall = this._deliveryInView(this.player, this.player.angle, STALL_AHEAD_M, 3, [{ roadM: 1.6, wallM: 2.4 }, { roadM: 0, wallM: 1.2 }, { roadM: -1.5, wallM: 1 }]);
    }
    /**
     * The first place something can stand in view of a rider at `eye` looking along `heading`: at one of these distances
     * ahead, a little to the right or else the left, never further aside than a portrait phone shows. The first of
     * `rooms` that fits anywhere wins, so a narrow street gets a tighter place and not none.
     */
    _deliveryInView(eye, heading, aheads, fromSideM, rooms, aside = IN_VIEW) {
      for (const room of rooms) for (const aheadM of aheads) for (const hand of [1, -1]) {
        for (let sideM = fromSideM; sideM <= aheadM * aside; sideM += 0.5) {
          const place = this._deliveryStand({
            x: eye.x + (Math.cos(heading) * aheadM - Math.sin(heading) * hand * sideM) * PIXELS_PER_METER,
            y: eye.y + (Math.sin(heading) * aheadM + Math.cos(heading) * hand * sideM) * PIXELS_PER_METER
          }, { ...room, toward: eye });
          if (place) return place;
        }
      }
      return null;
    }
    /** The customer comes out once the rider is near: by then the buildings round the door are loaded. */
    _deliveryCustomer() {
      const round = this._delivery;
      const finish = this.track.finishPoint;
      if (round.door?.stage === "shut" && finish && this.player && this.track.getDistanceToFinish(this.player.x, this.player.y) < DOOR_OPENS_M * PIXELS_PER_METER) this._deliveryAct("open");
      if (round.waiting || !finish || !this.player || this.track.getDistanceToFinish(this.player.x, this.player.y) > CUSTOMER_OUT_M * PIXELS_PER_METER) return;
      round.waiting = true;
      const now = this._deliveryRoute(finish), path = now.length > 1 ? now : this.routePath ?? [];
      const from = pointBefore(path, finish, HAND_OVER_M * PIXELS_PER_METER) ?? this.player;
      const heading = Math.atan2(finish.y - from.y, finish.x - from.x);
      if (this._deliveryFrontDoor(from, heading)) return;
      const lane = { roadM: -3, wallM: 0.2 };
      const stop = { x: from.x + Math.cos(heading) * STOPPING_M * PIXELS_PER_METER, y: from.y + Math.sin(heading) * STOPPING_M * PIXELS_PER_METER };
      const spot = this._deliveryInView(stop, heading, CUSTOMER_AHEAD_M, 1.2, [{ roadM: 0.4, wallM: 0.3 }, { roadM: -0.8, wallM: 0.2 }, lane], BESIDE2) ?? this._deliverySpot(finish, { ...lane, side: heading + Math.PI / 5, toward: stop });
      round.atDoor = !!spot;
      const world = spot && this.osmLoader?.latLngToWorld?.(spot.lat, spot.lng);
      const walk = world && this._deliveryMeet(stop, world, null);
      if (walk) round.door = { stage: "open", world: walk.world };
      this.vectorMap.setDeliveryScene?.({ stall: round.stall, customer: spot && { ...spot, look: round.results.length, meet: walk?.meet } });
    }
    /** A front door for this leg, in the wall that reads best from where the bike will stand. False when none will do. */
    _deliveryFrontDoor(from, heading) {
      const round = this._delivery, map = this.vectorMap, M = PIXELS_PER_METER;
      const facing = { x: Math.cos(heading), y: Math.sin(heading) };
      const rider = { x: from.x / M + facing.x * STOPPING_M, y: from.y / M + facing.y * STOPPING_M };
      const here = this._deliveryLatLng({ x: rider.x * M, y: rider.y * M }), toWorld = this.osmLoader?.latLngToWorld;
      const look = here && map.lookFrom?.([here.lng, here.lat], facing);
      if (!here || !look || !toWorld || !map.wallsNear) return false;
      const point = ([lng, lat]) => {
        const p = toWorld.call(this.osmLoader, lat, lng);
        return { x: p.x / M, y: p.y / M };
      };
      const inside = (p, reachM) => {
        const ll = this._deliveryLatLng({ x: p.x * M, y: p.y * M });
        return !ll || !!map.insideBuilding?.([ll.lng, ll.lat], reachM);
      };
      const pick3 = pickDoor({
        walls: map.wallsNear([here.lng, here.lat], DOOR_REACH_M[1]).map(([a, b]) => ({ a: point(a), b: point(b) })),
        rider,
        facing,
        free: (p) => !inside(p, 0.1) && !map.isWater(p.x * M, p.y * M, this.osmLoader),
        clear: (a, b) => {
          const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y));
          return Array.from({ length: n }, (_, i) => (i + 1) / n).every((t2) => !inside({ x: a.x + (b.x - a.x) * t2, y: a.y + (b.y - a.y) * t2 }, 0));
        },
        onStreet: (p) => {
          const road = this.track.getNearestRoad(p.x * M, p.y * M);
          return !!road && this.track.segments?.[road.segIdx]?.name === round.current.street;
        },
        front: (at, out) => look.front({ x: at.x - rider.x, y: at.y - rider.y }, out),
        seen: (p) => [1, 1.6].every((up) => look.seen({ x: p.x - rider.x, y: p.y - rider.y }, up))
      });
      const wall = pick3 && this._deliveryLatLng({ x: pick3.at.x * M, y: pick3.at.y * M });
      if (!pick3 || !wall) return false;
      round.atDoor = true;
      const stop = { x: rider.x * M, y: rider.y * M };
      const { meet, world } = this._deliveryMeet(stop, { x: (pick3.at.x + pick3.out.x * DOORSTEP_M) * M, y: (pick3.at.y + pick3.out.y * DOORSTEP_M) * M }, pick3.out);
      round.door = { stage: "shut", world };
      map.setDeliveryScene?.({ stall: round.stall, customer: { ...wall, yaw: Math.atan2(-pick3.out.y, pick3.out.x) - Math.PI / 2, look: round.results.length, door: true, meet } });
      return true;
    }
    /** Where they meet a bike standing at `stop`, coming from `home`. World points; `out`: the way their wall faces. */
    _deliveryMeet(stop, home, out) {
      const M = PIXELS_PER_METER, p = meetPlace({ x: stop.x / M, y: stop.y / M }, { x: home.x / M, y: home.y / M }, out), world = { x: p.x * M, y: p.y * M };
      return { meet: this._deliveryLatLng(world), world };
    }
    _deliveryAct(stage) {
      const round = this._delivery;
      if (round.door) round.door.stage = stage;
      const p = this.player, roll = (p?.speed ?? 0) * ROLLS_S;
      const met = this.vectorMap.actDelivery?.(stage, stage === "took" && p ? this._deliveryLatLng({ x: p.x + Math.cos(p.angle) * roll, y: p.y + Math.sin(p.angle) * roll }) : null);
      if (met && round.door) round.door.world = this.osmLoader?.latLngToWorld?.(met.lat, met.lng) ?? round.door.world;
    }
    /** Whether something can stand at `at`: `roadM` clear of every carriageway, `wallM` of every building, and dry. */
    _deliveryStand(at, { roadM, wallM, toward }) {
      const road = this.track.getNearestRoad(at.x, at.y);
      if (!road || (road.dist - road.width) / PIXELS_PER_METER < roadM) return null;
      if (this.vectorMap.isWater(at.x, at.y, this.osmLoader)) return null;
      const ll = this._deliveryLatLng(at);
      if (!ll || this.vectorMap.insideBuilding?.([ll.lng, ll.lat], wallM)) return null;
      return { ...ll, yaw: Math.atan2(at.y - toward.y, toward.x - at.x) - Math.PI / 2 };
    }
    /**
     * The nearest pavement to `near`, starting on the wanted `side` (a bearing) and fanning out, its
     * front turned `toward` the rider. Null when there is none.
     */
    _deliverySpot(near, { roadM, wallM, side, toward }) {
      for (let r = 2; r <= 14; r += 0.5) for (let k = 0; k < 16; k++) {
        const a = side + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8;
        const at = { x: near.x + Math.cos(a) * r * PIXELS_PER_METER, y: near.y + Math.sin(a) * r * PIXELS_PER_METER };
        const place = this._deliveryStand(at, { roadM, wallM, toward });
        if (place) return place;
      }
      return null;
    }
    /** A leg begins: its length, its odometer and the stallholder's directions, from the route as planned. */
    _deliverySetOff() {
      const round = this._delivery;
      const path = this.routePath ?? [];
      round.phase = "riding";
      round.help = [];
      round.answer = "";
      round.shortestM = pathLengthPx(path) / PIXELS_PER_METER;
      round.startPx = this._playerDistancePx();
      round.plan = null;
      round.tries = 0;
      round.passed = /* @__PURE__ */ new Set([round.current.id]);
      round.way = sayWay(this._deliveryWay(path, this.player.angle, round.current.street), waySay());
      this.player.speedLimit = round.speed || null;
      this.vectorMap.fpsLookToward?.(null);
      if (round.door) this._deliveryAct("bye");
      else this.vectorMap.setDeliveryScene?.({ stall: round.stall, customer: null });
      round.waiting = round.atDoor = false;
      round.nearestM = Infinity;
      round.door = null;
    }
    /**
     * One more try at the next door: dealt from where the rider stands, routed, and kept when its way in words is the
     * easiest so far. One try a frame, while the customer talks, so no frame carries them all.
     */
    _deliveryPlan() {
      const round = this._delivery;
      const player = this.player, world = this._loadedWorld, loader = this.osmLoader;
      const here = player && this._deliveryLatLng(player);
      if (!player || !world || !loader || !here || round.results.length >= SHIFT_DOORS) {
        round.tries = PLAN_TRIES;
        return;
      }
      round.tries += 1;
      const order = this._deliveryDeal(here, round.results.length, round.results, round.rand, round.passed);
      if (!order) {
        round.tries = PLAN_TRIES;
        return;
      }
      round.passed.add(order.id);
      const finish = loader.latLngToGamePoint(order.lat, order.lng, world.lat, world.lng, world.segments, 60 * PIXELS_PER_METER);
      const path = finish ? this._deliveryRoute(finish) : [];
      if (!finish || path.length < 2) return;
      if (round.phase === "loading") this._deliveryFace(path);
      const trouble = this._deliveryTrouble(path, finish, order.street);
      if (!round.plan || trouble < round.plan.trouble) round.plan = { order, finish, trouble };
      if (!trouble) round.tries = PLAN_TRIES;
    }
    /** The next bag, from where the rider stands: new endpoints on the loaded network, nothing is reloaded. */
    _deliveryNext() {
      const round = this._delivery;
      const player = this.player;
      if (!round || !player) return;
      while (round.tries < PLAN_TRIES) this._deliveryPlan();
      const plan = round.plan;
      const start = { x: player.x, y: player.y };
      const path = plan ? this._deliveryRoute(plan.finish) : [];
      if (!plan || path.length < 2) {
        if (round.phase !== "loading") this._deliveryFinish();
        return;
      }
      this.track.setEndpoints(start, plan.finish);
      this.track.clearFrameCache();
      this.routePath = path;
      this._liveRoutePath = null;
      this._liveRouteIndex = -1;
      this.routeTo = deliveryPlace(plan.order);
      round.current = plan.order;
      if (round.phase === "loading") this._deliveryFace(path);
      this._deliverySetOff();
    }
    /** The shift's card, on the ordinary finish state. */
    _deliveryFinish() {
      this._delivery.phase = "done";
      this.state = GameState.FINISHED;
      this.sound?.silence();
    }
    /**
     * The rider is inside the finish ring (game.js `_updateRacing`): hand the
     * bag over once, at the door. True always: a shift never ends on the ordinary arrival.
     */
    _deliveryDoor() {
      const round = this._delivery;
      if (round?.phase !== "riding") return !!round;
      const awayM = this.track.getDistanceToFinish(this.player.x, this.player.y) / PIXELS_PER_METER;
      round.nearestM = Math.min(round.nearestM, awayM);
      if (!handOverNow(awayM, this.player.speed / PIXELS_PER_METER, round.nearestM)) return true;
      const riddenM = this._deliveryRiddenM();
      const warmth = warmthOf({ riddenM, shortestM: round.shortestM, help: round.help });
      const result = {
        order: round.current,
        warmth,
        grade: gradeFor(warmth, round.help, round.current.familiarity),
        riddenM,
        shortestM: round.shortestM,
        help: round.help
      };
      round.results.push(result);
      round.phase = "door";
      round.line = doorLine(this._deliveryLines, round.current.street, language(), t(`delivery.hello.${(round.results.length - 1) % 4 + 1}`));
      round.doorUntil = this.raceTime + readSeconds(round.line);
      this.player.speedLimit = STANDING_M * PIXELS_PER_METER;
      this._deliveryAct("took");
      this.vectorMap.setDeliveryCargo?.(SHIFT_DOORS - round.results.length);
      this._deliveryGrade(result);
      return true;
    }
    /**
     * The bag's ticket, as the riding screen's goal card (rideHud.ts): the address on its sign, one sentence, one quiet
     * help button. At the door the same card says what the customer says, and that the sign is yours.
     */
    _deliveryGoal(needleDeg) {
      const round = this._delivery;
      if (!round || round.phase !== "riding" && round.phase !== "door") return null;
      const last = round.phase === "door" ? round.results[round.results.length - 1] : null;
      const number = last ? round.results.length : round.results.length + 1;
      const earned = !!last && last.grade !== "exposure";
      const step = nextHelp(round.help);
      return {
        kind: "delivery",
        label: last ? t(`delivery.tip.${last.warmth}`) : t("delivery.bagOf", { number, total: SHIFT_DOORS }),
        sign: {
          name: round.current.street,
          sub: earned ? `\u2713 ${t("delivery.door.sign")}` : t("delivery.corner", { cross: round.current.cross }),
          reveal: earned || void 0
        },
        needleDeg: this._deliveryNeedle() ? needleDeg : null,
        line: last ? round.line ?? t(`delivery.door.${(number - 1) % 4 + 1}`) : round.answer || round.way,
        // Once the steps are spent H gives the way from here again, so nobody is ever stuck.
        help: last ? { id: "next", label: t(number < SHIFT_DOORS ? "delivery.nextBag" : "delivery.lastBag") } : { id: step ?? "again", label: t(`delivery.help.${step ?? "ask"}`) }
      };
    }
    /** The next help step: the way from here in words, the area lit on the minimap, the needle; then the words again. */
    _deliveryHelp() {
      const round = this._delivery;
      if (round?.phase === "door") {
        round.doorUntil = 0;
        return;
      }
      if (round?.phase !== "riding") return;
      const step = nextHelp(round.help);
      if (step) round.help = [...round.help, step];
      round.answer = step === "area" ? t("delivery.said.area") : step === "needle" ? t("delivery.said.needle") : this._deliveryDirections();
    }
    /** The next turns from where the rider is now, in words. */
    _deliveryDirections() {
      const player = this.player, finish = this.track.finishPoint;
      const path = player && finish ? this._deliveryRoute(finish) : [];
      const street = this._delivery.current.street;
      return player ? sayFromHere(this._deliveryWay(path, player.angle, street), street, waySay()) : "";
    }
    /** The route from the rider's own place to `finish`; empty when there is none. */
    _deliveryRoute(finish) {
      const { x, y } = this.player;
      return pathFromRider(this.track.findRoute({ x, y }, finish), { x, y }, ON_ROUTE_M * PIXELS_PER_METER);
    }
    /** A route in turns and street names, for a rider facing `angle`. */
    _deliveryWay(path, angle, dest) {
      return routeWay(this._deliverySamples(path), SAMPLE_M, angle, dest, (at, name) => this._deliverySigned(at, name));
    }
    /** Whether a sign with this street stands at the corner `at`. */
    _deliverySigned(at, name) {
      const ll = this._deliveryLatLng(at);
      return !!ll && !!this._deliveryCorners?.corners.some((corner) => (corner.a === name || corner.b === name) && metresBetween(corner, ll) < SIGN_AT_TURN_M);
    }
    /** How hard the ticket for this route would be, and whether a rider who follows only its words gets to the door. */
    _deliveryTrouble(path, finish, street) {
      const player = this.player, way = this._deliveryWay(path, player.angle, street);
      const ride = rideWords(
        this.track._routingGraph().storage,
        way,
        player,
        player.angle,
        finish,
        pathLengthPx(path) / PIXELS_PER_METER,
        PIXELS_PER_METER,
        (at, name) => this._deliverySigned(at, name)
      );
      return wayTrouble(way) + (ride.reached ? 0 : ASTRAY);
    }
    /** A route as evenly spaced points with the street each is on. */
    _deliverySamples(path) {
      const stepPx = SAMPLE_M * PIXELS_PER_METER;
      const samples = [];
      let carry = 0;
      for (let i = 0; i < path.length - 1; i++) {
        const a = path[i], b = path[i + 1];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        let s = carry;
        for (; s < len; s += stepPx) {
          const x = a.x + (b.x - a.x) * (s / len), y = a.y + (b.y - a.y) * (s / len);
          const road = this.track.getNearestRoad(x, y, Math.atan2(b.y - a.y, b.x - a.x));
          samples.push({ x, y, name: road && this.track.segments?.[road.segIdx]?.name || "" });
        }
        carry = s - len;
      }
      return samples;
    }
    /** Metres ridden on this order so far. */
    _deliveryRiddenM() {
      return Math.max(0, (this._playerDistancePx() - (this._delivery?.startPx ?? 0)) / PIXELS_PER_METER);
    }
    /** The customer marks the door. Where nobody could be placed the finish does, from 40 m or once the needle is on. */
    _deliveryHidesDoor() {
      const round = this._delivery;
      if (!round || !this.player || !this.track.finishPoint) return false;
      if (round.phase !== "riding" || round.atDoor) return true;
      return !this._deliveryNeedle() && this.track.getDistanceToFinish(this.player.x, this.player.y) / PIXELS_PER_METER > CUSTOMER_VISIBLE_M;
    }
    /** The lit area for the minimap once that help step is used: a circle the door is somewhere in. */
    _deliveryArea() {
      const round = this._delivery;
      if (round?.phase !== "riding" || !round.help.includes("area")) return null;
      const { lat, lng, id } = round.current;
      const bearing = [...id].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 360, 7) * Math.PI / 180;
      return {
        lat: lat + Math.cos(bearing) * AREA_OFFSET_M / 111320,
        lng: lng + Math.sin(bearing) * AREA_OFFSET_M / (111320 * Math.cos(lat * Math.PI / 180)),
        radiusM: AREA_RADIUS_M
      };
    }
    /** On-screen enamel signs on the corners near the rider: the cross street, pinned to the junction. */
    _renderDeliveryCornerSigns() {
      const round = this._delivery;
      const corners = this._deliveryCorners?.corners;
      const loader = this.osmLoader;
      const player = this.player;
      if (!round || round.phase === "loading" || !corners?.length || !loader?.latLngToWorld || !player) return;
      const here = this._deliveryLatLng(player);
      if (!here) return;
      const road = this.track.getNearestRoad(player.x, player.y, player.angle);
      const current2 = road && this.track.segments?.[road.segIdx]?.name || "";
      const near = signPosts(corners, here, CORNER_SIGN_M).slice(0, MAX_CORNER_SIGNS);
      const ctx = this.ctx;
      const height = this.viewport.mode === "compact" ? 18 : 22;
      for (const post of near) {
        const world = loader.latLngToWorld(post.lat, post.lng);
        const at = this.camera.worldToScreen(world.x, world.y);
        if (!at || at.offView || at.x < -40 || at.y < -40 || at.x > CANVAS_W + 40 || at.y > CANVAS_H + 40) continue;
        const names = post.names.filter((name) => name !== current2);
        let top2 = at.y - height * names.length - 14;
        for (const name of names) {
          const layout = enamelSignLayout(
            (text, font) => {
              ctx.font = font;
              return ctx.measureText(text).width;
            },
            { x: 0, top: top2, height, maxWidth: 220, text: name }
          );
          layout.x = Math.round(at.x - layout.width / 2);
          ctx.save();
          ctx.strokeStyle = "rgba(31,28,23,.55)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(at.x, top2 + height);
          ctx.lineTo(at.x, at.y);
          ctx.stroke();
          ctx.restore();
          drawEnamelSign(ctx, layout);
          top2 += height + 2;
        }
      }
    }
    /** The order's street into the review store; the cross street that marked the door is seen. */
    _deliveryGrade(result) {
      const recall = this.recall;
      const at = this.player;
      if (!recall || !at) return;
      const { street: name, cross: crossName, lat, lng } = result.order;
      const street = this._recallFeatureAt(name, at.x, at.y) ?? { name, type: "street", cityId: this.cityId || "amsterdam", center: [lat, lng] };
      if (result.grade === "clean") recall.record?.(street, true, 8e3);
      else if (result.grade === "hard") recall.record?.(street, true, 8e3, { helped: true });
      else recall.expose?.(street);
      const cross = this._recallFeatureAt(crossName, at.x, at.y);
      if (cross) recall.expose?.(cross);
    }
    /** The finish screen in a shift: its card. */
    _renderDeliveryFinish() {
      const store = this._overlay?.store;
      if (!this._delivery || !store?.setArrival) return;
      const compact = this.viewport.mode === "compact";
      const key = `delivery|${this._delivery.results.length}|${compact ? "c" : ""}`;
      if (key !== this._arrivalKey) {
        this._arrivalKey = key;
        store.setArrival(this._deliveryCardModel(compact), compact);
      }
      this._syncArrivalBounds?.();
    }
    _deliveryCardModel(compact) {
      const round = this._delivery;
      const summary = shiftSummary(round.results);
      const strip = signStrip(summary.signs, compact ? 4 : 6);
      const trail = this._shareTrail && this._shareTrail.owner === this.player ? this._shareTrail.points : [];
      return {
        header: t("delivery.shift.header"),
        place: t("delivery.shift.place"),
        fromTo: "",
        story: { kicker: t("delivery.shift.kicker"), text: t("delivery.shift.story", { stand: round.stand.name, streets: round.results.map((r) => r.order.street).join(", ") }), photoUrl: null },
        signs: strip.signs,
        moreSigns: strip.more,
        ink: inkMap(trail),
        numbers: t("delivery.shift.numbers", { doors: summary.doors, km: (summary.riddenM / 1e3).toFixed(1) }),
        actions: [
          { id: "delivery:again", key: compact ? "" : "Enter", caption: t("delivery.again"), primary: true },
          { id: "delivery:end", key: compact ? "" : "E", caption: t("delivery.end"), primary: false }
        ],
        details: { ribbon: null, run: null, visit: null, knowledge: [], best: null, settings: "" },
        stamp: null,
        variant: "delivery"
      };
    }
    /** A button on the shift's card. Returns false for ids that are not the shift's. */
    _deliveryAction(id) {
      const round = this._delivery;
      if (!round || !id.startsWith("delivery:")) return false;
      if (id === "delivery:end") {
        this._deliveryStop();
        this._runFinishAction("route");
      } else if (id === "delivery:again") {
        void this._deliveryStart(round.current);
      }
      return true;
    }
    /** Keys on the shift's card: Enter is the copper button, E ends the shift. */
    _deliveryCardKeys() {
      if (this._delivery?.phase !== "done") return false;
      if (this.input.wasPressed("Enter") || this.input.wasPressed("Space")) this._deliveryAction("delivery:again");
      else if (this.input.wasPressed("KeyE")) this._deliveryAction("delivery:end");
      return true;
    }
    _deliveryLatLng(p) {
      const loader = this.osmLoader;
      if (!loader || !Number.isFinite(loader._lastCenterLat) || !Number.isFinite(loader._lastCenterLng)) return null;
      const ll = worldToLatLng(p, { centerLat: loader._lastCenterLat, centerLng: loader._lastCenterLng, offsetX: loader._lastOffsetX ?? 0, offsetY: loader._lastOffsetY ?? 0 });
      return ll ? { lat: ll[0], lng: ll[1] } : null;
    }
  };
  function deliveryPlace(order) {
    return { id: `delivery-${order.id}`, name: order.street, lat: order.lat, lng: order.lng };
  }
  function pointBefore(path, end, gapPx) {
    for (let i = path.length - 1; i > 0; i--) {
      const near = path[i], far = path[i - 1];
      const a = Math.hypot(near.x - end.x, near.y - end.y), b = Math.hypot(far.x - end.x, far.y - end.y);
      if (a < gapPx && b >= gapPx) {
        const t2 = (gapPx - a) / (b - a);
        return { x: near.x + (far.x - near.x) * t2, y: near.y + (far.y - near.y) * t2 };
      }
    }
    return null;
  }
  function pointAlong(path, px) {
    let left = px;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len >= left && len > 0) return { x: a.x + (b.x - a.x) * left / len, y: a.y + (b.y - a.y) * left / len };
      left -= len;
    }
    return path.length > 1 ? path[path.length - 1] : null;
  }
  function pathLengthPx(path) {
    let total = 0;
    for (let i = 1; i < path.length; i++) total += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
    return total;
  }
  function installDelivery(target) {
    for (const name of Object.getOwnPropertyNames(GameDeliveryRuntime.prototype)) {
      if (name === "constructor") continue;
      Object.defineProperty(target.prototype, name, Object.getOwnPropertyDescriptor(GameDeliveryRuntime.prototype, name));
    }
  }

  // src/canalRecall/game/placeSearch.ts
  function normalizeName(text) {
    return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’'`]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }
  var KIND_ORDER = { area: 0, landmark: 1, street: 2, water: 2, art: 3, business: 4 };
  var MULTI_SITE = /* @__PURE__ */ new Set(["business", "street", "water", "art"]);
  var SAME_SPOT_M = 50;
  function metersApart(a, b) {
    const dLat = (a.lat - b.lat) * 111320;
    const dLng = (a.lng - b.lng) * 111320 * Math.cos(a.lat * Math.PI / 180);
    return Math.hypot(dLat, dLng);
  }
  function buildPlaceIndex(places) {
    const seen = /* @__PURE__ */ new Set();
    const businessesByName = /* @__PURE__ */ new Map();
    const out = [];
    for (const place of places) {
      if (!place.name || !Number.isFinite(place.lat) || !Number.isFinite(place.lng)) continue;
      const norm2 = normalizeName(place.name);
      if (!norm2) continue;
      const key = `${place.kind}:${norm2}`;
      const aliasWords = [...new Set((place.aliases ?? []).flatMap((alias) => normalizeName(alias).split(" ")).filter(Boolean))];
      if (MULTI_SITE.has(place.kind)) {
        if (place.kind !== "street" && place.kind !== "water" && seen.has(`landmark:${norm2}`)) continue;
        const existing = businessesByName.get(key);
        if (existing?.some((other) => metersApart(other, place) < SAME_SPOT_M)) continue;
        const entry = { ...place, norm: norm2, words: norm2.split(" "), aliasWords };
        if (existing) existing.push(entry);
        else businessesByName.set(key, [entry]);
        out.push(entry);
        continue;
      }
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ ...place, norm: norm2, words: norm2.split(" "), aliasWords });
    }
    return { places: out };
  }
  function tokenScore(token, place) {
    if (place.norm === token) return 0;
    if (place.norm.startsWith(token)) return 1;
    if (place.words.some((word) => word.startsWith(token))) return 2;
    if (token.length >= 3 && place.norm.includes(token)) return 3;
    if (place.aliasWords.some((word) => word.startsWith(token))) return 4;
    return Infinity;
  }
  function searchPlaces(index2, query, limit = 8, near) {
    const norm2 = normalizeName(query);
    if (!norm2) return [];
    const tokens = norm2.split(" ");
    const scored = [];
    for (const place of index2.places) {
      let score = 0;
      for (const token of tokens) {
        const s = tokenScore(token, place);
        if (s === Infinity) {
          score = Infinity;
          break;
        }
        score += s;
      }
      if (place.norm === norm2) score = -1;
      if (score !== Infinity) scored.push({ place, score });
    }
    scored.sort((a, b) => a.score - b.score || KIND_ORDER[a.place.kind] - KIND_ORDER[b.place.kind] || (near ? metersApart(near, a.place) - metersApart(near, b.place) : 0) || a.place.name.length - b.place.name.length || a.place.name.localeCompare(b.place.name));
    return scored.slice(0, limit).map(({ place: { norm: _n, words: _w, aliasWords: _a, ...rest } }) => rest);
  }
  function ringCentroid(ring) {
    if (!ring.length) return null;
    let a = 0, cx = 0, cy = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [y0, x0] = ring[j], [y1, x1] = ring[i];
      const f = x0 * y1 - x1 * y0;
      a += f;
      cx += (x0 + x1) * f;
      cy += (y0 + y1) * f;
    }
    if (Math.abs(a) < 1e-12) {
      const lat = ring.reduce((s, p) => s + p[0], 0) / ring.length;
      const lng = ring.reduce((s, p) => s + p[1], 0) / ring.length;
      return { lat, lng };
    }
    return { lat: cy / (3 * a), lng: cx / (3 * a) };
  }
  var AREA_KINDS = /* @__PURE__ */ new Set(["neighbourhood", "neighborhood", "quarter", "suburb", "district", "borough", "island"]);
  var SAME_NAME_CLUSTER_M = 1200;
  function namedLinePlaces(lines, kind) {
    const byName2 = /* @__PURE__ */ new Map();
    for (const line2 of lines) {
      const name = line2.name?.trim();
      if (!name) continue;
      const lines2 = line2.paths ?? (line2.path ? [line2.path] : []);
      for (const path of lines2.length ? lines2 : line2.center ? [[line2.center]] : []) {
        if (!path.length) continue;
        let length = 0;
        const legs = [];
        for (let i = 1; i < path.length; i++) {
          const m = metersApart({ lat: path[i - 1][0], lng: path[i - 1][1] }, { lat: path[i][0], lng: path[i][1] });
          legs.push(m);
          length += m;
        }
        let mid = { lat: path[0][0], lng: path[0][1] };
        for (let i = 0, walked = 0; i < legs.length; i++) {
          if (walked + legs[i] >= length / 2) {
            const t2 = legs[i] ? (length / 2 - walked) / legs[i] : 0;
            mid = { lat: path[i][0] + (path[i + 1][0] - path[i][0]) * t2, lng: path[i][1] + (path[i + 1][1] - path[i][1]) * t2 };
            break;
          }
          walked += legs[i];
        }
        const clusters = byName2.get(name) ?? byName2.set(name, []).get(name);
        const home = clusters.find((c) => metersApart(c.at, mid) < SAME_NAME_CLUSTER_M);
        if (!home) clusters.push({ name, at: mid, best: mid, bestM: length });
        else if (length > home.bestM) {
          home.best = mid;
          home.bestM = length;
        }
      }
    }
    const out = [];
    for (const [name, clusters] of byName2) {
      clusters.forEach((c, i) => out.push({
        id: `${kind}:${normalizeName(name)}:${i}`,
        name,
        lat: c.best.lat,
        lng: c.best.lng,
        kind,
        detail: kind === "water" ? "water" : "street"
      }));
    }
    return out;
  }
  function namesAllowed(game2) {
    if (game2.freeRide) return true;
    return game2.state !== 4 && game2.state !== 6;
  }
  var TEMPLATE_CHAIN_NAMES = {
    ah: "Albert Heijn",
    jumbo: "Jumbo",
    dirk: "Dirk",
    etos: "Etos",
    hema: "HEMA",
    action: "Action",
    febo: "FEBO",
    stach: "Stach",
    sla: "SLA",
    bruna: "Bruna",
    gallgall: "Gall & Gall",
    mcdonalds: "McDonald's",
    kruidvat: "Kruidvat"
  };
  function chainShopPlaces(extract, chainName) {
    const out = [];
    const add = (pand, k, t2, lng, lat, word) => {
      const template = typeof t2 === "number" ? extract.templates[t2] : void 0;
      const w = typeof word === "string" ? word : "";
      const name = w.startsWith("@") ? chainName(w.slice(1)) : !w && template ? TEMPLATE_CHAIN_NAMES[template] : void 0;
      if (!name || typeof lng !== "number" || typeof lat !== "number") return;
      out.push({ id: `shop:${pand}:${k}`, name, lat, lng, kind: "business", detail: "chain shop" });
    };
    for (const [pand, row] of Object.entries(extract.buildings)) add(pand, 0, row[0], row[1], row[2], row[3]);
    for (const [pand, units] of Object.entries(extract.units ?? {})) {
      units.forEach((u, i) => add(
        pand,
        i + 1,
        u[0],
        typeof u[1] === "number" && typeof u[3] === "number" ? (u[1] + u[3]) / 2 : void 0,
        typeof u[2] === "number" && typeof u[4] === "number" ? (u[2] + u[4]) / 2 : void 0,
        u[5]
      ));
    }
    return out;
  }
  function placesFromSources(input2) {
    const out = [];
    for (const b of input2.boundaries ?? []) {
      if (!b.name || !AREA_KINDS.has(String(b.kind)) || !b.geometry?.length) continue;
      const outer = [...b.geometry].sort((p, q) => (q[0]?.length ?? 0) - (p[0]?.length ?? 0))[0]?.[0];
      const c = outer ? ringCentroid(outer) : null;
      if (c) out.push({ id: `area:${b.id}`, name: b.name, lat: c.lat, lng: c.lng, kind: "area", detail: String(b.kind) });
    }
    for (const poi of input2.landmarks ?? []) {
      if (poi.name) out.push({ id: `lm:${poi.id}`, name: poi.name, lat: poi.lat, lng: poi.lng, kind: "landmark", detail: "landmark", ...poi.aliases?.length ? { aliases: [...poi.aliases] } : {} });
    }
    for (const row of input2.businesses ?? []) {
      const [osmId, name, lng, lat, , description, address] = row;
      if (!name) continue;
      out.push({ id: `poi:${osmId}`, name, lat, lng, kind: "business", detail: [description, address].filter(Boolean).join(" \xB7 ") });
    }
    for (const point of input2.art ?? []) {
      if (!point.name || !Number.isFinite(point.lat) || !Number.isFinite(point.lng)) continue;
      const by = [point.a, point.y].filter(Boolean).join(", ");
      out.push({
        id: `art:${point.id ?? `${point.lat},${point.lng}`}`,
        name: point.name,
        lat: point.lat,
        lng: point.lng,
        kind: "art",
        detail: [point.k || "artwork", by].filter(Boolean).join(" \xB7 "),
        aliases: [point.t, point.a].filter((x) => !!x)
      });
    }
    out.push(...input2.shops ?? []);
    out.push(...input2.streets ?? [], ...input2.water ?? []);
    return out;
  }

  // src/canalRecall/game/searchAliases.ts
  function mergeAliasLists(own, ...lists) {
    const seen = /* @__PURE__ */ new Set([normalizeName(own)]);
    const out = [];
    for (const list2 of lists) for (const raw of list2) {
      const name = (raw ?? "").trim();
      const norm2 = normalizeName(name);
      if (!norm2 || name.length > 80 || seen.has(norm2)) continue;
      seen.add(norm2);
      out.push(name);
    }
    return out;
  }
  function withFileAliases(pois, file) {
    const table = file?.aliases;
    if (!table) return [...pois];
    return pois.map((poi) => {
      const extra = table[poi.landmarkId ?? String(poi.id)];
      if (!extra?.length) return poi;
      return { ...poi, aliases: mergeAliasLists(poi.name ?? "", poi.aliases ?? [], extra) };
    });
  }

  // src/canalRecall/retailChains.gen.ts
  var RETAIL_CHAINS_GEN = { "primera": { "name": "Primera", "word": "Primera", "wikidata": "Q2176149", "names": ["Primera"], "template": "tobacco", "fascia": "#1e3c96", "letters": "#ffffff", "pois": 31 }, "new-york-pizza": { "name": "New York Pizza", "word": "New York Pizza", "wikidata": "Q2639128", "names": ["New York Pizza"], "template": "fastFood", "fascia": "#1c2533", "letters": "#ffffff", "pois": 26 }, "starbucks": { "name": "Starbucks", "word": "Starbucks", "wikidata": "Q37158", "names": ["Starbucks"], "template": "cafe", "fascia": "#1e3932", "letters": "#ffffff", "pois": 21 }, "lidl": { "name": "Lidl", "word": "Lidl", "wikidata": "Q151954", "names": ["Lidl"], "template": "supermarket", "fascia": "#0050aa", "letters": "#fff000", "pois": 19 }, "holland-and-barrett": { "name": "Holland & Barrett", "word": "Holland & Barrett", "wikidata": "Q5880870", "names": ["Holland & Barrett"], "template": "chemist", "fascia": "#ffffff", "letters": "#005040", "pois": 19 }, "vomar": { "name": "Vomar", "word": "Vomar", "wikidata": "Q3202837", "names": ["Vomar"], "template": "supermarket", "fascia": "#d9262e", "letters": "#ffffff", "pois": 18 }, "pearle": { "name": "Pearle", "word": "Pearle", "wikidata": "Q2231148", "names": ["Pearle"], "template": "optician", "fascia": "#00957f", "letters": "#ffffff", "pois": 18 }, "coffee-company": { "name": "Coffee Company", "word": "Coffee Company", "wikidata": "Q108927063", "names": ["Coffee Company"], "template": "cafe", "fascia": "#3b2e29", "letters": "#ffffff", "pois": 18 }, "bagels-and-beans": { "name": "Bagels & Beans", "word": "Bagels & Beans", "wikidata": "Q13433690", "names": ["Bagels & Beans"], "template": "cafe", "fascia": "#3a3836", "letters": "#efe6cf", "pois": 18 }, "ijscuypje": { "name": "IJscuypje", "word": "IJscuypje", "wikidata": "Q121742244", "names": ["IJscuypje"], "template": "gelato", "fascia": "#ffffff", "letters": "#002060", "pois": 18 }, "zeeman": { "name": "Zeeman", "word": "Zeeman", "wikidata": "Q184399", "names": ["Zeeman"], "template": "clothes", "fascia": "#f4c818", "letters": "#1246a8", "pois": 17 }, "domino-s": { "name": "Domino's", "word": "Domino's", "wikidata": "Q839466", "names": ["Domino's"], "template": "fastFood", "fascia": "#25282b", "letters": "#ffffff", "pois": 17 }, "benu": { "name": "Benu", "word": "Benu", "wikidata": "Q62562792", "names": ["Benu", "BENU"], "template": "apotheek", "fascia": "#ffffff", "letters": "#103070", "pois": 15 }, "subway": { "name": "Subway", "word": "Subway", "wikidata": "Q244457", "names": ["Subway"], "template": "fastFood", "fascia": "#1d4d2e", "letters": "#ffffff", "pois": 14 }, "rituals": { "name": "Rituals", "word": "Rituals", "wikidata": "Q62874140", "names": ["Rituals"], "template": "cosmetics", "fascia": "#1d1d1b", "letters": "#000000", "pois": 12 }, "het-zwarte-fietsenplan": { "name": "Het Zwarte Fietsenplan", "word": "Het Zwarte Fietsenplan", "names": ["Het Zwarte Fietsenplan", "Het zwarte fietsenplan"], "template": "bike", "fascia": "#ffffff", "letters": "#1d1d1b", "pois": 12 }, "douglas": { "name": "Douglas", "word": "Douglas", "wikidata": "Q2052213", "names": ["Douglas"], "template": "cosmetics", "fascia": "#ffffff", "letters": "#101010", "pois": 11 }, "cigo": { "name": "Cigo", "word": "Cigo", "wikidata": "Q62391977", "names": ["Cigo"], "template": "tobacco", "fascia": "#1d1d1b", "letters": "#e2001a", "pois": 11 }, "odido": { "name": "Odido", "word": "Odido", "wikidata": "Q28406140", "names": ["Odido"], "template": "telecom", "fascia": "#45484c", "letters": "#ffffff", "pois": 11 }, "de-pizzabakkers": { "name": "De Pizzabakkers", "word": "De Pizzabakkers", "wikidata": "Q124218622", "names": ["De Pizzabakkers", "De Pizzabakkers To Go"], "template": "restaurant", "fascia": "#5d5a55", "letters": "#ffffff", "pois": 11 }, "bbrood": { "name": "BBrood", "word": "BBrood", "names": ["BBrood", "BBrood!", "Bbrood"], "template": "bakery", "fascia": "#1d1d1b", "letters": "#cc5a39", "pois": 11 }, "alexanderhoeve": { "name": "Alexanderhoeve", "word": "Alexanderhoeve", "wikidata": "Q136252218", "names": ["Alexanderhoeve"], "template": "cheese", "fascia": "#2f4f38", "letters": "#ffffff", "pois": 11 }, "burger-king": { "name": "Burger King", "word": "Burger King", "wikidata": "Q177054", "names": ["Burger King"], "template": "fastFood", "fascia": "#4a4e54", "letters": "#ffffff", "pois": 10 }, "geldmaat": { "name": "Geldmaat", "word": "Geldmaat", "wikidata": "Q74051230", "names": ["Geldmaat"], "template": "exchange", "fascia": "#ffd200", "letters": "#f0c020", "pois": 10 }, "hans-anders": { "name": "Hans Anders", "word": "Hans Anders", "wikidata": "Q1884976", "names": ["Hans Anders"], "template": "optician", "fascia": "#ffffff", "letters": "#000000", "pois": 10 }, "ekoplaza": { "name": "Ekoplaza", "word": "Ekoplaza", "wikidata": "Q47017915", "names": ["Ekoplaza"], "template": "supermarket", "fascia": "#ffffff", "letters": "#702080", "pois": 10 }, "jamin": { "name": "Jamin", "word": "Jamin", "wikidata": "Q2291848", "names": ["Jamin"], "template": "nuts", "fascia": "#ffffff", "letters": "#f02080", "pois": 10 }, "hunkemoller": { "name": "Hunkem\xF6ller", "word": "Hunkem\xF6ller", "wikidata": "Q2604175", "names": ["Hunkem\xF6ller"], "template": "clothes", "fascia": "#1d1d1b", "letters": "#000000", "goods": "lingerie", "pois": 10 }, "praxis": { "name": "Praxis", "word": "Praxis", "wikidata": "Q2741995", "names": ["Praxis"], "template": "variety", "fascia": "#3a3e42", "letters": "#f4c818", "pois": 9 }, "spar-city": { "name": "SPAR city", "word": "SPAR city", "wikidata": "Q124630664", "names": ["SPAR city"], "template": "supermarket", "fascia": "#ffffff", "letters": "#e00030", "pois": 9 }, "kfc": { "name": "KFC", "word": "KFC", "wikidata": "Q524757", "names": ["KFC"], "template": "fastFood", "fascia": "#2b2b2b", "letters": "#201020", "pois": 9 }, "specsavers": { "name": "Specsavers", "word": "Specsavers", "wikidata": "Q2000610", "names": ["Specsavers"], "template": "optician", "fascia": "#18995d", "letters": "#ffffff", "pois": 9 }, "pizza-beppe": { "name": "Pizza Beppe", "word": "Pizza Beppe", "wikidata": "Q138975625", "names": ["Pizza Beppe"], "template": "restaurant", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 9 }, "nelson-schoenen": { "name": "Nelson Schoenen", "word": "Nelson Schoenen", "wikidata": "Q114905305", "names": ["Nelson Schoenen", "Nelson"], "template": "shoes", "fascia": "#ffffff", "letters": "#000000", "pois": 9 }, "aldi": { "name": "ALDI", "word": "ALDI", "wikidata": "Q41171373", "names": ["ALDI"], "template": "supermarket", "fascia": "#00005f", "letters": "#1d6fb8", "pois": 8 }, "joe-and-the-juice": { "name": "Joe & The Juice", "word": "Joe & The Juice", "wikidata": "Q26221514", "names": ["Joe & The Juice"], "template": "cafe", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 8 }, "vanharen": { "name": "vanHaren", "word": "vanHaren", "wikidata": "Q62390668", "names": ["vanHaren"], "template": "shoes", "fascia": "#ffffff", "letters": "#ffa915", "pois": 8 }, "gwk-travelex": { "name": "GWK Travelex", "word": "GWK Travelex", "wikidata": "Q2337964", "names": ["GWK Travelex", "GWK travelex"], "template": "exchange", "fascia": "#ffffff", "letters": "#103090", "pois": 8 }, "h-and-m": { "name": "H&M", "word": "H&M", "wikidata": "Q188326", "names": ["H&M"], "template": "clothes", "fascia": "#ffffff", "letters": "#c00010", "pois": 8 }, "eye-wish": { "name": "Eye Wish", "word": "Eye Wish", "wikidata": "Q62391641", "names": ["Eye Wish"], "template": "optician", "fascia": "#1d1d1b", "letters": "#f0d000", "pois": 8 }, "grapedistrict": { "name": "Grapedistrict", "word": "Grapedistrict", "wikidata": "Q140023063", "names": ["Grapedistrict"], "template": "liquor", "fascia": "#56636b", "letters": "#f4d428", "frame": "#46525a", "pois": 8 }, "wakuli": { "name": "Wakuli", "word": "Wakuli", "names": ["Wakuli"], "template": "cafe", "fascia": "#f5e938", "letters": "#0062ff", "pois": 8 }, "sissy-boy": { "name": "Sissy-Boy", "word": "Sissy-Boy", "wikidata": "Q17125357", "names": ["Sissy-Boy"], "template": "clothes", "fascia": "#ffffff", "letters": "#201020", "pois": 8 }, "kpn": { "name": "KPN", "word": "KPN", "wikidata": "Q338633", "names": ["KPN"], "template": "telecom", "fascia": "#ffffff", "letters": "#00b140", "pois": 8 }, "service-apotheek": { "name": "Service Apotheek", "word": "Service Apotheek", "wikidata": "Q124129179", "names": ["Service Apotheek"], "template": "apotheek", "fascia": "#fcfeff", "letters": "#002050", "pois": 8 }, "pauw": { "name": "Pauw", "word": "Pauw", "wikidata": "Q140812029", "names": ["Pauw"], "template": "clothes", "fascia": "#ffffff", "letters": "#000000", "pois": 8 }, "de-lekkere-dingen-bakker": { "name": "De Lekkere Dingen Bakker", "word": "De Lekkere Dingen Bakker", "wikidata": "Q136440521", "names": ["De Lekkere Dingen Bakker"], "template": "bakery", "fascia": "#ffffff", "letters": "#b00030", "pois": 8 }, "the-breakfast-club": { "name": "The Breakfast Club", "word": "The Breakfast Club", "wikidata": "Q138774027", "names": ["The Breakfast Club"], "template": "restaurant", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 7 }, "gamma": { "name": "Gamma", "word": "Gamma", "wikidata": "Q2294120", "names": ["Gamma"], "template": "variety", "fascia": "#003878", "letters": "#ffffff", "pois": 7 }, "pets-place": { "name": "Pets Place", "word": "Pets Place", "wikidata": "Q116951772", "names": ["Pets Place"], "template": "variety", "fascia": "#e2001a", "letters": "#ffffff", "pois": 7 }, "loetje": { "name": "Loetje", "word": "Loetje", "wikidata": "Q60729740", "names": ["Loetje"], "template": "restaurant", "fascia": "#1d1d1b", "letters": "#ffffff", "frame": "#80564a", "awning": "#6a605a", "pois": 7 }, "jysk": { "name": "JYSK", "word": "JYSK", "wikidata": "Q138913", "names": ["JYSK"], "template": "variety", "fascia": "#034694", "letters": "#ffffff", "pois": 7 }, "bloem": { "name": "Bloem", "word": "Bloem", "wikidata": "Q130461714", "names": ["Bloem", "BLOEM!"], "template": "florist", "fascia": "#ffffff", "letters": "#000000", "pois": 7 }, "vitaminstore": { "name": "Vitaminstore", "word": "Vitaminstore", "wikidata": "Q123535847", "names": ["Vitaminstore"], "template": "chemist", "fascia": "#ffffff", "letters": "#204050", "pois": 7 }, "salsa-shop": { "name": "Salsa Shop", "word": "Salsa Shop", "names": ["Salsa Shop", "Salsa shop"], "template": "fastFood", "fascia": "#ffffff", "letters": "#e03020", "pois": 7 }, "cafecito": { "name": "Cafecito", "word": "Cafecito", "names": ["Cafecito"], "template": "cafe", "fascia": "#5a645a", "letters": "#ffffff", "pois": 7 }, "the-bulldog": { "name": "The Bulldog", "word": "The Bulldog", "wikidata": "Q2466162", "names": ["The Bulldog"], "template": "coffeeshop", "fascia": "#1d1d1b", "letters": "#f4ab37", "pois": 7 }, "vodafone": { "name": "Vodafone", "word": "Vodafone", "wikidata": "Q122141", "names": ["Vodafone"], "template": "telecom", "fascia": "#ffffff", "letters": "#e01020", "pois": 7 }, "xenos": { "name": "Xenos", "word": "Xenos", "wikidata": "Q16547960", "names": ["Xenos"], "template": "variety", "fascia": "#ffffff", "letters": "#d00060", "pois": 7 }, "simon-levelt": { "name": "Simon L\xE9velt", "word": "Simon L\xE9velt", "wikidata": "Q2220070", "names": ["Simon L\xE9velt"], "template": "cafe", "fascia": "#ffffff", "letters": "#203030", "pois": 7 }, "ici-paris-xl": { "name": "ICI PARIS XL", "word": "ICI PARIS XL", "wikidata": "Q769749", "names": ["ICI PARIS XL"], "template": "cosmetics", "fascia": "#ffffff", "letters": "#e00080", "pois": 7 }, "trekpleister": { "name": "Trekpleister", "word": "Trekpleister", "wikidata": "Q2551576", "names": ["Trekpleister"], "template": "chemist", "fascia": "#ffffff", "letters": "#3070b0", "pois": 7 }, "dunkin": { "name": "Dunkin'", "word": "Dunkin'", "wikidata": "Q847743", "names": ["Dunkin'"], "template": "fastFood", "fascia": "#2b2b2b", "letters": "#ff671f", "pois": 6 }, "c-and-a": { "name": "C&A", "word": "C&A", "wikidata": "Q701338", "names": ["C&A"], "template": "clothes", "fascia": "#ffffff", "letters": "#000000", "pois": 6 }, "beter-bed": { "name": "Beter Bed", "word": "Beter Bed", "wikidata": "Q831076", "names": ["Beter Bed"], "template": "variety", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 6 }, "leen-bakker": { "name": "Leen Bakker", "word": "Leen Bakker", "wikidata": "Q3333662", "names": ["Leen Bakker"], "template": "variety", "fascia": "#d0007e", "letters": "#ffffff", "pois": 6 }, "america-today": { "name": "America Today", "word": "America Today", "wikidata": "Q97011125", "names": ["America Today"], "template": "clothes", "fascia": "#ffffff", "letters": "#000000", "pois": 6 }, "ekoplaza-foodmarqt": { "name": "Ekoplaza Foodmarqt", "word": "Ekoplaza Foodmarqt", "wikidata": "Q140024015", "names": ["Ekoplaza Foodmarqt"], "template": "supermarket", "fascia": "#ffffff", "letters": "#702080", "pois": 6 }, "beter-horen": { "name": "Beter Horen", "word": "Beter Horen", "wikidata": "Q98282942", "names": ["Beter Horen"], "template": "optician", "fascia": "#ffffff", "letters": "#c00030", "pois": 6 }, "ace-and-tate": { "name": "Ace & Tate", "word": "Ace & Tate", "wikidata": "Q110516413", "names": ["Ace & Tate", "Ace & tate"], "template": "optician", "fascia": "#ffffff", "letters": "#000000", "pois": 6 }, "hizi-hair": { "name": "Hizi Hair", "word": "Hizi Hair", "wikidata": "Q122903761", "names": ["Hizi Hair"], "template": "hairdresser", "fascia": "#ffffff", "letters": "#000000", "pois": 6 }, "taco-mundo": { "name": "Taco Mundo", "word": "Taco Mundo", "wikidata": "Q108923671", "names": ["Taco Mundo"], "template": "fastFood", "fascia": "#ffffff", "letters": "#e01020", "pois": 6 }, "kwalitaria": { "name": "Kwalitaria", "word": "Kwalitaria", "wikidata": "Q108923597", "names": ["Kwalitaria"], "template": "fastFood", "fascia": "#ffffff", "letters": "#d01000", "pois": 6 }, "we-are-labels": { "name": "We Are Labels", "word": "We Are Labels", "names": ["We Are Labels"], "template": "boutique", "fascia": "#ffffff", "letters": "#000000", "pois": 6 }, "manfield": { "name": "Manfield", "word": "Manfield", "wikidata": "Q58328872", "names": ["Manfield"], "template": "shoes", "fascia": "#ffffff", "letters": "#000000", "pois": 6 }, "intertoys": { "name": "Intertoys", "word": "Intertoys", "wikidata": "Q1891407", "names": ["Intertoys"], "template": "variety", "fascia": "#4a5553", "letters": "#000000", "pois": 6 }, "henri-willig": { "name": "Henri Willig", "word": "Henri Willig", "names": ["Henri Willig"], "template": "cheese", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 6 }, "da": { "name": "DA", "word": "DA", "wikidata": "Q4899756", "names": ["DA"], "template": "chemist", "fascia": "#ffffff", "letters": "#e00070", "pois": 6 }, "grandoptical": { "name": "GrandOptical", "word": "GrandOptical", "wikidata": "Q3113677", "names": ["GrandOptical"], "template": "optician", "fascia": "#ffffff", "letters": "#100010", "pois": 6 }, "wibra": { "name": "Wibra", "word": "Wibra", "wikidata": "Q943405", "names": ["Wibra"], "template": "clothes", "fascia": "#1d1d1b", "letters": "#f0e000", "pois": 6 }, "spar-express": { "name": "SPAR express", "word": "SPAR express", "wikidata": "Q12321004", "names": ["SPAR express"], "template": "supermarket", "fascia": "#fbf4f4", "letters": "#e00010", "pois": 6 }, "odin": { "name": "Odin", "word": "Odin", "wikidata": "Q114839627", "names": ["Odin"], "template": "supermarket", "fascia": "#ffffff", "letters": "#c00040", "pois": 6 }, "wok-to-walk": { "name": "Wok to Walk", "word": "Wok to Walk", "wikidata": "Q4020634", "names": ["Wok to Walk"], "template": "fastFood", "fascia": "#ffffff", "letters": "#f04010", "pois": 5 }, "dekamarkt": { "name": "DekaMarkt", "word": "DekaMarkt", "wikidata": "Q2489350", "names": ["DekaMarkt"], "template": "supermarket", "fascia": "#ffffff", "letters": "#e01010", "pois": 5 }, "blokker": { "name": "Blokker", "word": "Blokker", "wikidata": "Q33903645", "names": ["Blokker"], "template": "variety", "fascia": "#ffffff", "letters": "#1d1d1b", "pois": 5 }, "plus": { "name": "PLUS", "word": "PLUS", "wikidata": "Q1978981", "names": ["PLUS"], "template": "supermarket", "fascia": "#ffffff", "letters": "#70b010", "pois": 5 }, "keurslager": { "name": "Keurslager", "word": "Keurslager", "wikidata": "Q114637402", "names": ["Keurslager"], "template": "butcher", "fascia": "#0d0759", "letters": "#000050", "pois": 5 }, "leonidas": { "name": "Leonidas", "word": "Leonidas", "wikidata": "Q80335", "names": ["Leonidas"], "template": "nuts", "fascia": "#6a4625", "letters": "#000000", "pois": 5 }, "burgerbar": { "name": "Burgerbar", "word": "Burgerbar", "names": ["Burgerbar"], "template": "steakhouse", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 5 }, "kwantum": { "name": "Kwantum", "word": "Kwantum", "wikidata": "Q2262591", "names": ["Kwantum"], "template": "variety", "fascia": "#e86418", "letters": "#ffffff", "pois": 5 }, "coco": { "name": "COCO", "word": "COCO", "wikidata": "Q65084369", "names": ["COCO", "CoCo", "Coco"], "template": "cafe", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 5 }, "mediamarkt": { "name": "MediaMarkt", "word": "MediaMarkt", "wikidata": "Q2381223", "names": ["MediaMarkt"], "template": "telecom", "fascia": "#ffffff", "letters": "#d02020", "pois": 5 }, "smullers": { "name": "Smullers", "word": "Smullers", "wikidata": "Q92552501", "names": ["Smullers"], "template": "fastFood", "fascia": "#ffffff", "letters": "#a0c0e0", "pois": 5 }, "poke-perfect": { "name": "Pok\xE9 Perfect", "word": "Pok\xE9 Perfect", "names": ["Pok\xE9 Perfect"], "template": "eatery", "fascia": "#ffffff", "letters": "#80c0a0", "pois": 5 }, "normal": { "name": "Normal", "word": "Normal", "wikidata": "Q19562429", "names": ["Normal"], "template": "chemist", "fascia": "#ffffff", "letters": "#101010", "pois": 5 }, "simon-meijssen": { "name": "Simon Meijssen", "word": "Simon Meijssen", "names": ["Simon Meijssen"], "template": "bakery", "fascia": "#1f4b31", "letters": "#d2ab55", "frame": "#b5792c", "awning": "#6b4636", "pois": 5 }, "the-seafood-bar": { "name": "The Seafood Bar", "word": "The Seafood Bar", "names": ["The Seafood Bar"], "template": "eatery", "fascia": "#ffffff", "letters": "#605040", "pois": 5 }, "used-products": { "name": "Used Products", "word": "Used Products", "wikidata": "Q110806922", "names": ["Used Products"], "template": "variety", "fascia": "#ffffff", "letters": "#f06030", "pois": 5 }, "sushito": { "name": "Sushito", "word": "Sushito", "names": ["Sushito"], "template": "japanese", "fascia": "#ffffff", "letters": "#305020", "pois": 5 }, "dille-and-kamille": { "name": "Dille & Kamille", "word": "Dille & Kamille", "wikidata": "Q65154379", "names": ["Dille & Kamille"], "template": "variety", "fascia": "#ffffff", "letters": "#101010", "pois": 5 }, "episode": { "name": "Episode", "word": "Episode", "names": ["Episode"], "template": "clothes", "fascia": "#ffffff", "letters": "#000000", "pois": 5 }, "swarovski": { "name": "Swarovski", "word": "Swarovski", "wikidata": "Q611115", "names": ["Swarovski"], "template": "cosmetics", "fascia": "#ffffff", "letters": "#000000", "pois": 5 }, "le-pain-quotidien": { "name": "Le Pain Quotidien", "word": "Le Pain Quotidien", "wikidata": "Q2046903", "names": ["Le Pain Quotidien"], "template": "cafe", "fascia": "#fdfcf9", "letters": "#000000", "pois": 5 }, "jd-sports": { "name": "JD Sports", "word": "JD Sports", "wikidata": "Q6108019", "names": ["JD Sports"], "template": "clothes", "fascia": "#ffffff", "letters": "#000000", "pois": 5 }, "dolce-and-gelato": { "name": "Dolce & Gelato", "word": "Dolce & Gelato", "names": ["Dolce & Gelato"], "template": "gelato", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 5 }, "toolstation": { "name": "Toolstation", "word": "Toolstation", "wikidata": "Q7824103", "names": ["Toolstation"], "template": "variety", "fascia": "#6ea2ce", "letters": "#2060a0", "pois": 5 }, "kik": { "name": "KiK", "word": "KiK", "wikidata": "Q883965", "names": ["KiK"], "template": "clothes", "fascia": "#f5a3a8", "letters": "#e00010", "pois": 5 }, "keuken-kampioen": { "name": "Keuken Kampioen", "word": "Keuken Kampioen", "wikidata": "Q122903882", "names": ["Keuken Kampioen"], "template": "variety", "fascia": "#ffffff", "letters": "#d02020", "pois": 5 }, "rataplan": { "name": "RataPlan", "word": "RataPlan", "wikidata": "Q100890251", "names": ["RataPlan"], "template": "variety", "fascia": "#ffffff", "letters": "#104020", "pois": 5 }, "amazing-oriental": { "name": "Amazing Oriental", "word": "Amazing Oriental", "wikidata": "Q56683003", "names": ["Amazing Oriental"], "template": "supermarket", "fascia": "#5eb52b", "letters": "#ffffff", "pois": 4 }, "uniqlo": { "name": "Uniqlo", "word": "Uniqlo", "wikidata": "Q26070", "names": ["Uniqlo"], "template": "clothes", "fascia": "#ffffff", "letters": "#e00010", "pois": 4 }, "maoz": { "name": "Maoz", "word": "Maoz", "names": ["Maoz"], "template": "takeaway", "fascia": "#ffffff", "letters": "#308040", "pois": 4 }, "wagamama": { "name": "Wagamama", "word": "Wagamama", "wikidata": "Q503715", "names": ["Wagamama"], "template": "restaurant", "fascia": "#ffffff", "letters": "#000000", "pois": 4 }, "dirck-iii": { "name": "Dirck III", "word": "Dirck III", "wikidata": "Q109188079", "names": ["Dirck III"], "template": "liquor", "fascia": "#ffffff", "letters": "#101010", "pois": 4 }, "zara": { "name": "Zara", "word": "Zara", "wikidata": "Q147662", "names": ["Zara"], "template": "clothes", "fascia": "#ffffff", "letters": "#000000", "pois": 4 }, "the-sting": { "name": "The Sting", "word": "The Sting", "wikidata": "Q2518794", "names": ["The Sting"], "template": "clothes", "fascia": "#ffffff", "letters": "#000000", "pois": 4 }, "timberland": { "name": "Timberland", "word": "Timberland", "wikidata": "Q1539185", "names": ["Timberland"], "template": "clothes", "fascia": "#ffffff", "letters": "#000000", "goods": "outdoor", "pois": 4 }, "mango": { "name": "Mango", "word": "Mango", "wikidata": "Q136503", "names": ["Mango"], "template": "clothes", "fascia": "#ececec", "letters": "#101010", "pois": 4 }, "guess": { "name": "Guess", "word": "Guess", "wikidata": "Q2470307", "names": ["Guess"], "template": "clothes", "fascia": "#ffffff", "letters": "#000000", "pois": 4 }, "goudwisselkantoor": { "name": "Goudwisselkantoor", "word": "Goudwisselkantoor", "wikidata": "Q123943113", "names": ["Goudwisselkantoor"], "template": "exchange", "fascia": "#ffffff", "letters": "#a09060", "pois": 4 }, "kinki": { "name": "Kinki", "word": "Kinki", "names": ["Kinki"], "template": "hairdresser", "fascia": "#ffffff", "letters": "#f00000", "pois": 4 }, "vlaamsch-broodhuys": { "name": "Vlaamsch Broodhuys", "word": "Vlaamsch Broodhuys", "names": ["Vlaamsch Broodhuys"], "template": "bakery", "fascia": "#4b392e", "letters": "#ffffff", "pois": 4 }, "multivlaai": { "name": "MultiVlaai", "word": "MultiVlaai", "wikidata": "Q5439846", "names": ["MultiVlaai"], "template": "bakery", "fascia": "#ffffff", "letters": "#f08000", "pois": 4 }, "vlaamsch-broodhuis": { "name": "Vlaamsch Broodhuis", "word": "Vlaamsch Broodhuis", "names": ["Vlaamsch Broodhuis"], "template": "bakery", "fascia": "#4b392e", "letters": "#ffffff", "pois": 4 }, "hugo-boss": { "name": "Hugo Boss", "word": "Hugo Boss", "wikidata": "Q491627", "names": ["Hugo Boss"], "template": "clothes", "fascia": "#ffffff", "letters": "#000000", "pois": 4 }, "printerette": { "name": "Printerette", "word": "Printerette", "names": ["Printerette"], "template": "copyShop", "fascia": "#ffffff", "letters": "#002050", "pois": 4 }, "foot-locker": { "name": "Foot Locker", "word": "Foot Locker", "wikidata": "Q63335", "names": ["Foot Locker"], "template": "shoes", "fascia": "#ffffff", "letters": "#e02030", "pois": 4 }, "cheese-and-more": { "name": "Cheese & More", "word": "Cheese & More", "names": ["Cheese & More"], "template": "cheese", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 4 }, "tk-maxx": { "name": "TK Maxx", "word": "TK Maxx", "wikidata": "Q23823668", "names": ["TK Maxx"], "template": "variety", "fascia": "#ffffff", "letters": "#e01020", "pois": 4 }, "q-and-q": { "name": "Q&Q", "word": "Q&Q", "names": ["Q&Q"], "template": "souvenir", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 4 }, "wok-to-go": { "name": "Wok To Go", "word": "Wok To Go", "wikidata": "Q125169083", "names": ["Wok To Go"], "template": "fastFood", "fascia": "#ffffff", "letters": "#202020", "pois": 4 }, "zuivelhoeve": { "name": "Zuivelhoeve", "word": "Zuivelhoeve", "wikidata": "Q106581549", "names": ["Zuivelhoeve", "Zuivelhoeve by Kaashuis Tromp"], "template": "cheese", "fascia": "#ffffff", "letters": "#001050", "pois": 4 }, "birkenstock": { "name": "Birkenstock", "word": "Birkenstock", "wikidata": "Q648458", "names": ["Birkenstock"], "template": "shoes", "fascia": "#ffffff", "letters": "#003080", "pois": 4 }, "siebel": { "name": "Siebel", "word": "Siebel", "wikidata": "Q15910342", "names": ["Siebel"], "template": "cosmetics", "fascia": "#ffffff", "letters": "#000000", "pois": 4 }, "amsterdam-cheese-company": { "name": "Amsterdam Cheese Company", "word": "Amsterdam Cheese Company", "names": ["Amsterdam Cheese Company", "Amsterdam cheese company"], "template": "cheese", "fascia": "#1d1d1b", "letters": "#d8cfa0", "pois": 4 }, "kiko-milano": { "name": "KIKO Milano", "word": "KIKO Milano", "wikidata": "Q3812045", "names": ["KIKO Milano", "KIKO MILANO", "Kiko Milano"], "template": "cosmetics", "fascia": "#ffffff", "letters": "#101010", "pois": 4 }, "yoyo": { "name": "YOYO!", "word": "YOYO!", "wikidata": "Q136231871", "names": ["YOYO!"], "template": "cafe", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 4 }, "we": { "name": "WE", "word": "WE", "wikidata": "Q1987861", "names": ["WE"], "template": "clothes", "fascia": "#ffffff", "letters": "#101010", "pois": 4 }, "30ml": { "name": "30ML", "word": "30ML", "wikidata": "Q140987197", "names": ["30ML"], "template": "cafe", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 4 }, "samsonite": { "name": "Samsonite", "word": "Samsonite", "wikidata": "Q1203426", "names": ["Samsonite"], "template": "clothes", "fascia": "#ffffff", "letters": "#303080", "goods": "luggage", "pois": 4 }, "the-color": { "name": "The Color", "word": "The Color", "names": ["The Color"], "template": "hairdresser", "fascia": "#ffffff", "letters": "#100000", "pois": 4 }, "keukenconcurrent": { "name": "KeukenConcurrent", "word": "KeukenConcurrent", "wikidata": "Q130608048", "names": ["KeukenConcurrent"], "template": "variety", "fascia": "#ffffff", "letters": "#000000", "pois": 4 }, "pontmeyer": { "name": "PontMeyer", "word": "PontMeyer", "wikidata": "Q96291283", "names": ["PontMeyer"], "template": "variety", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 4 }, "anne-and-max": { "name": "Anne&Max", "word": "Anne&Max", "wikidata": "Q123420280", "names": ["Anne&Max"], "template": "cafe", "fascia": "#2b2724", "letters": "#1d1d1b", "pois": 4 }, "bouwmaat": { "name": "Bouwmaat", "word": "Bouwmaat", "wikidata": "Q126917506", "names": ["Bouwmaat"], "template": "variety", "fascia": "#ffffff", "letters": "#0050d0", "pois": 4 }, "papa-john-s": { "name": "Papa John's", "word": "Papa John's", "wikidata": "Q2759586", "names": ["Papa John's"], "template": "fastFood", "fascia": "#ffffff", "letters": "#d02020", "pois": 4 }, "lucardi": { "name": "Lucardi", "word": "Lucardi", "wikidata": "Q13774940", "names": ["Lucardi"], "template": "cosmetics", "fascia": "#ffffff", "letters": "#500070", "pois": 4 }, "intertoys-xl": { "name": "Intertoys XL", "word": "Intertoys XL", "wikidata": "Q136805683", "names": ["Intertoys XL"], "template": "variety", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 4 }, "technische-unie": { "name": "Technische Unie", "word": "Technische Unie", "wikidata": "Q27768229", "names": ["Technische Unie"], "template": "variety", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 4 }, "brainwash": { "name": "BrainWash", "word": "BrainWash", "wikidata": "Q114905133", "names": ["BrainWash"], "template": "hairdresser", "fascia": "#ffffff", "letters": "#f05000", "pois": 4 }, "de-stadsfiets": { "name": "De Stadsfiets", "word": "De Stadsfiets", "names": ["De Stadsfiets"], "template": "bike", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 4 }, "massimo-gelato": { "name": "Massimo Gelato", "word": "Massimo Gelato", "names": ["Massimo Gelato"], "template": "gelato", "fascia": "#faf9ef", "letters": "#507040", "pois": 4 }, "cafe-bonjour": { "name": "Caf\xE9 Bonjour", "word": "Caf\xE9 Bonjour", "wikidata": "Q110278299", "names": ["Caf\xE9 Bonjour"], "template": "supermarket", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 4 }, "decathlon": { "name": "Decathlon", "word": "Decathlon", "wikidata": "Q509349", "names": ["Decathlon"], "template": "clothes", "fascia": "#ffffff", "letters": "#202020", "goods": "sports", "pois": 4 }, "hermes": { "name": "Herm\xE8s", "word": "Herm\xE8s", "wikidata": "Q843887", "names": ["Herm\xE8s"], "template": "clothes", "fascia": "#ffffff", "letters": "#000000", "pois": 4 }, "the-doner-company": { "name": "The D\xF6ner Company", "word": "The D\xF6ner Company", "wikidata": "Q108923682", "names": ["The D\xF6ner Company"], "template": "doner", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 4 }, "kinki-kappers": { "name": "Kinki Kappers", "word": "Kinki Kappers", "wikidata": "Q124152910", "names": ["Kinki Kappers"], "template": "hairdresser", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 4 }, "cotton-club": { "name": "Cotton Club", "word": "Cotton Club", "wikidata": "Q124460958", "names": ["Cotton Club"], "template": "clothes", "fascia": "#fcfcfc", "letters": "#706060", "pois": 3 }, "kwekkeboom": { "name": "Kwekkeboom", "word": "Kwekkeboom", "names": ["Kwekkeboom"], "template": "bakery", "fascia": "#ffffff", "letters": "#000000", "pois": 3 }, "screaming-beans": { "name": "Screaming Beans", "word": "Screaming Beans", "names": ["Screaming Beans", "Screaming beans"], "template": "coffeeBar", "fascia": "#ffffff", "letters": "#202020", "pois": 3 }, "gollem": { "name": "Gollem", "word": "Gollem", "names": ["Gollem"], "template": "brownBar", "fascia": "#ffffff", "letters": "#101010", "pois": 3 }, "hulleman": { "name": "Hulleman", "word": "Hulleman", "names": ["Hulleman"], "template": "bakery", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "burgermeester": { "name": "Burgermeester", "word": "Burgermeester", "names": ["Burgermeester"], "template": "steakhouse", "fascia": "#ffffff", "letters": "#b00000", "pois": 3 }, "g-star-raw": { "name": "G-Star Raw", "word": "G-Star Raw", "wikidata": "Q1484081", "names": ["G-Star Raw"], "template": "clothes", "fascia": "#ffffff", "letters": "#000000", "pois": 3 }, "the-body-shop": { "name": "The Body Shop", "word": "The Body Shop", "wikidata": "Q837851", "names": ["The Body Shop"], "template": "cosmetics", "fascia": "#ffffff", "letters": "#005040", "pois": 3 }, "julia-s": { "name": "Julia's", "word": "Julia's", "wikidata": "Q123421877", "names": ["Julia's"], "template": "fastFood", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "bake-my-day": { "name": "Bake my Day", "word": "Bake my Day", "names": ["Bake my Day"], "template": "bakery", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "menspire": { "name": "Menspire", "word": "Menspire", "names": ["Menspire"], "template": "hairdresser", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "levi-s": { "name": "Levi's", "word": "Levi's", "wikidata": "Q127962", "names": ["Levi's"], "template": "clothes", "fascia": "#ffffff", "letters": "#c01030", "pois": 3 }, "nespresso": { "name": "Nespresso", "word": "Nespresso", "wikidata": "Q301301", "names": ["Nespresso"], "template": "cafe", "fascia": "#111111", "letters": "#ffffff", "pois": 3 }, "bever": { "name": "Bever", "word": "Bever", "wikidata": "Q123596881", "names": ["Bever"], "template": "clothes", "fascia": "#ffffff", "letters": "#204040", "goods": "sports", "pois": 3 }, "flying-tiger-copenhagen": { "name": "Flying Tiger Copenhagen", "word": "Flying Tiger Copenhagen", "wikidata": "Q2786319", "names": ["Flying Tiger Copenhagen"], "template": "variety", "fascia": "#ffffff", "letters": "#000000", "pois": 3 }, "bagelboy": { "name": "Bagelboy", "word": "Bagelboy", "names": ["Bagelboy", "BagelBoy"], "template": "takeaway", "fascia": "#ffffff", "letters": "#000000", "pois": 3 }, "kadinsky": { "name": "Kadinsky", "word": "Kadinsky", "names": ["Kadinsky"], "template": "coffeeshop", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "old-amsterdam-cheese-store": { "name": "Old Amsterdam Cheese Store", "word": "Old Amsterdam Cheese Store", "names": ["Old Amsterdam Cheese Store"], "template": "cheese", "fascia": "#1f1c1a", "letters": "#ffffff", "pois": 3 }, "kaldi": { "name": "Kaldi", "word": "Kaldi", "wikidata": "Q136352595", "names": ["Kaldi"], "template": "cafe", "fascia": "#ffffff", "letters": "#705030", "pois": 3 }, "the-lebanese-sajeria": { "name": "The Lebanese Sajeria", "word": "The Lebanese Sajeria", "names": ["The Lebanese Sajeria"], "template": "eatery", "fascia": "#ffffff", "letters": "#000000", "pois": 3 }, "lush": { "name": "Lush", "word": "Lush", "wikidata": "Q1585448", "names": ["Lush"], "template": "cosmetics", "fascia": "#ffffff", "letters": "#00a040", "pois": 3 }, "la-panetteria": { "name": "La Panetteria", "word": "La Panetteria", "names": ["La Panetteria"], "template": "bakery", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "mac-cosmetics": { "name": "MAC Cosmetics", "word": "MAC Cosmetics", "wikidata": "Q2624442", "names": ["MAC Cosmetics"], "template": "cosmetics", "fascia": "#ffffff", "letters": "#100000", "pois": 3 }, "kiehl-s": { "name": "Kiehl's", "word": "Kiehl's", "wikidata": "Q3196447", "names": ["Kiehl's"], "template": "cosmetics", "fascia": "#ffffff", "letters": "#000000", "pois": 3 }, "pandora": { "name": "Pandora", "word": "Pandora", "wikidata": "Q2241604", "names": ["Pandora"], "template": "cosmetics", "fascia": "#ffffff", "letters": "#000000", "pois": 3 }, "kvik": { "name": "Kvik", "word": "Kvik", "wikidata": "Q12323219", "names": ["Kvik"], "template": "variety", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "coco-and-sebas": { "name": "Coco & Sebas", "word": "Coco & Sebas", "wikidata": "Q137915921", "names": ["Coco & Sebas"], "template": "nuts", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "de-bakkerszonen": { "name": "De Bakkerszonen", "word": "De Bakkerszonen", "names": ["De Bakkerszonen"], "template": "bakery", "fascia": "#111111", "letters": "#a06020", "pois": 3 }, "mr-sushi": { "name": "Mr. Sushi", "word": "Mr. Sushi", "names": ["Mr. Sushi"], "template": "japanese", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "johnny-s-burger-company": { "name": "Johnny's Burger Company", "word": "Johnny's Burger Company", "wikidata": "Q108920805", "names": ["Johnny's Burger Company"], "template": "fastFood", "fascia": "#ffffff", "letters": "#e02020", "pois": 3 }, "maxi-zoo": { "name": "Maxi Zoo", "word": "Maxi Zoo", "wikidata": "Q108403242", "names": ["Maxi Zoo"], "template": "variety", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "pieter-bas": { "name": "Pieter Bas", "word": "Pieter Bas", "names": ["Pieter Bas"], "template": "hairdresser", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "eazie": { "name": "Eazie", "word": "Eazie", "wikidata": "Q123412939", "names": ["Eazie"], "template": "fastFood", "fascia": "#ffffff", "letters": "#301020", "pois": 3 }, "norah": { "name": "Norah", "word": "Norah", "wikidata": "Q136475857", "names": ["Norah"], "template": "clothes", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "makker": { "name": "Makker", "word": "Makker", "wikidata": "Q137169736", "names": ["Makker"], "template": "optician", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "shell-select": { "name": "Shell Select", "word": "Shell Select", "wikidata": "Q124359752", "names": ["Shell Select"], "template": "supermarket", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "schoonenberg": { "name": "Schoonenberg", "word": "Schoonenberg", "wikidata": "Q109186345", "names": ["Schoonenberg"], "template": "optician", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "praxis-city": { "name": "Praxis City", "word": "Praxis City", "wikidata": "Q124871026", "names": ["Praxis City"], "template": "variety", "fascia": "#363437", "letters": "#ffd500", "pois": 3 }, "claudia-strater": { "name": "Claudia Str\xE4ter", "word": "Claudia Str\xE4ter", "wikidata": "Q52903369", "names": ["Claudia Str\xE4ter"], "template": "clothes", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "thephonelab": { "name": "ThePhoneLab", "word": "ThePhoneLab", "names": ["ThePhoneLab"], "template": "phone", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "cut-throat": { "name": "Cut Throat", "word": "Cut Throat", "names": ["Cut Throat", "Cut throat"], "template": "hairdresser", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "de-japanner": { "name": "De Japanner", "word": "De Japanner", "names": ["De Japanner"], "template": "eatery", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "pipoos": { "name": "pipoos", "word": "pipoos", "wikidata": "Q106581278", "names": ["pipoos"], "template": "variety", "fascia": "#ffffff", "letters": "#d00000", "pois": 3 }, "karwei": { "name": "Karwei", "word": "Karwei", "wikidata": "Q2097480", "names": ["Karwei"], "template": "variety", "fascia": "#ffffff", "letters": "#201020", "pois": 3 }, "halal-fried-chicken": { "name": "Halal Fried Chicken", "word": "Halal Fried Chicken", "wikidata": "Q108133913", "names": ["Halal Fried Chicken"], "template": "fastFood", "fascia": "#6b2330", "letters": "#ffffff", "pois": 3 }, "victoria-s-secret": { "name": "Victoria's Secret", "word": "Victoria's Secret", "wikidata": "Q332477", "names": ["Victoria's Secret"], "template": "clothes", "fascia": "#ffffff", "letters": "#303030", "pois": 3 }, "burberry": { "name": "Burberry", "word": "Burberry", "wikidata": "Q390107", "names": ["Burberry"], "template": "clothes", "fascia": "#ffffff", "letters": "#000000", "pois": 3 }, "doppio-espresso": { "name": "Doppio Espresso", "word": "Doppio Espresso", "wikidata": "Q108927102", "names": ["Doppio Espresso"], "template": "cafe", "fascia": "#3a2a22", "letters": "#ffffff", "pois": 3 }, "bakkerij-kara-firin": { "name": "Bakkerij Kara Firin", "word": "Bakkerij Kara Firin", "names": ["Bakkerij Kara Firin"], "template": "turkishBakery", "fascia": "#2b1c14", "letters": "#ffffff", "pois": 3 }, "fiets-and-service": { "name": "Fiets & Service", "word": "Fiets & Service", "wikidata": "Q134972535", "names": ["Fiets & Service"], "template": "bike", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "sanistunter": { "name": "Sanistunter", "word": "Sanistunter", "wikidata": "Q131799590", "names": ["Sanistunter"], "template": "variety", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "abn-amro": { "name": "ABN AMRO", "word": "ABN AMRO", "names": ["ABN AMRO"], "template": "office", "fascia": "#ffffff", "letters": "#004040", "pois": 3 }, "asn-bank": { "name": "ASN Bank", "word": "ASN Bank", "names": ["ASN Bank"], "template": "office", "fascia": "#ffffff", "letters": "#505050", "pois": 3 }, "autotaalglas": { "name": "Autotaalglas", "word": "Autotaalglas", "names": ["Autotaalglas"], "template": "garage", "fascia": "#123a6b", "letters": "#ffffff", "pois": 3 }, "basic-fit": { "name": "Basic-Fit", "word": "Basic-Fit", "names": ["Basic-Fit", "Basic Fit"], "template": "fitness", "fascia": "#ffffff", "letters": "#e06000", "pois": 3 }, "bershka": { "name": "Bershka", "word": "Bershka", "names": ["Bershka"], "template": "boutique", "fascia": "#ffffff", "letters": "#000000", "pois": 3 }, "calzedonia": { "name": "Calzedonia", "word": "Calzedonia", "names": ["Calzedonia"], "template": "lingerie", "fascia": "#ffffff", "letters": "#201020", "pois": 3 }, "cannibale-royale": { "name": "Cannibale Royale", "word": "Cannibale Royale", "names": ["Cannibale Royale", "Cannibale Royale du Nord", "Cannibale Royale Lange Niezel"], "template": "eatery", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "carglass": { "name": "Carglass", "word": "Carglass", "names": ["Carglass"], "template": "garage", "fascia": "#ffffff", "letters": "#d02010", "pois": 3 }, "chatime": { "name": "Chatime", "word": "Chatime", "names": ["Chatime"], "template": "coffeeBar", "fascia": "#4a2f7a", "letters": "#ffffff", "pois": 3 }, "coolblue": { "name": "Coolblue", "word": "Coolblue", "names": ["Coolblue"], "template": "appliance", "fascia": "#ffffff", "letters": "#f06000", "pois": 3 }, "cos": { "name": "COS", "word": "COS", "names": ["COS"], "template": "boutique", "fascia": "#ffffff", "letters": "#101010", "pois": 3 }, "d-reizen": { "name": "D-reizen", "word": "D-reizen", "names": ["D-reizen", "D Reizen"], "template": "travelAgency", "fascia": "#ff7a00", "letters": "#ffffff", "pois": 3 }, "diesel": { "name": "Diesel", "word": "Diesel", "names": ["Diesel"], "template": "boutique", "fascia": "#d5001c", "letters": "#ffffff", "pois": 3 }, "ecco": { "name": "ECCO", "word": "ECCO", "names": ["ECCO"], "template": "shoeShop", "fascia": "#ffffff", "letters": "#000000", "pois": 3 }, "gauchos": { "name": "Gauchos", "word": "Gauchos", "names": ["Gauchos"], "template": "steakhouse", "fascia": "#ffffff", "letters": "#909090", "pois": 3 }, "kwik-fit": { "name": "Kwik Fit", "word": "Kwik Fit", "names": ["Kwik Fit", "KwikFit"], "template": "garage", "fascia": "#ffffff", "letters": "#004080", "pois": 3 }, "livera": { "name": "Livera", "word": "Livera", "names": ["Livera"], "template": "lingerie", "fascia": "#ffffff", "letters": "#000000", "pois": 3 }, "ms-mode": { "name": "MS Mode", "word": "MS Mode", "names": ["MS Mode"], "template": "boutique", "fascia": "#ffffff", "letters": "#202010", "pois": 3 }, "plts": { "name": "PLTS", "word": "PLTS", "names": ["PLTS"], "template": "fitness", "fascia": "#ffffff", "letters": "#000000", "pois": 3 }, "pull-and-bear": { "name": "Pull & Bear", "word": "Pull & Bear", "names": ["Pull & Bear"], "template": "boutique", "fascia": "#ffffff", "letters": "#000000", "pois": 3 }, "rabobank": { "name": "Rabobank", "word": "Rabobank", "names": ["Rabobank"], "template": "office", "fascia": "#ffffff", "letters": "#203090", "pois": 3 }, "saint-jean": { "name": "Saint-Jean", "word": "Saint-Jean", "names": ["Saint-Jean", "Saint Jean"], "template": "bakery", "fascia": "#ffffff", "letters": "#000000", "pois": 3 }, "shurgard": { "name": "Shurgard", "word": "Shurgard", "names": ["Shurgard", "Shurgard Self Storage"], "template": "office", "fascia": "#cf0a2c", "letters": "#ffffff", "pois": 3 }, "sportcity": { "name": "SportCity", "word": "SportCity", "names": ["SportCity"], "template": "fitness", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 }, "stradivarius": { "name": "Stradivarius", "word": "Stradivarius", "names": ["Stradivarius"], "template": "boutique", "fascia": "#ffffff", "letters": "#000000", "pois": 3 }, "sundays": { "name": "Sunday's", "word": "Sunday's", "names": ["Sunday's"], "template": "beautySalon", "fascia": "#ffffff", "letters": "#0050a0", "pois": 3 }, "swapfiets": { "name": "Swapfiets", "word": "Swapfiets", "names": ["Swapfiets"], "template": "bike", "fascia": "#ffffff", "letters": "#00a0e0", "pois": 3 }, "takumi": { "name": "Takumi", "word": "Takumi", "names": ["Takumi", "Takumi Ramen"], "template": "japanese", "fascia": "#ffffff", "letters": "#000000", "pois": 3 }, "tommy-hilfiger": { "name": "Tommy Hilfiger", "word": "Tommy Hilfiger", "names": ["Tommy Hilfiger"], "template": "boutique", "fascia": "#ffffff", "letters": "#001040", "pois": 3 }, "tours-and-tickets": { "name": "Tours & Tickets", "word": "Tours & Tickets", "names": ["Tours & Tickets"], "template": "travelAgency", "fascia": "#ffffff", "letters": "#f03030", "pois": 3 }, "tui": { "name": "TUI", "word": "TUI", "names": ["TUI"], "template": "travelAgency", "fascia": "#ffffff", "letters": "#d00010", "pois": 3 }, "urban-outfitters": { "name": "Urban Outfitters", "word": "Urban Outfitters", "names": ["Urban Outfitters"], "template": "boutique", "fascia": "#ffffff", "letters": "#201020", "pois": 3 }, "warmteservice": { "name": "Warmteservice", "word": "Warmteservice", "names": ["Warmteservice"], "template": "hardware", "fascia": "#1d1d1b", "letters": "#ffffff", "pois": 3 } };

  // src/canalRecall/retailChains.ts
  var RETAIL_CHAINS = RETAIL_CHAINS_GEN;
  var byWikidata = /* @__PURE__ */ new Map();
  var byName = /* @__PURE__ */ new Map();
  var normChainName = (v) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9&'. -]+/g, " ").replace(/\s+/g, " ").trim();
  var prefixEntries = [];
  for (const [k, c] of Object.entries(RETAIL_CHAINS)) {
    if (c.wikidata) byWikidata.set(c.wikidata, k);
    for (const n of c.names) {
      const low = n.trim().toLowerCase(), norm2 = normChainName(n);
      byName.set(low, k);
      if (norm2 && !byName.has(norm2)) byName.set(norm2, k);
      if (norm2.length >= 4) prefixEntries.push({ norm: norm2, key: k });
    }
  }
  prefixEntries.sort((a, b) => b.norm.length - a.norm.length);

  // src/canalRecall/game/placeJump.ts
  var STYLE = `
.pj-dialog{margin:12vh auto auto;box-sizing:border-box;width:min(560px,calc(100vw - 24px));padding:0;border:1px solid #8b887f;border-radius:12px;background:#f7f4ec;color:#303b43;font:15px/1.4 system-ui;overflow:hidden}
.pj-dialog::backdrop{background:#0006}
.pj-input{box-sizing:border-box;width:100%;padding:14px 16px;border:0;border-bottom:1px solid #d4cfc3;background:transparent;font:inherit;font-size:17px;color:inherit;outline:none}
.pj-list{list-style:none;margin:0;padding:4px 0;max-height:min(60vh,420px);overflow:auto}
.pj-list:empty{display:none}
.pj-item{display:flex;gap:10px;align-items:baseline;padding:8px 16px;cursor:pointer}
.pj-item[aria-selected=true]{background:#e6e0d2}
.pj-kind{flex:none;width:86px;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#6b6a63}
.pj-name{font-weight:600}
.pj-detail{font-size:13px;color:#6b6a63;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pj-hint{margin:0;padding:8px 16px;font-size:12px;color:#6b6a63;border-top:1px solid #d4cfc3}`;
  var KIND_LABEL = { area: "Area", landmark: "Landmark", street: "Street", water: "Water", art: "Artwork", business: "Place" };
  var game = () => window.canalRecallGame;
  var dialog = null;
  var input;
  var list;
  var hint;
  var results = [];
  var selected = 0;
  var index = null;
  var indexKey = "";
  var boundaries = null;
  var boundariesLoading = null;
  var aliasFile = null;
  var aliasLoading = null;
  var water = null;
  var waterLoading = null;
  var streets = null;
  var shops = null;
  var shopsLoading = null;
  var PPM = 3;
  function streetPlaces(g) {
    const l = g.osmLoader;
    const segments = l?._roadSnapSegments;
    if (!l || !segments?.length || !Number.isFinite(l._lastCenterLat) || !Number.isFinite(l._lastCenterLng)) return [];
    if (streets?.from === segments) return streets.places;
    const lat0 = l._lastCenterLat, lng0 = l._lastCenterLng, ox = l._lastOffsetX ?? 0, oy = l._lastOffsetY ?? 0;
    const kLat = 111320 * PPM, kLng = 111320 * Math.cos(lat0 * Math.PI / 180) * PPM;
    const lines = [];
    for (const segment of segments) {
      if (!segment.name || !segment.points?.length) continue;
      lines.push({ name: segment.name, path: segment.points.map((p) => [lat0 - (p.y - oy) / kLat, lng0 + (p.x - ox) / kLng]) });
    }
    streets = { from: segments, places: namedLinePlaces(lines, "street") };
    return streets.places;
  }
  function loadWater(g) {
    if (water || waterLoading) return waterLoading ?? Promise.resolve();
    const path = g._activeCity?.().extractPath;
    if (!path) return Promise.resolve();
    waterLoading = fetch(new URL(`${path}/water.json`, location.href)).then((r) => r.ok ? r.json() : []).then((rows) => {
      water = Array.isArray(rows) ? namedLinePlaces(rows, "water") : [];
    }).catch(() => {
      water = [];
    }).finally(() => {
      waterLoading = null;
    });
    return waterLoading;
  }
  function loadShops(g) {
    if (shops || shopsLoading) return shopsLoading ?? Promise.resolve();
    const path = g._activeCity?.().extractPath;
    if (!path) return Promise.resolve();
    shopsLoading = fetch(new URL(`${path}/shop-templates.json`, location.href)).then((r) => r.ok ? r.json() : null).then((x) => {
      shops = x?.buildings ? chainShopPlaces(x, (key) => RETAIL_CHAINS[key]?.name) : [];
    }).catch(() => {
      shops = [];
    }).finally(() => {
      shopsLoading = null;
    });
    return shopsLoading;
  }
  function riderLatLng(g) {
    const l = g.osmLoader, p = g.player;
    if (!l || !p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(l._lastCenterLat) || !Number.isFinite(l._lastCenterLng)) return null;
    const lat0 = l._lastCenterLat, lng0 = l._lastCenterLng;
    return { lat: lat0 - (p.y - (l._lastOffsetY ?? 0)) / (111320 * PPM), lng: lng0 + (p.x - (l._lastOffsetX ?? 0)) / (111320 * Math.cos(lat0 * Math.PI / 180) * PPM) };
  }
  function loadAliases(g) {
    if (aliasFile || aliasLoading) return aliasLoading ?? Promise.resolve();
    const path = g._activeCity?.().extractPath;
    if (!path) return Promise.resolve();
    aliasLoading = fetch(new URL(`${path}/search-aliases.json`, location.href)).then((r) => r.ok ? r.json() : {}).then((file) => {
      aliasFile = file && typeof file === "object" ? file : {};
      index = null;
    }).catch(() => {
      aliasFile = {};
    }).finally(() => {
      aliasLoading = null;
    });
    return aliasLoading;
  }
  function loadBoundaries(g) {
    if (boundaries || boundariesLoading) return boundariesLoading ?? Promise.resolve();
    const path = g._activeCity?.().extractPath;
    if (!path) return Promise.resolve();
    boundariesLoading = fetch(new URL(`${path}/boundaries.json`, location.href)).then((r) => r.ok ? r.json() : []).then((rows) => {
      boundaries = Array.isArray(rows) ? rows : [];
    }).catch(() => {
      boundaries = [];
    }).finally(() => {
      boundariesLoading = null;
    });
    return boundariesLoading;
  }
  function currentIndex(g) {
    const landmarks = withFileAliases(g.routePois ?? [], aliasFile);
    const businesses = g._clickPoiInfo?.rows ?? [];
    const art = g._streetArt?.all?.() ?? [];
    const names = namesAllowed(g);
    const streetList = names ? streetPlaces(g) : [];
    const waterList = names ? water ?? [] : [];
    const key = `${landmarks.length}:${businesses.length}:${boundaries?.length ?? -1}:${art.length}:${streetList.length}:${waterList.length}:${shops?.length ?? -1}`;
    if (!index || key !== indexKey) {
      index = buildPlaceIndex(placesFromSources({ landmarks, businesses, boundaries: boundaries ?? [], art, streets: streetList, water: waterList, shops: shops ?? [] }));
      indexKey = key;
    }
    return index;
  }
  function render() {
    list.replaceChildren();
    results.forEach((place, i) => {
      const li = document.createElement("li");
      li.className = "pj-item";
      li.id = `pj-opt-${i}`;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(i === selected));
      const kind = document.createElement("span");
      kind.className = "pj-kind";
      kind.textContent = KIND_LABEL[place.kind];
      const text = document.createElement("span");
      const name = document.createElement("div");
      name.className = "pj-name";
      name.textContent = place.name;
      text.append(name);
      if (place.detail && place.kind !== "landmark") {
        const detail = document.createElement("div");
        detail.className = "pj-detail";
        detail.textContent = place.detail;
        text.append(detail);
      }
      li.append(kind, text);
      li.addEventListener("mousedown", (e) => {
        e.preventDefault();
        choose(i);
      });
      li.addEventListener("mousemove", () => {
        if (selected !== i) {
          selected = i;
          mark();
        }
      });
      list.append(li);
    });
    input.setAttribute("aria-expanded", String(results.length > 0));
    mark();
    hint.textContent = input.value.trim() && !results.length ? "No place by that name." : "\u2191\u2193 to choose, Enter to ride there, Esc to close";
  }
  function mark() {
    list.querySelectorAll(".pj-item").forEach((el, i) => el.setAttribute("aria-selected", String(i === selected)));
    const active = list.children[selected];
    if (active) {
      input.setAttribute("aria-activedescendant", active.id);
      active.scrollIntoView({ block: "nearest" });
    } else input.removeAttribute("aria-activedescendant");
  }
  function update() {
    const g = game();
    if (!g) return;
    results = searchPlaces(currentIndex(g), input.value, 8, riderLatLng(g));
    selected = 0;
    render();
  }
  function choose(i) {
    const place = results[i];
    const g = game();
    if (!place || !g?._jumpToPlace) return;
    close();
    void g._jumpToPlace(place);
  }
  function close() {
    dialog?.close();
  }
  function build() {
    const style = document.createElement("style");
    style.textContent = STYLE;
    document.head.append(style);
    dialog = document.createElement("dialog");
    dialog.className = "pj-dialog";
    dialog.setAttribute("aria-label", "Jump to a place");
    input = document.createElement("input");
    input.className = "pj-input";
    input.type = "text";
    input.placeholder = "Jump to a place, street, shop or neighbourhood\u2026";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-controls", "pj-list");
    input.setAttribute("aria-autocomplete", "list");
    list = document.createElement("ul");
    list.className = "pj-list";
    list.id = "pj-list";
    list.setAttribute("role", "listbox");
    hint = document.createElement("p");
    hint.className = "pj-hint";
    dialog.append(input, list, hint);
    document.body.append(dialog);
    input.addEventListener("input", update);
    for (const type of ["keydown", "keyup", "keypress"]) dialog.addEventListener(type, (e) => e.stopPropagation());
    input.addEventListener("keydown", (e) => {
      if (e.isComposing) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (results.length) {
          selected = (selected + 1) % results.length;
          mark();
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (results.length) {
          selected = (selected - 1 + results.length) % results.length;
          mark();
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        choose(selected);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        close();
      }
    });
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) close();
    });
    dialog.addEventListener("close", () => {
      const g = game();
      if (g) {
        g._placeJumpOpen = false;
        if (g.input) {
          g.input.keys = {};
          g.input.justPressed = {};
        }
      }
    });
  }
  function openPlaceJump() {
    const g = game();
    if (!g?._jumpToPlace) return;
    if (!dialog) build();
    if (dialog.open) return;
    g._placeJumpOpen = true;
    if (g.input) {
      g.input.keys = {};
      g.input.justPressed = {};
    }
    input.value = "";
    input.placeholder = namesAllowed(g) ? "Jump to a place, street, shop or neighbourhood\u2026" : "Jump to a place, shop or neighbourhood\u2026";
    results = [];
    selected = 0;
    render();
    dialog.showModal();
    input.focus();
    void loadBoundaries(g).then(() => {
      if (dialog?.open && input.value) update();
    });
    void loadAliases(g).then(() => {
      if (dialog?.open && input.value) update();
    });
    void loadShops(g).then(() => {
      if (dialog?.open && input.value) update();
    });
    if (namesAllowed(g)) void loadWater(g).then(() => {
      if (dialog?.open && input.value) update();
    });
  }
  function otherDialogOpen() {
    return [...document.querySelectorAll("dialog[open]")].some((d) => d !== dialog);
  }
  var installed = false;
  function installPlaceJump() {
    if (installed || typeof window === "undefined") return;
    installed = true;
    window.addEventListener("keydown", (e) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "k" || e.isComposing) return;
      if (dialog?.open) return;
      if (otherDialogOpen() || !game()?._jumpToPlace) return;
      e.preventDefault();
      e.stopPropagation();
      openPlaceJump();
    }, true);
    window.CanalPlaceJump = { open: openPlaceJump, close };
  }

  // src/canalRecall/game/landmarkQuestion.ts
  var LANDMARK_BESIDE_HALF_CONE = 110 * Math.PI / 180;
  var LANDMARK_QUESTION_HALF_CONE = 55 * Math.PI / 180;
  var LANDMARK_SIGHTINGS_KEY = "canalRecall.landmarkSightings.v1";
  function readSightings(store) {
    try {
      const raw = store?.getItem(LANDMARK_SIGHTINGS_KEY);
      if (!raw) return {};
      const parsed2 = JSON.parse(raw);
      const out = {};
      for (const [id, value] of Object.entries(parsed2 || {})) {
        if (!value || value.how !== "noticed" && value.how !== "named") continue;
        out[id] = { hood: String(value.hood || ""), how: value.how, at: Number(value.at) || 0 };
      }
      return out;
    } catch {
      return {};
    }
  }
  function sightingCredit(sightings, hood) {
    return Object.values(sightings).filter((s) => !hood || s.hood === hood).length;
  }

  // src/canalRecall/labels/labelStyle.ts
  var PILL_FONT = `600 14px ${plateTheme.font}`;

  // src/canalRecall/game/labelDrawLedger.ts
  var APPROACH_KEEP_EXTRA_CONE = 20 * Math.PI / 180;

  // src/canalRecall/orientationPois.ts
  var SPOILER_MIN_LENGTH = 5;
  var SPOILER_MAX_WORDS = 5;
  var DUTCH_NAME_SUFFIXES = [
    "dwarsstraat",
    "burgwal",
    "gracht",
    "straat",
    "kanaal",
    "sloot",
    "steeg",
    "plein",
    "kade",
    "brug",
    "laan",
    "dijk",
    "weg",
    "pad",
    "hof"
  ];
  function normaliseSpoilerName(name) {
    return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }
  function buildSpoilerIndex(names) {
    const index2 = /* @__PURE__ */ new Set();
    const lowerRaw = /* @__PURE__ */ new Set();
    const full = /* @__PURE__ */ new Set();
    for (const raw of names) {
      if (!raw) continue;
      const name = normaliseSpoilerName(raw);
      if (name.length >= SPOILER_MIN_LENGTH) lowerRaw.add(raw.trim().toLowerCase());
      if (name.length < SPOILER_MIN_LENGTH) continue;
      index2.add(name);
      full.add(name);
      for (const suffix of DUTCH_NAME_SUFFIXES) {
        if (!name.endsWith(suffix)) continue;
        const stem = name.slice(0, -suffix.length).trim();
        if (stem.length >= SPOILER_MIN_LENGTH) index2.add(stem);
        break;
      }
    }
    return { names: index2, lowerRaw, full };
  }
  var spoilsMemo = /* @__PURE__ */ new WeakMap();
  function poiNameSpoils(label, index2) {
    if (!label || !index2 || index2.names.size === 0) return false;
    let memo = spoilsMemo.get(index2);
    if (!memo) spoilsMemo.set(index2, memo = /* @__PURE__ */ new Map());
    let spoils = memo.get(label);
    if (spoils === void 0) memo.set(label, spoils = labelSpoils(label, index2));
    return spoils;
  }
  var labelGrams = /* @__PURE__ */ new Map();
  var fullLengths = /* @__PURE__ */ new WeakMap();
  function labelSpoils(label, index2) {
    let held = labelGrams.get(label);
    if (!held) {
      const words2 = normaliseSpoilerName(label).split(" ").filter(Boolean), grams = [];
      for (let size = 1; size <= Math.min(SPOILER_MAX_WORDS, words2.length); size++)
        for (let start = 0; start + size <= words2.length; start++) grams.push(words2.slice(start, start + size).join(" "));
      labelGrams.set(label, held = { words: words2, grams });
    }
    for (const gram of held.grams) if (index2.names.has(gram)) return true;
    if (index2.full && index2.full.size) {
      let lengths2 = fullLengths.get(index2.full);
      if (!lengths2) fullLengths.set(index2.full, lengths2 = [...new Set([...index2.full].map((n) => n.length))].filter((n) => n >= SPOILER_MIN_LENGTH).sort((a, b) => a - b));
      for (const word of held.words) {
        for (const n of lengths2) {
          if (n >= word.length) break;
          if (index2.full.has(word.slice(0, n))) return true;
        }
      }
    }
    return false;
  }
  function maskSpoiledName(label, names, fallback = "your destination") {
    if (!label) return label;
    const chars = [];
    const origin = [];
    for (let i = 0; i < label.length; i++) {
      const base = normaliseSpoilerName(label[i]);
      if (base) {
        chars.push(base);
        origin.push(i);
      } else if (chars.length && chars[chars.length - 1] !== " ") {
        chars.push(" ");
        origin.push(i);
      }
    }
    const text = chars.join("");
    const spans = [];
    for (const raw of new Set(names)) {
      const name = raw ? normaliseSpoilerName(raw) : "";
      if (name.length < SPOILER_MIN_LENGTH) continue;
      for (let at = text.indexOf(name); at !== -1; at = text.indexOf(name, at + 1)) {
        if (at > 0 && text[at - 1] !== " ") continue;
        spans.push([origin[at], origin[at + name.length - 1] + 1]);
      }
    }
    if (!spans.length) return label;
    spans.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    let out = "";
    let cursor = 0;
    for (const [start, end] of spans) {
      if (end <= cursor) continue;
      out += label.slice(cursor, Math.max(cursor, start)) + "\u2026";
      cursor = end;
    }
    out += label.slice(cursor);
    return /[\p{L}\p{N}]/u.test(out) ? out : fallback;
  }
  function mapLabelSpoils(raw, printed, asked) {
    if (!asked || !raw) return false;
    const index2 = buildSpoilerIndex([asked]);
    if (!index2.names.size) return normaliseSpoilerName(raw) === normaliseSpoilerName(asked);
    for (const text of printed && printed !== raw ? [raw, printed] : [raw]) {
      if (poiNameSpoils(text, index2)) return true;
      if (maskSpoiledName(text, [asked], "") !== text) return true;
    }
    return false;
  }

  // src/canalRecall/ownMap/labelPolicy.ts
  function withheldNames(game2) {
    const asked = game2.quizPromptName && game2.quizWithheldNames?.length ? game2.quizWithheldNames : NO_NAMES;
    const approach = game2.landmarkApproachWithheld?.length ? game2.landmarkApproachWithheld : NO_NAMES;
    const last = lastWithheld;
    if (last && last.asked === asked && last.approach === approach && sameNames(last.askedCopy, asked) && sameNames(last.approachCopy, approach)) return last.out;
    const out = Object.freeze(approach.length ? [.../* @__PURE__ */ new Set([...asked, ...approach])] : [...asked]);
    lastWithheld = { asked, approach, askedCopy: [...asked], approachCopy: [...approach], out };
    return out;
  }
  var NO_NAMES = Object.freeze([]);
  var lastWithheld = null;
  function sameNames(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  // src/canalRecall/game/cardSpoilers.ts
  function cardWithheldNames(game2) {
    const names = [
      game2.quizPromptName || "",
      game2.quizCandidateName || "",
      silentPassName(game2._silentPass),
      ...withheldNames(game2)
    ].filter(Boolean);
    return [...new Set(names)];
  }
  function silentPassName(state) {
    const name = state?.name;
    return typeof name === "string" ? name : "";
  }
  function textSpoils(text, names) {
    if (!text) return false;
    return names.some((name) => mapLabelSpoils(text, text, name));
  }

  // src/canalRecall/game/streetStory.ts
  var STORY_AFTER_SECONDS = 1.5;
  var STORY_SECONDS = 12;
  var STORY_READ_SECONDS = 4;
  var STORY_CHARS = 110;
  var THIN_CHARS = 30;
  var DECISION = /\s*\([^()]*\b(?:council|raadsbesluit|decision|besluit)[^()]*\)/gi;
  var ASIDE2 = /\s*\([^()]*\)/g;
  var tidy = (text) => text.replace(/\s+/g, " ").trim();
  function cut(sentence2, max) {
    const room = sentence2.slice(0, max - 1);
    const pause = Math.max(room.lastIndexOf("; "), room.lastIndexOf(", "), room.lastIndexOf(": "));
    const at = pause >= max / 2 ? pause : room.lastIndexOf(" ");
    return `${room.slice(0, at > 0 ? at : room.length).replace(/[\s,;:(–-]+$/, "")}\u2026`;
  }
  function shortOrigin(origin, max = STORY_CHARS) {
    const sentences = ledeSentences(tidy(origin.replace(DECISION, ""))).map(tidy).filter(Boolean);
    if (!sentences.length) return "";
    const [first, second] = sentences;
    if (first.length < THIN_CHARS && second && first.length + 1 + second.length <= max) return `${first} ${second}`;
    if (first.length <= max) return first;
    const plain = tidy(first.replace(ASIDE2, "").replace(/[;,]\s*,/g, ","));
    return plain.length <= max ? plain : cut(plain, max);
  }
  function streetStoryLine(entry) {
    if (!entry) return "";
    if (language() === "nl" && (entry.nameLineNl || entry.nameOriginNl)) return entry.nameLineNl || shortOrigin(entry.nameOriginNl);
    return entry.nameLine || shortOrigin(entry.nameOrigin || "");
  }
  var StreetStoryCue = class {
    name = "";
    since = 0;
    shownFor = 0;
    last = 0;
    held = false;
    /** The street on the sign has a line that has not been read yet. */
    pending = false;
    told = /* @__PURE__ */ new Set();
    /** The line to print this frame, or ''. */
    update(frame) {
      if (frame.now < this.last) {
        this.told.clear();
        this.name = "";
        this.shownFor = 0;
      }
      this.held = false;
      const dt = Math.max(0, frame.now - this.last);
      this.last = frame.now;
      if (frame.name !== this.name) {
        this.leave();
        this.name = frame.name;
        this.since = frame.now;
      }
      this.pending = false;
      if (!this.name || this.told.has(this.name)) return "";
      const line2 = frame.lineOf(this.name);
      this.pending = !!line2;
      if (!line2 || frame.now - this.since < STORY_AFTER_SECONDS) return "";
      this.held = frame.busy;
      if (frame.busy) return "";
      this.shownFor += dt;
      if (this.shownFor < STORY_SECONDS) return line2;
      this.leave();
      this.pending = false;
      return "";
    }
    /** The street has a line, and only `busy` keeps it back. */
    waiting(name) {
      return !!name && name === this.name && this.held;
    }
    leave() {
      if (this.shownFor >= STORY_READ_SECONDS) this.told.add(this.name);
      this.shownFor = 0;
    }
  };

  // src/canalRecall/hudCopy.ts
  function zoomBadgeText(zoom) {
    return t("hud.zoom", { percent: Math.round(zoom * 100) });
  }
  function zoomBadgeShouldFlash(lastShown, zoom, playerZoomed) {
    return playerZoomed && lastShown !== null && lastShown !== zoom;
  }

  // src/canalRecall/game/travelProfile.ts
  var PROFILES = {
    boat: {
      id: "boat",
      labelKey: "setup.travel.boat",
      extractFile: "water",
      quizRouteSubject: "waterway",
      quizRouteQuestionKey: "ride.question.waterway",
      learnedKind: "water",
      motion: "water",
      vehicle: "boat",
      networkNoun: "waterways",
      networkNounSingular: "waterway",
      recallNounKey: "ride.noun.canals",
      exploreNounKey: "ride.noun.canals",
      usesRoadConstraint: false,
      usesWaterTest: true
    },
    car: {
      id: "car",
      labelKey: "setup.travel.bike",
      extractFile: "streets-routing",
      quizRouteSubject: "street",
      quizRouteQuestionKey: "ride.question.street",
      learnedKind: "street",
      motion: "road",
      vehicle: "bike",
      networkNoun: "streets",
      networkNounSingular: "street",
      recallNounKey: "ride.noun.streets",
      exploreNounKey: "ride.noun.streets",
      usesRoadConstraint: true,
      usesWaterTest: false
    },
    transit: {
      id: "transit",
      labelKey: "setup.travel.transit",
      extractFile: "transit-network",
      quizRouteSubject: "line",
      quizRouteQuestionKey: "ride.question.line",
      learnedKind: "transit",
      motion: "corridor",
      vehicle: "transit",
      networkNoun: "tram lines",
      networkNounSingular: "line",
      recallNounKey: "ride.noun.lines",
      exploreNounKey: "ride.noun.linesAndStops",
      usesRoadConstraint: true,
      usesWaterTest: false
    }
  };
  function travelProfile(mode) {
    const template = PROFILES[mode] ?? PROFILES.boat;
    return {
      ...template,
      label: t(template.labelKey),
      quizRouteQuestion: t(template.quizRouteQuestionKey),
      recallNoun: t(template.recallNounKey),
      exploreNoun: t(template.exploreNounKey)
    };
  }

  // src/canalRecall/routing/bgtPlazas.ts
  var ERF_EXCEPTIONS = [
    {
      id: "G0363.c73ba53f3e7a407991ccb79c82622ea5",
      feedback: "637f346b",
      at: [52.38597, 4.8325],
      reason: "ASC / Sportpark SDW forecourt off Heathrowstraat: open paved forecourt and car-park approach (zebra markings, a parked car on the 2025 ortho), no fence; BGT maps it as erf of the club pand. The south-west corner, which lies on the club building roof terrace on the ortho, is cut out",
      exclude: [52.3857, 4.831, 52.38594, 4.83222]
    },
    {
      id: "G0363.9ad22f404d4b4199b03dc4ee80208d45",
      feedback: "4f47f105",
      at: [52.38745, 4.83346],
      reason: "Radarweg office forecourt off Barajasweg: paved access apron with a zebra crossing joining the car park; the INNER courtyard (separate erf polygons, gravel and planting) stays blocked"
    }
  ];
  var ERF_EXCEPTION_IDS = new Set(ERF_EXCEPTIONS.map((e) => e.id));
  var BGT_PAVED_FYSIEK = ["open verharding", "gesloten verharding"];
  var BGT_SQUARE_FYSIEK = [...BGT_PAVED_FYSIEK, "half verhard"];

  // src/canalRecall/routing/roadSurface.ts
  var CELL_LIMIT = 2 ** 25;
  var cellKey = (gx, gy) => Math.abs(gx) < CELL_LIMIT && Math.abs(gy) < CELL_LIMIT ? (gx + CELL_LIMIT) * 2 ** 26 + (gy + CELL_LIMIT) : `${gx},${gy}`;
  function closestPointOnSpan(px, py, a, b) {
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const lengthSquared = abx * abx + aby * aby;
    if (lengthSquared === 0) return { x: a.x, y: a.y, dist: Math.hypot(px - a.x, py - a.y) };
    const t2 = Math.max(0, Math.min(1, ((px - a.x) * abx + (py - a.y) * aby) / lengthSquared));
    const cx = a.x + abx * t2;
    const cy = a.y + aby * t2;
    return { x: cx, y: cy, dist: Math.hypot(px - cx, py - cy) };
  }
  function spanOf(index2, id) {
    const cached3 = index2.spanCache[id];
    if (cached3) return cached3;
    const segIdx = index2.spanSeg[id], code = index2.spanPt[id], width = index2.widths[segIdx];
    let span;
    if (code >= 0) {
      const points = index2.segments[segIdx].points;
      span = { a: points[code], b: points[code + 1], segIdx, ptIdx: code, width };
    } else {
      const connector = index2.connectors.at(-1 - code);
      span = { a: connector.a, b: connector.b, segIdx, ptIdx: -1, width };
    }
    index2.spanCache[id] = span;
    return span;
  }
  function cellIndex(keys, key) {
    let lo = 0, hi = keys.length - 1;
    while (lo <= hi) {
      const mid = lo + hi >>> 1, k = keys[mid];
      if (k < key) lo = mid + 1;
      else if (k > key) hi = mid - 1;
      else return mid;
    }
    return -1;
  }
  function roadsNear(index2, x, y, ring = 1) {
    const gx = Math.floor(x / index2.cellSize);
    const gy = Math.floor(y / index2.cellSize);
    const found = [];
    for (let dx = -ring; dx <= ring; dx++) {
      for (let dy = -ring; dy <= ring; dy++) {
        const key = cellKey(gx + dx, gy + dy);
        if (typeof key === "string") {
          const list2 = index2.stringCells.get(key);
          if (list2) for (let i = 0; i < list2.length; i++) found.push(spanOf(index2, list2[i]));
          continue;
        }
        const c = cellIndex(index2.keys, key);
        if (c < 0) continue;
        for (let i = index2.offsets[c], end = index2.offsets[c + 1]; i < end; i++) found.push(spanOf(index2, index2.ids[i]));
      }
    }
    return found;
  }
  function contactsAt(spans, x, y) {
    const contacts = [];
    for (const span of spans) {
      const hit = closestPointOnSpan(x, y, span.a, span.b);
      const rdx = span.b.x - span.a.x;
      const rdy = span.b.y - span.a.y;
      const length = Math.hypot(rdx, rdy) || 1;
      contacts.push({
        x: hit.x,
        y: hit.y,
        dist: hit.dist,
        angle: Math.atan2(rdy, rdx),
        width: span.width,
        segIdx: span.segIdx,
        ptIdx: span.ptIdx,
        nx: -rdy / length,
        ny: rdx / length,
        length,
        along: Math.hypot(hit.x - span.a.x, hit.y - span.a.y)
      });
    }
    return contacts;
  }
  var GUARD_CROSS_ANGLE = Math.PI / 6;

  // src/canalRecall/game/freeRidePlaque.ts
  var BESIDE_METRES = 16;
  var BESIDE_MAX_TURN = Math.PI / 6;
  var HOLD_METRES = 25;
  function freeRidePlaqueName(input2) {
    if (input2.questionName) return input2.questionName;
    if (input2.rawName) return input2.rawName;
    return input2.besideName() || input2.wayKind?.() || "";
  }
  function unnamedWayKey(segment) {
    if (!segment) return null;
    if (segment.walkBike) return segment.walkKind === "park" ? "freeRide.wayPath" : "freeRide.wayFootbridge";
    if (segment.type === "cycleway") return "freeRide.wayCyclePath";
    if (segment.type === "footway" || segment.type === "path" || segment.type === "pedestrian") return "freeRide.wayPath";
    return null;
  }
  var lineTurn = (a, b) => {
    let d = Math.abs(a - b) % Math.PI;
    if (d > Math.PI / 2) d = Math.PI - d;
    return d;
  };
  function namedWayBeside(index2, x, y, lineAngle, pixelsPerMetre, besideMetres = BESIDE_METRES) {
    const reach = besideMetres * pixelsPerMetre;
    const ring = Math.max(1, Math.ceil(reach / index2.cellSize));
    let best = "", bestD = Infinity;
    for (const contact of contactsAt(roadsNear(index2, x, y, ring), x, y)) {
      const name = index2.segments[contact.segIdx]?.name;
      if (!name || contact.dist > reach || contact.dist >= bestD) continue;
      if (lineTurn(contact.angle, lineAngle) > BESIDE_MAX_TURN) continue;
      best = name;
      bestD = contact.dist;
    }
    return best;
  }
  var PlaqueNameHold = class {
    constructor(holdUnits) {
      this.holdUnits = holdUnits;
    }
    name = "";
    x = 0;
    y = 0;
    update(name, x, y) {
      if (name) {
        this.name = name;
        this.x = x;
        this.y = y;
        return name;
      }
      if (this.name && Math.hypot(x - this.x, y - this.y) <= this.holdUnits) return this.name;
      this.name = "";
      return "";
    }
  };

  // src/canalRecall/bridgeDisplayNames.ts
  function bridgeLetterKey(name) {
    return name.trim().replace(/^(de|het|'t)\s+/i, "").replace(/ł/g, "l").replace(/Ł/g, "L").toLocaleLowerCase().normalize("NFD").replace(/[^\p{L}]/gu, "").replace(/(\p{L})\1+/gu, "$1");
  }
  function isBridgeSpelling(osmName, displayName) {
    return !!displayName && displayName !== osmName && bridgeLetterKey(displayName) === bridgeLetterKey(osmName);
  }
  function buildBridgeDisplayNames(bridges) {
    const names = /* @__PURE__ */ new Map();
    for (const bridge of bridges) {
      const name = bridge.name?.trim();
      const shown = bridge.displayName?.trim();
      if (name && shown && isBridgeSpelling(name, shown)) names.set(name, shown);
    }
    return names;
  }
  var indexes = /* @__PURE__ */ new WeakMap();
  function bridgeDisplayNamesOf(bridges) {
    if (!bridges) return /* @__PURE__ */ new Map();
    let index2 = indexes.get(bridges);
    if (!index2) indexes.set(bridges, index2 = buildBridgeDisplayNames(bridges));
    return index2;
  }
  function displayBridgeName(names, name) {
    return names && names.get(name) || name;
  }

  // src/canalRecall/facts/factQuality.ts
  var CATEGORY_WORDS = "bridge|street|canal|park|square|church|museum|building|monument|neighbourhood|neighborhood|district|area|tower|gate|house|hotel|theatre|theater|station|market|island|quay|harbour|harbor|cemetery|garden|school|university|synagogue|mosque|windmill|lock|sluice|library|hall|palace|mill|club|stadium|arena|prison|hospital|brewery|factory|chapel|gallery|zoo|dock|street|lane|road|avenue|tunnel|fountain|statue";
  var LEDE_RESTATEMENT = new RegExp(
    `^\\s*(the\\s+)?[^.]{2,60}?\\s+(is|was)\\s+(a|an|the)\\s+(\\w+[- ]){0,3}(${CATEGORY_WORDS})\\b[^.]{0,40}\\b(in|of|on|near|at|situated at|located at)\\s+(the\\s+)?[A-Z0-9][^.]{0,40}\\.?\\s*$`,
    "i"
  );
  var FILLER_CLAUSE = new RegExp(
    "\\s*,\\s+(?:(?:marking|showcasing|highlighting|demonstrating|reflecting|contributing|offering|underscoring|emphasi[sz]ing|solidifying|cementing|symboli[sz]ing|illustrating|making it|cementing its)\\b[^,]*|(?:a|an|the)\\s+(?:\\w+\\s+){0,2}(?:striking|significant|notable|remarkable|hidden|unique|key|major|important|impressive|beloved|popular)\\s+(?:\\w+\\s+){0,2}(?:feature|milestone|achievement|aspect|element|landmark|detail|addition|space|example|part|symbol|sight)[^,]*)\\s*\\.?\\s*$",
    "i"
  );
  function words(text) {
    return text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  }
  function similarity(a, b) {
    const left = new Set(words(a));
    const right = new Set(words(b));
    if (!left.size || !right.size) return 0;
    let shared2 = 0;
    for (const word of left) if (right.has(word)) shared2++;
    return shared2 / Math.min(left.size, right.size);
  }

  // src/canalRecall/facts/factTypes.ts
  var FACT_KIND_LABELS = {
    naming: "Name",
    history: "History",
    people: "People",
    design: "Design",
    culture: "Culture",
    surprise: "Curiosity"
  };
  var FACT_KIND_LABELS_NL = {
    naming: "Naam",
    history: "Geschiedenis",
    people: "Mensen",
    design: "Ontwerp",
    culture: "Cultuur",
    surprise: "Weetje"
  };
  function factKindLabel(kind) {
    return language() === "nl" ? FACT_KIND_LABELS_NL[kind] : FACT_KIND_LABELS[kind];
  }
  function factText(fact) {
    return language() === "nl" && fact.textNl ? fact.textNl : fact.text;
  }

  // src/canalRecall/facts/factStore.ts
  function openingSentence(text, maxChars = 160) {
    const trimmed = (text || "").replace(/\s+/g, " ").trim();
    if (!trimmed) return "";
    const abbreviations = /* @__PURE__ */ new Set([
      "st",
      "sint",
      "ste",
      "mr",
      "mrs",
      "ms",
      "dr",
      "prof",
      "ir",
      "ing",
      "drs",
      "jr",
      "sr",
      "nr",
      "no",
      "vs",
      "ca",
      "ong",
      "bijv",
      "nl",
      "oa",
      "dwz",
      "zgn",
      "etc",
      "incl",
      "excl",
      "eeuw",
      "eeuwse"
    ]);
    const isSentenceEnd = (index2) => {
      if (trimmed[index2] !== ".") return true;
      const before = /([\p{L}]+)$/u.exec(trimmed.slice(0, index2));
      if (!before) return true;
      const word = before[1];
      if (word.length === 1) return false;
      if (/^\p{Lu}\p{L}*sz$/u.test(word)) return false;
      return !abbreviations.has(word.toLocaleLowerCase());
    };
    let end = -1;
    for (const match of trimmed.matchAll(/[.!?](?=\s|$)/g)) {
      if (isSentenceEnd(match.index)) {
        end = match.index + 1;
        break;
      }
    }
    const sentence2 = (end > 0 ? trimmed.slice(0, end) : trimmed).trim();
    if (sentence2.length <= maxChars) return sentence2;
    const window2 = sentence2.slice(0, maxChars);
    let boundary = -1;
    for (const match of window2.matchAll(/[.!?](?=\s|$)/g)) {
      if (isSentenceEnd(match.index)) boundary = match.index + 1;
    }
    if (boundary > maxChars * 0.5) return window2.slice(0, boundary).trim();
    const cut2 = Math.max(window2.lastIndexOf(", "), window2.lastIndexOf(" "));
    return `${(cut2 > maxChars * 0.5 ? window2.slice(0, cut2) : window2).trim()}\u2026`;
  }
  function composeFactWithOpening(factText2, opening) {
    const lead = openingSentence(opening);
    if (!lead) return { detail: factText2 };
    if (similarity(lead, factText2) >= 0.55) return { detail: factText2 };
    const leadStem = lead.replace(/[.!?…]+$/, "").toLowerCase();
    if (leadStem.length >= 24 && factText2.toLowerCase().includes(leadStem.slice(0, Math.min(48, leadStem.length)))) {
      return { detail: factText2 };
    }
    return { detail: `${lead} ${factText2}`, opening: lead };
  }
  var ROTATION_STORAGE_KEY = "canalRecall.factRotation.v1";
  function saveRotationState(storage3, state) {
    try {
      storage3?.setItem(ROTATION_STORAGE_KEY, JSON.stringify(pruneHistory(state)));
    } catch {
    }
  }
  function factCardText(featureId, index2, state, fallbackOpening) {
    const entry = index2.get(featureId);
    if (!entry?.facts?.length) return null;
    const choice = chooseFact(featureId, entry.facts, state);
    if (!choice) return null;
    const dutch = language() === "nl";
    const dutchFact = dutch && !!choice.fact.textNl;
    const factBody = dutchFact ? choice.fact.textNl : choice.fact.text;
    const composed = composeFactWithOpening(
      factBody,
      dutchFact ? entry.openingNl : entry.opening ?? fallbackOpening
    );
    const others = expandedFacts(entry.facts, choice.fact.text);
    const all = composed.opening ? [composed.opening, factBody, ...others.map((fact) => factText(fact))] : [factBody, ...others.map((fact) => factText(fact))];
    return {
      choice,
      text: {
        detail: composed.detail,
        longDetail: all.join(" "),
        factTexts: all,
        factKind: factKindLabel(choice.fact.kind)
      }
    };
  }
  function keepDutchLede(fact, ledeLang) {
    return language() === "nl" && ledeLang === "nl" && !fact.textNl;
  }
  function commitShownFact(storage3, state, choice) {
    const next = recordShown(state, choice);
    saveRotationState(storage3, next);
    return next;
  }

  // src/canalRecall/game/finishBlurb.ts
  function finishBlurb(landmark, facts, rotation, fallback) {
    const lede = landmark.longDetail || landmark.detail || "";
    const chosen = facts && facts.size ? factCardText(landmark.id, facts, rotation, landmark.detail || landmark.longDetail) : null;
    if (chosen && lede && keepDutchLede(chosen.choice.fact, landmark.extractLang)) return { text: lede, choice: null };
    if (chosen?.text.detail) return { text: chosen.text.detail, choice: chosen.choice };
    return { text: lede || fallback, choice: null };
  }
  function buurtFinishBlurb(routeTo, neighborhoods) {
    if (!routeTo?.buurtPlace || !routeTo.name || !neighborhoods) return null;
    const hood = neighborhoods.find((candidate) => candidate.name === routeTo.name);
    return { name: routeTo.name, text: hood?.wikipediaExtract?.trim() || "" };
  }

  // src/canalRecall/game/finishTitle.ts
  var FINISH_TITLE_SIZES = [26, 24, 22, 20];
  var fontAt = (size) => `800 ${size}px system-ui, sans-serif`;
  function wrapWords(measure, text, width, maxLines) {
    const words2 = text.trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let line2 = "";
    let index2 = 0;
    for (; index2 < words2.length; index2++) {
      const next = line2 ? `${line2} ${words2[index2]}` : words2[index2];
      if (!line2 || measure(next) <= width) {
        line2 = next;
        continue;
      }
      lines.push(line2);
      line2 = words2[index2];
      if (lines.length === maxLines) break;
    }
    if (lines.length < maxLines) {
      lines.push(line2);
      return lines.map((l) => clip(measure, l, width));
    }
    const last = lines.length - 1;
    lines[last] = clip(measure, `${lines[last]}\u2026`, width, true);
    return lines;
  }
  function clip(measure, text, width, forceEllipsis = false) {
    if (measure(text) <= width && (!forceEllipsis || text.endsWith("\u2026"))) return text;
    let base = text.replace(/…$/, "");
    while (base.length > 1 && measure(`${base}\u2026`) > width) base = base.slice(0, -1);
    return `${base.trimEnd()}\u2026`;
  }
  function fitFinishTitle(ctx, name, width) {
    const saved = ctx.font;
    const measure = (text) => ctx.measureText(text).width;
    try {
      for (const size2 of FINISH_TITLE_SIZES) {
        ctx.font = fontAt(size2);
        if (measure(name) <= width) return { size: size2, lineHeight: Math.round(size2 * 1.15), lines: [name] };
      }
      const size = FINISH_TITLE_SIZES[FINISH_TITLE_SIZES.length - 1];
      ctx.font = fontAt(size);
      return { size, lineHeight: Math.round(size * 1.15), lines: wrapWords(measure, name, width, 2) };
    } finally {
      ctx.font = saved;
    }
  }

  // src/canalRecall/routing/packedPoints.ts
  var NUMBER = Symbol("number in the packed network");

  // src/canalRecall/routing/roadGraph.ts
  var CELL_LIMIT2 = 2 ** 25;

  // src/canalRecall/ferry/network.ts
  function connectedTerminals(origin, links) {
    const found = /* @__PURE__ */ new Map();
    for (const link of links) {
      if (link.from.id === origin) found.set(link.to.id, link.to);
      if (link.to.id === origin) found.set(link.from.id, link.from);
    }
    return [...found.values()];
  }

  // src/canalRecall/ferry/horizonBeacons.ts
  var PIXELS_PER_METER3 = 3;
  var WATER_BEACON_MAX_PX = 2200 * PIXELS_PER_METER3;
  var WATER_BEACON_CLOSE_PX = 150 * PIXELS_PER_METER3;
  var BIKE_DOCK_MAX_PX = 260 * PIXELS_PER_METER3;
  var BIKE_DOCK_CLOSE_PX = 50 * PIXELS_PER_METER3;
  var MAX_HORIZON_BEACONS = 5;
  function normalizeAngle2(a) {
    return Math.atan2(Math.sin(a), Math.cos(a));
  }
  function clusterAnchor(cluster) {
    let sx = 0, sy = 0;
    for (const t2 of cluster) {
      sx += t2.x;
      sy += t2.y;
    }
    const first = cluster[0];
    return {
      x: sx / cluster.length,
      y: sy / cluster.length,
      name: first.name,
      id: first.id,
      kind: first.kind === "boat" ? "boat" : "ferry"
    };
  }
  function waterDockBeacons(player, piers, links, project, viewport, maxDistancePx = WATER_BEACON_MAX_PX) {
    const origin = player.ferryOrigin;
    if (!origin || !piers.length) return { beacons: [], edgeHint: null };
    const unarmed = new Set(player.ferryUnarmed || []);
    const connected = player.ferryVessel === "boat" ? /* @__PURE__ */ new Set() : new Set(connectedTerminals(origin.id, links).map((t2) => t2.id));
    const topMargin = viewport.topMargin ?? 92;
    const sideMargin = viewport.sideMargin ?? 52;
    const maxAnchorY = viewport.height - 64;
    const candidates = [];
    for (const cluster of piers) {
      const armed = cluster.filter((t2) => !unarmed.has(t2.id));
      if (!armed.length) continue;
      const anchor = clusterAnchor(armed);
      const distancePx = Math.hypot(anchor.x - player.x, anchor.y - player.y);
      const primary = armed.some((t2) => connected.has(t2.id));
      if (!primary && distancePx > maxDistancePx) continue;
      const screen = project(anchor.x, anchor.y);
      const inView = !!screen && !screen.offView && Number.isFinite(screen.x) && Number.isFinite(screen.y) && screen.x >= sideMargin && screen.x <= viewport.width - sideMargin && screen.y >= topMargin - 40 && screen.y <= maxAnchorY + 40;
      candidates.push({
        id: anchor.id,
        name: anchor.name,
        x: anchor.x,
        y: anchor.y,
        kind: anchor.kind,
        distancePx,
        distanceM: Math.max(1, Math.round(distancePx / PIXELS_PER_METER3)),
        primary,
        screen,
        inView
      });
    }
    candidates.sort((a, b) => Number(b.primary) - Number(a.primary) || a.distancePx - b.distancePx);
    const beacons = [];
    const minGapX = 96;
    const horizonBandY = viewport.horizonBandY ?? Math.round(viewport.height * 0.34);
    for (const c of candidates) {
      if (!c.inView || !c.screen) continue;
      if (beacons.length >= MAX_HORIZON_BEACONS) break;
      if (beacons.some((b) => Math.abs(b.anchorX - c.screen.x) < minGapX)) continue;
      const anchorY = Math.max(topMargin + 28, Math.min(maxAnchorY, c.screen.y));
      const stem = c.primary ? 44 : 34;
      const rawBadgeY = anchorY - stem;
      const badgeY = Math.max(topMargin, Math.min(rawBadgeY, Math.max(horizonBandY, anchorY - 24)));
      beacons.push({
        id: c.id,
        name: c.name,
        distanceM: c.distanceM,
        kind: c.kind,
        action: "disembark",
        primary: c.primary,
        close: c.distancePx <= WATER_BEACON_CLOSE_PX,
        anchorX: c.screen.x,
        anchorY,
        badgeY
      });
    }
    let edgeHint = null;
    const offscreenTarget = (!beacons.length ? candidates[0] : candidates.find((c) => c.primary && !c.inView)) ?? null;
    if (offscreenTarget && !offscreenTarget.inView) {
      const bearing = Math.atan2(offscreenTarget.y - player.y, offscreenTarget.x - player.x);
      const delta = normalizeAngle2(bearing - player.angle);
      edgeHint = {
        side: delta >= 0 ? "right" : "left",
        name: offscreenTarget.name,
        distanceM: offscreenTarget.distanceM,
        kind: offscreenTarget.kind,
        primary: offscreenTarget.primary
      };
    }
    return { beacons, edgeHint };
  }
  function bikeDockBeacons(player, piers, project, viewport, maxDistancePx = BIKE_DOCK_MAX_PX) {
    const topMargin = viewport.topMargin ?? 84;
    const sideMargin = viewport.sideMargin ?? 48;
    const maxAnchorY = viewport.height - 64;
    const hits = [];
    for (const cluster of piers) {
      const boatStops = cluster.filter((t2) => t2.kind === "boat");
      if (!boatStops.length) continue;
      const anchor = clusterAnchor(boatStops);
      const distancePx = Math.hypot(anchor.x - player.x, anchor.y - player.y);
      if (distancePx > maxDistancePx) continue;
      const screen = project(anchor.x, anchor.y);
      if (!screen || screen.offView || !Number.isFinite(screen.x) || !Number.isFinite(screen.y)) continue;
      if (screen.x < sideMargin || screen.x > viewport.width - sideMargin) continue;
      if (screen.y < topMargin - 20 || screen.y > maxAnchorY + 20) continue;
      const anchorY = Math.max(topMargin + 24, Math.min(maxAnchorY, screen.y));
      hits.push({
        distancePx,
        beacon: {
          id: anchor.id,
          name: anchor.name,
          distanceM: Math.max(1, Math.round(distancePx / PIXELS_PER_METER3)),
          kind: "boat",
          action: "board-boat",
          primary: false,
          close: distancePx <= BIKE_DOCK_CLOSE_PX,
          anchorX: screen.x,
          anchorY,
          badgeY: Math.max(topMargin, anchorY - 32)
        }
      });
    }
    hits.sort((a, b) => a.distancePx - b.distancePx);
    const out = [];
    for (const h of hits) {
      if (out.length >= 3) break;
      if (out.some((b) => Math.abs(b.anchorX - h.beacon.anchorX) < 92)) continue;
      out.push(h.beacon);
    }
    return out;
  }

  // src/canalRecall/ferry/handover.ts
  var HANDOVER_NOTICE_HOLD_S = 1;
  var HANDOVER_NOTICE_FADE_S = 0.8;
  var HANDOVER_NOTICE_DURATION_S = HANDOVER_NOTICE_HOLD_S + HANDOVER_NOTICE_FADE_S;
  function clamp013(value) {
    return value <= 0 ? 0 : value >= 1 ? 1 : value;
  }
  function isHandoverCameraActive(handover) {
    return !!handover && handover.cameraDuration > 0 && handover.elapsed < handover.cameraDuration;
  }
  function handoverNoticeState(handover) {
    if (!handover || handover.elapsed >= handover.noticeDuration) return null;
    const hold = Math.max(0, handover.noticeDuration - HANDOVER_NOTICE_FADE_S);
    const alpha = handover.elapsed <= hold ? 1 : clamp013(1 - (handover.elapsed - hold) / Math.max(1e-6, handover.noticeDuration - hold));
    if (alpha <= 0) return null;
    const title = handover.pierName ? `Docked at ${handover.pierName}` : handover.vessel === "boat" ? "Landed ashore" : "Ferry docked";
    return {
      title,
      subtitle: "Back on your bike",
      alpha
    };
  }

  // src/canalRecall/ferry/pierEdge.ts
  var PIER_CLUSTER_RADIUS = 80 * 3;
  var PIER_EDGE_EXTENSION = 20 * 3;
  var PIER_EDGE_REACH = 6 * 3;
  var PIER_EDGE_WATER_AHEAD = 15 * 3;
  var MIN_AXIS_SPAN = 10 * 3;
  var MAX_AXIS_NORMAL_COS = Math.cos(50 * Math.PI / 180);
  function pierClusters(terminals, radius = PIER_CLUSTER_RADIUS) {
    const clusters = [];
    for (const t2 of terminals) {
      const joined = clusters.filter((c) => c.some((o) => Math.hypot(o.x - t2.x, o.y - t2.y) <= radius));
      const merged = [t2, ...joined.flat()];
      for (const c of joined) clusters.splice(clusters.indexOf(c), 1);
      clusters.push(merged);
    }
    return clusters;
  }

  // src/canalRecall/ferry/travel.ts
  var BOARD_HEADING_TOLERANCE = 60 * Math.PI / 180;
  function ferryLinksOf(track) {
    return track._ferryLinks ||= track.segments.flatMap((s) => s.ferryLink ? [s.ferryLink] : []);
  }
  function ferryAccessesOf(track) {
    return track._ferryAccesses ||= track.segments.filter(
      (s) => (s.type === "ferry-access" || s.type === "canal-dock") && s.ferryTerminal
    );
  }
  function ferryPiersOf(track) {
    return track._ferryPiers ||= pierClusters(ferryAccessesOf(track).map((s) => s.ferryTerminal));
  }
  var LAUNCH_SWEEP = 120 * Math.PI / 180;
  var GRAZE_TURN = 4 * Math.PI / 180;

  // src/canalRecall/labels/sightlineOcclusion.ts
  var SIGHTLINE_CELL_M = 40;
  var SIGHTLINE_CLEARANCE_M = 0.75;
  var ANCHOR_SLACK_M = 2;
  var M_PER_DEG_LAT = 111320;
  var ORIGIN_LNG = 4.8936;
  var ORIGIN_LAT = 52.3731;
  var M_PER_DEG_LNG = M_PER_DEG_LAT * Math.cos(ORIGIN_LAT * Math.PI / 180);
  function toLocal(lng, lat) {
    return [(lng - ORIGIN_LNG) * M_PER_DEG_LNG, (lat - ORIGIN_LAT) * M_PER_DEG_LAT];
  }
  function occluderTopM(properties) {
    const p = properties || {};
    const height = Number(p.height), eaves = Number(p.roofEavesHeightM);
    const pitched = typeof p.roofShape === "string" && p.roofShape !== "flat";
    if (Number.isFinite(height) && Number.isFinite(eaves) && pitched && eaves < height) return (height + eaves) / 2;
    if (Number.isFinite(height)) return height;
    if (Number.isFinite(eaves)) return eaves;
    return 0;
  }
  function prepare(feature) {
    const g = feature.geometry;
    const polygons = g?.type === "Polygon" ? [g.coordinates] : g?.type === "MultiPolygon" ? g.coordinates : [];
    const topM = occluderTopM(feature.properties);
    if (!(topM > 1)) return null;
    const rings = [];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const polygon of polygons) {
      const outer = Array.isArray(polygon) ? polygon[0] : null;
      if (!Array.isArray(outer) || outer.length < 3) continue;
      const flat = new Float64Array(outer.length * 2);
      for (let i = 0; i < outer.length; i++) {
        const [x, y] = toLocal(outer[i][0], outer[i][1]);
        flat[i * 2] = x;
        flat[i * 2 + 1] = y;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
      rings.push(flat);
    }
    return rings.length ? { rings, minX, minY, maxX, maxY, topM, stamp: 0 } : null;
  }
  var cellKey2 = (ix, iy) => (ix + 32768) * 65536 + (iy + 32768);
  function pointInRing(x, y, ring) {
    let inside = false;
    const n = ring.length / 2;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const xi = ring[i * 2], yi = ring[i * 2 + 1], xj = ring[j * 2], yj = ring[j * 2 + 1];
      if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  var SightlineIndex = class {
    constructor(cellM = SIGHTLINE_CELL_M) {
      this.cellM = cellM;
    }
    prepared = /* @__PURE__ */ new WeakMap();
    grid = /* @__PURE__ */ new Map();
    source = null;
    pending = null;
    stamp = 1;
    stats = { features: 0, cells: 0, buildMs: 0, tests: 0, blocked: 0, testMs: 0 };
    /** Whether any footprints are indexed. */
    get ready() {
      return this.grid.size > 0;
    }
    /** Adopt `features` (by identity). Spends at most `budgetMs` per call; returns true when the grid is current. */
    refresh(features, budgetMs = 2) {
      if (!features) return this.source === null;
      if (features === this.source && !this.pending) return true;
      if (!this.pending || this.pending.list !== features) this.pending = { list: features, next: 0, grid: /* @__PURE__ */ new Map(), ms: 0 };
      const job = this.pending, start = performance.now(), deadline = start + budgetMs, cell = this.cellM;
      while (job.next < job.list.length) {
        const feature = job.list[job.next++];
        let p = this.prepared.get(feature);
        if (p === void 0) {
          p = prepare(feature);
          this.prepared.set(feature, p);
        }
        if (p) {
          const x0 = Math.floor(p.minX / cell), x1 = Math.floor(p.maxX / cell);
          const y0 = Math.floor(p.minY / cell), y1 = Math.floor(p.maxY / cell);
          for (let ix = x0; ix <= x1; ix++) for (let iy = y0; iy <= y1; iy++) {
            const key = cellKey2(ix, iy);
            const bucket = job.grid.get(key);
            if (bucket) bucket.push(p);
            else job.grid.set(key, [p]);
          }
        }
        if ((job.next & 255) === 0 && performance.now() > deadline) break;
      }
      job.ms += performance.now() - start;
      if (job.next < job.list.length) return false;
      this.grid = job.grid;
      this.source = features;
      this.pending = null;
      this.stats.features = features.length;
      this.stats.cells = job.grid.size;
      this.stats.buildMs = Math.round(job.ms * 10) / 10;
      return true;
    }
    /**
     * True when a building's walls stand above the straight line from the
     * camera to the anchor. Buildings whose footprint holds the camera (its
     * back-face-culled walls are invisible) or the anchor are skipped.
     */
    blocked(camera, anchor) {
      const t0 = performance.now();
      const result = this.test(camera, anchor);
      this.stats.tests++;
      if (result) this.stats.blocked++;
      this.stats.testMs += performance.now() - t0;
      return result;
    }
    /** Zero the per-frame counters. */
    resetCounters() {
      this.stats.tests = 0;
      this.stats.blocked = 0;
      this.stats.testMs = 0;
    }
    test(camera, anchor) {
      if (!this.grid.size) return false;
      const [ax, ay] = toLocal(camera.lng, camera.lat), [bx, by] = toLocal(anchor.lng, anchor.lat);
      const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
      if (len < ANCHOR_SLACK_M * 2) return false;
      const tMax = 1 - ANCHOR_SLACK_M / len;
      const stamp = ++this.stamp, cell = this.cellM;
      let ix = Math.floor(ax / cell), iy = Math.floor(ay / cell);
      const ex = Math.floor(bx / cell), ey = Math.floor(by / cell);
      const sx = Math.sign(dx), sy = Math.sign(dy);
      const tdx = sx ? cell / Math.abs(dx) : Infinity, tdy = sy ? cell / Math.abs(dy) : Infinity;
      let tx = sx ? ((sx > 0 ? (ix + 1) * cell : ix * cell) - ax) / dx : Infinity;
      let ty = sy ? ((sy > 0 ? (iy + 1) * cell : iy * cell) - ay) / dy : Infinity;
      const visit = (cx, cy) => {
        const bucket = this.grid.get(cellKey2(cx, cy));
        if (bucket) for (const p of bucket) {
          if (p.stamp === stamp) continue;
          p.stamp = stamp;
          if (this.wallAbove(p, ax, ay, dx, dy, bx, by, tMax, camera.altM, anchor.altM)) return true;
        }
        return false;
      };
      for (let guard = 0; guard < 4096; guard++) {
        if (visit(ix, iy)) return true;
        if (ix === ex && iy === ey) break;
        if (Math.min(tx, ty) > 1) return visit(ex, ey);
        if (tx < ty) {
          ix += sx;
          tx += tdx;
        } else {
          iy += sy;
          ty += tdy;
        }
      }
      return false;
    }
    wallAbove(p, ax, ay, dx, dy, bx, by, tMax, camAlt, anchorAlt) {
      if (p.maxX < Math.min(ax, bx) || p.minX > Math.max(ax, bx) || p.maxY < Math.min(ay, by) || p.minY > Math.max(ay, by)) return false;
      if (p.topM < Math.min(camAlt, anchorAlt) + SIGHTLINE_CLEARANCE_M) return false;
      let above = false;
      outer: for (const ring of p.rings) {
        const n = ring.length / 2;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const cx = ring[j * 2], cy = ring[j * 2 + 1];
          const ex = ring[i * 2] - cx, ey = ring[i * 2 + 1] - cy;
          const den = dx * ey - dy * ex;
          if (Math.abs(den) < 1e-12) continue;
          const t2 = ((cx - ax) * ey - (cy - ay) * ex) / den;
          if (t2 <= 0 || t2 > tMax) continue;
          const u = ((cx - ax) * dy - (cy - ay) * dx) / den;
          if (u < 0 || u > 1) continue;
          const rayAlt = camAlt + (anchorAlt - camAlt) * t2;
          if (p.topM > rayAlt + SIGHTLINE_CLEARANCE_M) {
            above = true;
            break outer;
          }
        }
      }
      if (!above) return false;
      for (const ring of p.rings) {
        if (pointInRing(ax, ay, ring) || pointInRing(bx, by, ring)) return false;
      }
      return true;
    }
  };

  // src/canalRecall/labels/streetLabelOcclusion.ts
  var STREET_LABEL_ALT_M = 1;
  var HOLD_FRAMES = 2;
  var RETEST_FRAMES = 8;
  var BUILD_BUDGET_MS = 2;
  var OCCLUSION_MIN_PITCH_DEG = 5;
  function occlusionWanted(pitchedView, mapPitchDeg) {
    return pitchedView || Number.isFinite(mapPitchDeg) && mapPitchDeg >= OCCLUSION_MIN_PITCH_DEG;
  }
  var StreetLabelOcclusion = class {
    index = new SightlineIndex();
    verdicts = /* @__PURE__ */ new WeakMap();
    slots = 0;
    frameNo = 0;
    /** Last frame's counts, for the e2e and profiling. */
    stats = { tested: 0, hidden: 0, ms: 0, features: 0, buildMs: 0 };
    /** Labels drawn / hidden by occlusion last frame (text only), for the e2e. */
    lastHidden = [];
    /**
     * The per-label test for this frame, or null when there is nothing to test
     * against (top-down view, no resident buildings yet, no camera).
     */
    frame(host, loader, pitched) {
      this.frameNo++;
      this.stats.tested = 0;
      this.stats.hidden = 0;
      this.stats.ms = 0;
      this.lastHidden = [];
      const vm = host;
      if (!pitched || !(vm?.map || vm?.cameraEye) || !vm.worldToLngLat || !loader) return null;
      const toLngLat = vm.worldToLngLat.bind(vm);
      const features = !vm.map && vm._completeCity?.residentFeatures ? vm._completeCity.residentFeatures() : vm._completeCity?.sampleFeatures?.(1e6);
      this.index.refresh(features, BUILD_BUDGET_MS);
      this.stats.features = this.index.stats.features;
      this.stats.buildMs = this.index.stats.buildMs;
      if (!this.index.ready) return null;
      let camera;
      if (vm.map) {
        const t2 = vm.map.transform;
        const at = t2?.getCameraLngLat?.(), altM = t2?.getCameraAltitude?.();
        if (!at || !Number.isFinite(altM)) return null;
        camera = { lng: at.lng, lat: at.lat, altM };
      } else {
        const eye = vm.cameraEye();
        if (!eye || !Number.isFinite(eye.altitudeM)) return null;
        camera = { lng: eye.lng, lat: eye.lat, altM: eye.altitudeM };
      }
      const blockedAt = (p) => {
        const ll = toLngLat(p.x, p.y, loader);
        const [lng, lat] = Array.isArray(ll) ? ll : [ll.lng, ll.lat];
        return this.index.blocked(camera, { lng, lat, altM: STREET_LABEL_ALT_M });
      };
      return (label, ends) => {
        const t0 = performance.now();
        let v = this.verdicts.get(label);
        const fresh = !v || v.frame !== this.frameNo - 1;
        if (v && !fresh && (this.frameNo + v.slot) % RETEST_FRAMES !== 0) {
          v.frame = this.frameNo;
          if (v.hidden) {
            this.stats.hidden++;
            if (label.text) this.lastHidden.push(label.text);
          }
          this.stats.ms += performance.now() - t0;
          return v.hidden;
        }
        const now = blockedAt(label) || !!ends && ends.some(blockedAt);
        if (!v || fresh) {
          v = { hidden: now, votes: HOLD_FRAMES, frame: 0, slot: v?.slot ?? this.slots++ };
          this.verdicts.set(label, v);
        }
        v.frame = this.frameNo;
        if (now === v.hidden) v.votes = HOLD_FRAMES;
        else if (--v.votes <= 0) {
          v.hidden = now;
          v.votes = HOLD_FRAMES;
        }
        this.stats.tested++;
        if (v.hidden) {
          this.stats.hidden++;
          if (label.text) this.lastHidden.push(label.text);
        }
        this.stats.ms += performance.now() - t0;
        return v.hidden;
      };
    }
  };

  // src/canalRecall/game/trackpadTwist.ts
  var TWIST_DEADZONE_DEG = 6;
  var WHEEL_TWIST_DEG_PER_PX = 0.25;
  var WHEEL_PINCH_GRACE_MS = 250;
  function startTwist() {
    return { engaged: false, applied: 0 };
  }
  function twistStep(state, rotationDeg) {
    if (!Number.isFinite(rotationDeg)) return 0;
    if (!state.engaged) {
      if (Math.abs(rotationDeg) < TWIST_DEADZONE_DEG) return 0;
      state.engaged = true;
      state.applied = rotationDeg;
      return 0;
    }
    const delta = rotationDeg - state.applied;
    state.applied = rotationDeg;
    return delta;
  }
  function wheelTwistDegrees(event) {
    if (!event.altKey || event.ctrlKey) return null;
    const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    return delta * scale * WHEEL_TWIST_DEG_PER_PX;
  }
  function bearingAfterTwist(bearingDeg, clockwiseDeg) {
    const next = bearingDeg - clockwiseDeg;
    return ((next + 180) % 360 + 360) % 360 - 180;
  }

  // src/canalRecall/game/landmarkSightline.ts
  var SIGHTLINE = {
    minHeightM: 40,
    reachM: 300,
    fullM: 250,
    nearFullM: 120,
    nearZeroM: 80,
    enterDeg: 45,
    stayDeg: 60,
    maxPitchDeg: 8,
    maxLeadM: 50,
    /** Easing per 60 Hz frame toward the target view. */
    ease: 0.04
  };
  var NO_SIGHTLINE = Object.freeze({ pitchDeg: 0, leadM: 0 });
  var smooth2 = (t2) => {
    const c = Math.min(1, Math.max(0, t2));
    return c * c * (3 - 2 * c);
  };
  function sightlineWeight(distanceM2) {
    const s = SIGHTLINE;
    if (!Number.isFinite(distanceM2) || distanceM2 >= s.reachM || distanceM2 <= s.nearZeroM) return 0;
    if (distanceM2 > s.fullM) return smooth2((s.reachM - distanceM2) / (s.reachM - s.fullM));
    if (distanceM2 < s.nearFullM) return smooth2((distanceM2 - s.nearZeroM) / (s.nearFullM - s.nearZeroM));
    return 1;
  }
  function landmarkSightline(target, engaged, enabled = true) {
    const s = SIGHTLINE;
    if (!enabled || !target || !(target.heightM >= s.minHeightM)) return { view: NO_SIGHTLINE, engaged: false };
    const off = Math.abs((target.offAxisDeg % 360 + 540) % 360 - 180);
    const inCone = off <= (engaged ? s.stayDeg : s.enterDeg);
    const w = inCone ? sightlineWeight(target.distanceM) : 0;
    if (!(w > 0)) return { view: NO_SIGHTLINE, engaged: false };
    return { view: { pitchDeg: s.maxPitchDeg * w, leadM: s.maxLeadM * w }, engaged: true };
  }
  function easeSightline(current2, target, dt, reducedMotion = false) {
    if (reducedMotion) return target;
    const k = 1 - Math.pow(1 - SIGHTLINE.ease, Math.max(0, Math.min(dt, 1)) * 60);
    const pitchDeg = current2.pitchDeg + (target.pitchDeg - current2.pitchDeg) * k, leadM = current2.leadM + (target.leadM - current2.leadM) * k;
    return { pitchDeg: Math.abs(pitchDeg - target.pitchDeg) < 0.01 ? target.pitchDeg : pitchDeg, leadM: Math.abs(leadM - target.leadM) < 0.05 ? target.leadM : leadM };
  }
  function relativeTo(from, headingDeg, to) {
    const lat = (from[1] + to[1]) / 2, kx = 111320 * Math.cos(lat * Math.PI / 180), ky = 110540;
    const dx = (to[0] - from[0]) * kx, dy = (to[1] - from[1]) * ky;
    const bearing = Math.atan2(dx, dy) * 180 / Math.PI;
    return { distanceM: Math.hypot(dx, dy), offAxisDeg: bearing - headingDeg };
  }

  // src/canalRecall/ownGround/groundLook.ts
  var GROUND_LOOK_TONES = {
    bright: {
      // Klinker, inrit brick and cycle red: option C1 on issue #7 (user 2026-10-24, "C1 sure"): the photo-like C tones
      // (strip-tones.jpg: klinker 140,124,112, cycle 192,118,110), the herringbone pattern carrying the klinker/asphalt
      // legend instead of colour (ΔE 9.4). Inrit brick C1 proposed 156,149,141; drawn 162,155,147 so it keeps the
      // unchanged inrit-near-pavement gates (ΔE ≤ 10 and luma within 20: 156,149,141 sat 25 under the pavement).
      asphalt: [146, 144, 137],
      pavement: [183, 174, 161],
      klinker: [140, 124, 112],
      brick: [162, 155, 147],
      cycle: [192, 118, 110],
      // Tram rails: dark grooves (issue #52, user 2026-10-24: the light steel '#b4b7bb' read as "thin white lines"). On
      // the 8 cm orthophoto the rails sit darker than the asphalt beside them (scripts/own-ground/road-look-junctions.ts
      // measure: Nassaukade luma 160 against 173, Kinkerstraat 93 against 126, the 8 cm texel mixing groove, head and road);
      // the groove itself is darker still. The kerb's shadow line (roadSurfaces kerbShadowTint) takes the same tone.
      rail: "#5e5b56",
      water: [79, 134, 163],
      land: [185, 174, 156],
      paving: [194, 184, 167],
      square: [198, 187, 169],
      parking: [126, 125, 120],
      parkPath: [142, 140, 134]
    }
  };
  var DEFAULT_PALETTE = { street: { ...STREET_GROUND, brick: STREET_GROUND.klinker }, tones: GROUND_TONES };

  // src/canalRecall/game/radar.ts
  var RADAR_TILE_M = 160;
  var RADAR_RADIUS_M = { desktop: [220, 320], compact: [170, 240] };
  function radarRadiusForSpeed(speedRatio, range) {
    const t2 = Math.max(0, Math.min(1, Number.isFinite(speedRatio) ? speedRatio : 0));
    const eased = t2 * t2 * (3 - 2 * t2);
    return range[0] + (range[1] - range[0]) * eased;
  }
  function radarOffset(d, rotation, pxPerMetre) {
    const dx = d[0], dyS = -d[1];
    const c = Math.cos(rotation), s = Math.sin(rotation);
    return [(dx * c + dyS * s) * pxPerMetre, (-dx * s + dyS * c) * pxPerMetre];
  }
  function clampToEdge(offset, halfPx) {
    const angle = Math.atan2(offset[1], offset[0]);
    const reach = Math.max(Math.abs(offset[0]), Math.abs(offset[1]));
    if (reach <= halfPx) return { at: offset, clamped: false, angle };
    return { at: [offset[0] * halfPx / reach, offset[1] * halfPx / reach], clamped: true, angle };
  }
  function tileRange(at, r, tile = RADAR_TILE_M) {
    return {
      x0: Math.floor((at[0] - r) / tile),
      y0: Math.floor((at[1] - r) / tile),
      x1: Math.floor((at[0] + r) / tile),
      y1: Math.floor((at[1] + r) / tile)
    };
  }
  var radarLocal = (lng, lat) => [(lng - ORIGIN.lng) * KX, (lat - ORIGIN.lat) * KY];
  function nearestRouteIndex(route, at, hint2) {
    const n = route.length / 2;
    if (n === 0) return 0;
    const scan = (from, to) => {
      let best = -1, bestD = Infinity;
      for (let i = Math.max(0, from); i < Math.min(n, to); i++) {
        const d = (route[i * 2] - at[0]) ** 2 + (route[i * 2 + 1] - at[1]) ** 2;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      return { best, bestD };
    };
    const near = scan(hint2 - 30, hint2 + 60);
    if (near.best >= 0 && near.bestD < 60 * 60) return near.best;
    return scan(0, n).best;
  }
  var rgb = (c, a = 1) => a >= 1 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  var mix = (a, b, t2) => a.map((v, i) => Math.round(v + (b[i] - v) * t2));
  var BRIGHT = GROUND_LOOK_TONES.bright;
  var RADAR_COLORS = {
    land: "#e9ecef",
    park: rgb(mix(GROUND_TONES.park, BRIGHT.land, 0.3)),
    water: rgb(BRIGHT.water),
    street: "#ffffff",
    streetCasing: "#b9c0c9",
    major: "#fff1c9",
    cycle: rgb(BRIGHT.cycle),
    route: "#38BDF8",
    routeCasing: "rgba(3,18,28,0.78)",
    routePassed: "rgba(56,189,248,0.38)",
    rim: "#ffffff",
    rider: enamelTheme.enamel,
    /** Free Ride's unopened places: the HUD copper (hudTheme daylight accent). */
    place: "#b4682c",
    /** Over everything outside a lit area. */
    areaShade: "rgba(31,28,23,0.45)"
  };
  var CLASS_WIDTH = [3.4, 3, 2.5, 1.9, 1.1, 1.1];
  var CLASS_ORDER2 = [5, 4, 3, 2, 1, 0];
  var PATH_CLASS = 6;
  function radarWorkerMain() {
    const scope = self;
    scope.onmessage = async (event) => {
      try {
        const response = await fetch(event.data.url);
        if (!response.ok) throw new Error(`overview ${response.status}`);
        let bytes = new Uint8Array(await response.arrayBuffer());
        if (bytes[0] === 31 && bytes[1] === 139) {
          const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
          bytes = new Uint8Array(await new Response(stream).arrayBuffer());
        }
        const file = JSON.parse(new TextDecoder().decode(bytes));
        const unit = file.unit;
        const packPolys = (polys) => {
          let points2 = 0, rings = 0;
          for (const poly of polys) for (const ring of poly) {
            points2 += ring.length >> 1;
            rings++;
          }
          const coords2 = new Float32Array(points2 * 2), ringStart = new Uint32Array(rings + 1), polyRing = new Uint32Array(polys.length + 1);
          const bbox2 = new Float32Array(polys.length * 4);
          let p2 = 0, r = 0;
          polys.forEach((poly, i) => {
            polyRing[i] = r;
            let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
            for (const ring of poly) {
              ringStart[r++] = p2;
              let x = 0, y = 0;
              for (let k = 0; k + 1 < ring.length; k += 2) {
                x += ring[k];
                y += ring[k + 1];
                const X = x * unit, Y = y * unit;
                coords2[p2 * 2] = X;
                coords2[p2 * 2 + 1] = Y;
                p2++;
                if (X < x0) x0 = X;
                if (X > x1) x1 = X;
                if (Y < y0) y0 = Y;
                if (Y > y1) y1 = Y;
              }
            }
            bbox2.set([x0, y0, x1, y1], i * 4);
          });
          ringStart[r] = p2;
          polyRing[polys.length] = r;
          return { coords: coords2, ringStart, polyRing, bbox: bbox2 };
        };
        const streetsIn = file.streets.filter((row) => row[0] !== 6);
        let points = 0;
        for (const row of streetsIn) points += row.length - 2 >> 1;
        const coords = new Float32Array(points * 2), start = new Uint32Array(streetsIn.length + 1), cls = new Uint8Array(streetsIn.length);
        const bbox = new Float32Array(streetsIn.length * 4);
        let p = 0;
        streetsIn.forEach((row, i) => {
          start[i] = p;
          cls[i] = row[0];
          let x = 0, y = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
          for (let k = 2; k + 1 < row.length; k += 2) {
            x += row[k];
            y += row[k + 1];
            const X = x * unit, Y = y * unit;
            coords[p * 2] = X;
            coords[p * 2 + 1] = Y;
            p++;
            if (X < x0) x0 = X;
            if (X > x1) x1 = X;
            if (Y < y0) y0 = Y;
            if (Y > y1) y1 = Y;
          }
          bbox.set([x0, y0, x1, y1], i * 4);
        });
        start[streetsIn.length] = p;
        const water2 = packPolys(file.water);
        const parks = packPolys(file.parks.map(([, ...rings]) => rings));
        const streets2 = { coords, start, cls, bbox };
        const buffers = [water2, parks].flatMap((l) => [l.coords.buffer, l.ringStart.buffer, l.polyRing.buffer, l.bbox.buffer]).concat([coords.buffer, start.buffer, cls.buffer, bbox.buffer]);
        scope.postMessage({ data: { water: water2, parks, streets: streets2 } }, buffers);
      } catch (error) {
        scope.postMessage({ error: String(error?.message || error) });
      }
    };
  }
  function loadRadarData(url) {
    return new Promise((resolve) => {
      try {
        const source = `(${radarWorkerMain.toString()})();`;
        const blobUrl = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
        const worker = new Worker(blobUrl);
        const done = (value) => {
          worker.terminate();
          URL.revokeObjectURL(blobUrl);
          resolve(value);
        };
        worker.onmessage = (event) => {
          if (event.data?.data) done(event.data.data);
          else {
            console.warn("radar: overview not loaded", event.data?.error);
            done(null);
          }
        };
        worker.onerror = (event) => {
          console.warn("radar: worker failed", event.message);
          done(null);
        };
        worker.postMessage({ url: new URL(url, location.href).href });
      } catch (error) {
        console.warn("radar: no worker", error);
        resolve(null);
      }
    });
  }
  function makeCanvas(w, h) {
    if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  function freeCanvas(canvas) {
    canvas.width = 0;
    canvas.height = 0;
  }
  var TILE_CACHE = 96;
  var TILE_BUDGET_MS = 2;
  var RadarMap = class {
    data = null;
    loading = null;
    tiles = /* @__PURE__ */ new Map();
    /** Device px per metre the tiles are rasterised at. */
    ppm = 0;
    sheet = null;
    stats = { frames: 0, drawMs: 0, maxMs: 0, tilesRendered: 0 };
    /** Start loading (once). */
    load(url) {
      if (!this.loading) this.loading = loadRadarData(url).then((data) => {
        this.data = data;
        this.sheet = null;
        return data;
      });
      return this.loading;
    }
    get ready() {
      return !!this.data;
    }
    renderTile(tx, ty) {
      const T = RADAR_TILE_M, ppm = this.ppm, size = Math.ceil(T * ppm);
      const canvas = makeCanvas(size, size);
      const ctx = canvas.getContext("2d");
      const data = this.data;
      if (!data) return canvas;
      const x0 = tx * T, y0 = ty * T, x1 = x0 + T, y1 = y0 + T;
      ctx.setTransform(size / T, 0, 0, -size / T, -x0 * size / T, y1 * size / T);
      const hits = (bbox, i, pad2) => bbox[i * 4] <= x1 + pad2 && bbox[i * 4 + 2] >= x0 - pad2 && bbox[i * 4 + 1] <= y1 + pad2 && bbox[i * 4 + 3] >= y0 - pad2;
      const fillPolys = (layer, colour) => {
        ctx.fillStyle = colour;
        ctx.beginPath();
        const n2 = layer.polyRing.length - 1;
        for (let i = 0; i < n2; i++) {
          if (!hits(layer.bbox, i, 0)) continue;
          for (let r = layer.polyRing[i]; r < layer.polyRing[i + 1]; r++) {
            const a = layer.ringStart[r], b = layer.ringStart[r + 1];
            if (b - a < 3) continue;
            ctx.moveTo(layer.coords[a * 2], layer.coords[a * 2 + 1]);
            for (let k = a + 1; k < b; k++) ctx.lineTo(layer.coords[k * 2], layer.coords[k * 2 + 1]);
            ctx.closePath();
          }
        }
        ctx.fill("evenodd");
      };
      fillPolys(data.parks, RADAR_COLORS.park);
      fillPolys(data.water, RADAR_COLORS.water);
      const streets2 = data.streets;
      const n = streets2.cls.length;
      const pad = 6;
      const inTile = CLASS_ORDER2.map(() => []);
      for (let i = 0; i < n; i++) {
        const cls = streets2.cls[i];
        if (cls >= PATH_CLASS || !hits(streets2.bbox, i, pad)) continue;
        inTile[CLASS_ORDER2.indexOf(cls)].push(i);
      }
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const stroke = (list2, width, colour) => {
        if (!list2.length) return;
        ctx.strokeStyle = colour;
        ctx.lineWidth = width / (size / T);
        ctx.beginPath();
        for (const i of list2) {
          const a = streets2.start[i], b = streets2.start[i + 1];
          ctx.moveTo(streets2.coords[a * 2], streets2.coords[a * 2 + 1]);
          for (let k = a + 1; k < b; k++) ctx.lineTo(streets2.coords[k * 2], streets2.coords[k * 2 + 1]);
        }
        ctx.stroke();
      };
      const dpr = this.ppm / this.cssPpm;
      const roads = inTile.slice(1);
      roads.forEach((list2, k) => stroke(list2, (CLASS_WIDTH[CLASS_ORDER2[k + 1]] + 1.4) * dpr, RADAR_COLORS.streetCasing));
      stroke(inTile[0], CLASS_WIDTH[5] * dpr, RADAR_COLORS.cycle);
      roads.forEach((list2, k) => {
        const cls = CLASS_ORDER2[k + 1];
        stroke(list2, CLASS_WIDTH[cls] * dpr, cls <= 1 ? RADAR_COLORS.major : RADAR_COLORS.street);
      });
      this.stats.tilesRendered++;
      return canvas;
    }
    /** CSS px per metre at the sharpest (smallest) radius. */
    cssPpm = 0;
    ensureScale(cssPpm, dpr) {
      const ppm = cssPpm * dpr;
      if (Math.abs(ppm - this.ppm) / Math.max(ppm, 1e-6) < 0.01) return;
      this.ppm = ppm;
      this.cssPpm = cssPpm;
      for (const tile of this.tiles.values()) freeCanvas(tile);
      this.tiles.clear();
      if (this.sheet) freeCanvas(this.sheet.canvas);
      this.sheet = null;
    }
    /** Make the tiles in range; returns whether all of them exist. */
    ensureTiles(range, at) {
      if (!this.data) return false;
      const missing = [];
      for (let ty = range.y0; ty <= range.y1; ty++) for (let tx = range.x0; tx <= range.x1; tx++) {
        const key = `${tx},${ty}`;
        const tile = this.tiles.get(key);
        if (tile) {
          this.tiles.delete(key);
          this.tiles.set(key, tile);
          continue;
        }
        const cx = (tx + 0.5) * RADAR_TILE_M - at[0], cy = (ty + 0.5) * RADAR_TILE_M - at[1];
        missing.push([tx, ty, cx * cx + cy * cy]);
      }
      if (!missing.length) return true;
      missing.sort((a, b) => a[2] - b[2]);
      const started = performance.now();
      for (const [tx, ty] of missing) {
        this.tiles.set(`${tx},${ty}`, this.renderTile(tx, ty));
        if (performance.now() - started > TILE_BUDGET_MS) break;
      }
      while (this.tiles.size > TILE_CACHE) {
        const [oldest, tile] = this.tiles.entries().next().value;
        this.tiles.delete(oldest);
        freeCanvas(tile);
      }
      return missing.every(([tx, ty]) => this.tiles.has(`${tx},${ty}`));
    }
    ensureSheet(range, complete, grew) {
      const s = this.sheet;
      if (s && s.x0 === range.x0 && s.y0 === range.y0 && s.x1 === range.x1 && s.y1 === range.y1 && (s.complete || !grew)) return;
      const size = Math.ceil(RADAR_TILE_M * this.ppm);
      const w = (range.x1 - range.x0 + 1) * size, h = (range.y1 - range.y0 + 1) * size;
      const canvas = s && s.canvas.width >= w && s.canvas.height >= h ? s.canvas : makeCanvas(Math.max(w, s?.canvas.width ?? 0), Math.max(h, s?.canvas.height ?? 0));
      if (s && s.canvas !== canvas) freeCanvas(s.canvas);
      const ctx = canvas.getContext("2d");
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let ty = range.y0; ty <= range.y1; ty++) for (let tx = range.x0; tx <= range.x1; tx++) {
        const tile = this.tiles.get(`${tx},${ty}`);
        if (tile) ctx.drawImage(tile, (tx - range.x0) * size, (range.y1 - ty) * size);
      }
      this.sheet = { canvas, ...range, complete };
    }
    /**
     * Draw the radar into `rect` (CSS px of the HUD canvas; the caller's
     * transform carries the device pixel ratio). The rect's shorter side is the
     * diameter; the radar is centred in it.
     */
    draw(ctx, rect, view, minRadiusM) {
      const started = performance.now();
      const dpr = ctx.getTransform().a || 1;
      const diameter = Math.min(rect.width, rect.height);
      const R = diameter / 2;
      const cx = rect.x + rect.width / 2, cy = rect.y + rect.height / 2;
      const inner = R - 1.5;
      const scale = inner / view.radiusM;
      this.ensureScale(inner / minRadiusM, dpr);
      ctx.save();
      const plate = (half, corner) => {
        ctx.beginPath();
        ctx.roundRect(cx - half, cy - half, half * 2, half * 2, corner);
      };
      ctx.shadowColor = "rgba(31,28,23,0.22)";
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = RADAR_COLORS.rim;
      plate(R, 4);
      ctx.fill();
      ctx.shadowColor = "transparent";
      plate(inner, 2);
      ctx.clip();
      ctx.fillStyle = RADAR_COLORS.land;
      ctx.fillRect(cx - inner, cy - inner, inner * 2, inner * 2);
      if (this.data) {
        const range = tileRange(view.at, view.radiusM * Math.SQRT2 + 4);
        const before = this.tiles.size;
        const complete = this.ensureTiles(range, view.at);
        this.ensureSheet(range, complete, this.tiles.size !== before);
        const s = this.sheet;
        const tilePx = Math.ceil(RADAR_TILE_M * this.ppm);
        const k2 = scale * RADAR_TILE_M / tilePx;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-view.rotation);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(
          s.canvas,
          scale * (s.x0 * RADAR_TILE_M - view.at[0]),
          scale * (view.at[1] - (s.y1 + 1) * RADAR_TILE_M),
          s.canvas.width * k2,
          s.canvas.height * k2
        );
        ctx.restore();
      }
      const route = view.route;
      if (route && route.length >= 4) {
        const reach = view.radiusM * 1.5;
        const pathOf = (from, to) => {
          ctx.beginPath();
          let pen = false;
          for (let i = from; i < to; i++) {
            const x = route[i * 2], y = route[i * 2 + 1];
            if (Math.abs(x - view.at[0]) > reach || Math.abs(y - view.at[1]) > reach) {
              pen = false;
              continue;
            }
            const o = radarOffset([x - view.at[0], y - view.at[1]], view.rotation, scale);
            if (pen) ctx.lineTo(cx + o[0], cy + o[1]);
            else ctx.moveTo(cx + o[0], cy + o[1]);
            pen = true;
          }
        };
        const n = route.length / 2;
        const split = Math.max(0, Math.min(n - 1, view.routeIndex));
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        if (split > 0) {
          pathOf(0, split + 1);
          ctx.strokeStyle = RADAR_COLORS.routePassed;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        pathOf(split, n);
        ctx.strokeStyle = RADAR_COLORS.routeCasing;
        ctx.lineWidth = 6.5;
        ctx.stroke();
        ctx.strokeStyle = RADAR_COLORS.route;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      if (view.area) {
        const o = radarOffset([view.area.at[0] - view.at[0], view.area.at[1] - view.at[1]], view.rotation, scale);
        const ringPx = view.area.radiusM * scale;
        ctx.beginPath();
        ctx.rect(cx - inner, cy - inner, inner * 2, inner * 2);
        ctx.moveTo(cx + o[0] + ringPx, cy + o[1]);
        ctx.arc(cx + o[0], cy + o[1], ringPx, 0, Math.PI * 2);
        ctx.fillStyle = RADAR_COLORS.areaShade;
        ctx.fill("evenodd");
        ctx.beginPath();
        ctx.arc(cx + o[0], cy + o[1], ringPx, 0, Math.PI * 2);
        ctx.strokeStyle = RADAR_COLORS.place;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      if (view.places?.length) {
        const ringR = diameter < 120 ? 3 : 3.5;
        for (const place of view.places) {
          const o = radarOffset([place[0] - view.at[0], place[1] - view.at[1]], view.rotation, scale);
          const placed = clampToEdge(o, inner - ringR - 2);
          ctx.globalAlpha = placed.clamped ? 0.6 : 1;
          ctx.beginPath();
          ctx.arc(cx + placed.at[0], cy + placed.at[1], ringR, 0, Math.PI * 2);
          ctx.fillStyle = "#fbf8f2";
          ctx.fill();
          ctx.strokeStyle = RADAR_COLORS.place;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      ctx.save();
      const north = radarOffset([0, 1], view.rotation, 1);
      ctx.font = `700 ${diameter < 120 ? 8 : 9}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const [nx, ny] = clampToEdge([north[0] * R * 2, north[1] * R * 2], R - (diameter < 120 ? 8 : 9)).at;
      ctx.fillStyle = RADAR_COLORS.rim;
      ctx.beginPath();
      ctx.arc(cx + nx, cy + ny, diameter < 120 ? 6 : 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = RADAR_COLORS.rider;
      ctx.fillText("N", cx + nx, cy + ny + 0.5);
      if (view.destination) {
        const o = radarOffset([view.destination[0] - view.at[0], view.destination[1] - view.at[1]], view.rotation, scale);
        const pinRim = inner - 9;
        const placed = clampToEdge(o, pinRim);
        ctx.translate(cx + placed.at[0], cy + placed.at[1]);
        ctx.fillStyle = plateTheme.red;
        ctx.strokeStyle = "#fbf8f2";
        ctx.lineWidth = 2;
        if (placed.clamped) {
          ctx.rotate(placed.angle);
          ctx.beginPath();
          ctx.moveTo(8, 0);
          ctx.lineTo(-5, -6.5);
          ctx.lineTo(-2.5, 0);
          ctx.lineTo(-5, 6.5);
          ctx.closePath();
          ctx.stroke();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fill();
          ctx.fillStyle = "#071E2B";
          ctx.beginPath();
          ctx.arc(0, 0, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(view.angle - view.rotation + Math.PI / 2);
      const k = diameter < 120 ? 0.8 : 1;
      ctx.fillStyle = RADAR_COLORS.rider;
      ctx.strokeStyle = "#fbf8f2";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -8 * k);
      ctx.lineTo(6 * k, 6.5 * k);
      ctx.lineTo(0, 3.5 * k);
      ctx.lineTo(-6 * k, 6.5 * k);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      ctx.restore();
      const ms = performance.now() - started;
      this.stats.frames++;
      this.stats.drawMs += ms;
      if (ms > this.stats.maxMs) this.stats.maxMs = ms;
    }
  };

  // src/canalRecall/game/utilityTuck.ts
  var UTILITY_STATES = { MENU: 0, MAP_SELECT: 1, LOADING: 2, RACING: 4, FINISHED: 5, PAUSED: 6 };
  function utilityVisibility({ state, utilityOpen, phone = false }) {
    if (state === UTILITY_STATES.FINISHED || state === UTILITY_STATES.LOADING) return "none";
    if (phone && state === UTILITY_STATES.PAUSED) return "none";
    if (utilityOpen) return "shown";
    if (state === UTILITY_STATES.RACING) return phone ? "pause-button" : "tuckable";
    return "shown";
  }
  function revealOnEnter(enteringTuckable, introRunning) {
    return enteringTuckable && !introRunning;
  }
  var UTILITY_CARD_CLEARANCE = 6;
  function utilityBlockedByCards(buttons, cards, clearance = UTILITY_CARD_CLEARANCE) {
    for (const card of cards) {
      if (!card || card.right <= card.left || card.bottom <= card.top) continue;
      for (const b of buttons) {
        if (b.right <= b.left || b.bottom <= b.top) continue;
        if (b.left < card.right + clearance && b.right > card.left - clearance && b.top < card.bottom + clearance && b.bottom > card.top - clearance) return true;
      }
    }
    return false;
  }

  // src/canalRecall/cardKindLabel.ts
  function camel(raw) {
    return raw.trim().toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map((part, index2) => index2 === 0 ? part : part[0].toUpperCase() + part.slice(1)).join("");
  }
  function kindLabel(raw) {
    const text = String(raw || "").trim();
    if (!text) return "";
    const key = `kind.${camel(text)}`;
    return key in CATALOGS.en ? t(key) : text.charAt(0).toUpperCase() + text.slice(1);
  }

  // src/canalRecall/game/footerFit.ts
  var FOOTER_SEPARATOR = " \xB7 ";
  function fitFooterItems(items, maxWidth, measure) {
    const kept = items.filter((item) => item.text);
    const join = (list2) => list2.map((item) => item.text).join(FOOTER_SEPARATOR);
    while (kept.length > 1 && measure(join(kept)) > maxWidth) {
      let lowest = 0;
      kept.forEach((item, index2) => {
        if (item.rank < kept[lowest].rank) lowest = index2;
      });
      kept.splice(lowest, 1);
    }
    return join(kept);
  }

  // src/canalRecall/game/routeRemaining.ts
  function routeSuffixLengths(path) {
    const suffix = new Float64Array(path.length);
    for (let i = path.length - 2; i >= 0; i--) {
      suffix[i] = suffix[i + 1] + Math.hypot(path[i + 1].x - path[i].x, path[i + 1].y - path[i].y);
    }
    return suffix;
  }
  function remainingRouteDistance(path, player, finish, cache) {
    const straight = Math.hypot(finish.x - player.x, finish.y - player.y);
    if (!path || path.length < 2 || !Number.isFinite(player.x) || !Number.isFinite(player.y)) return { distance: straight, cache: null };
    const memo = cache && cache.path === path ? cache : { path, suffix: routeSuffixLengths(path) };
    let best = Infinity;
    let bestRemaining = straight;
    for (let i = 0; i + 1 < path.length; i++) {
      const a = path[i], b = path[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y;
      const len2 = dx * dx + dy * dy;
      const t2 = len2 > 0 ? Math.max(0, Math.min(1, ((player.x - a.x) * dx + (player.y - a.y) * dy) / len2)) : 0;
      const px = a.x + dx * t2, py = a.y + dy * t2;
      const offset = Math.hypot(player.x - px, player.y - py);
      if (offset < best) {
        best = offset;
        bestRemaining = offset + Math.sqrt(len2) * (1 - t2) + memo.suffix[i + 1];
      }
    }
    const last = path[path.length - 1];
    const distance = bestRemaining + Math.hypot(finish.x - last.x, finish.y - last.y);
    return { distance: Math.max(straight, distance), cache: memo };
  }

  // src/canalRecall/drive/chaseCloseness.ts
  var CLOSE_SPEED_FROM = 0.15;
  var CLOSE_SPEED_FULL = 0.55;
  var CLOSE_BEND_BACK_M = 18;
  var CLOSE_BEND_CLEAR_M = 65;
  var BEND_DEG = 35;
  var CLOSE_IN_TAU_S = 1.6;
  var CLOSE_OUT_TAU_S = 0.55;
  var clamp014 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  var smooth3 = (t2) => {
    const x = clamp014(t2);
    return x * x * (3 - 2 * x);
  };
  function closenessTarget(speedFraction, bendAheadM) {
    const speed = smooth3((speedFraction - CLOSE_SPEED_FROM) / (CLOSE_SPEED_FULL - CLOSE_SPEED_FROM));
    const bend = Number.isFinite(bendAheadM) ? smooth3((bendAheadM - CLOSE_BEND_BACK_M) / (CLOSE_BEND_CLEAR_M - CLOSE_BEND_BACK_M)) : 1;
    return speed * bend;
  }
  function stepCloseness(current2, target, dtS, reducedMotion = false) {
    if (!Number.isFinite(current2)) return clamp014(target);
    if (reducedMotion || !(dtS > 0)) return clamp014(target);
    const tau = target < current2 ? CLOSE_OUT_TAU_S : CLOSE_IN_TAU_S;
    const next = current2 + (target - current2) * (1 - Math.exp(-Math.min(dtS, 0.25) / tau));
    return Math.abs(target - next) < 1e-3 ? clamp014(target) : clamp014(next);
  }
  function bendAhead(path, at, pxPerM, hint2 = 0, lookM = 90, stepM = 8) {
    const n = path?.length ?? 0;
    if (!path || n < 2 || !(pxPerM > 0)) return { distanceM: Infinity, index: 0 };
    let best = -1, bestD = Infinity;
    const scan = (from, to) => {
      for (let i = Math.max(0, from); i < Math.min(n, to); i++) {
        const d = (path[i].x - at.x) ** 2 + (path[i].y - at.y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
    };
    scan(hint2 - 20, hint2 + 60);
    if (best < 0 || bestD > (40 * pxPerM) ** 2) scan(0, n);
    if (bestD > (40 * pxPerM) ** 2) return { distanceM: Infinity, index: Math.max(0, best) };
    const step = stepM * pxPerM;
    const samples = [path[best]];
    let carried = 0;
    let travelled = 0;
    for (let i = best; i < n - 1 && travelled < lookM * pxPerM + step; i++) {
      const a = path[i], b = path[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len <= 0) continue;
      let s = step - carried;
      while (s <= len) {
        samples.push({ x: a.x + (b.x - a.x) * (s / len), y: a.y + (b.y - a.y) * (s / len) });
        s += step;
      }
      carried = len - (s - step);
      travelled += len;
    }
    if (samples.length < 3) return { distanceM: Infinity, index: best };
    const heading = (p, q) => Math.atan2(q.y - p.y, q.x - p.x);
    const first = heading(samples[0], samples[1]);
    for (let k = 1; k < samples.length - 1; k++) {
      const h = heading(samples[k], samples[k + 1]);
      const turn = Math.abs(Math.atan2(Math.sin(h - first), Math.cos(h - first))) * 180 / Math.PI;
      if (turn > BEND_DEG) return { distanceM: k * stepM, index: best };
    }
    return { distanceM: Infinity, index: best };
  }
  function chaseCloseEnabled(search) {
    try {
      return new URLSearchParams(search).get("chaseClose") !== "0";
    } catch {
      return true;
    }
  }

  // src/canalRecall/game/mapMarker.ts
  var TAG_HEIGHT = 30;
  var PAD = 11;
  var GAP2 = 6;
  var MARGIN = 12;
  function tagBox(tag, textWidth) {
    const w = Math.min(tag.maxWidth, Math.ceil(textWidth) + PAD * 2);
    return { x: Math.max(MARGIN, Math.min(tag.within - w - MARGIN, tag.x - w / 2)), y: tag.y - TAG_HEIGHT / 2, w, h: TAG_HEIGHT };
  }
  function drawMapTag(ctx, tag) {
    const lead = tag.lead ? `500 13px ${hudSurface.fontUi}` : "", main = `600 14px ${hudSurface.fontUi}`;
    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = lead || main;
    const leadWidth = tag.lead ? ctx.measureText(tag.lead).width + GAP2 : 0;
    ctx.font = main;
    const box2 = tagBox(tag, leadWidth + ctx.measureText(tag.text).width);
    if (tag.anchor) {
      ctx.strokeStyle = hudSurface.cardSolid;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tag.anchor.x, box2.y + box2.h);
      ctx.lineTo(tag.anchor.x, tag.anchor.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(tag.anchor.x, tag.anchor.y, tag.strong ? 6 : 4, 0, Math.PI * 2);
      ctx.fillStyle = tag.strong ? hudSurface.accent : hudSurface.ink;
      ctx.fill();
      ctx.stroke();
    }
    ctx.shadowColor = hudSurface.shadow;
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = hudSurface.cardSolid;
    ctx.beginPath();
    ctx.roundRect(box2.x, box2.y, box2.w, box2.h, 6);
    ctx.fill();
    ctx.shadowColor = "transparent";
    if (tag.strong) {
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = hudSurface.accent;
      ctx.stroke();
    }
    const middle = box2.y + box2.h / 2 + 0.5;
    if (tag.lead) {
      ctx.font = lead;
      ctx.fillStyle = hudSurface.inkMuted;
      ctx.fillText(tag.lead, box2.x + PAD, middle);
    }
    ctx.font = main;
    ctx.fillStyle = hudSurface.ink;
    ctx.fillText(tag.text, box2.x + PAD + leadWidth, middle, box2.w - PAD * 2 - leadWidth);
    ctx.restore();
    return box2;
  }

  // src/canalRecall/game/pauseCard.ts
  function formatPauseTime(seconds) {
    const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    const two = (n) => String(n).padStart(2, "0");
    return h ? `${h}:${two(m)}:${two(sec)}` : `${two(m)}:${two(sec)}`;
  }
  function pauseStatsText(t2, ride) {
    const vars = { time: formatPauseTime(ride.timeS), km: formatRideDistance(ride.km, { routed: true }).replace(/ km$/, "") };
    return !ride.freeRide && ride.attempts > 0 ? t2("ride.pauseSummary", { ...vars, correct: ride.correct, attempts: ride.attempts }) : t2("ride.pauseStats", vars);
  }

  // src/canalRecall/game/presentationRuntime.ts
  var steepCapCache = null;
  var steepCap = () => (steepCapCache ??= { cap: (() => {
    try {
      return steepLineCapFromQuery(globalThis.location?.search ?? "");
    } catch {
      return steepLineCapFromQuery("");
    }
  })() }).cap;
  var RIDE_DOCK_M = 40;
  var INK2 = "#1f1c17";
  var MUTED2 = "#5f584d";
  var BODY2 = "#2e2a23";
  var ACCENT2 = "#8a4a18";
  var GOOD = "#8a4a18";
  var COPPER2 = "#c9844a";
  var RULE2 = "rgba(31,28,23,0.16)";
  var UTILITY_REVEAL_MS = 3e3;
  var FERRY_DOCK_HINT_PX = 150 * 3;
  var RADAR_OVERVIEW_URL = "../data/extracts/amsterdam/own-map-v1/overview.json.gz";
  var STEERING_KEYS = /* @__PURE__ */ new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d", "W", "A", "S", "D", " ", "Shift"]);
  var chaseCloseOn;
  function arrivalCardOnCanvas() {
    try {
      return urlParams(globalThis.location?.search ?? "").get("arrivalCard") === "canvas";
    } catch {
      return false;
    }
  }
  function fpsZoomOn() {
    try {
      return urlParams(globalThis.location?.search ?? "").get("fpsZoom") !== "0";
    } catch {
      return true;
    }
  }
  function fpsRiderFxHidden() {
    try {
      return urlParams(globalThis.location?.search ?? "").get("fpsRiderFx") !== "0";
    } catch {
      return true;
    }
  }
  function fpsDragOn() {
    try {
      return urlParams(globalThis.location?.search ?? "").get("fpsDrag") !== "0";
    } catch {
      return true;
    }
  }
  var hudLabelCaps;
  function fpsHudLabelCaps() {
    if (hudLabelCaps === void 0) {
      try {
        hudLabelCaps = fpsLabelCapsFromQuery(globalThis.location?.search ?? "");
      } catch {
        hudLabelCaps = null;
      }
    }
    return hudLabelCaps;
  }
  function wheelDeltaPx(event) {
    return event.deltaMode === 1 ? event.deltaY * 40 : event.deltaMode === 2 ? event.deltaY * 800 : event.deltaY;
  }
  var GamePresentationRuntime = class {
    /** Return focus to the canvas after a card action so keyboard driving resumes. */
    _reclaimKeyboardFocus() {
      const active = document.activeElement;
      if (active instanceof HTMLElement && active !== this.canvas) active.blur();
      try {
        this.canvas.focus({ preventScroll: true });
      } catch {
        this.canvas.focus();
      }
    }
    /** Logical canvas coordinates shared by mouse, pointer, and touch input. */
    _eventPoint(event) {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: 0, y: 0 };
      return { x: (event.clientX - rect.left) * CANVAS_W / rect.width, y: (event.clientY - rect.top) * CANVAS_H / rect.height };
    }
    // ---- Start-of-ride orientation flight ----
    /** Open the ride on an overview of start and destination, then fly down.
     *  Automated browsers skip it — dozens of specs inspect the driving camera
     *  straight after spawning — unless they set `__canalRecallForceIntro`. */
    _beginIntro() {
      const prepared = this._introPrepared;
      this._introPrepared = null;
      this._intro = null;
      const skip = this._skipNextIntro;
      this._skipNextIntro = false;
      const planned = skip ? null : prepared || this._planIntro();
      if (!planned) {
        this.camera.introOverview = 0;
        return;
      }
      this._intro = { plan: planned.plan, elapsed: 0, playZoom: planned.playZoom, overview: 1 };
      this.camera.resetPan();
      this.camera.rotation = 0;
      this.camera.introOverview = 1;
      this._applyIntroCamera(planned.plan.from.x, planned.plan.from.y, planned.plan.from.zoom);
    }
    /** The overview framing for this ride, or null when there is no flight. */
    _planIntro() {
      const player = this.player;
      const finish = this.track?.finishPoint;
      if (!player || !finish) return null;
      const forced = window.__canalRecallForceIntro;
      if (navigator.webdriver && !forced) return null;
      this._syncHudLayout();
      const layout = this._hudRects();
      const top2 = layout.destinationInRecall ? layout.recall.y + layout.recall.height : Math.max(layout.recall.y + layout.recall.height, layout.destination.y + layout.destination.height);
      const bottom = layout.dpad ? CANVAS_H - layout.dpad.bounds.y : 40;
      const playZoom = this.camera.zoom;
      const start = { x: player.x, y: player.y };
      const box2 = { width: CANVAS_W, height: CANVAS_H, top: top2 + 8, bottom: bottom + 8 };
      let from = introOverview(start, finish, box2, playZoom);
      const previous = { introOverview: this.camera.introOverview, rotation: this.camera.rotation };
      this.camera.introOverview = 1;
      this.camera.rotation = 0;
      for (let round = 0; round < 2; round++) {
        this._applyIntroCamera(from.x, from.y, from.zoom);
        this.vectorMap.sync(this.camera, this.osmLoader, this.canvas);
        this.vectorMap.setFerryTerminals?.(this.track, this.osmLoader);
        const a = this.camera.worldToScreen(start.x, start.y);
        const b = this.camera.worldToScreen(finish.x, finish.y);
        const worldSpan = Math.hypot(finish.x - start.x, finish.y - start.y) * from.zoom;
        const scale = Math.hypot(b.x - a.x, b.y - a.y) / worldSpan;
        if (!Number.isFinite(scale) || scale <= 0.05 || scale > 20) break;
        from = introOverview(start, finish, box2, playZoom, scale);
      }
      this.camera.introOverview = previous.introOverview;
      this.camera.rotation = previous.rotation;
      return { plan: introPlan(from, this.camera.reducedMotion), playZoom };
    }
    /** Aim the map at the overview while the loading screen is still up, so
     *  the city-scale tiles load there instead of in the flight's first frame
     *  (a ~2 s hitch at 4× CPU throttle). True when the caller should wait for
     *  the map to settle before racing. */
    _prepareIntro() {
      const planned = this._skipNextIntro ? null : this._planIntro();
      this._introPrepared = planned;
      if (!planned) return false;
      this.camera.resetPan();
      this.camera.rotation = 0;
      this.camera.introOverview = 1;
      this._applyIntroCamera(planned.plan.from.x, planned.plan.from.y, planned.plan.from.zoom);
      this.vectorMap.sync(this.camera, this.osmLoader, this.canvas);
      this.vectorMap.setFerryTerminals?.(this.track, this.osmLoader);
      return true;
    }
    /**
     * The start's loading holds (lane S1 #313): the ride-pose hold and the intro hold share one cap (10 s,
     * `?startHoldCap=` for the sweep; the intro keeps at least 1.8 s); after 1.5 s the loading line says the city is
     * being built; a hold that ends on its cap arms the reveal's dissolve. `?startHold=0` is today's 4 s / 1.8 s.
     * game-route.js calls it in place of `_waitForMapSettle(4000)` and `_waitForMapSettle(1800)`.
     */
    async _startHoldWait(kind) {
      if (!this._waitForMapSettle) return;
      const search = urlParams(window.location.search);
      const w = window;
      if (!startHoldEnabled(w.__canalRecallStartHold ?? search.get("startHold"))) {
        await this._waitForMapSettle(kind === "ride" ? 4e3 : 1800);
        return;
      }
      if (kind === "ride" || !this._startHold) this._startHold = { spentMs: 0, capped: false, holds: [] };
      const hold = this._startHold;
      const cap = startHoldCapMs(search.get("startHoldCap"));
      const capMs = kind === "ride" ? cap : introHoldCapMs(hold.spentMs, cap);
      const base = kind === "ride" ? "ride.load.settling" : "ride.load.findingWay";
      const started = performance.now();
      const token = this._loadToken;
      const mine = () => this._loadToken === token;
      if (this.state === GameState.LOADING) this.loadingProgress = Math.max(this.loadingProgress ?? 0, holdProgress(kind, 0));
      const timer = setInterval(() => {
        if (this.state !== GameState.LOADING) return;
        const elapsed = performance.now() - started;
        if (mine()) this.loadingProgress = Math.max(this.loadingProgress ?? 0, holdProgress(kind, elapsed));
        const key = startHoldMessageKey(elapsed, base);
        if (key !== base) this.loadingMessage = t(key);
      }, 250);
      this._startHoldTicking = true;
      try {
        await this._waitForMapSettle(capMs);
      } finally {
        clearInterval(timer);
        this._startHoldTicking = false;
      }
      const out = this._lastMapSettle;
      const ms = out?.ms ?? Math.round(performance.now() - started);
      hold.spentMs += ms;
      hold.capped = !!out?.timedOut;
      hold.holds.push({ kind, ms, capMs, timedOut: !!out?.timedOut, pending: out?.pending ?? [] });
      this._revealDissolve = hold.capped ? { at: -1, capped: true } : null;
    }
    /**
     * Under the loading screen, while a start hold waits (lane S1 #313): run the world's settle tick (ground, far and
     * baked tiers at the held camera) at 10 Hz desktop / 4 Hz touch. The game never synced the world while loading, so
     * the baked cells the aim planned stayed undrawn and far prisms stood in for them until the reveal.
     */
    /** The canal row built while the game loads (loadRow.ts), with one fact for the whole load. */
    _drawLoadingScreen(ctx, progress) {
      const now = performance.now();
      if (!this._loadRow) {
        let store = null;
        try {
          store = window.localStorage;
        } catch {
        }
        this._loadRow = startLoadRow((this.cityId || "amsterdam") === "amsterdam" ? nextLoadFact(store)[language()] : "", progress, now);
        this._loadRowStill = !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
        for (const face of ["600 20px Cabin", "500 condensed 40px Cabin", "700 condensed 20px Cabin"]) void document.fonts?.load(face).catch(() => {
        });
      }
      const row = this._loadRow;
      const here = !row.place && !row.stale && progress >= HOLD_FROM && this.player ? neighborhoodAt(this.neighborhoods ?? [], this.player.x, this.player.y)?.name : "";
      stepLoadRow(row, progress, now, here || "");
      const { safeTop = 0, safeBottom = 0 } = this.viewport ?? {};
      drawLoadRow(ctx, { width: CANVAS_W, height: CANVAS_H, safeTop, safeBottom }, row, {
        title: t("ride.load.didYouKnow"),
        credit: t("ride.load.credit"),
        failure: this._loadFailed ? this.loadingMessage : null
      }, this._loadRowStill);
    }
    _tickHeldWorld() {
      if (!this._startHoldTicking) return;
      const view = this.vectorMap;
      if (!view?.settleTick) return;
      const now = performance.now();
      let touch = false;
      try {
        touch = !!window.matchMedia?.("(pointer: coarse)")?.matches;
      } catch {
      }
      if (!startHoldTicks(touch) || !startHoldTickDue(now, this._startHoldTickAt, touch)) return;
      this._startHoldTickAt = now;
      try {
        view.settleTick();
      } catch (error) {
        console.warn("start hold tick", error);
        this._startHoldTicking = false;
      }
    }
    /** Paint the loading screen over the first ~600 ms of the ride after a capped hold (startHold.ts revealDissolveAlpha). */
    _drawRevealDissolve(ctx) {
      const d = this._revealDissolve;
      if (!d || this.state === GameState.LOADING) return;
      const now = performance.now();
      if (d.at < 0) d.at = now;
      const alpha = revealDissolveAlpha(now - d.at, d.capped);
      if (alpha <= 0) {
        this._revealDissolve = null;
        return;
      }
      ctx.save();
      ctx.globalAlpha = alpha;
      this._drawLoadingScreen(ctx, 1);
      ctx.restore();
    }
    /** The zoom to save as the player's: the flight's landing zoom while one owns the camera (introFlight.ts playerZoom). */
    _playerZoom() {
      return playerZoom(this.camera.zoom, this._intro, this.state === GameState.LOADING ? this._introPrepared : null);
    }
    /** Apply a saved zoom. A flight in progress keeps the camera and lands on it instead. */
    _setPlayerZoom(zoom) {
      if (this._intro) {
        this._intro.playZoom = zoom;
        return;
      }
      if (this._introPrepared) this._introPrepared.playZoom = zoom;
      this.camera.zoom = zoom;
    }
    _applyIntroCamera(x, y, zoom) {
      this.camera.x = x;
      this.camera.y = y;
      this.camera.zoom = zoom;
    }
    /** Advance the flight. True while it still owns the frame. Any input skips
     *  it: the flight is orientation, never a gate in front of the controls. */
    _updateIntro(dt) {
      const intro = this._intro;
      const player = this.player;
      if (!intro || !player) return false;
      const to = { ...this.camera.followPosition(player), zoom: intro.playZoom };
      intro.elapsed += dt;
      const frame = this.input.anyInput ? { ...to, overview: 0, done: true } : introFrame(intro.plan, to, intro.elapsed);
      this._applyIntroCamera(frame.x, frame.y, frame.zoom);
      intro.overview = frame.overview;
      this.camera.introOverview = frame.overview;
      const cam = this.camera;
      const wanted = cam.followRotation(player);
      const delta = Math.atan2(Math.sin(wanted), Math.cos(wanted));
      cam.rotation = delta * (1 - frame.overview);
      if (frame.done) {
        cam.zoom = intro.playZoom;
        cam.introOverview = 0;
        this._intro = null;
        return false;
      }
      return true;
    }
    /** "You" and the way to the destination, while the overview is up. The
     *  destination pin itself is the renderer's; it is screen-sized, so it
     *  already reads at city scale. No street or canal names are drawn. */
    _renderIntroOverlay() {
      const intro = this._intro;
      const player = this.player;
      if (!intro || !player || intro.overview <= 0.02) return;
      const ctx = this.ctx;
      const surface = window.CanalRecallUi.hudSurface;
      const alpha = Math.min(1, intro.overview * 1.4);
      const here = this.camera.worldToScreen(player.x, player.y);
      const finish = this.camera.worldToScreen(this.track.finishPoint.x, this.track.finishPoint.y);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = surface.arrow;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 7]);
      ctx.beginPath();
      ctx.moveTo(here.x, here.y);
      ctx.lineTo(finish.x, finish.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const pulse = intro.elapsed % 1.2 / 1.2;
      ctx.strokeStyle = surface.arrow;
      ctx.lineWidth = 3;
      ctx.globalAlpha = alpha * (1 - pulse);
      ctx.beginPath();
      ctx.arc(here.x, here.y, 10 + pulse * 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = surface.arrow;
      ctx.strokeStyle = "#fbf8f2";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(here.x, here.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawMapTag(ctx, { x: here.x, y: here.y - 32, text: t("ride.you"), maxWidth: 120, within: CANVAS_W });
      const layout = this._hudRects();
      const hintY = layout.dpad ? layout.dpad.cy : CANVAS_H - 28;
      const hint2 = t(layout.mode === "compact" ? "ride.tapToStart" : "ride.keyToStart");
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `500 14px ${surface.fontUi}`;
      const hintWidth = ctx.measureText(hint2).width + 24;
      this.hud.paperCard(ctx, { x: Math.round(CANVAS_W / 2 - hintWidth / 2), y: hintY - 16, width: hintWidth, height: 32 }, { radius: 6 });
      ctx.fillStyle = surface.inkMuted;
      ctx.fillText(hint2, CANVAS_W / 2, hintY + 1);
      ctx.restore();
    }
    /** Canvas camera controls and card hit targets belong with the presentation layer. */
    _setupCameraGestures() {
      let dragging = false, moved = false, lastX = 0, lastY = 0, downX = 0, downY = 0, pinchDistance = 0;
      let detachedBeforeDrag = false;
      let looking = false;
      const livePinch = /* @__PURE__ */ new Map();
      const syncZoom = () => {
        for (const id of ["camera-zoom", "live-zoom"]) {
          const input2 = document.getElementById(id);
          if (input2) input2.value = String(this.camera.zoom);
        }
      };
      const twistable = () => this.state !== GameState.MENU && isPitchedView(this.viewMode) && !this.camera.turnsItself;
      let persistTwistTimer = 0;
      const twist = (clockwiseDeg) => {
        if (!clockwiseDeg) return;
        const cam = this.camera;
        const before = Number.isFinite(cam.bearingOffset) ? cam.bearingOffset * 180 / Math.PI : 0;
        const after = bearingAfterTwist(before, clockwiseDeg);
        cam.bearingOffset = after * Math.PI / 180;
        if (cam.detached) cam.rotation -= clockwiseDeg * Math.PI / 180;
        window.clearTimeout(persistTwistTimer);
        persistTwistTimer = window.setTimeout(() => this._nudgeCameraBearing?.(0), 300);
      };
      let lastCtrlWheel = -Infinity;
      this.canvas.addEventListener("wheel", (event) => {
        if (this.state === GameState.MENU) return;
        event.preventDefault();
        const twistDeg = wheelTwistDegrees(event);
        if (twistDeg !== null) {
          if (twistable()) twist(twistDeg);
          return;
        }
        if (fpsZoomOn() && this.vectorMap.fpsActive?.() && this.vectorMap.fpsZoomBy) {
          if (event.ctrlKey) lastCtrlWheel = performance.now();
          if (event.ctrlKey || Math.abs(event.deltaY) >= Math.abs(event.deltaX)) this.vectorMap.fpsZoomBy(Math.exp(-wheelDeltaPx(event) * 2e-3));
          return;
        }
        if (event.ctrlKey) {
          lastCtrlWheel = performance.now();
          this.camera.zoom = Math.min(this.camera.maxZoom, Math.max(this.camera.minZoom, this.camera.zoom * Math.exp(-event.deltaY * 2e-3)));
          this._zoomTouchedByPlayer = true;
          this._playerZoomPending = true;
        } else this.camera.pan(event.deltaX, event.deltaY);
        syncZoom();
      }, { passive: false });
      let twistState = startTwist();
      let gestureScale = 1;
      this.canvas.addEventListener("gesturestart", (event) => {
        event.preventDefault();
        twistState = startTwist();
        gestureScale = 1;
      });
      this.canvas.addEventListener("gesturechange", (event) => {
        event.preventDefault();
        const gesture = event;
        if (twistable()) twist(twistStep(twistState, gesture.rotation));
        const scale = Number.isFinite(gesture.scale) && gesture.scale > 0 ? gesture.scale : 1;
        const wheelZooming = performance.now() - lastCtrlWheel < WHEEL_PINCH_GRACE_MS;
        if (this.state !== GameState.MENU && livePinch.size < 2 && !wheelZooming && scale !== gestureScale) {
          this.camera.zoom = Math.min(this.camera.maxZoom, Math.max(this.camera.minZoom, this.camera.zoom * scale / gestureScale));
          this._zoomTouchedByPlayer = true;
          this._playerZoomPending = true;
          syncZoom();
        }
        gestureScale = scale;
      });
      this.canvas.addEventListener("gestureend", (event) => {
        event.preventDefault();
      });
      this.canvas.addEventListener("touchstart", (event) => {
        for (const touch of event.changedTouches) {
          const point = this._eventPoint(touch);
          if (!window.CanalRecallUi.isInsideDpad(point, this.input.dpad)) livePinch.set(touch.identifier, point);
        }
        const points = [...livePinch.values()];
        if (points.length === 2) {
          pinchDistance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
          if (dragging) {
            dragging = false;
            if (looking) {
              looking = false;
              this.vectorMap.fpsLookRelease?.();
            }
            if (!detachedBeforeDrag) this.camera.resetPan();
          }
        }
      }, { passive: true });
      this.canvas.addEventListener("touchmove", (event) => {
        let changed = false;
        for (const touch of event.changedTouches) if (livePinch.has(touch.identifier)) {
          livePinch.set(touch.identifier, this._eventPoint(touch));
          changed = true;
        }
        const points = [...livePinch.values()];
        if (!changed || points.length !== 2) return;
        event.preventDefault();
        const distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
        if (pinchDistance > 0 && distance > 0) {
          this.camera.zoom = Math.min(this.camera.maxZoom, Math.max(this.camera.minZoom, this.camera.zoom * distance / pinchDistance));
          this._zoomTouchedByPlayer = true;
          this._playerZoomPending = true;
          syncZoom();
        }
        pinchDistance = distance;
      }, { passive: false });
      const endPinch = (event) => {
        for (const touch of event.changedTouches) livePinch.delete(touch.identifier);
        if (livePinch.size < 2) pinchDistance = 0;
      };
      this.canvas.addEventListener("touchend", endPinch, { passive: true });
      this.canvas.addEventListener("touchcancel", endPinch, { passive: true });
      const revealUtility = () => {
        this._utilityRevealUntil = performance.now() + UTILITY_REVEAL_MS;
      };
      this.canvas.addEventListener("pointerdown", (event) => {
        if (!window.CanalRecallUi.isInsideDpad(this._eventPoint(event), this.input.dpad)) revealUtility();
      });
      let lastMouse = { x: 0, y: 0 };
      window.addEventListener("mousemove", (event) => {
        this._utilityPointer = { x: event.clientX, y: event.clientY };
        if (Math.hypot(event.clientX - lastMouse.x, event.clientY - lastMouse.y) > 2) revealUtility();
        lastMouse = { x: event.clientX, y: event.clientY };
        this.hud.hoverPoint = this._eventPoint(event);
        if (event.target === this.canvas && this._overCardAction(this.hud.hoverPoint)) this.canvas.style.cursor = "pointer";
      }, { passive: true });
      window.addEventListener("keydown", (event) => {
        if (!STEERING_KEYS.has(event.key)) revealUtility();
      }, { passive: true });
      this.canvas.addEventListener("pointerdown", (event) => {
        if (event.button !== 0 || this.state === GameState.MENU || livePinch.size >= 2 || window.CanalRecallUi.isInsideDpad(this._eventPoint(event), this.input.dpad)) return;
        if (this._debugMode && this._debugLinkBounds) {
          const point = this._eventPoint(event);
          if (this._debugLinkBounds.some((b) => point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h)) return;
        }
        dragging = true;
        moved = false;
        detachedBeforeDrag = !!this.camera.detached;
        downX = lastX = event.clientX;
        downY = lastY = event.clientY;
        this.canvas.setPointerCapture(event.pointerId);
      });
      this.canvas.addEventListener("pointermove", (event) => {
        if (!dragging || livePinch.size >= 2) return;
        if (Math.hypot(event.clientX - downX, event.clientY - downY) > 6) moved = true;
        if (!moved) return;
        if (fpsDragOn() && this.vectorMap.fpsActive?.() && this.vectorMap.fpsLookBy) {
          this.vectorMap.fpsLookBy(event.clientX - lastX, event.clientY - lastY);
          looking = true;
        } else this.camera.pan(lastX - event.clientX, lastY - event.clientY);
        lastX = event.clientX;
        lastY = event.clientY;
      });
      this.canvas.addEventListener("pointercancel", () => {
        dragging = false;
        if (looking) {
          looking = false;
          this.vectorMap.fpsLookRelease?.();
        }
      });
      this.canvas.addEventListener("pointerup", (event) => {
        if (looking) {
          looking = false;
          this.vectorMap.fpsLookRelease?.();
        }
        if (dragging && !moved) {
          const { x, y } = this._eventPoint(event);
          const hit = (bounds) => x >= bounds.x && x <= bounds.x + bounds.w && y >= bounds.y && y <= bounds.y + bounds.h;
          const finish = this.state === GameState.FINISHED && this._finishButtonBounds?.find(hit);
          if (finish) this._runFinishTap(finish.id);
          else if (this._recenterBtnBounds && hit(this._recenterBtnBounds)) this._recenterCamera();
          else if (this._landmarkCloseBounds && hit(this._landmarkCloseBounds)) this._clearLandmarkNotice();
          else if (this._landmarkActionBounds && hit(this._landmarkActionBounds)) this._noticeLandmark();
          else if (this._landmarkCardBounds && hit(this._landmarkCardBounds)) this._expandLandmarkNotice();
          else if (this.freeRide && this.state === GameState.RACING) this._freeRideClick(x, y, event.clientX, event.clientY);
          else this._inspectBuildingAt(event.clientX, event.clientY);
        }
        dragging = false;
      });
    }
    /** The canvas arrival card's action under a canvas point (logical units, as `_eventPoint` returns), or null. */
    _overCardAction(point) {
      if (!point) return null;
      const bounds = this.state === GameState.FINISHED ? this._finishButtonBounds : null;
      const hit = bounds?.find((b) => point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h);
      return hit ? hit.id : null;
    }
    /** True while a DOM overlay owns the screen — quiz, utility, or article. */
    _overlayOpen() {
      if (this._utilityOpen) return true;
      if (this._prompt && this._prompt.style.display !== "none" && this._prompt.style.display !== "") {
        return true;
      }
      const panel = document.getElementById("landmark-panel");
      return !!panel && getComputedStyle(panel).display !== "none";
    }
    /** One teaching surface at a time — see `teachingSurface.ts`. */
    _teachingGate() {
      const promptVisible = !!(this._prompt && this._prompt.style.display !== "none" && this._prompt.style.display !== "");
      const panel = document.getElementById("landmark-panel");
      const landmarkPanelOpen = !!panel && getComputedStyle(panel).display !== "none";
      return {
        // A silent pass has no card; only its name is withheld. A junction call has no card either, but it is a question.
        quizOpen: !!this.quizPromptName && !this._silentPass || !!this._junctionAsked(),
        feedbackVisible: !!this.quizFeedback,
        promptVisible,
        utilityOpen: !!this._utilityOpen || landmarkPanelOpen
      };
    }
    /** Active city catalog entry (extract path, centre, geocode bounds). */
    _activeCity() {
      const Prefs = window.CanalRecallPreferences;
      const id = this.cityId || Prefs && Prefs.DEFAULT_CITY_ID || "amsterdam";
      return Prefs && Prefs.cityById ? Prefs.cityById(id) : {
        id,
        name: id,
        extractPath: `../data/extracts/${id}`,
        center: { lat: 52.372851, lng: 4.8936 },
        geocodeSuffix: `, ${id}`,
        geocodeViewbox: [4.72, 52.43, 5.12, 52.27],
        provinceCaption: "",
        curatedPois: []
      };
    }
    _curatedRoutePois() {
      const curated = this._activeCity().curatedPois || [];
      return curated.map((poi) => ({ ...poi }));
    }
    _cityDisplayName() {
      return this._activeCity().name || "Amsterdam";
    }
    /** The destination as the ride may show it: with any street or water name
     *  from this track hidden, so "Keizersgrachtkerk" cannot answer the
     *  Keizersgracht question. The arrival card still shows the real name. */
    /**
     * What the destination readout says is left (R2-10, #302): the planned route from the rider to the finish
     * (routeRemaining.ts), so the start says the route's length, as the landing's Today's ride card does, and not
     * the straight line. With no planned path, the straight line as before.
     */
    _hudDistanceToFinishPx() {
      if (this.hud && !this.hud.formatKm) this.hud.formatKm = (km) => formatRideDistance(km, { routed: true });
      const player = this.player;
      if (!player) return 0;
      const { distance, cache } = remainingRouteDistance(this.routePath, player, this.track.finishPoint, this._routeRemainingCache);
      this._routeRemainingCache = cache;
      return distance;
    }
    _destinationLabel() {
      const name = placeName(this.routeTo?.name || "");
      const asking = this.quizPromptName || this._junctionAsked();
      const key = `${name}|${asking}`;
      if (this._destinationLabelKey !== key) {
        this._destinationLabelKey = key;
        this._destinationLabelText = asking ? maskSpoiledName(name, [asking]) : name;
      }
      return this._destinationLabelText || name;
    }
    /** Re-layout when the window no longer matches the last layout. Phones can
     *  settle their width after load (980 → 390 in iPhone emulation) without a
     *  resize event reaching the game, which left the whole HUD drawn at ~47%
     *  scale with 5 px text (UI review 2026-09-26). One comparison per frame. */
    _syncViewportSize() {
      const key = `${window.innerWidth}x${window.innerHeight}@${window.devicePixelRatio || 1}`;
      if (key === this._viewportKey) return;
      this._viewportKey = key;
      if (typeof this._resize === "function") this._resize();
    }
    _placeNameCache;
    /** A pier, dock or neighbourhood as the ride may say it now: named, unless the name gives a question away (the stop
     *  "Buiksloterweg" while the Buiksloterweg is asked, 2026-12-22). `fallback` is the plain word for it. */
    _placeNameNow(name, fallback) {
      const names = cardWithheldNames(this);
      if (!name || !names.length) return name;
      const key = names.join("\0");
      if (this._placeNameCache?.key !== key) this._placeNameCache = { key, spoils: /* @__PURE__ */ new Map() };
      const known = this._placeNameCache.spoils;
      if (!known.has(name)) known.set(name, textSpoils(name, names));
      return known.get(name) ? fallback : name;
    }
    /**
     * The aboard notice: departure pier and allowed destination(s). On a phone it
     * sits below the plaque and minimap; on desktop between the top cards.
     */
    _renderFerryNotice(player, showMiniMap) {
      this._ferryNoticeBottom = 0;
      if (this.freeRide) return;
      const handoverNotice = !player.ferryOrigin ? handoverNoticeState(player.ferryHandover) : null;
      if (!player.ferryOrigin && !handoverNotice) return;
      const ctx = this.ctx;
      const layout = this._hudRects();
      const top2 = layout.mode === "compact" ? Math.max(layout.recall.y + layout.recall.height, showMiniMap ? layout.minimap.y + layout.minimap.height : 0) + 10 : this.camera.detached ? 118 : rideHudOn() ? 16 : 72;
      let title;
      let line2;
      let alpha = 1;
      if (handoverNotice) {
        title = this._placeNameNow(handoverNotice.title, t("ferry.docked"));
        line2 = handoverNotice.subtitle;
        alpha = handoverNotice.alpha;
      } else {
        const origin = player.ferryOrigin;
        const isCanalBoat = player.ferryVessel === "boat";
        title = t(isCanalBoat ? "ferry.boatFrom" : "ferry.ferryFrom", { name: this._placeNameNow(origin.name, t("ferry.pier")) });
        const near = player.ferryNearest && player.ferryNearest.distance <= FERRY_DOCK_HINT_PX ? player.ferryNearest : null;
        line2 = near ? t("ferry.steerIn", { name: this._placeNameNow(near.name, t("ferry.pier")), metres: Math.max(1, Math.round(near.distance / PIXELS_PER_METER)) }) : isCanalBoat ? t("ferry.anyDock") : t("ferry.dockAt", { name: this._placeNameNow(player.ferryDestinations || t("ferry.otherSide"), t("ferry.otherSide")) });
      }
      const surface = window.CanalRecallUi.hudSurface;
      const titleFont2 = `700 18px ${surface.fontPlaque}`, lineFont = `500 14px ${surface.fontUi}`;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.font = titleFont2;
      const titleWidth = ctx.measureText(title).width;
      ctx.font = lineFont;
      const room = CANVAS_W - 24 - 28;
      const lines = wrapText(ctx, line2, Math.min(room, 420), 2);
      const width = Math.min(room, Math.max(titleWidth, ...lines.map((text) => ctx.measureText(text).width))) + 28;
      const height = 38 + lines.length * 19;
      const x = Math.round((CANVAS_W - width) / 2);
      this.hud.paperCard(ctx, { x, y: top2, width, height }, { solid: true, radius: 10 });
      this._ferryNoticeBottom = top2 + height;
      ctx.fillStyle = surface.ink;
      ctx.font = titleFont2;
      ctx.fillText(title, x + 14, top2 + 25, width - 28);
      ctx.font = lineFont;
      ctx.fillStyle = surface.inkMuted;
      lines.forEach((text, i) => ctx.fillText(text, x + 14, top2 + 45 + i * 19, width - 28));
      ctx.restore();
    }
    _ferryNoticeBottom;
    /**
     * Horizon & shoreline docking beacons:
     * - Aboard a ferry or canalboat (both routed and Free Ride): clear shoreline
     *   markers on the horizon showing where you can dock and turn back into a bike,
     *   plus an edge chevron when the landing pier is off-axis.
     * - On a bike: nearby canalboat dock markers within ~260 m so riders can spot
     *   where to switch into a canalboat.
     */
    _renderWaterDockBeacons(player, showMiniMap) {
      const track = this.track;
      if (!track || !Array.isArray(track.segments)) return;
      const piers = ferryPiersOf(track);
      if (!piers.length) return;
      const layout = this._hudRects();
      const hudBottom = layout.mode === "compact" ? Math.max(layout.recall.y + layout.recall.height, showMiniMap ? layout.minimap.y + layout.minimap.height : 0) + 14 : 78;
      const topMargin = Math.max(hudBottom, this._ferryNoticeBottom || 0) + 12;
      const viewport = {
        width: CANVAS_W,
        height: CANVAS_H,
        topMargin,
        sideMargin: 54,
        horizonBandY: Math.round(CANVAS_H * 0.34)
      };
      const project = (x, y) => this.camera.worldToScreen(x, y);
      let beacons = [];
      let edgeHint = null;
      if (player.ferryOrigin) {
        const result = waterDockBeacons(player, piers, ferryLinksOf(track), project, viewport);
        beacons = result.beacons;
        edgeHint = result.edgeHint;
      } else if (isHandoverCameraActive(player.ferryHandover)) {
        return;
      } else if (isCar(this.travelMode)) {
        beacons = bikeDockBeacons(player, piers, project, viewport);
        if (rideHudOn() && !this.freeRide) beacons = this._delivery ? [] : beacons.filter((b) => b.distanceM <= RIDE_DOCK_M);
      } else {
        return;
      }
      if (!beacons.length && !edgeHint) return;
      const formatDist = (m) => m >= 1e3 ? `${(m / 1e3).toFixed(1)} km` : `${m} m`;
      for (const b of beacons) {
        const isBoard = b.action === "board-boat";
        drawMapTag(this.ctx, {
          x: b.anchorX,
          y: b.badgeY,
          anchor: { x: b.anchorX, y: b.anchorY },
          strong: b.primary || b.close,
          lead: isBoard ? t("ferry.boat") : t("ferry.bike"),
          text: `${this._placeNameNow(b.name, isBoard ? t("ferry.boatDock") : t("ferry.pier"))}  \xB7  ${formatDist(b.distanceM)}`,
          maxWidth: 260,
          within: CANVAS_W
        });
      }
      if (edgeHint) {
        const left = edgeHint.side === "left";
        const name = `${this._placeNameNow(edgeHint.name, t("ferry.pier"))}  \xB7  ${formatDist(edgeHint.distanceM)}`;
        drawMapTag(this.ctx, {
          x: left ? 0 : CANVAS_W,
          y: Math.max(topMargin + 26, Math.min(CANVAS_H * 0.42, CANVAS_H - 120)),
          text: left ? `\u2190  ${name}` : `${name}  \u2192`,
          strong: true,
          maxWidth: 260,
          within: CANVAS_W
        });
      }
    }
    /**
     * Chase view: look up at a tall highlighted landmark ahead (game/landmarkSightline.ts, ride review J3). Desktop
     * first: not in the compact (phone) layout, not while panned away or during the start flight.
     */
    _updateLandmarkSightline() {
      const vm = this.vectorMap, l = this.osmLoader, player = this.player;
      if (!vm.setLandmarkView) return;
      const now = performance.now(), dt = this._sightlineAt ? (now - this._sightlineAt) / 1e3 : 1 / 60;
      this._sightlineAt = now;
      let target = null;
      const enabled = this.viewMode === "chase" && this.viewport?.mode !== "compact" && !this.camera.detached && !this._intro;
      const lit = enabled ? vm.highlightTarget?.() ?? null : null;
      if (lit && player && l && l._lastCenterLat != null && l._lastCenterLng != null) {
        const lat0 = l._lastCenterLat;
        const at = [
          l._lastCenterLng + (player.x - l._lastOffsetX) / (111320 * Math.cos(lat0 * Math.PI / 180) * PIXELS_PER_METER),
          lat0 - (player.y - l._lastOffsetY) / (111320 * PIXELS_PER_METER)
        ];
        const heading = Math.atan2(Math.cos(player.angle), -Math.sin(player.angle)) * 180 / Math.PI;
        target = { ...relativeTo(at, heading, lit.lngLat), heightM: lit.heightM };
      }
      const next = landmarkSightline(target, !!this._sightlineEngaged, enabled);
      this._sightlineEngaged = next.engaged;
      this._sightline = easeSightline(this._sightline ?? NO_SIGHTLINE, next.view, dt, !!this.camera.reducedMotion);
      vm.setLandmarkView(this._sightline);
    }
    _sightline;
    _sightlineAt;
    /** The painted arrow before the next crossing: which way the bike goes unless a turn is pressed (roadArrow.ts). `?roadArrow=0`: none. */
    _layRoadArrow(player, riding) {
      if (!this.vectorMap.setRoadArrow) return;
      const now = performance.now(), dt = Math.min(0.1, (now - (this._roadArrowAt ?? now)) / 1e3);
      this._roadArrowAt = now;
      const { track } = this, follow = riding && this.controlMode === "street" && this.state === GameState.RACING && roadArrowOn() ? player.streetFollowState : null;
      const arrow = this._roadArrow ??= new RoadArrow();
      if (!follow || !track?.getRoadContacts) {
        arrow.clear();
        this._roadArrowView = null;
      } else {
        this._roadArrowView = arrow.step(
          { x: player.x, y: player.y, heading: player.angle, speed: player.speed, maxSpeed: player.maxSpeed ?? 260 },
          follow,
          (x, y) => track.getRoadContacts(x, y),
          dt
        );
      }
      this.vectorMap.setRoadArrow(this._roadArrowView, this.osmLoader);
    }
    _roadArrow;
    _roadArrowView;
    _roadArrowAt;
    // deliveryRuntime.ts (installDelivery)
    _delivery;
    _sightlineEngaged;
    // ---- The frame ----
    _render() {
      this._renderFrame();
      if (this._revealDissolve) this._drawRevealDissolve(this.ctx);
    }
    _renderFrame() {
      if (this.state !== GameState.FINISHED && this._arrivalKey) this._clearArrivalCard();
      if (this._delivery) this._deliveryTick();
      if (this.state !== GameState.RACING && this.state !== GameState.PAUSED || this._intro) this._clearRideHud();
      if (this.state !== GameState.PAUSED) this._clearPauseCard();
      this._syncViewportSize();
      const ctx = this.ctx;
      const backingScale = this.viewport?.backingScale || 1;
      const backingW = this.canvas?.width || Math.round(CANVAS_W * backingScale);
      const backingH = this.canvas?.height || Math.round(CANVAS_H * backingScale);
      const trackedCtx = ctx;
      let skipEmptyClear = true;
      try {
        skipEmptyClear = urlParams(globalThis.location?.search ?? "").get("skipEmptyHudClear") !== "0";
      } catch {
      }
      if (skipEmptyClear && trackedCtx && !trackedCtx.__canalDirtyHooked) {
        trackedCtx.__canalDirtyHooked = true;
        trackedCtx.__canalDirty = true;
        for (const method of ["fillRect", "strokeRect", "fill", "stroke", "fillText", "strokeText", "drawImage", "putImageData"]) {
          const orig = trackedCtx[method];
          if (typeof orig === "function") {
            trackedCtx[method] = function(...args) {
              trackedCtx.__canalDirty = true;
              return orig.apply(this, args);
            };
          }
        }
      }
      if (!skipEmptyClear || trackedCtx.__canalDirty !== false || trackedCtx.__canalClearedW !== backingW || trackedCtx.__canalClearedH !== backingH) {
        clearCanvas2d(ctx, backingW, backingH, backingScale);
        if (trackedCtx) {
          trackedCtx.__canalDirty = false;
          trackedCtx.__canalClearedW = backingW;
          trackedCtx.__canalClearedH = backingH;
        }
      } else {
        ctx.setTransform(backingScale, 0, 0, backingScale, 0, 0);
        ctx.globalAlpha = 1;
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 0;
        ctx.globalCompositeOperation = "source-over";
      }
      this.hud.beginFrame?.();
      this._runTick();
      const parked = this.controlMode === "street" && !!this.player?.streetFollowView?.parked;
      if (!!this.viewport.parked !== parked) {
        this.viewport.parked = parked;
        this.input.layoutPad?.();
      }
      const utility = document.getElementById("utility-buttons");
      if (utility) {
        const visibility = utilityVisibility({ state: this.state, utilityOpen: !!this._utilityOpen, phone: this.viewport.mode === "compact" });
        const display = visibility === "none" ? "none" : "";
        const domCache = utility;
        const prevDom = domCache.__canalUtilityDom ||= {};
        if (prevDom.display !== display) {
          utility.style.display = display;
          prevDom.display = display;
        }
        const pauseOnly = visibility === "pause-button";
        const riding = visibility === "tuckable" || pauseOnly;
        if (prevDom.pauseOnly !== pauseOnly) {
          utility.classList.toggle("pause-only", pauseOnly);
          prevDom.pauseOnly = pauseOnly;
        }
        const now = performance.now();
        const beside = riding && this.state === GameState.RACING && this.viewport.mode === "compact" && this.viewport.orientation === "portrait" ? this._hudRects() : null;
        if (beside) {
          const { compass, minimap } = beside, underMap = this.showMiniMap && !this._compassDrawn() && minimap.x > this.viewport.width / 2;
          const rideTop = `${Math.round((underMap ? minimap.y + minimap.height + 8 : compass.y + (this._compassDrawn() ? compass.height + 8 : 0)) * this.viewport.scale)}px`;
          if (prevDom.rideTop !== rideTop) {
            utility.style.setProperty("--ride-top", rideTop);
            prevDom.rideTop = rideTop;
          }
        }
        const besideOn = !!beside;
        if (prevDom.beside !== besideOn) {
          utility.classList.toggle("beside-map", besideOn);
          prevDom.beside = besideOn;
        }
        if (riding && !this._wasRiding) this._utilityRevealUntil = revealOnEnter(true, !!this._intro) ? now + UTILITY_REVEAL_MS : 0;
        this._wasRiding = riding;
        const pointer = this._utilityPointer;
        if (pointer) {
          const box2 = utility.getBoundingClientRect();
          if (pointer.x >= box2.left - 8 && pointer.x <= box2.right + 8 && pointer.y >= box2.top - 8 && pointer.y <= box2.bottom + 8) {
            this._utilityRevealUntil = Math.max(this._utilityRevealUntil || 0, now + 600);
          }
        }
        let revealed = pauseOnly ? !this._intro : !riding || now < (this._utilityRevealUntil || 0);
        if (revealed && riding && this._prompt && this._prompt.style.display !== "none" && this._prompt.style.display !== "") {
          const card = document.getElementById("canal-card");
          const buttons = [...utility.children].map((child) => child.getBoundingClientRect());
          if (card && utilityBlockedByCards(buttons, [card.getBoundingClientRect()])) revealed = false;
        }
        if (revealed && riding && this._landmarkCardBounds) {
          const b = this._landmarkCardBounds;
          const canvas = this.canvas.getBoundingClientRect();
          const kx = canvas.width / CANVAS_W, ky = canvas.height / CANVAS_H;
          const card = { left: canvas.left + b.x * kx, top: canvas.top + b.y * ky, right: canvas.left + (b.x + b.w) * kx, bottom: canvas.top + (b.y + b.h) * ky };
          const buttons = [...utility.children].map((child) => child.getBoundingClientRect());
          if (utilityBlockedByCards(buttons, [card])) revealed = false;
        }
        if (!prevDom.tuckedAll) {
          utility.classList.toggle("tucked-all", true);
          prevDom.tuckedAll = true;
        }
        const tucked = !revealed;
        if (prevDom.tucked !== tucked) {
          utility.classList.toggle("tucked", tucked);
          prevDom.tucked = tucked;
        }
      }
      if (this._loadRow && this.state !== GameState.LOADING && !this._revealDissolve) {
        releaseLoadRow(this._loadRow);
        this._loadRow = null;
      }
      if (this.state === GameState.MENU) {
        this._renderMenu();
        return;
      }
      if (this.state === GameState.MAP_SELECT) {
        ctx.fillStyle = "#f4efe5";
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        return;
      }
      if (this.state === GameState.LOADING) {
        this._drawLoadingScreen(ctx, this.loadingProgress);
        this._tickHeldWorld();
        return;
      }
      if (!this.player) return;
      const player = this.player;
      if (this.state === GameState.RACING) this._shareTrail = extendShareTrail(this._shareTrail, player, player, this._playerDistancePx());
      this._updateChaseCloseness(player);
      this.hud.setTime(this.raceTime);
      const shownZoom = this._lastZoomShown;
      if (this._playerZoomPending && fpsZoomOn() && this.vectorMap.fpsActive?.() && this.vectorMap.fpsZoomBy && shownZoom != null && Number.isFinite(shownZoom) && shownZoom > 0 && this.camera.zoom !== shownZoom) {
        this.vectorMap.fpsZoomBy(this.camera.zoom / shownZoom);
        this.camera.zoom = shownZoom;
        this._playerZoomPending = false;
      }
      if (zoomBadgeShouldFlash(this._lastZoomShown, this.camera.zoom, this._playerZoomPending)) this._zoomBadgeTimer = ZOOM_BADGE_DURATION;
      this._lastZoomShown = this.camera.zoom;
      this._playerZoomPending = false;
      this._updateLandmarkSightline();
      this.vectorMap.sync(this.camera, this.osmLoader, this.canvas);
      this.vectorMap.setFerryTerminals?.(this.track, this.osmLoader);
      const pitched = isPitchedView(this.viewMode);
      const byWaterCraft = !!player.ferryOrigin;
      const byCanalBoat = byWaterCraft && player.ferryVessel === "boat";
      const byFerry = byWaterCraft && !byCanalBoat;
      const boatMode = isBoat(this.travelMode);
      const byBoat = boatMode || byCanalBoat;
      const byTransit = isTransit(this.travelMode);
      const showBike = !byBoat && !byTransit && !byFerry;
      this.vectorMap.setPlayerBike(
        player,
        this.osmLoader,
        pitched && showBike,
        vehicleZoomScale(this.camera.zoom, this._defaultZoom ?? this.camera.zoom)
      );
      this.vectorMap.setPlayerBoat(player, this.osmLoader, pitched && byBoat, boatZoomScale(this.camera.zoom));
      this.vectorMap.setPlayerFerry?.(player, this.osmLoader, pitched && byFerry, ferryZoomScale(this.camera.zoom));
      if (typeof this.vectorMap.setPlayerTransit === "function") {
        let underground = false;
        if (byTransit && this.track && typeof this.track.getNearestRoad === "function") {
          const contact = this.track.getNearestRoad(player.x, player.y, player.angle);
          const seg = contact && this.track.segments ? this.track.segments[contact.segIdx] : null;
          underground = !!(seg && seg.type === "metro");
        }
        this.vectorMap.setPlayerTransit(player, this.osmLoader, pitched && byTransit, underground, transitZoomScale(this.camera.zoom));
      }
      const free = !!this.freeRide;
      this.vectorMap.setRoute(free ? null : this._liveRoutePath || this.routePath, this.osmLoader, !free && this._routeLineShown());
      this._layRoadArrow(player, pitched && showBike);
      const reveal = this.quizPromptName ? null : this._answerReveal;
      const litName = this.quizPromptName || reveal?.name || "";
      const litSegment = this.quizPromptName ? this.quizPromptSegmentIndex : reveal?.segmentIndex ?? -1;
      const litPoint = this.quizPromptName ? this.quizPromptPointIndex : reveal?.pointIndex ?? 0;
      const draped = !!this.vectorMap.ownGroundDrapesOverlays?.();
      const doorHidden = !!this._delivery && this._deliveryHidesDoor();
      if (!free && (!boatMode || draped)) {
        this.vectorMap.setStreetHighlights(
          this.track,
          this.osmLoader,
          this.learnedNames,
          litName,
          litSegment,
          this._routeLineShown() ? this._liveRoutePath || this.routePath : null,
          !doorHidden
        );
      }
      if (!boatMode) {
        const stamp = this._answerStamp && this.raceTime < this._answerStamp.until ? this._answerStamp : null;
        this.vectorMap.setAnsweredStreetName?.(this.track, this.osmLoader, stamp, player);
      }
      if (!free && !doorHidden) this.renderer.drawTrack(this.camera, this.track);
      if (this._delivery) this._renderDeliveryCornerSigns();
      this._renderJunctionSigns();
      if (boatMode && !draped) {
        this.renderer.drawQuestionFeature(
          this.camera,
          this.track,
          litName,
          litSegment,
          litPoint,
          this.raceTime
        );
      }
      const fpsHidesRiderFx = fpsRiderFxHidden() && !!this.vectorMap.fpsActive?.();
      window.__canalRecallFpsRiderFxHidden = fpsHidesRiderFx;
      if (!fpsHidesRiderFx) this.renderer.drawSkidMarks(this.particles, this.camera);
      this._renderBridgeLabels();
      const meshReady = pitched && (byFerry ? this.vectorMap.isPlayerFerryReady?.() : byBoat ? this.vectorMap.isPlayerBoatReady() : byTransit ? typeof this.vectorMap.isPlayerTransitReady === "function" && this.vectorMap.isPlayerTransitReady() : this.vectorMap.isPlayerBikeReady());
      const kind = byFerry ? "ferry" : byBoat ? "boat" : byTransit ? "transit" : "bike";
      const glyphPx = glyphLengthPx(kind, this.camera.zoom, pitched, player.length);
      if (!meshReady && !fpsHidesRiderFx) {
        const cos = Math.cos(player.angle), sin = Math.sin(player.angle), sample = 24;
        const on = (dx, dy) => this.camera.worldToScreen(player.x + dx * sample, player.y + dy * sample);
        drawVehicleGlyph(this.ctx, kind, glyphTransform(
          this.camera.worldToScreen(player.x, player.y),
          on(cos, sin),
          on(-sin, cos),
          glyphPx
        ));
      }
      if (!fpsHidesRiderFx) this.renderer.drawParticles(this.particles, this.camera);
      let vehicleBox = null;
      const meshBox = meshReady ? this.vectorMap.playerScreenBox?.(kind) ?? null : null;
      const rect = meshBox ? this.canvas.getBoundingClientRect() : null;
      if (meshBox && rect && rect.width > 0 && rect.height > 0) {
        const sx = CANVAS_W / rect.width, sy = CANVAS_H / rect.height;
        vehicleBox = { left: meshBox.left * sx, right: meshBox.right * sx, top: meshBox.top * sy, bottom: meshBox.bottom * sy };
      }
      if (!vehicleBox) {
        const at = this.camera.worldToScreen(player.x, player.y);
        vehicleBox = glyphBox(at.x, at.y, glyphPx / 2 + 3);
      }
      this.track.placeStartTag = (centreX, defaultCentreY, pill) => startTagCentreY(centreX, defaultCentreY, pill, vehicleBox);
      this.track.startTagGone = !!this._intro || this.viewport.mode === "compact" || !(this._startTagLatch ||= new StartTagLatch()).visible(this.track.startPoint, player, this.quizAttempts > 0 || !!this.quizPromptName, PIXELS_PER_METER);
      const asked = this.quizPromptName || this.quizCandidateName || "";
      const withheld = withheldNames(this);
      const shownText = (text) => displayBridgeName(bridgeDisplayNamesOf(this.bridges), text);
      const spoilKey = withheld.length ? `${asked}\0${withheld.join("\0")}` : asked;
      if (!this._labelSpoilCache || this._labelSpoilCache.asked !== spoilKey) this._labelSpoilCache = { asked: spoilKey, spoils: /* @__PURE__ */ new Map() };
      const spoilCache = this._labelSpoilCache.spoils;
      const spoils = (text) => {
        let hit = spoilCache.get(text);
        if (hit === void 0) {
          hit = !!asked && mapLabelSpoils(text, shownText(text), asked) || withheld.some((name) => mapLabelSpoils(text, shownText(text), name));
          spoilCache.set(text, hit);
        }
        return hit;
      };
      const tilted = occlusionWanted(pitched, hasWorldCamera(this.vectorMap) ? this.vectorMap.camera.pitch() : null);
      const hiddenBy = (this._streetLabelOcclusion ||= new StreetLabelOcclusion()).frame(this.vectorMap, this.osmLoader, tilted);
      const placement = this._streetLabelPlacement ||= new StreetLabelPlacement();
      placement.maxTiltDeg = pitched ? steepCap() : null;
      const fpsCaps = this.vectorMap.fpsActive?.() ? fpsHudLabelCaps() : null;
      const near = (x, y) => !fpsCaps || Math.hypot(x - player.x, y - player.y) / PIXELS_PER_METER <= fpsCaps.lineDepthM;
      if (free) this.track.drawLabels(ctx, this.camera, (text, x, y) => !(withheld.length && spoils(text)) && near(x, y), "", player, this._freeRideLabelCandidates(), shownText, hiddenBy, placement);
      else this.track.drawLabels(
        ctx,
        this.camera,
        (text, x, y) => (this._mapLabelNames.has(text) || this._isPlaceKnown(text, x, y)) && !(asked && spoils(text)) && near(x, y),
        asked,
        player,
        (labels, cx, cy, reach) => (this._streetLabelCandidates ||= new StreetLabelCandidates()).candidates(labels, { mapLabelNames: this._mapLabelNames, knownPlaces: this._knownPlaces }, cx, cy, reach),
        shownText,
        hiddenBy,
        placement
      );
      if (this.state === GameState.FINISHED) {
        this._renderFinish();
        return;
      }
      this._syncHudLayout();
      const teaching = this._teachingGate();
      const showMiniMap = canShowMiniMap(this.showMiniMap, teaching);
      if (byWaterCraft || player.ferryHandover) this._renderFerryNotice(player, showMiniMap);
      this._renderWaterDockBeacons(player, showMiniMap);
      const roadName = isTransit(this.travelMode) ? this.track.getRoadName(player.x, player.y, player.angle) : this._routeQuestionRoadName(player.angle);
      let visibleRouteName = "";
      let routeAnswerHidden = false;
      if (isTransit(this.travelMode) && window.CanalRecallTransit?.transitPlaqueRouteName) {
        const plaque = window.CanalRecallTransit.transitPlaqueRouteName({
          activeLine: this._activeTransitLine || "",
          roadName: roadName || "",
          quizPromptName: this.quizPromptName || "",
          quizPromptSubject: this.quizPromptSubject || "",
          quizCandidateName: this.quizCandidateName || "",
          quizCurrentName: this.quizCurrentName || "",
          transitLegIndex: this._transitLegIndex || 0
        });
        visibleRouteName = plaque.routeName;
        routeAnswerHidden = plaque.answerHidden;
      } else if (free || this._delivery) {
        const track = this.track;
        const named = freeRidePlaqueName({
          questionName: roadName || "",
          rawName: track.getRoadName(player.x, player.y, player.angle) || "",
          besideName: () => {
            const under = track.getNearestRoad(player.x, player.y, player.angle);
            return under && track.roadIndex ? namedWayBeside(track.roadIndex, player.x, player.y, under.angle, PIXELS_PER_METER) : "";
          },
          wayKind: () => {
            const under = track.getNearestRoad(player.x, player.y, player.angle);
            const key = under ? unnamedWayKey(track.segments[under.segIdx]) : null;
            return key ? t(key) : "";
          }
        });
        const self2 = this;
        const held = (self2._freeRidePlaqueHold ||= new PlaqueNameHold(HOLD_METRES * PIXELS_PER_METER)).update(named, player.x, player.y);
        visibleRouteName = held ? displayBridgeName(bridgeDisplayNamesOf(this.bridges), held) : "";
      } else {
        const plaque = routePlaqueName({
          roadName: roadName || "",
          currentName: this.quizCurrentName || "",
          promptName: this.quizPromptName || "",
          candidateName: this.quizCandidateName || "",
          revealed: !!roadName && this.revealedNames.has(roadName),
          learned: !!roadName && this.learnedNames.has(roadName),
          // A bridge deck prints under its official spelling once it may show.
          shownName: roadName ? displayBridgeName(bridgeDisplayNamesOf(this.bridges), roadName) : "",
          teaches: !!roadName && !!this._showsNameUnasked?.(roadName)
        });
        visibleRouteName = plaque.routeName;
        routeAnswerHidden = plaque.answerHidden;
      }
      this._lastPlaqueName = routeAnswerHidden ? "" : visibleRouteName;
      this._streetStoryLine = isTransit(this.travelMode) ? "" : this._streetStory(routeAnswerHidden ? "" : visibleRouteName, teaching);
      const { feedback, restrictionNote } = this._plaqueNotes();
      const finishAngle = this.routeOptions.arrow && !free ? this.hud.finishDirection(
        player.x,
        player.y,
        this.track.finishPoint.x,
        this.track.finishPoint.y,
        this.camera
      ) : null;
      const destinationLabel = this._destinationLabel();
      const distanceToFinish = this._hudDistanceToFinishPx();
      const merged = this._hudRects().destinationInRecall;
      const called = this._junctionAsked();
      const calledName = called ? displayBridgeName(bridgeDisplayNamesOf(this.bridges), called) : "";
      const signName = !called ? visibleRouteName : rideHudOn() ? calledName : t("ride.call.plaque", { name: calledName });
      const signHidden = !called && routeAnswerHidden;
      const signRevealed = !!this._signReveal && !routeAnswerHidden && (this._signReveal.name === (called || roadName) || !called && this._signReveal.name === visibleRouteName);
      const neighborhood = called ? "" : this.currentNeighborhood;
      const teachTally = free ? null : this._teachTally?.() ?? null;
      if (rideHudOn() || this._delivery) {
        this._syncRideHud({
          routeName: signName,
          answerHidden: signHidden,
          signRevealed,
          neighborhood,
          story: this._streetStoryLine,
          tally: called ? "" : teachTally,
          lead: called ? t("ride.call.tally") : "",
          feedback: free ? "" : feedback,
          restrictionNote,
          finishAngle,
          destinationLabel,
          distanceToFinish
        });
      } else this.hud.drawPlaque(ctx, {
        routeName: signName,
        neighborhood,
        answerHidden: signHidden,
        correct: this.quizCorrect,
        attempts: this.quizAttempts,
        points: this.quizPoints,
        streak: this.quizStreak,
        gamey: this.gameyFeatures,
        trip: this.hud.tripText(player.speed, this._playerDistancePx()),
        feedback: free ? "" : feedback,
        restrictionNote,
        tally: free ? this._freeRideTally() : teachTally,
        // The sign goes up once, for the street just named; the plaque shows it by its shown spelling.
        signRevealMs: signRevealed ? performance.now() - this._signReveal.at : null,
        destination: merged && !free ? {
          // "to your destination" says nothing; only a real name earns room.
          name: destinationLabel && destinationLabel !== "your destination" ? destinationLabel : "",
          distancePx: distanceToFinish,
          arrowAngle: finishAngle
        } : null
      });
      if (!merged && !free && !this._delivery && !rideHudOn()) {
        this.hud.drawDestination(
          ctx,
          destinationLabel,
          distanceToFinish,
          this._routeLearningPlan?.expectedNovelty ?? null,
          finishAngle
        );
      }
      if (this._compassDrawn()) this.hud.drawCompass(ctx, this.camera);
      if (showMiniMap) this._renderMinimap();
      this.vectorMap.setQuizQuietMap(!canShowPoiLabels(true, teaching));
      if (free) this._renderFreeRideMarkers();
      this._renderLandmarkNotice();
      this._renderNeighborhoodNotice();
      this._renderZoomBadge();
      this._renderRecenterButton();
      if (this._debugMode) this._renderDebug();
      this._renderControlsHint();
      this._renderIntroOverlay();
      if (this.state === GameState.RACING && !this._overlayOpen() && !this._intro) {
        if (this.controlMode === "street") {
          const follow = this.player?.streetFollowView ?? null;
          const marker = follow?.turnMarker;
          if (marker && !this._roadArrowView) {
            const at = this.camera.worldToScreen(marker.x, marker.y);
            const ahead = this.camera.worldToScreen(marker.x + Math.cos(marker.heading) * 30, marker.y + Math.sin(marker.heading) * 30);
            if (at && ahead && !hidesOffView(at)) this.hud.drawTurnMarker(ctx, at, Math.atan2(ahead.y - at.y, ahead.x - at.x));
          }
          this.hud.drawStreetPad(ctx, follow && { ...follow, buttons: this.input.streetButtons });
        } else {
          this.hud.drawStick(ctx, this.input.stickView);
        }
        if (this._touchHintShowing()) this.hud.drawTouchHint(ctx, this.controlMode, !!this.player?.streetFollowView?.parked);
      }
      if (this.state === GameState.PAUSED) this._renderPaused();
      if (this.state === GameState.FINISHED) this._renderFinish();
    }
    _streetStoryCue;
    _streetStoryKnown;
    /** Why the street on the sign is called that, for the line under it, or '' (streetStory.ts). */
    _streetStory(name, teaching) {
      const compact = this.viewport.mode === "compact";
      if (compact && this._landmarkNotice && this._landmarkNoticeSource !== "click" && this._landmarkNoticeSource !== "arrival" && this._landmarkNoticeState.elapsed >= LEAVE_SECONDS && this._streetStoryCue?.waiting(name)) this._clearLandmarkNotice();
      return (this._streetStoryCue ||= new StreetStoryCue()).update({
        // Before the bike has set off a phone shows where you are and how to go, and no more.
        name: compact && this.viewport.parked ? "" : name,
        now: this.raceTime,
        busy: teaching.quizOpen || teaching.promptVisible || teaching.utilityOpen || compact && (!!this._landmarkNotice || this._neighborhoodNoticeTimer > 0),
        lineOf: (street) => {
          const from = this.streetKnowledge;
          if (this._streetStoryKnown?.name !== street || this._streetStoryKnown.from !== from) {
            const find = (type) => routeKnowledgeFor(from, street, type, (value) => this._normaliseCanalName(value));
            this._streetStoryKnown = { from, name: street, line: streetStoryLine(find(isBoat(this.travelMode) ? "water" : "street") ?? find("bridge")) };
          }
          const line2 = this._streetStoryKnown.line;
          return textSpoils(line2, cardWithheldNames(this)) ? "" : line2;
        }
      });
    }
    _rideCards;
    _rideHudKey;
    _rideHudWords;
    _rideMeasureAt;
    _rideMeasureChecksLeft;
    _rideMeasureVpKey;
    _fastHudMeasure;
    _canvasCssCache;
    _canvasCssWidth() {
      const vpKey = `${this.viewport?.width ?? 0}x${this.viewport?.height ?? 0}|${typeof window !== "undefined" ? `${window.innerWidth}x${window.innerHeight}` : ""}`;
      if (this._canvasCssCache?.vpKey === vpKey && this._canvasCssCache.width > 0) return this._canvasCssCache.width;
      const rect = this.canvas?.getBoundingClientRect?.();
      const width = rect?.width || 0, height = rect?.height || 0;
      if (width > 0) this._canvasCssCache = { vpKey, width, height };
      return width;
    }
    /** What the riding screen says this frame, to the overlay (overlay/RideHud.tsx), and where its cards are, to the canvas. */
    _syncRideHud(view) {
      const store = this._overlay?.store;
      if (!store?.setRide) return;
      if (this._fastHudMeasure === void 0) {
        try {
          this._fastHudMeasure = new URLSearchParams(window.location?.search ?? "").get("fastHudMeasure") !== "0";
        } catch {
          this._fastHudMeasure = true;
        }
      }
      const now = performance.now();
      const vpKey = `${this.viewport?.width ?? 0}x${this.viewport?.height ?? 0}|${typeof window !== "undefined" ? `${window.innerWidth}x${window.innerHeight}` : ""}`;
      if (this._fastHudMeasure) {
        if (vpKey !== this._rideMeasureVpKey) {
          this._rideMeasureVpKey = vpKey;
          this._canvasCssCache = void 0;
          this._rideMeasureChecksLeft = 2;
          this._rideMeasureAt = now;
        }
        if ((this._rideMeasureChecksLeft ?? 0) > 0 && now >= (this._rideMeasureAt ?? 0)) {
          this._rideCards = measureRideCards(this.canvas, CANVAS_W, CANVAS_H);
          this._rideMeasureChecksLeft = (this._rideMeasureChecksLeft ?? 1) - 1;
          this._rideMeasureAt = now + 300;
        }
      }
      const compact = this.viewport.mode === "compact";
      const free = !!this.freeRide;
      const goal = free ? null : this._delivery ? this._deliveryGoal(needleDegrees(view.finishAngle)) : {
        kind: "ride",
        label: t("hud.rideTo"),
        sign: { name: view.destinationLabel },
        distance: this.hud._destinationDistance?.(view.distanceToFinish) ?? "",
        needleDeg: needleDegrees(view.finishAngle)
      };
      const streak = this.gameyFeatures && this.quizStreak >= 2 ? `  \xB7  ${t("hud.streakCompact", { streak: this.quizStreak })}` : "";
      const model = rideHudModel({
        compact,
        stacked: this._hudRects().destinationInRecall,
        street: view.routeName,
        hidden: view.answerHidden,
        neighborhood: this._placeNameNow(view.neighborhood || "", ""),
        lead: view.lead,
        reveal: view.signRevealed,
        story: view.story,
        // On a ride that teaches, the streets met; it has nothing to say before the first one.
        score: free || this._delivery || compact && this.viewport.parked ? null : view.tally !== null ? view.tally : window.CanalRecallUi.scoreTally({ correct: this.quizCorrect, attempts: this.quizAttempts, points: this.quizPoints, gamey: this.gameyFeatures }) + streak,
        attempts: view.tally !== null ? 1 : this.quizAttempts,
        rule: view.restrictionNote,
        // The start's "Ride toward X" repeats the goal card beside it; a delivery says it all on its ticket.
        // While the question card is up it says the result itself.
        feedback: this._delivery || this._prompt?.style.display === "flex" ? "" : this.quizAttempts === 0 && view.destinationLabel && view.feedback.includes(view.destinationLabel) ? "" : view.feedback,
        goal
      });
      const key = JSON.stringify(model);
      if (key !== this._rideHudKey) {
        this._rideHudKey = key;
        store.setRide(model);
        const words2 = JSON.stringify(model, (name, value) => name === "distance" ? String(value).length : name === "needleDeg" ? 0 : value);
        if (words2 !== this._rideHudWords) {
          this._rideHudWords = words2;
          if (this._fastHudMeasure) {
            this._rideMeasureChecksLeft = 2;
            this._rideMeasureAt = this._rideCards ? now + 16 : now + 16;
          } else {
            this._rideMeasureAt = 0;
          }
        }
      }
      if (!this._fastHudMeasure) {
        if (now >= (this._rideMeasureAt ?? 0)) {
          this._rideMeasureAt = this._rideMeasureAt === 0 ? now + 60 : now + 500;
          this._rideCards = measureRideCards(this.canvas, CANVAS_W, CANVAS_H);
        }
      }
      for (const rect of this._rideCards?.rects ?? []) this.hud.noteCard?.(rect);
    }
    _clearRideHud() {
      this._syncNotice(null);
      if (!this._rideHudKey) return;
      this._rideHudKey = this._rideHudWords = "";
      this._rideCards = null;
      this._rideMeasureChecksLeft = 0;
      this._overlay?.store.setRide?.(null);
    }
    /** Whether the touch hint strip is drawn over the d-pad. Parked at the
     *  start of a street-follow ride it stays up: it is the only thing saying a
     *  press sets off. The phone's bottom cards stack above it (#286). */
    _touchHintShowing() {
      if (!this._hudRects().dpad || this.state !== GameState.RACING || this._overlayOpen() || this._intro) return false;
      const cards = this;
      if (this.viewport?.mode === "compact" && (cards._landmarkNotice && (cards._landmarkNoticeAlpha ?? 0) > 0 || cards._neighborhoodNotice && (cards._neighborhoodNoticeTimer ?? 0) > 0)) return false;
      const parked = this.controlMode === "street" && !!this.player?.streetFollowView?.parked;
      return !!this.input.showTouchHint || parked;
    }
    /** The plaque's optional lines: quiz feedback (or the home-ring note) and a
     *  real-world cycling ban on this corridor — which never names the street,
     *  since the headline may still be hidden under a quiz. */
    _plaqueNotes() {
      let restrictionNote = "";
      const player = this.player;
      if (isCar(this.travelMode) && player && player.walkingBike) {
        const road = this.track.getNearestRoad(player.x, player.y, player.angle);
        const segment = road && this.track.segments?.[road.segIdx];
        restrictionNote = t(walkNoticeKey(segment?.walkBike ? segment.walkKind : null));
      } else if (isCar(this.travelMode) && player) {
        const road = this.track.getNearestRoad(player.x, player.y, player.angle);
        const segment = road && this.track.segments?.[road.segIdx];
        if (segment?.bicycleRestricted) {
          restrictionNote = bicycleRestrictionNotice({
            bicycleRestricted: "yes",
            bicycle: segment.bicycle || "no"
          }) || t("ride.noCycling");
        }
      }
      const homeLearningNote = this.routePattern === "home" && this.viewport.mode === "compact" && Number.isFinite(this._homeLearningRadiusKm) && this._homeLearningRadiusKm > 0 ? `Learning near home \xB7 ${formatRideDistance(this._homeLearningRadiusKm, { aboutWord: t("ride.distance.about") })}` : "";
      return { feedback: this.quizFeedback || homeLearningNote, restrictionNote };
    }
    /** Place the whole HUD for this frame. One call, so every card agrees about
     *  where the others are and the phone layout stays collision-free. */
    _syncHudLayout() {
      const ui = window.CanalRecallUi;
      const teaching = this._teachingGate();
      const minimapVisible = canShowMiniMap(this.showMiniMap, teaching);
      this._hudLayoutCache = ui.hudLayout({
        viewport: this.viewport,
        tripWidth: 180,
        landmarkHeight: 130,
        feedbackVisible: !!this.quizFeedback,
        plaqueExtraLines: (() => {
          const notes = this._plaqueNotes();
          return (notes.feedback ? 1 : 0) + (notes.restrictionNote ? 1 : 0);
        })(),
        neighborhoodVisible: !!this.currentNeighborhood,
        minimapVisible,
        minimapShape: this._radarAvailable() ? "radar" : "city",
        zoomVisible: this._zoomBadgeTimer > 0,
        controlsVisible: !rideHudOn() && !this.input.isMobile && this.raceTime < CONTROLS_HINT_DURATION,
        rideCards: this._rideCards ? { here: this._rideCards.here, goal: this._rideCards.goal } : void 0
      });
      this.hud.setLayout(this._hudLayoutCache);
    }
    /** The frame's layout, computing it if a caller runs before _syncHudLayout. */
    _hudRects() {
      if (!this._hudLayoutCache) this._syncHudLayout();
      return this._hudLayoutCache;
    }
    /** The player's odometer, in world px. Not on the shared vehicle type
     *  because only the presentation layer reads it. */
    _playerDistancePx() {
      return this.player?.distancePx ?? 0;
    }
    /** Shown briefly after a change rather than permanently: a standing "35%"
     *  reads as a mystery statistic. */
    _renderZoomBadge() {
      if (this._zoomBadgeTimer <= 0) return;
      const ctx = this.ctx;
      const rect = this._hudRects().zoomBadge;
      const surface = window.CanalRecallUi.hudSurface;
      this.hud.paperCard(ctx, rect, { radius: 9 });
      ctx.fillStyle = surface.inkMuted;
      ctx.font = `700 11px ${surface.fontMono}`;
      ctx.textAlign = "center";
      ctx.fillText(zoomBadgeText(this.camera.zoom), rect.x + rect.width / 2, rect.y + 15);
    }
    _renderRecenterButton() {
      if (Math.hypot(this.camera.panX, this.camera.panY) <= 40) {
        this._recenterBtnBounds = null;
        return;
      }
      const ctx = this.ctx;
      const layout = this._hudRects();
      const compact = layout.mode === "compact";
      const width = compact ? 132 : 116, height = compact ? 44 : 36;
      const x = Math.round(CANVAS_W / 2 - width / 2);
      const y = Math.round(compact ? layout.destination.y + layout.destination.height + 10 : 70);
      const surface = window.CanalRecallUi.hudSurface;
      this.hud.paperCard(ctx, { x, y, width, height }, { solid: true, radius: 6 });
      ctx.save();
      ctx.fillStyle = surface.ink;
      ctx.font = `600 14px ${surface.fontUi}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      const label = t("ride.recenter");
      const metrics = ctx.measureText(label);
      const textY = y + height / 2 + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
      ctx.fillText(label, CANVAS_W / 2, textY);
      ctx.restore();
      this._recenterBtnBounds = { x, y, w: width, h: height };
    }
    // ---- Minimap ----
    /** The minimap shows north too, so the compass is only there without it. */
    _compassDrawn() {
      return !rideHudOn() || !this.showMiniMap || !this._radarAvailable();
    }
    /** The radar needs the own-map extract, which exists for Amsterdam only;
     *  the M key's whole-city sheet is the other choice. */
    _radarAvailable() {
      return this.minimapMode !== "city" && (this.cityId || "amsterdam") === "amsterdam";
    }
    /** M / Tab: radar → whole city → off → radar. */
    _cycleMinimap() {
      if (!this.showMiniMap) {
        this.showMiniMap = true;
        this.minimapMode = "radar";
      } else if (this.minimapMode !== "city") this.minimapMode = "city";
      else {
        this.showMiniMap = false;
        this.minimapMode = "radar";
      }
    }
    _renderMinimap() {
      if (this._radarAvailable()) this._renderRadar();
      else this.hud.drawCityOverview(this.ctx, this);
      const rect = this._hudRects().minimap;
      if (rect) this.hud.noteCard?.(rect);
    }
    /** The riding radar: centred on the rider, turning with the main view. */
    _renderRadar() {
      const player = this.player;
      const loader = this.osmLoader;
      if (!player || !this.track || loader?._lastCenterLat == null || loader._lastCenterLng == null) return;
      const frame = loader;
      const radar = this._radar ||= new RadarMap();
      void radar.load(RADAR_OVERVIEW_URL);
      const local = (x, y) => {
        const [lng, lat] = gameWorldToLngLat(x, y, frame, PIXELS_PER_METER);
        return radarLocal(lng, lat);
      };
      const layout = this._hudRects();
      const range = RADAR_RADIUS_M[layout.mode === "compact" ? "compact" : "desktop"];
      const maxSpeed = player.maxSpeed;
      const speedRatio = maxSpeed ? Math.abs(player.speed) / maxSpeed : 0;
      const at = local(player.x, player.y);
      const lit = this._delivery ? this._deliveryArea() : null;
      const area = lit ? { at: radarLocal(lit.lng, lit.lat), radiusM: lit.radiusM } : null;
      const target = Math.max(
        radarRadiusForSpeed(speedRatio, range),
        area ? Math.hypot(area.at[0] - at[0], area.at[1] - at[1]) + area.radiusM * 1.1 : 0
      );
      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0, (now - (this._radarAt ?? now)) / 1e3));
      this._radarAt = now;
      this._radarRadiusM = this._radarRadiusM == null ? target : this._radarRadiusM + (target - this._radarRadiusM) * Math.min(1, dt * 1.5);
      const source = this._liveRoutePath || this.routePath;
      let cached3 = this._radarRoute;
      if (source && (!cached3 || cached3.source !== source || cached3.offsetX !== loader._lastOffsetX || cached3.offsetY !== loader._lastOffsetY)) {
        const flat = new Float32Array(source.length * 2);
        source.forEach((p, i) => {
          const [x, y] = local(p.x, p.y);
          flat[i * 2] = x;
          flat[i * 2 + 1] = y;
        });
        cached3 = this._radarRoute = { source, offsetX: loader._lastOffsetX, offsetY: loader._lastOffsetY, local: flat };
        this._radarRouteIndex = 0;
      }
      const route = this.routeOptions?.line !== false && source && cached3 ? cached3.local : null;
      if (route) this._radarRouteIndex = nearestRouteIndex(route, at, this._radarRouteIndex ?? 0);
      const finish = this.track.finishPoint;
      radar.draw(this.ctx, layout.minimap, {
        at,
        rotation: this.camera.rotation || 0,
        angle: player.angle,
        radiusM: this._radarRadiusM,
        destination: finish && !this.freeRide && (!this._delivery || this._deliveryNeedle()) ? local(finish.x, finish.y) : null,
        route,
        routeIndex: this._radarRouteIndex ?? 0,
        area,
        places: this.freeRide ? this._freeRideRadarPlaces().map((p) => local(p.x, p.y)) : null
      }, range[0]);
    }
    _radarAt;
    /** The arrival title as last laid out (size and lines), read by tests. */
    _finishTitleLayout;
    /** Only while the player is settling in. It used to sit permanently on top
     *  of the recall panel. */
    _renderControlsHint() {
      if (rideHudOn() || this.input.isMobile || this.raceTime >= CONTROLS_HINT_DURATION || this._intro) return;
      const ctx = this.ctx;
      const rect = this._hudRects().controlsHint;
      const surface = window.CanalRecallUi.hudSurface;
      const text = t("ride.controlsHint");
      ctx.save();
      ctx.globalAlpha = Math.min(1, CONTROLS_HINT_DURATION - this.raceTime);
      ctx.font = `600 11px ${surface.fontMono}`;
      const width = Math.min(ctx.measureText(text).width + 24, CANVAS_W - 16);
      const plate = { x: Math.round(rect.x + rect.width / 2 - width / 2), y: rect.y - 6, width, height: 22 };
      this.hud.paperCard(ctx, plate, { radius: 9 });
      ctx.fillStyle = surface.inkMuted;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      const ink = ctx.measureText(text);
      const ascent = ink.actualBoundingBoxAscent || 8;
      const descent = ink.actualBoundingBoxDescent || 2;
      ctx.fillText(text, plate.x + plate.width / 2, plate.y + plate.height / 2 + (ascent - descent) / 2);
      ctx.restore();
    }
    /** Seconds spent riding: a question stops the bike, so reading it does not count against the ride (2026-12-22). */
    _rideSeconds() {
      return Math.max(0, this.raceTime - (this._heldTime || 0));
    }
    // ---- Menu ----
    /** What is behind the start screen, the delivery ticket and the loader's first frame: plain paper. The overlay owns the words. */
    _renderMenu() {
      this.ctx.fillStyle = "#f4efe5";
      this.ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
    // ---- Pause ----
    _pauseKey;
    _renderPaused() {
      const actions = [
        { id: "resume", key: "P", caption: t("ride.resume"), primary: true },
        { id: "route", key: "M", caption: t("ride.routeSetup") }
      ];
      const copied = this._copiedTimer > 0;
      if (this._shareUrl) actions.push({ id: "copy", key: "C", caption: copied ? t("ride.linkCopied") : t("ride.shareRoute") });
      const free = !!this.freeRide;
      const name = free ? "" : this._destinationLabel();
      const build2 = window.CanalRecallBuild?.short;
      const model = {
        title: t("ride.paused"),
        destination: name ? { label: t("hud.rideTo"), name } : null,
        subtitle: free ? [t("freeRide.badge"), this.currentNeighborhood].filter(Boolean).join("  \xB7  ") : "",
        stats: pauseStatsText((key2, vars) => t(key2, vars), {
          timeS: this._rideSeconds(),
          km: this._playerDistancePx() / PIXELS_PER_METER / 1e3,
          correct: this.quizCorrect,
          attempts: this.quizAttempts,
          freeRide: free || !!this._delivery
        }),
        actions,
        ...this.viewport.mode === "compact" ? {
          more: [
            { id: "settings", key: "G", caption: t("utility.settings") },
            { id: "help", key: "?", caption: t("utility.help") },
            { id: "report", key: "", caption: t("ride.reportProblem") }
          ],
          build: build2 ? t("ride.version", { build: build2 }) : ""
        } : {},
        compact: this.viewport.mode === "compact"
      };
      const key = JSON.stringify(model);
      if (key === this._pauseKey) return;
      this._pauseKey = key;
      this._overlay?.store.setPause?.(model);
    }
    _clearPauseCard() {
      if (!this._pauseKey) return;
      this._pauseKey = "";
      this._overlay?.store.setPause?.(null);
    }
    // ---- The arrival card ----
    /**
     * One surface, one type system, and a running list of blocks that report
     * their own height, so the card measures itself instead of keeping a stack
     * of hand-tuned offsets in step with the layout below.
     *
     * Time is a stat here, not the headline: the game does not reward speed, and
     * a 38 px stopwatch said it did.
     */
    _renderFinish() {
      if (this._delivery && this._overlay?.store?.setArrival) {
        this._renderDeliveryFinish();
        return;
      }
      this._recordRunStop();
      if (this._runCard) {
        this._clearArrivalCard();
        this._renderRunCard(this._runCard);
        return;
      }
      const store = this._overlay?.store;
      if (!store?.setArrival || arrivalCardOnCanvas()) {
        this._renderFinishCanvas();
        return;
      }
      const ctx = this.ctx;
      ctx.fillStyle = "rgba(28,24,18,.34)";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      const compact = this.viewport.mode === "compact";
      const model = this._arrivalCardModel(compact);
      const key = JSON.stringify(model) + (compact ? "|c" : "");
      if (key !== this._arrivalKey) {
        this._arrivalKey = key;
        store.setArrival(model, compact);
      }
      this._syncArrivalBounds();
    }
    /** The chase camera moves in along a street and pulls back at rest and before a bend (drive/chaseCloseness.ts). */
    _updateChaseCloseness(player) {
      const now = performance.now();
      const dt = this._closenessAt ? (now - this._closenessAt) / 1e3 : 0;
      this._closenessAt = now;
      let target = 0;
      const camView = this.vectorMap.camViewNow?.() ?? "chase";
      if (this.state === GameState.RACING && this.camera.viewMode === "chase" && camView === "chase" && isCar(this.travelMode) && !this.camera.detached && (chaseCloseOn ??= chaseCloseEnabled(globalThis.location?.search ?? ""))) {
        const maxSpeed = player.maxSpeed || 1;
        const bend = bendAhead(this._liveRoutePath || this.routePath, player, PIXELS_PER_METER, this._closenessHint ?? 0);
        this._closenessHint = bend.index;
        target = closenessTarget(Math.abs(player.speed) / maxSpeed, bend.distanceM);
      }
      this.camera.closeness = stepCloseness(this.camera.closeness ?? 0, target, dt, !!this.camera.reducedMotion);
    }
    /** Takes the overlay's arrival card down (a new ride, the run card, route setup). */
    _clearArrivalCard() {
      if (!this._arrivalKey) return;
      this._arrivalKey = null;
      this._overlay?.store.setArrival?.(null);
    }
    /** The overlay card's buttons and box in canvas units, where the specs and the canvas hit tests read them. */
    _syncArrivalBounds() {
      const card = typeof document === "undefined" ? null : document.getElementById("arrival-card");
      if (!card || !this.canvas) return;
      const canvasRect = this.canvas.getBoundingClientRect();
      const toCanvas = (rect) => domToCanvasBounds(rect, canvasRect, CANVAS_W, CANVAS_H);
      this._finishCardBounds = toCanvas(card.getBoundingClientRect());
      const buttons = [];
      card.querySelectorAll("[data-arrival-action]").forEach((button) => {
        const id = button.dataset.arrivalAction;
        buttons.push({ ...toCanvas(button.getBoundingClientRect()), id });
      });
      this._finishButtonBounds = buttons;
    }
    /** What the overlay's arrival card shows (arrivalCard.ts), gathered from this ride. */
    _arrivalCardModel(compact) {
      const gamey = this.gameyFeatures;
      const tour = this._tourArrival || null;
      const buurt = buurtFinishBlurb(this.routeTo, this.neighborhoods);
      const landmark = buurt ? null : this._finishLandmark();
      const image = landmark ? this._landmarkImages?.get(landmark.id) : void 0;
      const photoUrl = image && image.complete && image.naturalWidth > 0 ? image.src : null;
      let story = null;
      if (tour) {
        const where = t("ride.arrival.tourStop", { title: tour.title, stop: tour.stopIndex + 1, count: tour.stopCount });
        story = { kicker: where, text: tour.why, photoUrl: null };
      } else if (buurt?.text) {
        story = { kicker: t("ride.arrival.neighborhoodWiki"), text: buurt.text, photoUrl: null };
      } else if (landmark) {
        const kind = kindLabel(String(landmark.type || "landmark"));
        story = { kicker: landmark.wikipediaUrl ? `${kind}  \xB7  ${t("card.wikipedia")}` : kind, text: this._finishBlurbText(landmark), photoUrl };
      }
      const shown = (name) => displayBridgeName(bridgeDisplayNamesOf(this.bridges), name) || name;
      const strip = signStrip((this._rideNamedNames || []).map(shown), compact ? 4 : 6);
      const taught = this._teachRide || null;
      const metStrip = taught ? signStrip(taught.metNames.map(shown), compact ? 4 : 6) : null;
      const profile = travelProfile(this.travelMode);
      const stats = [];
      if (!taught && this.quizAttempts > 0) stats.push({ label: profile.recallNoun.toLowerCase(), value: `${this.quizCorrect}/${this.quizAttempts}` });
      if (!taught && gamey && this.quizAttempts > 0) stats.push({ label: t("ride.stat.points").toLowerCase(), value: String(this._runArrivalPoints() ?? this.quizPoints) });
      if (!taught) stats.push({ label: "", value: this.hud.formatTime(this._rideSeconds()).slice(0, -2) });
      stats.push({ label: "", value: `${(this._playerDistancePx() / PIXELS_PER_METER / 1e3).toFixed(2)} km` });
      const trail = this._shareTrail?.points && this._shareTrail.points.length >= 2 ? this._shareTrail.points : this.routePath;
      const runText = this._runArrivalLine();
      const actions = arrivalActions({
        compact,
        nextStop: !!(tour && !tour.completed),
        inRun: !!runText,
        canShare: !!this._shareUrl,
        copied: this._copiedTimer > 0,
        say: {
          nextStop: t("ride.nextStop"),
          nextRoute: t("ride.nextRoute"),
          routeSetup: t("ride.routeSetup"),
          share: t("ride.shareRoute"),
          copied: t("ride.linkCopied"),
          endRun: t("ride.endRun")
        }
      });
      const ribbon = !taught && gamey && this._ribbon ? {
        label: t(`ribbon.${this._ribbon.id}`),
        score: this._ribbon.score,
        color: this._ribbon.color,
        axes: this._ribbon.axes.map((axis) => ({ label: t(`ribbon.axis.${axis.id}`), value: axis.score }))
      } : null;
      const stamp = this._finishStamp || null;
      const visit = stamp ? `${stamp.kind === "tour" ? t(stamp.isNew ? "ride.arrival.tourDone" : "ride.arrival.tourAgain") : t(stamp.isNew ? "ride.arrival.placeNew" : "ride.arrival.placeAgain")}  \xB7  ${placeName(stamp.name)}${stamp.kind === "poi" && stamp.total > 0 ? `  \xB7  ${t("ride.arrival.placeTally", { earned: stamp.earned, total: stamp.total })}` : ""}` : null;
      const knowledge = [];
      const exploration = this._explorationSnapshot && this._explorationSnapshot.totalRoutes > 0 ? this._explorationSnapshot : null;
      if (exploration) {
        const count = (key, n) => t(`${key}.${n === 1 ? "one" : "other"}`, { count: n });
        const known2 = exploration.learnedWaterways.length + exploration.learnedStreets.length + exploration.learnedTransitLines.length + exploration.learnedTransitStops.length;
        const totals = [];
        if (known2 > 0) totals.push(count("count.names", known2));
        if (exploration.visitedNeighborhoods.length > 0) totals.push(count("count.neighborhoods", exploration.visitedNeighborhoods.length));
        if (exploration.seenLandmarks.length > 0) totals.push(count("count.landmarks", exploration.seenLandmarks.length));
        if (totals.length) knowledge.push(`${t("ride.arrival.cityKnowledge")}  \xB7  ${totals.join("  \xB7  ")}`);
        const gain = this._explorationRouteGain;
        const fresh = [];
        if (gain && gain.newNames > 0) fresh.push(count("count.names", gain.newNames));
        if (gain && gain.newNeighborhoods > 0) fresh.push(count("count.neighborhoods", gain.newNeighborhoods));
        if (gain && gain.newLandmarks > 0) fresh.push(count("count.landmarks", gain.newLandmarks));
        if (fresh.length) knowledge.push(t("ride.arrival.firstTime", { bits: fresh.join(", +") }));
        if (this._finishPlaceStreakLabel) knowledge.push(this._finishPlaceStreakLabel);
      }
      let best = null;
      if (!taught && this._raceKey) {
        const stored = getBestTime(localStorage, this._raceKey);
        if (stored && (this._bestJustSet || this._rideSeconds() <= stored.time)) best = t("ride.personalBest.new");
        else if (stored) best = t("ride.personalBest.old", { time: this.hud.formatTime(stored.time) });
      }
      const difficultyKey = `setup.difficulty.${this.routeDifficulty}`;
      const viewKey = `setup.view.${String(this.viewMode).replace(/-up$/, "")}`;
      const known = (key) => key in CATALOGS.en;
      const settings = [
        known(difficultyKey) ? t(difficultyKey) : String(this.routeDifficulty || ""),
        profile.label,
        known(viewKey) ? t(viewKey) : String(this.viewMode || ""),
        !taught && gamey && this.quizBestStreak >= 2 ? t("ride.bestStreak", { count: this.quizBestStreak }) : ""
      ].filter(Boolean).join("  \xB7  ");
      const passportFresh = this._finishPassportFresh || [];
      return {
        header: tour?.completed ? t("ride.arrival.tourDone") : t("ride.arrival.header"),
        place: placeName(this.routeTo?.name || ""),
        fromTo: `${placeName(this.routeFrom?.name || "")}  \u2192  ${placeName(this.routeTo?.name || "")}`,
        story,
        signs: strip.signs,
        moreSigns: strip.more,
        met: metStrip?.signs.length ? { signs: metStrip.signs, more: metStrip.more } : null,
        ink: inkMap(trail),
        numbers: numbersLine(stats),
        actions,
        details: { ribbon, run: taught ? null : runText, visit, knowledge, best, settings },
        stamp: passportFresh.length ? { name: passportFresh[0], more: passportFresh.length - 1 } : null
      };
    }
    /** The arrival card as the canvas drew it until 2026-12-17; `?arrivalCard=canvas`, and pages with no overlay. */
    _renderFinishCanvas() {
      const runText = this._runArrivalLine();
      const ctx = this.ctx;
      ctx.fillStyle = "rgba(28,24,18,.34)";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      const cx = CANVAS_W / 2;
      const compact = this.viewport.mode === "compact";
      const cardW = Math.min(600, CANVAS_W - 24);
      const padX = compact ? 18 : 30;
      const cardX = cx - cardW / 2;
      const innerW = cardW - padX * 2;
      const gamey = this.gameyFeatures;
      const exploration = this._explorationSnapshot && this._explorationSnapshot.totalRoutes > 0 ? this._explorationSnapshot : null;
      const ribbon = gamey ? this._ribbon : null;
      const buurt = buurtFinishBlurb(this.routeTo, this.neighborhoods);
      const landmark = buurt ? null : this._finishLandmark();
      const tour = this._tourArrival || null;
      const stamp = this._finishStamp || null;
      const image = landmark ? this._landmarkImages?.get(landmark.id) : void 0;
      const hasImage = !!image && image.complete && image.naturalWidth > 0;
      const rule = (y2) => {
        ctx.strokeStyle = RULE2;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cardX + padX, y2 + 0.5);
        ctx.lineTo(cardX + cardW - padX, y2 + 0.5);
        ctx.stroke();
      };
      let bestText = "";
      if (this._raceKey) {
        const stored = getBestTime(localStorage, this._raceKey);
        if (stored && (this._bestJustSet || this._rideSeconds() <= stored.time)) bestText = t("ride.personalBest.new");
        else if (stored) bestText = t("ride.personalBest.old", { time: this.hud.formatTime(stored.time) });
      }
      let touchButtonH = 44;
      const buildBlocks = (level2) => {
        const blocks2 = [];
        const title = fitFinishTitle(ctx, placeName(this.routeTo.name), innerW);
        this._finishTitleLayout = title;
        const titleExtra = (title.lines.length - 1) * title.lineHeight;
        blocks2.push({ height: 74 + titleExtra, draw: (top2) => {
          ctx.textAlign = "left";
          ctx.fillStyle = ACCENT2;
          ctx.font = `700 11px ${window.CanalRecallUi.hudSurface.fontMono}`;
          ctx.fillText(tour?.completed ? t("ride.arrival.tourDone") : t("ride.arrival.header"), cardX + padX, top2 + 11);
          ctx.fillStyle = INK2;
          ctx.font = `800 ${title.size}px system-ui, sans-serif`;
          title.lines.forEach((line2, index2) => ctx.fillText(line2, cardX + padX, top2 + 42 + index2 * title.lineHeight));
          ctx.fillStyle = MUTED2;
          ctx.font = "13px system-ui, sans-serif";
          ctx.fillText(wrapText(ctx, `${placeName(this.routeFrom.name)}  \u2192  ${placeName(this.routeTo.name)}`, innerW, 1)[0], cardX + padX, top2 + 64 + titleExtra);
        } });
        if ((landmark || buurt?.text) && level2 < 3 || tour) {
          const photo = hasImage ? level2 >= 2 ? 64 : 88 : 0;
          const textX = cardX + padX + (hasImage ? photo + 16 : 0);
          const textW = cardX + cardW - padX - textX;
          ctx.font = "12px system-ui, sans-serif";
          const blurb = wrapText(
            ctx,
            tour ? tour.why : buurt ? buurt.text : this._finishBlurbText(landmark),
            textW,
            tour ? [4, 3, 3, 3][level2] : [hasImage ? 4 : 3, 3, 2, 2][level2]
          );
          const height = Math.max(photo, 20 + blurb.length * 17) + 14;
          blocks2.push({ height, draw: (top2) => {
            if (hasImage && image) {
              ctx.save();
              ctx.beginPath();
              roundRect(ctx, cardX + padX, top2, photo, photo, 8);
              ctx.clip();
              const side = Math.min(image.naturalWidth, image.naturalHeight);
              ctx.drawImage(
                image,
                (image.naturalWidth - side) / 2,
                (image.naturalHeight - side) / 2,
                side,
                side,
                cardX + padX,
                top2,
                photo,
                photo
              );
              ctx.restore();
            }
            ctx.textAlign = "left";
            ctx.fillStyle = MUTED2;
            ctx.font = `700 11px ${window.CanalRecallUi.hudSurface.fontMono}`;
            if (tour) {
              const where = t("ride.arrival.tourStop", { title: tour.title, stop: tour.stopIndex + 1, count: tour.stopCount });
              const credit = [tour.sourceHost, tour.checked].filter(Boolean).join("  \xB7  ");
              ctx.fillText(wrapText(ctx, credit ? `${where}  \xB7  ${credit}` : where, textW, 1)[0], textX, top2 + 10);
            } else if (buurt) {
              ctx.fillText(t("ride.arrival.neighborhoodWiki"), textX, top2 + 10);
            } else {
              const kind = kindLabel(String(landmark.type || "landmark"));
              ctx.fillText(landmark.wikipediaUrl ? `${kind}  \xB7  ${t("card.wikipedia")}` : kind, textX, top2 + 10);
            }
            ctx.fillStyle = BODY2;
            ctx.font = "12px system-ui, sans-serif";
            blurb.forEach((line2, index2) => ctx.fillText(line2, textX, top2 + 30 + index2 * 17));
          } });
        }
        const profile = travelProfile(this.travelMode);
        const recallNoun = profile.recallNoun;
        const stats = this.quizAttempts > 0 ? [
          { label: recallNoun, value: `${this.quizCorrect}/${this.quizAttempts}` }
        ] : [];
        stats.push(
          { label: t("ride.stat.time"), value: this.hud.formatTime(this._rideSeconds()).slice(0, -2) },
          { label: t("ride.stat.distance"), value: `${(this._playerDistancePx() / PIXELS_PER_METER / 1e3).toFixed(2)} km` }
        );
        if (gamey && this.quizAttempts > 0) stats.splice(1, 0, { label: t("ride.stat.points"), value: String(this._runArrivalPoints() ?? this.quizPoints) });
        const difficultyKey = `setup.difficulty.${this.routeDifficulty}`;
        const viewKey = `setup.view.${String(this.viewMode).replace(/-up$/, "")}`;
        const known = (key) => key in CATALOGS.en;
        const footerBits = [
          { text: known(difficultyKey) ? t(difficultyKey) : this.routeDifficulty.charAt(0).toUpperCase() + this.routeDifficulty.slice(1), rank: 1 },
          { text: profile.label, rank: 3 },
          { text: known(viewKey) ? t(viewKey) : this.viewMode.replace("-", " ").replace(/^./, (c) => c.toUpperCase()), rank: 0 }
        ];
        if (gamey && this.quizBestStreak >= 2) footerBits.push({ text: t("ride.bestStreak", { count: this.quizBestStreak }), rank: 2 });
        const bestInFooter = level2 >= 1 && !!bestText;
        if (bestInFooter) footerBits.unshift({ text: bestText.replace(/^★  /, "\u2605 "), rank: 9 });
        const statsPerRow = compact ? Math.ceil(stats.length / Math.ceil(stats.length / 3)) : stats.length;
        const statRows = Math.ceil(stats.length / statsPerRow);
        const ROW_H = level2 >= 2 ? 42 : 48;
        blocks2.push({ height: 30 + statRows * ROW_H, rule: true, draw: (top2) => {
          ctx.textAlign = "center";
          stats.forEach((stat, index2) => {
            const row = Math.floor(index2 / statsPerRow);
            const inRow = Math.min(statsPerRow, stats.length - row * statsPerRow);
            const column = innerW / inRow;
            const sx = cardX + padX + column * (index2 % statsPerRow + 0.5);
            const sy = top2 + row * ROW_H;
            ctx.fillStyle = INK2;
            ctx.font = `700 ${compact ? 19 : 21}px ${window.CanalRecallUi.hudSurface.fontMono}`;
            ctx.fillText(stat.value, sx, sy + 24);
            ctx.fillStyle = MUTED2;
            ctx.font = "11px system-ui, sans-serif";
            ctx.fillText(stat.label, sx, sy + 42);
          });
          ctx.fillStyle = MUTED2;
          ctx.font = "11px system-ui, sans-serif";
          ctx.fillText(fitFooterItems(footerBits, innerW, (text) => ctx.measureText(text).width), cx, top2 + statRows * ROW_H + 18);
        } });
        if (ribbon) {
          blocks2.push({ height: 86, rule: true, draw: (top2) => {
            this._renderRouteRibbon(ctx, cardX + padX, top2 + 6, innerW, 74);
          } });
        }
        if (exploration) {
          const known2 = exploration.learnedWaterways.length + exploration.learnedStreets.length + exploration.learnedTransitLines.length + exploration.learnedTransitStops.length;
          const totals = [];
          const count = (key, n) => t(`${key}.${n === 1 ? "one" : "other"}`, { count: n });
          if (known2 > 0) totals.push(count("count.names", known2));
          if (exploration.visitedNeighborhoods.length > 0) totals.push(count("count.neighborhoods", exploration.visitedNeighborhoods.length));
          if (exploration.seenLandmarks.length > 0) totals.push(count("count.landmarks", exploration.seenLandmarks.length));
          const gain = this._explorationRouteGain;
          const story = finishStory({
            gain: gain || { newNames: 0, newNeighborhoods: 0, newLandmarks: 0 },
            destinationName: placeName(this.routeTo?.name || ""),
            cityName: this._cityDisplayName(),
            newPassportStamps: this._finishPassportFresh || [],
            placeStreak: { days: [], current: 0, best: 0 },
            signedIn: !!(this.recall && this.recall.signedIn),
            recallAvailable: !!(this.recall && this.recall.available)
          });
          if (this._finishPlaceStreakLabel) story.streak = this._finishPlaceStreakLabel;
          const fresh = [];
          if (gain && gain.newNames > 0) fresh.push(count("count.names", gain.newNames));
          if (gain && gain.newNeighborhoods > 0) fresh.push(count("count.neighborhoods", gain.newNeighborhoods));
          if (gain && gain.newLandmarks > 0) fresh.push(count("count.landmarks", gain.newLandmarks));
          const knowledgeStacked = compact;
          ctx.font = "12px system-ui, sans-serif";
          const lineBudget = [Infinity, 4, 2, runText ? 0 : 1][level2];
          const storyLines = [];
          const passportFresh = this._finishPassportFresh || [];
          const stampCard = passportFresh.length > 0;
          for (const sentence2 of [story.headline, story.detail, stampCard ? null : story.passport, story.streak, story.guestTease]) {
            if (!sentence2) continue;
            const room2 = lineBudget - storyLines.length;
            if (!storyLines.length && wrapText(ctx, sentence2, innerW, 2).length > room2 && sentence2.includes(" \xB7 ")) {
              storyLines.push(...wrapText(ctx, sentence2.split(" \xB7 ")[0], innerW, room2));
              if (storyLines.length >= lineBudget) break;
              continue;
            }
            const wrapped = wrapText(ctx, sentence2, innerW, Math.min(2, room2));
            if (!storyLines.length || wrapText(ctx, sentence2, innerW, 2).length <= room2) storyLines.push(...wrapped);
            if (storyLines.length >= lineBudget) break;
          }
          const knowledgeH = (knowledgeStacked ? 34 : 18) + (fresh.length ? 18 : 0) + storyLines.length * 16 + 10;
          blocks2.push({ height: knowledgeH, rule: true, draw: (top2) => {
            ctx.textAlign = "left";
            ctx.fillStyle = MUTED2;
            ctx.font = `700 11px ${window.CanalRecallUi.hudSurface.fontMono}`;
            ctx.fillText(t("ride.arrival.cityKnowledge"), cardX + padX, top2 + 12);
            ctx.fillStyle = BODY2;
            ctx.font = "12px system-ui, sans-serif";
            if (knowledgeStacked) {
              ctx.fillText(totals.join("  \xB7  ") || t("ride.startExploring"), cardX + padX, top2 + 30);
            } else {
              ctx.textAlign = "right";
              ctx.fillText(totals.join("  \xB7  ") || t("ride.startExploring"), cardX + cardW - padX, top2 + 12);
            }
            let y2 = top2 + (knowledgeStacked ? 48 : 30);
            if (fresh.length) {
              ctx.textAlign = "left";
              ctx.fillStyle = ACCENT2;
              ctx.font = "11px system-ui, sans-serif";
              ctx.fillText(t("ride.arrival.firstTime", { bits: fresh.join(", +") }), cardX + padX, y2);
              y2 += 16;
            }
            ctx.textAlign = "left";
            ctx.fillStyle = BODY2;
            ctx.font = "12px system-ui, sans-serif";
            for (const line2 of storyLines) {
              ctx.fillText(line2, cardX + padX, y2);
              y2 += 16;
            }
          } });
          if (stampCard) {
            let held = { earned: 0, total: 0 };
            try {
              held = stampCount(localStorage);
            } catch {
            }
            blocks2.push({ height: ARRIVAL_STAMP_HEIGHT + 12, rule: true, draw: (top2) => {
              drawArrivalStamp(ctx, {
                name: passportFresh[0],
                isNew: true,
                x: cardX + padX,
                y: top2 + 4,
                width: innerW,
                fontMono: window.CanalRecallUi.hudSurface.fontMono,
                more: passportFresh.length - 1,
                held: held.earned,
                total: held.total
              });
            } });
          }
        }
        if (bestText && !bestInFooter) {
          blocks2.push({ height: 26, draw: (top2) => {
            ctx.textAlign = "left";
            ctx.fillStyle = bestText.startsWith("\u2605") ? GOOD : MUTED2;
            ctx.font = "bold 13px system-ui, sans-serif";
            ctx.fillText(bestText, cardX + padX, top2 + 14);
          } });
        }
        const drawRun = (top2) => {
          if (!runText) return;
          ctx.textAlign = "left";
          ctx.font = `700 11px ${window.CanalRecallUi.hudSurface.fontMono}`;
          ctx.fillStyle = ACCENT2;
          const runLabel = t("ride.arrival.run");
          ctx.fillText(runLabel, cardX + padX, top2 + 13);
          const textX = cardX + padX + ctx.measureText(runLabel).width + 12;
          const lineW = cardX + cardW - padX - textX;
          ctx.fillStyle = INK2;
          ctx.font = "700 13px system-ui, sans-serif";
          if (ctx.measureText(runText).width > lineW) ctx.font = "600 12px system-ui, sans-serif";
          ctx.fillText(wrapText(ctx, runText, lineW, 1)[0], textX, top2 + 13);
        };
        const foldRun = !!runText && !!stamp && level2 >= 3;
        if (runText && !foldRun) blocks2.push({ height: 20, rule: level2 < 3, draw: drawRun });
        if (stamp) {
          blocks2.push({ height: foldRun ? 34 : 20, draw: (blockTop) => {
            if (foldRun) drawRun(blockTop - 2);
            const top2 = foldRun ? blockTop + 14 : blockTop;
            ctx.textAlign = "left";
            const label = stamp.kind === "tour" ? t(stamp.isNew ? "ride.arrival.tourDone" : "ride.arrival.tourAgain") : t(stamp.isNew ? "ride.arrival.placeNew" : "ride.arrival.placeAgain");
            ctx.font = `700 11px ${window.CanalRecallUi.hudSurface.fontMono}`;
            const labelW = ctx.measureText(label).width;
            ctx.fillStyle = ACCENT2;
            ctx.beginPath();
            ctx.arc(cardX + padX + 6, top2 + 9, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillText(label, cardX + padX + 18, top2 + 13);
            ctx.fillStyle = INK2;
            ctx.font = "700 13px system-ui, sans-serif";
            const tally = stamp.kind === "poi" && stamp.total > 0 ? `  \xB7  ${t("ride.arrival.placeTally", { earned: stamp.earned, total: stamp.total })}` : "";
            const textX = cardX + padX + 18 + labelW + 10;
            const lineRoom = cardX + cardW - padX - textX;
            const stampName = placeName(stamp.name);
            let lineText = `${stampName}${tally}`;
            if (ctx.measureText(lineText).width > lineRoom) lineText = stampName;
            if (ctx.measureText(lineText).width > lineRoom) ctx.font = "700 12px system-ui, sans-serif";
            ctx.fillText(wrapText(ctx, lineText, lineRoom, 1)[0], textX, top2 + 13);
          } });
        }
        const actions = [
          // Say what happens: 'again' deals another route with these settings,
          // 'route' goes back to setup. "Continue" / "Finish" said neither.
          // In a run the next ride is the run's next stop.
          { id: "again", key: "ENTER", caption: tour && !tour.completed || runText ? t("ride.nextStop") : t("ride.nextRoute") }
        ];
        const endRun2 = runText ? { id: "end", key: "E", caption: t("ride.endRun") } : null;
        actions.push({ id: "route", key: compact ? "" : "M", caption: t("ride.routeSetup") });
        if (this._shareUrl) {
          actions.push({ id: "copy", key: "C", caption: this._copiedTimer > 0 ? t("ride.linkCopied") : t("ride.shareRoute") });
        }
        if (endRun2 && !compact) actions.push(endRun2);
        const BUTTON_H = touchButtonH, BUTTON_GAP = 8;
        const pairSecondary = compact && level2 >= 2 && actions.length === 3;
        const buttonRows = pairSecondary ? 2 : actions.length;
        const finishButtons = [];
        this._finishButtonBounds = finishButtons;
        blocks2.push({
          height: compact ? buttonRows * BUTTON_H + (buttonRows - 1) * BUTTON_GAP : 34,
          rule: true,
          draw: (top2) => {
            if (compact) {
              let by = top2;
              const fullW = cardW - padX * 2;
              actions.forEach((action, index2) => {
                const primary = action.id === "again";
                const paired = pairSecondary && index2 > 0;
                const halfW = (fullW - BUTTON_GAP) / 2;
                const endW = primary && endRun2 ? Math.round(fullW * 0.36) : 0;
                const bounds = paired ? { x: cardX + padX + (index2 - 1) * (halfW + BUTTON_GAP), y: by, w: halfW, h: BUTTON_H } : { x: cardX + padX, y: by, w: endW ? fullW - endW - BUTTON_GAP : fullW, h: BUTTON_H };
                if (endW && endRun2) {
                  const endBounds = { x: cardX + padX + fullW - endW, y: by, w: endW, h: BUTTON_H };
                  ctx.fillStyle = "rgba(31,28,23,.05)";
                  roundRect(ctx, endBounds.x, endBounds.y, endBounds.w, endBounds.h, 12);
                  ctx.fill();
                  ctx.strokeStyle = RULE2;
                  ctx.lineWidth = 1;
                  ctx.stroke();
                  ctx.textAlign = "center";
                  ctx.fillStyle = INK2;
                  ctx.font = "700 14px system-ui, sans-serif";
                  const endCaption = ctx.measureText(endRun2.caption).width + 16 <= endBounds.w ? endRun2.caption : t("ride.endRunShort");
                  ctx.fillText(endCaption, endBounds.x + endBounds.w / 2, by + BUTTON_H / 2 + 6);
                  finishButtons.push({ ...endBounds, id: endRun2.id });
                }
                ctx.fillStyle = primary ? COPPER2 : "rgba(31,28,23,.05)";
                roundRect(ctx, bounds.x, bounds.y, bounds.w, bounds.h, 12);
                ctx.fill();
                if (!primary) {
                  ctx.strokeStyle = RULE2;
                  ctx.lineWidth = 1;
                  ctx.stroke();
                }
                ctx.textAlign = "center";
                ctx.fillStyle = primary ? "#1f1c17" : action.caption === "Link copied" ? GOOD : INK2;
                ctx.font = "700 14px system-ui, sans-serif";
                ctx.fillText(action.caption, bounds.x + bounds.w / 2, by + BUTTON_H / 2 + 6);
                finishButtons.push({ ...bounds, id: action.id });
                if (!paired || index2 === actions.length - 1) by += BUTTON_H + BUTTON_GAP;
              });
              ctx.textAlign = "left";
              return;
            }
            ctx.textAlign = "left";
            let ax = cardX + padX;
            const mouse = this.hud.hoverPoint;
            for (const action of actions) {
              const drawn = drawKeycapAction(ctx, roundRect, { x: ax, top: top2 }, action, {
                ink: INK2,
                muted: MUTED2,
                fontMono: window.CanalRecallUi.hudSurface.fontMono,
                captionColour: action.caption === "Link copied" ? GOOD : void 0
              }, scale === 1 ? mouse : null);
              finishButtons.push({ ...drawn.bounds, id: action.id });
              ax = drawn.endX + 22;
            }
          }
        });
        return blocks2;
      };
      const MARGIN2 = 16;
      const bottomReserve = compact ? 76 : MARGIN2;
      const room = CANVAS_H - MARGIN2 - bottomReserve;
      const spacing = (level2) => ({
        GAP: [16, 12, 10, 8][level2],
        PAD_TOP: [30, 24, 20, 18][level2],
        PAD_BOTTOM: [26, 20, 18, 16][level2]
      });
      let level = 0;
      let blocks = buildBlocks(0);
      const measureCard = (lv, list2) => {
        const { GAP: GAP4, PAD_TOP: PAD_TOP2, PAD_BOTTOM } = spacing(lv);
        let height = PAD_TOP2 + PAD_BOTTOM;
        list2.forEach((block, index2) => {
          height += (index2 === 0 ? 0 : block.rule ? GAP4 * 2 : GAP4) + block.height;
        });
        return height;
      };
      let cardH = measureCard(0, blocks);
      while (cardH > room && level < 3) {
        level += 1;
        blocks = buildBlocks(level);
        cardH = measureCard(level, blocks);
      }
      const { GAP: GAP3, PAD_TOP } = spacing(level);
      const leadFor = (block, index2) => index2 === 0 ? 0 : block.rule ? GAP3 * 2 : GAP3;
      let scale = Math.min(1, room / cardH);
      for (let pass = 0; compact && scale < 1 && touchButtonH * scale < 44 && pass < 4; pass++) {
        touchButtonH = Math.ceil(44 / scale * 4) / 4;
        blocks = buildBlocks(level);
        cardH = measureCard(level, blocks);
        scale = Math.min(1, room / cardH);
      }
      const cardY = scale < 1 ? MARGIN2 : Math.max(MARGIN2, Math.min(
        Math.round((CANVAS_H - cardH) / 2),
        CANVAS_H - cardH - bottomReserve
      ));
      ctx.save();
      if (scale < 1) {
        ctx.translate(cx, cardY);
        ctx.scale(scale, scale);
        ctx.translate(-cx, -cardY);
      }
      this.hud.paperCard(
        ctx,
        { x: cardX, y: cardY, width: cardW, height: cardH },
        { solid: true, radius: 16 }
      );
      ctx.textBaseline = "alphabetic";
      let y = cardY + PAD_TOP;
      blocks.forEach((block, index2) => {
        const lead = leadFor(block, index2);
        if (block.rule && lead) rule(y + lead / 2);
        y += lead;
        block.draw(y);
        y += block.height;
      });
      ctx.restore();
      this._finishCardBounds = { x: cx - cardW / 2 * scale, y: cardY, w: cardW * scale, h: cardH * scale };
      if (scale < 1 && this._finishButtonBounds) {
        for (const bounds of this._finishButtonBounds) {
          bounds.x = cx + (bounds.x - cx) * scale;
          bounds.y = cardY + (bounds.y - cardY) * scale;
          bounds.w *= scale;
          bounds.h *= scale;
        }
      }
      ctx.textAlign = "center";
    }
    /** The ARRIVED card's text for this arrival (finishBlurb.ts): chosen once per route, since the card redraws every
     *  frame, and the chosen fact committed then so the next card tells another. */
    _finishBlurbText(landmark) {
      const cached3 = this._finishBlurb;
      if (cached3 && cached3.route === this.routeTo && cached3.id === landmark.id) return cached3.text;
      const chosen = finishBlurb(landmark, this._facts, this._factRotation, `A place to remember on your ${this._cityDisplayName()} map.`);
      if (chosen.choice) this._factRotation = commitShownFact(typeof localStorage === "undefined" ? null : localStorage, this._factRotation, chosen.choice);
      this._finishBlurb = { route: this.routeTo, id: landmark.id, text: chosen.text };
      return chosen.text;
    }
    /** The landmark that stands for the destination: the one that shares its
     *  name, or failing that the nearest one to the finish point. */
    _finishLandmark() {
      if (!this.routeTo || this.routeTo.id === "home" || !this.landmarks) return null;
      const exactId = this.routeTo.landmarkId || (this.routeTo.id.startsWith("lm-") ? this.routeTo.id.slice(3) : "");
      if (exactId) return this.landmarks.find((landmark) => landmark.id === exactId) ?? null;
      if (this.routeTo.tourStop) return null;
      const wanted = this._normaliseCanalName(this.routeTo.name);
      const byName2 = this.landmarks.find(
        (landmark) => this._normaliseCanalName(landmark.name) === wanted
      );
      if (byName2) return byName2;
      if (!this.track) return null;
      let nearest = null;
      let nearestDistance = 220;
      for (const landmark of this.landmarks) {
        const distance = Math.hypot(
          landmark.x - this.track.finishPoint.x,
          landmark.y - this.track.finishPoint.y
        );
        if (distance < nearestDistance) {
          nearest = landmark;
          nearestDistance = distance;
        }
      }
      return nearest;
    }
    /** A medal, the tier, and the per-axis breakdown, so the grade explains
     *  itself rather than reading as a black box. */
    _renderRouteRibbon(ctx, boxX, boxY, boxW, boxH) {
      const ribbon = this._ribbon;
      if (!ribbon) return;
      ctx.fillStyle = ribbon.dim;
      roundRect(ctx, boxX, boxY, boxW, boxH, 10);
      ctx.fill();
      ctx.strokeStyle = ribbon.color;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.45;
      ctx.stroke();
      ctx.globalAlpha = 1;
      const ribbonLabel = t(`ribbon.${ribbon.id}`);
      const medalX = boxX + 42, medalY = boxY + 32, medalR = 20;
      ctx.fillStyle = ribbon.color;
      ctx.globalAlpha = 0.75;
      for (const tailDx of [-9, 9]) {
        ctx.beginPath();
        ctx.moveTo(medalX + tailDx - 6, medalY + 10);
        ctx.lineTo(medalX + tailDx + 6, medalY + 10);
        ctx.lineTo(medalX + tailDx + 3, medalY + 34);
        ctx.lineTo(medalX + tailDx, medalY + 27);
        ctx.lineTo(medalX + tailDx - 3, medalY + 34);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(medalX, medalY, medalR, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(3,18,28,.9)";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = ribbon.color;
      ctx.stroke();
      ctx.fillStyle = ribbon.color;
      ctx.font = `700 18px ${window.CanalRecallUi.hudSurface.fontMono}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ribbon.id === "none" ? "\xB7" : ribbonLabel[0], medalX, medalY + 1);
      ctx.textBaseline = "alphabetic";
      const textX = boxX + 76;
      ctx.textAlign = "left";
      ctx.fillStyle = ribbon.color;
      ctx.font = `700 19px ${window.CanalRecallUi.hudSurface.fontMono}`;
      ctx.fillText(ribbonLabel, textX, boxY + 26);
      const labelWidth = ctx.measureText(ribbonLabel).width;
      ctx.fillStyle = "#94A3B8";
      ctx.font = `11px ${window.CanalRecallUi.hudSurface.fontMono}`;
      ctx.fillText(`${Math.round(ribbon.score * 100)}%`, textX + labelWidth + 12, boxY + 26);
      const axes = ribbon.axes;
      const trackW = (boxX + boxW - 18 - textX) / axes.length;
      axes.forEach((axis, index2) => {
        const x = textX + index2 * trackW;
        const w = trackW - 14;
        ctx.fillStyle = "#94A3B8";
        ctx.font = `11px ${window.CanalRecallUi.hudSurface.fontMono}`;
        const axisLabel = t(`ribbon.axis.${axis.id}`);
        let axisText = `${axisLabel} ${Math.round(axis.score * 100)}%`;
        if (ctx.measureText(axisText).width > w) {
          ctx.font = `10px ${window.CanalRecallUi.hudSurface.fontMono}`;
          axisText = axisLabel;
        }
        ctx.fillText(axisText, x, boxY + 45);
        ctx.fillStyle = "rgba(148,163,184,.25)";
        roundRect(ctx, x, boxY + 52, w, 7, 3.5);
        ctx.fill();
        if (axis.score > 0) {
          ctx.fillStyle = ribbon.color;
          const fillW = Math.max(4, w * axis.score);
          roundRect(ctx, x, boxY + 52, fillW, 7, Math.min(3.5, fillW / 2));
          ctx.fill();
        }
      });
      ctx.textAlign = "center";
    }
    // ---- Grading and persistence ----
    //
    // Thin adapters: the rules are in routeRibbon.ts and progressStore.ts.
    _idealRouteLength() {
      return idealRouteLength(this._plannedRouteLengthPx, this.routePath);
    }
    _computeRouteRibbon() {
      return computeRouteRibbon({
        correct: this.quizCorrect,
        attempts: this.quizAttempts,
        aidsUsed: this._assistUsage || {},
        typedAnswers: this.routeOptions.answerMode === "typing",
        idealPx: this._idealRouteLength(),
        actualPx: this._playerDistancePx()
      });
    }
    _getBestTime(key) {
      return getBestTime(localStorage, key);
    }
    _saveBestTime() {
      try {
        this._bestJustSet = recordBestTime(localStorage, this._raceKey, {
          time: this._rideSeconds(),
          date: (/* @__PURE__ */ new Date()).toISOString(),
          distance: pixelsToMiles(this._playerDistancePx(), PIXELS_PER_METER)
        });
      } catch (error) {
        console.warn("Could not save best time:", error);
      }
    }
    _loadExploration() {
      return readExploration(localStorage);
    }
    /**
     * Punchline for race open / briefing. Names the destination only — never the
     * start corridor under the wheels.
     */
    _composeMissionBrief() {
      const due = this.recall && typeof this.recall.dueReviews === "function" ? this.recall.dueReviews() : [];
      const hasCold = due.some((place) => place.cityId === (this.cityId || "amsterdam") && place.dueAt <= Date.now());
      return missionBrief({
        destinationName: this._destinationLabel(),
        travelMode: isBoat(this.travelMode) ? "boat" : isTransit(this.travelMode) ? "transit" : "car",
        routePattern: this.routePattern === "home" ? "home" : this.routePattern === "here" ? "here" : "surprise",
        cityName: this._cityDisplayName(),
        homeLearningRadiusKm: this._homeLearningRadiusKm || 0,
        hasColdOpenReview: COLD_OPEN_ENABLED && hasCold,
        // What the planned path rides, once planned; the straight-line corridor
        // count before that.
        reviewDueNearRoute: this._reviewRoute ? (this._reviewRoute.dueOnPath ?? this._reviewRoute.dueNear).length : 0
      });
    }
    /** Returns the merged collection so the finish card can show both the totals
     *  and what this route added. */
    _saveExploration() {
      try {
        const before = readExploration(localStorage);
        const after = mergeExploration(before, {
          learnedKind: travelProfile(this.travelMode).learnedKind,
          learnedNames: this.learnedNames,
          learnedStopNames: this.learnedStopNames || [],
          visitedNeighborhoods: this._visitedNeighborhoods,
          seenLandmarkNames: this._seenLandmarkNames,
          correct: this.quizCorrect,
          attempts: this.quizAttempts
        });
        saveExploration(localStorage, after);
        const gain = explorationGain(before, after);
        this._explorationRouteGain = gain;
        if (gain.newNames > 0) {
          const streak = notePlaceDay(localStorage);
          this._finishPlaceStreakLabel = placeStreakLabel(streak);
        } else {
          this._finishPlaceStreakLabel = placeStreakLabel(readPlaceStreak(localStorage));
        }
        const stamped = stampNewNeighborhoods(
          after,
          this._visitedNeighborhoods,
          readPassport(localStorage),
          void 0,
          // Landmarks noticed on a drive-by card or named in a question (G3).
          sightingCredit(readSightings(localStorage))
        );
        if (stamped.fresh.length) {
          savePassport(localStorage, stamped.passport);
          void loadStampArt();
        }
        this._finishPassportFresh = stamped.fresh;
        return after;
      } catch (error) {
        console.warn("Could not save exploration:", error);
        return null;
      }
    }
    /** Interpolate visual pose by StepClock alpha for smooth 60/120 Hz rendering; returns prior pose to restore after render. */
    _applyRenderPose(riding) {
      if (this._frameAlpha == null || !this._prevPose || !riding || !this.player) return null;
      const a = this._frameAlpha, p = this.player, prev = this._prevPose;
      const dx = p.x - prev.x, dy = p.y - prev.y;
      if (dx * dx + dy * dy >= 6400) return null;
      const saved = { x: p.x, y: p.y, angle: p.angle };
      const da = Math.atan2(Math.sin(p.angle - prev.angle), Math.cos(p.angle - prev.angle));
      p.x = prev.x + dx * a;
      p.y = prev.y + dy * a;
      p.angle = prev.angle + da * a;
      return saved;
    }
    /** Emit tyre smoke, exhaust, and dirt particles for ambient traffic cars. */
    _emitCarParticles() {
      for (const car2 of this.cars || []) {
        const cos = Math.cos(car2.angle), sin = Math.sin(car2.angle);
        if (car2.isDrifting) {
          const rx = -sin, ry = cos;
          for (const s of [-1, 1]) {
            const wx = car2.x - cos * car2.length * 0.35 + rx * s * car2.width * 0.4;
            const wy = car2.y - sin * car2.length * 0.35 + ry * s * car2.width * 0.4;
            this.particles.emit(wx, wy, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20 - 10, "smoke");
            this.particles.addSkidMark(wx, wy, 0.6);
          }
        }
        if (car2.throttle > 0.5 && Math.abs(car2.speed) > 50) {
          this.particles.emit(car2.x - cos * car2.length * 0.5, car2.y - sin * car2.length * 0.5, -cos * 15 + (Math.random() - 0.5) * 5, -sin * 15 + (Math.random() - 0.5) * 5, "exhaust");
        }
        if (car2.surfaceType === "grass" && Math.abs(car2.speed) > 30) {
          this.particles.emit(car2.x, car2.y, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, "dirt");
        }
      }
    }
    /** What this route added, for the finish card. */
    _explorationGain(before, after) {
      return explorationGain(before, after);
    }
  };
  window.CanalRecallRadar = { RadarMap, radarLocal, RADAR_RADIUS_M };
  installFreeRide(GamePresentationRuntime);
  installChainedRun(GamePresentationRuntime);
  installDelivery(GamePresentationRuntime);
  installPlaceJump();
  window.CanalRecallGameModules = window.CanalRecallGameModules || [];
  window.CanalRecallGameModules.push(GamePresentationRuntime);
})();
