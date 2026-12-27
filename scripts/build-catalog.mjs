import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { WHISTLE_TUNES } from "../src/tunes.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function cardIndex(tune) {
  return {
    id: tune.id,
    title: tune.title,
    titleZh: tune.titleZh || "",
    meterLabel: tune.meterLabel || tune.meter || "",
    tags: Array.isArray(tune.tags) ? tune.tags.slice() : [],
    keyLabel: (tune.en && tune.en.keyLabel) || "",
    keyLabelZh: (tune.zh && tune.zh.keyLabel) || "",
    level: (tune.en && tune.en.level) || "",
    levelZh: (tune.zh && tune.zh.level) || ""
  };
}

function writeJsonLines(path, rows) {
  const body = rows.map(function (row) {
    return "  " + JSON.stringify(row);
  }).join(",\n");
  writeFileSync(path, "[\n" + body + "\n]\n");
}

function writeCopyMap(path, copy) {
  const ids = Object.keys(copy);
  const body = ids.map(function (id) {
    return "  " + JSON.stringify(id) + ": " + JSON.stringify(copy[id]);
  }).join(",\n");
  writeFileSync(path, "{\n" + body + "\n}\n");
}

export async function buildCatalog() {
  const publicDir = join(root, "public");
  mkdirSync(publicDir, { recursive: true });
  const index = WHISTLE_TUNES.map(cardIndex);
  const copyEn = {};
  const copyZh = {};
  WHISTLE_TUNES.forEach(function (tune) {
    copyEn[tune.id] = (tune.en && tune.en.why) || "";
    copyZh[tune.id] = (tune.zh && tune.zh.why) || "";
  });
  writeJsonLines(join(publicDir, "catalog-index.json"), index);
  writeCopyMap(join(publicDir, "catalog-copy-en.json"), copyEn);
  writeCopyMap(join(publicDir, "catalog-copy-zh.json"), copyZh);
  return index.length;
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  const count = await buildCatalog();
  console.log("catalog", count);
}
