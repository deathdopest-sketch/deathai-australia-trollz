// =============================================================================
// config/shared.js — Shared settings for the DeathAiAustralia_Trollz bot stack.
// =============================================================================
'use strict';

/** Chrome executable — both bots use the same system Chrome.
 *
 * Resolution order:
 *  1. BROWSER_PATH env var (always wins)
 *  2. puppeteer.executablePath() — bundled Chromium, works on Linux/Docker/CI
 *  3. Windows system Chrome fallback
 */
let BROWSER_PATH;
if (process.env.BROWSER_PATH) {
  BROWSER_PATH = process.env.BROWSER_PATH;
} else {
  try {
    // puppeteer bundles its own Chromium — preferred on Linux/Docker
    const puppeteer = require('puppeteer');
    const bundled   = puppeteer.executablePath?.();
    if (bundled && require('fs').existsSync(bundled)) {
      BROWSER_PATH = bundled;
    }
  } catch (_) {}
  // Final fallback: Windows system Chrome
  if (!BROWSER_PATH) {
    BROWSER_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  }
}

/** Ollama API settings — override via env for remote/alt instances. */
const OLLAMA = {
  host:          process.env.OLLAMA_HOST          || 'http://localhost:11434',
  model:         process.env.OLLAMA_MODEL         || 'dolphin3:8b',
  fastModel:     process.env.OLLAMA_FAST_MODEL    || 'llama3.2:1b',
  fallbackModel: process.env.OLLAMA_FALLBACK_MODEL|| 'llama3.1:8b',
  keepAlive:     '2h',
  timeoutMs:     90000,
  coldStartTimeoutMs: 300000,
};

/** YouTube API — one key shared between bots. */
const YOUTUBE = {
  apiKey:          process.env.YOUTUBE_API_KEY || '',
  maxPlaylistItems: 50,
};

/** Rate limiting applied to outbound chat messages. */
const RATE = {
  maxMessagesPerMinute:       20,
  conversationDedupeWindow:   30000,
  messageContentDedupeWindow: 300000,  // 5 min
};

/** Timing and volume defaults used by both bots. */
const DEFAULTS = {
  MONITOR_INTERVAL:  1000,
  DEFAULT_VOLUME:    80,
  HEADLESS:          false,
  OWNER_ALWAYS_RESPOND: true,
};

module.exports = { BROWSER_PATH, OLLAMA, YOUTUBE, RATE, DEFAULTS };
