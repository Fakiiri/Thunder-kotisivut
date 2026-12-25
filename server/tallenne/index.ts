// Tallennepolku: /api/tallenne (esityksen tilaus) ja /api/tallenne/tapahtuma (katselu ja klikkaukset Brevoon).
// Esitys aukeaa kaikille. Myyntisarjan lista (#28) vain, jos markkinointilupa on annettu erikseen.
import { createHash } from "node:crypto";
import express, { type Express, type Request, type Response } from "express";
import { z } from "zod";
import { TALLENNE_DEFAULT_LIST_ID, TALLENNE_EVENTS } from "../../shared/tallenne";

export const tallenneSchema = z.object({
  email: z.string().trim().email().max(200),
  name: z.string().trim().min(1).max(120),
  consent: z.boolean().optional().default(false),
  source: z.string().trim().max(200).optional().default(""),
  website: z.string().max(0).optional(), // honeypot
});
export type TallenneInput = z.infer<typeof tallenneSchema>;

export const tallenneEventSchema = z.object({
  email: z.string().trim().email().max(200),
  event: z.enum(TALLENNE_EVENTS),
  value: z.string().trim().max(40).optional().default(""),
});
export type TallenneEvent = z.infer<typeof tallenneEventSchema>;

export function readTallenneList(raw: string | undefined): number {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : TALLENNE_DEFAULT_LIST_ID;
}

type BrevoConfig = { apiKey: string; listId: number };

export async function syncTallenneToBrevo(
  input: TallenneInput,
  config: BrevoConfig,
  fetchImpl: typeof fetch = fetch,
  today = new Date()
): Promise<void> {
  const post = (attributes: Record<string, string>) =>
    fetchImpl("https://api.brevo.com/v3/contacts", {
      method: "POST",
      headers: { "Content-Type": "application/json", "api-key": config.apiKey },
      body: JSON.stringify({
        email: input.email,
        // Ilman markkinointilupaa yhteystieto tallennetaan, mutta sitä ei lisätä myyntisarjan listalle.
        ...(input.consent ? { listIds: [config.listId] } : {}),
        updateEnabled: true,
        attributes,
      }),
    });
  const base = { FIRSTNAME: input.name };
  let res = await post({
    ...base,
    MAGNEETTI: "tallenne",
    KAISTA: "kaista-1",
    MAGNEETTI_LAHDE: input.source,
    TALLENNE_VAIHE: "tilattu",
    ...(input.consent ? { MARKKINOINTILUPA_PVM: today.toISOString().slice(0, 10) } : {}),
  });
  if (res.status === 400) {
    console.error("[Tallenne] Brevo rejected attributes, retrying with name only");
    res = await post(base);
  }
  if (!res.ok) throw new Error(`Brevo ${res.status}`);
}

// Videolinkki lähtee heti sähköpostiin KAIKILLE tilaajille (myös ilman markkinointilupaa):
// tämä on pyydetyn sisällön toimitus, ei markkinointia. Myyntisarja (lista #28) vain luvalla.
export const TALLENNE_LINK_TEMPLATE_ID = 38;
export async function sendTallenneLink(
  input: Pick<TallenneInput, "email" | "name">,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
  templateId = TALLENNE_LINK_TEMPLATE_ID
): Promise<void> {
  const res = await fetchImpl("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "Content-Type": "application/json", "api-key": apiKey },
    body: JSON.stringify({
      templateId,
      to: [{ email: input.email, name: input.name }],
      params: { FIRSTNAME: input.name },
      tags: ["tallenne-linkki"],
    }),
  });
  if (!res.ok) throw new Error(`Brevo smtp ${res.status}`);
}

// Varareitti: jos Brevo ei vastaa (esim. IP-esto Railwayn IP:n vaihtuessa), tilaus menee
// sivuston Formspree-lomakkeeseen, jotta liidi ei katoa. Video aukeaa joka tapauksessa.
export const TALLENNE_FALLBACK_URL = "https://formspree.io/f/mdayqggn";
export async function sendTallenneFallback(
  input: TallenneInput,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  const res = await fetchImpl(TALLENNE_FALLBACK_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      // Formspreen domainirajaus hyväksyy vain sivuston oman osoitteen.
      Origin: "https://www.thunderkustannus.fi",
      Referer: "https://www.thunderkustannus.fi/tallenne",
    },
    body: JSON.stringify({
      _subject: "Tallenne-tilaus (Brevo ei vastannut)",
      name: input.name,
      email: input.email,
      consent: input.consent ? "kyllä" : "ei",
      source: input.source,
    }),
  });
  if (!res.ok) throw new Error(`Formspree ${res.status}`);
}

// Tilaus ei koskaan kaadu käyttäjälle: Brevo -> linkkiviesti, tai Brevon virheessä Formspree,
// ja jos sekin epäonnistuu, koko tieto lokiin käsin lisättäväksi.
export async function subscribeTallenne(
  input: TallenneInput,
  config: BrevoConfig,
  fetchImpl: typeof fetch = fetch
): Promise<"brevo" | "formspree" | "log"> {
  try {
    await syncTallenneToBrevo(input, config, fetchImpl);
  } catch (error) {
    console.error("[Tallenne] Brevo sync failed, using Formspree", error instanceof Error ? error.message : "");
    try {
      await sendTallenneFallback(input, fetchImpl);
      return "formspree";
    } catch (fallbackError) {
      console.error(
        "[Tallenne] Formspree fallback failed, signup lost unless added by hand:",
        fallbackError instanceof Error ? fallbackError.message : "",
        JSON.stringify({ name: input.name, email: input.email, consent: input.consent, source: input.source })
      );
      return "log";
    }
  }
  // Linkin lähetys ei saa estää videon avautumista: virhe vain lokiin.
  await sendTallenneLink(input, config.apiKey, fetchImpl).catch(error =>
    console.error("[Tallenne] link email failed", error instanceof Error ? error.message : "")
  );
  return "brevo";
}

// Käyttäytymisen tallennus: vaihe etenee vain eteenpäin (tilattu -> avannut -> aloittanut -> 25 -> 50 -> 90 -> paketti -> kassa).
const STAGE_ORDER = ["tilattu", "avannut", "aloittanut", "katsonut_25", "katsonut_50", "katsonut_90", "paketti", "kassa", "puhelu"];
export function stageFor(event: TallenneEvent["event"]): string {
  return event === "sivu_avattu" ? "avannut" : event === "video_aloitettu" ? "aloittanut" : event;
}
export function laterStage(current: string | undefined, next: string): string {
  const a = STAGE_ORDER.indexOf(current || "");
  const b = STAGE_ORDER.indexOf(next);
  return b > a ? next : current || next;
}

export async function recordTallenneEvent(
  input: TallenneEvent,
  apiKey: string,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  const url = `https://api.brevo.com/v3/contacts/${encodeURIComponent(input.email)}`;
  const headers = { "Content-Type": "application/json", "api-key": apiKey };
  const current = await fetchImpl(url, { headers });
  if (current.status === 404) return; // ei tilaajaa: ei luoda uutta yhteystietoa tapahtumasta
  if (!current.ok) throw new Error(`Brevo ${current.status}`);
  const contact = (await current.json()) as { attributes?: Record<string, unknown> };
  const stage = laterStage(String(contact.attributes?.TALLENNE_VAIHE || ""), stageFor(input.event));
  const attributes: Record<string, string> = { TALLENNE_VAIHE: stage };
  if (input.event === "paketti" || input.event === "kassa") attributes.TALLENNE_PAKETTI = input.value;
  const res = await fetchImpl(url, { method: "PUT", headers, body: JSON.stringify({ attributes }) });
  if (!res.ok && res.status !== 204) throw new Error(`Brevo ${res.status}`);
}

function guard(env: NodeJS.ProcessEnv, limit: number) {
  const hits = new Map<string, { count: number; until: number }>();
  return (req: Request, res: Response): boolean => {
    const origin = req.get("origin");
    const allowed = ["https://www.thunderkustannus.fi", "https://thunderkustannus.fi"];
    const devOrigin =
      env.NODE_ENV !== "production" && origin && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);
    if (!origin || (!allowed.includes(origin) && !devOrigin)) {
      res.sendStatus(403);
      return false;
    }
    const remote = env.RAILWAY_ENVIRONMENT_ID
      ? req.get("x-forwarded-for")?.split(",").at(-1)?.trim()
      : undefined;
    const key = createHash("sha256").update(remote || req.socket.remoteAddress || "unknown").digest("hex");
    const now = Date.now();
    hits.forEach((v, k) => v.until < now && hits.delete(k));
    const hit = hits.get(key) || { count: 0, until: now + 3600000 };
    hit.count++;
    hits.set(key, hit);
    if (hit.count > limit) {
      res.status(429).json({ error: "Liian monta yritystä. Kokeile myöhemmin." });
      return false;
    }
    res.set("Cache-Control", "no-store");
    return true;
  };
}

export function registerTallenneRoutes(app: Express, env = process.env) {
  const signupGuard = guard(env, 10);
  const eventGuard = guard(env, 120);

  app.post("/api/tallenne", express.json({ limit: "4kb" }), async (req, res) => {
    if (!signupGuard(req, res)) return;
    const parsed = tallenneSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Tarkista etunimi ja sähköposti." });
      return;
    }
    if (!env.BREVO_API_KEY) {
      res.status(503).json({ error: "Esitys avautuu pian. Kokeile hetken päästä uudelleen." });
      return;
    }
    await subscribeTallenne(parsed.data, {
      apiKey: env.BREVO_API_KEY,
      listId: readTallenneList(env.TALLENNE_BREVO_LIST),
    });
    res.sendStatus(204); // video aukeaa aina
  });

  app.post("/api/tallenne/tapahtuma", express.json({ limit: "2kb" }), async (req, res) => {
    if (!eventGuard(req, res)) return;
    const parsed = tallenneEventSchema.safeParse(req.body);
    if (!parsed.success || !env.BREVO_API_KEY) {
      res.sendStatus(204); // seuranta ei saa koskaan rikkoa sivua
      return;
    }
    try {
      await recordTallenneEvent(parsed.data, env.BREVO_API_KEY);
    } catch (error) {
      console.error("[Tallenne] event failed", error instanceof Error ? error.message : "");
    }
    res.sendStatus(204);
  });
}
