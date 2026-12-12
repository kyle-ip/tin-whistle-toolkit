/* Tin whistle voice and metronome click, scheduled on the audio clock.
   Written pitch is sounded an octave higher, where a high whistle speaks. */

const nodes = [];
let audioCtx = null;
let noise = null;

const TONE = 0.18;

function context() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

function track(node, kind) {
  const row = { node: node, kind: kind };
  nodes.push(row);
  node.onended = function () {
    const i = nodes.indexOf(row);
    if (i >= 0) nodes.splice(i, 1);
  };
}

function stopKind(kind) {
  const keep = [];
  nodes.forEach(function (row) {
    if (kind && row.kind !== kind) {
      keep.push(row);
      return;
    }
    try { row.node.stop(); } catch (e) { /* already stopped */ }
  });
  nodes.length = 0;
  keep.forEach(function (row) { nodes.push(row); });
}

function midiHz(written) {
  return 440 * Math.pow(2, (written + 12 - 69) / 12);
}

function highRegister(written) {
  return written + 12 >= 86;
}

function noiseBuffer(ctx) {
  if (noise && noise.sampleRate === ctx.sampleRate) return noise;
  const length = Math.max(1, Math.floor(ctx.sampleRate));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  noise = buffer;
  return buffer;
}

function atTime(when) {
  const ctx = context();
  const soon = ctx.currentTime + 0.005;
  if (when == null) return ctx.currentTime + 0.02;
  return when < soon ? soon : when;
}

function applyGain(param, points, start, peak) {
  let lastT = start - 1;
  points.forEach(function (point, i) {
    let t = start + point.at;
    if (t <= lastT) t = lastT + 0.002;
    const value = Math.max(0.0001, point.value * peak);
    if (i === 0) param.setValueAtTime(value, t);
    else param.exponentialRampToValueAtTime(value, t);
    lastT = t;
  });
}

function applyPitch(param, harmonic, points, start) {
  let lastT = start - 1;
  points.forEach(function (point, i) {
    const hz = Math.max(30, midiHz(point.midi) * harmonic);
    let t = start + point.at;
    if (t <= lastT) t = lastT + 0.003;
    if (i === 0) {
      param.setValueAtTime(hz, t);
      lastT = t;
      return;
    }
    if (point.glide) {
      param.exponentialRampToValueAtTime(hz, t);
      lastT = t;
      return;
    }
    const nextAt = points[i + 1] ? start + points[i + 1].at : t + 0.012;
    const end = Math.max(t + 0.003, Math.min(t + 0.012, nextAt - 0.003));
    param.exponentialRampToValueAtTime(hz, end);
    lastT = end;
  });
}

function scheduleDips(param, points, start) {
  const dips = [];
  points.forEach(function (point, i) {
    if (i === 0 || point.glide) return;
    dips.push(start + point.at);
  });
  param.setValueAtTime(1, start);
  let lastT = start;
  dips.forEach(function (time, i) {
    const at = Math.max(time, lastT + 0.004);
    const next = dips[i + 1] == null ? at + 0.024 : dips[i + 1];
    const back = Math.min(at + 0.02, next - 0.003);
    if (back <= at + 0.008) return;
    param.setValueAtTime(1, at);
    param.linearRampToValueAtTime(0.78, at + 0.006);
    param.linearRampToValueAtTime(1, back);
    lastT = back;
  });
}

function armTone(osc, start, dur, tongue, toPitch) {
  if (tongue) {
    osc.detune.setValueAtTime(-40, start);
    osc.detune.linearRampToValueAtTime(0, start + 0.04);
  } else {
    osc.detune.setValueAtTime(0, start);
  }
  if (toPitch) toPitch.connect(osc.detune);
  osc.start(start);
  osc.stop(start + dur + 0.06);
  track(osc, "voice");
}

function voice(spec, when) {
  if (!spec || spec.midi == null || !spec.pitch || !spec.pitch.length) return;
  const ctx = context();
  const start = atTime(when);
  const dur = Math.max(0.05, spec.seconds || 0.1);
  const high = highRegister(spec.midi);
  const tongue = spec.tongue > 0;

  const master = ctx.createGain();
  master.connect(ctx.destination);
  const gains = spec.gain && spec.gain.length ? spec.gain : [
    { at: 0, value: 0.0001 },
    { at: Math.min(0.045, dur * 0.45), value: 1 },
    { at: dur, value: 0.0001 }
  ];
  applyGain(master.gain, gains, start, TONE);

  const wobble = ctx.createGain();
  wobble.gain.setValueAtTime(1, start);
  wobble.connect(master);

  const dip = ctx.createGain();
  scheduleDips(dip.gain, spec.pitch, start);
  dip.connect(wobble);

  let toPitch = null;
  if (dur >= 0.35) {
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 5;
    toPitch = ctx.createGain();
    toPitch.gain.setValueAtTime(0.0001, start);
    toPitch.gain.linearRampToValueAtTime(5, start + 0.14);
    lfo.connect(toPitch);
    const toAmp = ctx.createGain();
    toAmp.gain.setValueAtTime(0.0001, start);
    toAmp.gain.linearRampToValueAtTime(0.025, start + 0.14);
    lfo.connect(toAmp);
    toAmp.connect(wobble.gain);
    lfo.start(start);
    lfo.stop(start + dur + 0.06);
    track(lfo, "voice");
  }

  function tone(harmonic, level) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    gain.gain.value = level;
    applyPitch(osc.frequency, harmonic, spec.pitch, start);
    osc.connect(gain);
    gain.connect(dip);
    armTone(osc, start, dur, tongue, toPitch);
  }

  tone(1, 1);
  tone(2, high ? 0.2 : 0.08);
  if (high) tone(3, 0.05);

  const breath = ctx.createBufferSource();
  breath.buffer = noiseBuffer(ctx);
  breath.loop = true;
  const bore = ctx.createBiquadFilter();
  bore.type = "bandpass";
  bore.Q.value = 8;
  applyPitch(bore.frequency, 1, spec.pitch, start);
  const breathGain = ctx.createGain();
  const steady = high ? 0.7 : 0.35;
  const chiff = high ? 1.2 : 0.85;
  breathGain.gain.setValueAtTime(chiff, start);
  breathGain.gain.exponentialRampToValueAtTime(steady, start + (tongue ? 0.018 : 0.03));
  breath.connect(bore);
  bore.connect(breathGain);
  breathGain.connect(dip);
  breath.start(start);
  breath.stop(start + dur + 0.06);
  track(breath, "voice");
}

function whistle(midi, seconds) {
  const dur = Math.max(0.07, seconds || 0.2);
  voice({
    midi: midi,
    seconds: dur,
    pitch: [{ at: 0, midi: midi, glide: false }],
    gain: [
      { at: 0, value: 0.0001 },
      { at: 0.045, value: 1 },
      { at: Math.max(0.06, dur - 0.08), value: 0.86 },
      { at: dur, value: 0.0001 }
    ]
  });
}

function tick(accent, when) {
  const ctx = context();
  const start = atTime(when == null ? ctx.currentTime + 0.01 : when);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(accent ? 1680 : 1180, start);
  const peak = accent ? 0.07 : 0.04;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + (accent ? 0.06 : 0.04));
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + 0.07);
  track(osc, "tick");
}

function now() {
  return context().currentTime;
}

export const WhistleAudio = {
  now: now,
  whistle: whistle,
  voice: voice,
  tick: tick,
  stopVoices: function () { stopKind("voice"); },
  stopTicks: function () { stopKind("tick"); },
  stopAll: function () { stopKind(null); }
};
