import { NextResponse } from "next/server";
import { TOKEN_RE, TOKEN_TTL_MS, getJson, type TgRecord } from "@/lib/telegramServer";

export const dynamic = "force-dynamic";

/** GET ?token=… → { status: "pending" | "verified" | "failed" | "expired", reason? } (polled by the host form) */
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  if (!TOKEN_RE.test(token)) return NextResponse.json({ status: "expired" }, { status: 404 });
  const rec = await getJson<TgRecord>(`tg-${token}.json`);
  if (!rec) return NextResponse.json({ status: "expired" }, { status: 404 });
  if (rec.status === "pending" && Date.now() - rec.createdAt > TOKEN_TTL_MS) {
    return NextResponse.json({ status: "expired" });
  }
  return NextResponse.json({ status: rec.status, reason: rec.reason }, { headers: { "cache-control": "no-store" } });
}
