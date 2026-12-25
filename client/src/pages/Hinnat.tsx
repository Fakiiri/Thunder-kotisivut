// Thunder Kustannus — Hinnoittelusivu v3 (SEO-parannettu)
import { Link } from "wouter";
import { CheckCircle2, XCircle, ArrowRight } from "lucide-react";
import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import PackageFeatures from "@/components/PackageFeatures";
import { PACKAGE_TERMS } from "@/lib/sales-content";
import Footer from "@/components/Footer";
import QuizCTA from "@/components/QuizCTA";
import PackagePurchase, { KlarnaNote } from "@/components/PackagePurchase";
import { PACKAGES } from "@/lib/data";
import { useSEO } from "@/hooks/useSEO";
import { useLang } from "@/contexts/LanguageContext";
import type { PackageTranslation, FaqItem } from "@/lib/i18n";

export default function Hinnat() {
  const { t, lang } = useLang();
  const pkgTranslations: readonly PackageTranslation[] | undefined =
    lang === "en" && t.pricing.packages ? t.pricing.packages : undefined;

  const FI_FAQ = [
    { q: "Kuinka kauan julkaisuprosessi kestää?", a: PACKAGE_TERMS.fi },
    { q: "Säilytänkö oikeudet kirjaani?", a: "Kyllä, täysin. Kirjailija omistaa aina tekijänoikeudet kirjaansa. Me hoidamme julkaisuprosessin, mutta oikeudet pysyvät sinulla." },
    { q: "Miten tekijänpalkkiot maksetaan?", a: "Maksamme tekijänpalkkiot neljännesvuosittain. Saat yksityiskohtaiset myyntiraportit kaikista jakelukanavista." },
    { q: "Voinko muuttaa kirjan hintaa myöhemmin?", a: "Kyllä. Voit muuttaa kirjan myyntihintaa milloin tahansa — me päivitämme hinnan kaikkiin jakelukanaviin." },
    { q: "Mitä tapahtuu jos haluan lopettaa sopimuksen?", a: "Sopimus on irtisanottavissa 3 kuukauden varoitusajalla. Kirjasi poistetaan jakelusta ja oikeudet pysyvät sinulla." },
  ];
  const faqItems: readonly FaqItem[] = lang === "en" && t.pricingFaq ? t.pricingFaq : FI_FAQ;
  useSEO({
    title: "Kirjan julkaisemisen hinnat ja julkaisupaketit",
    description: "Thunder Kustannuksen julkaisupaketit: Digi 890 €, Printti 1 690 €, Premium 2 990 €. Kaikki sisältävät taiton, kansisuunnittelun, ISBN-tunnuksen ja jakelun. Digi sis. ALV 25,5 %, Printti ja Premium sis. ALV 13,5 %.",
    canonical: "/hinnat",
    keywords: "Thunder Kustannus hinnat, omakustanne hinta, kirjan julkaiseminen hinta, julkaisualusta paketti, äänikirja hinta",
  });

  useEffect(() => {
    const schemaId = "hinnat-schema";
    let el = document.getElementById(schemaId);
    if (!el) {
      el = document.createElement("script");
      el.id = schemaId;
      (el as HTMLScriptElement).type = "application/ld+json";
      document.head.appendChild(el);
    }
    el.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "FAQPage",
          "mainEntity": [
            { "@type": "Question", "name": "Kuinka kauan julkaisuprosessi kestää?", "acceptedAnswer": { "@type": "Answer", "text": PACKAGE_TERMS.fi } },
            { "@type": "Question", "name": "Säilytänkö oikeudet kirjaani?", "acceptedAnswer": { "@type": "Answer", "text": "Kyllä, täysin. Kirjailija omistaa aina tekijänoikeudet kirjaansa. Me hoidamme julkaisuprosessin, mutta oikeudet pysyvät sinulla." } },
            { "@type": "Question", "name": "Miten tekijänpalkkiot maksetaan?", "acceptedAnswer": { "@type": "Answer", "text": "Maksamme tekijänpalkkiot neljännesvuosittain. Saat yksityiskohtaiset myyntiraportit kaikista jakelukanavista." } },
            { "@type": "Question", "name": "Voinko muuttaa kirjan hintaa myöhemmin?", "acceptedAnswer": { "@type": "Answer", "text": "Kyllä. Voit muuttaa kirjan myyntihintaa milloin tahansa — me päivitämme hinnan kaikkiin jakelukanaviin." } },
            { "@type": "Question", "name": "Mitä tapahtuu jos haluan lopettaa sopimuksen?", "acceptedAnswer": { "@type": "Answer", "text": "Sopimus on irtisanottavissa 3 kuukauden varoitusajalla. Kirjasi poistetaan jakelusta ja oikeudet pysyvät sinulla." } }
          ]
        },
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Etusivu", "item": "https://thunderkustannus.fi/" },
            { "@type": "ListItem", "position": 2, "name": "Hinnat", "item": "https://thunderkustannus.fi/hinnat" }
          ]
        }
      ]
    });
    return () => { const s = document.getElementById(schemaId); if (s) s.remove(); };
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <div className="pt-24 pb-20">
        <div className="container">
          {/* Header */}
          <div className="text-center mb-16">
            <span className="orange-line mx-auto" />
            <h1 className="thunder-heading text-5xl md:text-6xl text-foreground mb-4">
              {t.pricing.h1}
            </h1>
            <p className="text-muted-foreground text-xl max-w-2xl mx-auto">
              {t.pricing.lead}
            </p>
          </div>

          <section className="rounded-2xl border-2 border-orange-500 p-8 mb-12 max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold mb-4">
              {lang === "en"
                ? "Publish your own book – €79"
                : "Oman kirjan julkaisu – 79 €"}
            </h2>
            <p className="mb-5">
              {lang === "en"
                ? "Supply a print-ready PDF and make the cover yourself. ISBN and bookstore distribution are included. Author copies, delivery and layout are priced separately."
                : "Toimita painovalmis PDF ja tee kansi itse. ISBN ja kirjakauppajakelu sisältyvät hintaan. Omat kirjat, toimitus ja mahdollinen taitto veloitetaan erikseen."}
            </p>
            <Link
              href="/julkaise-oma-kirja"
              className="inline-block rounded-lg bg-orange-600 text-white px-6 py-3 font-bold"
            >
              {lang === "en"
                ? "See prices and start"
                : "Katso hinnat ja aloita"}{" "}
              →
            </Link>
          </section>
          {/* Packages */}
          <div className="grid grid-cols-1 md:grid-cols-3 items-start gap-8 max-w-6xl mx-auto mb-20">
            {PACKAGES.map((pkg) => (
              <div
                key={pkg.id}
                className={`relative rounded-xl p-8 border flex flex-col transition-all ${
                  pkg.highlight
                    ? "border-orange-400 bg-white shadow-[0_0_0_1px_oklch(0.68_0.20_42/0.3),0_12px_48px_oklch(0.68_0.20_42/0.12)]"
                    : "border-border bg-white hover:shadow-md"
                }`}
              >
                {pkg.highlight && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <span className="thunder-orange-bg text-white text-xs font-bold px-5 py-1.5 rounded-full uppercase tracking-wider">
                      {t.pricing.popular}
                    </span>
                  </div>
                )}

                <div className="mb-8">
                  <p className="text-muted-foreground text-xs uppercase tracking-widest mb-2">
                    {pkgTranslations ? pkgTranslations[PACKAGES.indexOf(pkg)]?.tagline : pkg.tagline}
                  </p>
                  <h2 className="text-foreground text-3xl font-extrabold mb-4">{pkg.name}</h2>
                  <div className="flex flex-col gap-1 mb-4">
                    <span className="thunder-orange text-4xl md:text-3xl lg:text-5xl font-extrabold whitespace-nowrap">{pkg.price} €</span>
                    <span className="text-muted-foreground text-sm">{pkg.priceNote}</span>
                  </div>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {pkgTranslations ? pkgTranslations[PACKAGES.indexOf(pkg)]?.description : pkg.description}
                  </p>
                </div>

                <div className="flex-1 mb-8">
                  <p className="text-foreground/40 text-xs uppercase tracking-widest mb-4">
                    {lang === "en" ? "Included" : "Sisältyy"}
                  </p>
                  <PackageFeatures emphasizeAudio={pkg.id === "digi"} features={pkgTranslations ? pkgTranslations[PACKAGES.indexOf(pkg)]?.features ?? pkg.features : pkg.features} />

                  {((pkgTranslations ? pkgTranslations[PACKAGES.indexOf(pkg)]?.notIncluded ?? pkg.notIncluded : pkg.notIncluded).length > 0) && (
                    <>
                      <p className="text-foreground/30 text-xs uppercase tracking-widest mt-6 mb-3">
                        {lang === "en" ? "Not included" : "Ei sisälly"}
                      </p>
                      <ul className="space-y-2">
                        {(pkgTranslations ? pkgTranslations[PACKAGES.indexOf(pkg)]?.notIncluded ?? pkg.notIncluded : pkg.notIncluded).map((f) => (
                          <li key={f} className="flex items-start gap-3 text-sm text-foreground/35">
                            <XCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                            {f}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>

                <PackagePurchase
                  packageId={pkg.id}
                  placement="pricing_packages"
                  className={`w-full py-3.5 rounded-lg text-sm font-bold text-center block transition-all ${
                    pkg.highlight ? "thunder-btn-primary" : "thunder-btn-outline"
                  }`}
                >
                  {pkg.cta} <ArrowRight className="inline w-4 h-4 ml-1" />
                </PackagePurchase>
                {pkg.id === "premium" && <Link href="/asiantuntijakirja" className="mt-5 text-center font-semibold text-sm thunder-orange underline underline-offset-4">{lang === "en" ? "For experts and entrepreneurs" : "Lue lisää asiantuntijoille"}</Link>}
              </div>
            ))}
          </div>

          <div className="mb-12 max-w-4xl mx-auto"><KlarnaNote /><p className="mt-6 text-sm leading-relaxed text-muted-foreground border border-border rounded-xl p-5">{PACKAGE_TERMS[lang]}</p></div>
          {/* FAQ */}
          <div className="max-w-3xl mx-auto">
            <h2 className="thunder-heading text-3xl text-foreground mb-8 text-center">
              {lang === "en" ? "Frequently asked questions" : "Usein kysytyt kysymykset"}
            </h2>
            <div className="space-y-3">
              {faqItems.map((item) => (
                <details
                  key={item.q}
                  className="group border border-border rounded-xl bg-white overflow-hidden"
                >
                  <summary className="flex items-center justify-between p-5 cursor-pointer text-foreground font-semibold text-sm hover:text-orange-500 transition-colors list-none">
                    {item.q}
                    <span className="thunder-orange group-open:rotate-45 transition-transform text-xl font-light">+</span>
                  </summary>
                  <div className="px-5 pb-5 text-muted-foreground text-sm leading-relaxed border-t border-border pt-4">
                    {item.a}
                  </div>
                </details>
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="text-center mt-20">
            <p className="text-muted-foreground mb-6">{t.pricing.customLead}</p>
            <Link href="/tarjouspyynto" className="thunder-btn-primary px-10 py-4 rounded-lg text-base font-bold inline-flex items-center gap-2">
              {t.pricing.customBtn} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
      <div className="container"><QuizCTA source="pricing" /></div>
      <Footer />
    </div>
  );
}
