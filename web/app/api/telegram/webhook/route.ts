import { NextResponse } from "next/server";
import {
  TOKEN_RE,
  TOKEN_TTL_MS,
  digits,
  env,
  getJson,
  mask,
  putJson,
  tg,
  type TgRecord,
} from "@/lib/telegramServer";

export const dynamic = "force-dynamic";

type Update = {
  message?: {
    chat: { id: number };
    from?: { id: number };
    text?: string;
    contact?: { phone_number: string; user_id?: number };
  };
};

const say = (chat_id: number, text: string, extra: Record<string, unknown> = {}) =>
  tg("sendMessage", { chat_id, text, ...extra }).catch(() => undefined);

const SHARE_KEYBOARD = {
  keyboard: [[{ text: "📱 Share my phone number", request_contact: true }]],
  resize_keyboard: true,
  one_time_keyboard: true,
};

/**
 * Telegram calls this for every message to the bot (set up once via /api/telegram/setup).
 * Flow: "/start <token>" → bot asks for the contact → the contact must be the sender's OWN (Telegram's
 * "share phone" button guarantees this and we double-check user_id) and match the number typed on the site.
 */
export async function POST(req: Request) {
  const secret = env("TELEGRAM_WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return new NextResponse("forbidden", { status: 401 });
  }
  const update = (await req.json().catch(() => null)) as Update | null;
  const m = update?.message;
  if (!m) return NextResponse.json({ ok: true });
  const chat = m.chat.id;

  // 1) /start <token>
  const start = /^\/start(?:\s+(\S+))?$/.exec(m.text ?? "");
  if (start) {
    const token = start[1] ?? "";
    const rec = TOKEN_RE.test(token) ? await getJson<TgRecord>(`tg-${token}.json`) : null;
    if (!rec || rec.status !== "pending" || Date.now() - rec.createdAt > TOKEN_TTL_MS) {
      await say(chat, "This verification link is invalid or has expired. Go back to LairHub and tap “Verify with Telegram” again.");
      return NextResponse.json({ ok: true });
    }
    await putJson(`tgchat-${chat}.json`, { token });
    await say(
      chat,
      `Welcome to LairHub 👋\nTo prove the number ${mask(rec.phone)} is yours, tap the button below to share your Telegram phone number.`,
      { reply_markup: SHARE_KEYBOARD },
    );
    return NextResponse.json({ ok: true });
  }

  // 2) shared contact
  if (m.contact) {
    const link = await getJson<{ token: string }>(`tgchat-${chat}.json`);
    const rec = link ? await getJson<TgRecord>(`tg-${link.token}.json`) : null;
    if (!link || !rec || rec.status !== "pending" || Date.now() - rec.createdAt > TOKEN_TTL_MS) {
      await say(chat, "Open the verification link from the LairHub website first.", { reply_markup: { remove_keyboard: true } });
      return NextResponse.json({ ok: true });
    }
    // Must be the sender's own contact, not a forwarded/typed-in one.
    if (!m.from || m.contact.user_id !== m.from.id) {
      await say(chat, "Please use the “Share my phone number” button so we can confirm the number is yours.", {
        reply_markup: SHARE_KEYBOARD,
      });
      return NextResponse.json({ ok: true });
    }
    const shared = digits(m.contact.phone_number);
    if (shared === digits(rec.phone)) {
      await putJson(`tg-${link.token}.json`, { ...rec, status: "verified", chatId: chat } satisfies TgRecord);
      await say(chat, "✅ Verified! Go back to LairHub — your number is confirmed.", { reply_markup: { remove_keyboard: true } });
    } else {
      await putJson(`tg-${link.token}.json`, {
        ...rec,
        status: "failed",
        reason: "The number on your Telegram account doesn't match the one you entered.",
      } satisfies TgRecord);
      await say(
        chat,
        `❌ This Telegram account's number (${mask("+" + shared)}) doesn't match the one entered on LairHub (${mask(rec.phone)}). Fix the number on the site and verify again.`,
        { reply_markup: { remove_keyboard: true } },
      );
    }
    return NextResponse.json({ ok: true });
  }

  await say(chat, "I only verify host phone numbers for LairHub. Start from the “Verify with Telegram” button on the site.");
  return NextResponse.json({ ok: true });
}
