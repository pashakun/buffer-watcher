import express from "express";
import { handleBufferWebhook } from "./handlers/buffer.js";
import { handleSlackEvent } from "./handlers/slack.js";

const app = express();

app.use(express.json());

app.post("/webhook/buffer", handleBufferWebhook);
app.post("/slack/events", handleSlackEvent);
app.get("/health", (_req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
