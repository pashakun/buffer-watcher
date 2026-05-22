/**
 * Slack service
 *
 * Uses the Slack Web API (chat.postMessage).
 * Required env vars:
 *   SLACK_BOT_TOKEN        — xoxb-... token from your Slack app
 *   SLACK_ALERT_CHANNEL    — channel ID where Buffer alerts go (e.g. C012AB3CD)
 *   SLACK_BROADCAST_CHANNEL — channel ID for approved-post broadcasts
 */

const SLACK_API = "https://slack.com/api";
const TOKEN = process.env.SLACK_BOT_TOKEN;
const ALERT_CHANNEL = process.env.SLACK_ALERT_CHANNEL;

async function slackPost(endpoint, payload) {
  const res = await fetch(`${SLACK_API}/${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      Authorization: `Bearer ${TOKEN}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`Slack API error: ${data.error}`);
  return data;
}

/**
 * Post an alert about a newly published Buffer post.
 * Returns the Slack message timestamp (ts) so we can track reactions.
 */
export async function sendSlackAlert(post) {
  const serviceEmoji = {
    twitter: ":bird:",
    linkedin: ":briefcase:",
    instagram: ":camera:",
    facebook: ":facebook:",
  }[post.service] ?? ":memo:";

  const data = await slackPost("chat.postMessage", {
    channel: ALERT_CHANNEL,
    text: `${serviceEmoji} New post published on *${post.profileName}*`,
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `${serviceEmoji} New post published on *${post.profileName ?? post.service}*`,
        },
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `> ${post.text}`,
        },
      },
      ...(post.url
        ? [
            {
              type: "actions",
              elements: [
                {
                  type: "button",
                  text: { type: "plain_text", text: "View post →" },
                  url: post.url,
                },
              ],
            },
          ]
        : []),
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: `React with :white_check_mark: to forward this post to all channels`,
          },
        ],
      },
    ],
  });

  return data.ts;
}

/**
 * Forward a post to the broadcast Slack channel.
 */
export async function sendSlackBroadcast(post) {
  const BROADCAST_CHANNEL = process.env.SLACK_BROADCAST_CHANNEL;

  await slackPost("chat.postMessage", {
    channel: BROADCAST_CHANNEL,
    text: `📣 Approved post from *${post.profileName}*`,
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `📣 *Approved post from ${post.profileName ?? post.service}*\n\n> ${post.text}`,
        },
      },
      ...(post.url
        ? [
            {
              type: "actions",
              elements: [
                {
                  type: "button",
                  text: { type: "plain_text", text: "View post →" },
                  url: post.url,
                },
              ],
            },
          ]
        : []),
    ],
  });
}
