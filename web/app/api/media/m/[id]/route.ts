import { NextResponse } from "next/server";
import { MANIFEST_ID, MIN_PHOTOS, MIN_VIDEO_SECONDS, bucket } from "@/lib/mediaServer";

export const dynamic = "force-dynamic";

/** GET manifest for a listing. Returns { photos: url[], video: url, videoSeconds } if it is valid. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!MANIFEST_ID.test(id)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const obj = await bucket().get(`m-${id}.json`);
  if (!obj) return NextResponse.json({ error: "not found" }, { status: 404 });
  const m = (await obj.json()) as { photos: string[]; video: string; videoSeconds: number; houseRules?: string; hostName?: string };
  if (!m.houseRules || m.photos.length < MIN_PHOTOS || m.videoSeconds < MIN_VIDEO_SECONDS - 0.5) {
    return NextResponse.json({ error: "invalid" }, { status: 404 });
  }
  const url = (k: string) => `/api/media/f/${k}`;
  return NextResponse.json(
    { photos: m.photos.map(url), video: url(m.video), videoSeconds: m.videoSeconds, houseRules: m.houseRules, hostName: m.hostName },
    { headers: { "cache-control": "public, max-age=300" } },
  );
}
