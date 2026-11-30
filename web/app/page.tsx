"use client";

import Link from "next/link";
import { useState } from "react";
import HomeScene from "@/components/HomeScene";
import HowItWorks from "@/components/HowItWorks";
import ListingCard from "@/components/ListingCard";
import LocationSearch from "@/components/LocationSearch";
import { useListings } from "@/lib/hooks";
import { matchesQuery } from "@/lib/locations";

const d = (ms: number) => ({ ["--d" as string]: `${ms}ms` });

export default function Home() {
  const { listings, isLoading } = useListings();
  const [q, setQ] = useState("");
  // A room is only shown once its required photos + video are on file.
  const shown = listings.filter((l) => l.active && l.media && matchesQuery(`${l.title} ${l.area}`, q));

  return (
    <>
      <section className="hero">
        <HomeScene />
        <div className="hero-in">
          <span className="eyebrow reveal" style={d(0)}>
            <i /> Rooms open tonight across Nigeria
          </span>
          <h1 className="reveal" style={d(90)}>
            The <span className="h1-hl">
              cheapest
              <svg viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true">
                <path d="M3 12 C 60 3, 120 3, 180 8 S 270 14, 297 5" />
              </svg>
            </span>{" "}
            bed for <span className="h1-moon">tonight</span>.
          </h1>
          <p className="reveal" style={d(180)}>
            Book a spare room from any Nigerian local for one night. Your payment is held safely, and the local is paid only after you confirm your stay.
          </p>
          <div className="reveal hero-search" style={d(270)}>
            <LocationSearch value={q} onChange={setQ} />
          </div>
        </div>
      </section>

      <section id="rooms" className="rooms">
        <h2 className="reveal">Rooms open tonight</h2>
        {isLoading && (
          <div className="grid" aria-label="Loading rooms">
            {[0, 1, 2].map((i) => (
              <div className="card skel" key={i} />
            ))}
          </div>
        )}
        {!isLoading && shown.length === 0 && (
          <p className="muted reveal">
            {q.trim()
              ? `No rooms in "${q.trim()}" yet. Try a nearby area, or be the first — open your spare room from the Host tab.`
              : "No rooms yet. Be the first — open your spare room from the Host tab."}
          </p>
        )}
        <div className="grid">
          {shown.map((l, i) => (
            <div className="reveal" style={d((i % 3) * 90)} key={l.id}>
              <ListingCard listing={l} media={l.media} />
            </div>
          ))}
        </div>
      </section>

      <HowItWorks />

      <section className="cta reveal">
        <div>
          <h2>Got a spare room?</h2>
          <p className="muted">List it in minutes. Get paid in QIE the morning after your guest confirms.</p>
        </div>
        <Link href="/host" className="btn">
          Open your spare room →
        </Link>
      </section>
    </>
  );
}
