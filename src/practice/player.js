/* Follow-along player for practice drills. */

import { WhistleAudio } from "../audio.js";
import { fingeringFor, holesLabel, tubeSvg } from "../fingering.js";
import { renderHoleLine } from "../holesheet.js";
import { perform, takePass } from "../melody.js";
import { keyInfoFrom, parseLine, renderBars } from "../numbered.js";

function meterInfo(meter) {
  const match = String(meter || "4/4").match(/^(\d+)\/(\d+)$/);
  const num = match ? Number(match[1]) : 4;
  const den = match ? Number(match[2]) : 4;
  const compound = den === 8 && num % 3 === 0 && num >= 6;
  if (compound) return { beats: num / 3, beatLen: 3 / den, barLen: num / den };
  return { beats: num, beatLen: 1 / den, barLen: num / den };
}

function assignBars(bars) {
  bars.forEach(function (bar, index) {
    bar.number = index + 1;
    bar.notes.forEach(function (note) { note.bar = bar.number; });
  });
}

function flatten(bars) {
  const notes = [];
  bars.forEach(function (bar) {
    bar.notes.forEach(function (note) {
      note.i = notes.length;
      notes.push(note);
    });
  });
  return notes;
}

function bindSvg(staffEl, notes) {
  const glyphs = Array.prototype.filter.call(
    staffEl.querySelectorAll(".abcjs-note, .abcjs-rest"),
    function (el) {
      if (el.closest(".abcjs-grace")) return false;
      return !el.parentElement.closest(".abcjs-note, .abcjs-rest");
    }
  );
  notes.forEach(function (note, i) {
    note.svg = glyphs[i] || null;
  });
}

function createPlayer(hosts) {
  const state = {
    drill: null,
    notes: [],
    bars: [],
    keyInfo: null,
    bell: 62,
    bpm: 72,
    demo: true,
    loop: true,
    views: { staff: true, jianpu: true, holes: true },
    lang: "en",
    playing: false,
    token: 0,
    timer: 0,
    clickTimer: 0
  };

  function stop() {
    state.token += 1;
    state.playing = false;
    if (state.timer) window.clearTimeout(state.timer);
    if (state.clickTimer) window.clearTimeout(state.clickTimer);
    state.timer = 0;
    state.clickTimer = 0;
    WhistleAudio.stopAll();
    clearHighlight();
    if (hosts.onNow) hosts.onNow(null);
  }

  function clearHighlight() {
    document.querySelectorAll(".is-on").forEach(function (el) {
      el.classList.remove("is-on");
    });
  }

  function highlight(note) {
    clearHighlight();
    if (!note) return;
    document.querySelectorAll('[data-i="' + note.i + '"]').forEach(function (el) {
      el.classList.add("is-on");
    });
    if (note.svg) note.svg.classList.add("is-on");
    if (hosts.onNow) hosts.onNow(note, state);
  }

  function renderScore() {
    const drill = state.drill;
    if (!drill || !window.ABCJS) return;
    const info = meterInfo(drill.meter);
    if (hosts.staff && state.views.staff) {
      hosts.staff.hidden = false;
      const width = Math.max(280, (hosts.staff.clientWidth || hosts.staff.parentElement.clientWidth || 720) - 8);
      window.ABCJS.renderAbc(hosts.staff, drill.source, {
        add_classes: true,
        foregroundColor: "#241c16",
        staffwidth: width,
        paddingleft: 0,
        paddingright: 12,
        scale: 1,
        wrap: {
          minSpacing: 1.35,
          maxSpacing: 2.4,
          preferredMeasuresPerLine: 4
        }
      });
    } else if (hosts.staff) {
      hosts.staff.hidden = true;
      hosts.staff.replaceChildren();
    }

    const parsed = window.ABCJS.parseOnly(drill.source)[0];
    state.keyInfo = keyInfoFrom(parsed);
    state.bars = parseLine(parsed, state.keyInfo);
    assignBars(state.bars);
    state.notes = flatten(state.bars);

    if (hosts.jianpu) {
      hosts.jianpu.replaceChildren();
      hosts.jianpu.hidden = !state.views.jianpu;
      if (state.views.jianpu) {
        hosts.jianpu.appendChild(renderBars(state.bars, info.beatLen, { pickupLabel: "" }));
      }
    }
    if (hosts.holes) {
      hosts.holes.replaceChildren();
      hosts.holes.hidden = !state.views.holes;
      if (state.views.holes) {
        hosts.holes.appendChild(renderHoleLine(
          state.bars,
          info.beatLen,
          state.bell,
          state.keyInfo,
          state.lang,
          { pickup: "" }
        ));
      }
    }
    if (hosts.staff && state.views.staff) bindSvg(hosts.staff, state.notes);
  }

  function load(drill, opts) {
    stop();
    state.drill = drill;
    state.bell = opts.bell;
    state.bpm = opts.bpm || drill.bpm;
    state.demo = opts.demo !== false;
    state.loop = opts.loop !== false;
    state.views = opts.views || state.views;
    state.lang = opts.lang || "en";
    renderScore();
  }

  function beatSeconds() {
    const info = meterInfo(state.drill && state.drill.meter);
    return (info.beatLen / 0.25) * (60 / state.bpm);
  }

  function startClicks() {
    const info = meterInfo(state.drill.meter);
    let next = WhistleAudio.now() + 0.05;
    let beat = 0;
    const pump = function () {
      if (!state.playing) return;
      const horizon = WhistleAudio.now() + 0.28;
      while (next < horizon) {
        WhistleAudio.tick(beat % info.beats === 0, next);
        next += beatSeconds();
        beat += 1;
      }
      state.clickTimer = window.setTimeout(pump, 40);
    };
    pump();
  }

  function run(token, origin) {
    let cursor = 0;
    let builtUntil = origin;
    let more = true;
    const queue = [];
    let shown = -1;

    function enqueue() {
      let guard = 0;
      while (more && builtUntil < WhistleAudio.now() + 0.35 && guard < 6) {
        guard += 1;
        const pass = takePass(state.notes, cursor, {
          bpm: state.bpm,
          beatLen: meterInfo(state.drill.meter).beatLen,
          loop: state.loop ? { start: 1, end: state.bars.length } : null
        });
        if (!pass.events.length) {
          if (pass.next == null) {
            more = false;
            return;
          }
          cursor = pass.next;
          continue;
        }
        pass.events.forEach(function (ev) {
          queue.push({
            when: builtUntil + ev.at,
            index: ev.index,
            grid: ev.grid,
            sound: ev.sound,
            hold: ev.hold,
            sent: false
          });
        });
        const last = pass.events[pass.events.length - 1];
        builtUntil = builtUntil + last.at + last.grid;
        if (pass.next == null) {
          more = false;
          cursor = state.notes.length;
        } else {
          cursor = pass.next;
        }
      }
    }

    function pump() {
      if (token !== state.token) return;
      const now = WhistleAudio.now();
      enqueue();
      queue.forEach(function (ev) {
        if (ev.sent || !ev.sound) return;
        if (ev.when > now + 0.3) return;
        const note = state.notes[ev.index];
        if (note && state.demo) {
          WhistleAudio.voice(perform(note, Math.max(0.05, ev.hold * 0.9), state.keyInfo), ev.when);
        }
        ev.sent = true;
      });
      let current = null;
      queue.forEach(function (ev) {
        if (ev.when <= now + 0.02) current = ev;
      });
      if (current && current.index !== shown) {
        shown = current.index;
        highlight(state.notes[current.index]);
      }
      while (queue.length && queue[0].when + queue[0].grid < now - 1) queue.shift();
      const ended = !more && queue.every(function (ev) {
        return ev.when + ev.grid <= now + 0.03;
      });
      if (ended) {
        state.playing = false;
        if (hosts.onEnd) hosts.onEnd();
        return;
      }
      state.timer = window.setTimeout(pump, 50);
    }

    pump();
  }

  function play() {
    if (!state.drill || !state.notes.length) return;
    stop();
    state.playing = true;
    const token = state.token;
    const info = meterInfo(state.drill.meter);
    const start = WhistleAudio.now() + 0.05;
    for (let i = 0; i < info.beats; i++) {
      WhistleAudio.tick(i === 0, start + i * beatSeconds());
    }
    const when = start + info.beats * beatSeconds();
    if (hosts.onCount) hosts.onCount(info.beats);
    state.timer = window.setTimeout(function () {
      if (token !== state.token) return;
      startClicks();
      run(token, Math.max(when, WhistleAudio.now() + 0.02));
    }, info.beats * beatSeconds() * 1000);
  }

  function setBpm(bpm) {
    state.bpm = bpm;
  }

  function setDemo(demo) {
    state.demo = demo;
  }

  function setViews(views) {
    state.views = views;
    renderScore();
  }

  function redraw() {
    if (state.drill) renderScore();
  }

  return {
    load: load,
    play: play,
    stop: stop,
    setBpm: setBpm,
    setDemo: setDemo,
    setViews: setViews,
    redraw: redraw,
    fingeringFor: fingeringFor,
    tubeSvg: tubeSvg,
    holesLabel: holesLabel,
    state: state
  };
}

export { createPlayer, meterInfo };
