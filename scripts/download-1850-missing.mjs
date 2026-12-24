import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = join(process.env.TEMP || "/tmp", "oneill-abc");
const names = JSON.parse(readFileSync(join(root, "1850-files-all.json"), "utf8"));
const missing = names.filter((name) => !existsSync(join(root, "1850", name)));
console.log("missing", missing.length);

let n = 0;
let i = 0;
async function worker() {
  while (i < missing.length) {
    const name = missing[i++];
    const res = await fetch("https://cdn.jsdelivr.net/gh/folkies/oneill@master/1850/abc/" + name);
    if (!res.ok) {
      console.log("fail", name, res.status);
      continue;
    }
    writeFileSync(join(root, "1850", name), await res.text());
    n++;
    if (n % 50 === 0) console.log("fetched", n);
  }
}
await Promise.all(Array.from({ length: 16 }, worker));
console.log("missing download complete", n);
