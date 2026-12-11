import { readdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { readWav } from "./wav.js";
import { transcribeSamples } from "../src/transcribe.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "examples");
const files = readdirSync(root).filter((name) => name.endsWith(".wav")).sort();
const rows = [];

for (const name of files) {
  const path = join(root, name);
  const wav = readWav(path);
  // Analyze first 25s to keep the probe practical; full-length is available in the app.
  const maxSamples = Math.min(wav.samples.length, Math.floor(wav.sampleRate * 25));
  const slice = wav.samples.subarray(0, maxSamples);
  const t0 = Date.now();
  process.stderr.write("analyzing " + name + " (" + (maxSamples / wav.sampleRate).toFixed(1) + "s)...\n");
  try {
    const tune = await transcribeSamples(slice, wav.sampleRate, {});
    const notes = tune.draft.notes || [];
    const ornaments = tune.draft.ornaments || [];
    const flagged = notes.filter((n) => n.roll || (n.graces && n.graces.length));
    const variants = (tune.draft.variants || []).map((v) => ({
      strategy: v.draft.strategy,
      meter: v.meter,
      quality: v.draft.quality,
      beatScale: v.draft.beatScale,
      n: (v.draft.notes || []).length,
      label: v.draft.variantLabel
    }));
    const density = notes.length / (maxSamples / wav.sampleRate);
    const row = {
      file: name,
      analyzedSec: +(maxSamples / wav.sampleRate).toFixed(2),
      fullSec: +wav.duration.toFixed(2),
      ms: Date.now() - t0,
      strategy: tune.draft.strategy,
      meter: tune.meter,
      key: tune.key,
      whistle: tune.draft.whistleId,
      quality: tune.draft.quality,
      overlap: tune.draft.overlap,
      beatScale: tune.draft.beatScale || 1,
      anacrusisSlots: tune.draft.anacrusisSlots || 0,
      notes: notes.length,
      density: +density.toFixed(2),
      ornaments: Math.max(ornaments.length, flagged.length),
      bpm: tune.quarterBpm,
      midis: notes.slice(0, 16).map((n) => Math.round(n.pitch)),
      variants
    };
    rows.push(row);
    process.stderr.write(JSON.stringify(row) + "\n");
  } catch (error) {
    const row = { file: name, error: error.code || error.message, ms: Date.now() - t0 };
    rows.push(row);
    process.stderr.write(JSON.stringify(row) + "\n");
  }
}

writeFileSync(join(root, "..", "test", "examples-report.json"), JSON.stringify(rows, null, 2));
process.stderr.write("wrote test/examples-report.json\n");
