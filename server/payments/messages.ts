import { ORDER_PACKAGES } from "../../shared/commerce";
import type { PaidOrder } from "./core";
import {
  PDF_PRICE_NOTICE,
  PAGE_PRICE_NOTICE,
} from "../../shared/page-settlement";

export function escapeHtml(text: string) {
  return text.replace(
    /[&<>"']/g,
    char =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!
  );
}
export type ResponseWindow = "24h" | "business-day";
export function customerMessage(order: PaidOrder, window: ResponseWindow) {
  const pkg = ORDER_PACKAGES[order.packageId];
  const packageName = order.publication ? "Oman kirjan julkaisu" : pkg.name;
  const promise =
    window === "24h" ? "24 tunnin kuluessa" : "yhden arkipäivän kuluessa";
  const text = [
    "Hei!",
    "",
    `Kiitos ostostasi! Olemme vastaanottaneet maksusi: ${packageName}.`,
    "",
    order.packageId === "painatus"
      ? `Otamme sinuun yhteyttä ${promise} ja käymme läpi painatuksen seuraavat vaiheet.`
      : `Otamme sinuun yhteyttä ${promise} ja annamme ohjeet aineiston toimittamista varten.`,
    "",
    order.publication
      ? "Julkaisumaksu sisältää ISBN-tunnuksen ja kirjan tuotetietojen ilmoittamisen jakeluun. Omien kirjojen painatus ja toimitus sisältyvät vain, jos ne on eritelty maksusi yhteydessä. Taitto on erillinen lisäpalvelu. Tarkistamme aineiston ja sovimme julkaisun tiedot ennen teoksen ilmoittamista jakeluun."
      : pkg.preparation,
    ...(order.coverRequestId
      ? ["", order.coverPriceLocked ? PDF_PRICE_NOTICE : PAGE_PRICE_NOTICE]
      : []),
    "",
    order.packageId === "painatus"
      ? "Sinun ei tarvitse lähettää samoja tiedostoja uudelleen. Maksu ei käynnistä painatusta automaattisesti: tarkistamme aineiston ensin."
      : "Sinun ei tarvitse lähettää tiedostoja vielä. Sovimme kanssasi aineiston toimitustavan ja seuraavat vaiheet henkilökohtaisesti.",
    "",
    "Jos haluat kertoa jotain tilauksestasi jo nyt, voit vastata tähän viestiin.",
    "",
    `Tilaustunnus: ${order.sessionId}`,
    ...(order.coverRequestId
      ? [`Aineistopyyntö: ${order.coverRequestId}`]
      : []),
    "",
    "Ystävällisin terveisin,",
    "Santeri Sandberg",
    "Thunder Kustannus",
    "info@thunderkustannus.fi",
    "040 351 9546",
  ].join("\n");
  return {
    subject: `Kiitos tilauksestasi – ${packageName}`,
    textContent: text,
    htmlContent: `<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;color:#171715"><h1 style="font-size:25px">Thunder<span style="color:#ff620a">Kustannus</span></h1>${text
      .split("\n\n")
      .map(
        p =>
          `<p style="font-size:16px;line-height:1.7">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`
      )
      .join("")}</div>`,
  };
}

export function ownerMessage(order: PaidOrder, window: ResponseWindow) {
  const pkg = ORDER_PACKAGES[order.packageId];
  const packageName = order.publication ? "Oman kirjan julkaisu" : pkg.name;
  const total = new Intl.NumberFormat("fi-FI", {
    style: "currency",
    currency: "EUR",
  }).format(order.amountTotal / 100);
  return {
    subject: `Uusi maksettu tilaus: ${packageName}`,
    textContent: [
      "Uusi maksettu tilaus Thunder Kustannuksen sivustolta.",
      ...(order.publication ? ["JULKAISUTILAUS: ilmoita ISBN ja tuotetiedot jakeluun. Painata vain tilaukselle erikseen maksetut omat kappaleet."] : []),
      "",
      `Paketti: ${packageName}`,
      `Asiakas: ${order.name || "Nimeä ei annettu"}`,
      `Sähköposti: ${order.email}`,
      `Maksettu summa: ${total}`,
      `Stripe-tilaustunnus: ${order.sessionId}`,
      "",
      order.packageId === "painatus"
        ? `Aineistopyyntö: ${order.coverRequestId}. ${order.coverPriceLocked ? "Erilliset PDF-liitteet sisältävät ISBN-viivakoodillisen CMYK-kannen (5 mm leikkuuvarat) ja sisuksen. Paino- ja toimitustiedot ovat tämän viestin lopussa. Tarkista aineisto ja koordinoi painatus." : "Word-aineisto vaatii erillisen taittotyön ennen tuotantoa."} ${order.coverPriceLocked ? PDF_PRICE_NOTICE : PAGE_PRICE_NOTICE}`
        : `Ota asiakkaaseen yhteyttä ${window === "24h" ? "24 tunnin" : "yhden arkipäivän"} kuluessa ja lähetä aineiston toimitusohjeet.`,
      "Ostajan lisääminen Brevon Tilanneet-listalle käsitellään omana jonotehtävänään. Tarkista jonon tilanne, jos myyntisarja on käynnissä.",
    ].join("\n"),
  };
}
