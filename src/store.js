/**
 * Simple in-memory store that maps:
 *   postId  → post object
 *   slackTs → post object  (added after the alert is sent)
 *
 * ⚠️  This is ephemeral — it resets on server restart.
 * For production, swap this out for Redis, a DB, or a JSON file.
 * The interface (storePost / findPostBySlackTs) stays the same.
 */

/** @type {Map<string, object>} keyed by Buffer post ID */
const byId = new Map();

/** @type {Map<string, object>} keyed by Slack message ts */
const bySlackTs = new Map();

/**
 * Upsert a post. If post.slackTs is set, also index by Slack ts.
 */
export async function storePost(post) {
  byId.set(post.id, post);
  if (post.slackTs) {
    bySlackTs.set(post.slackTs, post);
  }
}

/**
 * Look up a post by the Slack message timestamp of its alert.
 * Returns null if not found.
 */
export async function findPostBySlackTs(slackTs) {
  return bySlackTs.get(slackTs) ?? null;
}
