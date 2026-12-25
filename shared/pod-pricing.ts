// Approved customer prices in cents, including VAT. Procurement quotes and
// commercial margin calculations are retained separately from public source.
// A5, 100 black-and-white pages, 80 gsm; matt laminated softcover, spine 5.9 mm.
export const POD_FORMAT = "148x210";
export const POD_PAGES = 100;
export const POD_PAPER = "80g Standard";
export const POD_SPINE_MM = 5.9;
export const POD_QUANTITIES = Array.from({ length: 10 }, (_, i) => i + 1);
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
