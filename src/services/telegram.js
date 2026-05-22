/**
 * Telegram service
 *
 * Uses the Telegram Bot API (sendMessage).
 * Required env vars:
 *   TELEGRAM_BOT_TOKEN  — from @BotFather (e.g. 110201543:AAHdqTcvCH1vGWJxfSeofSs4tGeaHjQDFOY)
 *   TELEGRAM_CHAT_ID    — target channel/group ID (e.g. -100123456789 for channels)
 *
 * To get your channel ID:
 *   1. Add @userinfobot to the channel, or
 *   2. Forward a message from the channel to @userinfobot
 */

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;
const BASE_URL = `https://api.telegram.org/bot${BOT_TOKEN}`;

async function telegramPost(method, payload) {
  const res = await fetch(`${BASE_URL}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`Telegram API error: ${data.description}`);
  return data;
}

/**
 * Send a post to the configured Telegram channel.
 */
export async function sendTelegramMessage(post) {
  const serviceName = post.profileName ?? post.service ?? "Social";

  // Telegram supports HTML or Markdown (parse_mode)
  const lines = [
    `📣 <b>${escHtml(serviceName)}</b>`,
    ``,
    escHtml(post.text),
  ];

  if (post.url) {
    lines.push(``, `<a href="${escHtml(post.url)}">View post →</a>`);
  }

  await telegramPost("sendMessage", {
    chat_id: CHAT_ID,
    text: lines.join("\n"),
    parse_mode: "HTML",
    disable_web_page_preview: false,
  });
}

function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
