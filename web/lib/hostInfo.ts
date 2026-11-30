/** Host contact rules shared by the form (client) and the API (server). */
export const MIN_RULES = 10;
export const MAX_RULES = 1000;

/**
 * "0801 234 5678" → "+2348012345678", "+234 801-234 5678" → "+2348012345678".
 * Returns null unless it is a plausible E.164 number. Nigerian local numbers (0 + 10 digits) get +234;
 * any other number must include its country code.
 */
export function normalizePhone(input: string): string | null {
  let c = input.trim().replace(/[\s\-().]/g, "");
  if (/^0\d{10}$/.test(c)) c = "+234" + c.slice(1);
  else if (/^\d{11,15}$/.test(c)) c = "+" + c;
  return /^\+[1-9]\d{9,14}$/.test(c) ? c : null;
}

export function cleanRules(input: string): string | null {
  // One rule per line; bullets typed by the editor are stripped before saving.
  const t = input
    .split("\n")
    .map((l) => l.replace(/^\s*[•\-*]\s*/, "").trim())
    .filter(Boolean)
    .join("\n");
  return t.length >= MIN_RULES && t.length <= MAX_RULES ? t : null;
}

/** The text a guest signs to prove which wallet is asking for the host's number. */
export const contactMessage = (listingId: number, address: string, ts: number) =>
  `LairHub: show host contact\nListing: ${listingId}\nWallet: ${address}\nTime: ${ts}`;

export const MIN_NAME = 2;
export const MAX_NAME = 40;

/** The name or username guests see instead of the wallet address. 2–40 characters, no links. */
export function cleanName(input: string): string | null {
  const t = input.trim().replace(/\s+/g, " ");
  if (t.length < MIN_NAME || t.length > MAX_NAME) return null;
  if (/https?:|www\.|@.*\.|0x[a-fA-F0-9]{8,}/.test(t)) return null;
  return t;
}
