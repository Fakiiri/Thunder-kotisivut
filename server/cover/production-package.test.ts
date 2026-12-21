import { describe, it, expect } from "vitest";
import { mkdir, writeFile } from "node:fs/promises";
import { PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import { inflateRawSync } from "node:zlib";
import { randomUUID } from "node:crypto";
import { createProject } from "../../client/src/lib/cover/model";
import { coverGeometry, printQuote } from "../../shared/print-production";
import { normalizeIsbn, ean13Bits, isbnBox } from "../../shared/isbn";
import { INITIAL_ISBNS } from "./isbn-pool";
import {
  buildProductionPackage,
  productionZip,
  checkProductionCover,
} from "./production-package";
import { deliverOrderJob } from "../payments";
import type { Submission } from "./submissions";

const profile = {
  id: "test-cmyk",
  icc: "cmyk",
  conversionConfigured: true,
  maxInkPercent: 400,
  minimumImageDpi: 300,
};
function unzip(zip: Buffer) {
  const out = new Map<string, Buffer>();
  let p = 0;
  while (zip.readUInt32LE(p) === 0x04034b50) {
    const n = zip.readUInt16LE(p + 26),
      extra = zip.readUInt16LE(p + 28),
      size = zip.readUInt32LE(p + 18);
    const name = zip.subarray(p + 30, p + 30 + n).toString(),
      start = p + 30 + n + extra;
    out.set(name, inflateRawSync(zip.subarray(start, start + size)));
    p = start + size;
  }
  expect(zip.readUInt32LE(p)).toBe(0x02014b50);
  return out;
}
async function fixture(): Promise<Submission> {
  const project = createProject();
  project.title = "Oma kirja";
  project.author = "Aino Tekijä";
  project.back = "Valmis takakansiteksti.";
  project.ink = "#ffffff";
  project.production.interior = "ready";
  const doc = await PDFDocument.create();
  doc.addPage([(148 * 72) / 25.4, (210 * 72) / 25.4]);
  return {
    receipt: {
      id: randomUUID(),
      status: "awaiting_review",
      totalCents: 123,
      provisional: false,
      expires: Date.now() + 9999,
    },
    customer: {
      name: "Aino Tekijä",
      email: "test@example.invalid",
      phone: "",
      address: "Testitie 1",
      postal: "00100",
      city: "Helsinki",
    },
    project,
    projectId: randomUUID(),
    revision: 1,
    manuscript: Buffer.from(await doc.save()).toString("base64"),
    filename: "sisus.pdf",
    digest: "test",
    geometry: coverGeometry(project.production),
    quote: printQuote(project.production)!,
    receivedAt: Date.now(),
    review: "required",
    directOrder: true,
    pdfPages: { sourcePages: 160, billedPages: 160, blankPages: 0 },
  };
}
describe("paid print production package", () => {
  it("validates all supplied ISBNs and emits a 95-module EAN-13 symbol with correct guards", () => {
    expect(new Set(INITIAL_ISBNS).size).toBe(10);
    for (const n of INITIAL_ISBNS) {
      expect(normalizeIsbn(n)).toBe(n);
      const bits = ean13Bits(n);
      expect(bits).toHaveLength(95);
      expect(bits.slice(0, 3)).toBe("101");
      expect(bits.slice(45, 50)).toBe("01010");
      expect(bits.slice(-3)).toBe("101");
    }
    expect(() => normalizeIsbn("9789527692906")).toThrow();
    // ISBN starts with 9: the first six modules use LGGLGL parity.
    expect(ean13Bits(INITIAL_ISBNS[0]).slice(3, 10)).toBe("0111011");
  });
  it("writes a standard ZIP with independently decompressible entries", () => {
    const zip = productionZip([
      { name: "sisus.pdf", data: Buffer.from("synthetic") },
      { name: "tilaus.txt", data: Buffer.from("Ääkköset") },
    ]);
    expect(unzip(zip).get("tilaus.txt")!.toString()).toBe("Ääkköset");
  });
  it("exports embedded vector fonts, CMYK and barcode; preserves interior bytes and 5 mm boxes", async () => {
    const saved = await fixture();
    const result = await buildProductionPackage(
      saved,
      INITIAL_ISBNS[0],
      profile
    );
    if (process.env.COVER_TEST_PREVIEW_DIR) {
      await mkdir(process.env.COVER_TEST_PREVIEW_DIR, { recursive: true });
      await writeFile(
        process.env.COVER_TEST_PREVIEW_DIR + "/testikansi-ei-painoon.pdf",
        result.cover
      );
      await writeFile(
        process.env.COVER_TEST_PREVIEW_DIR + "/testipaketti-ei-tilaus.zip",
        result.zip
      );
    }
    const files = unzip(result.zip),
      cover = await PDFDocument.load(files.get("kansi-5mm-CMYK.pdf")!);
    const g = coverGeometry(saved.project.production),
      p = cover.getPage(0);
    expect((p.getSize().width * 25.4) / 72).toBeCloseTo(g.sheetWidthMm, 4);
    expect((p.getSize().height * 25.4) / 72).toBeCloseTo(g.sheetHeightMm, 4);
    expect((p.getTrimBox().x * 25.4) / 72).toBeCloseTo(5, 4);
    expect(
      ((p.getWidth() - p.getTrimBox().x - p.getTrimBox().width) * 25.4) / 72
    ).toBeCloseTo(5, 4);
    expect(
      ((p.getHeight() - p.getTrimBox().y - p.getTrimBox().height) * 25.4) / 72
    ).toBeCloseTo(5, 4);
    expect(result.cover.toString("latin1")).toContain("/DeviceCMYK");
    expect(result.cover.toString("latin1")).not.toContain("/DeviceRGB");
    expect(result.cover.toString("latin1")).toContain("/FontFile2");
    expect(
      files.get("sisus.pdf")!.equals(Buffer.from(saved.manuscript, "base64"))
    ).toBe(true);
    expect(files.get("painotilaus-ja-toimitus.txt")!.toString()).toContain(
      "Testitie 1"
    );
    expect(files.get("painotilaus-ja-toimitus.txt")!.toString()).toContain(
      INITIAL_ISBNS[0]
    );
    for (const width of [125, 128, 135, 148, 170, 210]) {
      const box = isbnBox(width, 190);
      expect(box.x).toBeGreaterThanOrEqual(5);
      expect(box.x + box.width).toBeLessThanOrEqual(width - 5);
    }
  }, 30000);
  it("blocks placeholder/overflow covers before checkout instead of selling manual rework", async () => {
    await expect(
      checkProductionCover(createProject(), profile)
    ).rejects.toThrow("Kannen painotarkistus");
    const s = await fixture();
    s.project.positions.back.y = 0.98;
    await expect(checkProductionCover(s.project, profile)).rejects.toThrow();
    await expect(
      buildProductionPackage(
        { ...s, filename: "kasikirjoitus.docx" },
        INITIAL_ISBNS[0],
        profile
      )
    ).rejects.toThrow("taittotyön");
  }, 30000);
  it("attaches two separate PDFs to the paid owner message, never to the buyer-list", async () => {
    const calls: any[] = [];
    const order = {
      sessionId: "cs_test_paid",
      eventId: "evt_test",
      packageId: "painatus" as const,
      coverRequestId: randomUUID(),
      coverPriceLocked: true,
      email: "author@example.invalid",
      name: "Author",
      amountTotal: 14900,
      currency: "eur" as const,
    };
    let requests = 0;
    const settings = {
      apiKey: "test",
      ownerEmail: "info@thunderkustannus.fi",
      senderEmail: "info@thunderkustannus.fi",
      buyerListId: 1,
      responseWindow: "business-day" as const,
      productionAttachment: async (id: string, session: string) => {
        expect(session).toBe(order.sessionId);
        expect(id).toBe(order.coverRequestId);
        requests++;
        return {
          attachments: [
            { name: "kansi-5mm-CMYK.pdf", content: "JVBERg==" },
            { name: "sisus.pdf", content: "JVBERg==" },
          ],
          details: "ISBN: 9789527692905\nTOIMITUS: Esimerkkikatu 1",
        };
      },
      request: (async (_u: any, i: any) => {
        calls.push(JSON.parse(i.body));
        return new Response("{}", { status: 201 });
      }) as typeof fetch,
    };
    await deliverOrderJob(
      { id: "a", kind: "owner", order, providerKey: randomUUID(), attempts: 1 },
      settings
    );
    await deliverOrderJob(
      {
        id: "b",
        kind: "buyer-list",
        order,
        providerKey: randomUUID(),
        attempts: 1,
      },
      settings
    );
    expect(requests).toBe(1);
    expect(calls[0].attachment.map((a: any) => a.name)).toEqual([
      "kansi-5mm-CMYK.pdf",
      "sisus.pdf",
    ]);
    expect(calls[0].textContent).toContain("TOIMITUS: Esimerkkikatu 1");
    expect(calls[0].to).toEqual([{ email: "info@thunderkustannus.fi" }]);
    expect(calls[1].attachment).toBeUndefined();
    await expect(
      deliverOrderJob(
        {
          id: "large",
          kind: "owner",
          order,
          providerKey: randomUUID(),
          attempts: 1,
        },
        {
          ...settings,
          productionAttachment: async () => ({
            attachments: [
              { name: "sisus.pdf", content: "A".repeat(18_000_000) },
            ],
            details: "Test order",
          }),
        }
      )
    ).rejects.toMatchObject({ retryable: false });
    expect(calls).toHaveLength(2);
  });
});
