import { custom } from "viem";

type RpcBody = Record<string, unknown> | Record<string, unknown>[];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RpcReply = any;

function attempt(url: string, body: RpcBody, timeoutMs: number): Promise<RpcReply> {
  return fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  }).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });
}

/** Ask several RPC servers at once and take the first answer, so one slow/dead server never stalls the site. */
function raceTier(urls: readonly string[], body: RpcBody, timeoutMs: number): Promise<RpcReply> {
  return new Promise((resolve, reject) => {
    let failed = 0;
    urls.forEach((u) =>
      attempt(u, body, timeoutMs).then(resolve, () => {
        if (++failed === urls.length) reject(new Error("All RPC servers failed"));
      }),
    );
  });
}

/** First 3 servers race together; the rest are only tried if all of those fail. */
export async function rpcRace(urls: readonly string[], body: RpcBody, timeoutMs = 6000): Promise<RpcReply> {
  const first = urls.slice(0, 3);
  const rest = urls.slice(3);
  try {
    return await raceTier(first, body, timeoutMs);
  } catch (e) {
    if (rest.length === 0) throw e;
    return raceTier(rest, body, timeoutMs);
  }
}

/** viem transport that uses rpcRace (replaces `fallback(http(...))`, which waits for each dead server in turn). */
export function raceTransport(urls: readonly string[]) {
  return custom(
    {
      async request({ method, params }: { method: string; params?: unknown }) {
        const j = await rpcRace(urls, { jsonrpc: "2.0", id: 1, method, params });
        if (j.error) throw Object.assign(new Error(j.error.message), { code: j.error.code, data: j.error.data });
        return j.result;
      },
    },
    { retryCount: 1 },
  );
}
