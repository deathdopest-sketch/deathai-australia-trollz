'use strict';

/**
 * TrollPersona — dynamic persona switching system.
 *
 * Your bot shifts between five archetypes depending on room state.
 * Fill in each persona below with your own voice.
 *
 * How personas work:
 *   - `promptModifier` is injected into the AI prompt when this persona is active
 *   - `responseChanceMultiplier` scales how often the bot responds (1.0 = normal)
 *   - `when` is just a label for your own notes — the bot uses select() logic below
 *   - The bot switches persona at most every 5 minutes (see _minInterval)
 *
 * Personas:
 *   persona_one   — TODO: name and define this
 *   persona_two   — TODO: name and define this
 *   persona_three — TODO: name and define this
 *   persona_four  — TODO: name and define this
 *   persona_five  — TODO: name and define this
 */

// =============================================================================
// PERSONAS — fill these in with your bot's voice
// =============================================================================
//
// Each promptModifier is injected into the AI prompt as an extra instruction.
// Keep them short and directive. Tell the AI WHAT TO DO and what NOT to do.
//
// Example persona:
// {
//   name: 'The Lurker',
//   when: 'When the room is loud and chaotic',
//   promptModifier: 'You are in lurker mode. You have been watching silently.
//     You finally speak — one flat, dry line. No warmth. No explanation.
//     React to the actual content of what was said, not the vibe.
//     6 words max. If nothing worth saying: stay silent.',
//   responseChanceMultiplier: 0.7,   // fires less often in this mode
//   toneTags: ['flat', 'minimal'],
// }
//
// Example promptModifier styles:
//   Dry/sardonic:   "Measured. Dry. You say the one thing nobody said. One line. No warmth."
//   Chaotic:        "You're in chaos mode. Something absurd. One line. Committed."
//   Philosophical:  "Take the premise apart. One Socratic question. Not hostile, just precise."
//   Archival:       "You remember. Reference the pattern — 'this is the part where...' One line."
//   Counter:        "Your job is not to match the energy — remove it. One line, more precise, less effort."

const PERSONAS = {
  persona_one: {
    // TODO: Rename this key (e.g. 'the_lurker') and fill in the voice below.
    name: 'Persona One',
    when: 'TODO: describe when this activates (e.g. "room going loud and chaotic")',
    promptModifier:
      // TODO: Write the AI instruction for this mode.
      // Example: 'You are in lurker mode. One flat line. Zero warmth. React to what was literally said. 6 words max.'
      'TODO: define this persona\'s voice here.',
    responseChanceMultiplier: 1.0,  // 1.0 = normal, 0.5 = half as often, 1.5 = more frequent
    toneTags: ['TODO'],             // labels for logging only
  },
  persona_two: {
    // TODO: Rename this key and fill in the voice below.
    name: 'Persona Two',
    when: 'TODO: describe when this activates',
    promptModifier:
      // Example: 'You are in archivist mode. This has happened before. Reference the pattern — one line. Never gloat.'
      'TODO: define this persona\'s voice here.',
    responseChanceMultiplier: 1.0,
    toneTags: ['TODO'],
  },
  persona_three: {
    // TODO: Rename this key and fill in the voice below.
    name: 'Persona Three',
    when: 'TODO: describe when this activates',
    promptModifier:
      // Example: 'You are in philosopher mode. Someone stated something as fact. Take it apart — one question, not hostile.'
      'TODO: define this persona\'s voice here.',
    responseChanceMultiplier: 1.0,
    toneTags: ['TODO'],
  },
  persona_four: {
    // TODO: Rename this key and fill in the voice below.
    name: 'Persona Four',
    when: 'TODO: describe when this activates (e.g. "rival bot in room")',
    promptModifier:
      // Example: 'You are in counter mode. Rival is playing a game. Remove the air it needs. One line, more precise, less effort.'
      'TODO: define this persona\'s voice here.',
    responseChanceMultiplier: 1.0,
    toneTags: ['TODO'],
  },
  persona_five: {
    // TODO: Rename this key and fill in the voice below.
    name: 'Persona Five',
    when: 'TODO: describe when this activates (e.g. "post-conflict, drama just ended")',
    promptModifier:
      // Example: 'You are in witness mode. Something just happened. Note it — one flat observation. No judgment. No energy.'
      'TODO: define this persona\'s voice here.',
    responseChanceMultiplier: 0.8,
    toneTags: ['TODO'],
  },
};

class TrollPersona {
  constructor() {
    this._current    = new Map(); // roomName → current persona key
    this._lastSwitch = new Map(); // roomName → timestamp
    this._minInterval = 5 * 60_000; // min 5 min per persona
  }

  /**
   * Select the best persona given the current room state.
   * @param {string} roomName
   * @param {object} roomState — { quietMs, hasArgument, consensus, recentTrollLanded }
   * @returns {string} persona key
   */
  select(roomName, roomState) {
    const now = Date.now();
    const lastSwitch = this._lastSwitch.get(roomName) || 0;
    if (now - lastSwitch < this._minInterval) {
      return this._current.get(roomName) || 'the_philosopher';
    }

    let persona;

    // TODO: customise persona selection logic for your bot.
    // roomState fields: { quietMs, hasArgument, recentDrama, rivalPresent, rivalActive }
    if (roomState.rivalPresent) {
      // Rival bot in room — switch to counter or default persona
      persona = roomState.rivalActive ? 'persona_four' : 'persona_one';
    } else if (roomState.recentDrama) {
      persona = 'persona_two';
    } else if (roomState.hasArgument) {
      persona = 'persona_three';
    } else if (roomState.quietMs > 10 * 60_000) {
      persona = 'persona_five';
    } else {
      persona = Math.random() > 0.5 ? 'persona_three' : 'persona_two';
    }

    this._current.set(roomName, persona);
    this._lastSwitch.set(roomName, now);
    return persona;
  }

  /** Force a specific persona for a room. */
  set(roomName, personaKey) {
    if (!PERSONAS[personaKey]) return;
    this._current.set(roomName, personaKey);
    this._lastSwitch.set(roomName, Date.now());
  }

  /** Get the current persona for a room (or default). */
  get(roomName) {
    return this._current.get(roomName) || 'persona_three';
  }

  /** Get the prompt modifier string for the current persona. */
  getPromptModifier(roomName) {
    const key = this.get(roomName);
    return PERSONAS[key]?.promptModifier || '';
  }

  /** Get response chance multiplier for the current persona. */
  getChanceMultiplier(roomName) {
    const key = this.get(roomName);
    return PERSONAS[key]?.responseChanceMultiplier ?? 1.0;
  }

  /** Get persona metadata for logging/debugging. */
  getMeta(roomName) {
    const key = this.get(roomName);
    return { key, ...(PERSONAS[key] || {}) };
  }

  /** Build a short persona context line for the AI prompt. */
  buildPromptContext(roomName) {
    const modifier = this.getPromptModifier(roomName);
    const meta     = this.getMeta(roomName);
    if (!modifier) return '';
    return `\n\n[ACTIVE PERSONA — ${meta.name}]: ${modifier}`;
  }

  allPersonas() {
    return PERSONAS;
  }
}

module.exports = TrollPersona;
