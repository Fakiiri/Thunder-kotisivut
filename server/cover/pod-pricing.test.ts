import { describe, expect, it } from "vitest";
import { podPrice } from "../../shared/pod-pricing";
import {
  printQuote,
  productionSchema,
  coverGeometry,
  normalizeProduction,
} from "../../shared/print-production";
import { createProject } from "../../client/src/lib/cover/model";
import { renderPage } from "../../client/src/entry-ssr";

describe("POD quotation and 79-euro publication", () => {
  it("anchors the quoted endpoints and interpolates monotone 2–9-copy prices including freight markup", () => {
    expect(podPrice(1)).toMatchObject({
      printCents: 1890,
      deliveryCents: 3246,
      totalCents: 5136,
    });
    expect(podPrice(10)).toMatchObject({
      printCents: 10298,
      deliveryCents: 3746,
      totalCents: 14044,
    });
    for (let n = 2; n <= 10; n++) {
      const a = podPrice(n - 1),
        b = podPrice(n);
      expect(b.unitCents).toBeLessThan(a.unitCents);
      expect(b.printCents).toBeGreaterThan(a.printCents);
      expect(b.deliveryCents).toBeGreaterThan(a.deliveryCents);
      expect(b.totalCents).toBe(b.printCents + b.deliveryCents);
    }
    for (const q of [0, 11, 1.5, NaN]) expect(() => podPrice(q)).toThrow();
  });
  it("supports the supplied A5/100 specification without guessing other 1-copy prices", () => {
    const p = { ...createProject().production, pages: 100, quantity: 1 };
    expect(productionSchema.parse(p)).toEqual(p);
    expect(printQuote(p)).toMatchObject({
      printCents: 1890,
      deliveryCents: 3246,
      totalCents: 5136,
    });
    expect(coverGeometry(p).spineMm).toBe(5.9);
    expect(productionSchema.safeParse({ ...p, pages: 224 }).success).toBe(
      false
    );
    expect(
      productionSchema.safeParse({ ...p, format: "125x190" }).success
    ).toBe(false);
  });
  it("separates publication, own copies and layout; no postage is charged without copies", () => {
    const p = {
      ...createProject().production,
      publication: true,
      pages: 100,
      quantity: 1,
      ownCopies: 0,
    };
    expect(printQuote(p)).toMatchObject({
      publicationCents: 7900,
      printCents: 0,
      deliveryCents: 0,
      totalCents: 7900,
    });
    expect(printQuote({ ...p, ownCopies: 1 })).toMatchObject({
      totalCents: 13036,
    });
    expect(printQuote({ ...p, ownCopies: 10 })).toMatchObject({
      totalCents: 21944,
    });
    expect(
      printQuote({ ...p, ownCopies: 1, interior: "layout" })
    ).toMatchObject({ layoutCents: 14500, totalCents: 27536 });
    const changed = normalizeProduction(
      { ...p, ownCopies: 1 },
      { format: "125x190", pages: 128 }
    );
    expect(changed.ownCopies).toBe(0);
    expect(productionSchema.parse(changed)).toEqual(changed);
  });
  it("renders a priced, crawlable service page with the actual order link and VAT-inclusive total", () => {
    const page = renderPage("/julkaise-oma-kirja")!;
    expect(page.body).toContain("130,36");
    expect(page.body).toContain("service=publication");
    expect(page.body).toContain("ownCopies=1");
    expect(page.body).toContain("102,98");
    expect(page.body).toContain("18,90");
  });
});
