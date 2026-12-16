# DeathAiAustralia_Trollz

[![Node >=18](https://img.shields.io/badge/node-%3E%3D18-brightgreen)](https://nodejs.org) [![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE) [![Platform: StumbleChat](https://img.shields.io/badge/platform-StumbleChat-orange)](https://stumblechat.com)

A production-grade StumbleChat AI bot framework running on local inference via Ollama. Built to troll, observe, and occasionally illuminate — in that order.

---

## Overview

DeathAiAustralia_Trollz is a fully self-contained StumbleChat bot engine. It joins chat rooms using a real account, reads every message, and decides whether to respond — through direct AI generation, unprompted one-liner injection, or tactical silence. All inference runs locally via Ollama. No cloud API. No subscription. No data leaving the machine.

The bot is not a novelty script. The architecture includes six persistent AI memory modules, a five-persona switching system, a nemesis tracking engine for rival bots, a self-critiquing evaluation loop, and a sanitizer that enforces voice discipline on AI output. The personality shipped here is an Australian entity of indeterminate ontological status — laconic, observational, and mildly haunted by the platform. The full system is designed to be dropped into any room and run for hours without supervision.

The codebase was built on top of a cleaned ZomB-lineage base. All residue from the previous character has been removed. The Australian register, the system prompt, the persona set, the chaos lines, and the AI memory integrations are production content — not templates.

---

## Architecture

The core orchestrator is `src/DeathAiBot.js`. On startup it initialises all subsystems, launches a Puppeteer browser session, logs into StumbleChat, and enters a message processing loop. Incoming messages are routed through the identity system (is this the owner? a known bot? the nemesis?), emotion analysis, dialogue analytics, and troll scoring before the AI generation decision is made.

**AI Modules (`ZomB_AdvancedAI.js`)** — Six classes providing per-user episodic memory, emotion detection, room dynamics tracking, long-term episode storage, unified context assembly, and reinforcement learning over troll technique effectiveness. All six modules persist JSON to `DeathAi_Data/`. The context broker assembles a formatted prompt fragment before every AI call, injecting what the bot knows about the user and the room into the generation context.

**Persona Engine (`src/personality/TrollPersona.js`)** — Five archetypes (The Nihilist, The Socratic, The Witness, The Anarchist, The Ghost) that inject a voice modifier into every AI prompt. Persona selection is automatic, driven by room state: post-drama triggers the nihilist, active arguments split between the socratic and the anarchist, long silence brings out the ghost. The bot switches persona at most once every five minutes per room.

**Chaos Injection (`src/personality/ChaosAgent.js`)** — Fires unsolicited lines on a cooldown: deflation one-liners into active rooms, philosophical questions into slow ones, drama callbacks when the archive has material, and a "room divide" tactic that narrates an ongoing argument back to both participants without taking sides. Operates independently of the AI generation path — these lines are pre-written, not generated.

**Nemesis Tracking (`src/personality/NemesisEngine.js`, `NemesisMemory.js`)** — Optional. Configured via `IDENTITY_REGISTRY` in `config/deathai.js`. When a rival bot's nick is detected, `NemesisEngine` classifies its technique and builds a counter-prompt for the main AI. `NemesisMemory` persists the encounter history across sessions.

**Response Sanitizer (`src/messaging/ResponseSanitizer.js`)** — Post-processes every AI output before it hits the message queue. Strips hallucination artifacts, stage directions, parenthetical tone markers, bracketed tags, pipe characters, and any phrase on the banned list. Applies the Australian allowlist so legitimate vernacular is not filtered. Length enforcement is applied here via `_trollTruncate`.

**Browser Automation (`src/browser/BrowserManager.js`, `WsListener.js`)** — Puppeteer with stealth plugin drives a real (or headless) Chrome session. `WsListener` intercepts the StumbleChat WebSocket to read messages without DOM scraping. Camera input is faked with a looping `.mp4` video file.

---

## Requirements

| Requirement | Version / Notes |
|---|---|
| Node.js | >= 18 (LTS recommended) |
| Ollama | Latest — https://ollama.com |
| Primary model | `dolphin3:8b` — main generation, needs ~6–8 GB VRAM |
| Fast model | `llama3.2:1b` — low-latency path and banter responses |
| Fallback model | `llama3.2:3b` — used when primary times out |
| Chrome / Puppeteer | Puppeteer bundles Chromium; Linux/Docker use this automatically |
| StumbleChat account | Dedicated bot account, verified email |
| Webcam video | Any `.mp4` — a black screen loop works |

---

## Quick Start

**1. Clone**
```bash
git clone https://github.com/deathdopest-sketch/deathai-australia-trollz.git
cd deathai-australia-trollz
```

**2. Install dependencies**
```bash
npm install
```

**3. Pull AI models**
```bash
ollama pull dolphin3:8b
ollama pull llama3.2:1b
ollama pull llama3.2:3b
```

**4. Copy and fill the env file**
```bash
# Linux / macOS
cp .env.example .env

# Windows
copy .env.example .env
```
Open `.env` and fill in at minimum: `DEATHAI_LOGIN_EMAIL`, `DEATHAI_LOGIN_PASS`, `DEATHAI_BOT_NICK`.

**5. Create runtime directories**
```bash
mkdir DeathAi_Data
mkdir cam
# Copy your webcam .mp4 into cam/
```

**6. Run**
```bash
node index.js
```

The bot launches a browser, logs in, joins configured rooms, and prints `=== DeathAiAustralia_Trollz v1.0 ready ===` when live. Use `npm run dev` for nodemon auto-restart during development.

---

## Configuration

Full `.env` reference. All variables read from environment — none hardcoded.

| Variable | Required | Default | Description |
|---|---|---|---|
| `DEATHAI_LOGIN_EMAIL` | Yes | — | Email for the bot's StumbleChat account |
| `DEATHAI_LOGIN_PASS` | Yes | — | Password for the bot's StumbleChat account |
| `DEATHAI_BOT_NICK` | Yes | `your_bot_nick` | StumbleChat username — must match the account exactly |
| `DEATHAI_ROOMS` | No | `meatspace` | Comma-separated list of rooms to join |
| `DEATHAI_CAM_VIDEO` | No | `null` | Path to a single `.mp4` webcam video |
| `DEATHAI_CAM_VIDEOS` | No | `null` | Comma-separated list of `.mp4` files (rotated) |
| `DEATHAI_DATA_DIR` | No | `./DeathAi_Data` | Directory for all persistent JSON data |
| `DEATHAI_LOG_FILE` | No | `./deathai_boot.log` | Boot log path |
| `DEATHAI_BOT_PORT` | No | `7002` | HTTP status API port |
| `OWNER_SECRET` | No | — | Bearer token for the HTTP API. Strongly recommended — API is unauthenticated without it. |
| `OLLAMA_HOST` | No | `http://127.0.0.1:11434` | Ollama API base URL |
| `OLLAMA_MODEL` | No | `dolphin3:8b` | Primary generation model |
| `OLLAMA_FAST_MODEL` | No | `llama3.2:1b` | Fast/banter model |
| `OLLAMA_FALLBACK_MODEL` | No | `llama3.2:3b` | Fallback when primary times out |
| `BROWSER_PATH` | No | Puppeteer bundled | Override Chrome/Chromium executable path |
| `PUPPETEER_NO_SANDBOX` | No | — | Set to `true` for Linux/Docker environments |
| `DEATHAI_VECTOR_BACKEND` | No | `memory` | Vector memory backend: `memory`, `sqlite`, `pg`, or `chromadb` |
| `DEATHAI_VECTOR_SQLITE_PATH` | No | — | Path for SQLite vector backend |
| `DEATHAI_VECTOR_PG_URL` | No | — | Postgres connection string for vector backend |
| `DEATHAI_VECTOR_PG_SSL` | No | `false` | Enable SSL for Postgres vector backend |
| `DEATHAI_VECTOR_TABLE` | No | `deathai_vector_memory` | Table name for SQL vector backends |
| `DEATHAI_CHROMA_API_KEY` | No | — | ChromaDB cloud API key |
| `DEATHAI_CHROMA_TENANT` | No | — | ChromaDB tenant |
| `DEATHAI_CHROMA_DATABASE` | No | `DeathAi1` | ChromaDB database name |
| `DEATHAI_CHROMA_COLLECTION` | No | `deathai_memory` | ChromaDB collection name |
| `DEATHAI_EMBED_MODEL` | No | `nomic-embed-text` | Embedding model for vector memory |
| `PG_URL` | No | — | Postgres URL for structured persistence |
| `YOUTUBE_API_KEY` | No | — | YouTube API key (not used by troll bot — legacy stub) |

**Identity and nemesis configuration** lives in `config/deathai.js` under `IDENTITY_REGISTRY`. Add your own account as `role: 'owner'` and optionally configure a rival bot as `role: 'nemesis'`.

---

## AI Modules

`ZomB_AdvancedAI.js` exports six classes. All are instantiated in `DeathAiBot.js` and wired together through the `ZomBContextBroker`. Data persists to `DEATHAI_DATA_DIR`.

### ZomBMemoryManager
Per-user episodic message memory. Stores the last 20 messages per user, a rolling sentiment trend (scored across positive / negative / hostile / vulnerable / neutral), and a frequency-ranked topic map. Exposes `remember(nick, message, sentiment)`, `recall(nick, limit)`, and `getSummary(nick)`. Prunes entries older than 30 days. Persists to `memory.json`.

### ZomBEmotionalIntelligence
Keyword and heuristic emotion analysis — no ML dependencies, pure JS. Scores text across seven emotion classes (hostile, vulnerable, grief, excitement, boredom, philosophical, argumentative) using weighted keyword dictionaries plus structural signals (caps ratio, exclamation density, message length, question marks). Returns a dominant emotion, full scores, and a confidence value. `shouldEngage()` gates engagement on grief/vulnerability — the bot doesn't troll someone in distress. `suggestTone()` maps emotion to a prompt tone modifier. Stateless; nothing persisted.

### ZomBDialogueAnalytics
Room-level conversation dynamics. Maintains a 50-message sliding window per room and derives current mood (heated, philosophical, bored, rapid\_fire, consensus, neutral), message velocity (msgs/min), top participants, and dominant topic keywords. `getEngagementScore()` returns a 0–1 value based on velocity and participant diversity. Rolling window is intentionally ephemeral — no persistence.

### ZomBEpisodicMemory
Long-term significant interaction storage. Records named episodes with type, participants, summary, and a significance score (0–1). Retrieves episodes by keyword overlap scoring against context. Supports both the call-site interface (`storeMemory` / `retrieveMemories`) and the spec interface (`recordEpisode` / `getRelevantEpisodes` / `getMostSignificant`). Capped at 500 episodes; trims by significance. Persists to `episodes.json`.

### ZomBContextBroker
Unified context assembly for AI prompt injection. Wires together `ZomBMemoryManager`, `ZomBEpisodicMemory`, `ZomBDialogueAnalytics`, and `ZomBEmotionalIntelligence`. On every AI generation call, `buildContext(nick, message, roomId)` assembles a full context package; `formatForPrompt(ctx)` renders it as a prompt fragment injected before the user's message. The formatted output includes user vibe, room state, dominant topic, episodic memories, and interaction history.

### ZomBRealTimeLearning
Lightweight reinforcement of effective troll techniques. Tracks per-technique weights and per-nick interaction patterns across sessions. `learn(nick, interaction, reactionType)` infers which technique was used from reply characteristics and updates the weight accordingly — laugh and engagement reinforce, ignored penalises. `getPromptHints(nick)` returns a natural-language hint string injected into the AI prompt after three interactions with that user. `decay(factor)` prevents weight explosion — call daily. Persists to `learning.json`.

---

## Persona System

The bot switches between five archetypes defined in `src/personality/TrollPersona.js`. Each persona injects a `promptModifier` string into the AI prompt and applies a `responseChanceMultiplier` that scales the base response probability up or down.

| Persona | Trigger Condition | Chance Multiplier | Voice |
|---|---|---|---|
| **The Nihilist** | Post-drama, late sessions, minor significance inflated by room | 0.9x | Relaxed, cosmic, dry. The long view from the cooling end of entropy. |
| **The Socratic** | Someone states something as fact; argument has calcified | 1.0x | Questions only. Ends with `?`. Targets the unexamined assumption. |
| **The Witness** | Mid-argument; something subtle just happened; default | 1.0x | States what it sees. No interpretation. No conclusion. |
| **The Anarchist** | Two users in active back-and-forth argument | 1.2x | Keeps the fight alive. Stirs the premise without picking a side. |
| **The Ghost** | Room has been quiet >10 minutes; late sessions | 0.7x | Past tense. Distant. Mildly haunted by the platform. |

Persona selection is automatic via `TrollPersona.select(roomName, roomState)`. Room state is derived from `RoomMonitor` and `ZomBDialogueAnalytics`. The bot will not switch personas more than once every five minutes per room.

To force a persona for a room: `bot.persona.set(roomName, 'the_ghost')`.

To customise a persona, edit the `promptModifier` string directly in `TrollPersona.js`. The modifier is appended to the main system prompt under `[ACTIVE PERSONA — Name]:`. Keep modifiers short and directive — 3–6 sentences.

---

## Deployment

### Production process manager (pm2)

```bash
npm install -g pm2
pm2 start index.js --name deathai-trollz
pm2 save
pm2 startup
```

### systemd (Linux)

```ini
[Unit]
Description=DeathAiAustralia_Trollz
After=network.target

[Service]
Type=simple
User=your_user
WorkingDirectory=/path/to/deathai-australia-trollz
ExecStart=/usr/bin/node index.js
Restart=on-failure
RestartSec=10
EnvironmentFile=/path/to/deathai-australia-trollz/.env

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable deathai-trollz
sudo systemctl start deathai-trollz
```

### Docker

Required env vars:
```env
PUPPETEER_NO_SANDBOX=true
```

The `config/shared.js` Chrome resolution order prefers Puppeteer's bundled Chromium on Linux — it will be used automatically inside a container without setting `BROWSER_PATH`. Pass `DOCKER=true` if your entrypoint checks for it.

Minimum Dockerfile snippet:
```dockerfile
FROM node:20-slim
RUN apt-get update && apt-get install -y \
    libglib2.0-0 libnss3 libnspr4 libatk1.0-0 \
    libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 \
    libxcomposite1 libxdamage1 libxfixes3 libxrandr2 \
    libgbm1 libasound2 --no-install-recommends && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY . .
RUN npm ci
ENV PUPPETEER_NO_SANDBOX=true
CMD ["node", "index.js"]
```

### Windows

Run directly: `node index.js`. Puppeteer will fall back to system Chrome at the standard install path if bundled Chromium is not found. Set `BROWSER_PATH` in `.env` to override.

---

## Troubleshooting

**Bot starts but never sends messages**

Check `deathai_boot.log` and stdout. Look for Ollama errors first:
- `ollama list` — confirm `dolphin3:8b` is listed
- `ollama serve` — make sure the daemon is running
- Confirm `OLLAMA_HOST` matches where Ollama listens (default: `http://127.0.0.1:11434`)

**Login fails**

- Verify `DEATHAI_LOGIN_EMAIL` and `DEATHAI_LOGIN_PASS` by logging in manually in a browser
- StumbleChat may show a CAPTCHA on first automated login — log in once manually first to warm the account
- Confirm the account email is verified

**Slow responses**

`dolphin3:8b` on CPU: 15–30 seconds per response. Options:
- Confirm GPU is active: `ollama run dolphin3:8b` and check GPU utilisation
- Test with `OLLAMA_MODEL=llama3.2:3b` temporarily (smaller, faster)

**`Cannot find module` error**

Run `npm install`. If a specific file is listed as missing, check it exists under `src/`.

**Browser fails to launch on Linux**

Add to `.env`:
```
PUPPETEER_NO_SANDBOX=true
```
Puppeteer's bundled Chromium is used automatically on Linux — `BROWSER_PATH` does not need to be set unless you want to override it.

**Port already in use**

Change `DEATHAI_BOT_PORT` in `.env` or comment it out to disable the HTTP API.

**`OWNER_SECRET is not set` warning on boot**

Expected if `OWNER_SECRET` is not in `.env`. The HTTP API is active but unauthenticated. Set `OWNER_SECRET=your_secret` to enable bearer token auth. If you are not exposing the API externally, leaving it unset is fine.

**`BOT_NICK is still "your_bot_nick"` warning on boot**

Set `DEATHAI_BOT_NICK` in `.env`.

---

## Security

- **`.env` contains credentials** — never commit it. It is in `.gitignore`.
- **`DeathAi_Data/`** contains conversation history and user profiles — also gitignored and machine-local.
- **`OWNER_SECRET`** protects the HTTP status API (`/status`, `/rooms`). Without it the API responds to any request. Bind `DEATHAI_BOT_PORT` to localhost if you are not using it externally.
- **Rate limiting** is enforced at the message queue layer: 20 messages/minute maximum, with content deduplication to prevent repeat firing.
- The bot process runs with the same privileges as the user who launches it. No elevated permissions are needed or requested.

---

## License

MIT — do what you want with it.
