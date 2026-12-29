import { useRef, useState, useEffect } from "react";
import { Upload } from "lucide-react";
import {
  inspectManuscript,
  orderCustomerSchema,
  type OrderCustomer,
} from "@shared/manuscript";
import {
  formatMoney,
  normalizeProduction,
  printQuote,
  type Production,
} from "@shared/print-production";
import {
  MANUAL_REVIEW_NOTICE,
  PAGE_PRICE_NOTICE,
  PDF_PRICE_NOTICE,
} from "@shared/page-settlement";
import type { CoverProject } from "@/lib/cover/model";
import { readPdfPages, type PdfPageInfo } from "@/lib/cover/inspect-pdf";
import { customerErrors, orderIssues } from "@/lib/cover/order-guidance";

const productionKey = (p: Production) =>
  JSON.stringify([p.format, p.paper, p.pages, p.interior]);
export default function DirectCoverOrder({
  project,
  onProduction,
  onPdfLock,
  onEditCover,
  enabled = false,
}: {
  project: CoverProject;
  onProduction: (p: Production) => void;
  onPdfLock: (pages: number | null) => void;
  onEditCover?: () => void;
  enabled?: boolean;
}) {
  const p = project.production,
    quote = printQuote(p)!;
  const latestProduction = useRef(p);
  latestProduction.current = p;
  const [customer, setCustomer] = useState<OrderCustomer>({
    name: "",
    email: "",
    phone: "",
    address: "",
    postal: "",
    city: "",
  });
  const [file, setFile] = useState<File | null>(null),
    [kind, setKind] = useState<"pdf" | "docx" | null>(null);
  const [pdf, setPdf] = useState<PdfPageInfo | null>(null),
    [verifiedKey, setVerifiedKey] = useState("");
  const [busy, setBusy] = useState(false),
    [checking, setChecking] = useState(false),
    [error, setError] = useState("");
  const [accepted, setAccepted] = useState(false),
    [website, setWebsite] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [fileError, setFileError] = useState("");
  const [touched, setTouched] = useState<
    Partial<Record<keyof OrderCustomer, boolean>>
  >({});
  const summary = useRef<HTMLDivElement>(null);
  const orderError = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (error) {
      orderError.current?.focus();
      orderError.current?.scrollIntoView({
        block: "center",
        behavior: "smooth",
      });
    }
  }, [error]);
  useEffect(() => {
    setAccepted(false);
  }, [p.publication]);
  const input = useRef<HTMLInputElement>(null),
    attempt = useRef({ signature: "", id: "" }),
    working = useRef(false);
  const selectVersion = useRef(0);
  const validFile =
    !!file &&
    (kind === "docx"
      ? p.interior === "layout"
      : verifiedKey === productionKey(p));
  const fields = customerErrors(customer);
  const issues = orderIssues({
    customer,
    fileReady: validFile,
    checking,
    hasFile: !!file,
    accepted,
    title: project.title,
    author: project.author,
  });
  function goTo(id: string) {
    if (id === "kannen-muokkaus") onEditCover?.();
    requestAnimationFrame(() => {
      const target = document.getElementById(id);
      target?.scrollIntoView({ block: "center", behavior: "smooth" });
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLButtonElement
      )
        target.focus({ preventScroll: true });
    });
  }
  async function choose(next?: File) {
    const version = ++selectVersion.current;
    setFile(null);
    setPdf(null);
    setKind(null);
    setVerifiedKey("");
    setError("");
    setFileError("");
    setAccepted(false);
    onPdfLock(null);
    if (!next) return;
    setChecking(true);
    try {
      const type = await inspectManuscript(next);
      const info = type === "pdf" ? await readPdfPages(next, p) : null;
      if (version !== selectVersion.current) return;
      if (
        p.format !== latestProduction.current.format ||
        p.paper !== latestProduction.current.paper
      )
        throw Error(
          "Kirjan koko tai paperi muuttui tarkistuksen aikana. Valitse tiedosto uudelleen."
        );
      const production = normalizeProduction(
        latestProduction.current,
        info
          ? { pages: info.billedPages, interior: "ready" }
          : { interior: "layout" }
      );
      if (
        latestProduction.current.publication &&
        latestProduction.current.ownCopies &&
        !production.ownCopies
      )
        throw Error(
          "Tämän PDF:n sivumäärälle ei ole vielä vahvistettua 1–10 kirjan hintaa. Valitse julkaisu ilman omia kirjoja tai pyydä erillinen painatustarjous."
        );
      setFile(next);
      setKind(type);
      setPdf(info);
      setVerifiedKey(productionKey(production));
      onProduction(production);
      onPdfLock(info?.billedPages ?? null);
    } catch (e) {
      if (version === selectVersion.current)
        setFileError(
          e instanceof Error ? e.message : "Tiedostoa ei voitu lukea."
        );
    } finally {
      if (version === selectVersion.current) setChecking(false);
      if (input.current) input.current.value = "";
    }
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (working.current) return;
    setError("");
    setSubmitted(true);
    if (issues.length) {
      requestAnimationFrame(() => {
        summary.current?.focus();
        summary.current?.scrollIntoView({
          block: "center",
          behavior: "smooth",
        });
      });
      return;
    }
    if (!enabled) {
      setError(
        "Tämä on paikallinen esikatselu. Aineistoa ei lähetetä eikä maksua avata."
      );
      return;
    }
    if (checking) {
      setError("Odota tiedoston sivutarkistuksen valmistumista.");
      input.current?.focus();
      return;
    }
    if (!validFile) {
      setError(
        file
          ? "Kirjan tiedot ovat muuttuneet. Valitse käsikirjoitus uudelleen, jotta mitat ja hinta voidaan tarkistaa."
          : "Liitä PDF- tai Word-käsikirjoitus."
      );
      input.current?.focus();
      return;
    }
    const result = orderCustomerSchema.safeParse(customer);
    if (!result.success) {
      setError("Tarkista yhteys- ja toimitustiedot.");
      return;
    }
    if (!accepted) {
      setError("Hyväksy aineiston käsittely ja tiedostomuodon hintaehto.");
      return;
    }
    working.current = true;
    setBusy(true);
    try {
      const bytes = new Uint8Array(await file!.arrayBuffer());
      let binary = "";
      for (let i = 0; i < bytes.length; i += 8192)
        binary += String.fromCharCode(
          ...Array.from(bytes.subarray(i, i + 8192))
        );
      const checksum = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))
      )
        .map(n => n.toString(16).padStart(2, "0"))
        .join("");
      const signature = JSON.stringify({
        project,
        customer: result.data,
        checksum,
        filename: file!.name,
      });
      if (attempt.current.signature !== signature)
        attempt.current = { signature, id: crypto.randomUUID() };
      const response = await fetch("/api/cover/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project,
          website,
          priceTermsAccepted: true,
          submission: {
            requestId: attempt.current.id,
            revision: 1,
            customer: result.data,
            filename: file!.name,
            manuscript: btoa(binary),
            confirmedPages: kind === "pdf",
            permission: true,
          },
        }),
      });
      const receipt = await response.json().catch(() => null);
      if (!response.ok)
        throw Error(
          receipt?.error || "Tilauksen valmistelu epäonnistui. Yritä uudelleen."
        );
      if (receipt.url) {
        const url = new URL(receipt.url);
        if (
          url.protocol !== "https:" ||
          url.hostname !== "checkout.stripe.com" ||
          url.username ||
          url.password
        )
          throw Error("Maksuosoitetta ei voitu tarkistaa.");
        window.location.assign(url.href);
      } else window.location.assign("/kansi-maksu/" + receipt.id);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Maksua ei voitu avata. Yritä samalla lomakkeella uudelleen."
      );
    } finally {
      working.current = false;
      setBusy(false);
    }
  }
  return (
    <section
      id="kannen-tilaus"
      className="cover-order"
      aria-labelledby="direct-order-title"
    >
      <div>
        <p className="cover-panel-kicker">3. KÄSIKIRJOITUS JA TILAUS</p>
        <h2 id="direct-order-title">Oma kirjasi painoon.</h2>
        <p>
          Liitä käsikirjoitus, täytä toimitustiedot ja jatka maksamaan. Kansi
          tallentuu tilaukseen automaattisesti.
        </p>
        <p className="cover-required-help">
          Täytä kaikki pakolliset kohdat ennen maksamista. Pakolliset kohdat on
          merkitty tähdellä (*). Puhelin ja kannen lisätekstit ovat
          vapaaehtoisia.
        </p>
      </div>
      <div className="cover-order-grid">
        <form onSubmit={submit} className="manus-no-record" noValidate>
          <div className="cover-order-steps" aria-label="Tilauksen vaiheet">
            <strong>Ennen maksamista</strong>
            <ol>
              <li>
                <a href="#cover-production-title">
                  1. Tarkista kirjan koko, paperi, sivumäärä ja tilausmäärä
                </a>
              </li>
              <li>
                <button
                  type="button"
                  className="cover-text-link"
                  onClick={() => goTo("kannen-muokkaus")}
                >
                  2. Tarkista kannen tekstit ja kuva
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="cover-text-link"
                  onClick={() => goTo("tilaus-kasikirjoitus")}
                >
                  3. Liitä kirjan sisäsivut *{" "}
                  {validFile
                    ? "— liitetty"
                    : "— tiedosto puuttuu tai odottaa tarkistusta"}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="cover-text-link"
                  onClick={() => goTo("tilaus-name")}
                >
                  4. Täytä yhteys- ja toimitustiedot *{" "}
                  {Object.keys(fields).length
                    ? "— tarkista tiedot"
                    : "— täytetty"}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="cover-text-link"
                  onClick={() => goTo("tilaus-hyvaksynta")}
                >
                  5. Hyväksy tilauksen ehdot *{" "}
                  {accepted ? "— hyväksytty" : "— hyväksyntä puuttuu"}
                </button>
              </li>
            </ol>
          </div>
          {submitted && issues.length > 0 && (
            <div
              ref={summary}
              tabIndex={-1}
              role="alert"
              className="cover-order-error cover-order-missing"
            >
              <strong>Täydennä nämä kohdat ennen maksamista:</strong>
              <ul>
                {issues.map(issue => (
                  <li key={issue.id}>
                    <button
                      type="button"
                      className="cover-text-link"
                      onClick={() => goTo(issue.id)}
                    >
                      {issue.message}
                    </button>
                  </li>
                ))}
              </ul>
              <p>Tietoja ei ole lähetetty eikä maksua avattu.</p>
            </div>
          )}
          {error && (
            <div
              ref={orderError}
              tabIndex={-1}
              role="alert"
              className="cover-order-error"
            >
              <p>{error}</p>
              {error.startsWith("Kannen") && (
                <button
                  type="button"
                  className="cover-text-link"
                  onClick={() => goTo("kannen-muokkaus")}
                >
                  Siirry korjaamaan kantta →
                </button>
              )}
            </div>
          )}
          {p.publication && (
            <p>
              Tilaat julkaisupalvelun 79 eurolla. Omat kappaleet, toimitus ja
              mahdollinen sisäsivujen taitto on eritelty yhteenvedossa. Hyväksyt
              julkaisun ja jakelun toimitusehtojemme mukaisesti. Hinta ei
              sisällä oikolukua, kustannustoimitusta tai henkilökohtaista
              kansisuunnittelua.
            </p>
          )}
          <fieldset disabled={busy} className="cover-order-fields">
            <div
              className={`cover-order-file${fileError || (submitted && !validFile) ? " has-error" : ""}`}
            >
              <h3>Liitä kirjan sisäsivut *</h3>
              <p>
                Valitse käsikirjoitus omalta laitteeltasi. Pelkkä kansi ei riitä
                tilaukseen.
              </p>
              <button
                id="tilaus-kasikirjoitus"
                type="button"
                className="cover-primary"
                onClick={() => input.current?.click()}
                aria-describedby="tilaus-tiedosto-ohje tilaus-tiedosto-tila"
                aria-invalid={!!fileError || (submitted && !validFile)}
              >
                <Upload size={19} aria-hidden="true" />
                {file
                  ? "Vaihda PDF- tai Word-tiedosto"
                  : "Valitse PDF- tai Word-tiedosto"}
              </button>
              <input
                ref={input}
                type="file"
                accept=".pdf,.docx"
                aria-label="Kirjan sisäsivut, PDF tai Word, pakollinen"
                hidden
                style={{ display: "none" }}
                onChange={e => void choose(e.target.files?.[0])}
              />
              <small id="tilaus-tiedosto-ohje">
                Yksi tiedosto, enintään 8 Mt. PDF:n sivut lasketaan
                automaattisesti. Word-aineistoon lisätään sisäsivujen taitto{" "}
                {formatMoney(
                  printQuote({ ...p, interior: "layout" })!.layoutCents
                )}{" "}
                (sis. alv).
              </small>
              <p
                id="tilaus-tiedosto-tila"
                className={
                  fileError || (submitted && !validFile)
                    ? "cover-field-error"
                    : "cover-file-status"
                }
                aria-live="polite"
              >
                {fileError ||
                  (checking
                    ? "Tiedostoa tarkistetaan…"
                    : validFile
                      ? `Liitetty: ${file!.name}`
                      : file
                        ? "Tiedot muuttuivat. Liitä tiedosto uudelleen."
                        : "Käsikirjoitusta ei ole vielä liitetty. Valitse tiedosto yllä olevasta painikkeesta.")}
              </p>
            </div>
            <p className="text-sm">
              <a
                href="/oppaat/kirjan-taitto-wordissa"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                Ohje: tee kirjan sisäsivujen taitto Wordissa
              </a>
            </p>
            {checking && (
              <p role="status">
                Tarkistetaan tiedostoa ja lasketaan PDF:n sivuja…
              </p>
            )}
            {file && (
              <div className="cover-order-note">
                <strong>{file.name}</strong>
                {pdf ? (
                  <p>
                    PDF: {pdf.sourcePages} sivua. Painettava sivumäärä{" "}
                    {pdf.billedPages}, joista {pdf.blankPages} tyhjää
                    loppusivua. Hinta ja kannen selkä lasketaan{" "}
                    {pdf.billedPages} sivulle.
                  </p>
                ) : (
                  <p>
                    Word: sivumäärä on arvio. Taittopalvelu{" "}
                    {formatMoney(quote.layoutCents)} sisältyy alla näkyvään
                    hintaan.
                  </p>
                )}
                <button
                  type="button"
                  className="cover-text-link"
                  onClick={() => void choose()}
                >
                  Poista tiedosto
                </button>
              </div>
            )}
            {file && !validFile && (
              <p role="alert">
                Kirjan mitat tai sivutiedot muuttuivat. Valitse käsikirjoitus
                uudelleen ennen maksamista.
              </p>
            )}
            <div className="cover-order-inputs">
              <h3 className="cover-order-fields-title">
                Yhteys- ja toimitustiedot *
              </h3>
              {(
                [
                  ["name", "Nimi", "text"],
                  ["email", "Sähköpostiosoite", "email"],
                  ["phone", "Puhelin (vapaaehtoinen)", "tel"],
                  ["address", "Katuosoite", "text"],
                  ["postal", "Postinumero", "text"],
                  ["city", "Postitoimipaikka", "text"],
                ] as const
              ).map(([key, label, type]) => (
                <label key={key}>
                  {label}
                  {key !== "phone" && " *"}
                  <input
                    id={`tilaus-${key}`}
                    type={type}
                    name={key}
                    value={customer[key]}
                    required={key !== "phone"}
                    aria-invalid={(submitted || touched[key]) && !!fields[key]}
                    aria-describedby={
                      (submitted || touched[key]) && fields[key]
                        ? `tilaus-${key}-virhe`
                        : undefined
                    }
                    onBlur={() => setTouched(t => ({ ...t, [key]: true }))}
                    maxLength={
                      key === "postal" ? 5 : key === "email" ? 200 : 100
                    }
                    pattern={key === "postal" ? "[0-9]{5}" : undefined}
                    inputMode={key === "postal" ? "numeric" : undefined}
                    autoComplete={
                      {
                        name: "name",
                        email: "email",
                        phone: "tel",
                        address: "street-address",
                        postal: "postal-code",
                        city: "address-level2",
                      }[key]
                    }
                    onChange={e =>
                      setCustomer(c => ({ ...c, [key]: e.target.value }))
                    }
                  />
                  {(submitted || touched[key]) && fields[key] && (
                    <small
                      id={`tilaus-${key}-virhe`}
                      className="cover-field-error"
                    >
                      {fields[key]}
                    </small>
                  )}
                </label>
              ))}
            </div>
            <div
              aria-hidden="true"
              style={{ position: "absolute", left: "-10000px" }}
            >
              <label>
                Verkkosivu
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={e => setWebsite(e.target.value)}
                />
              </label>
            </div>
            <p className="cover-order-note">
              {kind === "pdf"
                ? PDF_PRICE_NOTICE
                : kind === "docx"
                  ? PAGE_PRICE_NOTICE
                  : "Valitse sisus-PDF tai erikseen taitettava Word-tiedosto. Tiedostotyypin hintaehdot näytetään valinnan jälkeen."}
            </p>
            {kind === "pdf" && (
              <p>
                Kansi tarkistetaan ennen maksua. Maksun jälkeen muodostamme
                automaattisesti CMYK-kannen ISBN-viivakoodilla ja 5 mm:n
                leikkuuvaroilla sekä kokoamme kannen, sisuksen ja toimitustiedot
                yhdeksi tuotantopaketiksi. Jätä esikatselussa näkyvä
                viivakoodialue tyhjäksi. Uusi ISBN varataan tälle maksetulle
                tilaukselle. Jos kirjallasi on jo ISBN tai tilaat muuttumatonta
                lisäpainosta,
                <a href="/tarjouspyynto"> pyydä lisäpainostarjous</a>, jotta
                nykyinen tunnus säilyy.
              </p>
            )}
            <p>{MANUAL_REVIEW_NOTICE}</p>
            <label className="cover-order-check">
              <input
                id="tilaus-hyvaksynta"
                type="checkbox"
                required
                aria-invalid={submitted && !accepted}
                aria-describedby={
                  submitted && !accepted ? "tilaus-hyvaksynta-virhe" : undefined
                }
                checked={accepted}
                onChange={e => setAccepted(e.target.checked)}
              />
              <span>
                <strong>Tilauksen hyväksyntä *</strong>
                <br />
                Minulla on oikeus toimittaa aineisto. Hyväksyn yllä näkyvän
                hintaehdon ja tietojeni sekä aineiston toimittamisen Thunder
                Kustannukselle tilauksen toteuttamiseksi. Vastaan toimittamani
                aineiston sisällöstä.
                {kind === "pdf" &&
                  " Olen tarkistanut kannen tekstit, kuvan ja asettelun. Hyväksyn tämän kansiversion, automaattisesti lisättävän ISBN-viivakoodin sekä sisuksen painettavaksi. PDF on valmis painoaineisto; oikoluku ja korjaustaitto eivät sisälly tilaukseen."}
                {kind === "pdf"
                  ? " Vastaan PDF:n taitosta ja hyväksyn ilmoitettujen tyhjien loppusivujen lisäämisen."
                  : kind === "docx"
                    ? " Word-aineistoni taitetaan erikseen, ja hyväksyn yllä olevan sivumääräehdon."
                    : ""}{" "}
                <a href="/tietosuoja" target="_blank" rel="noreferrer">
                  Tietosuoja
                </a>{" "}
                ·{" "}
                <a href="/sopimusehdot" target="_blank" rel="noreferrer">
                  Toimitusehdot
                </a>
              </span>
            </label>
            {submitted && !accepted && (
              <p id="tilaus-hyvaksynta-virhe" className="cover-field-error">
                Hyväksy tilauksen ehdot valintaruudusta ennen maksamista.
              </p>
            )}
            <button
              type="submit"
              className="cover-primary"
              disabled={busy || !enabled}
            >
              {busy
                ? "Tallennetaan aineistoa ja avataan maksua…"
                : "Jatka maksamaan →"}
            </button>
            {!enabled && (
              <p>
                {import.meta.env.DEV
                  ? "Paikallinen esikatselu: oikea maksu ja aineiston lähetys ovat pois päältä."
                  : p.publication
                    ? "Julkaisupalvelun maksaminen ei ole vielä käytössä. Voit suunnitella kannen valmiiksi."
                    : "Tilaaminen ei ole juuri nyt käytössä. Kokeile myöhemmin uudelleen."}
              </p>
            )}
          </fieldset>
          <p className="cover-help">
            Sähköpostia käytetään tilauksen hoitamiseen. Markkinointiviestejä ei
            tilata tällä lomakkeella. Aineisto säilytetään suojatusti 30 päivää
            ja toimitetaan Thunderille sähköpostitse. Maksu ei käynnistä
            painatusta automaattisesti.
          </p>
        </form>
        <aside className="cover-order-total">
          <h3>Kirjapakettisi</h3>
          <p>
            {p.publication
              ? `Julkaisu + ${p.ownCopies || 0} omaa kirjaa`
              : `${p.quantity} pehmeäkantista kirjaa`}{" "}
            · {p.format.replace("x", " × ")} mm · {p.pages} sivua
          </p>
          <dl>
            {p.publication && (
              <div>
                <dt>Julkaisu, ISBN ja jakeluun ilmoittaminen</dt>
                <dd>{formatMoney(quote.publicationCents!)}</dd>
              </div>
            )}
            <div>
              <dt>Omien kirjojen painatus</dt>
              <dd>{formatMoney(quote.printCents)}</dd>
            </div>
            <div>
              <dt>Sisäsivujen taitto</dt>
              <dd>
                {quote.layoutCents
                  ? formatMoney(quote.layoutCents)
                  : "Ei tilattu"}
              </dd>
            </div>
            <div>
              <dt>Kotiintoimitus</dt>
              <dd>{formatMoney(quote.deliveryCents!)}</dd>
            </div>
            <div>
              <dt>Yhteensä, sis. alv</dt>
              <dd>{formatMoney(quote.totalCents!)}</dd>
            </div>
          </dl>
          <p>
            {pdf
              ? "Hinta lukitaan tarkistettuun PDF-aineistoon."
              : "Word-aineiston sivumäärä tarkentuu taitossa."}
          </p>
          <p>
            {p.publication
              ? "Julkaisuun sisältyvät ISBN ja kirjan tuotetietojen ilmoittaminen kirjakauppajakeluamme varten. Kaupat päättävät valikoimastaan. Painatus ja toimitus veloitetaan vain valituilta omilta kappaleilta. Kirjailijan oikeudet säilyvät; tekijänpalkkio on 90 % sopimusehtojen mukaisesta laskentapohjasta."
              : "Voit valita maksutavan maksusivulla. Kirjakauppajakelu ei sisälly painatuspakettiin."}
          </p>
        </aside>
      </div>
    </section>
  );
}
