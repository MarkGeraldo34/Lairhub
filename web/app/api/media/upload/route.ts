import { NextResponse } from "next/server";
import { MAX_PHOTO_BYTES, MAX_VIDEO_BYTES, PHOTO_TYPES, VIDEO_TYPES, bucket } from "@/lib/mediaServer";

export const dynamic = "force-dynamic";

/** POST /api/media/upload?kind=photo|video — raw file as the body. Returns { key }. */
export async function POST(req: Request) {
  const kind = new URL(req.url).searchParams.get("kind");
  const type = (req.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const length = Number(req.headers.get("content-length") ?? 0);

  const table = kind === "photo" ? PHOTO_TYPES : kind === "video" ? VIDEO_TYPES : null;
  if (!table) return NextResponse.json({ error: "kind must be photo or video" }, { status: 400 });
  const ext = table[type];
  if (!ext) return NextResponse.json({ error: `Unsupported ${kind} type: ${type || "unknown"}` }, { status: 415 });

  const max = kind === "photo" ? MAX_PHOTO_BYTES : MAX_VIDEO_BYTES;
  if (!length) return NextResponse.json({ error: "Missing content-length" }, { status: 411 });
  if (length > max) {
    return NextResponse.json({ error: `File too large (max ${Math.round(max / 1048576)} MB)` }, { status: 413 });
  }
  if (!req.body) return NextResponse.json({ error: "Empty body" }, { status: 400 });

  const key = `${crypto.randomUUID()}.${ext}`;
  const opts = { httpMetadata: { contentType: type } };
  const FLS = (globalThis as unknown as { FixedLengthStream?: new (n: number) => { readable: ReadableStream; writable: WritableStream } })
    .FixedLengthStream;
  if (FLS) {
    // Production (workerd): stream straight into R2 without buffering the whole video in memory.
    const { readable, writable } = new FLS(length);
    const piping = req.body.pipeTo(writable);
    await bucket().put(key, readable, opts);
    await piping;
  } else {
    // `next dev` runs in Node, which has no FixedLengthStream — buffer instead.
    await bucket().put(key, await req.arrayBuffer(), opts);
  }
  return NextResponse.json({ key });
}
