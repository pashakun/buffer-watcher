import { sendTelegramMessage } from "./telegram.js";
import { sendSlackBroadcast } from "./slack.js";

/**
 * Forward an approved post to all destinations in parallel.
 * Any individual failure is logged but won't block the others.
 */
export async function forwardPost(post) {
  const results = await Promise.allSettled([
    sendTelegramMessage(post),
    sendSlackBroadcast(post),
  ]);

  const labels = ["Telegram", "Slack broadcast"];
  results.forEach((result, i) => {
    if (result.status === "fulfilled") {
      console.log(`[forwarder] ✓ ${labels[i]}: sent`);
    } else {
      console.error(`[forwarder] ✗ ${labels[i]}: ${result.reason}`);
    }
  });
}
