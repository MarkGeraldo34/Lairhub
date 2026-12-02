"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAccount, usePublicClient } from "wagmi";
import { useQuery } from "@tanstack/react-query";
import { formatEther, parseAbiItem } from "viem";
import { activeChain } from "@/lib/chains";
import { CONTRACT_ADDRESS, configured } from "@/lib/contract";
import { formatNight, shortAddr } from "@/lib/format";
import { useBookings, useListings } from "@/lib/hooks";

export type NoteKind = "confirmed" | "paid" | "booked" | "disputed" | "cancelled" | "resolved";
export type Note = {
  key: string;
  kind: NoteKind;
  title: string;
  body: string;
  bookingId: number;
  /** Unix seconds when we know it (from the chain log), else null. */
  time: number | null;
};

const CONFIRMED = parseAbiItem("event StayConfirmed(uint256 indexed bookingId, address indexed guest)");

/** Optional: the block your contract was deployed in. Makes the log lookup cheaper on big chains. */
const DEPLOY_BLOCK = process.env.NEXT_PUBLIC_DEPLOY_BLOCK ? BigInt(process.env.NEXT_PUBLIC_DEPLOY_BLOCK) : null;

/** Everything that happened to this host's rooms, newest first, with unread tracking. */
export function useHostNotifications() {
  const { address } = useAccount();
  const client = usePublicClient({ chainId: activeChain.id });
  const { bookings } = useBookings();
  const { listings } = useListings();
  const me = address?.toLowerCase();

  const mine = useMemo(() => bookings.filter((b) => b.host.toLowerCase() === me), [bookings, me]);
  const paidIds = mine.filter((b) => b.status === 2).map((b) => BigInt(b.id));

  // Which payouts came from the guest pressing "confirm" (vs the automatic release)?
  const logs = useQuery({
    queryKey: ["confirmed-logs", me, paidIds.map(String).join(",")],
    enabled: !!client && configured && paidIds.length > 0,
    staleTime: 30_000,
    queryFn: async () => {
      const get = (fromBlock: bigint | "earliest") =>
        client!.getLogs({ address: CONTRACT_ADDRESS, event: CONFIRMED, args: { bookingId: paidIds }, fromBlock, toBlock: "latest" });
      let found;
      try {
        found = await get(DEPLOY_BLOCK ?? "earliest");
      } catch {
        // Some nodes refuse a huge range: look at the most recent blocks instead.
        const head = await client!.getBlockNumber();
        found = await get(head > 200_000n ? head - 200_000n : 0n);
      }
      const out = new Map<number, number | null>();
      const stamps = new Map<bigint, number | null>();
      for (const l of found) {
        const bn = l.blockNumber!;
        if (!stamps.has(bn)) {
          try {
            stamps.set(bn, Number((await client!.getBlock({ blockNumber: bn })).timestamp));
          } catch {
            stamps.set(bn, null);
          }
        }
        out.set(Number(l.args.bookingId), stamps.get(bn) ?? null);
      }
      return out;
    },
  });

  const notes: Note[] = useMemo(() => {
    const confirmed = logs.data;
    const title = (listingId: number) => listings.find((l) => l.id === listingId)?.title ?? `Room #${listingId}`;
    const list: Note[] = [];
    for (const b of mine) {
      const room = title(b.listingId);
      const base = { bookingId: b.id, time: null as number | null };
      const amount = `${formatEther(b.amount)} QIE`;
      const night = formatNight(b.night);
      if (b.status === 2) {
        if (confirmed?.has(b.id)) {
          list.push({
            ...base,
            key: `${b.id}:confirmed`,
            kind: "confirmed",
            time: confirmed.get(b.id) ?? null,
            title: "Your guest confirmed their stay",
            body: `${shortAddr(b.guest)} confirmed the night of ${night} at ${room}. Your payment (${amount} before the platform fee) was released.`,
          });
        } else {
          list.push({
            ...base,
            key: `${b.id}:paid`,
            kind: "paid",
            title: "Payment released to you",
            body: `The confirm window ended for the night of ${night} at ${room}, so ${amount} was released automatically.`,
          });
        }
      } else if (b.status === 1) {
        list.push({
          ...base,
          key: `${b.id}:booked`,
          kind: "booked",
          title: "New booking",
          body: `${shortAddr(b.guest)} booked ${room} for the night of ${night}. ${amount} is held safely until they confirm.`,
        });
      } else if (b.status === 4) {
        list.push({
          ...base,
          key: `${b.id}:disputed`,
          kind: "disputed",
          title: "A guest reported a problem",
          body: `${shortAddr(b.guest)} raised a dispute for the night of ${night} at ${room}. The funds stay in escrow until it is resolved.`,
        });
      } else if (b.status === 3) {
        list.push({
          ...base,
          key: `${b.id}:cancelled`,
          kind: "cancelled",
          title: "Booking cancelled",
          body: `${shortAddr(b.guest)} cancelled the night of ${night} at ${room} and was refunded. The room is open again.`,
        });
      } else if (b.status === 5) {
        list.push({
          ...base,
          key: `${b.id}:resolved`,
          kind: "resolved",
          title: "Dispute resolved",
          body: `The dispute for the night of ${night} at ${room} was settled.`,
        });
      }
    }
    return list.sort((a, c) => c.bookingId - a.bookingId);
  }, [mine, logs.data, listings]);

  // Unread tracking is per wallet, kept in this browser.
  const storeKey = me ? `lh-seen-${me}` : null;
  const [seen, setSeen] = useState<string[]>([]);
  useEffect(() => {
    if (!storeKey) return setSeen([]);
    try {
      setSeen(JSON.parse(localStorage.getItem(storeKey) || "[]"));
    } catch {
      setSeen([]);
    }
  }, [storeKey]);
  const unread = useMemo(() => notes.filter((n) => !seen.includes(n.key)), [notes, seen]);
  const markAllSeen = useCallback(() => {
    if (!storeKey) return;
    const all = notes.map((n) => n.key);
    setSeen(all);
    try {
      localStorage.setItem(storeKey, JSON.stringify(all));
    } catch {}
  }, [notes, storeKey]);

  return { notes, unread, markAllSeen, isLoading: logs.isLoading };
}
