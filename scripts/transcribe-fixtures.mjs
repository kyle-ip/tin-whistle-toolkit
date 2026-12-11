import { transcribeSamples, reviseDraft } from "../src/transcribe.js";
import { keyInfoFrom } from "../src/numbered.js";

function midiFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function tone(freq, seconds, rate, partials) {
  const n = Math.max(1, Math.round(seconds * rate));
  const out = new Float32Array(n);
  const fade = Math.min(n, Math.round(rate * 0.008));
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    let sample = 0;
    partials.forEach(function (partial) {
      sample += partial.amp * Math.sin(2 * Math.PI * freq * partial.harm * t);
    });
    let gain = 1;
    if (i < fade) gain = i / fade;
    else if (i > n - fade) gain = (n - i) / fade;
    out[i] = sample * gain;
  }
  return out;
}

function join(parts) {
  const length = parts.reduce(function (sum, part) { return sum + part.length; }, 0);
  const out = new Float32Array(length);
  let offset = 0;
  parts.forEach(function (part) {
    out.set(part, offset);
    offset += part.length;
  });
  return out;
}

function melody(midis, seconds, rate, partials) {
  return join(midis.map(function (midi) {
    return tone(midiFreq(midi), seconds, rate, partials);
  }));
}

function abcOf(tune) {
  return tune.lines.map(function (line) { return line.abc; }).join(" ");
}

function pitchesOf(tune) {
  return (abcOf(tune).match(/[_=^]*[A-Ga-g]/g) || []);
}

let failed = 0;
function check(name, ok, detail) {
  if (ok) {
    console.log("ok  " + name);
    return;
  }
  failed += 1;
  console.log("FAIL " + name + (detail ? " — " + detail : ""));
}

const pure = [{ harm: 1, amp: 0.7 }, { harm: 2, amp: 0.15 }];
const weak = [{ harm: 1, amp: 0.2 }, { harm: 2, amp: 1 }];
const scale = [74, 76, 78, 79, 81, 83, 85, 86];

const clean = await transcribeSamples(melody(scale, 0.5, 16000, pure), 16000);
check("clean meter", clean.meter === "4/4", clean.meter);
check("clean key", clean.key === "D", clean.key);
check("clean whistle", clean.draft.whistleId === "high-d", clean.draft.whistleId);
check("clean tempo", Math.abs(Number(clean.tempoQ.slice(4)) - 120) <= 8, clean.tempoQ);
check("clean pitches", pitchesOf(clean).join(" ") === "D E F G A B c d", pitchesOf(clean).join(" ") + " | " + abcOf(clean));
check("clean not stray", clean.draft.notes.every(function (note) { return !note.suspect; }), clean.draft.notes.map(function (note) { return note.suspect ? "1" : "0"; }).join(""));

const weakTune = await transcribeSamples(melody(scale, 0.5, 16000, weak), 16000);
check("weak pitches", pitchesOf(weakTune).join(" ") === pitchesOf(clean).join(" "), pitchesOf(weakTune).join(" "));

const highs = [91, 93, 95, 96];
const highTune = await transcribeSamples(melody(highs, 0.5, 16000, pure), 16000);
const highAbc = abcOf(highTune);
check("high whistle", highTune.draft.whistleId.indexOf("high") === 0, highTune.draft.whistleId);
check("high B and C", highAbc.includes("b") && highAbc.includes("c"), highAbc);

const low = await transcribeSamples(melody([62, 64, 66, 67, 69], 0.5, 16000, pure), 16000);
check("low whistle", low.draft.whistleId === "low-d", low.draft.whistleId);
check("low written", pitchesOf(low).join(" ") === "D E F G A", pitchesOf(low).join(" ") + " | " + abcOf(low));

const gScale = [79, 81, 83, 84, 86, 88, 90, 91];
const gTune = await transcribeSamples(melody(gScale, 0.5, 16000, pure), 16000);
check("mid G whistle", gTune.draft.whistleId === "mid-g", gTune.draft.whistleId + " " + abcOf(gTune));
check("G key keeps C", gTune.key === "G" && !abcOf(gTune).includes("=c") && pitchesOf(gTune).includes("c"), gTune.key + " " + abcOf(gTune));

const aliasPartials = pure.concat([{ harm: 18, amp: 0.8 }]);
const from48 = await transcribeSamples(melody(scale, 0.5, 48000, aliasPartials), 48000);
const from16 = await transcribeSamples(melody(scale, 0.5, 16000, pure), 16000);
check("resample pitches", pitchesOf(from48).join(" ") === pitchesOf(from16).join(" "), pitchesOf(from48).join(" "));

const dipped = [67, 69, 71, 72].map(function (midi, index) {
  const sounding = midi + 12;
  if (index !== 1) return tone(midiFreq(sounding), 0.5, 16000, pure);
  const hold = tone(midiFreq(sounding), 0.5, 16000, pure);
  const dip = tone(midiFreq(sounding - 2), 0.04, 16000, pure);
  hold.set(dip, Math.round(0.16 * 16000));
  hold.set(dip, Math.round(0.32 * 16000));
  return hold;
});
const dipTune = await transcribeSamples(join(dipped), 16000);
check("dip stays one note", pitchesOf(dipTune).length === 4, pitchesOf(dipTune).join(" ") + " | " + abcOf(dipTune));

const pickupMidis = [74, 76, 78, 79, 81];
const pickupParts = [tone(midiFreq(74), 0.25, 16000, pure)].concat(pickupMidis.slice(1).map(function (midi) {
  return tone(midiFreq(midi), 0.5, 16000, pure);
}));
const pickup = await transcribeSamples(join(pickupParts), 16000);
const pickupAbc = abcOf(pickup);
check("pickup meter", pickup.meter === "4/4", pickup.meter + " " + pickupAbc);
check("pickup eighth", /\|/.test(pickupAbc) && /[A-G]2(\s|\|)/.test(pickupAbc), pickupAbc);

let t = 0;
const drift = [];
for (let i = 0; i < 8; i++) {
  const ioi = 0.5 + 0.05 * i / 7;
  drift.push(tone(midiFreq(scale[i]), ioi * 0.92, 16000, pure));
  const gap = new Float32Array(Math.round(ioi * 0.08 * 16000));
  drift.push(gap);
  t += ioi;
}
void t;
const driftTune = await transcribeSamples(join(drift), 16000);
check("drift meter", driftTune.meter === "4/4", driftTune.meter + " " + abcOf(driftTune));
check("drift notes", pitchesOf(driftTune).length === 8 && !abcOf(driftTune).includes("z"), pitchesOf(driftTune).join(" ") + " | " + abcOf(driftTune));

const eighth = 0.18;
const jig = await transcribeSamples(melody(new Array(12).fill(0).map(function (_, i) {
  return 79 + [0, 2, 4, 0, 2, 4, 0, 2, 4, 0, 2, 4][i];
}), eighth, 16000, pure), 16000, { meter: "6/8" });
check("forced 6/8", jig.meter === "6/8", jig.meter + " " + abcOf(jig));

const stepped = reviseDraft(clean, { note: { index: 0, op: "step", dir: 1 } });
check("step changes abc", abcOf(stepped) !== abcOf(clean), abcOf(stepped));
const nudged = reviseDraft(clean, { phaseDelta: 1 });
check("phase changes abc", abcOf(nudged) !== abcOf(clean), abcOf(nudged));
const removed = reviseDraft(clean, { note: { index: 1, op: "delete" } });
check("delete changes abc", pitchesOf(removed).length === pitchesOf(clean).length - 1, pitchesOf(removed).join(" "));

const repeated = await transcribeSamples(join([0, 1, 2, 3].map(function () {
  return tone(midiFreq(79), 0.42, 16000, pure);
})), 16000);
check("same pitch splits", pitchesOf(repeated).length === 4, pitchesOf(repeated).join(" ") + " | " + abcOf(repeated));

const slowMidis = [74, 76, 78, 79];
const slow = await transcribeSamples(melody(slowMidis, 1.6, 16000, pure), 16000);
check("slow meter", !!slow.meter && pitchesOf(slow).length === 4, slow.meter + " " + slow.tempoQ + " " + abcOf(slow));
const slowBpm = Number(String(slow.tempoQ).split("=")[1]);
check("slow tempo", slowBpm >= 30 && slowBpm <= 48, slow.tempoQ);

const mixMidis = [79, 81, 83, 84, 86, 88, 89, 91];
const mixTune = await transcribeSamples(melody(mixMidis, 0.5, 16000, pure), 16000);
const mixAbc = abcOf(mixTune);
check("G mix key", mixTune.key === "Gmix", mixTune.key + " " + mixAbc);
check("G mix natural F", /f/i.test(mixAbc) && !/\^f/i.test(mixAbc), mixAbc);
const gmixInfo = keyInfoFrom({ getKeySignature: function () { return { root: "G", acc: "", mode: "mix" }; } });
check("G mix jianpu signature", gmixInfo.map.F === 0 && gmixInfo.tonicPc === 7, JSON.stringify(gmixInfo.map));
const dInfo = keyInfoFrom({ getKeySignature: function () { return { root: "D", acc: "", mode: "" }; } });
check("D major signature stays", dInfo.map.F === 1 && dInfo.map.C === 1, JSON.stringify(dInfo.map));

const blurred = await transcribeSamples(join([74.45, 76.45, 78.45, 79.45].map(function (midi) {
  return tone(midiFreq(midi), 0.5, 16000, pure);
})), 16000);
const blurredAbc = abcOf(blurred);
check("unsure still written", pitchesOf(blurred).length === 4 && !/^z/.test(blurredAbc.trim()), blurredAbc);
check("unsure marked", blurred.draft.notes.some(function (note) { return note.unsure; }), blurred.draft.notes.map(function (note) { return note.unsure; }).join(","));
const altIndex = blurred.draft.notes.findIndex(function (note) { return note.alt != null; });
const swapped = reviseDraft(blurred, { note: { index: altIndex, op: "alt" } });
check("alt changes abc", altIndex >= 0 && abcOf(swapped) !== blurredAbc, abcOf(swapped));
check("alt clears the mark", swapped.draft.notes[altIndex] && !swapped.draft.notes[altIndex].unsure, swapped.draft.notes.map(function (note) { return note.unsure; }).join(","));
const half = reviseDraft(blurred, { tempoScale: 2 });
const fullBpm = Number(String(blurred.tempoQ).split("=")[1]);
const halfBpm = Number(String(half.tempoQ).split("=")[1]);
check("half tempo", halfBpm > 0 && halfBpm <= fullBpm / 2 + 2, half.tempoQ + " from " + blurred.tempoQ);

const quick = await transcribeSamples(join([
  melody([74, 76, 78, 81, 83, 85, 88, 90], 0.06, 16000, pure),
  new Float32Array(Math.round(0.25 * 16000))
]), 16000);
check("short melody stays", pitchesOf(quick).length === 8, pitchesOf(quick).join(" ") + " | " + abcOf(quick));

const quietPartials = [{ harm: 1, amp: 0.055 }, { harm: 2, amp: 0.012 }];
const mixed = join([74, 76, 78, 79].map(function (midi, index) {
  return tone(midiFreq(midi), 0.5, 16000, index % 2 ? quietPartials : pure);
}));
const mixedTune = await transcribeSamples(mixed, 16000);
check("quiet notes stay", pitchesOf(mixedTune).length === 4, pitchesOf(mixedTune).join(" ") + " | " + abcOf(mixedTune));

function mixOnto(base, extra, at) {
  const out = new Float32Array(Math.max(base.length, at + extra.length));
  out.set(base);
  for (let i = 0; i < extra.length; i++) out[at + i] += extra[i];
  return out;
}

const lead = tone(midiFreq(74), 0.5, 16000, pure);
const answer = tone(midiFreq(81), 0.5, 16000, pure);
const echo = lead.slice(0, Math.round(0.12 * 16000));
for (let i = 0; i < echo.length; i++) echo[i] *= 0.35;
const withEcho = mixOnto(join([lead, answer, lead, answer]), echo, lead.length);
const echoTune = await transcribeSamples(withEcho, 16000);
check("reverb stays two pitches", pitchesOf(echoTune).length === 4, pitchesOf(echoTune).join(" ") + " | " + abcOf(echoTune));

function fallingTone(midi, seconds, rate) {
  const n = Math.round(seconds * rate);
  const freq = midiFreq(midi);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const env = Math.exp(-2.2 * i / n);
    const t = i / rate;
    out[i] = (0.7 * Math.sin(2 * Math.PI * freq * t) + 0.15 * Math.sin(2 * Math.PI * freq * 2 * t)) * env;
  }
  return out;
}
const wobbleNotes = [74, 76, 78, 79].map(function (midi, index) {
  const body = fallingTone(midi, 0.55, 16000);
  if (index !== 1) return body;
  const at = Math.round(0.34 * 16000);
  const len = Math.round(0.08 * 16000);
  const freq = midiFreq(midi + 3);
  for (let i = 0; i < len; i++) {
    const env = Math.exp(-2.2 * (at + i) / body.length);
    const t = (at + i) / 16000;
    body[at + i] = (0.7 * Math.sin(2 * Math.PI * freq * t) + 0.15 * Math.sin(2 * Math.PI * freq * 2 * t)) * env;
  }
  return body;
});
const wobbleTune = await transcribeSamples(join(wobbleNotes), 16000);
check("decay wobble stays", pitchesOf(wobbleTune).length === 4, pitchesOf(wobbleTune).join(" ") + " | " + abcOf(wobbleTune));

function buzz(seconds, rate) {
  const n = Math.round(seconds * rate);
  const out = new Float32Array(n);
  const fade = Math.round(rate * 0.02);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    let sample = 0.22 * Math.sin(2 * Math.PI * 187 * t) + 0.22 * Math.sin(2 * Math.PI * 311 * t) + 0.22 * Math.sin(2 * Math.PI * 487 * t);
    let gain = 1;
    if (i < fade) gain = i / fade;
    else if (i > n - fade) gain = (n - i) / fade;
    out[i] = sample * gain;
  }
  return out;
}
const noisy = join([
  tone(midiFreq(74), 0.45, 16000, pure),
  buzz(0.22, 16000),
  tone(midiFreq(76), 0.45, 16000, pure),
  tone(midiFreq(78), 0.45, 16000, pure),
  tone(midiFreq(79), 0.45, 16000, pure)
]);
const noisyTune = await transcribeSamples(noisy, 16000);
const stray = noisyTune.draft.notes.filter(function (note) { return note.suspect; });
check("stray marked", stray.length >= 1 && pitchesOf(noisyTune).length > 4, pitchesOf(noisyTune).join(" ") + " suspects " + stray.length);
const cleaned = reviseDraft(noisyTune, { dropSuspects: true });
check("stray removed", pitchesOf(cleaned).length < pitchesOf(noisyTune).length && cleaned.draft.notes.every(function (note) { return !note.suspect; }), pitchesOf(cleaned).join(" "));
check("melody remains", pitchesOf(cleaned).length >= 4, pitchesOf(cleaned).join(" "));

if (failed) {
  console.log(failed + " failed");
  process.exit(1);
}
console.log("all passed");
