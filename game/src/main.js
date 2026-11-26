// Aurora Valley Ring Run — the game loop and wiring.
// One file, one job: start the flight, run each frame, and expose a test handle.

var canvas = null;
var ctx = null;
var lastTime = 0;
var lastShownState = '';

function gameLoop(timestamp) {
  requestAnimationFrame(gameLoop);
  var dt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;
  if (dt > 0.05) dt = 0.05;
  if (dt < 0) dt = 0;
  if (GAME_STATE === 'flying') {
    updatePlane(dt);
  }
  if (GAME_STATE !== lastShownState) {
    lastShownState = GAME_STATE;
    if (GAME_STATE === 'win') showOverlay('ov-win');
    else if (GAME_STATE === 'crash') showOverlay('ov-crash');
    else if (GAME_STATE === 'title') showOverlay('ov-title');
    else if (GAME_STATE === 'paused') showOverlay('ov-pause');
    else showOverlay(null);
  }
  renderScene(ctx, timestamp / 1000);
  updateHud();
}

function onGameKey(code, down) {
  if (!down) return;
  if (code === 'Enter' || code === 'Space') {
    if (GAME_STATE === 'title' || GAME_STATE === 'win' || GAME_STATE === 'crash') {
      startFlight();
      showOverlay(null);
    }
  } else if (code === 'KeyP') {
    if (GAME_STATE === 'flying') {
      GAME_STATE = 'paused';
      showOverlay('ov-pause');
    } else if (GAME_STATE === 'paused') {
      GAME_STATE = 'flying';
      showOverlay(null);
    }
  } else if (code === 'KeyM') {
    AudioSys.muted = !AudioSys.muted;
    audioSetMuted(AudioSys.muted);
  }
}

function onGameClick() {
  audioResume();
  if (GAME_STATE === 'title' || GAME_STATE === 'win' || GAME_STATE === 'crash') {
    startFlight();
    showOverlay(null);
  } else if (GAME_STATE === 'paused') {
    GAME_STATE = 'flying';
    showOverlay(null);
  }
}

function initGame() {
  canvas = document.getElementById('game');
  ctx = canvas.getContext('2d');
  buildWorld();
  inputInit(canvas);
  hudInit();
  resetFlight();
  GAME_STATE = 'title';
  showOverlay('ov-title');
  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
  // Test handle for automated play-testing: read-only state, no cheats in the loop.
  window.__game = {
    plane: PLANE,
    world: WORLD,
    config: CONFIG,
    get state() { return GAME_STATE; },
    start: startFlight,
    onKey: onGameKey,
    onClick: onGameClick
  };
}

document.addEventListener('DOMContentLoaded', initGame);
