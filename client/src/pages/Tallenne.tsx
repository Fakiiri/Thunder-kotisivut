// Tallennepolku "2027. Sinun kirjasi vuosi.": /tallenne (esityksen tilaus) ja /tallenne/katso (video + tilaus).
// noindex, ei päänavigaatiota. Mobiili ensin.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowRight, Calendar, CheckCircle2, ChevronDown, FileText, Loader2, Phone, Play, Quote } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import Footer from "@/components/Footer";
import { analyticsAllowed } from "@/lib/purchase-analytics";
import { magnetSource } from "@/lib/magnet-source";
import { paymentLinkFor } from "@/lib/payments";
import {
  TALLENNE_CHAPTERS,
  TALLENNE_EMAIL_KEY,
  TALLENNE_NAME_KEY,
  TALLENNE_PACKAGES,
  TALLENNE_PATH,
  TALLENNE_START_MONTHS,
  TALLENNE_WATCH_PATH,
  TALLENNE_YOUTUBE_ID,
  TALLENNE_VIDEO_SRC,
  checkoutUrl,
  formatChapter,
} from "../../../shared/tallenne";

const TALLENNE_OG_IMAGE = "https://www.thunderkustannus.fi/images/tallenne-kansi.jpg";

type Fbq = (...a: unknown[]) => void;
const fbq = (...a: unknown[]) => (window as Window & { fbq?: Fbq }).fbq?.(...a);
const track = (event: string, params: Record<string, unknown> = {}) => {
  if (!analyticsAllowed(window.localStorage)) return;
  window.gtag?.("event", event, params);
};
const readSession = (key: string) => {
  try {
    return window.sessionStorage.getItem(key) || "";
  } catch {
    return "";
  }
};
// Käyttäytyminen Brevoon (vain esityksen tilanneille; sähköposti on tallessa tällä välilehdellä).
const brevoEvent = (event: string, value = "") => {
  const email = readSession(TALLENNE_EMAIL_KEY);
  if (!email) return;
  const body = JSON.stringify({ email, event, value });
  if (navigator.sendBeacon) {
    navigator.sendBeacon("/api/tallenne/tapahtuma", new Blob([body], { type: "application/json" }));
  } else {
    fetch("/api/tallenne/tapahtuma", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => undefined);
  }
};

const input =
  "w-full px-4 py-3.5 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-orange-400 text-base";

const QUESTIONS = [
  "Mitä oman kirjan julkaiseminen oikeasti maksaa",
  "Miten käsikirjoituksesta tehdään ammattimainen kirja",
  "Miten kirjasi päätyy kirjakauppoihin, Storyteliin ja Spotifyhin",
  "Paljonko myyntituloista jää sinulle",
  "Miten oikeudet teokseen pysyvät sinulla",
  "Mitä kannattaa tietää ennen julkaisupäätöstä",
];

const FOR_WHOM = [
  "Sinulla on valmis tai lähes valmis käsikirjoitus",
  "Haluat kirjasi julki vuonna 2027 etkä joskus myöhemmin",
  "Haluat päättää itse ja pitää oikeudet",
  "Haluat samalla e-kirjan ja äänikirjan",
];

const BOOKS = [
  { src: "/images/books/Kriminal_Esko.png", alt: "Kriminal Tango, Esko Juntunen" },
  { src: "/images/books/Noita_Sisko.jpg", alt: "Noita hassuttelija, Sisko Vainio" },
  { src: "/images/books/Berattelsen_Tiina.jpg", alt: "Berättelsen, Tiina Piipponen" },
  { src: "/images/books/Onnelliset_Jukka.png", alt: "Onnelliset, Jukka Vornanen" },
  { src: "/images/books/Korsu_Ellimaria.png", alt: "Korsu Pispalassa, Ellimaria Juurinen" },
  { src: "/images/books/Harri_Leading.png", alt: "Leading in the Age of AI, Harri Lauslahti" },
  { src: "/images/books/Katupaimen_Jani.png", alt: "Katupaimen, Jani Liukkonen" },
  { src: "/images/books/Sukellus_Riitta.png", alt: "Sukellus sukuun, Riitta Tengman" },
];

// Santerin hyväksymät palautteet (sales-content.ts, AUTHOR_FEEDBACK).
const FEEDBACK = [
  { who: "Esko, Kriminal Tango", quote: "Kriminal Tango tuli. Näytti hyvältä! Siitä tuli heti 25 kpl tilaus." },
  { who: "Tiina, kirjailija", quote: "Olen saanut kirjani. Painojälki on hieno ja taitto niin ikään." },
  { who: "Jukka, Onnelliset", quote: "Kiitos erinomaisesta työstä. Löysin kirjan eilen myös BookBeatista." },
];

const FAQ = [
  { q: "Kuka omistaa kirjan oikeudet?", a: "Sinä. Oikeudet teokseen pysyvät aina kirjailijalla." },
  { q: "Paljonko saan myydystä kirjasta?", a: "Tilitämme sinulle 90 % siitä nettokorvauksesta, joka kirjastasi tulee Thunderille. Esimerkiksi 15 euron nettokorvauksesta saat 13,50 €. Palkkio maksetaan neljännesvuosittain, ja saat myyntiraportit." },
  { q: "Kauanko julkaisu kestää?", a: "Kun aineisto on valmis, kirja valmistuu noin kahdeksassa viikossa. Painotalon aikataulu ja kiiresesonki voivat vaikuttaa kestoon, ja aikataulu sovitaan kirjakohtaisesti." },
  { q: "Voinko aloittaa myöhemmin?", a: "Voit. Valitse tilatessasi aloituskuukausi: tammi-, helmi- tai maaliskuu." },
  { q: "Mitä paketti ei sisällä?", a: "Laajaa kustannustoimitusta, kuten rakenteen tai sisällön uudelleenkirjoitusta. Jokaisen kirjan tarkistaa ja editoi silti oikea ihminen." },
  { q: "Entä jos kirjani on yli 250 sivua tai siinä on paljon värikuvia?", a: "Pakettihinnat koskevat alle 250-sivuisia kirjoja. Pyydä hinta-arvio, niin saat tarkan hinnan kirjallesi." },
  { q: "Missä muodossa lähetän käsikirjoituksen?", a: "Word-tiedostona (doc tai docx) sähköpostilla. Jos teet taiton itse, lähetä valmis PDF." },
  { q: "Käytättekö tekoälyä äänikirjassa?", a: "Äänikirja tehdään tekoälyavusteisesti, ja ihminen kuuntelee ja korjaa jokaisen kirjan. Lastenkirjoihin ja satuihin saa myös ihmisen lukeman äänikirjan hinta-arviolla." },
];

function Header() {
  return (
    <header className="container py-4 md:py-5 flex items-center justify-between">
      <Link href="/" className="thunder-heading text-lg text-foreground">
        Thunder Kustannus
      </Link>
      <span className="hidden sm:inline text-xs font-semibold uppercase tracking-widest text-orange-500">
        2027. Sinun kirjasi vuosi.
      </span>
    </header>
  );
}

function Feedback({ dark = false }: { dark?: boolean }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {FEEDBACK.map(f => (
        <figure key={f.who} className={`rounded-2xl p-5 border ${dark ? "bg-white/5 border-white/10" : "bg-card border-border"}`}>
          <Quote className="w-5 h-5 thunder-orange mb-2" />
          <blockquote className="text-base leading-relaxed mb-3">{f.quote}</blockquote>
          <figcaption className="text-sm font-semibold text-orange-500">{f.who}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function BookStrip() {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2 snap-x md:grid md:grid-cols-8 md:overflow-visible">
      {BOOKS.map(b => (
        <img key={b.src} src={b.src} alt={b.alt} loading="lazy"
          className="h-40 md:h-auto md:w-full w-auto rounded-md shadow-md object-cover snap-start flex-shrink-0" />
      ))}
    </div>
  );
}

export function TallenneSivu() {
  const [, navigate] = useLocation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useSEO({
    title: "2027. Sinun kirjasi vuosi. Maksuton video oman kirjan julkaisemisesta",
    description:
      "Maksuton video oman kirjan julkaisemisesta: mitä julkaisu maksaa, miten käsikirjoituksesta tulee kirja ja paljonko sinulle jää.",
    canonical: TALLENNE_PATH,
    ogImage: TALLENNE_OG_IMAGE,
    ogImageType: "image/jpeg",
    ogImageWidth: 1280,
    ogImageHeight: 720,
    noIndex: true,
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setError("Kirjoita etunimi ja sähköposti.");
      return;
    }
    setSending(true);
    setError("");
    const source = magnetSource(window.location.search, window.sessionStorage);
    try {
      const res = await fetch("/api/tallenne", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, consent, source, website }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || "Tilaus epäonnistui. Yritä uudelleen.");
      }
      track("tallenne_liidi", { source, markkinointilupa: consent ? "kylla" : "ei" });
      if (analyticsAllowed(window.localStorage)) fbq("track", "Lead", { content_name: "tallenne" });
      try {
        window.sessionStorage.setItem(TALLENNE_NAME_KEY, name.trim().slice(0, 40));
        window.sessionStorage.setItem(TALLENNE_EMAIL_KEY, email.trim().slice(0, 200));
      } catch {
        /* ei sessionStoragea */
      }
      navigate(TALLENNE_WATCH_PATH);
    } catch (err) {
      setSending(false);
      setError(err instanceof Error ? err.message : "Tilaus epäonnistui. Yritä uudelleen.");
    }
  };

  const form = (
    <div id="tilaa" className="bg-[#0c0c0d] text-white p-5 md:p-6 scroll-mt-4">
      <h2 className="text-xl font-bold mb-1">Katso video heti</h2>
      <p className="text-muted-foreground text-sm mb-5">Video aukeaa heti, kun olet täyttänyt lomakkeen. Se on maksuton.</p>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="t-name" className="block text-sm font-medium mb-1.5">Etunimi</label>
          <input id="t-name" autoComplete="given-name" required value={name}
            onChange={e => setName(e.target.value)} className={input} />
        </div>
        <div>
          <label htmlFor="t-email" className="block text-sm font-medium mb-1.5">Sähköposti</label>
          <input id="t-email" type="email" inputMode="email" autoComplete="email" required value={email}
            onChange={e => setEmail(e.target.value)} className={input} />
        </div>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"
          value={website} onChange={e => setWebsite(e.target.value)}
          className="absolute -left-[9999px] h-0 w-0 opacity-0" />
        <label className="flex items-start gap-3 text-sm text-white/80">
          <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}
            className="mt-1 h-4 w-4 accent-orange-500" />
          <span>
            Lähetä minulle videon linkki sähköpostiin ja Santerin viisi viestiä oman kirjan julkaisemisesta.
            Voin perua tilauksen milloin tahansa. <Link href="/tietosuoja" className="underline text-white">Tietosuoja</Link>
          </span>
        </label>
        {error && <p className="text-red-500 text-sm" role="alert">{error}</p>}
        <button type="submit" disabled={sending}
          className="w-full thunder-btn-primary py-4 rounded-lg font-bold text-lg flex items-center justify-center gap-2 disabled:opacity-60">
          {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5" />}
          Katso video nyt
        </button>
        <p className="text-xs text-white/70 text-center"><strong className="text-white">Video aukeaa heti.</strong> Saat linkin myös sähköpostiisi, joten voit katsoa sen myöhemminkin. Maksuton. Kuulet tärkeimmät asiat nopeasti ja tiiviisti.</p>
      </form>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <section className="bg-[#0c0c0d] text-white pb-7">
        <div className="container max-w-5xl">
          <div className="flex items-center justify-between py-4 mb-5 border-b border-white/10">
            <Link href="/" className="thunder-heading text-base text-white">
              Thunder <span className="thunder-orange">Kustannus</span>
            </Link>
            <span className="text-xs font-semibold text-orange-500">2027. Sinun kirjasi vuosi.</span>
          </div>
          <h1 className="thunder-heading text-[27px] md:text-[44px] leading-[1.12] font-extrabold max-w-3xl">
            Käsikirjoituksesi on valmis. Entä kirjasi?
          </h1>
          <p className="text-base text-white/75 mt-3 mb-5 max-w-2xl">
            Selvitä, mitä oman kirjan julkaiseminen maksaa, miten se käytännössä tapahtuu ja kuinka voit julkaista kirjasi jo tänä keväänä.
          </p>
          <a href="#tilaa" onClick={() => track("tallenne_hero_cta")}
            className="block md:inline-block text-center thunder-btn-primary px-8 py-4 rounded-sm font-bold">
            Katso maksuton video
          </a>
          <div className="flex gap-2.5 overflow-x-auto mt-6 snap-x">
            {BOOKS.map(b => (
              <img key={b.src} src={b.src} alt={b.alt} loading="lazy"
                className="h-[132px] w-auto flex-shrink-0 snap-start shadow-[0_6px_18px_rgba(0,0,0,.5)]" />
            ))}
          </div>
          <p className="text-xs text-white/50 mt-2">Thunderin julkaisemia kirjoja</p>
        </div>
      </section>
      <section className="py-6 bg-secondary/40 border-b border-border">
        <div className="container max-w-5xl"><Feedback /></div>
      </section>
      <section className="py-8">
        <div className="container max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-7 items-start">
          <div>
            <h2 className="thunder-heading text-xl mb-3">Videon jälkeen tiedät</h2>
            <ul className="space-y-2">
              {QUESTIONS.slice(0, 5).map(q => (
                <li key={q} className="flex items-start gap-3"><CheckCircle2 className="w-5 h-5 thunder-orange mt-0.5 flex-shrink-0" /> {q}</li>
              ))}
            </ul>
            <h2 className="thunder-heading text-xl mt-6 mb-2">Santeri Sandberg, Thunder Kustannus</h2>
            <p className="text-foreground/80">Santeri käy jokaisen kirjan läpi kirjailijan kanssa suomeksi. Videolla hän kertoo suoraan myös sen, mitä julkaisu ei tee puolestasi.</p>
          </div>
          <div>{form}</div>
        </div>
      </section>
      <Footer />
    </div>
  );
}

type YTPlayer = { getCurrentTime(): number; getDuration(): number; seekTo(s: number, a: boolean): void; playVideo(): void; destroy(): void };
type YTNamespace = {
  Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayer;
  PlayerState: { PLAYING: number; ENDED: number };
};
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

function loadYouTubeApi(): Promise<YTNamespace> {
  return new Promise(resolve => {
    if (window.YT?.Player) return resolve(window.YT);
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT) resolve(window.YT);
    };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(s);
    }
  });
}

function TallenneVideo({ videoId, playerRef }: { videoId: string; playerRef: React.MutableRefObject<YTPlayer | undefined> }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let timer: number | undefined;
    const sent = new Set<number>();
    let cancelled = false;
    loadYouTubeApi().then(YT => {
      if (cancelled || !host.current) return;
      playerRef.current = new YT.Player(host.current, {
        videoId,
        host: "https://www.youtube-nocookie.com",
        // ?t=sekunnit (sähköpostin linkki tiettyyn lukuun)
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1, start: Math.max(0, Math.floor(Number(new URLSearchParams(window.location.search).get("t")) || 0)) },
        events: {
          onStateChange: (e: { data: number }) => {
            if (e.data === YT.PlayerState.PLAYING && !sent.has(0)) {
              sent.add(0);
              track("tallenne_aloitettu");
              brevoEvent("video_aloitettu");
            }
          },
        },
      });
      timer = window.setInterval(() => {
        const p = playerRef.current;
        const d = p?.getDuration?.() || 0;
        const t = p?.getCurrentTime?.() || 0;
        if (!d) return;
        for (const pct of [25, 50, 75, 90]) {
          if (t / d >= pct / 100 && !sent.has(pct)) {
            sent.add(pct);
            track(`tallenne_katsottu_${pct}`);
            if (pct !== 75) brevoEvent(`katsonut_${pct}`);
            if (pct === 50 && analyticsAllowed(window.localStorage)) fbq("trackCustom", "TallenneKatsottu50");
          }
        }
      }, 5000);
    });
    return () => {
      cancelled = true;
      if (timer) window.clearInterval(timer);
      playerRef.current?.destroy?.();
      playerRef.current = undefined;
    };
  }, [videoId, playerRef]);
  return (
    <div className="relative w-full overflow-hidden rounded-2xl shadow-lg bg-black" style={{ aspectRatio: "16 / 9" }}>
      <div ref={host} className="absolute inset-0 w-full h-full [&>iframe]:w-full [&>iframe]:h-full" />
    </div>
  );
}

// Oma videotiedosto: sama ohjausrajapinta kuin YouTube-soittimella (lukuihin hyppy ja katseluseuranta).
function SelfHostedVideo({ src, playerRef }: { src: string; playerRef: React.MutableRefObject<YTPlayer | undefined> }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const sent = new Set<number>();
    playerRef.current = {
      getCurrentTime: () => v.currentTime,
      getDuration: () => v.duration || 0,
      seekTo: (t: number) => { v.currentTime = t; },
      playVideo: () => { void v.play().catch(() => undefined); },
      destroy: () => v.pause(),
    };
    const start = Math.max(0, Math.floor(Number(new URLSearchParams(window.location.search).get("t")) || 0));
    const onMeta = () => { if (start) v.currentTime = start; };
    const onPlay = () => {
      if (sent.has(0)) return;
      sent.add(0);
      track("tallenne_aloitettu");
      brevoEvent("video_aloitettu");
    };
    const onTime = () => {
      const d = v.duration || 0;
      if (!d) return;
      for (const pct of [25, 50, 75, 90]) {
        if (v.currentTime / d >= pct / 100 && !sent.has(pct)) {
          sent.add(pct);
          track(`tallenne_katsottu_${pct}`);
          if (pct !== 75) brevoEvent(`katsonut_${pct}`);
          if (pct === 50 && analyticsAllowed(window.localStorage)) fbq("trackCustom", "TallenneKatsottu50");
        }
      }
    };
    v.addEventListener("loadedmetadata", onMeta);
    v.addEventListener("play", onPlay);
    v.addEventListener("timeupdate", onTime);
    return () => {
      v.removeEventListener("loadedmetadata", onMeta);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("timeupdate", onTime);
      playerRef.current = undefined;
    };
  }, [src, playerRef]);
  return (
    <div className="relative w-full overflow-hidden rounded-2xl shadow-lg bg-black" style={{ aspectRatio: "16 / 9" }}>
      <video ref={ref} src={src} controls playsInline preload="metadata" poster="/images/tallenne-kansi.jpg" className="absolute inset-0 w-full h-full" />
    </div>
  );
}

const AFTER_ORDER = [
  "Saat tilausvahvistuksen sähköpostiisi.",
  "Santeri ottaa sinuun yhteyttä ja sopii kanssasi aikataulun valitsemasi aloituskuukauden mukaan.",
  "Lähetät käsikirjoituksen Word-tiedostona.",
  "Teemme taiton ja kannen. Hyväksyt ne ennen julkaisua.",
  "Kun aineisto on valmis, kirja valmistuu noin kahdeksassa viikossa.",
];

export function TallenneKatso() {
  const [name, setName] = useState("");
  const [month, setMonth] = useState<string>(TALLENNE_START_MONTHS[0].id);
  const [open, setOpen] = useState<number | null>(null);
  const player = useRef<YTPlayer | undefined>(undefined);
  useSEO({
    title: "Video: 2027. Sinun kirjasi vuosi.",
    description: "Santeri Sandbergin video oman kirjan julkaisemisesta, paketit ja tilaus.",
    canonical: TALLENNE_WATCH_PATH,
    ogImage: TALLENNE_OG_IMAGE,
    ogImageType: "image/jpeg",
    ogImageWidth: 1280,
    ogImageHeight: 720,
    noIndex: true,
  });
  useEffect(() => {
    setName(readSession(TALLENNE_NAME_KEY));
    if (analyticsAllowed(window.localStorage)) fbq("track", "ViewContent", { content_name: "tallenne" });
    brevoEvent("sivu_avattu");
  }, []);

  const seek = (t: number) => {
    track("tallenne_luku", { t });
    player.current?.seekTo(t, true);
    player.current?.playVideo();
    document.getElementById("video")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const order = (id: string, price: string) => {
    track("tallenne_tilausklikki", { package: id, aloitus: month });
    brevoEvent("kassa", id);
    if (analyticsAllowed(window.localStorage)) {
      fbq("track", "InitiateCheckout", { content_name: id, value: Number(price.replace(/[^0-9]/g, "")), currency: "EUR" });
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-20 md:pb-0">
      <Header />
      <section className="pb-10 pt-1 md:pt-6">
        <div className="container max-w-5xl">
          <h1 id="video" className="thunder-heading text-2xl md:text-4xl mb-4 leading-tight scroll-mt-4">
            {name ? `${name}, tässä on video` : "Tässä on video"}
          </h1>
          {TALLENNE_YOUTUBE_ID ? (
            <TallenneVideo videoId={TALLENNE_YOUTUBE_ID} playerRef={player} />
          ) : (
            <SelfHostedVideo src={TALLENNE_VIDEO_SRC} playerRef={player} />
          )}
          <p className="text-sm text-muted-foreground mt-3">
            Linkki tähän videoon on myös sähköpostissasi. Voit tilata missä vaiheessa tahansa:{" "}
            <a href="#paketit" className="underline font-semibold text-foreground">katso paketit</a>.
          </p>

          <details className="mt-5 rounded-2xl border border-border bg-card">
            <summary className="p-4 cursor-pointer font-semibold flex items-center justify-between list-none">
              Videon sisältö ja aikaleimat <ChevronDown className="w-4 h-4" />
            </summary>
            <ol className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
              {TALLENNE_CHAPTERS.map(c => (
                <li key={c.t}>
                  <button type="button" onClick={() => seek(c.t)} className="text-left w-full py-1.5 hover:text-orange-500">
                    <span className="font-mono text-sm text-orange-500 mr-2">{formatChapter(c.t)}</span>
                    {c.label}
                  </button>
                </li>
              ))}
            </ol>
          </details>
        </div>
      </section>

      <section id="paketit" className="py-10 bg-secondary/40 scroll-mt-2">
        <div className="container max-w-5xl">
          <h2 className="thunder-heading text-2xl md:text-3xl mb-2">Valitse paketti</h2>
          <p className="text-foreground/80 mb-5">Hinnat sisältävät arvonlisäveron. Pakettihinnat koskevat alle 250-sivuisia kirjoja.</p>

          <fieldset className="mb-6">
            <legend className="font-semibold mb-2 flex items-center gap-2"><Calendar className="w-4 h-4 thunder-orange" /> Milloin aloitetaan?</legend>
            <div className="flex flex-wrap gap-2">
              {TALLENNE_START_MONTHS.map(m => (
                <button key={m.id} type="button" onClick={() => setMonth(m.id)} aria-pressed={month === m.id}
                  className={`px-4 py-2.5 rounded-lg border font-semibold ${month === m.id ? "bg-orange-500 text-white border-orange-500" : "bg-card border-border"}`}>
                  {m.label} 2027
                </button>
              ))}
            </div>
            <p className="text-sm text-muted-foreground mt-2">Aloituskuukausi tallentuu tilaukseesi, ja Santeri vahvistaa sen kanssasi tilauksen jälkeen.</p>
          </fieldset>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {TALLENNE_PACKAGES.map(p => {
              const base = paymentLinkFor(p.id);
              const href = base ? checkoutUrl(base, p.id, month) : "/hinnat";
              return (
                <div key={p.id} className={`relative rounded-2xl p-6 border bg-card flex flex-col ${p.popular ? "border-orange-500 shadow-lg" : "border-border"}`}>
                  {p.popular && (
                    <span className="absolute -top-3 left-6 bg-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full">Suosituin</span>
                  )}
                  <h3 className="text-xl font-bold">{p.name}</h3>
                  <p className="text-3xl font-extrabold my-1">{p.price}</p>
                  <p className="text-sm text-muted-foreground mb-4">{p.lead}</p>
                  <ul className="space-y-2 mb-6 text-sm flex-1">
                    {p.features.map(f => (
                      <li key={f} className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 thunder-orange mt-0.5 flex-shrink-0" />{f}</li>
                    ))}
                  </ul>
                  <a href={href} onClick={() => order(p.id, p.price)}
                    className="thunder-btn-primary py-3.5 px-4 rounded-lg font-bold text-center flex items-center justify-center gap-2">
                    Tilaa {p.name} <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              );
            })}
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-border bg-card p-5">
              <h3 className="font-bold mb-2">Maksutavat</h3>
              <ul className="text-sm space-y-1.5 text-foreground/80">
                <li>Maksa kerralla kortilla tai MobilePaylla.</li>
                <li>1–3 erää suoraan meille: pyydä erälasku osoitteesta <a href="mailto:info@thunderkustannus.fi" className="underline">info@thunderkustannus.fi</a>. Kirjat toimitetaan, kun viimeinen erä on maksettu.</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5">
              <h3 className="font-bold mb-2">Etkö ole vielä varma?</h3>
              <div className="flex flex-col sm:flex-row gap-2">
                <Link href="/tarjouspyynto" onClick={() => track("tallenne_arvio_klikki")}
                  className="inline-flex items-center justify-center gap-2 border border-border px-4 py-3 rounded-lg font-semibold">
                  <FileText className="w-4 h-4" /> Pyydä hinta-arvio
                </Link>
                <a href="/varaa-puhelu" onClick={() => { track("tallenne_puhelu_klikki"); brevoEvent("puhelu"); }}
                  className="inline-flex items-center justify-center gap-2 border border-border px-4 py-3 rounded-lg font-semibold">
                  <Phone className="w-4 h-4" /> Varaa puhelu Santerin kanssa
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-10">
        <div className="container max-w-5xl">
          <h2 className="thunder-heading text-2xl md:text-3xl mb-5">Mitä tilauksen jälkeen tapahtuu</h2>
          <ol className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {AFTER_ORDER.map((s, i) => (
              <li key={s} className="rounded-2xl border border-border bg-card p-4">
                <span className="w-8 h-8 rounded-full bg-orange-500 text-white font-bold flex items-center justify-center mb-2">{i + 1}</span>
                <p className="text-sm">{s}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-10 bg-secondary/40">
        <div className="container max-w-5xl">
          <h2 className="thunder-heading text-2xl md:text-3xl mb-5">Kirjailijat kertovat</h2>
          <Feedback />
          <div className="mt-6"><BookStrip /></div>
        </div>
      </section>

      <section className="py-10">
        <div className="container max-w-3xl">
          <h2 className="thunder-heading text-2xl md:text-3xl mb-5">Usein kysyttyä</h2>
          <div className="divide-y divide-border border-y border-border">
            {FAQ.map((f, i) => (
              <div key={f.q}>
                <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}
                  className="w-full text-left py-4 font-semibold flex items-center justify-between gap-4">
                  {f.q} <ChevronDown className={`w-4 h-4 flex-shrink-0 transition-transform ${open === i ? "rotate-180" : ""}`} />
                </button>
                {open === i && <p className="pb-4 text-foreground/80 leading-relaxed">{f.a}</p>}
              </div>
            ))}
          </div>
          <p className="text-sm text-muted-foreground mt-6">
            Kysyttävää? Vastaa saamaasi sähköpostiin tai kirjoita <a href="mailto:info@thunderkustannus.fi" className="underline">info@thunderkustannus.fi</a>. Meillä vastaa aina oikea ihminen.
          </p>
        </div>
      </section>

      <a href="#paketit" onClick={() => track("tallenne_mobiilipalkki")}
        className="md:hidden fixed bottom-0 inset-x-0 z-40 thunder-btn-primary py-4 text-center font-bold shadow-[0_-4px_16px_rgba(0,0,0,0.15)]">
        Valitse paketti ja aloituskuukausi
      </a>
      <Footer />
    </div>
  );
}
