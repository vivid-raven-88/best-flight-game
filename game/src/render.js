// Aurora Valley Ring Run — everything the eye sees.
// One file, one job: draw the sky, terrain, runway, rings and the Kestrel on canvas.

function horizonY() {
  var y = CONFIG.horizonBaseY - PLANE.alt * 0.02 + PLANE.pitch * 20;
  if (y < 240) y = 240;
  if (y > 430) y = 430;
  return y;
}

// Project a world point into screen space. Null when behind the camera.
function project(dist, lateral, alt) {
  var dz = (dist - PLANE.dist) * CONFIG.feetPerUnit;
  if (dz < 40) return null;
  var dx = (lateral - PLANE.lateral) * CONFIG.feetPerLateral;
  var dy = alt - PLANE.alt;
  var focal = CONFIG.focalLength;
  return {
    x: CONFIG.canvasWidth / 2 + (dx / dz) * focal,
    y: horizonY() - (dy / dz) * focal,
    s: focal / dz
  };
}

function drawSky(ctx, time) {
  var g = ctx.createLinearGradient(0, 0, 0, CONFIG.canvasHeight);
  g.addColorStop(0, '#16264f');
  g.addColorStop(0.42, '#4a5f9e');
  g.addColorStop(0.55, '#e8823a');
  g.addColorStop(0.62, '#f7b267');
  g.addColorStop(1, '#2d5a26');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  // Low dawn sun with a soft halo.
  var sunX = 960;
  var sunY = 150;
  var halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  halo.addColorStop(0, 'rgba(255, 236, 180, 0.95)');
  halo.addColorStop(0.25, 'rgba(255, 200, 110, 0.55)');
  halo.addColorStop(1, 'rgba(255, 200, 110, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = '#ffedbe';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  void time;
}

function drawClouds(ctx) {
  ctx.fillStyle = 'rgba(255, 244, 230, 0.85)';
  for (var i = 0; i < WORLD.clouds.length; i++) {
    var c = WORLD.clouds[i];
    var p = project(c.dist, c.lateral, c.alt);
    if (!p) continue;
    if (p.x < -260 || p.x > CONFIG.canvasWidth + 260) continue;
    if (p.y < -80 || p.y > horizonY() + 40) continue;
    var w = c.size * p.s * 1.4;
    var h = w * 0.36;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, w, h, 0, 0, Math.PI * 2);
    ctx.ellipse(p.x - w * 0.45, p.y + h * 0.25, w * 0.6, h * 0.7, 0, 0, Math.PI * 2);
    ctx.ellipse(p.x + w * 0.45, p.y + h * 0.25, w * 0.6, h * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRidges(ctx) {
  var hy = horizonY();
  var layers = [
    { color: '#46578f', amp: 95, idx: 1 },
    { color: '#33427a', amp: 70, idx: 2 }
  ];
  for (var l = 0; l < layers.length; l++) {
    ctx.fillStyle = layers[l].color;
    ctx.beginPath();
    ctx.moveTo(0, hy + 2);
    for (var x = 0; x <= CONFIG.canvasWidth; x += 16) {
      var h = ridgeHeight(x / CONFIG.canvasWidth, layers[l].idx) * layers[l].amp;
      ctx.lineTo(x, hy - h + l * 14);
    }
    ctx.lineTo(CONFIG.canvasWidth, hy + 2);
    ctx.closePath();
    ctx.fill();
  }
}

function drawGround(ctx) {
  var hy = horizonY();
  var g = ctx.createLinearGradient(0, hy, 0, CONFIG.canvasHeight);
  g.addColorStop(0, '#5d8a3c');
  g.addColorStop(0.5, '#48702f');
  g.addColorStop(1, '#2d5a26');
  ctx.fillStyle = g;
  ctx.fillRect(0, hy, CONFIG.canvasWidth, CONFIG.canvasHeight - hy);
}

function drawFields(ctx) {
  for (var i = 0; i < WORLD.fields.length; i++) {
    var f = WORLD.fields[i];
    var ground = terrainHeight(f.dist, f.lateral);
    var p = project(f.dist, f.lateral, ground);
    if (!p) continue;
    if (p.y < horizonY() - 4 || p.y > CONFIG.canvasHeight + 40) continue;
    var w = f.width * CONFIG.feetPerLateral * p.s;
    var h = f.depth * CONFIG.feetPerUnit * p.s * 0.55;
    if (w < 2 || h < 1) continue;
    ctx.fillStyle = f.color;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, w / 2, Math.max(1.5, h / 2), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawRiver(ctx) {
  ctx.strokeStyle = '#5fa8d8';
  ctx.lineCap = 'round';
  var started = false;
  ctx.beginPath();
  for (var i = 0; i < WORLD.riverBend.length; i++) {
    var r = WORLD.riverBend[i];
    var ground = terrainHeight(r.dist, r.lateral);
    var p = project(r.dist, r.lateral, ground);
    if (!p) continue;
    if (p.y < horizonY() || p.y > CONFIG.canvasHeight) continue;
    var w = Math.max(1, 26 * p.s);
    if (!started) {
      ctx.moveTo(p.x, p.y);
      started = true;
    } else {
      ctx.lineTo(p.x, p.y);
    }
    ctx.lineWidth = w;
  }
  if (started) ctx.stroke();
}

function drawRunway(ctx) {
  if (CONFIG.runwayEnd < PLANE.dist - 0.5) return;
  var corners = [
    project(CONFIG.runwayStart, -CONFIG.runwayHalfWidth, 0),
    project(CONFIG.runwayStart, CONFIG.runwayHalfWidth, 0),
    project(CONFIG.runwayEnd, CONFIG.runwayHalfWidth, 0),
    project(CONFIG.runwayEnd, -CONFIG.runwayHalfWidth, 0)
  ];
  for (var i = 0; i < 4; i++) if (!corners[i]) return;
  ctx.fillStyle = '#9aa0a8';
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (var j = 1; j < 4; j++) ctx.lineTo(corners[j].x, corners[j].y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f2f5f7';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Centreline dashes.
  ctx.strokeStyle = '#ffffff';
  for (var d = CONFIG.runwayStart + 0.2; d < CONFIG.runwayEnd - 0.1; d += 0.4) {
    var a = project(d, 0, 1);
    var b = project(d + 0.22, 0, 1);
    if (!a || !b) continue;
    ctx.lineWidth = Math.max(1, 3 * a.s);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  // Threshold bars at the near end.
  var t1 = project(CONFIG.runwayStart + 0.05, -0.32, 1);
  var t2 = project(CONFIG.runwayStart + 0.05, 0.32, 1);
  if (t1 && t2) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2, 8 * t1.s);
    ctx.beginPath();
    ctx.moveTo(t1.x, t1.y);
    ctx.lineTo(t2.x, t2.y);
    ctx.stroke();
  }
}

function drawTrees(ctx) {
  for (var i = 0; i < WORLD.trees.length; i++) {
    var t = WORLD.trees[i];
    var ground = terrainHeight(t.dist, t.lateral);
    var p = project(t.dist, t.lateral, ground);
    if (!p) continue;
    if (p.y < horizonY() - 6 || p.y > CONFIG.canvasHeight + 20) continue;
    var h = t.height * p.s;
    if (h < 1.5) continue;
    var w = h * 0.55;
    ctx.fillStyle = t.shade > 0.5 ? '#1f4d24' : '#2c6130';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - h);
    ctx.lineTo(p.x - w / 2, p.y);
    ctx.lineTo(p.x + w / 2, p.y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawRings(ctx) {
  var target = nextRing();
  for (var i = 0; i < WORLD.rings.length; i++) {
    var ring = WORLD.rings[i];
    if (ring.dist < PLANE.dist - 0.4) continue;
    var p = project(ring.dist, ring.lateral, ring.alt);
    if (!p) continue;
    if (p.x < -160 || p.x > CONFIG.canvasWidth + 160) continue;
    if (p.y < -120 || p.y > CONFIG.canvasHeight + 120) continue;
    var r = ring.radius * p.s;
    if (r < 2) continue;
    var isNext = target && target.index === ring.index;
    var color = ring.state === 'hit' ? '#7dff9a'
      : ring.state === 'missed' ? '#8a97a8'
      : isNext ? '#ffb020' : '#59c2ff';
    ctx.save();
    ctx.globalAlpha = ring.state === 'missed' ? 0.45 : 0.95;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, r * 0.09);
    ctx.shadowColor = color;
    ctx.shadowBlur = isNext ? 26 : 12;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r, r * 0.92, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(1, r * 0.03);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r * 0.82, r * 0.75, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    if (isNext && r > 14) {
      var ahead = Math.max(0, ring.dist - PLANE.dist);
      var label = 'RING ' + (ring.index + 1) + ' / ' + CONFIG.ringCount + '  —  ' + ahead.toFixed(1) + ' nm';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      // Above the ring when there is room, else inside its upper half —
      // never under the message bar, never behind the aircraft.
      var labelY = p.y - r - 14;
      if (labelY < 150) labelY = p.y - r * 0.45;
      ctx.fillText(label, p.x, labelY);
    }
  }
}

function drawPlaneShadow(ctx) {
  var ground = terrainHeight(PLANE.dist + 0.15, PLANE.lateral);
  var p = project(PLANE.dist + 0.15, PLANE.lateral, ground);
  if (!p) return;
  var h = Math.max(0, PLANE.alt - ground);
  var w = Math.max(8, 15000 / (h + 220));
  ctx.fillStyle = 'rgba(10, 20, 10, ' + Math.max(0.08, 0.35 - h / 2400) + ')';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, w, w * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlane(ctx) {
  var cx = CONFIG.canvasWidth / 2;
  var cy = 478;
  var scale = 1 + PLANE.speed / 1400;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(PLANE.bank * 0.42);
  ctx.scale(scale, scale);
  // Prop blur ahead of the nose.
  ctx.fillStyle = 'rgba(220, 230, 240, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, -118, 16, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  // Main wings.
  var wingGrad = ctx.createLinearGradient(0, -30, 0, 30);
  wingGrad.addColorStop(0, '#eef3f8');
  wingGrad.addColorStop(1, '#9fb4cc');
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-196, 6);
  ctx.lineTo(-30, -14);
  ctx.lineTo(30, -14);
  ctx.lineTo(196, 6);
  ctx.lineTo(150, 26);
  ctx.lineTo(-150, 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a6b80';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Fuselage, nose away from the viewer.
  var bodyGrad = ctx.createLinearGradient(-26, 0, 26, 0);
  bodyGrad.addColorStop(0, '#c7d3de');
  bodyGrad.addColorStop(0.5, '#f4f8fb');
  bodyGrad.addColorStop(1, '#c7d3de');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-20, -108);
  ctx.quadraticCurveTo(0, -122, 20, -108);
  ctx.lineTo(30, 58);
  ctx.quadraticCurveTo(0, 72, -30, 58);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a6b80';
  ctx.stroke();
  // Teal cheatline and orange tail band.
  ctx.fillStyle = '#1f8a70';
  ctx.fillRect(-26, -18, 52, 10);
  ctx.fillStyle = '#e86a2c';
  ctx.fillRect(-29, 44, 58, 12);
  // Canopy glint.
  ctx.fillStyle = '#7fc4e8';
  ctx.beginPath();
  ctx.ellipse(0, -72, 11, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-3, -78, 4, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tailplane.
  ctx.fillStyle = '#d7e0ea';
  ctx.beginPath();
  ctx.moveTo(-64, 52);
  ctx.lineTo(-12, 44);
  ctx.lineTo(12, 44);
  ctx.lineTo(64, 52);
  ctx.lineTo(44, 64);
  ctx.lineTo(-44, 64);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a6b80';
  ctx.stroke();
  // Vertical fin rising from the tail.
  ctx.fillStyle = '#e86a2c';
  ctx.beginPath();
  ctx.moveTo(-14, 58);
  ctx.lineTo(0, 12);
  ctx.lineTo(14, 58);
  ctx.closePath();
  ctx.fill();
  // Navigation lights: red port, green starboard, white tail.
  ctx.save();
  ctx.shadowBlur = 14;
  ctx.shadowColor = '#ff3b30';
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(-192, 14, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = '#2fd35f';
  ctx.fillStyle = '#2fd35f';
  ctx.beginPath();
  ctx.arc(192, 14, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 66, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawSpeedLines(ctx) {
  if (PLANE.speed < 150 || GAME_STATE !== 'flying') return;
  var alpha = Math.min(0.5, (PLANE.speed - 150) / 140);
  ctx.strokeStyle = 'rgba(255,255,255,' + alpha + ')';
  ctx.lineWidth = 2;
  var rand = mulberry32(7);
  for (var i = 0; i < 12; i++) {
    var x = rand() * CONFIG.canvasWidth;
    var y = 120 + rand() * 480;
    var len = 30 + rand() * 70;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + len);
    ctx.stroke();
  }
}

function drawFlash(ctx) {
  if (PLANE.flash <= 0) return;
  var a = Math.min(0.5, PLANE.flash);
  ctx.strokeStyle = 'rgba(255, 176, 32, ' + a + ')';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(CONFIG.canvasWidth / 2, 300, 260, 180, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function renderScene(ctx, time) {
  ctx.clearRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  ctx.save();
  ctx.translate(CONFIG.canvasWidth / 2, CONFIG.canvasHeight / 2);
  ctx.rotate(-PLANE.bank * 0.06);
  ctx.translate(-CONFIG.canvasWidth / 2, -CONFIG.canvasHeight / 2);
  drawSky(ctx, time);
  drawClouds(ctx);
  drawRidges(ctx);
  drawGround(ctx);
  drawFields(ctx);
  drawRiver(ctx);
  drawRunway(ctx);
  drawTrees(ctx);
  drawRings(ctx);
  drawPlaneShadow(ctx);
  ctx.restore();
  drawPlane(ctx);
  drawSpeedLines(ctx);
  drawFlash(ctx);
  // Soft vignette for depth.
  var v = ctx.createRadialGradient(640, 360, 320, 640, 360, 780);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
}
