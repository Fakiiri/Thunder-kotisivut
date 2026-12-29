// Approved customer prices in cents, including VAT. Procurement quotes and
// commercial margin calculations are retained separately from public source.
// A5, 100 black-and-white pages, 80 gsm; matt laminated softcover, spine 5.9 mm.
export const POD_FORMAT = "148x210";
export const POD_PAGES = 100;
export const POD_PAPER = "80g Standard";
export const POD_SPINE_MM = 5.9;
export const POD_QUANTITIES = Array.from({ length: 10 }, (_, i) => i + 1);
// Approved one-copy customer prices including VAT; 80/100 gsm share the base.
const SINGLE_COPY_400_CENTS: Record<string, number> = {
  "125x190": 2050,
  "128x210": 2137,
  "135x215": 2137,
  "148x210": 2242,
  "170x240": 3428,
  "210x297": 3578,
};
export const SINGLE_COPY_DELIVERY_CENTS = 3246;
export function smallRunSurchargeCents(p: { pages: number; paper: string }) {
  return (p.pages === 500 ? 500 : 0) + (p.paper === "120g Standard" ? 300 : 0);
}
export function singleCopyPriceCents(p: {
  format: string;
  pages: number;
  paper: string;
}) {
  const end = SINGLE_COPY_400_CENTS[p.format];
  if (
    !end ||
    p.pages < 1 ||
    p.pages > 500 ||
    (p.pages === 500 && p.paper === "120g Standard")
  )
    throw Error("Tälle kirjalle ei ole yhden kappaleen hintaa.");
  const base =
    p.pages > 400
      ? end
      : Math.round(1890 + (Math.max(0, p.pages - 100) / 300) * (end - 1890));
  return base + smallRunSurchargeCents(p);
}
const RETAIL = [
  [1890, 3246],
  [3589, 3302],
  [5097, 3357],
  [6413, 3413],
  [7538, 3468],
  [8473, 3524],
  [9216, 3579],
  [9768, 3635],
  [10128, 3690],
  [10298, 3746],
] as const;
export function podPrice(quantity: number) {
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10)
    throw Error("POD-painos on 1–10 kappaletta.");
  const [printCents, deliveryCents] = RETAIL[quantity - 1];
  return {
    quantity,
    printCents,
    deliveryCents,
    unitCents: printCents / quantity,
    totalCents: printCents + deliveryCents,
  };
}
// Scale the approved A5 quantity schedule by the selected one-copy base price.
// Paper and 500-page supplements stay per-copy and are not discounted.
export function smallRunPrice(
  p: { format: string; paper: string; pages: number },
  quantity: number
) {
  const reference = podPrice(quantity);
  const surcharge = smallRunSurchargeCents(p);
  const base = singleCopyPriceCents(p) - surcharge;
  const printCents =
    Math.round((base * reference.printCents) / 1890) + surcharge * quantity;
  return {
    quantity,
    printCents,
    unitCents: printCents / quantity,
    deliveryCents: reference.deliveryCents,
    totalCents: printCents + reference.deliveryCents,
  };
}
export function isPodSpec(p: { format: string; paper: string; pages: number }) {
  return (
    p.format === POD_FORMAT && p.paper === POD_PAPER && p.pages === POD_PAGES
  );
}
export const POD_ENTRY = {
  format: POD_FORMAT,
  paper: POD_PAPER,
  pages: POD_PAGES,
  spine_mm: POD_SPINE_MM,
  prices: Object.fromEntries(
    POD_QUANTITIES.map(q => [q, podPrice(q).unitCents / 100])
  ),
};
