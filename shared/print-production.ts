import { z } from "zod";
import { SOFTCOVER_PRICING, QUANTITIES } from "./print-pricing-data";
import { pocketOfferActive } from "./pocket-offer";
import {
  POD_ENTRY,
  POD_QUANTITIES,
  isPodSpec,
  podPrice,
  singleCopyPriceCents,
  smallRunSurchargeCents,
  SINGLE_COPY_DELIVERY_CENTS,
} from "./pod-pricing";
export const BLEED_MM = 5;
export const SAFE_MM = 5;
export const LAYOUT_CENTS = 21700;
export function layoutPriceCents(format: string) {
  return ["125x190", "135x215", "148x210"].includes(format)
    ? 14500
    : LAYOUT_CENTS;
}
export const DELIVERY_CENTS = 5000;
export const PUBLICATION_SERVICE_CENTS = 7900;
export const PRINT_RUN_CHOICES = [25, 50, 100, 200];
// Existing 2–10-copy pricing awaits a separate quantity-price decision.
const SMALL_RUN_MULTICOPY_UNIT_CENTS = 4000;
export const productionSchema = z
  .object({
    format: z.string().max(20),
    paper: z.string().max(40),
    pages: z.number().int().min(1).max(2000),
    quantity: z.number().int().min(1).max(10000),
    interior: z.enum(["ready", "layout"]),
    publication: z.boolean().optional(),
    ownCopyRequested: z.boolean().optional(),
    ebookRequested: z.boolean().optional(),
    ownCopies: z.number().int().min(0).max(200).optional(),
  })
  .refine(p => !!printEntry(p), {
    message:
      "Valitse hinnastossa oleva koko, paperi, sivumäärä ja painosmäärä.",
  });
export type Production = {
  format: string;
  paper: string;
  pages: number;
  quantity: number;
  interior: "ready" | "layout";
  publication?: boolean;
  ownCopyRequested?: boolean;
  ebookRequested?: boolean;
  ownCopies?: number;
};
export const DEFAULT_PRODUCTION: Production = {
  format: "148x210",
  paper: "80g Standard",
  pages: 160,
  quantity: 100,
  interior: "ready",
};
export const FORMATS = Array.from(
  new Set(SOFTCOVER_PRICING.map(x => x.format))
);
export function papersFor(format: string, pages?: number) {
  return Array.from(
    new Set(
      SOFTCOVER_PRICING.filter(
        x =>
          x.format === format && (pages !== 500 || x.paper !== "120g Standard")
      ).map(x => x.paper)
    )
  );
}
export function pagesFor(format: string, paper: string, publication = false) {
  return [...SOFTCOVER_PRICING, ...(publication ? [POD_ENTRY] : [])]
    .filter(x => x.format === format && x.paper === paper)
    .map(x => x.pages)
    .sort((a, b) => a - b);
}
export function quantitiesFor(
  p: Pick<Production, "format" | "paper" | "pages" | "publication">
) {
  if (p.publication) return [1];
  const e = SOFTCOVER_PRICING.find(
    x => x.format === p.format && x.paper === p.paper && x.pages === p.pages
  );
  return e
    ? PRINT_RUN_CHOICES.filter(
        q => (e.prices as Record<string, number>)[q] != null
      )
    : [];
}
export function copyQuantitiesFor(
  p: Pick<Production, "format" | "paper" | "pages">
) {
  const row = bulkEntry(p);
  return row
    ? [
        ...POD_QUANTITIES,
        ...PRINT_RUN_CHOICES.filter(
          n => (row.prices as Record<string, number>)[n] > 0
        ),
      ]
    : [];
}
function bulkEntry(p: Pick<Production, "format" | "paper" | "pages">) {
  // The special 100-page POD specification uses the next quoted bulk page band.
  return SOFTCOVER_PRICING.filter(
    x => x.format === p.format && x.paper === p.paper && x.pages >= p.pages
  ).sort((a, b) => a.pages - b.pages)[0];
}
export function printEntry(
  p: Pick<
    Production,
    | "format"
    | "paper"
    | "pages"
    | "quantity"
    | "publication"
    | "ownCopyRequested"
    | "ownCopies"
    | "ebookRequested"
  >
) {
  const e = [...SOFTCOVER_PRICING, POD_ENTRY].find(
    x => x.format === p.format && x.paper === p.paper && x.pages === p.pages
  );
  if (p.publication)
    return e &&
      p.quantity === 1 &&
      (!(p.ownCopies || p.ownCopyRequested) ||
        copyQuantitiesFor(p).includes(p.ownCopies || 0))
      ? e
      : null;
  if (p.ownCopyRequested || p.ownCopies || p.ebookRequested) return null;
  return e &&
    QUANTITIES.includes(p.quantity) &&
    (e.prices as Record<string, number>)[p.quantity] > 0
    ? e
    : null;
}
export function printQuote(
  p: Production,
  deliveryCents: number | null = DELIVERY_CENTS,
  now = Date.now()
): {
  unitCents: number;
  printCents: number;
  layoutCents: number;
  deliveryCents: number | null;
  subtotalCents: number;
  totalCents: number | null;
  publicationCents?: number;
} | null {
  const e = printEntry(p);
  if (!e) return null;
  if (p.publication) {
    const layoutCents =
      p.interior === "layout" ? layoutPriceCents(p.format) : 0;
    const copies = p.ownCopies || 0;
    const physical = copies
      ? physicalQuote(
          { ...p, quantity: copies, interior: "ready" },
          deliveryCents,
          now
        )
      : { printCents: 0, deliveryCents: 0 };
    return {
      unitCents: copies ? physical.printCents / copies : 0,
      printCents: physical.printCents,
      publicationCents: PUBLICATION_SERVICE_CENTS,
      layoutCents,
      deliveryCents: physical.deliveryCents,
      subtotalCents:
        PUBLICATION_SERVICE_CENTS + physical.printCents + layoutCents,
      totalCents:
        physical.deliveryCents === null
          ? null
          : PUBLICATION_SERVICE_CENTS +
            physical.printCents +
            physical.deliveryCents +
            layoutCents,
    };
  }
  return physicalQuote(p, deliveryCents, now);
}
function physicalQuote(
  p: Production,
  deliveryCents: number | null,
  now: number
) {
  if (POD_QUANTITIES.includes(p.quantity)) {
    const pod =
      p.quantity === 1
        ? {
            unitCents: singleCopyPriceCents(p),
            printCents: singleCopyPriceCents(p),
            deliveryCents: SINGLE_COPY_DELIVERY_CENTS,
            totalCents: singleCopyPriceCents(p) + SINGLE_COPY_DELIVERY_CENTS,
          }
        : isPodSpec(p)
          ? podPrice(p.quantity)
          : {
              unitCents:
                SMALL_RUN_MULTICOPY_UNIT_CENTS + smallRunSurchargeCents(p),
              printCents:
                (SMALL_RUN_MULTICOPY_UNIT_CENTS + smallRunSurchargeCents(p)) *
                p.quantity,
              deliveryCents,
              totalCents:
                deliveryCents === null
                  ? null
                  : (SMALL_RUN_MULTICOPY_UNIT_CENTS +
                      smallRunSurchargeCents(p)) *
                      p.quantity +
                    deliveryCents,
            };
    const layoutCents =
      p.interior === "layout" ? layoutPriceCents(p.format) : 0;
    return {
      ...pod,
      layoutCents,
      subtotalCents: pod.printCents + layoutCents,
      totalCents: pod.totalCents === null ? null : pod.totalCents + layoutCents,
    };
  }
  const unitCents = Math.round(
    (bulkEntry(p)!.prices as Record<string, number>)[p.quantity] * 100
  );
  let printCents = unitCents * p.quantity;
  let layoutCents = p.interior === "layout" ? layoutPriceCents(p.format) : 0;
  if (pocketOfferActive(p.format, now)) {
    // Allocate the discount to the existing tax-inclusive checkout lines.
    // Assign rounding remainder to printing so the full order is exactly -10%.
    const total = Math.round(
      (printCents + layoutCents + (deliveryCents ?? 0)) * 0.9
    );
    layoutCents = Math.round(layoutCents * 0.9);
    if (deliveryCents !== null) deliveryCents = Math.round(deliveryCents * 0.9);
    printCents = total - layoutCents - (deliveryCents ?? 0);
  }
  return {
    unitCents: printCents / p.quantity,
    printCents,
    layoutCents,
    deliveryCents,
    subtotalCents: printCents + layoutCents,
    totalCents:
      deliveryCents === null ? null : printCents + layoutCents + deliveryCents,
  };
}
export function coverGeometry(p: Production) {
  const e = printEntry(p);
  if (!e)
    throw new Error(
      "Kannen mittoja ei voida laskea ilman hinnastossa olevaa yhdistelmää."
    );
  const [widthMm, heightMm] = p.format.split("x").map(Number);
  const spineMm = e.spine_mm ?? 0;
  return {
    widthMm,
    heightMm,
    spineMm,
    bleedMm: BLEED_MM,
    safeMm: SAFE_MM,
    sheetWidthMm: 2 * widthMm + spineMm + 2 * BLEED_MM,
    sheetHeightMm: heightMm + 2 * BLEED_MM,
    backX: BLEED_MM,
    spineX: BLEED_MM + widthMm,
    frontX: BLEED_MM + widthMm + spineMm,
    binding: p.pages === 32 ? "stapled" : "glued",
  };
}
export function formatMoney(cents: number) {
  return (
    (cents / 100).toLocaleString("fi-FI", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + " €"
  );
}
export function formatMm(mm: number) {
  return mm.toLocaleString("fi-FI", { maximumFractionDigits: 2 }) + " mm";
}
export function normalizeProduction(
  p: Production,
  patch: Partial<Production>
): Production {
  const next = { ...p, ...patch };
  if (!FORMATS.includes(next.format)) next.format = DEFAULT_PRODUCTION.format;
  if (!papersFor(next.format, next.pages).includes(next.paper))
    next.paper = papersFor(next.format, next.pages)[0];
  const pageChoices = pagesFor(next.format, next.paper, next.publication);
  if (!pageChoices.includes(next.pages))
    next.pages =
      pageChoices.find(n => n >= next.pages) ??
      pageChoices[pageChoices.length - 1];
  if (
    next.publication &&
    next.ownCopies &&
    !copyQuantitiesFor(next).includes(next.ownCopies)
  ) {
    next.ownCopies = 0;
    next.ownCopyRequested = false;
  }
  if (!quantitiesFor(next).includes(next.quantity))
    next.quantity = quantitiesFor(next)[0];
  return next;
}
