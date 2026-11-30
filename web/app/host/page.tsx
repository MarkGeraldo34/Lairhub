"use client";

import RulesEditor from "@/components/RulesEditor";
import LocationSearch from "@/components/LocationSearch";
import { useState } from "react";
import { useAccount } from "wagmi";
import { formatEther, parseEther } from "viem";
import TxButton from "@/components/TxButton";
import MediaUploader from "@/components/MediaUploader";
import TelegramVerify from "@/components/TelegramVerify";
import PendingBanner from "@/components/PendingBanner";
import DeleteListing from "@/components/DeleteListing";
import { useBookings, useListings } from "@/lib/hooks";
import { BOOKED, STATUS } from "@/lib/contract";
import { formatNight, formatTime, shortAddr } from "@/lib/format";
import { mediaId } from "@/lib/media";
import { MAX_NAME, MAX_RULES, MIN_RULES, cleanName, cleanRules, normalizePhone } from "@/lib/hostInfo";

function parsePrice(v: string): bigint | null {
  try {
    const p = parseEther(v.trim());
    return p > 0n ? p : null;
  } catch {
    return null;
  }
}

export default function Host() {
  const { address, isConnected } = useAccount();
  const { listings } = useListings();
  const { bookings } = useBookings();
  const [title, setTitle] = useState("");
  const [area, setArea] = useState("");
  const [uri, setUri] = useState<string | null>(null);
  const [mediaKey, setMediaKey] = useState(0);
  const [price, setPrice] = useState("");
  const [hostName, setHostName] = useState("");
  const [phone, setPhone] = useState("");
  const [rules, setRules] = useState("");
  const [tgToken, setTgToken] = useState<string | null>(null);
  const now = Math.floor(Date.now() / 1000);

  if (!isConnected)
    return (
      <div className="hp">
        <div className="hp-empty">
          <span className="hp-empty-ico">⌂</span>
          <h2>Host a room</h2>
          <p className="muted">Connect your wallet to list a spare room and get paid in QIE.</p>
        </div>
      </div>
    );

  const me = address!.toLowerCase();
  // A deleted listing is switched off with its details cleared, so it is left out here.
  const mine = listings.filter((l) => l.host.toLowerCase() === me && (l.active || l.uri));
  const incoming = bookings.filter((b) => b.host.toLowerCase() === me).reverse();
  const parsed = parsePrice(price);
  const phoneOk = normalizePhone(phone);
  const rulesOk = cleanRules(rules);
  const nameOk = cleanName(hostName);
  const steps = [
    { key: "you", label: "About you", done: !!nameOk && !!phoneOk && !!tgToken },
    { key: "room", label: "The room", done: !!title.trim() && !!area.trim() && parsed !== null },
    { key: "rules", label: "House rules", done: !!rulesOk },
    { key: "media", label: "Photos and video", done: !!uri },
  ];
  const doneCount = steps.filter((x) => x.done).length;
  const missing = steps.filter((x) => !x.done).map((x) => x.label);
  const formOk = !!nameOk && title.trim() && area.trim() && parsed !== null && !!uri;

  return (
    <div className="hp">
      <header className="hp-head">
        <span className="eyebrow">
          <i /> Become a host
        </span>
        <h1>Open your spare room</h1>
        <p className="muted">Four short steps. Guests pay into escrow, and you are paid after they confirm their stay.</p>
        <ol className="hp-steps" aria-label="Progress">
          {steps.map((x, i) => (
            <li key={x.key} data-done={x.done}>
              <span className="hp-dot">{x.done ? "✓" : i + 1}</span>
              <span className="hp-lbl">{x.label}</span>
            </li>
          ))}
        </ol>
        <div className="hp-bar" aria-hidden="true">
          <i style={{ width: `${(doneCount / steps.length) * 100}%` }} />
        </div>
      </header>

      <PendingBanner />

      <section className="hp-sec" data-done={steps[0].done}>
        <div className="hp-sh">
          <span className="hp-n">1</span>
          <div>
            <h2>About you</h2>
            <p className="muted small">Guests see your name on the listing, not your wallet address.</p>
          </div>
        </div>
        <label>
          Your name or username
          <input
            value={hostName}
            onChange={(e) => setHostName(e.target.value)}
            placeholder="Chioma"
            maxLength={MAX_NAME}
            autoComplete="nickname"
          />
          {hostName.trim() && !nameOk && <span className="err small">Use 2 to {MAX_NAME} characters, without links.</span>}
        </label>
        <label>
          Phone number <span className="muted small">(private)</span>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+234 801 234 5678"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
          />
          {phone.trim() && !phoneOk && (
            <span className="err small">Enter a valid phone number, e.g. 0801 234 5678, or +CountryCode for other countries.</span>
          )}
        </label>
        <div className="tgwrap">
          <TelegramVerify phone={phoneOk ?? ""} onVerified={setTgToken} />
        </div>
      </section>

      <section className="hp-sec" data-done={steps[1].done}>
        <div className="hp-sh">
          <span className="hp-n">2</span>
          <div>
            <h2>The room</h2>
            <p className="muted small">Where it is and what one night costs.</p>
          </div>
        </div>
        <div className="hp-grid">
          <label>
            Area
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Lekki Phase 1" autoComplete="off" />
          </label>
          <label>
            Price per night (QIE)
            <input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="25" inputMode="decimal" />
          </label>
        </div>
        <div className="field">
          <span id="town-lbl">Exact town</span>
          <LocationSearch value={area} onChange={setArea} placeholder="Search your town, e.g. Ikeja, Lagos" />
        </div>
      </section>

      <section className="hp-sec" data-done={steps[2].done}>
        <div className="hp-sh">
          <span className="hp-n">3</span>
          <div>
            <h2>House rules</h2>
            <p className="muted small">One rule per bullet. Press Enter for the next one.</p>
          </div>
        </div>
        <RulesEditor value={rules} onChange={setRules} maxLength={MAX_RULES} />
        {rules.replace(/[•\s]/g, "") && !rulesOk && <span className="err small">Please write at least {MIN_RULES} characters.</span>}
      </section>

      <section className="hp-sec" data-done={steps[3].done}>
        <div className="hp-sh">
          <span className="hp-n">4</span>
          <div>
            <h2>Photos and video</h2>
            <p className="muted small">Guests book what they can see. Show the room, bathroom and entrance.</p>
          </div>
        </div>
        <MediaUploader
          key={mediaKey}
          rules={rulesOk ?? ""}
          hostName={nameOk ?? ""}
          phone={phoneOk ?? ""}
          tgToken={tgToken ?? ""}
          onChange={setUri}
        />
      </section>

      <div className="hp-publish">
        <p className="small muted">{missing.length === 0 ? "Everything is ready." : `Still to do: ${missing.join(", ")}.`}</p>
        <TxButton
          label="Publish listing"
          functionName="createListing"
          args={[title.trim(), area.trim(), uri ?? "", parsed ?? 0n]}
          disabled={!formOk}
          onDone={() => {
            setTitle("");
            setArea("");
            setUri(null);
            setMediaKey((k) => k + 1);
            setPrice("");
            setHostName("");
            setPhone("");
            setTgToken(null);
            setRules("");
          }}
        />
      </div>

      <h2 className="hp-h">My listings <span className="hp-count">{mine.length}</span></h2>
      {mine.length === 0 && <p className="muted">Nothing listed yet.</p>}
      <div className="list">
        {mine.map((l) => (
          <div className="card row hp-item" key={l.id}>
            <div>
              <strong>{l.title}</strong>
              <div className="muted small">
                {l.area} · {formatEther(l.price)} QIE / night
              </div>
              <div className="small">
                <span className={`badge ${l.active ? "s2" : "s3"}`}>{l.active ? "Visible" : "Paused"}</span>
                {!mediaId(l.uri) && <span className="muted">Hidden: no photos or video</span>}
              </div>
            </div>
            <div className="actions">
            <TxButton
                label={l.active ? "Pause" : "Resume"}
                functionName="updateListing"
                args={[BigInt(l.id), l.price, !l.active, l.uri]}
                variant="ghost"
              />
              <DeleteListing listing={l} compact />
            </div>
          </div>
        ))}
      </div>

      <h2 className="hp-h">Guests <span className="hp-count">{incoming.length}</span></h2>
      {incoming.length === 0 && <p className="muted">No bookings yet.</p>}
      <div className="list">
        {incoming.map((b) => {
          const listing = listings.find((l) => l.id === b.listingId);
          const booked = b.status === BOOKED;
          const beforeMorning = now < b.releaseAt; // you can still cancel and refund
          const awaitingGuest = booked && !beforeMorning && now < b.autoReleaseAt;
          const canCollect = booked && now >= b.autoReleaseAt; // guest never responded
          const net = b.amount - (b.amount * BigInt(b.feeBps)) / 10000n;
          return (
            <div className="card row hp-item" key={b.id}>
              <div>
                <strong>{listing?.title ?? `Listing #${b.listingId}`}</strong>
                <div className="muted small">
                  Guest {shortAddr(b.guest)} · night of {formatNight(b.night)} · you receive {formatEther(net)} QIE
                </div>
                <div className="small">
                  <span className={`badge s${b.status}`}>{STATUS[b.status]}</span>
                  {booked && beforeMorning && (
                    <span className="muted"> Paid when the guest confirms their stay (from {formatTime(b.releaseAt)}).</span>
                  )}
                  {awaitingGuest && (
                    <span className="muted">
                      {" "}
                      Waiting for the guest to confirm. If they don&apos;t respond you can collect on{" "}
                      {formatTime(b.autoReleaseAt)}.
                    </span>
                  )}
                  {canCollect && <span className="muted"> The guest didn&apos;t respond in time — you can collect now.</span>}
                </div>
              </div>
              <div className="actions">
                {canCollect && <TxButton label="Collect payout" functionName="release" args={[BigInt(b.id)]} />}
                {booked && beforeMorning && (
                  <TxButton label="Cancel & refund guest" functionName="cancelByHost" args={[BigInt(b.id)]} variant="ghost" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
