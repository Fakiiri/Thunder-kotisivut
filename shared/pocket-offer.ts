// Finland's year end: 1 Jan 2027 00:00 EET. No job or manual reset required.
export const POCKET_OFFER_START = Date.parse("2026-11-30T00:00:00+02:00");
export const POCKET_OFFER_END = Date.parse("2027-01-01T00:00:00+02:00");
export function pocketOfferActive(format: string, now = Date.now()) {
  return (
    format === "125x190" && now >= POCKET_OFFER_START && now < POCKET_OFFER_END
  );
}
