import { hasLlmApiKey, readLlmSettings } from "./settings.js";
import { buildLlmCacheKey, readLlmCache, writeLlmCache } from "./cache.js";

export class LlmError extends Error {
  constructor(message, code) {
    super(message);
    this.name = "LlmError";
    this.code = code || "http";
  }
}

function modelCacheKey(settings) {
  return settings.baseUrl + "::" + settings.model;
}

export async function chatCompletion(opts) {
  const settings = opts.settings || readLlmSettings();
  if (!hasLlmApiKey(settings)) throw new LlmError("API key not set", "missing_key");

  let cacheKey = null;
  if (opts.cache && !opts.skipCache) {
    cacheKey = buildLlmCacheKey(opts.cache.scope, opts.cache.payload, modelCacheKey(settings));
    const hit = readLlmCache(cacheKey);
    if (hit != null) return hit;
  }

  const url = settings.baseUrl.replace(/\/+$/, "") + "/chat/completions";
  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + settings.apiKey
      },
      body: JSON.stringify({
        model: settings.model,
        messages: opts.messages,
        temperature: opts.temperature == null ? 0.6 : opts.temperature,
        max_tokens: opts.maxTokens == null ? 600 : opts.maxTokens
      }),
      signal: opts.signal
    });
  } catch (err) {
    if (opts.signal && opts.signal.aborted || (err instanceof DOMException && err.name === "AbortError")) {
      throw new LlmError("Request aborted", "aborted");
    }
    throw new LlmError(err instanceof Error ? err.message : "Network error calling LLM API", "http");
  }

  let data;
  try {
    data = await res.json();
  } catch (err) {
    throw new LlmError("HTTP " + res.status + ": invalid JSON response", "parse");
  }
  if (!res.ok) {
    throw new LlmError((data.error && data.error.message) || ("HTTP " + res.status + " from LLM API"), "http");
  }
  const text = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content
    ? String(data.choices[0].message.content).trim()
    : "";
  if (!text) throw new LlmError("Empty response from model", "empty");

  if (opts.cache) {
    const key = cacheKey || buildLlmCacheKey(opts.cache.scope, opts.cache.payload, modelCacheKey(settings));
    writeLlmCache(key, opts.cache.scope, text, opts.cache.ttlMs == null ? null : opts.cache.ttlMs);
  }
  return text;
}

export function testLlmConnection(settings, signal) {
  return chatCompletion({
    settings: settings,
    signal: signal,
    maxTokens: 32,
    temperature: 0,
    messages: [{ role: "user", content: "Reply with exactly: ok" }]
  });
}
