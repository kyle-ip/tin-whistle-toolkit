import fs from "node:fs";
import vm from "node:vm";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { keyInfoFrom, parseLine } from "../src/numbered.js";

const ids = process.argv.slice(2);
const METER_EIGHTHS = {
  "2/4": 4, "3/4": 6, "4/4": 8, "5/4": 10, "6/8": 6, "9/8": 9, "12/8": 12, "2/2": 8, "3/2": 12, "6/4": 12, "3/8": 3
};

function loadAbc() {
  const code = fs.readFileSync(new URL("../public/vendor/abcjs-basic-min.js", import.meta.url), "utf8");
  const context = { console, document: {}, navigator: { userAgent: "node" } };
  context.window = context;
  context.self = context;
  vm.createContext(context);
  vm.runInContext(code, context);
  return context.ABCJS;
}

function fullAbc(item) {
  const body = item.lines.map((line) => (line.label ? "P:" + line.label + "\n" : "") + line.abc).join("\n");
  return "X:1\nM:" + item.meter + "\nL:" + item.unit + "\nQ:" + item.tempoQ + "\nK:" + item.key + "\n" + body;
}

const abcjs = loadAbc();
let failed = 0;
for (const id of ids) {
  const tune = (await import(pathToFileURL(join(process.cwd(), "src/tunes", id + ".js")).href)).default;
  const parsed = abcjs.parseOnly(fullAbc(tune));
  const abcTune = parsed[0];
  const bars = parseLine(abcTune, keyInfoFrom(abcTune));
  const expected = METER_EIGHTHS[tune.meter];
  const bad = [];
  bars.forEach((bar, index) => {
    const eighths = bar.notes.reduce((sum, note) => sum + (note.duration || 0) / 0.125, 0);
    if (Math.abs(eighths - expected) > 0.05 && !(index === 0 && eighths < expected)) {
      bad.push((index + 1) + ":" + eighths.toFixed(2));
    }
  });
  const notes = bars.flatMap((bar) => bar.notes);
  const out = notes.filter((n) => n.midi != null && (n.midi < 62 || n.midi > 86));
  const open = notes.filter((n) => !n.rest).slice(0, 8).map((n) => n.midi).join(",");
  console.log(id, "bars", bars.length, "open", open, "out", out.length, bad.length ? "BAD " + bad.join(" ") : "OK");
  if (abcTune.warnings?.length) console.log("  warn", abcTune.warnings.slice(0, 4).join(" | "));
  if (bad.length || out.length) failed += 1;
}
process.exit(failed ? 1 : 0);
