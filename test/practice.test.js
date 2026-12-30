import { describe, it } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
import { dailyMinutes, dailySession, specialtyList, specialtySession } from "../src/practice/curriculum.js";
import { createProgress } from "../src/practice/progress.js";
import { playable, tonicMidi } from "../src/practice/pitch.js";
import { keyInfoFrom, parseLine } from "../src/numbered.js";
import { fingeringFor } from "../src/fingering.js";

function loadAbc() {
  const code = fs.readFileSync(new URL("../public/vendor/abcjs-basic-min.js", import.meta.url), "utf8");
  const context = { console, document: {}, navigator: { userAgent: "node" } };
  context.window = context;
  context.self = context;
  vm.createContext(context);
  vm.runInContext(code, context);
  return context.ABCJS;
}

function notesOf(abcjs, drill) {
  const tune = abcjs.parseOnly(drill.source)[0];
  const bars = parseLine(tune, keyInfoFrom(tune));
  return bars.reduce(function (all, bar) { return all.concat(bar.notes); }, []);
}

function memoryStorage() {
  const data = {};
  return {
    getItem: function (key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null; },
    setItem: function (key, value) { data[key] = String(value); }
  };
}

describe("daily curriculum", () => {
  it("covers every specialty and lasts about 30 minutes", () => {
    const session = dailySession({ bell: 62, degreeMode: 1, date: new Date(2026, 11, 30) });
    const ids = session.drills.map(function (drill) { return drill.specialty; });
    specialtyList().forEach(function (item) {
      assert.ok(ids.indexOf(item.id) >= 0, item.id);
    });
    assert.equal(dailyMinutes(), 30);
    assert.equal(session.minutes, 30);
  });

  it("changes the transfer study from one day to the next", () => {
    const a = dailySession({ date: new Date(2026, 11, 30) }).drills.at(-1);
    const b = dailySession({ date: new Date(2026, 11, 30) }).drills.at(-1);
    const c = dailySession({ date: new Date(2026, 11, 31) }).drills.at(-1);
    assert.equal(a.abc, b.abc);
    assert.notEqual(a.abc, c.abc);
  });
});

describe("generated scores", () => {
  const abcjs = loadAbc();
  const bells = [62, 67];
  const modes = [1, 5, 2];

  bells.forEach(function (bell) {
    modes.forEach(function (mode) {
      it("parses every daily drill for bell " + bell + " mode " + mode, () => {
        const session = dailySession({ bell: bell, degreeMode: mode, date: new Date(2026, 11, 30) });
        session.drills.forEach(function (drill) {
          const notes = notesOf(abcjs, drill);
          assert.ok(notes.length > 0, drill.id);
          notes.forEach(function (note) {
            if (note.rest || note.midi == null) return;
            assert.ok(playable(note.midi, bell), drill.id + " midi " + note.midi);
            const info = fingeringFor(note.midi, bell, { sameHoles: true });
            assert.equal(info.playable, true, drill.id);
          });
        });
      });
    });
  });

  it("keeps mode 2 on the low 2 and the upper register", () => {
    const session = dailySession({ bell: 62, degreeMode: 2, date: new Date(2026, 11, 30) });
    const octave = session.drills.find(function (drill) { return drill.id === "octave"; });
    const notes = notesOf(abcjs, octave).filter(function (note) { return note.midi != null; });
    const midis = notes.map(function (note) { return note.midi; });
    assert.ok(midis.indexOf(62) >= 0);
    assert.ok(midis.indexOf(74) >= 0);
    assert.equal(tonicMidi(62, 2), 72);
  });

  it("writes bar lines so numbered notation and holes wrap by bar", () => {
    const session = specialtySession("scale", { bell: 62, degreeMode: 5, date: new Date(2026, 11, 30) });
    session.drills.forEach(function (drill) {
      assert.match(drill.abc, /\|/);
      const tune = abcjs.parseOnly(drill.source)[0];
      const bars = parseLine(tune, keyInfoFrom(tune));
      assert.ok(bars.length > 1, drill.id);
      bars.forEach(function (bar) {
        assert.ok(bar.notes.length <= 16, drill.id + " bar " + bar.notes.length);
      });
    });
  });

  it("gives each specialty its own drill group", () => {
    specialtyList().forEach(function (item) {
      const session = specialtySession(item.id, { bell: 62, degreeMode: 1, date: new Date(2026, 11, 30) });
      assert.ok(session.drills.length >= 1, item.id);
      session.drills.forEach(function (drill) {
        assert.ok(notesOf(abcjs, drill).length > 0, drill.id);
      });
    });
  });
});

describe("progress", () => {
  it("remembers settings, daily step, and streak", () => {
    const progress = createProgress(memoryStorage());
    progress.saveSettings({ bell: 67, instrument: "flute", degreeMode: 5 });
    assert.equal(progress.settings().bell, 67);
    progress.setDailyStep(20261230, 3, false);
    assert.equal(progress.dailyFor(20261230).step, 3);
    progress.setDailyStep(20261230, 10, true);
    assert.equal(progress.load().streak.count, 1);
    progress.setDailyStep(20261231, 10, true);
    assert.equal(progress.load().streak.count, 2);
    progress.markSpecialty("ornaments", 20261231);
    assert.equal(progress.load().specialty.ornaments.done, true);
    assert.equal(progress.dailyFor(20261231).done, true);
  });
});
