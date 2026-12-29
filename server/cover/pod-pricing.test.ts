import { describe, expect, it } from "vitest";
import {
  podPrice,
  singleCopyPriceCents,
  smallRunSurchargeCents,
} from "../../shared/pod-pricing";
import {
  printQuote,
  productionSchema,
  coverGeometry,
  normalizeProduction,
  copyQuantitiesFor,
  papersFor,
  pagesFor,
} from "../../shared/print-production";
import { SOFTCOVER_PRICING } from "../../shared/print-pricing-data";
import { pricedPdfPages } from "../../shared/pdf-manuscript";
import { createProject } from "../../client/src/lib/cover/model";
import { renderPage } from "../../client/src/entry-ssr";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import CoverProduction from "../../client/src/components/cover/CoverProduction";

describe("POD quotation and 79-euro publication", () => {
  it("uses one numeric print-run selector and prices publication bulk copies from the existing table", () => {
    const p = {
      ...createProject().production,
      publication: true,
      quantity: 1,
      pages: 100,
      ownCopies: 3,
    };
    const html = renderToStaticMarkup(
      createElement(CoverProduction, { production: p, onChange: () => {} })
    );
    const selector = html.match(
      /<select aria-label="Painosmäärä"[^>]*>(.*?)<\/select>/
    )![1];
    const labels = [...selector.matchAll(/<option[^>]*>(.*?)<\/option>/g)].map(
      m => m[1]
    );
    expect(labels).toEqual([
      "0",
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "10",
      "25",
      "50",
      "100",
      "200",
    ]);
    expect(html).not.toContain('aria-label="Omat kirjakappaleet"');
    expect(selector).not.toContain("Julkaisupalvelu");
    expect(selector).toContain('value="3" selected=""');
    const bulk = { ...p, pages: 128, ownCopies: 50 };
    expect(productionSchema.safeParse(bulk).success).toBe(true);
    const print = printQuote({
      ...bulk,
      publication: false,
      ownCopies: undefined,
      quantity: 50,
    })!;
    expect(printQuote(bulk)!.totalCents).toBe(print.totalCents! + 7900);
  });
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
  it("keeps small runs exclusive to publication and retains the supplied A5 prices", () => {
    const p = {
      ...createProject().production,
      publication: true,
      ownCopies: 1,
      pages: 100,
      quantity: 1,
    };
    expect(productionSchema.parse(p)).toEqual(p);
    expect(printQuote(p)).toMatchObject({
      printCents: 1890,
      deliveryCents: 3246,
      totalCents: 13036,
    });
    expect(coverGeometry(p).spineMm).toBe(5.9);
    expect(
      productionSchema.safeParse({
        ...p,
        publication: false,
        ownCopies: undefined,
      }).success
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
    expect(changed.ownCopies).toBe(1);
    expect(productionSchema.parse(changed)).toEqual(changed);
  });
  it("prices all selectable specifications using the approved quantity schedule and enforces the service boundary", () => {
    for (const row of SOFTCOVER_PRICING) {
      const base = {
        format: row.format,
        paper: row.paper,
        pages: row.pages,
        quantity: 1,
        interior: "ready" as const,
        publication: true,
      };
      expect(copyQuantitiesFor(base)).toEqual([
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 25, 50, 100, 200,
      ]);
      for (let ownCopies = 1; ownCopies <= 10; ownCopies++) {
        const p = { ...base, ownCopies };
        expect(productionSchema.safeParse(p).success).toBe(true);
        const reference = podPrice(ownCopies);
        const extra = smallRunSurchargeCents(p);
        const printing =
          Math.round(
            ((singleCopyPriceCents(p) - extra) * reference.printCents) / 1890
          ) +
          extra * ownCopies;
        const delivery = reference.deliveryCents;
        expect(printQuote(p)).toMatchObject({
          printCents: printing,
          deliveryCents: delivery,
          totalCents: 7900 + printing + delivery,
        });
        expect(
          productionSchema.safeParse({
            ...base,
            publication: false,
            quantity: ownCopies,
          }).success
        ).toBe(false);
      }
      expect(printQuote({ ...base, ownCopies: 0 })!.totalCents).toBe(7900);
      for (const quantity of [25, 50, 100, 200]) {
        const ordinary = { ...base, publication: false, quantity };
        expect(printQuote({ ...base, ownCopies: quantity })!.totalCents).toBe(
          printQuote(ordinary)!.totalCents! + 7900
        );
      }
    }
  });
  it("matches all approved format endpoints, linear page prices, surcharges and 500-page paper restrictions", () => {
    const anchors = [
      ["125x190", 2050],
      ["128x210", 2137],
      ["135x215", 2137],
      ["148x210", 2242],
      ["170x240", 3428],
      ["210x297", 3578],
    ] as const;
    for (const [format, end] of anchors) {
      for (const paper of ["80g Standard", "100g Standard", "120g Standard"]) {
        for (const pages of [64, 96, 128, 160, 192, 224, 256, 320, 400, 500]) {
          const p = {
            format,
            paper,
            pages,
            publication: true,
            quantity: 1,
            ownCopies: 1,
            interior: "ready" as const,
          };
          if (pages === 500 && paper === "120g Standard") {
            expect(productionSchema.safeParse(p).success).toBe(false);
            expect(
              productionSchema.safeParse({
                ...p,
                publication: false,
                ownCopies: undefined,
                quantity: 25,
              }).success
            ).toBe(false);
            continue;
          }
          const expected =
            pages === 500
              ? end + 500
              : Math.round(
                  1890 + (Math.max(0, pages - 100) / 300) * (end - 1890)
                ) + (paper === "120g Standard" ? 300 : 0);
          expect(singleCopyPriceCents(p)).toBe(expected);
          expect(printQuote(p)!.printCents).toBe(expected);
          expect(printQuote(p)!.totalCents).toBe(7900 + expected + 3246);
        }
      }
      expect(papersFor(format, 500)).not.toContain("120g Standard");
      expect(pagesFor(format, "120g Standard", true)).not.toContain(500);
    }
    expect(
      singleCopyPriceCents({
        format: "148x210",
        pages: 400,
        paper: "120g Standard",
      })
    ).toBe(2542);
    expect(
      singleCopyPriceCents({
        format: "210x297",
        pages: 500,
        paper: "100g Standard",
      })
    ).toBe(4078);
    expect(
      singleCopyPriceCents({
        format: "148x210",
        pages: 256,
        paper: "80g Standard",
      })
    ).toBe(2073);
    expect(
      printQuote({
        format: "148x210",
        pages: 100,
        paper: "80g Standard",
        quantity: 1,
        publication: true,
        ownCopies: 10,
        interior: "ready",
      })!.totalCents
    ).toBe(21944);
  });
  it("hides unavailable print quantities and preserves PDF page bands on service changes", () => {
    const p = {
      ...createProject().production,
      publication: false,
      pages: 400,
      quantity: 25,
    };
    const html = renderToStaticMarkup(
      createElement(CoverProduction, { production: p, onChange: () => {} })
    );
    const selector = html.match(
      /<select aria-label="Painosmäärä"[^>]*>(.*?)<\/select>/
    )![1];
    expect(
      [...selector.matchAll(/<option[^>]*>(.*?)<\/option>/g)].map(m => m[1])
    ).toEqual(["25", "50", "100", "200"]);
    expect(selector).not.toContain("disabled");
    expect(html).toContain('role="radiogroup"');
    expect(pricedPdfPages(399, { ...p, publication: true })).toBe(400);
    expect(pricedPdfPages(500, { ...p, publication: true })).toBe(500);
    expect(() => pricedPdfPages(501, { ...p, publication: true })).toThrow();
    const switched = normalizeProduction(
      { ...p, publication: true, pages: 100, quantity: 1, ownCopies: 2 },
      { publication: false, ownCopies: 0, quantity: 25 }
    );
    expect(switched.pages).toBe(100);
    expect(productionSchema.safeParse(switched).success).toBe(true);
  });
  it("offers 100 pages in all 18 size-paper combinations, with real totals and the existing next bulk price band", () => {
    const totals = [
      1890, 3589, 5097, 6413, 7538, 8473, 9216, 9768, 10128, 10298,
    ];
    for (const format of [
      "125x190",
      "128x210",
      "135x215",
      "148x210",
      "170x240",
      "210x297",
    ]) {
      for (const paper of ["80g Standard", "100g Standard", "120g Standard"]) {
        expect(pagesFor(format, paper, true)).toContain(100);
        expect(pagesFor(format, paper, false)).toContain(100);
        const p = {
          format,
          paper,
          pages: 100,
          quantity: 1,
          publication: true,
          ownCopies: 0,
          interior: "ready" as const,
        };
        expect(pricedPdfPages(100, p)).toBe(100);
        expect(coverGeometry(p).spineMm).toBeGreaterThan(0);
        for (let q = 1; q <= 10; q++) {
          const quote = printQuote({ ...p, ownCopies: q })!;
          expect(quote.printCents).toBe(
            totals[q - 1] + (paper === "120g Standard" ? 300 * q : 0)
          );
          expect(quote.totalCents).toBe(
            7900 + quote.printCents + quote.deliveryCents!
          );
        }
        for (const quantity of [25, 50, 100, 200]) {
          const bulk = {
            ...p,
            quantity,
            publication: false,
            ownCopies: undefined,
          };
          expect(productionSchema.safeParse(bulk).success).toBe(true);
          expect(
            printQuote(bulk, 5000, Date.parse("2027-01-02"))!.printCents
          ).toBe(
            printQuote({ ...bulk, pages: 128 }, 5000, Date.parse("2027-01-02"))!
              .printCents
          );
        }
      }
    }
    const p = {
      format: "210x297",
      paper: "100g Standard",
      pages: 400,
      quantity: 1,
      publication: true,
      ownCopies: 10,
      interior: "ready" as const,
    };
    expect(printQuote(p)!.printCents).toBe(19495);
    expect(printQuote({ ...p, pages: 500 })!.printCents).toBe(24495);
    expect(printQuote({ ...p, paper: "120g Standard" })!.printCents).toBe(
      22495
    );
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
