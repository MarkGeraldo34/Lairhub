"use client";

import { useEffect, useState } from "react";
import { useConnect, useConnectors } from "wagmi";

// Wallet apps that can open this site inside their own browser, where the wallet is available.
const APPS = [
  { name: "MetaMask", href: (u: string) => `https://metamask.app.link/dapp/${u.replace(/^https?:\/\//, "")}` },
  { name: "Trust Wallet", href: (u: string) => `https://link.trustwallet.com/open_url?coin_id=60&url=${encodeURIComponent(u)}` },
  { name: "Coinbase Wallet", href: (u: string) => `https://go.cb-w.com/dapp?cb_url=${encodeURIComponent(u)}` },
];

export default function WalletPicker() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState("");
  const connect = useConnect();
  const connectors = useConnectors();

  useEffect(() => setUrl(window.location.origin), []);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", k);
      document.body.style.overflow = "";
    };
  }, [open]);

  // Wallets the browser can actually reach (extension, or the page is inside a wallet app).
  const hasProvider = typeof window !== "undefined" && !!(window as unknown as { ethereum?: unknown }).ethereum;
  const found = connectors.filter((c) => c.type === "injected" || c.id !== "injected");
  const named = found.filter((c) => c.id !== "injected");
  const list = named.length > 0 ? named : hasProvider ? found : [];

  function pick(c: (typeof connectors)[number]) {
    connect.mutate({ connector: c }, { onSuccess: () => setOpen(false) });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <>
      <button onClick={() => setOpen(true)} disabled={connect.isPending}>
        {connect.isPending ? "Connecting…" : "Connect QIE Wallet"}
      </button>
      {open && (
        <div className="wp-back" onClick={() => setOpen(false)}>
          <div className="wp" role="dialog" aria-modal="true" aria-label="Connect a wallet" onClick={(e) => e.stopPropagation()}>
            <div className="wp-top">
              <h3>Connect a wallet</h3>
              <button className="ghost wp-x" aria-label="Close" onClick={() => setOpen(false)}>
                ×
              </button>
            </div>

            {list.length > 0 ? (
              <div className="wp-list">
                {list.map((c) => (
                  <button key={c.uid} className="wp-row" onClick={() => pick(c)} disabled={connect.isPending}>
                    {c.icon ? <img src={c.icon} alt="" width={28} height={28} /> : <span className="wp-ico">◆</span>}
                    <span>{c.id === "injected" ? "Browser wallet" : c.name}</span>
                  </button>
                ))}
              </div>
            ) : (
              <>
                <p className="small muted">
                  Phone browsers cannot talk to wallets directly. Open LairHub inside your wallet app to connect.
                </p>
                <div className="wp-list">
                  {APPS.map((a) => (
                    <a key={a.name} className="wp-row" href={a.href(url)}>
                      <span className="wp-ico">↗</span>
                      <span>Open in {a.name}</span>
                    </a>
                  ))}
                </div>
                <div className="wp-qie">
                  <strong>Using QIE Wallet?</strong>
                  <p className="small muted">Open the QIE Wallet app, go to its browser, and visit this address.</p>
                  <button className="ghost" onClick={copy}>
                    {copied ? "Copied" : "Copy site address"}
                  </button>
                </div>
              </>
            )}
            {connect.error && <p className="small wp-err">{connect.error.message.split("\n")[0]}</p>}
          </div>
        </div>
      )}
    </>
  );
}
