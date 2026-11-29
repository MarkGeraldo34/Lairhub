import { createConfig } from "wagmi";
import { injected } from "wagmi/connectors";
import { activeChain, qieMainnet, qieTestnet } from "./chains";
import { raceTransport } from "./rpc";

const urlsFor = (c: typeof qieTestnet | typeof qieMainnet) =>
  c.id === activeChain.id ? activeChain.rpcUrls.default.http : c.rpcUrls.default.http;

// QIE Wallet is a standard EIP-1193 injected provider, so `injected()` (EIP-6963 discovery) finds it.
export const config = createConfig({
  chains: [qieTestnet, qieMainnet],
  connectors: [injected()],
  transports: {
    [qieTestnet.id]: raceTransport(urlsFor(qieTestnet)),
    [qieMainnet.id]: raceTransport(urlsFor(qieMainnet)),
  },
  ssr: true,
});
