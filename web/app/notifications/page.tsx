"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAccount } from "wagmi";
import { formatTime } from "@/lib/format";
import { useHostNotifications, type NoteKind } from "@/lib/notifications";

const ICON: Record<NoteKind, React.ReactNode> = {
  confirmed: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  paid: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v8M9.5 10.5h4a1.5 1.5 0 0 1 0 3h-3" />
    </>
  ),
  booked: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="3" />
      <path d="M8 3v4M16 3v4M4 10h16" />
    </>
  ),
  disputed: <path d="M12 8v5M12 16.5v.01M4.5 19h15L12 5z" />,
  cancelled: <path d="M6 6l12 12M18 6L6 18" />,
  resolved: <path d="M4 12h6l2 3 2-6 2 3h4" />,
};

export default function Notifications() {
  const { isConnected } = useAccount();
  const { notes, unread, markAllSeen, isLoading } = useHostNotifications();
  const fresh = useRef<Set<string>>(new Set());
  const [ready, setReady] = useState(false);

  // Remember what was new when the page opened, then mark everything as read.
  useEffect(() => {
    if (ready || notes.length === 0) return;
    fresh.current = new Set(unread.map((n) => n.key));
    setReady(true);
    const t = setTimeout(markAllSeen, 1200);
    return () => clearTimeout(t);
  }, [notes, unread, ready, markAllSeen]);

  if (!isConnected)
    return (
      <div className="nt">
        <h2>Notifications</h2>
        <p className="muted">Connect your wallet to see updates about your rooms.</p>
      </div>
    );

  return (
    <div className="nt">
      <header className="nt-head">
        <div>
          <h2>Notifications</h2>
          <p className="muted small">Bookings, confirmations and payouts for the rooms you host.</p>
        </div>
        {unread.length > 0 && <span className="nt-new">{unread.length} new</span>}
      </header>

      {isLoading && notes.length === 0 && <p className="muted">Loading…</p>}
      {!isLoading && notes.length === 0 && (
        <div className="nt-empty">
          <span aria-hidden="true">🔔</span>
          <strong>Nothing yet</strong>
          <p className="muted small">When a guest books, confirms their stay or raises a problem, it shows up here.</p>
          <Link href="/host" className="btn">
            Open your spare room
          </Link>
        </div>
      )}

      <ul className="nt-list">
        {notes.map((n, i) => (
          <li key={n.key} className={`nt-item k-${n.kind}${fresh.current.has(n.key) ? " is-new" : ""}`} style={{ ["--i" as string]: i }}>
            <span className="nt-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                {ICON[n.kind]}
              </svg>
            </span>
            <div className="nt-body">
              <strong>{n.title}</strong>
              <p>{n.body}</p>
              <span className="nt-meta">
                {n.time ? formatTime(n.time) : `Booking #${n.bookingId}`}
              </span>
            </div>
            {fresh.current.has(n.key) && <i className="nt-dot" aria-label="New" />}
          </li>
        ))}
      </ul>
    </div>
  );
}
