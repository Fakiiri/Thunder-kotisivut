import {
  FORMATS,
  papersFor,
  pagesFor,
  PRINT_RUN_CHOICES,
  copyQuantitiesFor,
  normalizeProduction,
  coverGeometry,
  printQuote,
  formatMoney,
  formatMm,
  type Production,
} from "@shared/print-production";
export default function CoverProduction({
  production: p,
  onChange,
  disabled = false,
  pdfLockedPages = null,
}: {
  production: Production;
  onChange: (p: Production) => void;
  disabled?: boolean;
  pdfLockedPages?: number | null;
}) {
  const g = coverGeometry(p),
    q = printQuote(p)!;
  const availableCopies = copyQuantitiesFor(p);
  const patch = (v: Partial<Production>) => onChange(normalizeProduction(p, v));
  return (
    <section
      className="cover-production"
      aria-labelledby="cover-production-title"
    >
      <div className="cover-production-heading">
        <div>
          <p className="cover-panel-kicker">1. KIRJAN TIEDOT JA HINTA</p>
          <h2 id="cover-production-title">
            Mitoitus tulee samoista tiedoista kuin painatushinta.
          </h2>
        </div>
        <strong>
          {formatMoney(q.totalCents!)}
          <small>
            {p.publication
              ? "julkaisu, valitut kirjat ja toimitus"
              : "painatus, toimitus"}
            {p.interior === "layout" ? " ja sisäsivujen taitto" : ""}, sis. alv
          </small>
        </strong>
      </div>
      <fieldset disabled={disabled} className="cover-production-inputs">
        <div
          className="cover-service-choices"
          role="radiogroup"
          aria-label="Palvelu"
        >
          {[false, true].map(publication => (
            <label
              key={String(publication)}
              className={!!p.publication === publication ? "is-selected" : ""}
            >
              <input
                type="radio"
                name="cover-service"
                value={publication ? "publication" : "print"}
                checked={!!p.publication === publication}
                onChange={() =>
                  patch({
                    publication,
                    ownCopies: 0,
                    ownCopyRequested: false,
                    ebookRequested: false,
                    quantity: publication ? 1 : 25,
                  })
                }
              />
              <span>
                <strong>
                  {publication
                    ? "Julkaise kirja kirjakauppoihin – 79 €"
                    : "Painata oma kirja"}
                </strong>
                <small>
                  {publication
                    ? "Julkaisu ilman omia kirjoja tai 1–10, 25, 50, 100 tai 200 omaa kirjaa."
                    : "25, 50, 100 tai 200 kirjaa omaan käyttöön, ilman kirjakauppajulkaisua."}
                </small>
              </span>
            </label>
          ))}
        </div>
        <label>
          Kirjan koko
          <select
            aria-label="Kirjan koko"
            value={p.format}
            onChange={e => patch({ format: e.target.value })}
          >
            {FORMATS.map(f => (
              <option key={f} value={f}>
                {f.replace("x", " × ")} mm
                {f === "125x190" ? " — taskukoko" : ""}
              </option>
            ))}
          </select>
        </label>
        <label>
          Sisuspaperi
          <select
            aria-label="Sisuspaperi"
            value={p.paper}
            onChange={e => patch({ paper: e.target.value })}
          >
            {papersFor(p.format, p.pages).map(x => (
              <option key={x} value={x}>
                {x.replace("g Standard", " g/m²")}
              </option>
            ))}
          </select>
        </label>
        <label>
          Sisäsivujen määrä
          <select
            aria-label="Sisäsivujen määrä"
            disabled={pdfLockedPages !== null}
            value={p.pages}
            onChange={e => patch({ pages: Number(e.target.value) })}
          >
            {pagesFor(p.format, p.paper, p.publication).map(x => (
              <option key={x} value={x}>
                {x} sivua{x === 32 ? " (niittisidottu)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label>
          Painosmäärä
          <select
            aria-label="Painosmäärä"
            value={p.publication ? p.ownCopies || 0 : p.quantity}
            onChange={e =>
              patch(
                p.publication
                  ? { ownCopies: Number(e.target.value) }
                  : { quantity: Number(e.target.value) }
              )
            }
          >
            {p.publication && <option value="0">0</option>}
            {(p.publication ? availableCopies : PRINT_RUN_CHOICES).map(x => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </label>
        <label className="cover-interior-choice">
          Sisäsivujen taitto
          <select
            aria-label="Sisäsivujen taitto"
            disabled={pdfLockedPages !== null}
            value={p.interior}
            onChange={e =>
              patch({ interior: e.target.value as Production["interior"] })
            }
          >
            <option value="ready">Minulla on painovalmis sisus-PDF</option>
            <option value="layout">
              Tarvitsen sisäsivujen taiton (+
              {formatMoney(
                printQuote({ ...p, interior: "layout" })!.layoutCents
              )}
              , sis. alv)
            </option>
          </select>
        </label>
        {p.publication && (
          <>
            <p>Valitse 0, jos haluat julkaisun ilman omaa painosta.</p>
            <label>
              <input
                type="checkbox"
                checked={!!p.ebookRequested}
                onChange={e => patch({ ebookRequested: e.target.checked })}
              />{" "}
              Haluan myös e-kirjan muunnoksen. Sovitaan toteutus aineiston
              tarkistuksessa.
            </label>
          </>
        )}
      </fieldset>
      <dl className="cover-dimensions">
        <div>
          <dt>Takakansi</dt>
          <dd>
            {formatMm(g.widthMm)} × {formatMm(g.heightMm)}
          </dd>
        </div>
        <div>
          <dt>Selkä</dt>
          <dd>
            {formatMm(g.spineMm)}
            {p.interior === "layout" ? " (alustava)" : ""}
          </dd>
        </div>
        <div>
          <dt>Etukansi</dt>
          <dd>
            {formatMm(g.widthMm)} × {formatMm(g.heightMm)}
          </dd>
        </div>
        <div>
          <dt>Leikkuuvara</dt>
          <dd>5 mm joka ulkoreunalla</dd>
        </div>
        <div>
          <dt>Kansitiedoston kokonaiskoko</dt>
          <dd>
            {formatMm(g.sheetWidthMm)} × {formatMm(g.sheetHeightMm)}
          </dd>
        </div>
      </dl>
      <p className="cover-production-note">
        {p.interior === "layout"
          ? "Sisäsivujen taitto voi muuttaa sivumäärää, hintaa ja selän leveyttä. Lopullinen kansi vahvistetaan taiton valmistuttua."
          : "PDF:n sivut lasketaan tilausvaiheessa tiedostosta ja täydennetään hinnaston seuraavaan sivumäärään tyhjillä loppusivuilla."}{" "}
        {p.publication
          ? "Julkaisumaksu 79 € sisältää ISBN:n ja tuotetietojen ilmoittamisen jakeluun. Omat kappaleet ja niiden toimitus veloitetaan vain erikseen valittuina. Valittujen kirjojen toimitus "
          : "Tämä hinnasto koskee pehmeäkantisia kirjoja. Kotiintoimitus "}
        {formatMoney(q.deliveryCents!)}
        sisältyy yllä näkyvään kokonaishintaan. Yli 200 kirjan tilauksista pyydä
        tarjous.
      </p>
      <details className="cover-production-note">
        <summary>Tekniset ohjeet ennen painoa</summary>
        <p>
          Mitat ja hinta perustuvat käyttämäämme painatushinnastoon. Paperin,
          sidonnan tai painotalon vaihtuessa selän leveys vahvistetaan
          uudelleen. Kovakantinen kirja tarvitsee oman kansipohjansa.
        </p>
        <p>
          Kannen leikkuuvara on 5 mm. Pidä etu- ja takakannen tekstit vähintään
          5 mm leikkuureunoista ja selästä. Selkätekstiä käytetään vasta
          vähintään 6 mm:n selässä ja sen sivuille jätetään vähintään 1,5 mm
          turvavaraa.
        </p>
        <p>
          Sisus toimitetaan erillisenä PDF:nä, yksittäisinä sivuina
          lukujärjestyksessä, myös tyhjät sivut mukana. Kirjan koko tarkoittaa
          leikattua kokoa (PDF:n TrimBox), ei leikkuuvarat sisältävän arkin
          kokoa. Word-tiedosto on taiton lähtöaineisto, ei painovalmis tiedosto.
        </p>
        <p>
          Tästä ladattava RGB-kansiluonnos tarvitsee vielä tuotantotaiton:
          CMYK-värit, laadukkaat alkuperäiskuvat, terävät tekstit ja painotalon
          aineistotarkistuksen. Näytön värit eivät takaa painoväriä. Kultainen
          väri ei tarkoita kultafoliota.
        </p>
      </details>
      <a href="/tarjouspyynto" className="cover-text-link">
        Tarvitsetko yli 200 kirjaa? Pyydä tarjous →
      </a>
    </section>
  );
}
