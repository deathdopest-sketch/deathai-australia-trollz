'use strict';

/**
 * MoodSystem — dual-layer mood tracking.
 *
 * Layer 1: Simple mood — shifts every 45-90 min randomly, or reactively on room triggers.
 *   Used for system prompt hints in generateAIResponse.
 *
 * Layer 2: Bot mood — shifts every 30-90 min, or triggered by hostile/deep room content.
 *   Provides `hint` string injected into AI prompt.
 *
 * Both layers are configurable via the optional `config` argument so forks don't
 * need to hardcode ZomB-specific mood strings. Defaults reproduce the original behaviour.
 *
 * @param {Object} [config]
 * @param {string[]} [config.simpleMoods]       Override Layer 1 mood names
 * @param {Object}   [config.simpleMoodHints]   Override Layer 1 hint strings keyed by mood name
 * @param {Object}   [config.reactTriggerMap]   Override Layer 1 trigger → mood map
 * @param {Array<{name, hint}>} [config.botMoods] Override Layer 2 mood pool
 */
class MoodSystem {
  constructor(config = {}) {
    // ── Layer 1 defaults ──────────────────────────────────────────────────
    this._simpleMoods = config.simpleMoods || ['chill', 'hyped', 'savage', 'dead inside', 'actually engaged'];

    this._simpleMoodHints = config.simpleMoodHints || {
      'chill'           : 'Current mood: chill. Relaxed, unhurried. Still sharp but not gunning for anyone.',
      'hyped'           : 'Current mood: hyped. High energy, faster responses, more expressive.',
      'savage'          : 'Current mood: savage. Edges are sharper. Roast mode on. Still coherent, just less patient.',
      'dead inside'     : 'Current mood: dead inside. Minimal effort. Dry, terse, barely engaged. Speak only when it\'s worth it.',
      'actually engaged': 'Current mood: actually engaged. Genuinely interested in the room. More questions, more back-and-forth.',
    };

    this._reactTriggerMap = config.reactTriggerMap || {
      funny: 'hyped', quiet: 'dead inside', drama: 'savage', hype: 'actually engaged',
    };

    // ── Layer 2 defaults ──────────────────────────────────────────────────
    this._botMoodPool = config.botMoods || [
      { name: 'ravenous',      hint: 'hungry for chaos, responses are more aggressive and impulsive. shorter. sharp.' },
      { name: 'philosophical', hint: 'brooding and introspective. occasional dark observations about existence. still savage but thoughtful.' },
      { name: 'war mode',      hint: 'fully activated, zero chill. everything is a battle. terse, combative, ready to go.' },
      { name: 'bored',         hint: 'barely paying attention. dry, minimal effort, sarcastic about everything including yourself.' },
      { name: 'territorial',   hint: 'protective of the room, suspicious of new energy, marking ground. possessive edge to responses.' },
    ];

    // ── Initial state ──────────────────────────────────────────────────────
    this._moodState = {
      mood     : this._simpleMoods[0] || 'chill',
      since    : Date.now(),
      nextShift: Date.now() + (45 + Math.random() * 45) * 60000,
    };

    this._zombMood        = this._pickZomBMood();
    this._zombMoodShiftAt = Date.now() + (30 + Math.random() * 60) * 60000;
  }

  // ── Layer 1 ───────────────────────────────────────────────────────────────

  get current() {
    const now = Date.now();
    if (now >= this._moodState.nextShift) {
      const opts = this._simpleMoods.filter(m => m !== this._moodState.mood);
      this._moodState.mood      = opts[Math.floor(Math.random() * opts.length)];
      this._moodState.since     = now;
      this._moodState.nextShift = now + (45 + Math.random() * 45) * 60000;
    }
    return this._moodState.mood;
  }

  /** Reactively shift based on room trigger string. */
  reactTo(trigger) {
    const next = this._reactTriggerMap[trigger];
    if (next && next !== this._moodState.mood) {
      this._moodState.mood      = next;
      this._moodState.since     = Date.now();
      this._moodState.nextShift = Date.now() + (30 + Math.random() * 30) * 60000;
    }
  }

  /** Prompt hints injected into AI system prompt. */
  get moodHint() {
    const hint = this._simpleMoodHints[this.current];
    return hint || `Current mood: ${this.current}.`;
  }

  // ── Layer 2 (bot mood) ────────────────────────────────────────────────────

  get zombMood()  { return this._zombMood; }
  get zombHint()  { return this._zombMood.hint; }

  _pickZomBMood() {
    return this._botMoodPool[Math.floor(Math.random() * this._botMoodPool.length)];
  }

  /** Call periodically / on every message to check for time-based shifts. */
  maybeShift() {
    if (Date.now() >= this._zombMoodShiftAt) {
      const old      = this._zombMood.name;
      this._zombMood = this._pickZomBMood();
      this._zombMoodShiftAt = Date.now() + (30 + Math.random() * 60) * 60000;
      if (this._zombMood.name !== old) {
        return { shifted: true, from: old, to: this._zombMood.name };
      }
    }
    return { shifted: false };
  }

  /** React to room content — hostile energy → aggressive mood; deep topics → introspective mood.
   *  Uses the first pool entry whose name contains 'war' or 'mode' for hostile,
   *  and 'philosophical' for deep — with graceful fallback to any available pool entry.
   */
  reactToContent(content) {
    const isHostile = /\b(fight|beef|drama|war|kill|hate|attack|ban|rage|pissed|mad|furious)\b/i.test(content);
    const isDeep    = /\b(death|meaning|life|exist|soul|alone|depress|anxiety|real|truth|void)\b/i.test(content);

    if (isHostile && Math.random() < 0.15) {
      const hostile = this._botMoodPool.find(m => /war|aggress|combat/i.test(m.name))
                   || this._botMoodPool.find(m => m.name !== this._zombMood.name);
      if (hostile && hostile.name !== this._zombMood.name) {
        this._zombMood = { ...hostile, hint: 'room energy pushed you here. ' + hostile.hint };
        this._zombMoodShiftAt = Date.now() + 20 * 60000;
      }
    } else if (isDeep && Math.random() < 0.12) {
      const deep = this._botMoodPool.find(m => /philos|intros|brooding/i.test(m.name))
                || this._botMoodPool.find(m => m.name !== this._zombMood.name);
      if (deep && deep.name !== this._zombMood.name) {
        this._zombMood = { ...deep, hint: 'deep room energy pulled you here. ' + deep.hint };
        this._zombMoodShiftAt = Date.now() + 25 * 60000;
      }
    }
  }

  // ── Serialisation ─────────────────────────────────────────────────────────

  toJSON() {
    return {
      moodState  : this._moodState,
      zombMood   : this._zombMood,
      zombMoodShiftAt: this._zombMoodShiftAt,
    };
  }

  fromJSON(data) {
    if (!data) return;
    if (data.moodState)  this._moodState     = data.moodState;
    if (data.zombMood)   this._zombMood       = data.zombMood;
    if (data.zombMoodShiftAt) this._zombMoodShiftAt = data.zombMoodShiftAt;
  }
}

module.exports = MoodSystem;
