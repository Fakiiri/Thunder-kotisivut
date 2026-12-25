import { useState } from "react";
import { Link } from "wouter";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useSEO } from "@/hooks/useSEO";
import { useLang } from "@/contexts/LanguageContext";
import { POD_QUANTITIES, podPrice } from "@shared/pod-pricing";
import {
  formatMoney,
  PUBLICATION_SERVICE_CENTS,
} from "@shared/print-production";

export default function JulkaiseOmaKirja() {
  const { lang } = useLang();
  const en = lang === "en";
  const [copies, setCopies] = useState(1);
  const physical = copies ? podPrice(copies) : { totalCents: 0 };
  const studio =
    "/kansisuunnittelija?service=publication&format=148x210&paper=80g%20Standard&pages=100&quantity=1&ownCopies=" +
    copies;
  useSEO({
    title: en ? "Publish your own book – €79" : "Julkaise oma kirja – 79 €",
    description: en
      ? "Publish with ISBN and bookstore distribution. Author copies and delivery are priced separately. Make your own cover and supply a print-ready PDF."
      : "Julkaise oma kirjasi 79 eurolla. ISBN ja kirjakauppajakelu. Tilaa halutessasi 1–10 omaa kirjaa erillisellä painatus- ja toimitushinnalla.",
    canonical: "/julkaise-oma-kirja",
  });
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="container max-w-5xl pt-32 pb-20 space-y-14">
        <section className="rounded-3xl bg-[#171715] text-white p-8 md:p-14 space-y-6">
          <p className="text-orange-400 font-bold uppercase tracking-widest">
            THUNDER KUSTANNUS
          </p>
          <h1 className="thunder-heading text-4xl md:text-6xl">
            {en ? "Your book. Published." : "Oma kirja. Oikeasti julkaistu."}
          </h1>
          <p className="text-xl max-w-2xl">
            {en
              ? "Make your own cover, upload your print-ready manuscript and publish without ordering a large print run."
              : "Tee kansi itse, lähetä painovalmis käsikirjoitus ja julkaise ilman ison painoksen tilaamista."}
          </p>
          <p>
            <strong className="text-5xl text-orange-400">79 €</strong>{" "}
            {en
              ? "one-off publication fee, VAT included"
              : "kertamaksu julkaisusta, sis. alv"}
          </p>
          <p>
            {en
              ? "Author copies, delivery and optional layout are charged separately. You can publish without ordering a personal copy."
              : "Omat kirjat, toimitus ja mahdollinen taittopalvelu veloitetaan erikseen. Voit julkaista myös ilman omaa kirjakappaletta."}
          </p>
          <a
            href="#aloita"
            className="inline-block rounded-xl bg-orange-600 px-7 py-4 font-bold text-white"
          >
            {en ? "Choose your publication" : "Valitse oma julkaisusi"} →
          </a>
        </section>
        <section className="grid md:grid-cols-2 gap-8">
          <div className="rounded-2xl border p-7 space-y-4">
            <h2 className="text-2xl font-bold">
              {en ? "Included in €79" : "Mitä 79 euroon kuuluu?"}
            </h2>
            <ul className="space-y-3 list-disc pl-5">
              {(en
                ? [
                    "ISBN and barcode",
                    "Book metadata submitted to our bookstore distribution",
                    "Free use of the cover designer",
                    "Technical review before production",
                    "Optional ebook conversion: request it when ordering",
                  ]
                : [
                    "ISBN-tunnus ja viivakoodi",
                    "Kirjan tuotetietojen ilmoittaminen kirjakauppajakeluamme varten",
                    "Maksuttoman kansisuunnittelijan käyttö",
                    "Aineiston tekninen tarkistus ennen tuotantoa",
                    "Halutessasi e-kirjan muunnos: merkitse toive tilaukselle",
                  ]
              ).map(t => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <p>
              {en
                ? "You keep your rights. Author royalties are 90% of the calculation base stated in our terms. Stores decide their own selection and retail prices."
                : "Oikeudet pysyvät sinulla. Tekijänpalkkio on 90 % sopimusehtojemme mukaisesta laskentapohjasta. Kirjakaupat päättävät omasta valikoimastaan ja vähittäishinnoistaan."}
            </p>
            <Link href="/sopimusehdot" className="underline">
              {en ? "Read the terms" : "Lue sopimusehdot"}
            </Link>
          </div>
          <div className="rounded-2xl border p-7 space-y-4">
            <h2 className="text-2xl font-bold">
              {en
                ? "You supply the finished content"
                : "Sinulta valmis sisältö"}
            </h2>
            <p>
              {en
                ? "Supply a print-ready interior PDF and create your cover in the designer. Proofreading, editing, personal cover design and marketing are not part of this service."
                : "Toimita painovalmis sisus-PDF ja tee kansi kansisuunnittelijassa. Oikoluku, kustannustoimitus, henkilökohtainen kansisuunnittelu ja markkinointi eivät sisälly palveluun."}
            </p>
            <p>
              {en
                ? "Prefer to send Word? Layout costs €145 including VAT for 125 × 190 mm, 135 × 215 mm and A5. Other formats retain their existing layout price."
                : "Haluatko toimittaa Word-tiedoston? Taitto maksaa 145 € sis. alv ko’oissa 125 × 190 mm, 135 × 215 mm ja A5. Muiden kokojen taittohinnat säilyvät ennallaan."}
            </p>
            <Link
              href="/oppaat/kirjan-taitto-wordissa"
              className="underline text-orange-700"
            >
              {en
                ? "Word layout guide (in Finnish)"
                : "Katso helppo Word-taitto-ohje"}{" "}
              →
            </Link>
          </div>
        </section>
        <section className="space-y-5">
          <h2 className="thunder-heading text-3xl">
            {en
              ? "A personal copy, or a few more?"
              : "Yksi kirja itselle vai muutama lisää?"}
          </h2>
          <p>
            {en
              ? "The prices below apply to an A5 paperback: 100 black-and-white pages, white 80 gsm paper, 300 gsm cover with matt lamination and perfect binding. Prices include 13.5% book VAT. The publication fee is separate."
              : "Alla hinnat A5-kokoiselle pehmeäkantiselle kirjalle: 100 mustavalkoista sivua, valkoinen 80 g:n sisuspaperi, 300 g:n mattalaminoitu kansi ja liimasidonta. Kirjojen hinnat sisältävät 13,5 % alvin. Julkaisumaksu on erillinen."}
          </p>
          <div className="overflow-x-auto rounded-2xl border">
            <table className="w-full text-left">
              <thead className="bg-[#171715] text-white">
                <tr>
                  {(en
                    ? [
                        "Copies",
                        "Approx. per book",
                        "Printing total",
                        "Delivery",
                        "Books + delivery",
                      ]
                    : [
                        "Kpl",
                        "Noin / kirja",
                        "Painatus yhteensä",
                        "Toimitus",
                        "Kirjat + toimitus",
                      ]
                  ).map(t => (
                    <th className="p-4" key={t}>
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {POD_QUANTITIES.map(n => {
                  const p = podPrice(n);
                  return (
                    <tr key={n} className="border-t even:bg-orange-50">
                      <td className="p-4 font-bold">{n}</td>
                      <td className="p-4">{formatMoney(p.unitCents)}</td>
                      <td className="p-4">{formatMoney(p.printCents)}</td>
                      <td className="p-4">{formatMoney(p.deliveryCents)}</td>
                      <td className="p-4 font-bold">
                        {formatMoney(p.totalCents)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-muted-foreground">
            {en
              ? "The order total is charged exactly as shown; per-copy figures are rounded for display. Other formats and page counts need a separate quotation for 1–10 author copies."
              : "Tilauksesta veloitetaan taulukon tarkka kokonaishinta; kappalehinta on pyöristetty näyttöä varten. Muiden kokojen ja sivumäärien 1–10 kappaleen painatuksesta pyydetään erillinen tarjous."}
          </p>
        </section>
        <section
          id="aloita"
          className="rounded-3xl border-2 border-orange-500 p-8 space-y-5 scroll-mt-24"
        >
          <h2 className="thunder-heading text-3xl">
            {en ? "Start your book" : "Aloita oma kirjasi"}
          </h2>
          <label className="block font-bold">
            {en
              ? "Personal copies (A5, 100 pages)"
              : "Omat kirjat (A5, 100 sivua)"}
            <select
              className="block border rounded-lg p-3 mt-3"
              value={copies}
              onChange={e => setCopies(Number(e.target.value))}
            >
              <option value="0">
                {en ? "No personal copies" : "Ei omia kirjoja"}
              </option>
              {POD_QUANTITIES.map(n => (
                <option key={n} value={n}>
                  {n} kpl
                </option>
              ))}
            </select>
          </label>
          <p className="text-2xl font-bold">
            {en
              ? "Publication + selected books + delivery"
              : "Julkaisu + valitut kirjat + toimitus"}
            : {formatMoney(PUBLICATION_SERVICE_CENTS + physical.totalCents)}
          </p>
          <p>
            {en
              ? "Optional layout is added separately. The cover designer shows the full total before payment. We check the files before proceeding with publication or printing."
              : "Mahdollinen taittotyö lisätään erikseen. Kansisuunnittelija näyttää koko hinnan ennen maksua. Tarkistamme aineiston ennen julkaisun tai painatuksen käynnistämistä."}
          </p>
          <Link
            href={studio}
            className="inline-block rounded-xl bg-orange-600 text-white font-bold px-7 py-4"
          >
            {en ? "Design your cover and order" : "Suunnittele kansi ja tilaa"}{" "}
            →
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
