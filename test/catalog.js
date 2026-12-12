/* Deterministic transcription cases with reference notes and gates. */

import { synthesize, scaleNotes } from "./synth.js";

const D_SCALE = [74, 76, 78, 79, 81, 83, 85, 86];

function caseOf(id, build, meta) {
  return { id, ...meta, build };
}

export function buildCatalog() {
  const cases = [];

  cases.push(caseOf("dry-whistle-scale", () => {
    const notes = scaleNotes(D_SCALE, 0.4, 0.05);
    const audio = synthesize(notes, { timbre: "whistle", seed: 1, sampleRate: 22050 });
    return {
      audio,
      refNotes: notes.map((n) => ({ start: n.start, end: n.end, midi: n.midi })),
      meter: "4/4",
      expectMeter: "4/4",
      keyIds: ["D", "Dmix", "Bm", "Edor"],
      whistleIds: ["high-d"],
      expectStrategy: "solo"
    };
  }, { tier: "dry", gate: "dryScale" }));

  cases.push(caseOf("dry-flute-scale", () => {
    const notes = scaleNotes(D_SCALE, 0.4, 0.05);
    const audio = synthesize(notes, { timbre: "flute", seed: 2, sampleRate: 22050 });
    return {
      audio,
      refNotes: notes.map((n) => ({ start: n.start, end: n.end, midi: n.midi })),
      meter: "4/4",
      expectMeter: "4/4",
      keyIds: ["D", "Dmix", "Bm", "Edor"],
      whistleIds: ["high-d"]
    };
  }, { tier: "dry", gate: "dryScale" }));

  cases.push(caseOf("dry-dizi-scale", () => {
    const notes = scaleNotes(D_SCALE, 0.4, 0.05);
    const audio = synthesize(notes, { timbre: "dizi", seed: 3, sampleRate: 22050 });
    return {
      audio,
      refNotes: notes.map((n) => ({ start: n.start, end: n.end, midi: n.midi })),
      meter: "4/4",
      expectMeter: "4/4",
      keyIds: ["D", "Dmix", "Bm", "Edor"],
      whistleIds: ["high-d"]
    };
  }, { tier: "dry", gate: "dryScale" }));

  cases.push(caseOf("reverb-whistle", () => {
    const notes = scaleNotes(D_SCALE, 0.45, 0.08);
    const audio = synthesize(notes, { timbre: "whistle", seed: 4, reverbRt60: 0.6 });
    return {
      audio,
      refNotes: notes.map((n) => ({ start: n.start, end: n.end, midi: n.midi })),
      meter: "4/4",
      expectMeter: "4/4",
      keyIds: ["D", "Dmix", "Bm", "Edor"],
      whistleIds: ["high-d"]
    };
  }, { tier: "reverb", gate: "reverb" }));

  cases.push(caseOf("repeated-tonguing", () => {
    const notes = [];
    let t = 0.2;
    for (let i = 0; i < 8; i++) {
      notes.push({ midi: 76, start: t, end: t + 0.16 });
      t += 0.25;
    }
    const audio = synthesize(notes, { timbre: "whistle", seed: 5 });
    return {
      audio,
      refNotes: notes.map((n) => ({ start: n.start, end: n.end, midi: n.midi })),
      meter: "4/4",
      expectMeter: "4/4",
      keyIds: ["D", "G", "Bm", "Em", "Dmix", "Edor", "Ador"],
      whistleIds: ["high-d"]
    };
  }, { tier: "dry", gate: "dryScale" }));

  cases.push(caseOf("jig-68", () => {
    const midis = [74, 76, 78, 79, 78, 76, 74, 76, 78];
    const notes = [];
    let t = 0.2;
    midis.forEach((midi) => {
      notes.push({ midi, start: t, end: t + 0.16 });
      t += 0.2;
    });
    const audio = synthesize(notes, { timbre: "whistle", seed: 6 });
    return {
      audio,
      refNotes: notes.map((n) => ({ start: n.start, end: n.end, midi: n.midi })),
      meter: "6/8",
      keyIds: ["D", "Dmix", "Bm", "Edor"],
      whistleIds: ["high-d"],
      expectMeter: "6/8"
    };
  }, { tier: "rhythm", gate: "jig" }));

  cases.push(caseOf("ornament-cuts", () => {
    // Mid-note cuts: brief upper neighbor inside a held pitch (realistic whistle cut).
    const notes = [];
    const melody = [];
    let t = 0.25;
    const pitches = [74, 76, 78, 79, 81, 79, 78, 76];
    pitches.forEach((midi, index) => {
      const start = t;
      const end = t + 0.45;
      if (index % 2 === 1) {
        const cutAt = start + 0.18;
        notes.push({ midi, start, end: cutAt });
        notes.push({ midi: midi + 2, start: cutAt, end: cutAt + 0.045 });
        notes.push({ midi, start: cutAt + 0.045, end });
      } else {
        notes.push({ midi, start, end });
      }
      melody.push({ midi, start, end });
      t += 0.55;
    });
    const audio = synthesize(notes, { timbre: "whistle", seed: 12, sampleRate: 22050 });
    return {
      audio,
      refNotes: melody,
      meter: "4/4",
      expectMeter: "4/4",
      keyIds: ["D", "Dmix", "Bm", "Edor", "Em", "G"],
      whistleIds: ["high-d"],
      onsetTol: 0.1,
      expectOrnaments: true
    };
  }, { tier: "ornament", gate: "ornament" }));

  cases.push(caseOf("bass-drone", () => {
    const melody = scaleNotes([74, 76, 78, 79, 81, 79, 78, 76], 0.45, 0.08);
    const drone = [{ midi: 45, start: 0.15, end: 4.0 }];
    const audio = synthesize(melody, {
      timbre: "whistle",
      seed: 7,
      accompany: { notes: drone, level: 0.045 }
    });
    return {
      audio,
      refNotes: melody.map((n) => ({ start: n.start, end: n.end, midi: n.midi })),
      meter: "4/4",
      expectMeter: "4/4",
      keyIds: ["D", "Dmix", "Bm", "Em", "Edor", "Ador", "G"],
      whistleIds: ["high-d"],
      onsetTol: 0.1
    };
  }, { tier: "accompany", gate: "accompany" }));

  cases.push(caseOf("same-register-chords", () => {
    const melody = scaleNotes([74, 76, 78, 79, 81, 79, 78, 76], 0.5, 0.08);
    const chords = [];
    melody.forEach((note) => {
      chords.push({ midi: 62, start: note.start, end: note.end });
      chords.push({ midi: 67, start: note.start, end: note.end });
    });
    const audio = synthesize(melody, {
      timbre: "whistle",
      seed: 11,
      accompany: { notes: chords, level: 0.2 }
    });
    return {
      audio,
      refNotes: melody.map((n) => ({ start: n.start, end: n.end, midi: n.midi })),
      meter: "4/4",
      expectMeter: "4/4",
      keyIds: ["D", "G", "Dmix", "Bm", "Edor", "Em"],
      whistleIds: ["high-d", "low-d", "mid-g"],
      onsetTol: 0.12,
      expectStrategy: "lead"
    };
  }, { tier: "accompany", gate: "chords" }));

  cases.push(caseOf("silent", () => {
    const audio = synthesize([], { seed: 8, minDuration: 2, sampleRate: 22050 });
    return {
      audio,
      refNotes: [],
      expectSilent: true
    };
  }, { tier: "negative", gate: "silent" }));

  cases.push(caseOf("noise-only", () => {
    const audio = synthesize([], { seed: 9, noiseDb: -8, sampleRate: 22050, minDuration: 2 });
    return {
      audio,
      refNotes: [],
      expectSilent: true
    };
  }, { tier: "negative", gate: "silent" }));

  return cases;
}
