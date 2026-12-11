export const LLM_SETTINGS_KEY = "tin-whistle-sheets:llm-settings";

export const DEFAULT_LLM_SETTINGS = {
  baseUrl: "https://api.openai.com/v1",
  apiKey: "",
  model: "qwen3.7-flash",
  connectionOk: false
};

let cached = null;
const listeners = new Set();

function normalize(raw) {
  const apiKey = raw && raw.apiKey ? String(raw.apiKey).trim() : "";
  const base = raw && raw.baseUrl ? String(raw.baseUrl) : DEFAULT_LLM_SETTINGS.baseUrl;
  const model = raw && raw.model ? String(raw.model).trim() : "";
  return {
    baseUrl: base.trim().replace(/\/+$/, "") || DEFAULT_LLM_SETTINGS.baseUrl,
    apiKey: apiKey,
    model: model || DEFAULT_LLM_SETTINGS.model,
    connectionOk: !!(raw && raw.connectionOk) && apiKey.length > 0
  };
}

export function readLlmSettings() {
  if (cached) return cached;
  if (typeof localStorage === "undefined") {
    cached = Object.assign({}, DEFAULT_LLM_SETTINGS);
    return cached;
  }
  try {
    const raw = localStorage.getItem(LLM_SETTINGS_KEY);
    cached = raw ? normalize(JSON.parse(raw)) : Object.assign({}, DEFAULT_LLM_SETTINGS);
  } catch (error) {
    cached = Object.assign({}, DEFAULT_LLM_SETTINGS);
  }
  return cached;
}

export function writeLlmSettings(next) {
  const prev = readLlmSettings();
  const merged = normalize(Object.assign({}, prev, next));
  if (next.connectionOk === undefined && (
    merged.apiKey !== prev.apiKey ||
    merged.baseUrl !== prev.baseUrl ||
    merged.model !== prev.model
  )) {
    merged.connectionOk = false;
  }
  cached = merged;
  try {
    localStorage.setItem(LLM_SETTINGS_KEY, JSON.stringify(merged));
  } catch (error) { /* quota or private mode */ }
  listeners.forEach(function (listener) { listener(); });
  return merged;
}

export function clearLlmApiKey() {
  return writeLlmSettings({ apiKey: "", connectionOk: false });
}

export function hasLlmApiKey(settings) {
  const current = settings || readLlmSettings();
  return current.apiKey.length > 0;
}

export function isLlmReady(settings) {
  const current = settings || readLlmSettings();
  return hasLlmApiKey(current) && current.connectionOk;
}

export function subscribeLlmSettings(listener) {
  listeners.add(listener);
  return function () { listeners.delete(listener); };
}
