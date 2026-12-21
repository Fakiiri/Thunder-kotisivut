import { describe, expect, it } from "vitest";
import { SOFTCOVER_PRICING, QUANTITIES } from "../../shared/print-pricing-data";
import { printQuote } from "../../shared/print-production";
import {
  POCKET_OFFER_START,
  POCKET_OFFER_END,
  pocketOfferActive,
} from "../../shared/pocket-offer";

describe("pocket year-end offer", () => {
  it("starts on 30 November and ends at midnight in Finland after 31 December", () => {
    expect(pocketOfferActive("125x190", POCKET_OFFER_START - 1)).toBe(false);
    expect(pocketOfferActive("125x190", POCKET_OFFER_START)).toBe(true);
    expect(pocketOfferActive("125x190", POCKET_OFFER_END - 1)).toBe(true);
    expect(pocketOfferActive("125x190", POCKET_OFFER_END)).toBe(false);
    expect(pocketOfferActive("128x210", POCKET_OFFER_START)).toBe(false);
  });
  it("discounts exactly ten percent of every complete order including layout and delivery", () => {
    for (const row of SOFTCOVER_PRICING.filter(r => r.format === "125x190")) {
      for (const quantity of QUANTITIES)
        for (const interior of ["ready", "layout"] as const) {
          const p = {
            format: row.format,
            paper: row.paper,
            pages: row.pages,
            quantity,
            interior,
          };
          const normal = printQuote(p, 5000, POCKET_OFFER_END)!;
          const offer = printQuote(p, 5000, POCKET_OFFER_START)!;
          expect(offer.totalCents).toBe(Math.round(normal.totalCents! * 0.9));
          expect(
            offer.printCents + offer.layoutCents + offer.deliveryCents!
          ).toBe(offer.totalCents);
          expect(offer.deliveryCents).toBe(4500);
          expect(offer.layoutCents).toBe(interior === "layout" ? 13050 : 0);
          const other = printQuote(
            { ...p, format: "128x210" },
            5000,
            POCKET_OFFER_START
          )!;
          expect(other.printCents).toBe(normal.printCents);
          expect(other.deliveryCents).toBe(normal.deliveryCents);
          expect(other.layoutCents).toBe(interior === "layout" ? 21700 : 0);
        }
    }
  });
  it("restores normal prices without a redeploy and leaves unknown delivery unquoted", () => {
    const p = {
      format: "125x190",
      paper: "80g Standard",
      pages: 160,
      quantity: 100,
      interior: "ready" as const,
    };
    expect(printQuote(p, 5000, POCKET_OFFER_START)?.totalCents).toBe(62910);
    expect(printQuote(p, 5000, POCKET_OFFER_END)?.totalCents).toBe(69900);
    expect(printQuote(p, null, POCKET_OFFER_START)?.totalCents).toBeNull();
  });
});
