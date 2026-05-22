import { sendSlackAlert } from "../services/slack.js";
import { storePost } from "../store.js";

/**
 * POST /webhook/buffer
 *
 * Buffer sends a webhook when a post is published.
 * Payload docs: https://buffer.com/developers/api/webhooks
 *
 * We:
 *   1. Parse the post data
 *   2. Store it so the Slack reaction handler can find it later
 *   3. Fire an alert to the Slack alert channel
 */
export async function handleBufferWebhook(req, res) {
  try {
    const event = req.body;

    // Buffer sends different event types — we only care about "sent"
    if (event.event !== "sent") {
      return res.json({ ok: true, skipped: true });
    }

    const post = {
      id: event.update_id,
      text: event.text,
      url: event.update_url,          // canonical URL of the published post
      profileName: event.profile?.formatted_username,
      service: event.profile?.service, // "twitter", "linkedin", etc.
      publishedAt: new Date().toISOString(),
    };

    // Persist so the reaction handler can look it up by Slack message ts
    // (filled in after the Slack message is sent)
    await storePost(post);

    // Alert Slack — returns the Slack message ts so we can link it back
    const slackTs = await sendSlackAlert(post);

    // Update stored post with the Slack message ID (used for reaction matching)
    post.slackTs = slackTs;
    await storePost(post);

    console.log(`[buffer] Post ${post.id} published, Slack alert sent (ts=${slackTs})`);
    res.json({ ok: true });
  } catch (err) {
    console.error("[buffer] Error:", err);
    res.status(500).json({ error: err.message });
  }
}
