# GoNoGo

**An AI red team for Slack — argues the counter-case before you ship.**

GoNoGo is a Slack agent that pushes back on your team's ideas before you commit to them. Instead of being a "helpful assistant" that agrees with whatever you propose, it actively searches for real-world evidence — external market history and your own team's Slack history — and builds the strongest case against the idea, before your team ships it.

Built for the Slack Agent Builder Challenge — **New Slack Agent** track.

---

## How it works

Three commands, one workflow, run entirely inside Slack:

### 1. `/gonogo <idea>` — Evaluate
Searches two sources in parallel:
- **The open web**, via Claude (Anthropic API) with a capped web-search tool — looking for prior attempts at this idea, competitor products, funding history, market signals.
- **This workspace's own Slack history**, via Slack's **Real-Time Search API** (`assistant.search.context`) — checking whether this idea (or something like it) has already been discussed internally.

Both evidence sets are merged and handed to Claude, which writes a one-page risk memo — concrete risks, cited sources, a clear verdict — and posts it in the channel, starting a thread.

### 2. `/gonogo redteam` — Red Team
Run inside that same thread. Simulates how four different critical parties would react to the idea — a **Competitor**, a **Customer**, an **Investor**, and a **Security** reviewer — each critique grounded in the evidence already gathered in Stage 1 (no repeat search, no extra cost).

### 3. `/gonogo approve` (or `/gonogo reject`) — Freeze
Once the team has debated and reached a call, this reads the entire discussion thread, generates a one-page decision record (summary, key risks discussed, who decided, when), and posts it as a downloadable `.txt` file directly in the channel.

---

## Architecture

```
packages/
  core/     — pure business logic, no Slack dependency
    src/
      evaluateIdea.ts          Stage 1 orchestrator
      search/
        searchEvidence.ts      external web search (Claude + web_search tool, capped)
        searchSlackHistory.ts  internal search (Slack's Real-Time Search API)
      risk/
        generateRiskMemo.ts    writes the risk memo from merged evidence
      redteam/
        generateRedTeam.ts     Stage 2 — four-perspective critique
      decision/
        generateDecisionRecord.ts  Stage 3 — summarizes the thread
      utils/
        claude.ts              shared Anthropic API client + truncation detection
        json.ts                forgiving JSON extraction (handles markdown-fenced responses)
        formatter.ts           formats records into Slack-ready text / files

  cli/      — standalone command-line interface for testing core logic without Slack
    src/index.ts

  slack/    — the actual Slack app (Bolt, Socket Mode)
    src/
      app.ts        — app bootstrap, Socket Mode connection
      handlers.ts    — /gonogo command routing (evaluate / redteam / approve / reject)
      state.ts       — in-memory per-channel state (current idea + evidence)
```

**Why two search sources matter:** the Real-Time Search API and the external web search aren't a fallback pair for each other — they run together and their results are simply concatenated into one evidence list before a single Claude call writes the memo. Neither one writes anything; only Claude turns evidence into an actual risk memo, red-team critique, or decision summary.

---

## Setup

### Prerequisites
- [Bun](https://bun.sh)
- An Anthropic API key
- A Slack app (see below)

### 1. Install dependencies
```bash
bun install
```

### 2. Create your Slack app

Go to [api.slack.com/apps](https://api.slack.com/apps) → **Create New App** → **From an app manifest** → pick the workspace you'll test in → paste this manifest under yaml: 

```yaml
display_information:
  name: GoNoGo
  description: AI Red Team for Slack — argues the counter-case before you ship
  background_color: "#8B0000"
features:
  bot_user:
    display_name: GoNoGo
    always_online: true
  slash_commands:
    - command: /gonogo
      description: Evaluate an idea, red-team it, or freeze the decision
      usage_hint: "[idea text] | redteam | approve"
      should_escape: false
oauth_config:
  scopes:
    bot:
      - commands
      - chat:write
      - channels:history
      - groups:history
      - files:write
settings:
  event_subscriptions:
    bot_events:
      - message.channels
  interactivity:
    is_enabled: true
  socket_mode_enabled: true
  token_rotation_enabled: false
```

Click **Next** → **Create**.

### 3. Get your four tokens

**`SLACK_APP_TOKEN`** — Settings → **Basic Information** → scroll to **App-Level Tokens** → **Generate Token and Scopes** → name it anything → add scope `connections:write` → **Generate**. Copy the token (starts with `xapp-`).

**`SLACK_BOT_TOKEN`** — Settings → **Install App** → **Install to Workspace** → **Allow**. Copy the **Bot User OAuth Token** (starts with `xoxb-`).

**`SLACK_SIGNING_SECRET`** — Settings → **Basic Information** → **App Credentials** → copy the **Signing Secret**.

**`SLACK_USER_TOKEN`** (enables internal Slack history search — see "Technologies used" below for why this needs a user token, not a bot token):
1. **OAuth & Permissions** → scroll to **User Token Scopes** (a separate section from the Bot Token Scopes you already have) → **Add an OAuth Scope** → add `search:read.public`.
2. Scroll to the top of that page → click **reinstall your app** (Slack requires this any time a scope is added) → **Allow**. Note: Ensure that the installation is done correctly, you'll be asked to install it in your workspaceName, basically click on install buttons until you see "Installed app settings" which shows you two tokens, one is User OAuth Token and the other one is Bot User OAuth Token. Just copy paste the User OAuth Token to this env variable, this is what is said in the following point. 
3. Back on the **OAuth & Permissions** page, copy the **User OAuth Token** (starts with `xoxp-`) — it'll appear now that a user scope exists.

**`ANTHROPIC_API_KEY`** — Add your ANTHROPIC_API_KEY

### 5. Fill in `.env`
```
ANTHROPIC_API_KEY=""
SLACK_BOT_TOKEN="xoxb-..."
SLACK_APP_TOKEN="xapp-..."
SLACK_SIGNING_SECRET=""
SLACK_USER_TOKEN="xoxp-..."
```

### 6. Run it
```bash
bun run dev:slack
```
You should see `⚡️ GoNoGo is running (Socket Mode)`. Then go to your workspace, open a channel, have a conversation with your team on an idea if you'd like to, and then invite GoNoGo or you can directly invite GoNoGo without any prior conversations: `/invite @gonogo`. Try `/gonogo <your idea>` in the channel you invited it to. Next try `/gonogo redteam` and finally `/gonogo approve`

---

## Technologies used

- **Slack Real-Time Search API** (`assistant.search.context`) — searches the workspace's own message history for prior related discussions. Requires a **user token**, not a bot token — bot-token calls to this endpoint require an `action_token` tied to Slack's Assistant-thread surface, which a slash-command-based app doesn't have.
- **Anthropic Claude** — powers every writing/reasoning step: web search synthesis, risk memo generation, the four-perspective red team, and thread summarization.
- **Slack Bolt (Socket Mode)** — runs the agent without needing a public URL or deployed server.

---

## Known limitations

- State (the "active idea" per channel) is kept in memory, not a database — one active idea per channel at a time. Running a new `/gonogo <idea>` before freezing the previous one overwrites its state.
- The Real-Time Search API only surfaces results from **public channels** the bot's user token can see, and explicitly filters out GoNoGo's own past messages to avoid citing its own prior output as if it were real discussion.
