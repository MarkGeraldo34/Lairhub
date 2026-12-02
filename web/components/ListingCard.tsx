"use client";

import RulesList from "@/components/RulesList";
import { useState } from "react";
import { useAccount, useReadContract } from "wagmi";
import { formatEther } from "viem";
import { BOOKED, CONTRACT, releaseAtOf } from "@/lib/contract";
import { dateToNight, nightToISO, todayNight, formatNight, shortAddr } from "@/lib/format";
import type { Listing } from "@/lib/hooks";
import DeleteListing from "./DeleteListing";
import Gallery from "./Gallery";
import TxButton from "./TxButton";
import type { Media } from "@/lib/media";

export default function ListingCard({ listing, media }: { listing: Listing; media?: Media | null }) {
  const { address, isConnected } = useAccount();
  const [date, setDate] = useState("");
  const night = dateToNight(date);
  const valid = night !== null && night >= todayNight();

  const taken = useReadContract({
    ...CONTRACT,
    functionName: "nightTaken",
    args: night !== null ? [BigInt(listing.id), BigInt(night)] : undefined,
    query: { enabled: valid },
  });

  const mine = address?.toLowerCase() === listing.host.toLowerCase();

  // One booking at a time: while a guest holds the room, the card shows it as taken.
  const active = useReadContract({
    ...CONTRACT,
    functionName: "activeBooking",
    args: [BigInt(listing.id)],
    query: { refetchInterval: 20_000 },
  });
  const activeId = (active.data as bigint | undefined) ?? 0n;
  const held = useReadContract({
    ...CONTRACT,
    functionName: "bookings",
    args: [activeId],
    query: { enabled: activeId > 0n },
  });
  const booked = activeId > 0n;
  const heldRow = held.data as readonly [bigint, `0x${string}`, `0x${string}`, bigint, bigint, number, number] | undefined;
  const heldNight = heldRow ? Number(heldRow[4]) : null;
  const inUse = heldNight !== null && Date.now() / 1000 >= heldNight * 86400;
  const dueToConfirm = !!heldRow && heldRow[6] === BOOKED && heldNight !== null && Date.now() / 1000 >= releaseAtOf(heldNight);
  const bookedByMe = !!heldRow && address?.toLowerCase() === heldRow[1].toLowerCase();

  // A colour for the host's avatar, derived from their address.
  const hue = parseInt(listing.host.slice(2, 8), 16) % 360;
  const avatar = `linear-gradient(135deg, hsl(${hue} 70% 62%), hsl(${(hue + 55) % 360} 70% 42%))`;

  // Cursor spotlight (mouse only).
  function spot(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  }

  return (
    <article className={`lc${booked ? " is-booked" : ""}`} onPointerMove={spot}>
      <div className="lc-media">
        {media ? <Gallery media={media} title={listing.title} /> : <div className="lc-noimg" />}
        {booked && (
          <span className={`lc-stamp${inUse ? " live" : ""}`} aria-label={inUse ? "Room in use" : "Room booked"}>
            <i />
            {inUse ? "In use" : "Booked"}
          </span>
        )}
        <div className="lc-chips">
        <span className="lc-chip lc-area">
          <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
            <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="12" cy="9.5" r="2.4" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
          <span className="lc-ct">{listing.area}</span>
        </span>
        <span className="lc-chip lc-price">
          <b>{formatEther(listing.price)}</b> QIE <i>per night</i>
        </span>
        </div>
      </div>

      <div className="lc-body">
        <h3>{listing.title}</h3>
        <div className="lc-host">
          <span className="lc-av" style={{ background: avatar }} aria-hidden="true" />
          <span>
            Hosted by <b>{media?.hostName || shortAddr(listing.host)}</b>
          </span>
        </div>
        {media?.houseRules && (
          <details className="lc-rules">
            <summary>House rules</summary>
            <RulesList text={media.houseRules} />
            <div className="lc-note">
              <span className="lc-note-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16">
                  <path d="M6.6 3h3l1.5 4-2 1.3a11 11 0 0 0 5.6 5.6l1.3-2 4 1.5v3A2.6 2.6 0 0 1 17.4 19C10.6 18.6 5.4 13.4 5 6.6A2.6 2.6 0 0 1 6.6 3z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                </svg>
              </span>
              <span>The host&apos;s phone number is shared with you once you book.</span>
            </div>
          </details>
        )}
      </div>

      {listing.active ? (
        <div className="lc-ticket">
          {booked ? (
            <>
            <details className={`lc-taken${inUse ? " live" : ""}`}>
              <summary>
                <span className="lc-taken-ico" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="20" height="20">
                    <path d="M4 20V8l8-5 8 5v12M9 20v-6h6v6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
                  </svg>
                </span>
                <strong>{bookedByMe ? "You booked this room" : inUse ? "A guest is staying here" : "This room is booked"}</strong>
                <svg className="lc-chev" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </summary>
              <div className="lc-taken-body">
                {heldNight !== null && (
                  <p>
                    <b>{inUse ? "Night of" : "Reserved for"}</b> {formatNight(heldNight)}
                  </p>
                )}
                <p>One guest at a time. The room opens again after the stay.</p>
              </div>
            </details>
          {bookedByMe && dueToConfirm && (
            <div className="lc-confirm">
              <p className="small">Did your stay happen? Confirming pays the host.</p>
              <TxButton label="Confirm your stay" functionName="confirmStay" args={[activeId]} />
            </div>
          )}
            </>
          ) : (
            <>
          <label>
            Pick your night
            <input type="date" min={nightToISO(todayNight())} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          {valid && taken.data === true && <p className="err small">That night is already booked.</p>}
          {valid && taken.data === false && <p className="ok small">{formatNight(night!)} is free.</p>}
            </>
          )}
          {mine ? (
            <>
              <p className="small muted">This is your listing.</p>
              <DeleteListing listing={listing} />
            </>
          ) : booked ? null : !isConnected ? (
            <p className="small muted">Connect your wallet to book.</p>
          ) : (
            <TxButton
              label={`Book & pay ${formatEther(listing.price)} QIE`}
              functionName="bookNight"
              args={[BigInt(listing.id), BigInt(night ?? 0)]}
              value={listing.price}
              disabled={!valid || taken.data === true}
              onDone={() => setDate("")}
            />
          )}
        </div>
      ) : (
        <div className="lc-ticket">
          <p className="small muted">Not accepting guests right now.</p>
        </div>
      )}
    </article>
  );
}
