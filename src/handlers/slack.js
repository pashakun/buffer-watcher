import crypto from "crypto";
import { findPostBySlackTs } from "../store.js";
import { forwardPost } from "../services/forwarder.js";

const SLACK_SIGNING_SECRET = process.env.SLACK_SIGNING_SECRET;
const WHITE_CHECK_EMOJI = "white_check_mark"; // ✅

/**
 * Verify that the request is genuinely from Slack.
 * https://api.slack.com/authentication/verifying-requests-from-slack
 */
function verifySlackSignature(req) {
  const timestamp = req.headers["x-slack-request-timestamp"];
  const slackSig = req.headers["x-slack-signature"];

  // Reject stale requests (replay protection — 5 min window)
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) {
    return false;
  }

  const rawBody = req.body.toString(); // raw Buffer → string
  const base = `v0:${timestamp}:${rawBody}`;
  const computed = "v0=" + crypto
    .createHmac("sha256", SLACK_SIGNING_SECRET)
    .update(base)
    .digest("hex");

  return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(slackSig));
}

/**
 * POST /slack/events
 *
 * Slack sends all subscribed events here.
 * We handle:
 *   - url_verification  (one-time handshake when setting up the app)
 *   - reaction_added    (someone reacted to a message)
 */
export async function handleSlackEvent(req, res) {
  // Signature check
  if (SLACK_SIGNING_SECRET && !verifySlackSignature(req)) {
    console.warn("[slack] Invalid signature");
    return res.status(401).send("Unauthorized");
  }

  const body = JSON.parse(req.body.toString());

  // ── Slack URL verification handshake ───────────────────────────────────────
  if (body.type === "url_verification") {
    return res.json({ challenge: body.challenge });
  }

  // ── Event dispatch ─────────────────────────────────────────────────────────
  const event = body.event;

  if (event?.type === "reaction_added" && event.reaction === WHITE_CHECK_EMOJI) {
    // Ack immediately — Slack expects a 200 within 3 s
    res.json({ ok: true });
    await handleWhiteCheck(event).catch(err =>
      console.error("[slack] reaction handler error:", err)
    );
    return;
  }

  res.json({ ok: true });
}

async function handleWhiteCheck(event) {
  // event.item.ts is the timestamp of the message that was reacted to
  const messageTs = event.item?.ts;
  if (!messageTs) return;

  const post = await findPostBySlackTs(messageTs);
  if (!post) {
    console.log(`[slack] reaction on unknown message ts=${messageTs}, ignoring`);
    return;
  }

  console.log(`[slack] ✅ on post ${post.id} — forwarding to Telegram + Slack broadcast`);
  await forwardPost(post);
}
