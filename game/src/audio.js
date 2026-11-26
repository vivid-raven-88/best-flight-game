// Aurora Valley Ring Run — synthesized sound.
// One file, one job: engine hum, wind, ring chimes, crash and fanfare, all WebAudio.
// No audio files are loaded; everything is oscillators and filtered noise.

var AudioSys = {
  ctx: null,
  master: null,
  engineOsc1: null,
  engineOsc2: null,
  engineGain: null,
  windSource: null,
  windGain: null,
  muted: false,
  started: false
};

function audioInit() {
  try {
    if (AudioSys.ctx) return;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    AudioSys.ctx = new Ctx();
    AudioSys.master = AudioSys.ctx.createGain();
    AudioSys.master.gain.value = 0.5;
    AudioSys.master.connect(AudioSys.ctx.destination);
  } catch (err) {
    AudioSys.ctx = null;
  }
}

function audioResume() {
  try {
    audioInit();
    if (AudioSys.ctx && AudioSys.ctx.state === 'suspended') AudioSys.ctx.resume();
  } catch (err) {
    // Sound is garnish: the game plays on without it.
  }
}

function audioStartEngine() {
  try {
    if (!AudioSys.ctx || AudioSys.started) return;
    AudioSys.started = true;
    AudioSys.engineOsc1 = AudioSys.ctx.createOscillator();
    AudioSys.engineOsc1.type = 'sawtooth';
    AudioSys.engineOsc1.frequency.value = 55;
    AudioSys.engineOsc2 = AudioSys.ctx.createOscillator();
    AudioSys.engineOsc2.type = 'sawtooth';
    AudioSys.engineOsc2.frequency.value = 82.5;
    AudioSys.engineGain = AudioSys.ctx.createGain();
    AudioSys.engineGain.gain.value = 0.0;
    var filter = AudioSys.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    AudioSys.engineOsc1.connect(filter);
    AudioSys.engineOsc2.connect(filter);
    filter.connect(AudioSys.engineGain);
    AudioSys.engineGain.connect(AudioSys.master);
    AudioSys.engineOsc1.start();
    AudioSys.engineOsc2.start();

    var len = AudioSys.ctx.sampleRate * 2;
    var buffer = AudioSys.ctx.createBuffer(1, len, AudioSys.ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    AudioSys.windSource = AudioSys.ctx.createBufferSource();
    AudioSys.windSource.buffer = buffer;
    AudioSys.windSource.loop = true;
    var windFilter = AudioSys.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 500;
    windFilter.Q.value = 0.6;
    AudioSys.windGain = AudioSys.ctx.createGain();
    AudioSys.windGain.gain.value = 0.0;
    AudioSys.windSource.connect(windFilter);
    windFilter.connect(AudioSys.windGain);
    AudioSys.windGain.connect(AudioSys.master);
    AudioSys.windSource.start();
  } catch (err) {
    // Sound is garnish: the game plays on without it.
  }
}

function audioEngine(speed, throttle) {
  try {
    if (!AudioSys.ctx || !AudioSys.started || AudioSys.muted) return;
    var t = AudioSys.ctx.currentTime;
    var rpm = 40 + throttle * 55 + speed * 0.12;
    AudioSys.engineOsc1.frequency.setTargetAtTime(rpm, t, 0.1);
    AudioSys.engineOsc2.frequency.setTargetAtTime(rpm * 1.5, t, 0.1);
    AudioSys.engineGain.gain.setTargetAtTime(0.05 + throttle * 0.05, t, 0.1);
    AudioSys.windGain.gain.setTargetAtTime(Math.min(0.12, speed * 0.00045), t, 0.2);
  } catch (err) {
    // ignore
  }
}

function audioTone(freq, when, dur, type, vol) {
  try {
    if (!AudioSys.ctx || AudioSys.muted) return;
    var osc = AudioSys.ctx.createOscillator();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    var gain = AudioSys.ctx.createGain();
    var t0 = AudioSys.ctx.currentTime + (when || 0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.25, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(AudioSys.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch (err) {
    // ignore
  }
}

function audioChime() {
  audioTone(880, 0, 0.35, 'sine', 0.3);
  audioTone(1318, 0.08, 0.4, 'sine', 0.22);
}

function audioCrash() {
  try {
    if (!AudioSys.ctx || AudioSys.muted) return;
    var len = AudioSys.ctx.sampleRate * 0.5;
    var buffer = AudioSys.ctx.createBuffer(1, len, AudioSys.ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = AudioSys.ctx.createBufferSource();
    src.buffer = buffer;
    var filter = AudioSys.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 400;
    var gain = AudioSys.ctx.createGain();
    gain.gain.value = 0.5;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(AudioSys.master);
    src.start();
  } catch (err) {
    // ignore
  }
  audioTone(70, 0, 0.6, 'sine', 0.4);
}

function audioWin() {
  var notes = [523, 659, 784, 1046];
  for (var i = 0; i < notes.length; i++) {
    audioTone(notes[i], i * 0.14, 0.5, 'triangle', 0.28);
  }
}

function audioSetMuted(muted) {
  AudioSys.muted = muted;
  try {
    if (AudioSys.master) AudioSys.master.gain.value = muted ? 0 : 0.5;
  } catch (err) {
    // ignore
  }
}
