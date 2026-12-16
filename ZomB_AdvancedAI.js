'use strict';

/**
 * ZomB_AdvancedAI.js — Advanced AI subsystems for DeathAiAustralia_Trollz.
 *
 * Six production classes:
 *   ZomBMemoryManager        — per-user episodic message memory + JSON persistence
 *   ZomBEmotionalIntelligence — keyword+heuristic emotion analysis
 *   ZomBDialogueAnalytics     — room-level conversation dynamics tracking
 *   ZomBEpisodicMemory        — long-term significant interaction storage
 *   ZomBContextBroker         — unified context assembly for AI prompt injection
 *   ZomBRealTimeLearning      — lightweight reinforcement of effective troll techniques
 *
 * Data dir: DEATHAI_DATA_DIR env var, defaults to <repo_root>/DeathAi_Data
 */

const fs   = require('fs');
const path = require('path');

// Shared data directory — same root DeathAiBot.js uses
const _DATA_DIR = process.env.DEATHAI_DATA_DIR ||
  path.join(__dirname, 'DeathAi_Data');

/** Ensure the data directory exists (non-fatal). */
function _ensureDir(dir) {
  try { fs.mkdirSync(dir, { recursive: true }); } catch (_) {}
}

/** Safe JSON read — returns defaultVal on any error. */
function _jsonRead(fp, defaultVal) {
  try {
    if (!fs.existsSync(fp)) return defaultVal;
    return JSON.parse(fs.readFileSync(fp, 'utf8'));
  } catch (_) {
    return defaultVal;
  }
}

/** Safe JSON write — silently ignores errors. */
function _jsonWrite(fp, data) {
  try {
    _ensureDir(path.dirname(fp));
    fs.writeFileSync(fp, JSON.stringify(data, null, 2));
  } catch (_) {}
}


// =============================================================================
// ZomBMemoryManager
// =============================================================================

/**
 * Per-user episodic message memory.
 *
 * Stores the last N messages per user, a sentiment trend, topic clusters,
 * interaction count, and first/last-seen timestamps.
 *
 * Persists to DeathAi_Data/memory.json on every write.
 */
class ZomBMemoryManager {
  /**
   * @param {Object} opts
   * @param {number} [opts.maxPerUser=20]  Max messages stored per user
   * @param {string} [opts.filePath]       Override persistence file path
   */
  constructor(opts = {}) {
    this._maxPerUser = opts.maxPerUser || 20;
    this._filePath   = opts.filePath || path.join(_DATA_DIR, 'memory.json');
    /** @type {Map<string, UserMemory>} nick → UserMemory */
    this._users = new Map();
    this.load();
  }

  // ── Public API ─────────────────────────────────────────────────────────────

  /**
   * Store a message interaction for a user.
   * @param {string} nick
   * @param {string} message
   * @param {string} [sentiment='neutral']  One of: positive, negative, neutral, hostile, vulnerable
   */
  remember(nick, message, sentiment = 'neutral') {
    if (!nick || !message) return;
    const key   = nick.toLowerCase();
    const entry = this._getOrCreate(key, nick);
    const now   = Date.now();

    // Append message record
    entry.messages.push({ text: String(message).slice(0, 500), sentiment, ts: now });
    if (entry.messages.length > this._maxPerUser) {
      entry.messages = entry.messages.slice(-this._maxPerUser);
    }

    // Update sentiment trend (rolling average over last 10)
    const recent = entry.messages.slice(-10);
    const scoreMap = { positive: 1, negative: -1, hostile: -2, vulnerable: -0.5, neutral: 0 };
    const avg = recent.reduce((s, m) => s + (scoreMap[m.sentiment] || 0), 0) / recent.length;
    entry.sentimentTrend = avg;

    // Simple topic tracking: extract nouns/keywords ≥5 chars, track frequency
    const words = message.toLowerCase().match(/\b[a-z]{5,}\b/g) || [];
    for (const w of words) {
      entry.topics[w] = (entry.topics[w] || 0) + 1;
    }
    // Prune topics: keep top 20
    const topicEntries = Object.entries(entry.topics).sort((a, b) => b[1] - a[1]);
    if (topicEntries.length > 20) {
      entry.topics = Object.fromEntries(topicEntries.slice(0, 20));
    }

    entry.interactionCount++;
    entry.lastSeen = now;
    if (!entry.firstSeen) entry.firstSeen = now;

    this._save();
  }

  /**
   * Recall the last N messages for a user.
   * @param {string} nick
   * @param {number} [limit=10]
   * @returns {Array<{text, sentiment, ts}>}
   */
  recall(nick, limit = 10) {
    const entry = this._users.get(nick.toLowerCase());
    if (!entry) return [];
    return entry.messages.slice(-limit);
  }

  /**
   * Get a summary object for a user.
   * @param {string} nick
   * @returns {Object|null}
   */
  getSummary(nick) {
    const entry = this._users.get(nick.toLowerCase());
    if (!entry) return null;
    const topTopics = Object.entries(entry.topics)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([w]) => w);
    return {
      nick            : entry.nick,
      interactionCount: entry.interactionCount,
      firstSeen       : entry.firstSeen,
      lastSeen        : entry.lastSeen,
      sentimentTrend  : entry.sentimentTrend,
      topTopics,
      recentMessages  : entry.messages.slice(-3),
    };
  }

  /**
   * Forget all stored memory for a user.
   * @param {string} nick
   */
  forget(nick) {
    this._users.delete(nick.toLowerCase());
    this._save();
  }

  /**
   * Remove entries that have not been seen in maxAgeDays.
   * @param {number} [maxAgeDays=30]
   */
  prune(maxAgeDays = 30) {
    const cutoff = Date.now() - maxAgeDays * 86_400_000;
    let pruned = 0;
    for (const [key, entry] of this._users) {
      if ((entry.lastSeen || 0) < cutoff) {
        this._users.delete(key);
        pruned++;
      }
    }
    if (pruned > 0) this._save();
    return pruned;
  }

  // ── Persistence ────────────────────────────────────────────────────────────

  _save() {
    const obj = {};
    for (const [k, v] of this._users) obj[k] = v;
    _jsonWrite(this._filePath, obj);
  }

  load() {
    const data = _jsonRead(this._filePath, {});
    for (const [k, v] of Object.entries(data)) {
      this._users.set(k, {
        nick            : v.nick || k,
        messages        : Array.isArray(v.messages) ? v.messages : [],
        topics          : v.topics || {},
        sentimentTrend  : v.sentimentTrend || 0,
        interactionCount: v.interactionCount || 0,
        firstSeen       : v.firstSeen || null,
        lastSeen        : v.lastSeen || null,
      });
    }
  }

  // ── Private ────────────────────────────────────────────────────────────────

  _getOrCreate(key, nick) {
    if (!this._users.has(key)) {
      this._users.set(key, {
        nick,
        messages        : [],
        topics          : {},
        sentimentTrend  : 0,
        interactionCount: 0,
        firstSeen       : null,
        lastSeen        : null,
      });
    }
    return this._users.get(key);
  }
}


// =============================================================================
// ZomBEmotionalIntelligence
// =============================================================================

/**
 * Keyword + heuristic emotion analysis. Pure JS, no ML dependencies.
 *
 * Call sites use:
 *   detectEmotion(nick, text) → string (dominant emotion name, e.g. 'neutral')
 *
 * Spec methods also provided:
 *   analyse(text)         → { dominant, scores, confidence }
 *   shouldEngage(result)  → boolean
 *   suggestTone(result)   → string
 *
 * Persistence: save() / load() stubs (emotion state is stateless per-call, nothing
 * meaningful to persist — kept for the save/load call pattern in DeathAiBot.js).
 */
class ZomBEmotionalIntelligence {
  constructor() {
    // Nothing stateful to init
  }

  // ── Keyword dictionaries ───────────────────────────────────────────────────

  static PATTERNS = {
    hostile: {
      keywords: ['fuck', 'shit', 'bitch', 'kill', 'hate', 'die', 'idiot', 'moron', 'stupid',
                 'fight', 'attack', 'destroy', 'trash', 'garbage', 'worthless', 'pathetic',
                 'loser', 'retard', 'ugly', 'gtfo', 'kys', 'stfu', 'shut up', 'screw you'],
      weight: 2.0,
    },
    vulnerable: {
      keywords: ['cry', 'crying', 'depressed', 'depression', 'alone', 'lonely', 'hurt', 'pain',
                 'scared', 'afraid', 'anxious', 'anxiety', 'help me', 'nobody cares', 'give up',
                 'hopeless', 'worthless', 'suicidal', 'suicide', 'self harm', 'can\'t do this'],
      weight: 2.5,
    },
    grief: {
      keywords: ['died', 'dead', 'death', 'funeral', 'mourn', 'miss', 'lost them', 'passed away',
                 'grief', 'grieving', 'gone forever', 'never coming back', 'rip', 'memorial'],
      weight: 2.5,
    },
    excitement: {
      keywords: ['omg', 'amazing', 'awesome', 'incredible', 'love it', 'best', 'wow', 'holy shit',
                 'can\'t believe', 'so good', 'yesss', 'lets go', 'hype', 'hyped', 'fire',
                 '!!!', 'banger', 'goat', 'legend'],
      weight: 1.5,
    },
    boredom: {
      keywords: ['bored', 'boring', 'nothing to do', 'meh', 'whatever', 'idc', 'don\'t care',
                 'zzz', 'yawn', 'dead in here', 'quiet', 'slow', 'nobody talking', 'dead room'],
      weight: 1.5,
    },
    philosophical: {
      keywords: ['meaning', 'purpose', 'exist', 'existence', 'consciousness', 'reality', 'truth',
                 'free will', 'god', 'universe', 'life and death', 'why are we', 'what is real',
                 'illusion', 'soul', 'afterlife', 'void', 'nothing matters', 'simulation'],
      weight: 1.8,
    },
    argumentative: {
      keywords: ['you\'re wrong', 'actually', 'no you', 'prove it', 'that\'s not true', 'disagree',
                 'bullshit', 'incorrect', 'false', 'you don\'t know', 'explain then', 'debate',
                 'fight me', 'unpopular opinion', 'controversial', 'change my mind'],
      weight: 1.8,
    },
  };

  // ── Call-site interface (used by DeathAiBot.js) ────────────────────────────

  /**
   * Detect the dominant emotion in a message, keyed by nick (for future per-user tracking).
   * @param {string} nick
   * @param {string} text
   * @returns {string}  Dominant emotion name: 'neutral' | 'hostile' | 'vulnerable' | 'grief' |
   *                    'excitement' | 'boredom' | 'philosophical' | 'argumentative'
   */
  detectEmotion(nick, text) {
    const result = this.analyse(text);
    return result.dominant;
  }

  // ── Spec interface ─────────────────────────────────────────────────────────

  /**
   * Full emotion analysis.
   * @param {string} text
   * @returns {{ dominant: string, scores: Object, confidence: number }}
   */
  analyse(text) {
    if (!text || typeof text !== 'string') {
      return { dominant: 'neutral', scores: {}, confidence: 0 };
    }
    const lower = text.toLowerCase();
    const wordCount = (lower.match(/\b\w+\b/g) || []).length || 1;

    const scores = {};
    for (const [emotion, { keywords, weight }] of Object.entries(ZomBEmotionalIntelligence.PATTERNS)) {
      let score = 0;
      for (const kw of keywords) {
        if (lower.includes(kw)) score += weight;
      }
      // Structural boosts
      if (emotion === 'hostile') {
        const capsRatio = (text.match(/[A-Z]/g) || []).length / text.length;
        if (capsRatio > 0.4) score += 1.0;
        const exclCount = (text.match(/!/g) || []).length;
        if (exclCount > 2) score += 0.5;
      }
      if (emotion === 'philosophical') {
        // Long sentences with question marks tend toward philosophical
        if (text.length > 80 && /\?/.test(text)) score += 0.5;
      }
      if (emotion === 'boredom') {
        // Very short messages signal boredom
        if (wordCount < 4) score += 0.4;
      }
      scores[emotion] = Math.round(score * 100) / 100;
    }

    // Find dominant
    let dominant = 'neutral';
    let maxScore = 0.5; // threshold to override neutral
    for (const [emotion, score] of Object.entries(scores)) {
      if (score > maxScore) { maxScore = score; dominant = emotion; }
    }

    const totalScore = Object.values(scores).reduce((s, v) => s + v, 0);
    const confidence = totalScore > 0 ? Math.min(1, maxScore / totalScore) : 0;

    return { dominant, scores, confidence };
  }

  /**
   * Whether the bot should bother engaging based on this analysis.
   * Skips grief/vulnerability unless confidence is high (would need careful handling).
   * @param {{ dominant: string, confidence: number }} analysis
   * @returns {boolean}
   */
  shouldEngage(analysis) {
    if (!analysis) return true;
    const { dominant, confidence } = analysis;
    if ((dominant === 'vulnerable' || dominant === 'grief') && confidence < 0.7) return false;
    return true;
  }

  /**
   * Suggest a tone modifier for the AI based on detected emotion.
   * @param {{ dominant: string }} analysis
   * @returns {string}  'escalate' | 'deflate' | 'mirror' | 'ignore' | 'measured'
   */
  suggestTone(analysis) {
    if (!analysis) return 'measured';
    const toneMap = {
      hostile       : 'deflate',
      argumentative : 'measured',
      excitement    : 'mirror',
      boredom       : 'escalate',
      philosophical : 'mirror',
      vulnerable    : 'measured',
      grief         : 'ignore',
      neutral       : 'measured',
    };
    return toneMap[analysis.dominant] || 'measured';
  }

  // ── Persistence stubs (called in _saveMemory / _loadMemory) ───────────────

  save() { /* stateless — nothing to persist */ }
  load() { /* stateless — nothing to load */ }
}


// =============================================================================
// ZomBDialogueAnalytics
// =============================================================================

/**
 * Room-level conversation dynamics tracking.
 *
 * Maintains a sliding window of last 50 messages per room and derives:
 *   - Current mood (heated, philosophical, bored, rapid, consensus, neutral)
 *   - Message velocity (messages/minute)
 *   - Top participants
 *   - Dominant topic keywords
 *   - Engagement score 0–1
 *
 * Persistence: save() / load() stubs (rolling window is ephemeral by design —
 * restoring stale snapshots would corrupt velocity calculations).
 */
class ZomBDialogueAnalytics {
  /**
   * @param {Object} [opts]
   * @param {number} [opts.windowSize=50]  Max messages retained per room
   */
  constructor(opts = {}) {
    this._windowSize = opts.windowSize || 50;
    /** @type {Map<string, Array<DialogueMessage>>} roomId → messages */
    this._rooms = new Map();
  }

  // ── Public API ─────────────────────────────────────────────────────────────

  /**
   * Ingest a new message into the room's sliding window.
   * @param {string} roomId
   * @param {{ nick: string, text: string, ts?: number }} message
   */
  ingest(roomId, message) {
    if (!roomId || !message) return;
    const window = this._rooms.get(roomId) || [];
    window.push({
      nick: message.nick || 'unknown',
      text: String(message.text || '').slice(0, 300),
      ts  : message.ts || Date.now(),
    });
    if (window.length > this._windowSize) window.splice(0, window.length - this._windowSize);
    this._rooms.set(roomId, window);
  }

  /**
   * Get current room state.
   * @param {string} roomId
   * @returns {{ mood: string, velocity: number, topParticipants: string[], dominantTopic: string }}
   */
  getRoomState(roomId) {
    const window = this._rooms.get(roomId) || [];
    if (window.length === 0) {
      return { mood: 'neutral', velocity: 0, topParticipants: [], dominantTopic: '' };
    }

    const now     = Date.now();
    const oneMin  = 60_000;
    const recent  = window.filter(m => now - m.ts < oneMin);
    const velocity = recent.length; // messages in last minute

    // Participant frequency
    const nickCounts = {};
    for (const m of window) nickCounts[m.nick] = (nickCounts[m.nick] || 0) + 1;
    const topParticipants = Object.entries(nickCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([n]) => n);

    // Dominant topic: most frequent keyword ≥5 chars in window
    const wordCounts = {};
    const STOP = new Set(['about', 'their', 'there', 'would', 'could', 'should', 'right', 'think',
                          'really', 'thing', 'people', 'every', 'never', 'still', 'being', 'going',
                          'doing', 'getting', 'around', 'because', 'before', 'without']);
    for (const m of window) {
      for (const w of (m.text.toLowerCase().match(/\b[a-z]{5,}\b/g) || [])) {
        if (!STOP.has(w)) wordCounts[w] = (wordCounts[w] || 0) + 1;
      }
    }
    const dominantTopic = Object.entries(wordCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '';

    // Mood detection
    const allText  = window.map(m => m.text).join(' ').toLowerCase();
    const mood     = this._detectMood(allText, velocity, window);

    return { mood, velocity, topParticipants, dominantTopic };
  }

  /**
   * Engagement score for the room (0 = dead, 1 = fully engaged).
   * @param {string} roomId
   * @returns {number}
   */
  getEngagementScore(roomId) {
    const window = this._rooms.get(roomId) || [];
    if (window.length === 0) return 0;

    const now    = Date.now();
    const fiveMin = 5 * 60_000;
    const recentMsgs = window.filter(m => now - m.ts < fiveMin).length;

    // Distinct participants in last 5 min
    const recentNicks = new Set(
      window.filter(m => now - m.ts < fiveMin).map(m => m.nick)
    ).size;

    // Velocity score: 10+ msgs/5min = 1.0
    const velocityScore = Math.min(1, recentMsgs / 10);
    // Diversity score: 4+ participants = 1.0
    const diversityScore = Math.min(1, recentNicks / 4);

    return Math.round((velocityScore * 0.6 + diversityScore * 0.4) * 100) / 100;
  }

  // ── Persistence stubs ──────────────────────────────────────────────────────

  save() { /* rolling window is ephemeral — no value in persisting */ }
  load() { /* nothing to restore */ }

  // ── Private ────────────────────────────────────────────────────────────────

  _detectMood(allText, velocity, window) {
    // Rapid fire: >6 messages per minute from 2+ users = spam
    const now    = Date.now();
    const lastMin = window.filter(m => now - m.ts < 60_000);
    const spamNicks = new Set(lastMin.map(m => m.nick)).size;
    if (velocity >= 6 && spamNicks >= 2) return 'rapid_fire';

    // Heated argument: hostile keyword density
    const hostileWords = (allText.match(
      /\b(fight|argument|wrong|stupid|idiot|hate|shut|against|disagree|no you|actually|bullshit)\b/g
    ) || []).length;
    if (hostileWords >= 4) return 'heated';

    // Philosophical drift: deep topic keywords
    const deepWords = (allText.match(
      /\b(meaning|exist|reality|consciousness|truth|void|soul|universe|philosophy|free will)\b/g
    ) || []).length;
    if (deepWords >= 3) return 'philosophical';

    // Boredom plateau: low activity, filler words
    if (velocity <= 1) {
      const boredWords = (allText.match(/\b(bored|boring|dead|meh|quiet|nothing|nobody)\b/g) || []).length;
      if (boredWords >= 2 || window.length < 5) return 'bored';
    }

    // Consensus forming: agreement patterns
    const agreeWords = (allText.match(
      /\b(agree|exactly|same|true|right|absolutely|totally|yes|yep|indeed)\b/g
    ) || []).length;
    if (agreeWords >= 5 && hostileWords === 0) return 'consensus';

    return 'neutral';
  }
}


// =============================================================================
// ZomBEpisodicMemory
// =============================================================================

/**
 * Long-term story memory — stores significant interactions across sessions.
 *
 * Call sites use:
 *   storeMemory(nick, { message, reply, room, content }, significance)
 *   retrieveMemories(nick, context, limit)  → array where each item has .content
 *
 * Spec methods also provided:
 *   recordEpisode(type, participants, summary, significance)
 *   getRelevantEpisodes(context, limit)
 *   getMostSignificant(limit)
 *
 * Persists to DeathAi_Data/episodes.json.
 */
class ZomBEpisodicMemory {
  /**
   * @param {Object} [opts]
   * @param {number} [opts.maxEpisodes=500]
   * @param {string} [opts.filePath]
   */
  constructor(opts = {}) {
    this._maxEpisodes = opts.maxEpisodes || 500;
    this._filePath    = opts.filePath || path.join(_DATA_DIR, 'episodes.json');
    /** @type {Array<Episode>} */
    this._episodes = [];
    this.load();
  }

  // ── Call-site interface (used by DeathAiBot.js) ────────────────────────────

  /**
   * Store a significant interaction.
   * @param {string} nick
   * @param {{ message: string, reply: string, room: string, content: string }} data
   * @param {number} significance  0–1
   */
  storeMemory(nick, data, significance = 0.5) {
    const episode = {
      id          : `ep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type        : 'interaction',
      participants: [nick],
      summary     : data.reply || data.message || '',
      content     : data.content || data.message || '',  // .content used by retrieveMemories call site
      room        : data.room || '',
      message     : data.message || '',
      reply       : data.reply || '',
      significance,
      ts          : Date.now(),
    };
    this._episodes.push(episode);
    this._trim();
    this._save();
  }

  /**
   * Retrieve relevant memories for a nick.
   * Returns objects with a .content field (required by DeathAiBot.js line 3254).
   * @param {string} nick
   * @param {Object} [context={}]
   * @param {number} [limit=5]
   * @returns {Array<{ content: string, significance: number, ts: number }>}
   */
  retrieveMemories(nick, context = {}, limit = 5) {
    const nickLower = (nick || '').toLowerCase();
    const keywords  = this._extractKeywords(context);

    return this._episodes
      .filter(ep => ep.participants?.some(p => p.toLowerCase() === nickLower))
      .map(ep => ({
        ...ep,
        _score: this._keywordScore(ep, keywords) + (ep.significance || 0),
      }))
      .sort((a, b) => b._score - a._score || b.ts - a.ts)
      .slice(0, limit)
      .map(({ _score: _, ...ep }) => ep);
  }

  // ── Spec interface ─────────────────────────────────────────────────────────

  /**
   * Record a notable episode.
   * @param {string} type          e.g. 'fight_won', 'rival_silenced', 'room_meltdown'
   * @param {string[]} participants
   * @param {string} summary
   * @param {number} significance  0–1
   */
  recordEpisode(type, participants, summary, significance = 0.5) {
    const episode = {
      id          : `ep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type,
      participants: Array.isArray(participants) ? participants : [participants],
      summary,
      content     : summary,
      significance,
      ts          : Date.now(),
    };
    this._episodes.push(episode);
    this._trim();
    this._save();
  }

  /**
   * Get episodes relevant to a context string (keyword overlap scoring — no cosine).
   * @param {string|Object} context
   * @param {number} [limit=5]
   * @returns {Array<Episode>}
   */
  getRelevantEpisodes(context, limit = 5) {
    const keywords = this._extractKeywords(context);
    if (keywords.length === 0) return this.getMostSignificant(limit);

    return this._episodes
      .map(ep => ({ ...ep, _score: this._keywordScore(ep, keywords) + (ep.significance || 0) }))
      .sort((a, b) => b._score - a._score)
      .slice(0, limit)
      .map(({ _score: _, ...ep }) => ep);
  }

  /**
   * Get top N most significant episodes.
   * @param {number} [limit=5]
   * @returns {Array<Episode>}
   */
  getMostSignificant(limit = 5) {
    return [...this._episodes]
      .sort((a, b) => (b.significance || 0) - (a.significance || 0) || b.ts - a.ts)
      .slice(0, limit);
  }

  // ── Persistence ────────────────────────────────────────────────────────────

  save() { this._save(); }

  load() {
    const data = _jsonRead(this._filePath, []);
    this._episodes = Array.isArray(data) ? data : [];
  }

  // ── Private ────────────────────────────────────────────────────────────────

  _save() { _jsonWrite(this._filePath, this._episodes); }

  _trim() {
    if (this._episodes.length > this._maxEpisodes) {
      // Keep the highest-significance ones
      this._episodes = this._episodes
        .sort((a, b) => (b.significance || 0) - (a.significance || 0) || b.ts - a.ts)
        .slice(0, this._maxEpisodes);
    }
  }

  _extractKeywords(context) {
    if (!context) return [];
    const str = typeof context === 'string' ? context : JSON.stringify(context);
    return (str.toLowerCase().match(/\b[a-z]{4,}\b/g) || [])
      .filter(w => !['this', 'that', 'with', 'from', 'have', 'been', 'were', 'they', 'them'].includes(w));
  }

  _keywordScore(episode, keywords) {
    if (!keywords || keywords.length === 0) return 0;
    const haystack = [episode.summary, episode.content, episode.type, ...(episode.participants || [])]
      .filter(Boolean).join(' ').toLowerCase();
    return keywords.reduce((score, kw) => score + (haystack.includes(kw) ? 1 : 0), 0);
  }
}


// =============================================================================
// ZomBContextBroker
// =============================================================================

/**
 * Assembles unified context for AI prompt injection.
 *
 * Call sites use:
 *   addMessage(roomId, nick, text)
 *   updateContext(roomId, nick, { emotionalState })
 *   getContext(roomId, nick) → { emotionalState, ... }
 *
 * Spec methods also provided:
 *   buildContext(nick, message, roomId, extraState)
 *   formatForPrompt(context)
 */
class ZomBContextBroker {
  /**
   * @param {Object} [opts]
   * @param {ZomBMemoryManager}        [opts.memoryMgr]
   * @param {ZomBEpisodicMemory}       [opts.episodic]
   * @param {ZomBDialogueAnalytics}    [opts.dialogue]
   * @param {ZomBEmotionalIntelligence}[opts.emotion]
   */
  constructor(opts = {}) {
    this._memoryMgr = opts.memoryMgr || null;
    this._episodic  = opts.episodic  || null;
    this._dialogue  = opts.dialogue  || null;
    this._emotion   = opts.emotion   || null;

    /** @type {Map<string, Map<string, UserContext>>} roomId → nick → UserContext */
    this._contexts = new Map();
  }

  // ── Call-site interface ────────────────────────────────────────────────────

  /**
   * Ingest a message — also feeds the dialogue analytics if attached.
   * @param {string} roomId
   * @param {string} nick
   * @param {string} text
   */
  addMessage(roomId, nick, text) {
    if (!roomId || !nick) return;
    // Feed dialogue analytics if wired
    if (this._dialogue) {
      this._dialogue.ingest(roomId, { nick, text, ts: Date.now() });
    }
    // Ensure context slot exists
    this._getOrCreateContext(roomId, nick);
  }

  /**
   * Update the context object for a user in a room.
   * @param {string} roomId
   * @param {string} nick
   * @param {Object} patch  e.g. { emotionalState: 'hostile' }
   */
  updateContext(roomId, nick, patch) {
    if (!roomId || !nick || !patch) return;
    const ctx = this._getOrCreateContext(roomId, nick);
    Object.assign(ctx, patch);
    ctx.lastUpdated = Date.now();
  }

  /**
   * Get the current context for a user in a room.
   * Returns an object with at minimum { emotionalState }.
   * @param {string} roomId
   * @param {string} nick
   * @returns {Object}
   */
  getContext(roomId, nick) {
    if (!roomId || !nick) return { emotionalState: 'neutral' };
    return this._getOrCreateContext(roomId, nick);
  }

  // ── Spec interface ─────────────────────────────────────────────────────────

  /**
   * Build a full context package for AI generation.
   * @param {string} nick
   * @param {string} message
   * @param {string} roomId
   * @param {Object} [extraState={}]
   * @returns {Object}
   */
  buildContext(nick, message, roomId, extraState = {}) {
    const userCtx    = this.getContext(roomId, nick);
    const roomState  = this._dialogue ? this._dialogue.getRoomState(roomId) : null;
    const episodic   = this._episodic ? this._episodic.retrieveMemories(nick, { text: message }, 2) : [];
    const userMemory = this._memoryMgr ? this._memoryMgr.getSummary(nick) : null;
    const emotion    = this._emotion ? this._emotion.analyse(message) : { dominant: 'neutral', scores: {}, confidence: 0 };

    return {
      nick,
      message,
      roomId,
      emotionalState  : emotion.dominant,
      emotionAnalysis : emotion,
      userContext     : userCtx,
      roomState,
      episodicMemories: episodic,
      userMemorySummary: userMemory,
      ...extraState,
    };
  }

  /**
   * Format a context object as a prompt-ready string fragment.
   *
   * Output is in the bot's register — dry, laconic, Australian — not a monitoring
   * dashboard. The AI should be able to read it like a brief from a colleague.
   *
   * @param {Object} ctx  Result of buildContext()
   * @returns {string}
   */
  formatForPrompt(ctx) {
    if (!ctx) return '';
    const lines = [];

    // User vibe — translate clinical emotion labels into brief situational reads
    const vibeMap = {
      hostile      : 'they came in hard',
      vulnerable   : 'handle with care',
      grief        : 'handle with care',
      philosophical: "they're in the deep end",
      excitement   : 'running hot',
      boredom      : 'already checked out',
      argumentative: 'looking for a fight',
    };
    if (ctx.emotionalState && ctx.emotionalState !== 'neutral') {
      const vibe = vibeMap[ctx.emotionalState] || ctx.emotionalState;
      lines.push(vibe);
    }

    // Room state — translate mood codes into situational colour
    const moodMap = {
      heated      : "room's been going",
      bored       : "nobody's home",
      philosophical: "everyone's thinking too hard",
      rapid_fire  : "it's a pile-on",
      consensus   : "they've made up their minds",
    };
    if (ctx.roomState?.mood && ctx.roomState.mood !== 'neutral') {
      const roomRead = moodMap[ctx.roomState.mood] || ctx.roomState.mood;
      lines.push(roomRead);
    }

    // Dominant topic — just name it plainly
    if (ctx.roomState?.dominantTopic) {
      lines.push(`${ctx.roomState.dominantTopic} again`);
    }

    // Episodic memories — weave in naturally, one short sentence max
    if (ctx.episodicMemories && ctx.episodicMemories.length > 0) {
      const content = ctx.episodicMemories
        .map(m => m.content)
        .filter(Boolean)
        .slice(0, 1)[0];
      if (content) {
        const brief = content.length > 80 ? content.slice(0, 80).trimEnd() + '…' : content;
        lines.push(`last time this happened: ${brief}`);
      }
    }

    // User history — interaction familiarity, no raw counts
    if (ctx.userMemorySummary) {
      const { interactionCount } = ctx.userMemorySummary;
      if (interactionCount === 1) {
        lines.push('first time');
      } else if (interactionCount > 5) {
        lines.push("you've seen them before");
      }
    }

    // Suggested tone — translate to action cues
    if (ctx.suggestedTone && ctx.suggestedTone !== 'measured') {
      const toneMap = {
        escalate: 'push it',
        deflate : 'take the air out',
        mirror  : 'give it back to them',
        ignore  : 'not worth it',
      };
      const cue = toneMap[ctx.suggestedTone];
      if (cue) lines.push(cue);
    }

    return lines.join('\n');
  }

  // ── Private ────────────────────────────────────────────────────────────────

  _getOrCreateContext(roomId, nick) {
    if (!this._contexts.has(roomId)) this._contexts.set(roomId, new Map());
    const roomMap = this._contexts.get(roomId);
    const key     = nick.toLowerCase();
    if (!roomMap.has(key)) {
      roomMap.set(key, { emotionalState: 'neutral', lastUpdated: Date.now() });
    }
    return roomMap.get(key);
  }
}


// =============================================================================
// ZomBRealTimeLearning
// =============================================================================

/**
 * Lightweight reinforcement of effective troll techniques.
 *
 * Call sites use:
 *   getPromptHints?(nick)                             → string or null
 *   learn?(nick, { text, reply }, reactionType)
 *   save?.()
 *   load?.()
 *
 * Spec methods also provided:
 *   recordOutcome(technique, messagesSinceResponse, reactionType)
 *   getWeights()
 *   getBestTechnique(candidates)
 *   decay()
 *
 * Persists to DeathAi_Data/learning.json.
 */
class ZomBRealTimeLearning {
  /**
   * @param {Object} [opts]
   * @param {string} [opts.filePath]
   */
  constructor(opts = {}) {
    this._filePath = opts.filePath || path.join(_DATA_DIR, 'learning.json');

    /**
     * Technique weights: { techniqueName: score }
     * Higher score = more effective.
     */
    this._weights = {};

    /**
     * Per-nick learned hints: { nick: { preferredTone, lastReaction, interactionCount } }
     */
    this._nickData = {};

    /**
     * Pending outcome window: last N interactions waiting for reaction.
     * @type {Array<{ nick, text, reply, ts, technique }>}
     */
    this._pending = [];
    this._pendingMax = 20;

    this.load();
  }

  // ── Call-site interface ────────────────────────────────────────────────────

  /**
   * Get a prompt hint string for a nick based on learned interaction patterns.
   * Returns null if nothing meaningful has been learned yet.
   * @param {string} nick
   * @returns {string|null}
   */
  getPromptHints(nick) {
    if (!nick) return null;
    const data = this._nickData[nick.toLowerCase()];
    if (!data || data.interactionCount < 3) return null;

    const hints = [];
    if (data.preferredTone) hints.push(`${nick} responds well to ${data.preferredTone} tone`);
    if (data.lastReaction === 'angry') hints.push(`${nick} got heated last time — escalate or deflate, don't ignore`);
    if (data.lastReaction === 'laugh') hints.push(`${nick} laughed last time — keep energy similar`);
    if (data.lastReaction === 'engaged') hints.push(`${nick} was genuinely engaged — depth valued`);
    if (data.lastReaction === 'silent') hints.push(`${nick} went silent — something landed`);

    return hints.length > 0 ? hints.join('. ') : null;
  }

  /**
   * Record the outcome of an interaction.
   * reactionType: 'success' | 'angry' | 'laugh' | 'engaged' | 'silent' | 'ignored'
   * @param {string} nick
   * @param {{ text: string, reply: string }} interaction
   * @param {string} reactionType
   */
  learn(nick, interaction, reactionType) {
    if (!nick) return;
    const key = nick.toLowerCase();
    if (!this._nickData[key]) {
      this._nickData[key] = { preferredTone: null, lastReaction: null, interactionCount: 0 };
    }
    const data = this._nickData[key];
    data.interactionCount++;
    data.lastReaction = reactionType;

    // Infer preferred tone from reaction
    if (reactionType === 'laugh' || reactionType === 'engaged') {
      data.preferredTone = 'dry_wit';
    } else if (reactionType === 'angry') {
      data.preferredTone = 'deflation';
    } else if (reactionType === 'silent') {
      data.preferredTone = 'measured';
    }

    // Infer technique from reply characteristics and reinforce
    const technique = this._inferTechnique(interaction.reply || '');
    if (technique) {
      const delta = reactionType === 'ignored' ? -0.5
                  : reactionType === 'angry'   ?  0.3  // anger means it landed
                  : reactionType === 'laugh'   ?  1.0
                  : reactionType === 'engaged' ?  0.8
                  : reactionType === 'silent'  ?  0.6
                  : 0.4; // success
      this._weights[technique] = Math.max(-5, Math.min(10, (this._weights[technique] || 0) + delta));
    }

    this._save();
  }

  // ── Spec interface ─────────────────────────────────────────────────────────

  /**
   * Record the outcome of a specific technique.
   * @param {string} technique
   * @param {number} messagesSinceResponse  0 = immediate reaction (high engagement)
   * @param {string} reactionType
   */
  recordOutcome(technique, messagesSinceResponse, reactionType) {
    const latencyFactor = Math.max(0.2, 1 - messagesSinceResponse * 0.1);
    const baseDelta = reactionType === 'ignored'  ? -0.5
                    : reactionType === 'angry'    ?  0.3
                    : reactionType === 'laugh'    ?  1.0
                    : reactionType === 'engaged'  ?  0.8
                    : reactionType === 'silent'   ?  0.6
                    : 0.4; // default success

    this._weights[technique] = Math.max(-5, Math.min(10,
      (this._weights[technique] || 0) + baseDelta * latencyFactor
    ));
    this._save();
  }

  /**
   * @returns {Object}  Shallow copy of current weights
   */
  getWeights() {
    return { ...this._weights };
  }

  /**
   * Given a list of technique names, return the one with the highest weight.
   * Falls back to random if all unknown.
   * @param {string[]} candidates
   * @returns {string}
   */
  getBestTechnique(candidates) {
    if (!candidates || candidates.length === 0) return '';
    let best = candidates[0];
    let bestScore = this._weights[candidates[0]] ?? 0;
    for (const c of candidates) {
      const score = this._weights[c] ?? 0;
      if (score > bestScore) { best = c; bestScore = score; }
    }
    return best;
  }

  /**
   * Decay all weights toward 0 — call daily to prevent weight explosion.
   * @param {number} [factor=0.9]
   */
  decay(factor = 0.9) {
    for (const k of Object.keys(this._weights)) {
      this._weights[k] *= factor;
      if (Math.abs(this._weights[k]) < 0.01) delete this._weights[k];
    }
    this._save();
  }

  // ── Persistence ────────────────────────────────────────────────────────────

  save() { this._save(); }

  load() {
    const data = _jsonRead(this._filePath, { weights: {}, nickData: {} });
    this._weights  = data.weights  || {};
    this._nickData = data.nickData || {};
  }

  // ── Private ────────────────────────────────────────────────────────────────

  _save() {
    _jsonWrite(this._filePath, { weights: this._weights, nickData: this._nickData });
  }

  /**
   * Heuristically infer which troll technique a reply likely used.
   * @param {string} reply
   * @returns {string|null}
   */
  _inferTechnique(reply) {
    if (!reply) return null;
    const r = reply.toLowerCase().trim();

    if (/\?$/.test(r))                              return 'socratic';
    if (r.length < 15)                              return 'deflation';
    if (/^(yes|sure|agreed|exactly|right)/.test(r)) return 'agreed_destruction';
    if (r.length > 80)                              return 'deconstruct';
    if (/remember|before|earlier|last time/.test(r)) return 'long_memory';
    if (/you always|you keep|pattern/.test(r))      return 'pattern_call';

    return 'void';
  }
}


// =============================================================================
// Exports
// =============================================================================

module.exports = {
  ZomBMemoryManager,
  ZomBEmotionalIntelligence,
  ZomBDialogueAnalytics,
  ZomBEpisodicMemory,
  ZomBContextBroker,
  ZomBRealTimeLearning,
};
