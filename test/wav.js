/* Minimal PCM WAV reader for Node fixtures. */

import { readFileSync } from "node:fs";

export function readWav(path) {
  const buf = readFileSync(path);
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error("not a WAVE file: " + path);
  }
  let offset = 12;
  let fmt = null;
  let dataOffset = 0;
  let dataSize = 0;
  while (offset + 8 <= buf.length) {
    const id = buf.toString("ascii", offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (id === "fmt ") {
      fmt = {
        audioFormat: buf.readUInt16LE(start),
        channels: buf.readUInt16LE(start + 2),
        sampleRate: buf.readUInt32LE(start + 4),
        bitsPerSample: buf.readUInt16LE(start + 14)
      };
    } else if (id === "data") {
      dataOffset = start;
      dataSize = size;
      break;
    }
    offset = start + size + (size % 2);
  }
  if (!fmt || !dataSize) throw new Error("missing fmt/data: " + path);
  if (fmt.audioFormat !== 1) throw new Error("only PCM supported: " + path);
  const frames = Math.floor(dataSize / (fmt.channels * (fmt.bitsPerSample / 8)));
  const samples = new Float32Array(frames);
  if (fmt.bitsPerSample === 16) {
    for (let i = 0; i < frames; i++) {
      let acc = 0;
      for (let c = 0; c < fmt.channels; c++) {
        acc += buf.readInt16LE(dataOffset + (i * fmt.channels + c) * 2) / 32768;
      }
      samples[i] = acc / fmt.channels;
    }
  } else if (fmt.bitsPerSample === 32) {
    for (let i = 0; i < frames; i++) {
      let acc = 0;
      for (let c = 0; c < fmt.channels; c++) {
        acc += buf.readFloatLE(dataOffset + (i * fmt.channels + c) * 4);
      }
      samples[i] = acc / fmt.channels;
    }
  } else {
    throw new Error("unsupported bit depth: " + fmt.bitsPerSample);
  }
  return { samples, sampleRate: fmt.sampleRate, channels: fmt.channels, duration: frames / fmt.sampleRate };
}
