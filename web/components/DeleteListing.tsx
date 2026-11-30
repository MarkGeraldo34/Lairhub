"use client";

import { useState } from "react";
import TxButton from "@/components/TxButton";
import { useBookings, type Listing } from "@/lib/hooks";

const CANCELLED = 3;

/**
 * Host-only. "Delete" switches the listing off and clears its details on chain, so it disappears from the site.
 * It is blocked once a guest has paid for it: any booking that was not cancelled and refunded counts as paid.
 * Render this only for the listing's own host.
 */
export default function DeleteListing({ listing, compact }: { listing: Listing; compact?: boolean }) {
  const { bookings } = useBookings();
  const [confirming, setConfirming] = useState(false);
  const paid = bookings.some((b) => b.listingId === listing.id && b.status !== CANCELLED);

  if (paid) {
    return (
      <div className={compact ? "del del-c" : "del"}>
        <button type="button" className="danger" disabled title="A guest has paid for this listing">
          Delete listing
        </button>
        <p className="muted small">Can&apos;t delete: a guest has paid for this listing.</p>
      </div>
    );
  }

  if (!confirming) {
    return (
      <div className={compact ? "del del-c" : "del"}>
        <button type="button" className="danger" onClick={() => setConfirming(true)}>
          Delete listing
        </button>
      </div>
    );
  }

  return (
    <div className={compact ? "del del-c" : "del"}>
      <p className="small">Delete this listing? It will be removed from the site for good.</p>
      <div className="actions">
        <TxButton
          label="Yes, delete"
          functionName="updateListing"
          args={[BigInt(listing.id), listing.price, false, ""]}
          variant="danger"
          onDone={() => setConfirming(false)}
        />
        <button type="button" className="ghost" onClick={() => setConfirming(false)}>
          Keep it
        </button>
      </div>
    </div>
  );
}
