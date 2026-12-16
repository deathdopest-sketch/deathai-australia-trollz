// =============================================================================
// config/deathai.js — DeathAiAustralia_Trollz bot configuration
// Loaded by DeathAiBot.js. Do not require('dotenv') here — bot does it first.
// =============================================================================
'use strict';

const path = require('path');
const { BROWSER_PATH, OLLAMA, RATE, DEFAULTS } = require('./shared');

// ========================== MAIN CONFIG =====================================

const _dataDir = process.env.DEATHAI_DATA_DIR || path.join(__dirname, '..', 'DeathAi_Data');

const CONFIG = {
  // TODO: Set these in your .env file — do not hardcode credentials here.
  LOGIN_EMAIL: process.env.DEATHAI_LOGIN_EMAIL || '',
  LOGIN_PASS:  process.env.DEATHAI_LOGIN_PASS  || '',

  // TODO: Set this to your bot's StumbleChat username (must match the account).
  BOT_NICK:    process.env.DEATHAI_BOT_NICK    || 'your_bot_nick',

  // TODO: Set DEATHAI_ROOMS in .env to the rooms you want to join (comma-separated).
  // Example in .env: DEATHAI_ROOMS=meatspace,lounge
  ROOMS: process.env.DEATHAI_ROOMS
    ? process.env.DEATHAI_ROOMS.split(',').map(s => s.trim()).filter(Boolean)
    : ['meatspace'],

  // TODO: Set the bot's role per room ('guest', 'host', etc.)
  ROOM_ROLES: {
    meatspace: 'guest',
  },

  ROOM_MUSIC_MODE: {
    meatspace: 'off',
  },

  HEADLESS:        DEFAULTS.HEADLESS,
  BROWSER_PATH,
  DEBUG_PORT:      9226,
  CDP_DEBUG_PORT:  9226,

  // How often the bot responds to messages it wasn't directly addressed in
  RESPONSE_CHANCE:      0.22,   // 22% chance to respond to a random message
  QUESTION_CHANCE:      0.65,   // higher chance when the message contains a question
  AI_ROOM_COOLDOWN_MS:  45000,  // 45s minimum between AI replies in the same room
  OWNER_ALWAYS_RESPOND: DEFAULTS.OWNER_ALWAYS_RESPOND,
  MONITOR_INTERVAL:     DEFAULTS.MONITOR_INTERVAL,
  MUSIC_ENABLED:        false,
  DEFAULT_VOLUME:       0,

  CAMERA_ENABLED:       true,
  CAMERA_MODE:          'video',
  // TODO: Set DEATHAI_CAM_VIDEO in .env to the path of your webcam video file.
  // Example in .env: DEATHAI_CAM_VIDEO=./cam/loop.mp4
  CAMERA_VIDEO: process.env.DEATHAI_CAM_VIDEO || null,
  CAMERA_VIDEOS: process.env.DEATHAI_CAM_VIDEOS
    ? process.env.DEATHAI_CAM_VIDEOS.split(',').map(s => s.trim()).filter(Boolean)
    : [],
  CAMERA_VIDEOS_MALE:   [],
  CAMERA_VIDEOS_FEMALE: [],
  CAMERA_GIF_PATH:  null,
  CAMERA_GIF_PATHS: [],
  CAMERA_SLIDESHOW_DIR: null,

  DATA_DIR: _dataDir,
  LOG_FILE: process.env.DEATHAI_LOG_FILE || path.join(__dirname, '..', 'deathai_boot.log'),
  BOT_PORT: parseInt(process.env.DEATHAI_BOT_PORT || '7002', 10),

  KNOWN_HANDLES: {},

  // Bots to never respond to — add known spam/other bots here
  KNOWN_BOTS: new Set([
    // TODO: Add bots in your rooms that you don't want your bot engaging with.
    // Example: 'sirloin', 'jessika', 'lalabot'
  ]),
  // NOTE: Your rival bot (if any) goes in IDENTITY_REGISTRY below as 'nemesis',
  // NOT in KNOWN_BOTS — that way NemesisEngine handles it instead of silencing it.
};

if (!CONFIG.LOGIN_EMAIL || !CONFIG.LOGIN_PASS) {
  console.error('[DeathAi] Missing credentials — set DEATHAI_LOGIN_EMAIL and DEATHAI_LOGIN_PASS in .env');
  process.exit(1);
}

// Warn on insecure defaults — these should be set before exposing the HTTP API
if (!process.env.OWNER_SECRET) {
  console.warn('[DeathAi] WARNING: OWNER_SECRET is not set — HTTP API has no auth protection. Set OWNER_SECRET in .env.');
}

// ========================== IDENTITY REGISTRY ================================
//
// This is how the bot recognises specific accounts by nick.
// Roles:
//   'owner'   — the person who runs the bot; bot always responds; never trolls them
//   'admin'   — elevated trust, similar to owner
//   'nemesis' — triggers NemesisEngine counter-troll mode instead of normal AI
//   'ignore'  — bot never responds to this nick

// TODO: Add your own account details so the bot recognises you as owner.
// bootstrapNicks is the list of nicks you're likely to use in the room.
const IDENTITY_REGISTRY = {
  BotOwner: {
    // TODO: Replace 'BotOwner' with your username, and fill in your details below.
    role: 'owner',
    accountName: 'YourAccountName',  // TODO: your StumbleChat account name
    bootstrapNicks: [
      // TODO: Add all the nicks you're likely to use in the room.
      // 'yournick', 'yournick_', 'YourNick',
    ],
    handles: new Set(),
  },

  // Uncomment and fill in if you want a nemesis bot (see NemesisEngine.js):
  // RivalBot: {
  //   role: 'nemesis',
  //   accountName: 'rival_account_name',
  //   bootstrapNicks: ['rivalbot', 'rivalbot_'],
  //   handles: new Set(),
  // },
};

// Rival bot nicks — keep in sync with NemesisEngine.js RIVAL_NICKS
// Leave empty if you don't have a rival bot.
const RIVAL_NICKS = [
  // TODO: Add your rival nicknames here if using nemesis mode.
  // 'rivalbot', 'rivalbot_', 'rivalbot999',
];

// ========================== AI CONFIG ========================================

const AI_CONFIG = {
  enabled:              true,
  host:                 OLLAMA.host,
  model:                OLLAMA.model,
  fastModel:            OLLAMA.fastModel,
  fallbackModel:        OLLAMA.fallbackModel,
  maxTokens:            30,
  temperature:          0.88,
  aiResponseChance:     0.80,
  alwaysAIForOwner:     true,
  alwaysAIForQuestions: true,
  alwaysAIForMentions:  true,
  conversationMemory:   30,
  timeoutMs:            OLLAMA.timeoutMs,
  coldStartTimeoutMs:   OLLAMA.coldStartTimeoutMs,
  keepAlive:            OLLAMA.keepAlive,
};

// ========================== ROOM POLICIES ====================================
//
// Per-room AI settings. These override the AI_CONFIG defaults above.
// You can add entries for each room your bot joins.

const ROOM_POLICIES = {
  // TODO: Add per-room overrides here if needed. Or leave as-is to use defaults.
  meatspace: {
    maxTokens    : 12,    // stricter token limit for busy rooms
    temperature  : 0.88,
    repeatPenalty: 1.5,
  },
};

// ========================== TROLL CONFIG =====================================

const TROLL_CONFIG = {
  enabled:              true,
  minChaosIntervalMs:   15 * 60_000,  // minimum 15 min between unprompted chaos injections
  maxEscalationLevel:   5,
  escalationCooldownMs: 25 * 60_000,
  longGameSessionMinMs: 30 * 60_000,

  // The 8 troll techniques the bot can use. You can remove ones you don't want.
  // These names are used internally — see TrollEngine.js for how each one works.
  techniques: [
    'void',               // absorb chaos without reacting; let it die
    'deconstruct',        // take apart the premise of what was said
    'socratic',           // expose the logic gap with a question
    'agreed_destruction', // agree, then follow the logic to an absurd conclusion
    'long_memory',        // reference something from 20+ min ago
    'pattern_call',       // name the conversational pattern someone is running
    'deflation',          // one sentence that removes all energy from a moment
    'disappear',          // say something final, then complete silence
  ],

  highPriorityTechniques: ['void', 'disappear'],
  trollScoreThreshold: 3,

  // TODO: Add alternative nicks your bot can rotate through.
  // The bot may switch to these nicks to avoid being recognised as a bot.
  // Leave empty to always use the default BOT_NICK above.
  nickPool: [
    // 'your_bot_nick', 'your_alt_nick', 'another_nick',
  ],
};

// ========================== MEMORY FEATURES ==================================

const MEMORY_FEATURES = {
  tieredMemoryEnabled      : true,
  vectorMemoryEnabled      : true,
  relationshipStateEnabled : true,
  psychAnalyzerEnabled     : true,
  trollLedgerEnabled       : true,
  dramaArchiveEnabled      : true,

  tieredMemory: {
    shortTermWindow     : 90,
    summaryThreshold    : 12,
    maxProfileSize      : 1200,
    maxRooms            : 20,
    maxSummariesPerRoom : 20,
    maxContentLength    : 1500,
  },

  vectorMemory: {
    backend         : process.env.DEATHAI_VECTOR_BACKEND || 'memory',
    maxQueryResults : 15,
    maxRecords      : 8000,
    defaultTtlMs    : null,
    backendTimeoutMs: 10000,
    sqlitePath      : process.env.DEATHAI_VECTOR_SQLITE_PATH || null,
    tableName       : process.env.DEATHAI_VECTOR_TABLE || 'deathai_vector_memory',
    pg: {
      connectionString: process.env.DEATHAI_VECTOR_PG_URL || null,
      ssl             : String(process.env.DEATHAI_VECTOR_PG_SSL || '').toLowerCase() === 'true',
    },
    chromadb: {
      apiKey    : process.env.DEATHAI_CHROMA_API_KEY  || null,
      tenant    : process.env.DEATHAI_CHROMA_TENANT   || null,
      database  : process.env.DEATHAI_CHROMA_DATABASE || 'DeathAi1',
      collection: process.env.DEATHAI_CHROMA_COLLECTION || 'deathai_memory',
      path      : 'https://api.trychroma.com',
    },
    embedModel: process.env.DEATHAI_EMBED_MODEL || 'nomic-embed-text',
  },

  relationshipState: {
    maxUsersPerRoom : 200,
    maxTopicsPerUser: 15,
    decayMs         : 12 * 60 * 60_000,
  },
};

// ========================== RATE CONFIG =====================================

const RATE_CONFIG = { ...RATE };

module.exports = {
  CONFIG,
  IDENTITY_REGISTRY,
  AI_CONFIG,
  RATE_CONFIG,
  ROOM_POLICIES,
  TROLL_CONFIG,
  MEMORY_FEATURES,
  RIVAL_NICKS,
};
