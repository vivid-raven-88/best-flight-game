// Aurora Valley Ring Run — the instruments and the screens.
// One file, one job: keep the HUD numbers honest and show title, win, crash and pause.

var hudEls = {};

function hudInit() {
  var ids = ['hud-alt', 'hud-vsi', 'hud-spd', 'hud-thr-fill', 'hud-hdg', 'hud-compass',
    'hud-fuel-fill', 'hud-fuel-num', 'hud-rings', 'hud-score', 'hud-time', 'hud-msg',
    'ov-title', 'ov-win', 'ov-crash', 'ov-pause',
    'win-score', 'win-detail', 'crash-reason', 'crash-score'];
  for (var i = 0; i < ids.length; i++) {
    hudEls[ids[i]] = document.getElementById(ids[i]);
  }
  buildCompass();
}

function buildCompass() {
  var strip = hudEls['hud-compass'];
  if (!strip) return;
  var labels = ['N', '015', '030', '045', 'NE', '075', '090', 'E', '105', '120', '135', 'SE',
    '165', '180', 'S', '195', '210', '225', 'SW', '255', '270', 'W', '285', '300', '315', 'NW', '345'];
  var html = '';
  for (var r = 0; r < 3; r++) {
    for (var i = 0; i < labels.length; i++) {
      var major = (i % 2 === 0);
      html += '<span class="tick' + (major ? ' major' : '') + '">' + labels[i] + '</span>';
    }
  }
  strip.innerHTML = html;
}

function compassText(heading) {
  var h = ((Math.round(heading) % 360) + 360) % 360;
  var names = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW',
    'W', 'WNW', 'NW', 'NNW'];
  var name = names[Math.round(h / 22.5) % 16];
  return String(h).padStart(3, '0') + '° ' + name;
}

function updateHud() {
  if (!hudEls['hud-alt']) return;
  hudEls['hud-alt'].textContent = Math.max(0, Math.round(PLANE.alt)).toLocaleString('en-US');
  var clearance = PLANE.alt - terrainHeight(PLANE.dist, PLANE.lateral);
  hudEls['hud-alt'].style.color = clearance < 150 ? '#ff6a5e' : '#ffffff';
  var vsi = Math.round(PLANE.pitch * PLANE.speed * 0.7);
  hudEls['hud-vsi'].textContent = (vsi >= 0 ? '+' : '') + vsi + ' fpm';
  hudEls['hud-spd'].textContent = Math.round(PLANE.speed);
  hudEls['hud-thr-fill'].style.width = Math.round(PLANE.throttle * 100) + '%';
  hudEls['hud-hdg'].textContent = compassText(PLANE.heading);
  var strip = hudEls['hud-compass'];
  if (strip) {
    var stepPx = 46;
    var offset = -((PLANE.heading % 30) / 30) * stepPx * 2 - stepPx * 27;
    strip.style.transform = 'translateX(' + offset + 'px)';
  }
  var fuelPct = Math.max(0, Math.round(PLANE.fuel));
  hudEls['hud-fuel-fill'].style.width = fuelPct + '%';
  hudEls['hud-fuel-fill'].style.background = fuelPct < 25 ? '#ff5a4e' : '#37d67a';
  hudEls['hud-fuel-num'].textContent = fuelPct + '%';
  hudEls['hud-rings'].textContent = ringsHit() + ' / ' + CONFIG.ringCount;
  hudEls['hud-score'].textContent = PLANE.score.toLocaleString('en-US');
  var secs = Math.floor(PLANE.time);
  hudEls['hud-time'].textContent = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
  if (PLANE.messageTime > 0 && PLANE.message) {
    hudEls['hud-msg'].textContent = PLANE.message;
    hudEls['hud-msg'].style.opacity = '1';
  } else {
    hudEls['hud-msg'].style.opacity = '0';
  }
}

function showOverlay(which) {
  var names = ['ov-title', 'ov-win', 'ov-crash', 'ov-pause'];
  for (var i = 0; i < names.length; i++) {
    var el = hudEls[names[i]];
    if (el) el.classList.toggle('hidden', names[i] !== which);
  }
  if (which === 'ov-win' && hudEls['win-score']) {
    hudEls['win-score'].textContent = PLANE.score.toLocaleString('en-US');
    var kind = PLANE.winKind === 'landing'
      ? 'Landed on the Aurora strip — smooth as glass.'
      : 'All ' + CONFIG.ringCount + ' rings flown.';
    var mins = Math.floor(PLANE.time / 60);
    var secs = Math.floor(PLANE.time % 60);
    hudEls['win-detail'].textContent = kind + '  Time ' + mins + ':' +
      String(secs).padStart(2, '0') + '  ·  Time bonus +' + (PLANE.timeBonus || 0) +
      '  ·  Fuel left ' + Math.max(0, Math.round(PLANE.fuel)) + '%';
  }
  if (which === 'ov-crash' && hudEls['crash-score']) {
    var reason = PLANE.crashReason === 'fuel'
      ? 'Out of fuel — the Kestrel glided down into the valley.'
      : 'The Kestrel met the hillside. Watch the terrain and keep some altitude in hand.';
    hudEls['crash-reason'].textContent = reason;
    hudEls['crash-score'].textContent = 'Rings ' + ringsHit() + ' / ' + CONFIG.ringCount +
      '  ·  Score ' + PLANE.score.toLocaleString('en-US');
  }
}
