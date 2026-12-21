import { it, expect } from "vitest";
import {
  printQuote,
  layoutPriceCents,
  DEFAULT_PRODUCTION,
} from "../../shared/print-production";
import {
  POCKET_OFFER_START,
  POCKET_OFFER_END,
} from "../../shared/pocket-offer";
it("charges 145 euros only for the three selected formats, preserving other prices and the existing pocket campaign", () => {
  for (const format of ["125x190", "135x215", "148x210"]) {
    const p = { ...DEFAULT_PRODUCTION, format, interior: "layout" as const };
    expect(layoutPriceCents(format)).toBe(14500);
    expect(printQuote(p, 5000, POCKET_OFFER_END)!.layoutCents).toBe(14500);
    expect(
      printQuote({ ...p, interior: "ready" }, 5000, POCKET_OFFER_END)!
        .layoutCents
    ).toBe(0);
  }
  for (const format of ["128x210", "170x240", "210x297"])
    expect(
      printQuote(
        { ...DEFAULT_PRODUCTION, format, interior: "layout" },
        5000,
        POCKET_OFFER_END
      )!.layoutCents
    ).toBe(21700);
  expect(
    printQuote(
      { ...DEFAULT_PRODUCTION, format: "125x190", interior: "layout" },
      5000,
      POCKET_OFFER_START
    )!.layoutCents
  ).toBe(13050);
});
