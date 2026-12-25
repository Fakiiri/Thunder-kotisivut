import { describe, expect, it } from "vitest";
import { publicationQuote } from "../../shared/self-publishing";

describe("separate publication and single-copy pricing", () => {
  it("does not sell an unpriced physical copy or treat its price as zero", () => {
    expect(
      publicationQuote({ format: "148x210", interior: "ready", ownCopy: true })
    ).toMatchObject({ totalCents: null, checkoutReady: false });
    expect(
      publicationQuote({ format: "148x210", interior: "ready", ownCopy: false })
    ).toMatchObject({ totalCents: 7900, checkoutReady: true });
  });
  it("keeps the three agreed layout formats at 145 euros including tax", () => {
    for (const format of ["125x190", "135x215", "148x210"]) {
      expect(
        publicationQuote(
          { format, interior: "layout", ownCopy: true },
          { printCents: 1000, deliveryCents: 500 }
        )
      ).toMatchObject({ layoutCents: 14500, totalCents: 23900 });
    }
    expect(
      publicationQuote({
        format: "170x240",
        interior: "layout",
        ownCopy: false,
      }).layoutCents
    ).toBe(21700);
  });
  it("rejects invalid supplier prices", () => {
    expect(() =>
      publicationQuote(
        { format: "148x210", interior: "ready", ownCopy: true },
        { printCents: -1, deliveryCents: 0 }
      )
    ).toThrow();
  });
});
