// Aurora Valley Ring Run — the aircraft and its flight.
// One file, one job: the plane's state, its physics, rings, fuel, winning and crashing.

var GAME_STATE = 'title';

var PLANE = {
  dist: 0.3,
  lateral: 0,
  alt: 0,
  speed: 0,
  heading: 90,
  drift: 0,
  bank: 0,
  pitch: 0,
  throttle: 0.6,
  fuel: CONFIG.startFuel,
  score: 0,
  time: 0,
  hasFlown: false,
  airborne: false,
  announcedRunway: false,
  crashReason: '',
  winKind: '',
  flash: 0,
  message: '',
  messageTime: 0
};

function resetFlight() {
  PLANE.dist = 0.3;
  PLANE.lateral = 0;
  PLANE.alt = 0;
  PLANE.speed = 0;
  PLANE.heading = 90;
  PLANE.drift = 0;
  PLANE.bank = 0;
  PLANE.pitch = 0;
  PLANE.throttle = 0.6;
  PLANE.fuel = CONFIG.startFuel;
  PLANE.score = 0;
  PLANE.time = 0;
  PLANE.hasFlown = false;
  PLANE.airborne = false;
  PLANE.announcedRunway = false;
  PLANE.crashReason = '';
  PLANE.winKind = '';
  PLANE.flash = 0;
  PLANE.message = '';
  PLANE.messageTime = 0;
  for (var i = 0; i < WORLD.rings.length; i++) WORLD.rings[i].state = 'ahead';
}

function startFlight() {
  resetFlight();
  GAME_STATE = 'flying';
  audioResume();
  audioStartEngine();
  setMessage('Take off — full throttle, then pull up gently');
}

function setMessage(text) {
  PLANE.message = text;
  PLANE.messageTime = 3.5;
}

function crashFlight(reason) {
  if (GAME_STATE !== 'flying') return;
  GAME_STATE = 'crash';
  PLANE.crashReason = reason;
  audioCrash();
}

function winFlight(kind) {
  if (GAME_STATE !== 'flying') return;
  GAME_STATE = 'win';
  PLANE.winKind = kind;
  if (kind === 'landing') PLANE.score += CONFIG.landingScore;
  var timeBonus = Math.max(0, Math.round((150 - PLANE.time) * 2));
  PLANE.score += timeBonus;
  PLANE.timeBonus = timeBonus;
  audioWin();
}

function checkRings(prevDist) {
  for (var i = 0; i < WORLD.rings.length; i++) {
    var ring = WORLD.rings[i];
    if (ring.state !== 'ahead') continue;
    if (prevDist < ring.dist && PLANE.dist >= ring.dist) {
      var dLatFt = (PLANE.lateral - ring.lateral) * CONFIG.feetPerLateral;
      var dAltFt = PLANE.alt - ring.alt;
      var d = Math.sqrt(dLatFt * dLatFt + dAltFt * dAltFt);
      if (d < ring.radius) {
        ring.state = 'hit';
        PLANE.score += CONFIG.ringScore;
        PLANE.fuel = Math.min(100, PLANE.fuel + CONFIG.fuelPerRing);
        PLANE.flash = 0.6;
        audioChime();
        setMessage('Ring ' + ringsHit() + ' of ' + CONFIG.ringCount + ' — +' + CONFIG.ringScore + ' points, fuel topped up');
        if (ringsHit() >= CONFIG.ringCount) {
          winFlight('rings');
        }
      } else {
        ring.state = 'missed';
        setMessage('Missed a ring — keep flying, the next one is ahead');
      }
    }
  }
}

function updatePlane(dt) {
  if (GAME_STATE !== 'flying') return;
  PLANE.time += dt;
  if (PLANE.messageTime > 0) PLANE.messageTime -= dt;
  if (PLANE.flash > 0) PLANE.flash -= dt;

  var pitchIn = inputPitch();
  var bankIn = inputBank();
  var throttleDelta = inputThrottleDelta();

  PLANE.throttle = Math.max(0, Math.min(1, PLANE.throttle + throttleDelta * dt * 0.9));
  if (PLANE.fuel <= 0) PLANE.throttle = 0;

  var targetSpeed = CONFIG.minSpeed + PLANE.throttle * (CONFIG.maxSpeed - CONFIG.minSpeed);
  var rate = targetSpeed > PLANE.speed ? 26 : 42;
  PLANE.speed += Math.max(-rate * dt, Math.min(rate * dt, targetSpeed - PLANE.speed));

  PLANE.pitch += (pitchIn - PLANE.pitch) * Math.min(1, dt * 6);
  PLANE.bank += (bankIn - PLANE.bank) * Math.min(1, dt * 5);

  var verticalSpeed = PLANE.pitch * PLANE.speed * 0.7;
  if (PLANE.speed < 80) verticalSpeed -= (80 - PLANE.speed) * 0.5;
  if (PLANE.fuel <= 0) verticalSpeed -= 55;
  PLANE.alt += verticalSpeed * dt;
  if (PLANE.alt > CONFIG.maxAltitude) PLANE.alt = CONFIG.maxAltitude;
  if (PLANE.alt < 0) PLANE.alt = 0;
  if (PLANE.alt > 20) PLANE.airborne = true;

  PLANE.drift += PLANE.bank * 5 * dt;
  if (PLANE.drift > 25) PLANE.drift = 25;
  if (PLANE.drift < -25) PLANE.drift = -25;
  if (Math.abs(PLANE.bank) < 0.1) PLANE.drift *= Math.max(0, 1 - dt * 0.8);
  PLANE.heading = 90 + PLANE.bank * 20 + PLANE.drift;

  var lateralSpeed = PLANE.bank * 0.8 * (PLANE.speed / 140);
  PLANE.lateral += lateralSpeed * dt;
  if (PLANE.lateral > CONFIG.valleyHalfWidth) PLANE.lateral = CONFIG.valleyHalfWidth;
  if (PLANE.lateral < -CONFIG.valleyHalfWidth) PLANE.lateral = -CONFIG.valleyHalfWidth;

  var prevDist = PLANE.dist;
  PLANE.dist += PLANE.speed * 0.004 * dt;

  if (PLANE.alt > 150) PLANE.hasFlown = true;

  if (!PLANE.announcedRunway && PLANE.dist >= CONFIG.runwayStart - 1.3) {
    PLANE.announcedRunway = true;
    setMessage('Runway ahead — line up for landing');
  }

  PLANE.fuel -= (CONFIG.fuelDrainBase + PLANE.throttle * CONFIG.fuelDrainThrottle) * dt;
  if (PLANE.fuel < 0) PLANE.fuel = 0;

  checkRings(prevDist);

  if (GAME_STATE !== 'flying') return;

  var groundNow = terrainHeight(PLANE.dist, PLANE.lateral);
  if (PLANE.alt - groundNow < 150 && verticalSpeed < 0 && PLANE.messageTime <= 0) {
    setMessage('Terrain! Pull up!');
  }

  // Landing: slow, low, on the strip, after having flown — and only once at
  // least half the rings are banked, so the rings stay the mission.
  if (PLANE.hasFlown && PLANE.alt <= 12 && PLANE.speed < 110 &&
      PLANE.dist >= CONFIG.runwayStart && PLANE.dist <= CONFIG.runwayEnd &&
      Math.abs(PLANE.lateral) < CONFIG.runwayHalfWidth) {
    if (ringsHit() >= 4) {
      winFlight('landing');
      return;
    }
    setMessage('Touchdown! The mission needs 4 rings before a landing counts — take off again');
  }

  var ground = terrainHeight(PLANE.dist, PLANE.lateral);
  if (PLANE.alt <= ground + 8 && (PLANE.airborne || ground > 25)) {
    crashFlight(PLANE.fuel <= 0 ? 'fuel' : 'terrain');
    return;
  }

  audioEngine(PLANE.speed, PLANE.throttle);
}
