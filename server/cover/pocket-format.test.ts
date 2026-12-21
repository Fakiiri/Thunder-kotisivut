import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { SOFTCOVER_PRICING, QUANTITIES } from "../../shared/print-pricing-data";
import {
  coverGeometry,
  normalizeProduction,
  printQuote,
  productionSchema,
} from "../../shared/print-production";
import { inspectPdf } from "../../shared/pdf-manuscript";
import { createProject, projectSchema } from "../../client/src/lib/cover/model";
import { coverPdf } from "../../client/src/lib/cover/pdf";

describe("125 x 190 pocket format", () => {
  it("exports the pocket cover with exact trim and five millimetre bleed", async () => {
    const production = { ...createProject().production, format: "125x190" };
    const blob = coverPdf(
      new Uint8Array([255, 216, 255, 217]),
      1,
      1,
      production
    );
    const doc = await PDFDocument.load(await blob.arrayBuffer());
    const page = doc.getPage(0);
    const geometry = coverGeometry(production);
    const mm = 25.4 / 72;
    expect(page.getWidth() * mm).toBeCloseTo(geometry.sheetWidthMm, 2);
    expect(page.getHeight() * mm).toBeCloseTo(200, 2);
    expect(page.getTrimBox().width * mm).toBeCloseTo(250 + geometry.spineMm, 2);
    expect(page.getTrimBox().height * mm).toBeCloseTo(190, 2);
    expect(page.getTrimBox().x * mm).toBeCloseTo(5, 2);
  });
  it("has identical prices and spine widths for every source paper, page count and quantity", () => {
    const source = SOFTCOVER_PRICING.filter(x => x.format === "128x210");
    const pocket = SOFTCOVER_PRICING.filter(x => x.format === "125x190");
    expect(source.length).toBeGreaterThan(0);
    expect(pocket).toHaveLength(source.length);
    for (const row of source) {
      expect(
        pocket.find(x => x.paper === row.paper && x.pages === row.pages)
      ).toEqual({ ...row, format: "125x190" });
      for (const quantity of QUANTITIES)
        for (const interior of ["ready", "layout"] as const) {
          const original = {
            format: row.format,
            paper: row.paper,
            pages: row.pages,
            quantity,
            interior,
          };
          const next = { ...original, format: "125x190" };
          expect(productionSchema.parse(next)).toEqual(next);
          const nextQuote = printQuote(
            next,
            5000,
            Date.parse("2027-01-01T00:00:00+02:00")
          );
          const originalQuote = printQuote(
            original,
            5000,
            Date.parse("2027-01-01T00:00:00+02:00")
          );
          expect(nextQuote).toEqual({
            ...originalQuote,
            layoutCents: interior === "layout" ? 14500 : 0,
            subtotalCents:
              originalQuote.subtotalCents - (interior === "layout" ? 7200 : 0),
            totalCents:
              originalQuote.totalCents - (interior === "layout" ? 7200 : 0),
          });
          expect(coverGeometry(next)).toMatchObject({
            widthMm: 125,
            heightMm: 190,
            spineMm: row.spine_mm,
            sheetWidthMm: 260 + row.spine_mm,
            sheetHeightMm: 200,
          });
        }
    }
  });

  it("preserves pocket selection when opening and saving a cover project", () => {
    const project = createProject();
    project.production = normalizeProduction(project.production, {
      format: "125x190",
    });
    expect(
      projectSchema.parse(JSON.parse(JSON.stringify(project))).production.format
    ).toBe("125x190");
  });

  it("accepts pocket manuscript pages and rejects the taller source size", async () => {
    const production = { ...createProject().production, format: "125x190" };
    const makePdf = async (height: number) => {
      const doc = await PDFDocument.create();
      doc.addPage([(125 * 72) / 25.4, (height * 72) / 25.4]);
      return doc.save();
    };
    expect((await inspectPdf(await makePdf(190), production)).sourcePages).toBe(
      1
    );
    await expect(inspectPdf(await makePdf(210), production)).rejects.toThrow(
      "125 × 190"
    );
  });
});
