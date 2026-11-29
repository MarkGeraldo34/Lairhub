import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Providers from "./providers";
import Header from "@/components/Header";
import ScrollFX from "@/components/ScrollFX";
import "./globals.css";

export const metadata: Metadata = {
  title: "LairHub — a bed for one night, paid once you confirm",
  description:
    "Find a local host for a single night. Your payment is held in escrow on QIE and released to the host when you confirm the stay took place.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#08141c",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Hide .reveal elements before first paint (only when motion is allowed) so there is no flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('fx')",
          }}
        />
      </head>
      <body>
        <ScrollFX />
        <Providers>
          <Header />
          <main className="wrap">{children}</main>
          <footer className="wrap foot">
            Payments are held by the StayEscrow contract on QIE and released to the host only after you confirm your stay
            (from 09:00 UTC the morning after your night).
          </footer>
        </Providers>
      </body>
    </html>
  );
}
