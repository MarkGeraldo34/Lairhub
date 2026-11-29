import { FILE_KEY, bucket } from "@/lib/mediaServer";

export const dynamic = "force-dynamic";

/** Serves an uploaded photo/video, with Range support so video can seek (needed on iOS Safari). */
export async function GET(req: Request, ctx: { params: Promise<{ key: string }> }) {
  const { key } = await ctx.params;
  if (!FILE_KEY.test(key)) return new Response("Not found", { status: 404 });

  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  const head = await bucket().head(key);
  if (!head) return new Response("Not found", { status: 404 });

  const headers = new Headers({
    "content-type": head.httpMetadata?.contentType ?? "application/octet-stream",
    "cache-control": "public, max-age=31536000, immutable",
    "accept-ranges": "bytes",
    etag: head.httpEtag,
  });

  if (range && (range[1] || range[2])) {
    const size = head.size;
    let start = range[1] ? Number(range[1]) : Math.max(size - Number(range[2]), 0);
    let end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end || start >= size) {
      return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
    }
    const obj = await bucket().get(key, { range: { offset: start, length: end - start + 1 } });
    if (!obj) return new Response("Not found", { status: 404 });
    headers.set("content-range", `bytes ${start}-${end}/${size}`);
    headers.set("content-length", String(end - start + 1));
    return new Response(obj.body, { status: 206, headers });
  }

  const obj = await bucket().get(key);
  if (!obj) return new Response("Not found", { status: 404 });
  headers.set("content-length", String(head.size));
  return new Response(obj.body, { headers });
}
