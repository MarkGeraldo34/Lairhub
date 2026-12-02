"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAccount, useDisconnect, useSwitchChain } from "wagmi";
import WalletPicker from "@/components/WalletPicker";
import { activeChain } from "@/lib/chains";
import { BOOKED, configured } from "@/lib/contract";
import { useBookings } from "@/lib/hooks";
import { useHostNotifications } from "@/lib/notifications";
import { shortAddr } from "@/lib/format";

export default function Header() {
  const path = usePathname();
  const { address, isConnected, chainId } = useAccount();
  const { disconnect } = useDisconnect();
  const switchChain = useSwitchChain();

  const link = (href: string, label: React.ReactNode) => (
    <Link href={href} className={path === href ? "nav on" : "nav"}>
      {label}
    </Link>
  );

  const { bookings } = useBookings();
  const { unread } = useHostNotifications();
  const nowS = Math.floor(Date.now() / 1000);
  const due = !!address && bookings.some((b) => b.guest.toLowerCase() === address.toLowerCase() && b.status === BOOKED && nowS >= b.releaseAt);

  return (
    <>
      <header className="bar">
        <div className="wrap barin">
          <Link href="/" className="logo">
            <span className="moon" aria-hidden /> LairHub
          </Link>
          <nav>
            {link("/", "Find a bed")}
            {link("/trips", due ? <>My trips <i className="due-dot" aria-label="A stay is waiting for your confirmation" /></> : "My trips")}
            {link("/host", "Host")}
            {isConnected && link("/notifications", unread.length > 0 ? <>Notifications <b className="nt-badge">{unread.length > 9 ? "9+" : unread.length}</b></> : "Notifications")}
          </nav>
          <div className="wallet">
            {isConnected ? (
              <>
                <span className="pill">{shortAddr(address)}</span>
                <button className="ghost" onClick={() => disconnect()}>
                  Disconnect
                </button>
              </>
            ) : (
              <WalletPicker />
            )}
          </div>
        </div>
      </header>

      {!configured && (
        <div className="notice">
          Contract not configured. Deploy <code>StayEscrow</code> and set <code>NEXT_PUBLIC_CONTRACT_ADDRESS</code>.
        </div>
      )}
      {isConnected && chainId !== activeChain.id && (
        <div className="notice">
          Wrong network. This app runs on {activeChain.name} (chain {activeChain.id}).{" "}
          <button onClick={() => switchChain.mutate({ chainId: activeChain.id })} disabled={switchChain.isPending}>
            Switch network
          </button>
        </div>
      )}
    </>
  );
}
