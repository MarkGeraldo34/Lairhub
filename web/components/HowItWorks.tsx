const ICON = {
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l5 5" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
} as const;

const STEPS = [
  { t: 0.04, icon: "search", when: "Tonight", title: "Find a room", text: "Search by city or area. Every room has photos, a video tour and house rules, and the host's phone is verified." },
  { t: 0.3, icon: "lock", when: "At booking", title: "Pay into escrow", text: "Your QIE goes into the StayEscrow smart contract, not to the host. Nobody can touch it yet." },
  { t: 0.56, icon: "moon", when: "Overnight", title: "Stay the night", text: "Check in, sleep, check out. Cancel free up to 24 hours before, if plans change." },
  { t: 0.82, icon: "check", when: "From 06:00 UTC", title: "Confirm and the host is paid", text: "The next morning, confirm your stay and the host is paid. Problem? Open a dispute instead." },
] as const;

/** Scroll-linked: the rail fills and each step lights up as you scroll through the section. */
export default function HowItWorks() {
  return (
    <section id="how" className="hiw" aria-labelledby="hiw-title">
      <span className="eyebrow reveal">
        <i /> From search to payout
      </span>
      <h2 id="hiw-title" className="reveal">
        How a night works
      </h2>
      <p className="muted hiw-lead reveal" style={{ ["--d" as string]: "80ms" }}>
        Neither side has to trust the other. The contract holds the money until the stay is confirmed.
      </p>
      <div className="hiw-track" data-scrollprog>
        {STEPS.map((s, i) => (
          <div className="hiw-step" key={s.title} style={{ ["--t" as string]: s.t }}>
            <div className="hiw-top">
              <span className="hiw-node">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {ICON[s.icon]}
                </svg>
              </span>
              <span className="hiw-seg" aria-hidden="true">
                <i />
              </span>
            </div>
            <div className="hiw-card">
              <span className="hiw-n" aria-hidden="true">
                0{i + 1}
              </span>
              <span className="hiw-when">{s.when}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
