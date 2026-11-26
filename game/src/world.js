// Aurora Valley Ring Run — the valley itself.
// One file, one job: terrain height, the ring course, the runway, trees, clouds, fields.

var hillsNoise = makeNoise2D(CONFIG.seed + 11);
var bumpsNoise = makeNoise2D(CONFIG.seed + 47);
var ridgeNoise = makeNoise1D(CONFIG.seed + 23);

var WORLD = {
  rings: [],
  trees: [],
  clouds: [],
  fields: [],
  riverBend: []
};

// Ground height in feet at a course distance and lateral offset.
// The valley floor is gentle near the strip and grows into real hills further
// out; both runway strips are flattened to sea level.
function terrainHeight(dist, lateral) {
  var amp = 0.15 + 0.85 * smoothStep((dist - 2) / 12);
  var h = (50
    + 160 * hillsNoise(dist * 0.45, lateral * 0.55)
    + 70 * bumpsNoise(dist * 1.6 + 40, lateral * 1.3 + 9)) * amp;
  var flat = 0;
  if (dist < 3.5 && Math.abs(lateral) < 1.2) flat = 1;
  else if (dist < 5.0 && Math.abs(lateral) < 1.2) flat = smoothStep((5.0 - dist) / 1.5);
  if (dist > CONFIG.runwayStart - 0.8 && dist < CONFIG.runwayEnd + 0.8 && Math.abs(lateral) < 0.9) {
    flat = Math.max(flat, 1);
  }
  h = h * (1 - flat);
  return Math.max(0, h);
}

// A distant mountain ridge silhouette, 0..1 height at a horizontal position.
function ridgeHeight(x01, ridgeIndex) {
  var n = ridgeNoise(x01 * 6 + ridgeIndex * 37.3);
  return 0.25 + 0.75 * n;
}

function buildWorld() {
  var rand = mulberry32(CONFIG.seed + 101);
  WORLD.rings = [];
  for (var i = 0; i < CONFIG.ringCount; i++) {
    var dist = CONFIG.firstRingDist + i * CONFIG.ringSpacing;
    var lateral = 1.1 * Math.sin(i * 0.9 + 0.5);
    var alt = 650 + 180 * Math.sin(i * 0.65 - 0.9);
    var ground = terrainHeight(dist, lateral);
    if (alt < ground + 360) alt = ground + 360;
    if (alt > 2100) alt = 2100;
    WORLD.rings.push({
      index: i,
      dist: dist,
      lateral: lateral,
      alt: alt,
      radius: CONFIG.ringRadiusFt,
      state: 'ahead'
    });
  }

  WORLD.trees = [];
  for (var t = 0; t < 130; t++) {
    var td = rand() * 26;
    var tl = (rand() * 2 - 1) * CONFIG.valleyHalfWidth;
    if (Math.abs(tl) < 0.7 && td > CONFIG.runwayStart - 1 && td < CONFIG.runwayEnd + 1) continue;
    if (Math.abs(tl) < 0.7 && td < 1.8) continue;
    WORLD.trees.push({
      dist: td,
      lateral: tl,
      height: 45 + rand() * 55,
      shade: rand()
    });
  }

  WORLD.clouds = [];
  for (var c = 0; c < 12; c++) {
    WORLD.clouds.push({
      dist: rand() * 30,
      lateral: (rand() * 2 - 1) * 7,
      alt: 1900 + rand() * 700,
      size: 120 + rand() * 220
    });
  }

  WORLD.fields = [];
  var fieldColors = ['#5d8a3c', '#6f9a44', '#7a8a3f', '#4f7d38', '#8a7a45', '#66894a'];
  for (var f = 0; f < 48; f++) {
    WORLD.fields.push({
      dist: rand() * 24,
      lateral: (rand() * 2 - 1) * CONFIG.valleyHalfWidth,
      width: 0.5 + rand() * 1.1,
      depth: 0.4 + rand() * 0.9,
      color: fieldColors[Math.floor(rand() * fieldColors.length)]
    });
  }

  WORLD.riverBend = [];
  for (var r = 0; r <= 24; r++) {
    WORLD.riverBend.push({
      dist: r,
      lateral: 2.1 * Math.sin(r * 0.35 + 1.2)
    });
  }
}

function nextRing() {
  for (var i = 0; i < WORLD.rings.length; i++) {
    if (WORLD.rings[i].state === 'ahead') return WORLD.rings[i];
  }
  return null;
}

function ringsHit() {
  var n = 0;
  for (var i = 0; i < WORLD.rings.length; i++) {
    if (WORLD.rings[i].state === 'hit') n++;
  }
  return n;
}
