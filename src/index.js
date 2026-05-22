import express from "express";
import { handleBufferWebhook } from "./handlers/buffer.js";
import { handleSlackEvent } from "./handlers/slack.js";

const app = express();

// Slack needs raw body for signature verification
app.use("/slack/events", express.raw({ type: "application/json" }));
app.use(express.json());

// ── Routes ──────────────────────────────────────────────────────────────────

// Buffer calls this when a post is published
app.post("/webhook/buffer", handleBufferWebhook);

// Slack calls this for reaction_added events
app.post("/slack/events", handleSlackEvent);

app.get("/health", (_req, res) => res.json({ ok: true }));

// ── Start ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
