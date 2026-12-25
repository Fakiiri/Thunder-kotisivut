import { deflateRawSync } from "node:zlib";
import type { Submission } from "./submissions";
import {
  exportPressCover,
  inspectCover,
  projectFingerprint,
  type PressProfile,
} from "./prepress";
import { coverGeometry } from "../../shared/print-production";
import { normalizeIsbn } from "../../shared/isbn";

/** Ordinary ZIP: local files + central directory, bounded by the existing upload limit. */
export function productionZip(files: { name: string; data: Buffer }[]) {
  const local: Buffer[] = [],
    central: Buffer[] = [];
  let offset = 0;
  for (const file of files) {
    if (!/^[a-z0-9_.-]+$/i.test(file.name)) throw Error("invalid-archive-name");
    const name = Buffer.from(file.name),
      data = deflateRawSync(file.data);
    let crc = 0xffffffff;
    for (let at = 0; at < file.data.length; at++) {
      crc ^= file.data[at];
      for (let i = 0; i < 8; i++)
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    crc = (crc ^ 0xffffffff) >>> 0;
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50);
    h.writeUInt16LE(20, 4);
    h.writeUInt16LE(8, 8);
    h.writeUInt16LE(33, 12);
    h.writeUInt32LE(crc, 14);
    h.writeUInt32LE(data.length, 18);
    h.writeUInt32LE(file.data.length, 22);
    h.writeUInt16LE(name.length, 26);
    local.push(h, name, data);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50);
    c.writeUInt16LE(20, 4);
    c.writeUInt16LE(20, 6);
    c.writeUInt16LE(8, 10);
    c.writeUInt16LE(33, 14);
    c.writeUInt32LE(crc, 16);
    c.writeUInt32LE(data.length, 20);
    c.writeUInt32LE(file.data.length, 24);
    c.writeUInt16LE(name.length, 28);
    c.writeUInt32LE(offset, 42);
    central.push(c, name);
    offset += h.length + name.length + data.length;
  }
  const index = Buffer.concat(central),
    end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(index.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, index, end]);
}
export async function checkProductionCover(
  project: Submission["project"],
  profile: PressProfile
) {
  const { report } = await inspectCover(project, profile, {
    interiorPageCount: project.production.pages,
    acknowledgedFingerprint: projectFingerprint(project),
  });
  if (report.errors.length)
    throw Error(
      "Kannen painotarkistus: " + report.errors.map(e => e.message).join(" ")
    );
  // Exercise the actual conversion before payment, not just configuration flags.
  const output = await exportPressCover(project, profile, {
    interiorPageCount: project.production.pages,
    acknowledgedFingerprint: projectFingerprint(project),
  });
  return output.pdf;
}
export async function buildProductionPackage(
  saved: Submission,
  isbnValue: string,
  profile: PressProfile
) {
  if (
    !saved.directOrder ||
    saved.filename !== "sisus.pdf" ||
    !saved.pdfPages ||
    saved.receipt.provisional
  )
    throw Error(
      "Tämä tilaus tarvitsee erillisen taittotyön ennen tuotantopakettia."
    );
  const isbn = normalizeIsbn(isbnValue),
    p = saved.project.production,
    g = coverGeometry(p);
  const cover = await exportPressCover(saved.project, profile, {
    interiorPageCount: saved.pdfPages.billedPages,
    acknowledgedFingerprint: projectFingerprint(saved.project),
    isbn,
  });
  const c = saved.customer;
  const details = [
    p.publication
      ? "THUNDER – JULKAISUTILAUS / PUBLICATION ORDER"
      : "THUNDER – PAINOTILAUS / PRINT ORDER",
    "Maksu vahvistettu / Payment verified",
    "Tilaus / Order: " + saved.receipt.id,
    "Kirja / Title: " + saved.project.title,
    "Tekijä / Author: " + saved.project.author,
    "ISBN: " + isbn,
    `Määrä / Quantity: ${p.publication ? p.ownCopies || 0 : p.quantity}`,
    ...(p.publication
      ? [
          "Julkaisumaksu / Publication fee: 79 EUR",
          "Ei automaattista varastoa tai painotilausta / No automatic stock or print order",
          "ISBN ja tuotetiedot ilmoitetaan jakeluun käsin / Submit ISBN and metadata to distribution",
          "Teoksen esittely / Description: " + saved.project.back,
          "E-kirjan muunnos pyydetty / Ebook conversion requested: " +
            !!p.ebookRequested,
        ]
      : []),
    `Koko / Trim: ${p.format} mm`,
    `Paperi / Paper: ${p.paper}`,
    `Sivut / Pages: ${p.pages} (${saved.pdfPages.blankPages} tyhjää loppusivua / blank end pages)`,
    "Pehmeä kansi / Softcover",
    `Selkä / Spine: ${g.spineMm} mm`,
    `Kansitiedosto / Cover spread: ${g.sheetWidthMm} × ${g.sheetHeightMm} mm`,
    "Leikkuuvara / Bleed: 5 mm kaikilla ulkoreunoilla / all outer edges (Totem / Druktava)",
    "Selkämitan lähde / Spine source: Druktava quotation table. Printer must confirm the same paper and spine specification.",
    "Kansiprofiili / Cover profile: " + profile.id,
    "TOIMITUS / DELIVERY",
    c.name,
    c.address,
    c.postal + " " + c.city,
    "Finland",
    c.phone,
    c.email,
    "Ei automaattista painolupaa: Thunder koordinoi painon / Thunder authorizes production separately.",
  ].join("\r\n");
  return {
    isbn,
    cover: cover.pdf,
    interior: Buffer.from(saved.pressManuscript || saved.manuscript, "base64"),
    details,
    zip: productionZip([
      { name: "kansi-5mm-CMYK.pdf", data: cover.pdf },
      {
        name: "sisus.pdf",
        data: Buffer.from(saved.pressManuscript || saved.manuscript, "base64"),
      },
      {
        name: "painotilaus-ja-toimitus.txt",
        data: Buffer.from(details, "utf8"),
      },
    ]),
  };
}
