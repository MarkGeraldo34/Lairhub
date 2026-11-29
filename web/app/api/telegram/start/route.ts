import { NextResponse } from "next/server";
import { normalizePhone } from "@/lib/hostInfo";
import { env, putJson, type TgRecord } from "@/lib/telegramServer";

export const dynamic = "force-dynamic";

/** POST { phone } → { token, link }. The host opens `link` in Telegram and shares their contact with the bot. */
export async function POST(req: Request) {
  const username = env("TELEGRAM_BOT_USERNAME")?.replace(/^@/, "");
  if (!username || !env("TELEGRAM_BOT_TOKEN")) {
    return NextResponse.json({ error: "Telegram verification is not set up yet" }, { status: 503 });
  }
  const body = (await req.json().catch(() => null)) as { phone?: string } | null;
  const phone = normalizePhone(body?.phone ?? "");
  if (!phone) return NextResponse.json({ error: "Enter a valid phone number first" }, { status: 400 });

  const token = crypto.randomUUID().replace(/-/g, "");
  const rec: TgRecord = { phone, createdAt: Date.now(), status: "pending" };
  await putJson(`tg-${token}.json`, rec);
  return NextResponse.json({ token, link: `https://t.me/${username}?start=${token}` });
}
