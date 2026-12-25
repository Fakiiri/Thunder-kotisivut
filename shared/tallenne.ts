// Tallennepolku: Meta-mainos -> /tallenne -> /tallenne/katso -> Brevo-sarja.
// Kampanja "2027. Sinun kirjasi vuosi."
// Brevo-lista "THUNDER | Tallenne omakustanne" (#28) = myyntisarja, vain markkinointiluvalla.
// Ympäristömuuttuja TALLENNE_BREVO_LIST voittaa.
export const TALLENNE_DEFAULT_LIST_ID = 28;

// Listaamaton YouTube-video. Tyhjä = video ei vielä ladattu (sivu näyttää odotusviestin).
export const TALLENNE_YOUTUBE_ID = "";
// Väliaikainen oma videotiedosto (client/public/videos). Käytetään, kun YouTube-tunnusta ei ole.
export const TALLENNE_VIDEO_SRC = "/videos/tallenne-omakustanne.mp4";

export const TALLENNE_PATH = "/tallenne";
export const TALLENNE_WATCH_PATH = "/tallenne/katso";
export const TALLENNE_NAME_KEY = "thunder_tallenne_nimi";
export const TALLENNE_EMAIL_KEY = "thunder_tallenne_email";
export const TALLENNE_DURATION_MIN = 38;

// Brevoon tallennettavat käyttäytymistapahtumat (attribuutti TALLENNE_VAIHE etenee vain eteenpäin).
export const TALLENNE_EVENTS = [
  "sivu_avattu",
  "video_aloitettu",
  "katsonut_25",
  "katsonut_50",
  "katsonut_90",
  "paketti",
  "kassa",
  "puhelu",
] as const;

// Videon luvut sekunteina (tarkistettu dian vaihdoista ja litteroinnista 25.12.2026).
export const TALLENNE_CHAPTERS: { t: number; label: string }[] = [
  { t: 6, label: "Mitä saat tästä videosta" },
  { t: 113, label: "Täyskustanne vai omakustanne" },
  { t: 293, label: "Paljonko kirjailijalle jää" },
  { t: 474, label: "Esimerkkejä maailmalta" },
  { t: 734, label: "Suomalaiset omakustannemenestykset" },
  { t: 868, label: "Miten kirjasi syntyy: viisi vaihetta" },
  { t: 1037, label: "Koko, kannet, paperi ja sivumäärä" },
  { t: 1240, label: "Taitto ja kansi" },
  { t: 1331, label: "Kolme julkaisupakettia" },
  { t: 1542, label: "Missä kirjasi myydään" },
  { t: 1595, label: "E-kirja ja äänikirja" },
  { t: 1735, label: "Kirjoja, jotka olemme tehneet" },
  { t: 1928, label: "Kirjailijat kertovat" },
  { t: 2002, label: "Mitä omakustanteesta luullaan" },
  { t: 2039, label: "Valmis kirja ei myy itseään" },
  { t: 2120, label: "Kenelle tämä sopii" },
  { t: 2192, label: "Maksaminen" },
  { t: 2237, label: "Näin tilaat" },
];

export type TallennePackage = {
  id: "digi" | "printti" | "premium";
  name: string;
  price: string;
  lead: string;
  features: string[];
  popular?: boolean;
};

// Sisällöt sivuston hinnat-sivulta (client/src/lib/data.ts ja sales-content.ts, origin/main 25.12.2026).
export const TALLENNE_PACKAGES: TallennePackage[] = [
  {
    id: "digi",
    name: "Digi",
    price: "890 €",
    lead: "E-kirja ja äänikirja suoraan myyntiin",
    features: [
      "Äänikirjatuotanto",
      "E-kirja (EPUB3)",
      "Ammattimainen taitto",
      "Kansisuunnittelu",
      "ISBN-tunnus",
      "Jakelu: Storytel, BookBeat, Nextory, Spotify ja Suomen kirjastot",
      "Myyntiraportit",
    ],
  },
  {
    id: "printti",
    name: "Printti",
    price: "1 690 €",
    lead: "50 painettua kirjaa, e-kirja ja äänikirja",
    popular: true,
    features: [
      "Kaikki Digi-paketin sisältö",
      "50 painettua kirjaa",
      "Jakelu: Suomalainen Kirjakauppa, Adlibris, kirjastot, Storytel, BookBeat, Nextory, Spotify, Amazon, Kobo, Google Play Books",
      "Jakelusopimus kirjakauppoihin",
      "Vuoden varastointi",
    ],
  },
  {
    id: "premium",
    name: "Premium",
    price: "2 990 €",
    lead: "100 painettua kirjaa ja lanseeraus",
    features: [
      "Kaikki Printti-paketin sisältö, yhteensä 100 painettua kirjaa",
      "Jopa 10 markkinointimateriaalia: mainoskuvia, videoita tai somejulkaisuja",
      "Lehdistötiedote ja sen lähetys teokseen sopiville medioille",
      "45 minuutin markkinointisparraus",
      "Kirjan markkinoinnin verkkovalmennus",
      "Prioriteettituki 12 kk",
    ],
  },
];

export const TALLENNE_START_MONTHS = [
  { id: "2027-01", label: "Tammikuu" },
  { id: "2027-02", label: "Helmikuu" },
  { id: "2027-03", label: "Maaliskuu" },
] as const;

// Aloituskuukausi kulkee Stripeen client_reference_id-kenttänä (näkyy maksun tiedoissa Stripessä).
export function checkoutUrl(base: string, packageId: string, month: string): string {
  if (!/^https:\/\/buy\.stripe\.com\//.test(base)) return base;
  const ref = `tallenne_${packageId}_aloitus_${month}`.replace(/[^A-Za-z0-9_-]/g, "");
  const sep = base.includes("?") ? "&" : "?";
  return `${base}${sep}client_reference_id=${ref}`;
}

export function formatChapter(t: number): string {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
