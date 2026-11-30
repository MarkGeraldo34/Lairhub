import { NextResponse } from "next/server";
import { env, tg } from "@/lib/telegramServer";

export const dynamic = "force-dynamic";

/**
 * One-time setup: open  https://<your-site>/api/telegram/setup?key=<TELEGRAM_WEBHOOK_SECRET>
 * in a browser. It tells Telegram to send bot messages to this site.
 */
export async function GET(req: Request) {
  const secret = env("TELEGRAM_WEBHOOK_SECRET");
  const url = new URL(req.url);
  if (!secret || url.searchParams.get("key") !== secret) return new NextResponse("forbidden", { status: 401 });
  const result = await tg("setWebhook", {
    url: `${url.origin}/api/telegram/webhook`,
    secret_token: secret,
    allowed_updates: ["message"],
  });
  return NextResponse.json(result);
}
