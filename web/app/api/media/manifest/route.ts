import { NextResponse } from "next/server";
import { TOKEN_RE, VERIFIED_TTL_MS, getJson, type TgRecord } from "@/lib/telegramServer";
import { cleanName, cleanRules, normalizePhone } from "@/lib/hostInfo";
import { FILE_KEY, MAX_PHOTOS, MIN_PHOTOS, MIN_VIDEO_SECONDS, bucket } from "@/lib/mediaServer";

export const dynamic = "force-dynamic";

/**
 * POST { photos: string[], video: string, videoSeconds: number }
 * plus houseRules and phone (both required). Checks the files really exist (≥3 photos, 1 video) and stores a manifest. The returned id goes on-chain
 * as the listing uri ("media:<id>"). The site only shows listings whose manifest passes these rules.
 */
export async function POST(req: Request) {
  let body: { photos?: unknown; video?: unknown; videoSeconds?: unknown; houseRules?: unknown; hostName?: unknown; phone?: unknown; tgToken?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const photos = Array.isArray(body.photos) ? (body.photos as unknown[]).filter((k): k is string => typeof k === "string") : [];
  const video = typeof body.video === "string" ? body.video : "";
  const seconds = Number(body.videoSeconds);

  const houseRules = cleanRules(typeof body.houseRules === "string" ? body.houseRules : "");
  const hostName = cleanName(typeof body.hostName === "string" ? body.hostName : "");
  const phone = normalizePhone(typeof body.phone === "string" ? body.phone : "");
  if (!houseRules) return NextResponse.json({ error: "House rules are required (10–1000 characters)" }, { status: 422 });
  if (!hostName) return NextResponse.json({ error: "Your name is required (2–40 characters, no links)" }, { status: 422 });
  if (!phone) return NextResponse.json({ error: "A valid phone number is required" }, { status: 422 });

  // The phone must have been proven via the Telegram bot, and be the same number that is being published.
  const tgToken = typeof body.tgToken === "string" ? body.tgToken : "";
  const rec = TOKEN_RE.test(tgToken) ? await getJson<TgRecord>(`tg-${tgToken}.json`) : null;
  if (!rec || rec.status !== "verified" || rec.phone !== phone || Date.now() - rec.createdAt > VERIFIED_TTL_MS) {
    return NextResponse.json({ error: "Verify your phone number with Telegram first" }, { status: 422 });
  }

  const uniquePhotos = Array.from(new Set(photos));
  if (uniquePhotos.length < MIN_PHOTOS) {
    return NextResponse.json({ error: `At least ${MIN_PHOTOS} photos are required` }, { status: 422 });
  }
  if (uniquePhotos.length > MAX_PHOTOS) {
    return NextResponse.json({ error: `At most ${MAX_PHOTOS} photos` }, { status: 422 });
  }
  if (!Number.isFinite(seconds) || seconds < MIN_VIDEO_SECONDS - 0.5) {
    return NextResponse.json({ error: `The video must be at least ${MIN_VIDEO_SECONDS} seconds long` }, { status: 422 });
  }
  if (!FILE_KEY.test(video) || !/\.(mp4|webm|mov)$/.test(video) || !uniquePhotos.every((k) => FILE_KEY.test(k) && /\.(jpg|png|webp)$/.test(k))) {
    return NextResponse.json({ error: "Invalid file keys" }, { status: 400 });
  }

  const b = bucket();
  const heads = await Promise.all([...uniquePhotos, video].map((k) => b.head(k)));
  if (heads.some((h: unknown) => !h)) return NextResponse.json({ error: "A file was not uploaded" }, { status: 422 });

  const id = crypto.randomUUID();
  const manifest = { v: 1, photos: uniquePhotos, video, videoSeconds: Math.round(seconds), houseRules, hostName, createdAt: Date.now() };
  await b.put(`m-${id}.json`, JSON.stringify(manifest), { httpMetadata: { contentType: "application/json" } });
  // The phone number is stored apart from the public manifest and only released to guests who have booked.
  await b.put(`ph-${id}.json`, JSON.stringify({ phone }), { httpMetadata: { contentType: "application/json" } });
  return NextResponse.json({ id });
}
