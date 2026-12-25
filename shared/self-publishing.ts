import {
  layoutPriceCents,
  PUBLICATION_SERVICE_CENTS,
} from "./print-production";

// Publication and physical copies are separate products. Never derive a single-copy
// production price from a bulk run's unit price or accept a browser-supplied price.
export { PUBLICATION_SERVICE_CENTS };
export const PUBLICATION_SERVICE = {
  name: "Oman kirjan julkaisu",
  route: "/julkaise-oma-kirja",
  source: "https://www.bod.fi/hinnat",
  includedFi: [
    "ISBN-tunnus ja viivakoodi",
    "Kirjan tuotetietojen ilmoittaminen kirjakauppajakeluamme varten",
    "Kansisuunnittelijan käyttö",
    "Aineiston tekninen tarkistus ennen tuotantoa",
  ],
  excludedFi: [
    "Oman kirjakappaleen painatus ja toimitus",
    "Sisäsivujen taitto, oikoluku ja kustannustoimitus",
    "Henkilökohtainen kansisuunnittelu ja markkinointi",
  ],
} as const;

export type SingleCopyCosts = {
  printCents: number;
  deliveryCents: number;
};

export function publicationQuote(
  input: {
    format: string;
    interior: "ready" | "layout";
    ownCopy: boolean;
  },
  verifiedCosts?: SingleCopyCosts
) {
  const layoutCents =
    input.interior === "layout" ? layoutPriceCents(input.format) : 0;
  if (input.ownCopy && !verifiedCosts)
    return {
      publicationCents: PUBLICATION_SERVICE_CENTS,
      layoutCents,
      printCents: null,
      deliveryCents: null,
      totalCents: null,
      checkoutReady: false,
    };
  if (
    input.ownCopy &&
    [verifiedCosts!.printCents, verifiedCosts!.deliveryCents].some(
      n => !Number.isSafeInteger(n) || n < 0
    )
  )
    throw Error("Yhden kappaleen painatus- ja toimitushinta on vahvistettava.");
  const printCents = input.ownCopy ? verifiedCosts!.printCents : 0;
  const deliveryCents = input.ownCopy ? verifiedCosts!.deliveryCents : 0;
  return {
    publicationCents: PUBLICATION_SERVICE_CENTS,
    layoutCents,
    printCents,
    deliveryCents,
    totalCents:
      PUBLICATION_SERVICE_CENTS + layoutCents + printCents + deliveryCents,
    checkoutReady: true,
  };
}
