/* Web Worker entry for transcription analysis. */

import { transcribeSamples } from "../transcribe.js";

let job = 0;

self.onmessage = async function (event) {
  const msg = event.data || {};
  if (msg.type === "abort") {
    job += 1;
    return;
  }
  if (msg.type !== "transcribe") return;
  const myJob = ++job;
  const samples = msg.samples;
  const sampleRate = msg.sampleRate;
  const options = msg.options || {};
  try {
    const tune = await transcribeSamples(samples, sampleRate, {
      meter: options.meter || null,
      key: options.key || null,
      whistleId: options.whistleId || null,
      shouldAbort: function () { return myJob !== job; },
      onProgress: function (ratio) {
        if (myJob !== job) return;
        self.postMessage({ type: "progress", job: myJob, ratio: ratio });
      }
    });
    if (myJob !== job) return;
    self.postMessage({ type: "done", job: myJob, tune: tune });
  } catch (error) {
    if (myJob !== job) return;
    self.postMessage({
      type: "error",
      job: myJob,
      code: error && error.code ? error.code : "decode",
      message: error && error.message ? error.message : String(error)
    });
  }
};
