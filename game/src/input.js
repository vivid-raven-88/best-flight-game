// Aurora Valley Ring Run — keyboard and mouse input.
// One file, one job: read the pilot's hands and turn them into pitch, bank, throttle.

var INPUT = {
  keys: {},
  mouseX: 0.5,
  mouseSeen: false,
  mouseTime: 0,
  wheel: 0
};

function inputInit(canvas) {
  window.addEventListener('keydown', function (e) {
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' || e.code === 'Space') {
      e.preventDefault();
    }
    INPUT.keys[e.code] = true;
    if (window.__game && window.__game.onKey) window.__game.onKey(e.code, true);
  });
  window.addEventListener('keyup', function (e) {
    INPUT.keys[e.code] = false;
  });
  window.addEventListener('blur', function () {
    INPUT.keys = {};
  });
  canvas.addEventListener('mousemove', function (e) {
    var rect = canvas.getBoundingClientRect();
    INPUT.mouseX = (e.clientX - rect.left) / Math.max(1, rect.width);
    INPUT.mouseSeen = true;
    INPUT.mouseTime = performance.now();
  });
  canvas.addEventListener('mouseleave', function () {
    INPUT.mouseSeen = false;
  });
  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    INPUT.wheel += (e.deltaY < 0 ? 1 : -1);
  }, { passive: false });
  canvas.addEventListener('mousedown', function () {
    if (window.__game && window.__game.onClick) window.__game.onClick();
  });
}

function inputPitch() {
  var up = (INPUT.keys['ArrowUp'] ? 1 : 0);
  var down = (INPUT.keys['ArrowDown'] ? 1 : 0);
  return up - down;
}

function inputBank() {
  var left = (INPUT.keys['ArrowLeft'] ? 1 : 0);
  var right = (INPUT.keys['ArrowRight'] ? 1 : 0);
  var keys = right - left;
  if (keys !== 0) return keys;
  if (INPUT.mouseSeen && performance.now() - INPUT.mouseTime < 1200) {
    var off = (INPUT.mouseX - 0.5) * 2;
    if (Math.abs(off) < 0.08) return 0;
    return Math.max(-1, Math.min(1, off * 1.4));
  }
  return 0;
}

function inputThrottleDelta() {
  var up = (INPUT.keys['KeyW'] || INPUT.keys['ShiftLeft'] || INPUT.keys['ShiftRight']) ? 1 : 0;
  var down = (INPUT.keys['KeyS'] || INPUT.keys['ControlLeft'] || INPUT.keys['ControlRight']) ? 1 : 0;
  var delta = up - down;
  if (INPUT.wheel !== 0) {
    delta += INPUT.wheel * 0.15;
    INPUT.wheel = 0;
  }
  return delta;
}

function inputPressed(code) {
  return !!INPUT.keys[code];
}
