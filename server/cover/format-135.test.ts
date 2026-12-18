import { describe, expect, it } from "vitest";
import { SOFTCOVER_PRICING } from "../../shared/print-pricing-data";
import { coverGeometry, productionSchema, printQuote } from "../../shared/print-production";

describe("135 x 215 print format", () => {
  it("uses the corrected trim size throughout cover geometry and order validation", () => {
    const rows = SOFTCOVER_PRICING.filter(r => r.format === "135x215");
    expect(rows.length).toBeGreaterThan(0);
    expect(SOFTCOVER_PRICING.some(r => r.format === "135x210")).toBe(false);
    for (const row of rows) {
      const p = { format: row.format, paper: row.paper, pages: row.pages, quantity: 100, interior: "ready" as const };
      expect(productionSchema.safeParse(p).success).toBe(true);
      expect(printQuote(p)).not.toBeNull();
      expect(coverGeometry(p)).toMatchObject({ widthMm: 135, heightMm: 215, sheetHeightMm: 225 });
    }
  });
});
