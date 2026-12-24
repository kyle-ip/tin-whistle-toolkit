import { mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(process.env.TEMP || "/tmp", "oneill-abc");
mkdirSync(join(root, "1850"), { recursive: true });
mkdirSync(join(root, "1001"), { recursive: true });
mkdirSync(join(root, "was"), { recursive: true });

async function get(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(res.status + " " + url);
  return res;
}

async function pool(items, limit, worker) {
  let i = 0;
  const runners = Array.from({ length: limit }, async () => {
    while (i < items.length) {
      const index = i++;
      await worker(items[index], index);
    }
  });
  await Promise.all(runners);
}

async function save(url, dest) {
  if (existsSync(dest) && readFileSync(dest, "utf8").trim()) return "skip";
  const res = await get(url);
  const text = await res.text();
  writeFileSync(dest, text);
  return "ok";
}

const listing = await (await get("https://api.github.com/repos/folkies/oneill/contents/1850/abc")).json();
const files1850 = listing.filter((row) => row.name.endsWith(".abc")).map((row) => row.name);
writeFileSync(join(root, "1850-files.json"), JSON.stringify(files1850, null, 2));
console.log("1850 files", files1850.length);

let done = 0;
await pool(files1850, 16, async (name) => {
  await save(
    "https://cdn.jsdelivr.net/gh/folkies/oneill@master/1850/abc/" + name,
    join(root, "1850", name)
  );
  done++;
  if (done % 100 === 0) console.log("1850", done);
});

done = 0;
const files1001 = Array.from({ length: 1001 }, (_, i) => String(i + 1).padStart(4, "0") + ".abc");
await pool(files1001, 16, async (name) => {
  await save(
    "https://cdn.jsdelivr.net/gh/folkies/oneill@master/1001/abc/" + name,
    join(root, "1001", name)
  );
  done++;
  if (done % 100 === 0) console.log("1001", done);
});

const wasIndex = await (await get("https://trillian.mit.edu/~jc/music/book/ONeills/was/")).text();
const wasFiles = [...wasIndex.matchAll(/href="([^"]+\.abc)"/g)].map((m) => m[1]);
writeFileSync(join(root, "was-files.json"), JSON.stringify(wasFiles, null, 2));
console.log("was files", wasFiles.length);
done = 0;
await pool(wasFiles, 8, async (name) => {
  await save(
    "https://trillian.mit.edu/~jc/music/book/ONeills/was/" + name,
    join(root, "was", name)
  );
  done++;
  if (done % 50 === 0) console.log("was", done);
});

console.log("download complete");
