import Link from "next/link";
import { activeChain } from "@/lib/chains";
import { CONTRACT_ADDRESS, configured } from "@/lib/contract";

const REPO = "https://github.com/MarkGeraldo34/Lairhub";

export default function Footer() {
  const explorer = activeChain.blockExplorers?.default.url ?? "";
  const live = process.env.NEXT_PUBLIC_NETWORK === "mainnet";
  return (
    <footer className="ft">
      <div className="wrap ft-in">
        <div className="ft-brand">
          <Link href="/" className="ft-logo" aria-label="LairHub home">
            <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
              <circle cx="16" cy="16" r="13" fill="#f6b95e" />
              <circle cx="22" cy="13" r="11" fill="#08141c" />
            </svg>
            <span>LairHub</span>
          </Link>
          <p>One night. One local. Paid only after you confirm your stay.</p>
          <span className="ft-net" data-live={live}>
            <i /> {live ? "Live on QIE Mainnet" : "QIE Testnet"}
          </span>
        </div>

        <nav className="ft-col" aria-label="Guests">
          <h4>Guests</h4>
          <Link href="/#rooms">Find a bed</Link>
          <Link href="/trips">My trips</Link>
          <Link href="/#how">How it works</Link>
        </nav>

        <nav className="ft-col" aria-label="Hosts">
          <h4>Hosts</h4>
          <Link href="/host">Open your spare room</Link>
          <Link href="/host">My listings</Link>
        </nav>

        <nav className="ft-col" aria-label="Trust">
          <h4>Trust</h4>
          {configured && explorer && (
            <a href={`${explorer}/address/${CONTRACT_ADDRESS}`} target="_blank" rel="noopener noreferrer">
              Escrow contract
            </a>
          )}
          <a href={REPO} target="_blank" rel="noopener noreferrer">
            Source code
          </a>
          <a href="https://qie.digital" target="_blank" rel="noopener noreferrer">
            About QIE
          </a>
        </nav>
      </div>
      <div className="wrap ft-base">
        <span>© 2026 LairHub</span>
        <span>Built on QIE for the QIE Hackathon</span>
      </div>
    </footer>
  );
}
