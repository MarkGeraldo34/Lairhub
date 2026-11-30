import { getCloudflareContext } from "@opennextjs/cloudflare";
import { bucket } from "@/lib/mediaServer";

export const TOKEN_RE = /^[a-f0-9]{32}$/;
export const TOKEN_TTL_MS = 60 * 60_000; // a verification link works for 1 hour
export const VERIFIED_TTL_MS = 24 * 60 * 60_000; // a verified phone can be used to publish for 24 hours

export type TgRecord = {
  phone: string; // E.164 the host typed on the site
  createdAt: number;
  status: "pending" | "verified" | "failed";
  reason?: string;
  chatId?: number;
};

/** Worker secrets live in the Cloudflare env; fall back to process.env (local dev). */
export function env(name: string): string | undefined {
  try {
    const v = (getCloudflareContext().env as unknown as Record<string, unknown>)[name];
    if (typeof v === "string" && v) return v;
  } catch {
    /* not in a Worker */
  }
  return process.env[name] || undefined;
}

export async function getJson<T>(key: string): Promise<T | null> {
  const o = await bucket().get(key);
  return o ? await o.json<T>() : null;
}

export async function putJson(key: string, value: unknown) {
  await bucket().put(key, JSON.stringify(value), { httpMetadata: { contentType: "application/json" } });
}

/** Call the Telegram Bot API. TELEGRAM_API_BASE exists only so tests can point at a mock server. */
export async function tg(method: string, body: Record<string, unknown>) {
  const token = env("TELEGRAM_BOT_TOKEN");
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not set");
  const base = env("TELEGRAM_API_BASE") ?? "https://api.telegram.org";
  const r = await fetch(`${base}/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return r.json() as Promise<{ ok: boolean; description?: string }>;
}

export const digits = (s: string) => s.replace(/\D/g, "");
export const mask = (p: string) => (p.length > 6 ? `${p.slice(0, 4)}•••${p.slice(-3)}` : "•••");
