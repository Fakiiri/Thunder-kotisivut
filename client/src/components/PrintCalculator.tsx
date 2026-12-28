// Thunder Kustannus — Kirjapainolaskuri
// Hinnat: Druktava-hinnasto x2.2 + ALV 13.5%
// Kannen materiaali: Metsä Board
// Vain yhdistelmät joille on hinta Excelissä näytetään

import { useState, useMemo } from "react";
import { useLang } from "@/contexts/LanguageContext";
import { Link } from "wouter";
import { ArrowRight, Calculator, AlertCircle, BookOpen } from "lucide-react";
import { SOFTCOVER_PRICING } from "@/lib/pricingData";
import { usePricingClock } from "@/lib/usePricingClock";
import { pocketOfferActive } from "@shared/pocket-offer";
import { printQuote, PRINT_RUN_CHOICES } from "@shared/print-production";

// Paperin nimet suomeksi
const PAPER_LABELS: Record<string, string> = {
  "80g Standard": "80g — kevyt (romaanit, runot)",
  "100g Standard": "100g — standardi (tietokirjat)",
  "120g Standard": "120g — paksu (kuvakirjat, oppaat, vihot)",
};

// Koon nimet
const FORMAT_LABELS: Record<string, string> = {
  "125x190": "125 × 190 mm — taskukoko",
  "128x210": "128 × 210 mm",
  "135x215": "135 × 215 mm",
  "148x210": "148 × 210 mm",
  "170x240": "170 × 240 mm",
  "210x297": "210 × 297 mm",
};

// Kaikki uniikkit formaatit
const ALL_FORMATS = Array.from(new Set(SOFTCOVER_PRICING.map(d => d.format)));

function fmt(n: number) {
  return n.toLocaleString("fi-FI", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function PrintCalculator() {
  const { t } = useLang();
  const pricingNow = usePricingClock();
  const [format, setFormat] = useState<string>("");
  const [paper, setPaper] = useState<string>("");
  const [pages, setPages] = useState<number | "">("");
  const [qty, setQty] = useState<number | "">("");
  const [calculated, setCalculated] = useState(false);

  // Dynaaminen filtteröinti: mitä papereita on saatavilla valitulle koolle?
  const availablePapers = useMemo(() => {
    if (!format) return [];
    return Array.from(
      new Set(
        SOFTCOVER_PRICING.filter(d => d.format === format).map(d => d.paper)
      )
    );
  }, [format]);

  // Mitä sivumääriä on saatavilla valitulle koolle + paperille?
  const availablePages = useMemo(() => {
    if (!format || !paper) return [];
    return SOFTCOVER_PRICING.filter(
      d => d.format === format && d.paper === paper
    )
      .map(d => d.pages)
      .sort((a, b) => a - b);
  }, [format, paper]);

  // Mitä painosmääriä on saatavilla valitulle yhdistelmälle?
  const availableQtys = useMemo(() => {
    if (!format || !paper || pages === "") return [];
    const entry = SOFTCOVER_PRICING.find(
      d => d.format === format && d.paper === paper && d.pages === Number(pages)
    );
    if (!entry) return [];
    return PRINT_RUN_CHOICES.filter(
      q => (entry.prices as Record<string, number>)[String(q)] != null
    );
  }, [format, paper, pages]);

  // Validointi
  const allFilled = format && paper && pages !== "" && qty !== "";

  // Haku datasta
  const result = useMemo(() => {
    if (!allFilled) return null;
    const entry = SOFTCOVER_PRICING.find(
      d => d.format === format && d.paper === paper && d.pages === Number(pages)
    );
    if (!entry) return null;
    const unitPrice = (entry.prices as Record<string, number>)[String(qty)];
    if (!unitPrice) return null;
    const quote = printQuote({
      format,
      paper,
      pages: Number(pages),
      quantity: Number(qty),
      interior: "ready",
    });
    if (!quote) return null;
    const offer = pocketOfferActive(format, pricingNow);
    const totalPrice = (offer ? quote.totalCents! : quote.printCents) / 100;
    const spine = entry.spine_mm;
    const is32 = Number(pages) === 32;
    return {
      unitPrice: quote.unitCents / 100,
      totalPrice,
      spine,
      is32,
      offer,
      deliveryPrice: quote.deliveryCents! / 100,
    };
  }, [format, paper, pages, qty, allFilled, pricingNow]);

  const handleCalc = () => {
    if (!allFilled) return;
    setCalculated(true);
  };

  const handleReset = () => {
    setFormat("");
    setPaper("");
    setPages("");
    setQty("");
    setCalculated(false);
  };

  // Resetoi alavalintoja kun ylävalinta muuttuu
  const handleFormatChange = (v: string) => {
    setFormat(v);
    setPaper("");
    setPages("");
    setQty("");
    setCalculated(false);
  };

  const handlePaperChange = (v: string) => {
    setPaper(v);
    setPages("");
    setQty("");
    setCalculated(false);
  };

  const handlePagesChange = (v: number | "") => {
    setPages(v);
    setQty("");
    setCalculated(false);
  };

  return (
    <section className="py-12 md:py-16 bg-background">
      <div className="container max-w-3xl">
        {/* Otsikko */}
        <div className="text-center mb-10">
          <span className="orange-line mx-auto" />
          <h2 className="thunder-heading text-4xl md:text-5xl text-foreground mb-3">
            {t.calc.h2}
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            {t.calc.lead}
          </p>
        </div>

        {/* Lomake */}
        <div className="rounded-2xl border border-border bg-card p-8 space-y-6">
          {/* Rivi 1: Koko + Paperi */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Kirjan koko */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                {t.calc.size}
              </label>
              <select
                value={format}
                onChange={e => handleFormatChange(e.target.value)}
                className="w-full rounded-lg border border-border bg-background text-foreground px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">{t.calc.selectSize}</option>
                {ALL_FORMATS.map(f => (
                  <option key={f} value={f}>
                    {FORMAT_LABELS[f] ?? f}
                  </option>
                ))}
              </select>
            </div>

            {/* Paperin tyyppi — näyttää vain saatavilla olevat */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                {t.calc.paper}
              </label>
              <select
                value={paper}
                onChange={e => handlePaperChange(e.target.value)}
                disabled={!format}
                className="w-full rounded-lg border border-border bg-background text-foreground px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 disabled:opacity-40"
              >
                <option value="">
                  {format ? t.calc.selectPaper : t.calc.selectSizeFirst}
                </option>
                {availablePapers.map(p => (
                  <option key={p} value={p}>
                    {PAPER_LABELS[p] ?? p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Rivi 2: Sivumäärä + Painosmäärä */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Sivumäärä — näyttää vain saatavilla olevat */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                {t.calc.pages}
              </label>
              <select
                value={pages}
                onChange={e =>
                  handlePagesChange(
                    e.target.value === "" ? "" : Number(e.target.value)
                  )
                }
                disabled={!paper}
                className="w-full rounded-lg border border-border bg-background text-foreground px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 disabled:opacity-40"
              >
                <option value="">
                  {paper ? t.calc.selectPages : t.calc.selectPaperFirst}
                </option>
                {availablePages.map(p => (
                  <option key={p} value={p}>
                    {p} sivua{p === 32 ? " (vihko)" : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Painosmäärä — näyttää vain saatavilla olevat */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                {t.calc.qty}
              </label>
              <select
                value={qty}
                onChange={e => {
                  setQty(e.target.value === "" ? "" : Number(e.target.value));
                  setCalculated(false);
                }}
                disabled={pages === ""}
                className="w-full rounded-lg border border-border bg-background text-foreground px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 disabled:opacity-40"
              >
                <option value="">
                  {pages !== "" ? t.calc.selectQty : t.calc.selectPagesFirst}
                </option>
                {availableQtys.map(q => (
                  <option key={q} value={q}>
                    {q} kpl
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* --- Nimi + sähköposti (piilotettu pilottivaiheessa) ---
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Nimi ja sukunimi
              </label>
              <input
                type="text"
                placeholder="Etunimi Sukunimi"
                className="w-full rounded-lg border border-border bg-background text-foreground px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Sähköpostiosoite
              </label>
              <input
                type="email"
                placeholder="sinä@esimerkki.fi"
                className="w-full rounded-lg border border-border bg-background text-foreground px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          </div>
          --- Loppu piilotettu osio --- */}

          {/* Laske-nappi */}
          <button
            onClick={handleCalc}
            disabled={!allFilled}
            className={`w-full py-4 rounded-lg font-bold text-base flex items-center justify-center gap-2 transition-all duration-200 ${
              allFilled
                ? "thunder-btn-primary cursor-pointer"
                : "bg-muted text-muted-foreground cursor-not-allowed"
            }`}
          >
            <Calculator className="w-5 h-5" />
            {t.calc.calcBtn}
          </button>

          {/* Varoitus jos ei täytetty */}
          {!allFilled && (
            <p className="text-center text-sm text-muted-foreground flex items-center justify-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-orange-400" />
              {t.calc.fillAll}
            </p>
          )}

          {/* Tulos */}
          {calculated && result && (
            <div className="mt-2 rounded-xl border border-orange-500/40 bg-orange-500/5 p-6 space-y-4">
              {/* Päähinnat */}
              <div className="flex flex-col md:flex-row md:items-end gap-4 md:gap-8">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                    {t.calc.totalPrice} ({qty} kpl)
                  </p>
                  <p className="text-4xl font-extrabold thunder-orange-text">
                    {fmt(result.totalPrice)} €
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                    {t.calc.unitPrice}
                  </p>
                  <p className="text-2xl font-bold text-foreground">
                    {fmt(result.unitPrice)} € / kpl
                  </p>
                </div>
              </div>

              {/* Tekniset tiedot */}
              <div className="border-t border-border/50 pt-4 grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs mb-0.5">
                    {t.calc.spine}
                  </p>
                  <p className="font-semibold text-foreground">
                    {result.spine !== null ? `${result.spine} mm` : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs mb-0.5">
                    {t.calc.cover}
                  </p>
                  <p className="font-semibold text-foreground">Metsä Board</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs mb-0.5">
                    {t.calc.binding}
                  </p>
                  <p className="font-semibold text-foreground">
                    {result.is32 ? t.calc.stapled : t.calc.glued}
                  </p>
                </div>
              </div>

              {/* Huomio 32-sivuisesta */}
              {result.is32 && (
                <p className="text-xs text-orange-400 flex items-start gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  {t.calc.note32}
                </p>
              )}

              <p className="text-sm text-muted-foreground">
                {result.offer
                  ? "Kotiintoimitus sisältyy yllä näkyvään kokonaishintaan."
                  : "Kotiintoimitus " + fmt(result.deliveryPrice) + " €."}{" "}
                Yli 200 kirjan eristä pyydä tarjous.
              </p>
              <p className="text-base font-semibold text-foreground">
                Laskettuasi hinnan voit suunnitella kannen ja tehdä tilauksen.
              </p>
              {
                <Link
                  href={
                    "/kansisuunnittelija?format=" +
                    format +
                    "&paper=" +
                    encodeURIComponent(paper) +
                    "&pages=" +
                    pages +
                    "&quantity=" +
                    qty
                  }
                  className="thunder-btn-primary px-6 py-3 rounded-lg text-sm font-bold inline-flex items-center gap-2"
                >
                  Suunnittele kansi ja tilaa kirjat{" "}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              }
              {/* CTA */}
              <div className="border-t border-border/50 pt-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  {t.calc.ctaLead}
                </p>
                <Link
                  href="/tarjouspyynto"
                  className="thunder-btn-primary px-6 py-3 rounded-lg text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap"
                >
                  {t.calc.ctaBtn} <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          )}

          {/* Tulos: ei dataa löydy */}
          {calculated && !result && allFilled && (
            <div className="mt-2 rounded-xl border border-border bg-muted/30 p-6 text-center">
              <BookOpen className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
              <p className="text-foreground font-semibold mb-1">
                {t.calc.noResult}
              </p>
              <p className="text-sm text-muted-foreground mb-4">
                {t.calc.noResultLead}
              </p>
              <Link
                href="/tarjouspyynto"
                className="thunder-btn-primary px-6 py-3 rounded-lg text-sm font-bold inline-flex items-center gap-2"
              >
                {t.calc.ctaBtn} <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </div>

        {/* Asteriski-huomio 32-sivuisesta */}
        <p className="text-xs text-muted-foreground mt-3 text-center">
          {t.calc.asterisk32}
        </p>

        {/* Nollaa */}
        {calculated && (
          <div className="text-center mt-3">
            <button
              onClick={handleReset}
              className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-2"
            >
              {t.calc.reset}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
