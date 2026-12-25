import { ThunderCheckoutClient } from "./checkout";
import { MysqlCoverCheckoutStore } from "./checkout-store";
import { CoverCheckoutService } from "./checkout-service";
import { deliverSubmissionNotice } from "./submission-mail";
import { CoverSubmissions, MysqlSubmissionRepository } from "./submissions";
import type { Express } from "express";
import { processCoverSyncBatch } from "./sync";
import { parseJourneyLists } from "../../shared/cover-journey";
import { CoverVault, VaultCrypto, MysqlVault } from "./vault";
import { registerCoverRoutes, type AccessMail } from "./routes";
import { MysqlIsbnPool } from "./isbn-pool";
import { ProductionPackages } from "./production-service";
import { checkProductionCover } from "./production-package";
export async function configureCover(app: Express) {
  const base = "https://www.thunderkustannus.fi";
  if (process.env.COVER_ENABLED !== "true") {
    registerCoverRoutes(app, { base, vault: null, sendAccess: null });
    return;
  }
  const key = process.env.COVER_VAULT_KEY || "";
  if (!/^[a-f0-9]{64}$/i.test(key) || !process.env.DATABASE_URL) {
    console.error("[Cover] Private storage configuration incomplete");
    registerCoverRoutes(app, { base, vault: null, sendAccess: null });
    return;
  }
  try {
    const repo = new MysqlVault(process.env.DATABASE_URL);
    await repo.init();
    const cleanup = setInterval(() => {
      void repo
        .prune(Date.now())
        .catch(() => console.error("[Cover] Retention cleanup pending"));
    }, 3600000);
    cleanup.unref();
    const vault = new CoverVault(
      repo,
      new VaultCrypto(Buffer.from(key, "hex"))
    );
    if (process.env.COVER_SYNC_ENABLED === "true") {
      if (!process.env.BREVO_API_KEY || !process.env.COVER_BREVO_LISTS)
        throw Error("Cover sync configuration incomplete");
      const lists = parseJourneyLists(
        JSON.parse(process.env.COVER_BREVO_LISTS)
      );
      let syncing = false;
      const syncTimer = setInterval(async () => {
        if (syncing) return;
        syncing = true;
        try {
          await processCoverSyncBatch(vault, repo, {
            apiKey: process.env.BREVO_API_KEY!,
            lists,
          });
        } catch {
          console.error("[Cover] Journey synchronization unavailable");
        } finally {
          syncing = false;
        }
      }, 30000);
      syncTimer.unref();
    }
    const sendAccess =
      process.env.COVER_ACCESS_EMAIL_ENABLED === "true" &&
      process.env.BREVO_API_KEY
        ? async (mail: AccessMail) => {
            const safe = mail.url
              .replace(/&/g, "&amp;")
              .replace(/"/g, "&quot;");
            const response = await fetch(
              "https://api.brevo.com/v3/smtp/email",
              {
                method: "POST",
                signal: AbortSignal.timeout(10000),
                headers: {
                  "api-key": process.env.BREVO_API_KEY!,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  sender: {
                    email: "info@thunderkustannus.fi",
                    name: "Thunder Kustannus",
                  },
                  to: [{ email: mail.email }],
                  subject: "Käyttölinkkisi Thunderin kansisuunnittelijaan",
                  textContent:
                    "Avaa oma kansiprojektisi henkilökohtaisesta käyttölinkistä: " +
                    mail.url +
                    "\n\nLinkki on voimassa 15 minuuttia ja toimii kerran. Jos et pyytänyt linkkiä, voit jättää viestin huomiotta.\n\nThunder Kustannus",
                  htmlContent:
                    '<div style="font:18px Arial;line-height:1.7;color:#253c34;max-width:600px;padding:24px"><h1>Avaa oma kansiprojektisi</h1><p>Vahvista sähköpostiosoitteesi ja jatka kansisuunnitteluun.</p><a style="display:inline-block;padding:16px;background:#c64600;color:#fff;text-decoration:none" href="' +
                    safe +
                    '">Avaa kansisuunnittelija</a><p>Linkki on henkilökohtainen, voimassa 15 minuuttia ja toimii kerran. Jos et pyytänyt sitä, voit jättää viestin huomiotta.</p><p>Thunder Kustannus</p></div>',
                  tags: ["cover-access"],
                  // Verify Brevo link delivery/tracking before enabling access email.
                }),
              }
            );
            if (!response.ok) throw Error("Access delivery unavailable");
          }
        : null;
    const profile = {
      id: process.env.COVER_PRESS_PROFILE || "cmyk-standard",
      icc: process.env.COVER_PRESS_ICC_PATH || "cmyk",
      conversionConfigured: true,
      maxInkPercent: Number(process.env.COVER_PRESS_INK_LIMIT || 400),
      minimumImageDpi: 300,
    };
    const prepress = {
      inspect: async (project: unknown, confirmed: boolean) => {
        const { inspectCover } = await import("./prepress");
        const p = project as { production: { pages: number } };
        return (
          await inspectCover(project, profile, {
            interiorPageCount: confirmed ? p.production.pages : undefined,
          })
        ).report;
      },
      export: async (
        project: unknown,
        options: { confirmed: boolean; fingerprint?: string; proof: boolean }
      ) => {
        const { exportPressCover } = await import("./prepress");
        const p = project as { production: { pages: number } };
        return exportPressCover(project, profile, {
          interiorPageCount: options.confirmed ? p.production.pages : undefined,
          acknowledgedFingerprint: options.fingerprint,
          proof: options.proof,
        });
      },
    };
    // Deliberately off by default: intake is separate from payment and email dispatch.
    let submissions: CoverSubmissions | null = null;
    let checkout: CoverCheckoutService | null = null;
    let publicationEnabled = false;
    let packages: ProductionPackages | null = null;
    if (
      process.env.COVER_SUBMISSIONS_ENABLED === "true" &&
      process.env.BREVO_API_KEY
    ) {
      const intakeRepo = new MysqlSubmissionRepository(
        process.env.DATABASE_URL!
      );
      try {
        await intakeRepo.init();
        await intakeRepo.prune(Date.now());
        const isbnPool = new MysqlIsbnPool(process.env.DATABASE_URL!);
        await isbnPool.init();
        submissions = new CoverSubmissions(
          vault,
          intakeRepo,
          new VaultCrypto(Buffer.from(key, "hex")),
          Date.now,
          async (project, interior) => {
            if (!(await isbnPool.available()))
              throw Error(
                "ISBN-tunnukset ovat loppuneet. Ota yhteyttä Thunderille ennen tilausta."
              );
            const cover = await checkProductionCover(project, profile);
            const estimated =
              Math.ceil((cover.length + 100_000) / 3) * 4 +
              Math.ceil(interior.length / 3) * 4;
            if (estimated > 17_500_000)
              throw Error(
                "Kannen painotarkistus: PDF-liitteet ovat liian suuria sähköpostitoimitukseen. Pienennä alkuperäisen kuvan tai sisus-PDF:n tiedostokokoa laadusta tinkimättä tai pyydä tarjous."
              );
          }
        );
        const retention = setInterval(() => {
          void packages
            ?.prune()
            .catch(() =>
              console.error("[Cover] Production retention cleanup pending")
            );
          void intakeRepo
            .prune(Date.now())
            .catch(() =>
              console.error("[Cover] Intake retention cleanup pending")
            );
        }, 3600000);
        retention.unref();
        let notifying = false;
        const notices = setInterval(async () => {
          if (notifying) return;
          notifying = true;
          try {
            const job = await intakeRepo.claimNotice();
            if (job) {
              try {
                await deliverSubmissionNotice(
                  job,
                  new VaultCrypto(Buffer.from(key, "hex")),
                  process.env.BREVO_API_KEY!
                );
                await intakeRepo.finishNotice(job);
              } catch (e) {
                await intakeRepo.failNotice(
                  job,
                  (e as { retryable?: boolean })?.retryable === true
                );
                console.error(
                  "[Cover] Intake notification queued or needs review"
                );
              }
            }
          } catch {
            console.error("[Cover] Intake notification worker unavailable");
          } finally {
            notifying = false;
          }
        }, 30000);
        notices.unref();
        if (process.env.COVER_CHECKOUT_ENABLED === "true") {
          let paymentStore: MysqlCoverCheckoutStore | null = null;
          try {
            const mode = process.env.COVER_STRIPE_MODE;
            if (
              !["live", "test"].includes(mode || "") ||
              (process.env.NODE_ENV === "production" && mode !== "live") ||
              process.env.PAYMENTS_ENABLED !== "true"
            )
              throw Error("Checkout mode unavailable");
            const taxRates = JSON.parse(
              process.env.COVER_STRIPE_TAX_RATES || "{}"
            );
            const provider = new ThunderCheckoutClient({
              secret: process.env.COVER_STRIPE_SECRET_KEY || "",
              mode: mode as "live" | "test",
              taxRates,
            });
            await provider.initialize();
            publicationEnabled = !!taxRates.publication;
            paymentStore = new MysqlCoverCheckoutStore(
              process.env.DATABASE_URL!,
              new VaultCrypto(Buffer.from(key, "hex"))
            );
            await paymentStore.init();
            packages = new ProductionPackages(
              process.env.DATABASE_URL!,
              paymentStore,
              intakeRepo,
              new VaultCrypto(Buffer.from(key, "hex")),
              isbnPool,
              profile
            );
            await packages.init();
            app.locals.coverProductionAttachment = async (
              requestId: string,
              sessionId: string
            ) => {
              const pack = await packages!.get(requestId, sessionId);
              return {
                attachments: [
                  { name: "kansi-5mm-CMYK.pdf", content: pack.cover },
                  { name: "sisus.pdf", content: pack.interior! },
                ],
                details: pack.details!,
              };
            };
            checkout = new CoverCheckoutService(
              vault,
              submissions,
              paymentStore,
              provider,
              mode === "live"
            );
            app.locals.coverCheckout = (event: unknown) =>
              checkout!.receive(event);
          } catch {
            await paymentStore?.close();
            console.error(
              "[Cover] Direct checkout unavailable; manuscript intake remains enabled"
            );
          }
        }
      } catch {
        await intakeRepo.close();
        console.error(
          "[Cover] Intake unavailable; existing project tools remain enabled"
        );
      }
    }
    registerCoverRoutes(app, {
      base,
      directOrderEnabled: process.env.COVER_DIRECT_ORDER_ENABLED === "true",
      publicationEnabled,
      vault,
      sendAccess,
      prepress,
      submissions,
      checkout,
      productionPackage: async id => {
        if (!packages) throw Error("Production unavailable");
        return packages.get(id);
      },
    });
  } catch {
    console.error("[Cover] Private storage setup unavailable");
    registerCoverRoutes(app, { base, vault: null, sendAccess: null });
  }
}
