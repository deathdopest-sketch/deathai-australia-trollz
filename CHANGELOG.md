# Changelog

All notable changes to this project will be documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [1.0.0] - 2026-12-16

### Added

- **ZomB_AdvancedAI.js** — six production AI subsystem classes replacing stub implementations:
  - `ZomBMemoryManager` — per-user episodic message memory with sentiment trending and topic tracking, persisted to `memory.json`
  - `ZomBEmotionalIntelligence` — keyword and heuristic emotion analysis across seven emotion classes with structural signal boosting (caps ratio, exclamation density)
  - `ZomBDialogueAnalytics` — room-level 50-message sliding window tracking mood, velocity, top participants, and dominant topic
  - `ZomBEpisodicMemory` — long-term significant interaction storage with keyword-overlap retrieval, capped at 500 episodes, persisted to `episodes.json`
  - `ZomBContextBroker` — unified context assembly wiring all four above modules into a formatted prompt fragment per AI call
  - `ZomBRealTimeLearning` — per-technique reinforcement weights and per-nick tone learning with daily decay support, persisted to `learning.json`
- **Full personality system** — all TODO placeholders replaced with production content:
  - System prompt in `src/DeathAiBot.js`: Australian entity voice, banned phrase list, toolkit taxonomy, context-sensitive rules, bot accusation handler, owner recognition
  - Five complete personas in `src/personality/TrollPersona.js`: The Nihilist, The Socratic, The Witness, The Anarchist, The Ghost — each with a full `promptModifier`, `responseChanceMultiplier`, and `toneTags`
  - Chaos lines in `src/personality/ChaosAgent.js`: 22 deflation lines, 16 philosophical questions, divide tactic templates
- **Australian register allowlist** in `src/messaging/ResponseSanitizer.js` — legitimate Australian vernacular exempted from generic profanity and slang filters
- **Boot warnings** for un-filled configuration: `BOT_NICK` still at default, `OWNER_SECRET` not set, system prompt containing placeholder text

### Changed

- **Hardcoded factual AI rivalry claims** in system prompt replaced with in-voice contempt — the bot's position on competitors is expressed through its voice, not through false factual assertions
- **Personality drift file renamed** from `zomb_drift.json` to `deathai_drift.json` to match the project identity
- Chrome path resolution in `config/shared.js` now prefers Puppeteer's bundled Chromium on all platforms before falling back to Windows system Chrome — Docker and Linux deployments no longer require `BROWSER_PATH` to be set

### Fixed

- **UTF-8 BOM** in `package.json` removed — caused parse failures on some Linux environments
- Chrome executable path defaulted to Windows system Chrome even on Linux, preventing headless browser launch in Docker without an explicit `BROWSER_PATH` override

### Removed

- **ZomB character residue** purged from all source files: nick references, persona fragments, character-specific system prompt content, and ZomB-specific command handlers
- **Owner-specific regex patterns** removed from `ResponseSanitizer.js` — sanitizer now operates on content rules only, not identity
- Commented-out TODO sections from `TrollPersona.js`, `ChaosAgent.js`, and `NemesisEngine.js` — files now contain live content only
