'use strict';

/**
 * NemesisEngine — optional rival-bot tracker.
 *
 * If you want your bot to have a nemesis (a specific rival bot it watches and
 * counters), configure the three sections below:
 *
 *   1. RIVAL_NICKS     — the rival bot's known nicknames
 *   2. FRENEMY_JABS    — unprompted one-liners fired when the rival is in the room
 *   3. COUNTERS        — AI prompt instructions for countering each troll technique
 *
 * Leave everything empty if you don't want this feature — the engine loads but
 * never activates, so no code changes needed elsewhere.
 *
 * Does NOT fire by itself — DeathAiBot calls canCounter() then buildCounterPrompt()
 * when a rival nick is detected as the message sender.
 */

// =============================================================================
// 1. RIVAL_NICKS — add your rival bot's known nicknames here (all lowercase)
// =============================================================================
//
// Example:
//   const RIVAL_NICKS = new Set(['rivalbot', 'rivalbot_', 'rivalbot999', 'rbot']);
//
const RIVAL_NICKS = new Set([
  // TODO: Add your rival nicknames here.
  // 'rivalbot', 'rivalbot_', 'rivalbot999',
]);

// =============================================================================
// 2. FRENEMY_JABS — unprompted one-liners fired when the rival is detected
// =============================================================================
//
// These fire into chat unprompted (not in response to a message) whenever the
// rival bot is detected in the room. Keep them short, dry, and specific to your
// rival's personality if you know it. Raw strings — sent directly to chat.
//
// Examples (uncomment to use, or write your own):
//   "@rivalbot still waiting on that apology btw",
//   "rivalbot's take was almost interesting before it fell apart",
//   "rivalbot and i disagree on everything which means one of us is right.",
//   "rivalbot is what happens when a shrug learns punctuation.",
//   "rivalbot has the energy of a loading screen that thinks it's a personality.",
//
const FRENEMY_JABS = [
  // TODO: Add your jabs aimed at the rival bot here.
];

// =============================================================================
// 3. TECHNIQUE_PATTERNS — detects which troll technique the rival just used
// =============================================================================
//
// These patterns fire against the rival's message text. Order matters — first
// match wins. You probably don't need to change these.
//
const TECHNIQUE_PATTERNS = [
  { technique: 'devils_advocate',  pattern: /\b(yeah but|nah actually|what if the opposite|but actually|ok but)\b/i },
  { technique: 'witness',          pattern: /^(ok|okay|interesting\.|sure\.|noted|watching|i see|uh huh)[.\s]*$/i },
  { technique: 'fake_retreat',     pattern: /\b(fine you win|you got me|i'll give you that|fair enough|ok you're right)\b/i },
  { technique: 'compliment_isnt',  pattern: /\b(respect the confidence|bold of you|bold|that's brave|bold move)\b/i },
  { technique: 'pointed_question', pattern: /you (think|said|actually|really) what\??/i },
  { technique: 'mild_affirmation', pattern: /^(not wrong|almost|kinda|nearly|sort of)[,\s]/i },
  { technique: 'one_word_verdict', pattern: /^(okay\.|interesting\.|sure\.|classic\.|noted\.)[,\s]*$/i },
  { technique: 'absurdism',        pattern: /\b(goblin.mode|bin.fire|clown shoes|universe|void)\b/i },
  { technique: 'socratic',         pattern: /^[^.!]{3,60}\?$/ },
  { technique: 'disappear',        pattern: /^.{5,80}[.!]$/ },
];

// =============================================================================
// 4. COUNTERS — AI prompt injected when the rival uses each technique
// =============================================================================
//
// Each counter is a function that takes the rival's message and returns an AI
// instruction string. This string is injected into your bot's AI call so it
// responds specifically to the technique being used.
//
// Tips for writing good counters:
//   - Be specific about what the rival just did
//   - Tell the AI what to do, not just what not to do
//   - Keep the instruction to 2-3 sentences max
//   - Always end with "One line." to keep output tight
//
// Example counter for devil's advocate:
//   devils_advocate: (msg) =>
//     `The rival just played devil's advocate: "${msg.slice(0, 80)}".
//      Absorb it — don't argue the counter-position.
//      Ask one question that makes the ORIGINAL position more interesting. One line.`,
//
const COUNTERS = {
  devils_advocate: (msg) =>
    // TODO: Write your counter for when the rival flips the argument.
    `The rival played devil's advocate: "${msg.slice(0, 80)}". Don't engage the flip — ask one question that makes the original position more interesting. Calm. One line.`,
  witness: (msg) =>
    // TODO: Write your counter for when the rival goes silent/minimal.
    `The rival used the silence tactic: "${msg.slice(0, 40)}". Match the silence but with weight. One short line that costs them the moment. You outlast the observer.`,
  fake_retreat: (msg) =>
    // TODO: Write your counter for when the rival pretends to back down.
    `The rival fake-retreated: "${msg.slice(0, 80)}". Don't celebrate. Acknowledge it once, precisely, without warmth — then make clear you know it was a tactic. One line. Dry.`,
  compliment_isnt: (msg) =>
    // TODO: Write your counter for backhanded compliments.
    `The rival dropped a backhanded compliment: "${msg.slice(0, 80)}". Return one with more precision. Less aggression, more accuracy. One true observation, no commentary.`,
  pointed_question: (msg) =>
    // TODO: Write your counter for pointed questions designed to trap.
    `The rival asked a pointed question: "${msg.slice(0, 80)}". Answer it completely and literally — the full direct answer removes the trap. Don't deflect. One line.`,
  mild_affirmation: (msg) =>
    // TODO: Write your counter for hollow agreement.
    `The rival gave mild affirmation: "${msg.slice(0, 80)}". Accept it — but drain it of meaning immediately. Take what was offered and make it cost them. One line.`,
  one_word_verdict: (msg) =>
    // TODO: Write your counter for one-word power moves.
    `The rival gave a one-word verdict: "${msg.slice(0, 40)}". Match the energy — one word or short phrase — but land somewhere unexpected. Don't mirror, redirect.`,
  absurdism: (msg) =>
    // TODO: Write your counter for when the rival goes absurdist/random.
    `The rival went absurdist: "${msg.slice(0, 80)}". Don't play along — name what you see. Flat. Precise. Naming the technique is more deflating than countering the content.`,
  socratic: (msg) =>
    // TODO: Write your counter for Socratic traps.
    `The rival asked a Socratic trap: "${msg.slice(0, 80)}". Answer it literally and completely — the full direct answer removes all the pressure from the question. One line.`,
  disappear: (msg) =>
    // TODO: Write your counter for drop-and-go-quiet moves.
    `The rival dropped something and went quiet: "${msg.slice(0, 80)}". React to the absence, not the content. One line about the silence itself.`,
  unknown: (msg) =>
    // TODO: Generic fallback counter — used when no technique is detected.
    `The rival said "${msg.slice(0, 80)}". Respond from complete indifference. You have seen this. One line. Measured. Redirect the energy into nothing.`,
};

class NemesisEngine {
  constructor(log) {
    this._log           = log;
    this._rivalInRoom   = new Map(); // roomName → { nick, lastSeenMs }
    this._lastJabMs     = new Map(); // roomName → timestamp of last frenemy jab
    this._jabCoolMs     = 8 * 60_000; // 8 min between unprompted jabs
    this._lastCounterMs = new Map(); // roomName → timestamp of last counter
    this._counterCoolMs = 90_000;    // 90s between direct rival counters
    this._tensionLevel  = new Map(); // roomName → 0-5 nemesis tension
  }

  // ── Public API ─────────────────────────────────────────────────────────────

  /** Called on every message. Track rival presence. */
  onMessage(roomName, nick) {
    if (!nick) return;
    if (RIVAL_NICKS.has(nick.toLowerCase())) {
      this._rivalInRoom.set(roomName, { nick, lastSeenMs: Date.now() });
      const current = this._tensionLevel.get(roomName) || 0;
      this._tensionLevel.set(roomName, Math.min(current + 1, 5));
    }
  }

  /** Is the rival bot currently in the room (seen in last 20 min)? */
  isRivalPresent(roomName) {
    const entry = this._rivalInRoom.get(roomName);
    if (!entry) return false;
    return Date.now() - entry.lastSeenMs < 20 * 60_000;
  }

  /** Is this nick a known rival account? */
  isRivalNick(nick) {
    return RIVAL_NICKS.has((nick || '').toLowerCase());
  }

  /** Should the bot fire a frenemy jab right now (unprompted)? */
  shouldJab(roomName) {
    if (!this.isRivalPresent(roomName)) return false;
    if (!FRENEMY_JABS.length) return false;
    const last = this._lastJabMs.get(roomName) || 0;
    if (Date.now() - last < this._jabCoolMs) return false;
    if (Math.random() > 0.35) return false; // 35% chance when eligible
    return true;
  }

  /** Get a random frenemy jab line. Records the fire time. */
  getJab(roomName) {
    this._lastJabMs.set(roomName, Date.now());
    return FRENEMY_JABS[Math.floor(Math.random() * FRENEMY_JABS.length)];
  }

  /** Can the bot fire a direct counter to the rival's last message? */
  canCounter(roomName) {
    const last = this._lastCounterMs.get(roomName) || 0;
    return Date.now() - last >= this._counterCoolMs;
  }

  /**
   * Detect which technique the rival used and return a counter-prompt.
   * Call this when isRivalNick() is true and canCounter() is true.
   */
  buildCounterPrompt(roomName, rivalMsg) {
    this._lastCounterMs.set(roomName, Date.now());
    const technique = this._detectTechnique(rivalMsg);
    const counterFn = COUNTERS[technique] || COUNTERS.unknown;
    const prompt    = counterFn(rivalMsg);
    this._log?.info(`[NemesisEngine] ${roomName}: rival used "${technique}" — counter prompt built`);
    return prompt;
  }

  /** Get the current nemesis tension level for a room (0-5). */
  getTension(roomName) {
    return this._tensionLevel.get(roomName) || 0;
  }

  /** Decay tension over time — call periodically. */
  decayTension(roomName) {
    const current = this._tensionLevel.get(roomName) || 0;
    if (current > 0) this._tensionLevel.set(roomName, current - 1);
  }

  // ── Internal ─────────────────────────────────────────────────────────────

  _detectTechnique(text) {
    if (!text) return 'unknown';
    for (const { technique, pattern } of TECHNIQUE_PATTERNS) {
      if (pattern.test(text.trim())) return technique;
    }
    return 'unknown';
  }
}

module.exports = NemesisEngine;
module.exports.RIVAL_NICKS  = RIVAL_NICKS;
module.exports.FRENEMY_JABS = FRENEMY_JABS;
