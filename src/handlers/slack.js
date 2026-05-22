import { findPostBySlackTs } from "../store.js";
import { forwardPost } from "../services/forwarder.js";

const WHITE_CHECK_EMOJI = "white_check_mark";

export async function handleSlackEvent(req, res) {
  const body = req.body;

  if (body.type === "url_verification") {
    return res.json({ challenge: body.challenge });
  }

  const event = body.event;

  if (
    event?.type === "reaction_added" &&
    event.reaction === WHITE_CHECK_EMOJI
  ) {
    res.json({ ok: true });
    await handleWhiteCheck(event).catch((err) =>
      console.error("[slack] reaction handler error:", err),
    );
    return;
  }

  res.json({ ok: true });
}

async function handleWhiteCheck(event) {
  const messageTs = event.item?.ts;
  if (!messageTs) return;

  const post = await findPostBySlackTs(messageTs);
  if (!post) {
    console.log(
      `[slack] reaction on unknown message ts=${messageTs}, ignoring`,
    );
    return;
  }

  console.log(`[slack] ✅ on post ${post.id} — forwarding`);
  await forwardPost(post);
}
