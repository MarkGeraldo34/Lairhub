import { defineChain } from "viem";

export const qieMainnet = defineChain({
  id: 1990,
  name: "QIE Mainnet",
  // The QIE docs list the mainnet currency symbol as QIEV3.
  nativeCurrency: { name: "QIE", symbol: "QIEV3", decimals: 18 },
  rpcUrls: {
    default: {
      http: [
        "https://rpc1mainnet.qie.digital",
        "https://rpc2mainnet.qie.digital",
        "https://rpc3mainnet.qie.digital",
        "https://rpc4mainnet.qie.digital",
        "https://rpc5mainnet.qie.digital",
      ],
    },
  },
  blockExplorers: { default: { name: "QIE Explorer", url: "https://mainnet.qie.digital" } },
});

export const qieTestnet = defineChain({
  id: 1983,
  name: "QIE Testnet",
  nativeCurrency: { name: "QIE", symbol: "QIE", decimals: 18 },
  rpcUrls: {
    default: {
      http: [
        "https://rpc4testnet.qie.digital",
        "https://rpc2testnet.qie.digital",
        "https://rpc3testnet.qie.digital",
        "https://rpc5testnet.qie.digital",
        "https://rpc6testnet.qie.digital",
        "https://rpc1testnet.qie.digital",
      ],
    },
  },
  blockExplorers: { default: { name: "QIE Testnet Explorer", url: "https://testnet.qie.digital" } },
  testnet: true,
});

/** Testnet unless NEXT_PUBLIC_NETWORK=mainnet, so nobody spends real funds by accident. */
const base = process.env.NEXT_PUBLIC_NETWORK === "mainnet" ? qieMainnet : qieTestnet;
/** Optional override (comma-separated RPC URLs), e.g. a local node for testing. */
const override = process.env.NEXT_PUBLIC_RPC_URLS?.split(",").filter(Boolean);
export const activeChain = override ? { ...base, rpcUrls: { default: { http: override } } } : base;
