"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useReadContract, useReadContracts } from "wagmi";
import type { Media } from "./media";
import { CONTRACT, configured, releaseAtOf, autoReleaseAtOf } from "./contract";

export type Listing = {
  id: number;
  host: `0x${string}`;
  price: bigint;
  active: boolean;
  title: string;
  area: string;
  uri: string;
  media?: Media | null;
};

export type BookingRow = {
  id: number;
  listingId: number;
  guest: `0x${string}`;
  host: `0x${string}`;
  amount: bigint;
  night: number;
  feeBps: number;
  status: number;
  /** Guest can confirm from here (09:00 UTC the morning after). */
  releaseAt: number;
  /** If the guest hasn't confirmed or disputed by here, the host can be paid anyway. */
  autoReleaseAt: number;
};

const ids = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

let freshUntil = 0;
/** Call after a transaction so the next listings fetch skips the 20 s edge cache. */
export function markFresh() {
  freshUntil = Date.now() + 60_000;
}

type ListingsPayload = { listings: (Omit<Listing, "price"> & { price: string })[] };
const CACHE_KEY = "lairhub:listings:v1";

async function fetchListings(): Promise<Listing[]> {
  const r = await fetch(freshUntil > Date.now() ? "/api/listings?fresh=1" : "/api/listings");
  if (!r.ok) throw new Error("Could not load listings");
  const raw = await r.text();
  try {
    localStorage.setItem(CACHE_KEY, raw);
  } catch {}
  return (JSON.parse(raw) as ListingsPayload).listings.map((l) => ({ ...l, price: BigInt(l.price) }));
}

export function useListings() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["listings"], queryFn: fetchListings, enabled: configured, staleTime: 15_000 });
  // Paint last visit's rooms instantly while the fresh list loads.
  useEffect(() => {
    if (qc.getQueryData(["listings"])) return;
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) {
        const listings = (JSON.parse(raw) as ListingsPayload).listings.map((l) => ({ ...l, price: BigInt(l.price) }));
        qc.setQueryData(["listings"], listings, { updatedAt: 0 });
      }
    } catch {}
  }, [qc]);
  return { listings: q.data ?? [], isLoading: configured && !q.data && q.isLoading };
}

export function useBookings() {
  const count = useReadContract({ ...CONTRACT, functionName: "bookingCount", query: { enabled: configured } });
  const n = Number(count.data ?? 0n);
  const res = useReadContracts({
    contracts: ids(n).map((id) => ({ ...CONTRACT, functionName: "bookings" as const, args: [BigInt(id)] as const })),
    query: { enabled: configured && n > 0 },
  });
  const bookings: BookingRow[] = (res.data ?? []).flatMap((r, i) => {
    if (r.status !== "success") return [];
    const [listingId, guest, host, amount, night, feeBps, status] = r.result as readonly [
      bigint,
      `0x${string}`,
      `0x${string}`,
      bigint,
      bigint,
      number,
      number,
    ];
    return [
      {
        id: i + 1,
        listingId: Number(listingId),
        guest,
        host,
        amount,
        night: Number(night),
        feeBps,
        status,
        releaseAt: releaseAtOf(Number(night)),
        autoReleaseAt: autoReleaseAtOf(Number(night)),
      },
    ];
  });
  return { bookings, isLoading: count.isLoading || res.isLoading };
}

export function usePending(address?: `0x${string}`) {
  return useReadContract({
    ...CONTRACT,
    functionName: "pending",
    args: address ? [address] : undefined,
    query: { enabled: configured && !!address },
  });
}
