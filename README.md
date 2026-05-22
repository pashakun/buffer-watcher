# buffer-bot

Buffer publishes → Slack alert → ✅ reaction → Telegram + Slack broadcast

## Architecture

```
Buffer (published event)
  └─ POST /webhook/buffer
       └─ sendSlackAlert()          → #alert-channel
            └─ reaction_added ✅
                 └─ sendTelegramMessage()  → Telegram channel
                 └─ sendSlackBroadcast()  → #broadcast-channel
```

## Setup

### 1. Install dependencies

```bash
npm install
cp .env.example .env   # then fill in the values
```

### 2. Create a Slack app

1. Go to https://api.slack.com/apps → Create New App → From scratch
2. **OAuth & Permissions** → Bot Token Scopes:
   - `chat:write`
   - `reactions:read`
   - `channels:history` (or `groups:history` for private channels)
3. Install the app to your workspace → copy the **Bot User OAuth Token** (`xoxb-...`) → `SLACK_BOT_TOKEN`
4. **Basic Information** → App Credentials → copy **Signing Secret** → `SLACK_SIGNING_SECRET`
5. Invite the bot to both channels: `/invite @your-bot-name`

### 3. Enable Slack Event Subscriptions

1. **Event Subscriptions** → Enable Events
2. Request URL: `https://your-domain.com/slack/events`
   - Slack will call this with a `url_verification` challenge — the server handles it automatically
3. Subscribe to bot events:
   - `reaction_added`
4. Save changes & reinstall the app if prompted

### 4. Create a Telegram bot

1. Message @BotFather on Telegram → `/newbot` → follow the prompts
2. Copy the token → `TELEGRAM_BOT_TOKEN`
3. Add the bot as admin to your channel
4. Get the channel ID:
   - Forward any message from the channel to @userinfobot
   - Or use: `https://api.telegram.org/bot<TOKEN>/getUpdates` after posting to the channel
5. Set `TELEGRAM_CHAT_ID` (channels use a negative ID like `-100123456789`)

### 5. Configure Buffer webhook

1. In Buffer, go to **Account → Integrations → Webhooks** (or via the Buffer API)
2. Add webhook URL: `https://your-domain.com/webhook/buffer`
3. Select the **Post Sent** event

### 6. Run

```bash
# Development (auto-restart on changes)
npm run dev

# Production
npm start
```

### 7. Expose locally for testing (optional)

```bash
npx localtunnel --port 3000
# or
npx ngrok http 3000
```

Use the tunnel URL for both Buffer and Slack webhook settings during development.

## Environment variables

| Variable | Description |
|----------|-------------|
| `SLACK_BOT_TOKEN` | `xoxb-...` bot token |
| `SLACK_SIGNING_SECRET` | From Basic Information in your Slack app |
| `SLACK_ALERT_CHANNEL` | Channel ID for Buffer alerts |
| `SLACK_BROADCAST_CHANNEL` | Channel ID for approved-post broadcasts |
| `TELEGRAM_BOT_TOKEN` | From @BotFather |
| `TELEGRAM_CHAT_ID` | Target channel/group ID |
| `PORT` | Server port (default: 3000) |

## Production notes

- **Store**: `src/store.js` is in-memory and resets on restart. For production, swap it for Redis or a database. The `storePost` / `findPostBySlackTs` interface is the only thing that needs to change.
- **Retries**: add a job queue (BullMQ, etc.) if you need guaranteed delivery.
- **Deploy**: works on Railway, Fly.io, Render, or any Node 18+ host.
# buffer-watcher
