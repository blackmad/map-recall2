// ============================================================
// PLAYER CAR
// ============================================================
class PlayerCar extends Car {
  constructor(x, y, angle) {
    super(x, y, angle, COLORS.player, 'PLAYER');
    this.controlMode = 'relative';
  }
  // Touch drives through the street-follow pad (input.streetButtons) or an
  // analog stick (input.stick); the keyboard keeps its arrows. Absolute mode is screen-relative in both: the pointed
  // direction is rotated by the camera, so "right" is right on screen whether
  // the map is north-up or turned. `camera` is attached by the route setup.
  handleInput(input) {
    const ui = window.CanalRecallUi;
    this._headingTarget = null;
    this._cruiseFraction = null;
    this._stickBraking = false;
    this._stickHardSteer = false;
    this._pivot = 0;
    const wantedTurnAround = this._turnAroundHeld;
    this._turnAroundHeld = false;
    this.handbrake = input.isDown('Space');
    this._streetCommand = null;
    const keyboard = {
      ArrowUp: input.isDown('ArrowUp') || input.isDown('KeyW'),
      ArrowDown: input.isDown('ArrowDown') || input.isDown('KeyS'),
      ArrowLeft: input.isDown('ArrowLeft') || input.isDown('KeyA'),
      ArrowRight: input.isDown('ArrowRight') || input.isDown('KeyD'),
    };
    const stickHeld = !!input.stickHeld;
    const stick = stickHeld ? input.stick : null;
    const rotation = (this.camera && this.camera.rotation) || 0;

    if (this.controlMode === 'street') {
      // Follow the street; buttons queue the next turn (streetFollow.ts). The
      // command is computed in update(), where the track is to hand.
      const pad = input.streetButtons || ui.noStreetButtons();
      // A key tapped between two frames counts for one frame, like a pad tap:
      // one frame of a side is enough to choose it (a tap at a T-junction).
      const tapped = (code, alt) => !!(input.wasPressed && (input.wasPressed(code) || input.wasPressed(alt)));
      this._streetButtons = {
        left: pad.left || keyboard.ArrowLeft || tapped('ArrowLeft', 'KeyA'),
        right: pad.right || keyboard.ArrowRight || tapped('ArrowRight', 'KeyD'),
        back: pad.back || keyboard.ArrowDown,
        forward: keyboard.ArrowUp,
      };
      this.steerInput = 0;
      this.brake = 0;
      this.throttle = 0;
      return;
    }
    this._streetButtons = null;

    if (this.controlMode === 'absolute') {
      let command = null;
      if (stick) command = ui.absoluteCommand(stick, rotation);
      else {
        const screenAngle = ui.keysScreenAngle(keyboard);
        if (screenAngle != null) command = { targetAngle: ui.screenToWorldAngle(screenAngle, rotation), speedFraction: 1 };
      }
      this.steerInput = 0;
      this.brake = 0;
      if (command) {
        this._headingTarget = command.targetAngle;
        this._cruiseFraction = command.speedFraction;
      } else {
        this.throttle = 0;
      }
      return;
    }

    if (stickHeld) {
      const command = ui.relativeCommand(stick);
      // Keyboard and stick are separate input maps blended by max
      // (touchControls.blendDriveLevers): an arrow held with a thumb resting on
      // the stick still steers or brakes instead of the stick silently winning.
      const keys = {
        throttle: keyboard.ArrowUp ? 1 : 0,
        brake: keyboard.ArrowDown ? 1 : 0,
        steer: (keyboard.ArrowRight ? 1 : 0) - (keyboard.ArrowLeft ? 1 : 0),
      };
      const blended = ui.blendDriveLevers
        ? ui.blendDriveLevers({ throttle: 0, brake: command.brake, steer: command.steer }, keys)
        : { throttle: 0, brake: command.brake, steer: command.steer };
      this.steerInput = blended.steer;
      this.brake = blended.brake;
      this.throttle = 0;
      this._cruiseFraction = blended.brake > 0 ? null : keys.throttle ? 1 : command.speedFraction;
      this._stickBraking = blended.brake > 0;
      this._stickHardSteer = Math.abs(blended.steer) > 0.6;
      this._pivot = command.pivot;
      // One swing per pull: the stick must come off "back" to arm another.
      this._turnAroundHeld = command.turnAround;
      if (command.turnAround && !wantedTurnAround) this._turnAroundArmed = true;
      if (!command.turnAround) this._turnAroundArmed = false;
      return;
    }
    this._turnAroundArmed = false;
    this.throttle = keyboard.ArrowUp ? 1 : 0;
    this.brake = keyboard.ArrowDown ? 1 : 0;
    this.steerInput = 0;
    if (keyboard.ArrowLeft) this.steerInput = -1;
    if (keyboard.ArrowRight) this.steerInput = 1;
  }

  /** One frame of street following: read the corridors around the bike and
   *  turn the command into the same levers the stick uses. */
  _applyStreetFollow(dt, track) {
    const ui = window.CanalRecallUi;
    const contacts = track && track.getRoadContacts ? track.getRoadContacts(this.x, this.y) : [];
    // The probe lets it aim down the street rather than along the short piece
    // underfoot (ways zig-zag where digitised in small pieces).
    const probe = track && track.getRoadContacts ? (x, y) => track.getRoadContacts(x, y) : undefined;
    const step = ui.stepStreetFollow(this._streetState || ui.initialStreetFollowState(), this._streetButtons, {
      heading: this.angle, speed: this.speed, contacts, dt, probe,
    });
    this._streetState = step.state;
    const command = step.command;
    this._streetCommand = command;
    this._headingTarget = command.targetHeading;
    this._cruiseFraction = command.brake > 0 ? null : command.speedFraction;
    this.brake = command.brake;
    this._stickBraking = command.brake > 0;
    this.steerInput = command.steer;
    this._pivot = command.pivot;
    // The road guard must not ease the heading back while a turn is under way.
    this._stickHardSteer = step.state.turning != null || !!command.pivot;
    if (command.turnAround) this._turnAroundArmed = true;
  }

  /** What the HUD shows for street following: the queued side, and whether
   *  the bike is waiting at a junction for a choice. */
  get streetFollowView() {
    if (!this._streetButtons) return null;
    const state = this._streetState;
    return {
      queuedTurn: state ? state.queuedTurn : 0,
      parked: !state || state.parked,
      turning: !!(state && state.turning != null),
      awaitingChoice: !!(this._streetCommand && this._streetCommand.awaitingChoice),
      turnMarker: (this._streetCommand && this._streetCommand.turnMarker) || null,
      buttons: this._streetButtons,
    };
  }

  /** The street-following state, for the painted arrow ahead (roadArrow.ts); null outside it and while turning round. */
  get streetFollowState() {
    if (!this._streetButtons || this._uTurnHeading != null) return null;
    return this._streetState || window.CanalRecallUi.initialStreetFollowState();
  }

  update(dt, track) {
    const ui = window.CanalRecallUi;
    const nearestRoad = (angle) => (track && track.isOpenTrack && track.getNearestRoad
      ? track.getNearestRoad(this.x, this.y, angle)
      : null);
    // Relative stick pulled straight back and held: once slow, swing round
    // along the street on the spot (see touchControls.relativeCommand).
    if (this._turnAroundArmed && this._uTurnHeading == null && Math.abs(this.speed) < ui.TURN_AROUND_MAX_SPEED) {
      const road = nearestRoad(this.angle);
      this._uTurnHeading = ui.turnAroundHeading(this.angle, road ? road.angle : null);
      this._turnAroundArmed = false;
    }
    if (this._uTurnHeading != null) {
      this.angle = ui.turnToward(this.angle, this._uTurnHeading, ui.TURN_AROUND_RATE * dt);
      this.speed = 0; this.vx = 0; this.vy = 0; this.throttle = 0; this.steerInput = 0;
      if (Math.abs(ui.normalizeAngle(this._uTurnHeading - this.angle)) < 1e-3) this._uTurnHeading = null;
    }
    if (this._streetButtons) {
      // A turn-around in progress owns the heading until it lands.
      if (this._uTurnHeading == null) this._applyStreetFollow(dt, track);
      else { this._headingTarget = null; this._cruiseFraction = null; this._streetCommand = null; }
    }
    // A walk-the-bike footbridge (walkBridges.ts, #405 q3): walking pace while on it, the top speed lowered
    // for this frame so the cruise and the steer model both hold it there. `walkingBike` feeds the HUD notice.
    const SURFACE = window.CanalRecallRoadSurface;
    const baseMaxSpeed = this.maxSpeed;
    this.walkingBike = false;
    if (!this.isBoat && SURFACE && SURFACE.walkLinkUnderfoot && track && track.isOpenTrack && track.getRoadContacts && track.segments) {
      const underfoot = SURFACE.walkLinkUnderfoot(track.getRoadContacts(this.x, this.y), track.segments);
      this.walkingBike = SURFACE.updateWalkState(this._walkState || (this._walkState = SURFACE.initialWalkState()), underfoot);
      if (this.walkingBike) {
        this.maxSpeed = SURFACE.walkSpeedCap(baseMaxSpeed);
        SURFACE.capToWalkingPace(this, this.maxSpeed);
      }
    }
    // First person (V): a lower top speed, eased down to on entry (engine/fpsCamera.ts FPS_SPEED_SCALE, `?fpsSpeed=`).
    const VM = window.canalRecallGame && window.canalRecallGame.vectorMap;
    const fpsScale = !this.isBoat && VM && typeof VM.fpsSpeedScale === 'function' ? VM.fpsSpeedScale() : 1;
    // A delivery rides slower still, so the corner signs can be read (deliveryRuntime.ts).
    if (fpsScale < 1 || this.speedLimit) {
      const cap = Math.min(this.maxSpeed, baseMaxSpeed * fpsScale, this.speedLimit || Infinity);
      const eased = !VM || !VM.fpsEaseSpeed ? cap : VM.fpsEaseSpeed(this.speed, cap, dt);
      if (eased !== this.speed && this.speed !== 0) { const k = eased / this.speed; this.vx *= k; this.vy *= k; this.speed = eased; }
      // The physics clamps to maxSpeed at once: hold the limit at the eased speed until it has come down to the cap.
      this.maxSpeed = Math.max(cap, Math.abs(eased));
    }
    let cruise = this._cruiseFraction;
    // Hard sideways while nearly stopped (stuck at a kerb, or waiting at a
    // junction): swing on the spot rather than rolling forward into the kerb.
    if (this._pivot && this._uTurnHeading == null && Math.abs(this.speed) < ui.TURN_AROUND_MAX_SPEED) {
      this.angle = ui.normalizeAngle(this.angle + this._pivot * ui.PIVOT_RATE * dt);
      this.speed = 0; this.vx = 0; this.vy = 0; this.steerInput = 0;
      cruise = null; this.throttle = 0;
    }
    if (this._headingTarget != null && this._streetCommand) {
      // Street following already picked the street; ease onto it slowly so
      // the heading (and the camera behind it) never snaps.
      if (cruise != null) cruise *= ui.alignmentSpeedScale(this._headingTarget - this.angle);
      this.angle = ui.turnToward(this.angle, this._headingTarget, ui.STREET_TURN_RATE * dt);
    } else if (this._headingTarget != null) {
      // Follow the street/canal when the pointed direction is close to it, so
      // a slanted street does not mean steering into the kerb.
      const road = nearestRoad(this._headingTarget);
      const heading = ui.assistedHeading(this._headingTarget, road ? road.angle : null);
      // Pointing back down the street turns on the spot instead of arcing
      // into the kerb, where the road guard would straighten it again.
      if (cruise != null) cruise *= ui.alignmentSpeedScale(heading - this.angle);
      this.angle = ui.turnToward(this.angle, heading, ui.ABSOLUTE_TURN_RATE * dt);
    }
    if (cruise != null) {
      this.throttle = ui.cruiseThrottle(this.speed, this.maxSpeed * cruise, this.maxSpeed);
    }
    super.update(dt, track);
    this.maxSpeed = baseMaxSpeed;
    // Stick braking stops; it does not reverse a bicycle down the street.
    // Street following never reverses at all: parked or waiting at a
    // junction, rolling resistance at zero speed crept it backwards.
    if ((this._stickBraking || this._streetButtons) && this.speed < 0) { this.speed = 0; this.vx = 0; this.vy = 0; }
  }
}
