/* Offline whistle-like tone. Written pitch is sounded an octave higher,
   which is where a tin whistle actually speaks. */
const nodes = [];
let audioCtx = null;

function context() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

  function track(node) {
    nodes.push(node);
    node.onended = function () {
      const i = nodes.indexOf(node);
      if (i >= 0) nodes.splice(i, 1);
    };
  }

  function whistle(midi, seconds) {
    const ctx = context();
    const when = ctx.currentTime + 0.02;
    const freq = 440 * Math.pow(2, (midi + 12 - 69) / 12);
    const dur = Math.max(0.07, seconds);
    const master = ctx.createGain();
    master.connect(ctx.destination);
    master.gain.setValueAtTime(0.0001, when);
    master.gain.exponentialRampToValueAtTime(0.2, when + 0.018);
    master.gain.exponentialRampToValueAtTime(0.14, when + Math.min(0.12, dur * 0.45));
    master.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    [[1, "sine", 0.7], [2, "sine", 0.18], [3, "triangle", 0.05]].forEach(function (part) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = part[1];
      osc.frequency.setValueAtTime(freq * part[0], when);
      gain.gain.value = part[2];
      osc.connect(gain);
      gain.connect(master);
      osc.start(when);
      osc.stop(when + dur + 0.03);
      track(osc);
    });
  }

  function tick(accent) {
    const ctx = context();
    const when = ctx.currentTime + 0.01;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(accent ? 1680 : 1180, when);
    const peak = accent ? 0.07 : 0.04;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(peak, when + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + (accent ? 0.06 : 0.04));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(when);
    osc.stop(when + 0.07);
    track(osc);
  }

  function stopAll() {
    nodes.splice(0).forEach(function (node) {
      try { node.stop(); } catch (e) { /* already stopped */ }
    });
  }

export const WhistleAudio = {
  whistle: whistle,
  tick: tick,
  stopAll: stopAll
};
