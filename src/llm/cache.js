const STORAGE_KEY = "tin-whistle-sheets:llm-cache-v1";
const MAX_ENTRIES = 80;

function readStore() {
  if (typeof localStorage === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (error) {
    return {};
  }
}

function writeStore(store) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (error) {
    try {
      const entries = Object.entries(store).sort(function (a, b) { return a[1].savedAt - b[1].savedAt; });
      const kept = Object.fromEntries(entries.slice(Math.floor(entries.length / 2)));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(kept));
    } catch (again) { /* give up */ }
  }
}

export function stableStringify(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(stableStringify).join(",") + "]";
  const keys = Object.keys(value).sort();
  return "{" + keys.map(function (key) {
    return JSON.stringify(key) + ":" + stableStringify(value[key]);
  }).join(",") + "}";
}

function djb2(str) {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) hash = (hash * 33) ^ str.charCodeAt(i);
  return (hash >>> 0).toString(36);
}

export function buildLlmCacheKey(scope, payload, modelKey) {
  return scope + ":" + modelKey + ":" + djb2(stableStringify(payload));
}

function expired(entry, now) {
  return entry.expiresAt != null && entry.expiresAt <= (now || Date.now());
}

export function readLlmCache(key) {
  const store = readStore();
  const entry = store[key];
  if (!entry) return null;
  if (expired(entry)) {
    delete store[key];
    writeStore(store);
    return null;
  }
  entry.savedAt = Date.now();
  store[key] = entry;
  writeStore(store);
  return entry.value;
}

export function writeLlmCache(key, scope, value, ttlMs) {
  const now = Date.now();
  const store = readStore();
  store[key] = {
    scope: scope,
    value: value,
    savedAt: now,
    expiresAt: ttlMs == null || ttlMs <= 0 ? null : now + ttlMs
  };
  const keys = Object.keys(store);
  if (keys.length > MAX_ENTRIES) {
    keys.sort(function (a, b) { return store[a].savedAt - store[b].savedAt; });
    keys.slice(0, keys.length - MAX_ENTRIES).forEach(function (item) { delete store[item]; });
  }
  writeStore(store);
}
