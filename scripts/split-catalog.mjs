import { mkdirSync, writeFileSync } from "node:fs";
import { WHISTLE_TUNES } from "../src/tunes.js";

mkdirSync(new URL("../src/tunes/", import.meta.url), { recursive: true });

const ids = [];
for (const tune of WHISTLE_TUNES) {
  ids.push(tune.id);
  writeFileSync(
    new URL("../src/tunes/" + tune.id + ".js", import.meta.url),
    "export default " + JSON.stringify(tune, null, 2) + ";\n"
  );
}

const imports = ids.map((id, i) => "import t" + i + " from \"./tunes/" + id + ".js\";").join("\n");
const list = ids.map((_, i) => "  t" + i).join(",\n");
const header = `/* Catalog of whistle settings. Each tune lives in src/tunes/.
   Ornament dialect, using only symbols abcjs keeps:
   ~ long roll, !roll! short roll, !slide! slide, {/note} upper cut.
   A grace from below with no "^@s" is a slide.
   "^@t" tongue, "^@l" lower cut, "^@s" tap, "^@f" fall, "^@c" crann, "^@b" breath.
   These are not copies of a particular modern edition. */
`;

writeFileSync(
  new URL("../src/tunes.js", import.meta.url),
  header + imports + "\n\nexport const WHISTLE_TUNES = [\n" + list + "\n];\n"
);

const { buildCatalog } = await import("./build-catalog.mjs");
await buildCatalog();
console.log("split", ids.length);
