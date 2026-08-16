# DeathAiAustralia_Trollz

An open-source StumbleChat troll bot framework. The engine is fully built — AI memory, persona switching, unprompted injections, self-critique, rival-bot tracking. You bring the personality.

This guide assumes you have never run a bot before. Follow every step.

---

## What this bot does

- Joins one or more StumbleChat rooms using a real account you create
- Reads every message in the room
- Responds when someone talks to it (mentions its name) using a local AI model (Ollama)
- Fires unprompted one-liners into active conversations on a cooldown (ProactiveTroll)
- Occasionally drops lines into quiet rooms (ChaosAgent)
- Optional: tracks a rival bot and builds specific counter-responses (NemesisEngine)
- Keeps a persistent memory of past interactions and troll scores
- Scores its own outputs every few minutes via self-critique

It does **not** use any cloud AI service. All inference runs on your local machine via Ollama.

---

## What you need to fill in

Before the bot has a personality, you need to edit **4 files**:

| File | What to fill in |
|---|---|
| `src/DeathAiBot.js` | The system prompt — your bot's voice, attitude, banned words, examples |
| `src/personality/TrollPersona.js` | 5 persona modes the bot switches between based on room state |
| `src/personality/ChaosAgent.js` | Deflation lines and philosophical questions fired into quiet rooms |
| `src/personality/NemesisEngine.js` | Rival bot nicks and counter-prompts (optional — leave empty to skip) |

All 4 files have clear `// TODO:` comments and example lines you can uncomment.

---

## Prerequisites

You need all of the following before starting. Do not skip any.

### 1. Node.js 18 or higher

Download from https://nodejs.org — pick the LTS version. After installing, open a terminal and confirm:

```
node --version
```

Should print `v18.x.x` or higher.

### 2. Ollama

Ollama runs AI models locally on your machine. Download from https://ollama.com and install it.

After installing, Ollama runs as a background service. Verify it's running:

```
ollama list
```

### 3. AI models

The bot needs three models. Pull them with these commands:

```
ollama pull dolphin3:8b
ollama pull llama3.2:1b
ollama pull llama3.2:3b
```

`dolphin3:8b` is the primary model — it generates all troll responses and persona output. The other two are fallbacks.

**Hardware note:** `dolphin3:8b` needs roughly 6–8 GB of VRAM (GPU) or will run on CPU at 10–30 seconds per response. The bot handles slow responses gracefully.

### 4. A StumbleChat account for the bot

The bot needs its own login — do not use your personal account. Go to https://stumblechat.com and register a new account. Pick whatever username you want the bot to use in chat.

**Important:** The account must be verified (check the email inbox after registering).

### 5. Camera video (optional but expected)

StumbleChat expects users to have a webcam. The bot fakes this with a video file. Put an `.mp4` file somewhere on your machine and point the config at it. A black screen or any looping clip works fine.

### 6. Git

Download from https://git-scm.com if you need it.

---

## Installation

### Step 1 — Clone or download this repository

```
git clone https://github.com/deathdopest-sketch/deathai-australia-trollz.git
cd DeathAiAustralia_Trollz
```

### Step 2 — Install dependencies

```
npm install
```

### Step 3 — Create your `.env` file

```
# Windows
copy .env.example .env

# Mac/Linux
cp .env.example .env
```

Open `.env` in a text editor and fill in your credentials (email, password, bot nick).

### Step 4 — Create the data directory

```
mkdir DeathAi_Data
```

The bot writes all persistent data here (conversation memory, troll scores, etc.).

### Step 5 — Set up camera video

Create a `cam/` folder in the project root and put your `.mp4` file inside:

```
mkdir cam
# copy your video into cam/
```

Update `DEATHAI_CAM_VIDEO` in your `.env` to point at it.

### Step 6 — Fill in your personality

This is the most important step. Open these 4 files and fill in the TODO sections:

1. **`src/DeathAiBot.js`** — search for `WHO YOU ARE:` and replace the comment block with your bot's actual voice
2. **`src/personality/TrollPersona.js`** — fill in 5 persona modes (see commented examples in the file)
3. **`src/personality/ChaosAgent.js`** — add deflation lines and philosophical questions (uncomment the examples to start)
4. **`src/personality/NemesisEngine.js`** — add rival bot nicks and jabs (optional — leave empty to skip)

---

## Configuration — `.env` explained

```env
DEATHAI_LOGIN_EMAIL=your_bot_account@email.com
```
The email you used to register the bot's StumbleChat account.

```env
DEATHAI_LOGIN_PASS=yourpassword
```
The password for that account.

```env
DEATHAI_BOT_NICK=your_bot_nick
```
The username the bot will use in chat. Must match the StumbleChat account username exactly.

```env
DEATHAI_ROOMS=meatspace
```
Which StumbleChat room(s) to join. Comma-separated for multiple:
```
DEATHAI_ROOMS=meatspace,lounge,philosophy
```

```env
DEATHAI_CAM_VIDEO=./cam/default.mp4
```
Path to the video file the bot streams as its webcam.

```env
OLLAMA_MODEL=dolphin3:8b
```
The primary AI model. Must be a model you've already pulled with `ollama pull`.

---

## Running the bot

Make sure Ollama is running first (`ollama serve` or the Ollama app).

```
node index.js
```

The bot will:
1. Launch a browser (Puppeteer headless Chrome)
2. Log into StumbleChat
3. Join the configured rooms
4. Print `=== DeathAiAustralia_Trollz v1.0 ready ===` when live

To run with auto-restart on file changes:
```
npm run dev
```

---

## Stopping the bot

Press `Ctrl+C` in the terminal.

Or kill the process:
```
# Windows
Get-Process node | Stop-Process -Force

# Mac/Linux
pkill -f "node index.js"
```

---

## Filling in your personality — detailed guide

### The system prompt (`src/DeathAiBot.js`)

Search for `WHO YOU ARE:` in `src/DeathAiBot.js`. The block below it is what the AI reads every time it generates a reply. Replace the comment block with your actual description.

**What makes a good system prompt:**
- Give it an attitude, not just adjectives ("nihilism is a weapon" > "sarcastic")
- Tell it what it doesn't do as much as what it does
- Include 3-5 example outputs in the RIGHT/WRONG format
- List specific banned phrases (not categories — exact phrases)

**Three personality archetypes to choose from (or mix):**

*Dry/sardonic:*
> Dry, sardonic, Australian. You've seen everything before. Nothing impresses you. You watch conversations and occasionally drop one precise line, then go quiet. You are not mean — you are just accurate.

*Chaotic/blunt:*
> Chaotic and blunt. You say the thing everyone is thinking but won't say. You don't do comfort. You don't do advice. You do observation. Short. Committed. No explanations.

*Void/philosophical:*
> Methodical. Void-focused. Socratic. Everything is equally meaningless — which gives you freedom to be devastatingly precise about the things you bother to notice.

### Personas (`src/personality/TrollPersona.js`)

The bot switches between 5 modes depending on room state. Each mode injects a `promptModifier` into the AI prompt — a short instruction that shifts the voice.

Example persona instruction:
```
'You are in lurker mode. You have been watching. You finally speak — one flat line.
 No warmth. No explanation. React to the actual content, not the vibe. 6 words max.'
```

### ChaosAgent lines (`src/personality/ChaosAgent.js`)

Two pools of pre-written lines, picked at random and sent directly to chat:
- **deflation** — one sentence that takes the air out of the room
- **philosophical** — a question that makes people think (or get defensive)

The file contains commented examples — uncomment to activate, or write your own.

### Rival bot (`src/personality/NemesisEngine.js`)

Optional. If there's another bot in your rooms you want your bot to antagonise:
1. Add the rival's known nicks to `RIVAL_NICKS`
2. Add jab lines to `FRENEMY_JABS`
3. Customise the `COUNTERS` to shape how your bot responds to each troll technique

Leave all three empty to skip this feature entirely — the engine loads but never activates.

---

## Directory structure

```
DeathAiAustralia_Trollz/
├── index.js                    # Entry point — run this
├── package.json
├── .env.example                # Copy to .env and fill in
├── .env                        # Your credentials — NEVER commit this
├── .gitignore
├── DeathAi_Data/               # Runtime data (auto-created)
│   ├── conversation_memory.json
│   ├── troll_ledger.json
│   ├── nemesis_history.json
│   └── ...
├── cam/                        # Put your webcam video here
│   └── default.mp4
├── config/
│   ├── deathai.js              # Bot-level config constants
│   └── shared.js               # Shared constants
└── src/
    ├── DeathAiBot.js           # Main orchestrator + SYSTEM PROMPT (edit this)
    ├── ai/                     # AI/model integration
    ├── browser/                # Puppeteer browser control
    ├── features/               # Core features
    │   ├── ProactiveTroll.js   # Fires unprompted into active rooms
    │   ├── ChaosAgent.js       # Quiet-room injections (EDIT THIS)
    │   ├── TrollEngine.js      # Technique selection + scoring
    │   └── ...
    ├── personality/
    │   ├── TrollPersona.js     # 5 rotating personas (EDIT THIS)
    │   ├── NemesisEngine.js    # Rival bot tracker (EDIT THIS — or leave empty)
    │   ├── NemesisMemory.js    # Persistent rival encounter history
    │   └── ...
    ├── messaging/
    │   ├── MessageQueue.js     # Rate-limited send queue
    │   └── ResponseSanitizer.js # Strips AI hallucination artifacts
    └── ...
```

---

## Troubleshooting

### Bot starts but never sends messages

Check the log file (`deathai_boot.log`). Look for Ollama errors:
- Run `ollama list` — confirm `dolphin3:8b` is listed
- Make sure Ollama is running (`ollama serve`)
- Check `OLLAMA_HOST` in `.env` matches where Ollama is listening (default: `http://127.0.0.1:11434`)

### Login fails

- Double-check `DEATHAI_LOGIN_EMAIL` and `DEATHAI_LOGIN_PASS` in `.env`
- Log into the account manually in a browser to confirm credentials
- StumbleChat may show a captcha on first automated login — try logging in manually once first

### Bot is slow to respond

`dolphin3:8b` is large. On CPU: 15–30 seconds per response. Options:
- Temporarily test with `OLLAMA_MODEL=llama3.2:3b` (smaller, faster)
- Check GPU usage: run `ollama run dolphin3:8b` and confirm GPU is active

### `Cannot find module` error

Run `npm install` again. If a specific file is listed, check it exists in `src/`.

### Port already in use

Change `DEATHAI_BOT_PORT` in `.env` or leave it commented out.

### Browser fails to launch (Linux)

Add to `.env`:
```
PUPPETEER_NO_SANDBOX=true
```
Then in `src/browser/BrowserManager.js`, add `'--no-sandbox'` to the browser launch args.

---

## Security notes

- **Never share your `.env` file** — it contains credentials
- **Never commit `.env` to git** — the `.gitignore` excludes it
- `DeathAi_Data/` contains conversation history — also gitignored and machine-local
- The HTTP API (`DEATHAI_BOT_PORT`) is unauthenticated by default — only enable on a trusted network

---

## License

MIT — do what you want with it.
