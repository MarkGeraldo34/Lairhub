import { NextResponse } from "next/server";
import { decodeFunctionResult, encodeFunctionData } from "viem";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { activeChain } from "@/lib/chains";
import { abi, CONTRACT_ADDRESS, configured } from "@/lib/contract";
import { rpcRace } from "@/lib/rpc";
import { MANIFEST_ID, MIN_PHOTOS, MIN_VIDEO_SECONDS, bucket } from "@/lib/mediaServer";

export const dynamic = "force-dynamic";

const urls = activeChain.rpcUrls.default.http;
const call = (data: `0x${string}`) => ({ to: CONTRACT_ADDRESS, data });

/**
 * All listings plus their media in ONE response: two RPC round trips (count, then every listing in a single
 * JSON-RPC batch) and direct R2 reads. Cached at the edge for 20 s, so most visitors never touch the chain.
 * `?fresh=1` skips the cache read (used right after the user publishes or books).
 */
export async function GET(req: Request) {
  if (!configured) return NextResponse.json({ listings: [] });
  const url = new URL(req.url);
  const cacheKey = new Request(`${url.origin}/api/listings`);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const edge = (globalThis as any).caches?.default as Cache | undefined;

  if (edge && !url.searchParams.has("fresh")) {
    const hit = await edge.match(cacheKey).catch(() => undefined);
    if (hit) return hit;
  }

  try {
    const countReply = await rpcRace(urls, {
      jsonrpc: "2.0",
      id: 1,
      method: "eth_call",
      params: [call(encodeFunctionData({ abi, functionName: "listingCount" })), "latest"],
    });
    const count = Number(decodeFunctionResult({ abi, functionName: "listingCount", data: countReply.result }));

    const batch = Array.from({ length: count }, (_, i) => ({
      jsonrpc: "2.0",
      id: i + 1,
      method: "eth_call",
      params: [call(encodeFunctionData({ abi, functionName: "listings", args: [BigInt(i + 1)] })), "latest"],
    }));
    const replies: { id: number; result?: `0x${string}` }[] = count ? await rpcRace(urls, batch) : [];

    const b = bucket();
    const listings = await Promise.all(
      replies
        .filter((r) => r.result)
        .map(async (r) => {
          const [host, price, active, title, area, uri] = decodeFunctionResult({
            abi,
            functionName: "listings",
            data: r.result!,
          }) as readonly [string, bigint, boolean, string, string, string];
          let media = null;
          const id = /^media:(.+)$/.exec(uri)?.[1];
          if (id && MANIFEST_ID.test(id)) {
            const obj = await b.get(`m-${id}.json`);
            if (obj) {
              const m = await obj.json<{ photos: string[]; video: string; videoSeconds: number; houseRules?: string; hostName?: string }>();
              if (m.houseRules && m.photos.length >= MIN_PHOTOS && m.videoSeconds >= MIN_VIDEO_SECONDS - 0.5) {
                media = {
                  photos: m.photos.map((k) => `/api/media/f/${k}`),
                  video: `/api/media/f/${m.video}`,
                  videoSeconds: m.videoSeconds,
                  houseRules: m.houseRules,
                  hostName: m.hostName,
                };
              }
            }
          }
          return { id: r.id, host, price: price.toString(), active, title, area, uri, media };
        }),
    );
    listings.sort((a, c) => a.id - c.id);

    const res = NextResponse.json({ listings, at: Date.now() });
    res.headers.set("cache-control", "public, max-age=0, s-maxage=20, stale-while-revalidate=60");
    if (edge) {
      const copy = res.clone();
      try {
        getCloudflareContext().ctx.waitUntil(edge.put(cacheKey, copy));
      } catch {
        /* no cache in dev */
      }
    }
    return res;
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "chain unreachable" }, { status: 502 });
  }
}
