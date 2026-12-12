import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { buildCatalog } from "./catalog.js";
import { noteMetrics, pitchSequenceAccuracy, skeletonNotes, eighthOf } from "./metrics.js";
import { transcribeSamples } from "../src/transcribe.js";

const root = dirname(fileURLToPath(import.meta.url));
const gates = JSON.parse(readFileSync(join(root, "gates.json"), "utf8"));

function draftNotesToEst(tune) {
  return (tune.draft.notes || []).map((n) => ({
    start: n.start,
    end: n.end,
    midi: Math.round(n.pitch)
  }));
}

describe("audio catalog", () => {
  const catalog = buildCatalog();

  for (const entry of catalog) {
    it(entry.id, async () => {
      const built = entry.build();
      const gate = gates[entry.gate] || {};

      if (built.expectSilent || gate.mustThrow) {
        await assert.rejects(
          () => transcribeSamples(built.audio.samples, built.audio.sampleRate, {}),
          (err) => err && err.code === (gate.mustThrow || "silent")
        );
        return;
      }

      const tune = await transcribeSamples(built.audio.samples, built.audio.sampleRate, {
        meter: built.forceMeter || null,
        preferBasicPitch: !!built.preferBasicPitch
      });
      const est = draftNotesToEst(tune);
      // Compare in sounding pitch: high whistle drafts are folded down an octave.
      const soundingEst = est.map((n) => ({
        ...n,
        midi: tune.draft && tune.draft.whistleId && String(tune.draft.whistleId).startsWith("high")
          ? n.midi + 12
          : n.midi
      }));

      const onsetTol = built.onsetTol || 0.05;
      const plain = noteMetrics(built.refNotes, soundingEst, { onsetTol });
      const oct = noteMetrics(built.refNotes, soundingEst, { octaveInvariant: true, onsetTol });
      const eighth = eighthOf(built.refNotes);
      const sk = noteMetrics(skeletonNotes(built.refNotes, eighth), skeletonNotes(soundingEst, eighth), {
        onsetTol: Math.max(onsetTol, 0.08)
      });

      assert.ok(
        plain.f1 >= (gate.noteF1 || 0) || oct.f1 >= (gate.noteF1OctaveInvariant || gate.noteF1 || 0),
        `${entry.id} note F1 plain=${plain.f1.toFixed(3)} oct=${oct.f1.toFixed(3)} nEst=${soundingEst.length}`
      );

      if (gate.requireKeyInList && built.keyIds) {
        assert.ok(built.keyIds.includes(tune.key), `${entry.id} key ${tune.key} not in ${built.keyIds}`);
      }
      if ((gate.requireMeter || built.expectMeter) && (built.expectMeter || built.meter)) {
        assert.equal(tune.meter, built.expectMeter || built.meter, `${entry.id} meter ${tune.meter}`);
      }
      if (built.refNotes.length >= 4 && skeletonNotes(built.refNotes, eighth).length) {
        assert.ok(
          sk.f1 >= (gate.skeletonF1 == null ? Math.max(0, (gate.noteF1 || 0) - 0.05) : gate.skeletonF1),
          `${entry.id} skeleton F1 ${sk.f1.toFixed(3)}`
        );
      }
      assert.ok(tune.draft.review && tune.draft.review.axes.length === 6, `${entry.id} review`);
      assert.ok(
        ["stable", "local", "ask", "blocked"].includes(tune.draft.review.verdict),
        `${entry.id} verdict ${tune.draft.review.verdict}`
      );

      if (built.expectStrategy) {
        assert.equal(
          tune.draft.strategy,
          built.expectStrategy,
          `${entry.id} strategy ${tune.draft.strategy}`
        );
      }
      if (tune.draft.variants && tune.draft.variants.length > 1 && built.expectStrategy) {
        const strategies = tune.draft.variants.map((item) => item.draft.strategy);
        assert.ok(strategies.includes("solo") || strategies.includes("lead"));
      }
      if ((gate.requireOrnaments || built.expectOrnaments) && tune.draft) {
        const ornaments = tune.draft.ornaments || [];
        const flagged = (tune.draft.notes || []).filter((n) => n.roll || (n.graces && n.graces.length));
        assert.ok(
          ornaments.length > 0 || flagged.length > 0,
          `${entry.id} expected ornaments`
        );
      }
      if (built.whistleIds) {
        assert.ok(
          built.whistleIds.includes(tune.draft.whistleId),
          `${entry.id} whistle ${tune.draft.whistleId}`
        );
      }

      const seq = pitchSequenceAccuracy(
        built.refNotes.map((n) => n.midi),
        soundingEst.map((n) => n.midi)
      );
      assert.ok(seq >= 0.5, `${entry.id} pitch sequence ${seq.toFixed(3)}`);
    });
  }
});
