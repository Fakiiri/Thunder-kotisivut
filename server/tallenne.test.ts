import { describe, expect, it, vi } from "vitest";
import {
  laterStage,
  readTallenneList,
  recordTallenneEvent,
  sendTallenneLink,
  stageFor,
  syncTallenneToBrevo,
  tallenneEventSchema,
  tallenneSchema,
} from "./tallenne";
import { checkoutUrl, formatChapter, TALLENNE_CHAPTERS } from "../shared/tallenne";

const ok = { email: "testi@example.com", name: "Testi", consent: true, source: "meta" };
const bodyOf = (fn: ReturnType<typeof vi.fn>, i = 0) =>
  JSON.parse((fn.mock.calls[i] as unknown as [string, RequestInit])[1].body as string);

describe("tallennepolku: tilaus", () => {
  it("accepts a signup with or without marketing consent, but needs a name and an empty honeypot", () => {
    expect(tallenneSchema.safeParse(ok).success).toBe(true);
    expect(tallenneSchema.safeParse({ ...ok, consent: false }).success).toBe(true);
    expect(tallenneSchema.safeParse({ email: ok.email, name: ok.name }).success).toBe(true);
    expect(tallenneSchema.safeParse({ ...ok, name: "" }).success).toBe(false);
    expect(tallenneSchema.safeParse({ ...ok, website: "spam" }).success).toBe(false);
  });

  it("uses list 28 unless the environment says otherwise", () => {
    expect(readTallenneList(undefined)).toBe(28);
    expect(readTallenneList("31")).toBe(31);
    expect(readTallenneList("x")).toBe(28);
  });

  it("puts a consenting contact on the email list", async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 201 }));
    await syncTallenneToBrevo(tallenneSchema.parse(ok), { apiKey: "k", listId: 28 }, fetchImpl as unknown as typeof fetch);
    const body = bodyOf(fetchImpl);
    expect(body.listIds).toEqual([28]);
    expect(body.attributes.MAGNEETTI).toBe("tallenne");
    expect(body.attributes.MAGNEETTI_LAHDE).toBe("meta");
    expect(body.attributes.TALLENNE_VAIHE).toBe("tilattu");
  });

  it("does not put a contact without consent on any list", async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 201 }));
    await syncTallenneToBrevo(tallenneSchema.parse({ ...ok, consent: false }), { apiKey: "k", listId: 28 }, fetchImpl as unknown as typeof fetch);
    const body = bodyOf(fetchImpl);
    expect(body.listIds ?? []).toEqual([]);
    expect(body.attributes.MARKKINOINTILUPA_PVM).toBeUndefined();
  });
});

describe("tallennepolku: käyttäytyminen", () => {
  it("only moves the stage forward", () => {
    expect(stageFor("sivu_avattu")).toBe("avannut");
    expect(stageFor("video_aloitettu")).toBe("aloittanut");
    expect(laterStage("katsonut_50", "katsonut_25")).toBe("katsonut_50");
    expect(laterStage("katsonut_25", "kassa")).toBe("kassa");
    expect(laterStage(undefined, "avannut")).toBe("avannut");
  });

  it("rejects unknown events", () => {
    expect(tallenneEventSchema.safeParse({ email: ok.email, event: "kassa", value: "printti" }).success).toBe(true);
    expect(tallenneEventSchema.safeParse({ email: ok.email, event: "poista" }).success).toBe(false);
  });

  it("never creates a contact from an event", async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 404 }));
    await recordTallenneEvent({ email: ok.email, event: "kassa", value: "printti" }, "k", fetchImpl as unknown as typeof fetch);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("writes stage and package for an existing contact", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ attributes: { TALLENNE_VAIHE: "katsonut_50" } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    await recordTallenneEvent({ email: ok.email, event: "kassa", value: "printti" }, "k", fetchImpl as unknown as typeof fetch);
    expect(bodyOf(fetchImpl, 1).attributes).toEqual({ TALLENNE_VAIHE: "kassa", TALLENNE_PAKETTI: "printti" });
  });
});

describe("tallennepolku: sivun apurit", () => {
  it("marks package and start month on the Stripe link", () => {
    const url = new URL(checkoutUrl("https://buy.stripe.com/abc", "printti", "2027-02"));
    expect(url.searchParams.get("client_reference_id")).toBe("tallenne_printti_aloitus_2027-02");
  });

  it("formats chapter times and keeps them in order", () => {
    expect(formatChapter(56)).toBe("0:56");
    expect(formatChapter(1274)).toBe("21:14");
    const ts = TALLENNE_CHAPTERS.map(c => c.t);
    expect([...ts].sort((a, b) => a - b)).toEqual(ts);
  });
});

describe("sendTallenneLink", () => {
  it("sends template 38 to every subscriber, also without consent", async () => {
    const f = vi.fn(async () => new Response(null, { status: 201 }));
    await sendTallenneLink({ email: "a@b.fi", name: "Aino" }, "k", f as unknown as typeof fetch);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    const body = JSON.parse(String(init.body));
    expect(body.templateId).toBe(38);
    expect(body.to).toEqual([{ email: "a@b.fi", name: "Aino" }]);
  });
  it("throws on Brevo error so the route can log it", async () => {
    const f = vi.fn(async () => new Response(null, { status: 400 }));
    await expect(sendTallenneLink({ email: "a@b.fi", name: "A" }, "k", f as unknown as typeof fetch)).rejects.toThrow();
  });
});
