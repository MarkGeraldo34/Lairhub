import { NextResponse } from "next/server";
import { decodeFunctionResult, encodeFunctionData, isAddress, verifyMessage } from "viem";
import { activeChain } from "@/lib/chains";
import { abi, CONTRACT_ADDRESS } from "@/lib/contract";
import { rpcRace } from "@/lib/rpc";
import { contactMessage } from "@/lib/hostInfo";
import { MANIFEST_ID, bucket } from "@/lib/mediaServer";

export const dynamic = "force-dynamic";

const urls = activeChain.rpcUrls.default.http;
const BOOKED = 1, PAID = 2, DISPUTED = 4;

type Ethcall = { jsonrpc: "2.0"; id: number; method: "eth_call"; params: [{ to: string; data: string }, "latest"] };
const ethCall = (id: number, data: `0x${string}`): Ethcall => ({ jsonrpc: "2.0", id, method: "eth_call", params: [{ to: CONTRACT_ADDRESS, data }, "latest"] });

/**
 * POST { listingId, address, timestamp, signature } → { phone }.
 * The guest signs a short message (free, no gas); we verify the signature, check on-chain that this wallet
 * really has a booking on that listing, and only then reveal the host's phone number.
 */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as {
    listingId?: number; address?: string; timestamp?: number; signature?: `0x${string}`;
  } | null;
  const listingId = Number(b?.listingId);
  const ts = Number(b?.timestamp);
  if (!b || !Number.isInteger(listingId) || listingId < 1 || !b.address || !isAddress(b.address) || !b.signature) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > 10 * 60_000) {
    return NextResponse.json({ error: "Signature expired — try again" }, { status: 401 });
  }
  const ok = await verifyMessage({
    address: b.address,
    message: contactMessage(listingId, b.address, ts),
    signature: b.signature,
  }).catch(() => false);
  if (!ok) return NextResponse.json({ error: "Signature does not match this wallet" }, { status: 401 });

  try {
    const countReply = await rpcRace(urls, ethCall(1, encodeFunctionData({ abi, functionName: "bookingCount" })));
    const count = Number(decodeFunctionResult({ abi, functionName: "bookingCount", data: countReply.result }));
    const batch = [
      ethCall(0, encodeFunctionData({ abi, functionName: "listings", args: [BigInt(listingId)] })),
      ...Array.from({ length: count }, (_, i) => ethCall(i + 1, encodeFunctionData({ abi, functionName: "bookings", args: [BigInt(i + 1)] }))),
    ];
    const replies: { id: number; result?: `0x${string}` }[] = await rpcRace(urls, batch);

    const hasBooking = replies.some((r) => {
      if (r.id === 0 || !r.result) return false;
      const [lid, guest, , , , , status] = decodeFunctionResult({ abi, functionName: "bookings", data: r.result }) as readonly [bigint, string, string, bigint, bigint, number, number];
      return Number(lid) === listingId && guest.toLowerCase() === b.address!.toLowerCase() && [BOOKED, PAID, DISPUTED].includes(status);
    });
    if (!hasBooking) return NextResponse.json({ error: "You need a booking for this room to see the host's number" }, { status: 403 });

    const listingReply = replies.find((r) => r.id === 0)?.result;
    if (!listingReply) return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    const uri = (decodeFunctionResult({ abi, functionName: "listings", data: listingReply }) as readonly unknown[])[5] as string;
    const id = /^media:(.+)$/.exec(uri)?.[1];
    if (!id || !MANIFEST_ID.test(id)) return NextResponse.json({ error: "No contact on file" }, { status: 404 });
    const obj = await bucket().get(`ph-${id}.json`);
    if (!obj) return NextResponse.json({ error: "No contact on file" }, { status: 404 });
    const { phone } = await obj.json<{ phone: string }>();
    return NextResponse.json({ phone }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "chain unreachable" }, { status: 502 });
  }
}
