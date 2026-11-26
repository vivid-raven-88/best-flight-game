// Aurora Valley Ring Run — deterministic randomness.
// One file, one job: seeded generators so the valley is the same every flight.

function mulberry32(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smoothStep(t) {
  return t * t * (3 - 2 * t);
}

// 1D value noise: smooth hills from a fixed table of random heights.
function makeNoise1D(seed) {
  var rand = mulberry32(seed);
  var table = [];
  for (var i = 0; i < 256; i++) table.push(rand());
  function at(i) {
    return table[((i % 256) + 256) % 256];
  }
  return function (x) {
    var i = Math.floor(x);
    var f = x - i;
    var s = smoothStep(f);
    return at(i) * (1 - s) + at(i + 1) * s;
  };
}

// 2D value noise: rolling terrain from a fixed grid of random heights.
function makeNoise2D(seed) {
  var rand = mulberry32(seed);
  var table = [];
  for (var y = 0; y < 256; y++) {
    var row = [];
    for (var x = 0; x < 256; x++) row.push(rand());
    table.push(row);
  }
  function at(ix, iy) {
    var x = ((ix % 256) + 256) % 256;
    var y = ((iy % 256) + 256) % 256;
    return table[y][x];
  }
  return function (x, y) {
    var ix = Math.floor(x);
    var iy = Math.floor(y);
    var fx = x - ix;
    var fy = y - iy;
    var sx = smoothStep(fx);
    var sy = smoothStep(fy);
    var a = at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx;
    var b = at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx;
    return a * (1 - sy) + b * sy;
  };
}
