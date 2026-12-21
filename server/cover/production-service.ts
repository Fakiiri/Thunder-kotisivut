import mysql, { type RowDataPacket } from "mysql2/promise";
import type { MysqlCoverCheckoutStore } from "./checkout-store";
import type { MysqlSubmissionRepository, Submission } from "./submissions";
import { VaultCrypto, type VaultRow } from "./vault";
import type { IsbnPool } from "./isbn-pool";
import { buildProductionPackage } from "./production-package";
import type { PressProfile } from "./prepress";
type Package = {
  isbn: string;
  zip: string;
  cover: string;
  interior: string;
  details: string;
};
export class ProductionPackages {
  private db;
  constructor(
    url: string,
    private checkouts: MysqlCoverCheckoutStore,
    private submissions: MysqlSubmissionRepository,
    private crypt: VaultCrypto,
    private isbns: IsbnPool,
    private profile: PressProfile
  ) {
    this.db = mysql.createPool({ uri: url, connectionLimit: 2 });
  }
  async init() {
    await this.db.query(
      "CREATE TABLE IF NOT EXISTS cover_production_packages (id CHAR(36) PRIMARY KEY, owner CHAR(64) NOT NULL, expires BIGINT NOT NULL, payload LONGBLOB NOT NULL)"
    );
    await this.prune();
  }
  async prune() {
    await this.db.execute(
      "DELETE FROM cover_production_packages WHERE expires<=?",
      [Date.now()]
    );
  }
  async get(id: string, sessionId?: string): Promise<Package> {
    const paid = await this.checkouts.get(id);
    if (
      !paid ||
      paid.state !== "paid" ||
      (sessionId && paid.session?.id !== sessionId)
    )
      throw Error("payment-required");
    const [old] = await this.db.execute<RowDataPacket[]>(
      "SELECT * FROM cover_production_packages WHERE id=? AND expires>?",
      [id, Date.now()]
    );
    const open = (r: RowDataPacket) =>
      this.crypt.open<Package>({
        id: "production:" + id,
        owner: r.owner,
        kind: "project",
        revision: 1,
        expires: Number(r.expires),
        payload: r.payload,
      } as VaultRow);
    if (old[0]) {
      if (old[0].owner !== paid.owner) throw Error("not-found");
      return open(old[0]);
    }
    const row = await this.submissions.get(paid.owner + ":" + id);
    if (!row || row.expires <= Date.now())
      throw Error("Aineiston säilytysaika on päättynyt.");
    const source = this.crypt.open<Submission>(row);
    if (source.digest !== paid.quote.sourceDigest)
      throw Error("source-mismatch");
    if (
      !source.directOrder ||
      !source.pdfPages ||
      source.receipt.provisional ||
      source.filename !== "sisus.pdf"
    )
      throw Error(
        "Word-aineisto vaatii erillisen taittotyön ennen tuotantopakettia."
      );
    const isbn = await this.isbns.assign(id);
    const output = await buildProductionPackage(source, isbn, this.profile);
    const result = {
      isbn,
      zip: output.zip.toString("base64"),
      cover: output.cover.toString("base64"),
      interior: output.interior.toString("base64"),
      details: output.details,
    };
    await this.db.execute(
      "INSERT IGNORE INTO cover_production_packages (id,owner,expires,payload) VALUES (?,?,?,?)",
      [id, paid.owner, row.expires, this.crypt.seal("production:" + id, result)]
    );
    // A concurrent retry must return the winning immutable package, not another rendering.
    const [saved] = await this.db.execute<RowDataPacket[]>(
      "SELECT * FROM cover_production_packages WHERE id=?",
      [id]
    );
    return open(saved[0]);
  }
}
