/* Melody timeline and ornament performance.
   Durations land on the beat grid. Ornaments are pitch and gain curves
   inside that time — they do not add beats. */

import { emptyOrnaments, neighborMidi } from "./ornaments.js";

function secondsOf(duration, bpm, beatLen) {
  const beat = beatLen > 0 ? beatLen : 0.25;
  const per = Math.max(40, Number(bpm) || 90);
  const quarterBpm = per * (beat / 0.25);
  const whole = Number(duration) || 0;
  return (whole / 0.25) * (60 / quarterBpm);
}

function stepMidi(midi, keyInfo, dir, steps) {
  const count = steps || 1;
  if (!keyInfo || !keyInfo.map) return midi + (dir > 0 ? 2 : -2) * count;
  let cursor = midi;
  for (let i = 0; i < count; i++) cursor = neighborMidi(cursor, keyInfo, dir > 0 ? 1 : -1);
  return cursor;
}

function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}

function gainCurve(dur, gap) {
  const points = [{ at: 0, value: 0.0001 }];
  const speak = Math.min(dur, Math.max(0, gap));
  if (speak > 0.0005 && speak < dur) points.push({ at: speak, value: 0.0001 });
  const attack = gap > 0.0005 ? 0.02 : 0.045;
  const attackAt = Math.min(dur * 0.45, speak + attack);
  if (attackAt > points[points.length - 1].at + 0.001) points.push({ at: attackAt, value: 1 });
  else points[points.length - 1].value = 1;
  const release = Math.min(0.08, Math.max(0.02, dur * 0.28));
  const releaseAt = dur - release;
  if (releaseAt > points[points.length - 1].at + 0.008) {
    points.push({ at: releaseAt, value: 0.86 });
  }
  if (dur > points[points.length - 1].at + 0.004) points.push({ at: dur, value: 0.0001 });
  return points;
}

function compilePitch(events, dur, main) {
  const sorted = events.slice().sort(function (a, b) {
    if (a.at !== b.at) return a.at - b.at;
    const aMain = a.midi === main ? 0 : 1;
    const bMain = b.midi === main ? 0 : 1;
    if (aMain !== bMain) return aMain - bMain;
    return (a.glide ? 1 : 0) - (b.glide ? 1 : 0);
  });
  const pitch = [];
  sorted.forEach(function (event) {
    const at = clamp(event.at, 0, dur);
    const last = pitch[pitch.length - 1];
    if (last && Math.abs(last.at - at) < 0.0008) {
      last.midi = event.midi;
      last.glide = !!event.glide;
      return;
    }
    pitch.push({ at: at, midi: event.midi, glide: !!event.glide });
  });
  if (!pitch.length) pitch.push({ at: 0, midi: main, glide: false });
  return pitch;
}

/**
 * One whistle voice for a note. `seconds` is the sounding length, already
 * on the beat grid. Pitch points are written MIDI; the synth sounds them
 * an octave higher.
 */
function perform(note, seconds, keyInfo) {
  const marks = (note && note.ornaments) || emptyOrnaments();
  const main = note ? note.midi : null;
  const dur = Math.max(0.05, Number(seconds) || 0.05);
  if (main == null) {
    return { midi: null, seconds: dur, mainAt: 0, tongue: 0, pitch: [], gain: [] };
  }

  const gap = marks.tongue ? 0.01 : 0;
  const up = marks.upperCut && marks.upperCut.midi != null
    ? marks.upperCut.midi
    : stepMidi(main, keyInfo, 1, 1);
  const down1 = stepMidi(main, keyInfo, -1, 1);
  const down2 = stepMidi(main, keyInfo, -1, 2);
  const flicks = [];

  if (marks.slide) {
    const from = marks.slide.midi != null ? marks.slide.midi : down1;
    flicks.push({ at: 0, midi: from, dur: Math.min(0.05, dur * 0.45), glide: true });
  } else if (marks.upperCut || marks.roll || marks.crann) {
    const cutMidi = marks.upperCut && marks.upperCut.midi != null ? marks.upperCut.midi : up;
    flicks.push({ at: gap, midi: cutMidi, dur: 0.03, glide: false });
  } else if (marks.lowerCut) {
    flicks.push({ at: gap, midi: down1, dur: 0.03, glide: false });
  }

  if (marks.lowerCut && (marks.upperCut || marks.roll || marks.crann || marks.slide)) {
    flicks.push({ at: Math.min(dur * 0.7, gap + 0.05), midi: down1, dur: 0.03, glide: false });
  }

  if (marks.tap && !marks.roll) {
    const tapMidi = marks.tap.midi != null ? marks.tap.midi : down1;
    flicks.push({ at: Math.min(dur * 0.5, gap + 0.02), midi: tapMidi, dur: 0.03, glide: false });
  }

  if (marks.roll) {
    const tapMidi = marks.tap && marks.tap.midi != null ? marks.tap.midi : down1;
    flicks.push({
      at: Math.min(dur * 0.85, gap + dur * 0.4),
      midi: tapMidi,
      dur: 0.035,
      glide: false
    });
  }

  if (marks.crann) {
    flicks.push({ at: Math.min(dur * 0.7, gap + dur * 0.34), midi: down1, dur: 0.03, glide: false });
    flicks.push({ at: Math.min(dur * 0.9, gap + dur * 0.55), midi: down2, dur: 0.03, glide: false });
  }

  const events = [{ at: 0, midi: main, glide: false }];
  flicks.forEach(function (flick) {
    const at = clamp(flick.at, 0, dur);
    const span = Math.min(flick.dur, Math.max(0.012, dur - at));
    const back = clamp(at + span, 0, dur);
    events.push({ at: at, midi: flick.midi, glide: false });
    if (back > at + 0.004) events.push({ at: back, midi: main, glide: !!flick.glide });
  });

  if (marks.fall) {
    const fallDur = Math.min(0.08, Math.max(0.03, dur * 0.2));
    const fallAt = clamp(gap + dur * 0.75, 0, Math.max(0, dur - 0.02));
    events.push({ at: fallAt, midi: main, glide: false });
    events.push({ at: clamp(fallAt + fallDur, 0, dur), midi: down2, glide: true });
  }

  return {
    midi: main,
    seconds: dur,
    mainAt: marks.slide ? Math.min(dur, gap + 0.045) : gap,
    tongue: gap,
    pitch: compilePitch(events, dur, main),
    gain: gainCurve(dur, gap)
  };
}

function loopStart(notes, loop) {
  if (!loop) return null;
  const found = notes.findIndex(function (note) {
    return note.bar >= loop.start && note.bar <= loop.end;
  });
  return found < 0 ? null : found;
}

function tieEnd(notes, index) {
  const note = notes[index];
  let end = index;
  let duration = note.duration || 0;
  if (note.tieTo) {
    let j = index + 1;
    while (j < notes.length && notes[j].tieFrom && notes[j].midi === note.midi) {
      duration += notes[j].duration || 0;
      end = j;
      j += 1;
    }
  }
  return { end: end, duration: duration };
}

/**
 * One pass from startIndex until the tune ends or the playhead leaves the loop.
 * `next` is the index to continue from (loop start), or null to stop.
 * Tied notes share one sounding hold; later tied notes are highlight markers only.
 */
function takePass(notes, startIndex, options) {
  const opts = options || {};
  const loop = opts.loop || null;
  const list = notes || [];
  const events = [];
  if (!list.length) return { events: events, next: null };

  let index = startIndex < 0 ? 0 : startIndex;
  if (index >= list.length) {
    return { events: events, next: loopStart(list, loop) };
  }
  if (loop && list[index] && list[index].bar > loop.end) {
    const jump = loopStart(list, loop);
    if (jump == null) return { events: events, next: null };
    index = jump;
  }

  const origin = index;
  let at = 0;
  while (index < list.length) {
    const note = list[index];
    if (loop && note.bar > loop.end) {
      return { events: events, next: loopStart(list, loop) };
    }
    const grid = secondsOf(note.duration, opts.bpm, opts.beatLen);
    const openingTie = index === origin && note.tieFrom;
    const tied = note.tieFrom && !openingTie ? null : tieEnd(list, index);
    const sounds = !note.rest && note.midi != null && (!note.tieFrom || openingTie);
    events.push({
      at: at,
      index: index,
      bar: note.bar,
      rest: !!note.rest,
      sound: sounds,
      midi: note.midi,
      grid: grid,
      hold: sounds && tied ? secondsOf(tied.duration, opts.bpm, opts.beatLen) : 0
    });
    if (tied && tied.end > index) {
      let cursor = at + grid;
      for (let j = index + 1; j <= tied.end; j++) {
        const part = secondsOf(list[j].duration, opts.bpm, opts.beatLen);
        events.push({
          at: cursor,
          index: j,
          bar: list[j].bar,
          rest: false,
          sound: false,
          midi: list[j].midi,
          grid: part,
          hold: 0
        });
        cursor += part;
      }
      at = cursor;
      index = tied.end + 1;
    } else {
      at += grid;
      index += 1;
    }
  }
  return { events: events, next: loopStart(list, loop) };
}

export { secondsOf, perform, takePass };
